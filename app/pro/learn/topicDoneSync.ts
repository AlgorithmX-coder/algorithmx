/* Cyber Pro: getting every finished topic onto the learner's account
 * (/api/pro/progress), even when the request fails.
 *
 * A finished topic goes into a small queue kept in this browser
 * (localStorage, so it survives a reload or a closed tab) and is sent
 * through the shared retrying save queue (app/lib/saveQueue.ts). It leaves
 * the browser queue only once the server has confirmed it. While the page is
 * open a failed send is tried again after short pauses, then again when the
 * browser is back online or the tab is shown again; what is still waiting is
 * sent once more with `keepalive` as the page is hidden or closed, and again
 * on the next visit to any Pro module or the course hub. The server keeps
 * each topic once, so a repeat is harmless.
 *
 * Shared computers: each entry is stamped with the account it was finished
 * on (an opaque tag the server gives, proAccountTag), and only entries for
 * the account now signed in are ever sent.
 *
 * The rules are in createTopicDoneSync, with the browser bits passed in, so
 * they can be tested; proDoneSync() is the one instance a page uses. */

import { classifyStatus, createSaveQueue, type SaveQueue } from "@/app/lib/saveQueue";

export const PENDING_KEY = "pro:done:pending";
/** Entries older than this are given up (the account will have moved on). */
const MAX_AGE_MS = 120 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 400;
/** The route accepts up to 50 topics per module in one request. */
const MAX_PER_POST = 50;

/** One finished topic not yet confirmed by the server. */
export type PendingTopic = { m: string; t: string; a: string | null; at: number };

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** moduleId -> topic ids, the body of one round of sends. */
export type DoneBatch = Record<string, string[]>;

export function mergeBatches(a: DoneBatch, b: DoneBatch): DoneBatch {
  const out: DoneBatch = {};
  for (const src of [a, b]) {
    for (const [m, ids] of Object.entries(src)) out[m] = [...new Set([...(out[m] ?? []), ...ids])];
  }
  return out;
}

const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;

export function readPending(store: Store | null, now: number): PendingTopic[] {
  if (!store) return [];
  try {
    const raw = store.getItem(PENDING_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as unknown;
    if (!Array.isArray(list)) return [];
    return list
      .filter(
        (e): e is PendingTopic =>
          !!e &&
          typeof e === "object" &&
          typeof (e as PendingTopic).m === "string" &&
          ID_RE.test((e as PendingTopic).m) &&
          typeof (e as PendingTopic).t === "string" &&
          ID_RE.test((e as PendingTopic).t) &&
          ((e as PendingTopic).a === null || typeof (e as PendingTopic).a === "string") &&
          typeof (e as PendingTopic).at === "number",
      )
      .filter((e) => now - e.at < MAX_AGE_MS)
      .slice(-MAX_ENTRIES);
  } catch {
    return [];
  }
}

function writePending(store: Store | null, list: PendingTopic[]) {
  if (!store) return;
  try {
    if (list.length) store.setItem(PENDING_KEY, JSON.stringify(list.slice(-MAX_ENTRIES)));
    else store.removeItem(PENDING_KEY);
  } catch {
    /* storage full or blocked: the in-page queue still retries */
  }
}

export type PostDone = (moduleId: string, topicIds: string[], opts?: { keepalive?: boolean }) => Promise<{ status: number; account?: string | null }>;

export type TopicDoneSync = {
  /** A topic was just finished. */
  markDone: (moduleId: string, topicId: string) => void;
  /** The account now signed in (from GET /api/pro/progress). Sends its waiting entries. */
  setAccount: (account: string | null) => void;
  /** Topic ids finished on this account that the server has not confirmed yet. */
  pending: (moduleId?: string) => string[];
  /** Send what is waiting once more with keepalive (the page is closing). */
  flushOnHide: () => void;
  /** Back online or shown again: try now. */
  retry: () => void;
  /** For tests: the queue's state. */
  status: () => ReturnType<SaveQueue<DoneBatch>["status"]>;
  idle: () => Promise<void>;
};

export function createTopicDoneSync(deps: {
  store: Store | null;
  post: PostDone;
  now?: () => number;
  delays?: number[];
  wait?: (ms: number) => Promise<void>;
}): TopicDoneSync {
  const now = deps.now ?? (() => Date.now());
  let account: string | null = null;
  /** Finished in this page while the account was not known yet: certainly this account's. */
  const unstamped = new Set<string>();
  /** Confirmed by the server during this page. */
  const confirmed = new Set<string>();

  const mine = (e: PendingTopic) => (account !== null && e.a === account) || (e.a === null && unstamped.has(e.t));

  const forget = (moduleId: string, ids: string[]) => {
    const gone = new Set(ids);
    const keep = readPending(deps.store, now()).filter((e) => !(e.m === moduleId && gone.has(e.t) && mine(e)));
    for (const id of ids) {
      confirmed.add(id);
      unstamped.delete(id);
    }
    writePending(deps.store, keep);
  };

  const learnAccount = (tag: string | null | undefined) => {
    if (!tag || tag === account) return;
    account = tag;
    if (unstamped.size === 0) return;
    // Stamp what this page finished before the account was known.
    writePending(
      deps.store,
      readPending(deps.store, now()).map((e) => (e.a === null && unstamped.has(e.t) ? { ...e, a: tag } : e)),
    );
    unstamped.clear();
  };

  const queue = createSaveQueue<DoneBatch>({
    delays: deps.delays ?? [1000, 3000, 8000],
    wait: deps.wait,
    merge: mergeBatches,
    send: async (batch) => {
      for (const [moduleId, all] of Object.entries(batch)) {
        const ids = all.filter((id) => !confirmed.has(id));
        for (let i = 0; i < ids.length; i += MAX_PER_POST) {
          const part = ids.slice(i, i + MAX_PER_POST);
          let r: { status: number; account?: string | null };
          try {
            r = await deps.post(moduleId, part);
          } catch {
            return false; // offline: try again
          }
          learnAccount(r.account);
          const outcome = classifyStatus(r.status);
          if (outcome === "retry") return false;
          if (outcome === "ok") forget(moduleId, part);
          else if (r.status === 400) forget(moduleId, part); // malformed: it will never be accepted
          // Signed out (401): stop for now; the browser queue keeps it for this account's next visit.
        }
      }
      return true;
    },
  });

  const waitingBatch = (): DoneBatch => {
    const out: DoneBatch = {};
    for (const e of readPending(deps.store, now())) {
      if (!mine(e) || confirmed.has(e.t)) continue;
      (out[e.m] ??= []).push(e.t);
    }
    return out;
  };

  return {
    markDone(moduleId, topicId) {
      if (!ID_RE.test(moduleId) || !ID_RE.test(topicId) || confirmed.has(topicId)) return;
      const list = readPending(deps.store, now());
      if (!list.some((e) => e.t === topicId && (e.a === account || (e.a === null && unstamped.has(topicId))))) {
        list.push({ m: moduleId, t: topicId, a: account, at: now() });
        writePending(deps.store, list);
      }
      if (account === null) unstamped.add(topicId);
      queue.push({ [moduleId]: [topicId] });
    },

    setAccount(tag) {
      learnAccount(tag);
      const batch = waitingBatch();
      if (Object.keys(batch).length) queue.push(batch);
    },

    pending(moduleId) {
      const out = new Set<string>();
      for (const e of readPending(deps.store, now())) {
        if (mine(e) && !confirmed.has(e.t) && (!moduleId || e.m === moduleId)) out.add(e.t);
      }
      return [...out];
    },

    flushOnHide() {
      for (const [moduleId, ids] of Object.entries(waitingBatch())) {
        for (let i = 0; i < ids.length; i += MAX_PER_POST) {
          void deps.post(moduleId, ids.slice(i, i + MAX_PER_POST), { keepalive: true }).catch(() => undefined);
        }
      }
    },

    retry() {
      const batch = waitingBatch();
      if (Object.keys(batch).length) queue.push(batch);
      else queue.flush();
    },

    status: () => queue.status(),
    idle: () => queue.idle(),
  };
}

/* ------------------------------------------------------- the page's one */

const postDone: PostDone = async (moduleId, topicIds, opts) => {
  const res = await fetch("/api/pro/progress", {
    method: "POST",
    keepalive: opts?.keepalive ?? false,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ moduleId, topicIds }),
  });
  const data = (await res.json().catch(() => null)) as { account?: string | null } | null;
  return { status: res.status, account: data?.account ?? null };
};

let instance: TopicDoneSync | null = null;

/** The page's topic-done sync (browser only). */
export function proDoneSync(): TopicDoneSync {
  if (instance) return instance;
  let store: Store | null = null;
  try {
    store = typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    store = null;
  }
  const sync = createTopicDoneSync({ store, post: postDone });
  instance = sync;
  if (typeof window !== "undefined") {
    window.addEventListener("pagehide", () => sync.flushOnHide());
    window.addEventListener("online", () => sync.retry());
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") sync.flushOnHide();
      else sync.retry();
    });
  }
  return sync;
}
