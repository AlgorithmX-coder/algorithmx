import { useEffect, useMemo, useSyncExternalStore } from "react";
import { KEY, clearKeys, readNum, readStr, writeNum, writeStr } from "../v2/shell/store";
import { V2_READY } from "../v2/shell/catalogue";
import {
  DESK_UNIT,
  emptyOutbox,
  foldOutbox,
  outboxBody,
  outboxEmpty,
  parseServerPlaces,
  planPlaces,
  sendWithRetry,
  classifyStatus,
  type LastAt,
  type Outbox,
  type Places,
  type Pos,
} from "./deskSync";

/* Desk Ready progress. One list of finished lesson ids ("m2t1"), module ids
 * ("m5done") and the final task ("finalj1") under its own key, so it can
 * never mix with Cyber Pro's `pro:` keys; and the place in each rebuilt
 * module (v2/shell/store.ts desk2 keys). This browser keeps a copy so a
 * lesson never waits on the network, and a signed-in learner's progress is
 * also kept on their account (/api/desk/progress), so it follows them to
 * another computer. Every access is wrapped because storage can be blocked
 * (private windows, cleared site data).
 *
 * Saving to the account: every write here also goes into an outbox that is
 * sent shortly after, and tried again if the account cannot be reached
 * (learn/deskSync.ts sendWithRetry). When the tab is hidden or closed, what
 * is still waiting goes once more with `keepalive`. Nothing is sent until
 * the account has said "signed in" on this page load.
 *
 * Read through useSyncExternalStore: subscribe + a raw-string snapshot
 * (a primitive, so React can compare it), "[]" on the server. */

const DONE_KEY = "desk:done";
const EVENT = "desk:progress";
const PROGRESS_URL = "/api/desk/progress";

export function subscribeDone(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function readDoneRaw(): string {
  try {
    return window.localStorage.getItem(DONE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export const serverDoneRaw = () => "[]";

/* The account's "Start the whole course again" marker, "reset:<ISO time>"
 * (app/lib/deskProgress.ts). It travels in the account's list but is never
 * a finished lesson, so nothing past the sync ever sees one. */
const RESET_KEY = "desk:reset";
const RESET_PREFIX = "reset:";
const isReset = (id: string) => id.startsWith(RESET_PREFIX);

export function parseDone(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string" && !isReset(x)) : [];
  } catch {
    return [];
  }
}

function changed(): void {
  try {
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* no window */
  }
}

function writeDone(ids: string[]): void {
  try {
    window.localStorage.setItem(DONE_KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked: progress just is not remembered here */
  }
  changed();
}

/* ── the outbox: what is waiting to go up to the account ──────────── */

/* null until the account answers on this page load; then whether a learner
 * is signed in. Signed out, nothing is ever sent: the browser copy is all. */
let signedIn: boolean | null = null;
let box: Outbox = emptyOutbox();
/* the batch on its way now (sent again with keepalive if the tab closes) */
let inFlight: Outbox | null = null;
let sending: Promise<void> | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
/* bumped by "Start the whole course again": anything older is not sent */
let generation = 0;

function queue(add: Partial<Outbox>): void {
  /* signed out: this browser's copy is the only one */
  if (signedIn === false) return;
  box = foldOutbox(box, { ...emptyOutbox(), ...add });
  schedule(400);
}

function schedule(ms: number): void {
  if (signedIn !== true) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    void flush();
  }, ms);
}

async function postBatch(batch: Outbox): Promise<"ok" | "retry" | "drop"> {
  const res = await fetch(PROGRESS_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(outboxBody(batch)) });
  if (res.status === 401) signedIn = false;
  return classifyStatus(res.status);
}

async function flush(): Promise<void> {
  if (sending) return sending;
  if (signedIn !== true || outboxEmpty(box)) return;
  const batch = box;
  const gen = generation;
  box = emptyOutbox();
  inFlight = batch;
  let later = false;
  sending = (async () => {
    const outcome = await sendWithRetry(() => postBatch(batch), { stop: () => gen !== generation });
    if (outcome === "retry" && gen === generation) {
      /* still cannot reach the account: keep it, and try again later (or
       * as soon as the browser is back online, or the tab is hidden) */
      box = foldOutbox(batch, box);
      later = true;
    }
  })().finally(() => {
    inFlight = null;
    sending = null;
    if (!outboxEmpty(box)) schedule(later ? 20_000 : 400);
  });
  return sending;
}

/* The tab is being hidden or closed: a request still on its way can be
 * dropped as the page goes, so what has not been confirmed goes once more
 * with keepalive, which the browser delivers after the page is gone. The
 * account merges, so a copy that arrives twice does no harm. */
function flushOnLeave(): void {
  if (signedIn !== true) return;
  const all = inFlight ? foldOutbox(inFlight, box) : box;
  if (outboxEmpty(all)) return;
  try {
    void fetch(PROGRESS_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(outboxBody(all)), keepalive: true }).catch(() => {});
  } catch {
    /* nothing more can be done as the page goes */
  }
}

let listening = false;
function listen(): void {
  if (listening || typeof document === "undefined") return;
  listening = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushOnLeave();
  });
  window.addEventListener("pagehide", flushOnLeave);
  /* back online: try what is waiting straight away */
  window.addEventListener("online", () => schedule(0));
}

/* Throw away what is waiting and let any batch on its way finish, so a late
 * save can never bring progress back after "Start the whole course again". */
async function dropPending(): Promise<Outbox> {
  generation++;
  const dropped = inFlight ? foldOutbox(inFlight, box) : box;
  box = emptyOutbox();
  if (timer) clearTimeout(timer);
  timer = null;
  await sending?.catch(() => {});
  return dropped;
}

/* ── writes ────────────────────────────────────────────────────────── */

export function markDone(topicId: string): void {
  const done = parseDone(readDoneRaw());
  if (!done.includes(topicId)) writeDone([...done, topicId]);
  /* sent even if this browser already had it: the account may not */
  queue({ ids: [topicId] });
}

/** Strictly increasing times, so two saves in the same millisecond order. */
let lastStamp = 0;
function stamp(): number {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return lastStamp;
}

/** The learner is now on `beat` of a rebuilt module, having reached at
 *  least `reached`. Kept here and on the account. The furthest beat reached
 *  is never lowered, here or there. */
export function savePlace(mod: string, beat: number, reached: number): void {
  if (!DESK_UNIT.test(mod)) return;
  const r = Math.max(reached, beat, readNum(KEY.reached(mod)) ?? 0);
  const at = stamp();
  writeNum(KEY.beat(mod), beat);
  writeNum(KEY.reached(mod), r);
  writeNum(KEY.at(mod), at);
  queue({ positions: { [mod]: { beat, reached: r, at } } });
}

/** The module the learner is in now, for "Carry on" on the course home. */
export function saveLast(mod: string): void {
  if (!DESK_UNIT.test(mod)) return;
  const at = stamp();
  writeStr(KEY.last, mod);
  writeNum(KEY.lastAt, at);
  queue({ last: { id: mod, at } });
}

/* ── this browser's places, read and written as one ───────────────── */

function readLocalPlaces(): Places {
  const positions: Record<string, Pos> = {};
  for (const mod of V2_READY) {
    const beat = readNum(KEY.beat(mod));
    const reached = readNum(KEY.reached(mod));
    if (beat === null && reached === null) continue;
    positions[mod] = { beat: Math.max(0, beat ?? 0), reached: Math.max(0, reached ?? 0, beat ?? 0), at: readNum(KEY.at(mod)) ?? 0 };
  }
  const id = readStr(KEY.last);
  const last: LastAt | null = id && DESK_UNIT.test(id) ? { id, at: readNum(KEY.lastAt) ?? 0 } : null;
  return { positions, last };
}

function writeLocalPlaces(p: Places): void {
  for (const [mod, pos] of Object.entries(p.positions)) {
    writeNum(KEY.beat(mod), pos.beat);
    writeNum(KEY.reached(mod), pos.reached);
    if (pos.at > 0) writeNum(KEY.at(mod), pos.at);
  }
  if (p.last) {
    writeStr(KEY.last, p.last.id);
    if (p.last.at > 0) writeNum(KEY.lastAt, p.last.at);
  }
}

/* ── the sync, once per page load ─────────────────────────────────── */

/* What a sync does with the two lists: everything finished anywhere is kept
 * here, and what only this browser knows goes up to the account. */
export function mergeDone(local: readonly string[], server: readonly string[]): { here: string[]; up: string[] } {
  const missingHere = server.filter((id) => !local.includes(id));
  return { here: [...local, ...missingHere], up: local.filter((id) => !server.includes(id)) };
}

/** The newest reset marker in the account's list, or null. ISO times sort
 *  as text, so the largest is the newest. */
export function newestReset(server: readonly string[]): string | null {
  return server.filter(isReset).reduce<string | null>((a, id) => (a === null || id > a ? id : a), null);
}

/* A sync's whole plan. If the account has started again since this browser
 * last looked (its newest marker is not the one this browser remembers),
 * this browser's copy is out of date: it takes the account's list as it is,
 * forgets its own, and sends nothing up. Otherwise the lists merge as ever.
 * Markers never reach `here` or `up`. */
export type SyncPlan = { stale: boolean; marker: string | null; here: string[]; up: string[] };
export function planSync(local: readonly string[], server: readonly string[], known: string | null): SyncPlan {
  const marker = newestReset(server);
  const finished = server.filter((id) => !isReset(id));
  const mine = local.filter((id) => !isReset(id));
  if (marker !== null && marker !== known) return { stale: true, marker, here: finished, up: [] };
  return { stale: false, marker, ...mergeDone(mine, finished) };
}

function readMarker(): string | null {
  try {
    return window.localStorage.getItem(RESET_KEY);
  } catch {
    return null;
  }
}
function writeMarker(marker: string): void {
  try {
    window.localStorage.setItem(RESET_KEY, marker);
  } catch {
    /* storage blocked */
  }
}

/* Read the account, trying again if it cannot be reached. null when it
 * could not be read at all: then this browser's progress simply stands. */
async function readAccount(): Promise<{ signedIn?: boolean; done?: unknown; positions?: unknown; last?: unknown } | null> {
  type Body = { signedIn?: boolean; done?: unknown; positions?: unknown; last?: unknown };
  const got: { body: Body | null } = { body: null };
  const outcome = await sendWithRetry(
    async () => {
      const res = await fetch(PROGRESS_URL, { cache: "no-store" });
      const verdict = classifyStatus(res.status);
      if (verdict === "ok") got.body = (await res.json()) as Body;
      return verdict;
    },
    { attempts: 3 },
  );
  return outcome === "ok" ? got.body : null;
}

/* Once per page load: bring in what the account has elsewhere, merge it
 * with this browser's copy, and send up anything only this browser knows
 * (progress made before this save existed, or while offline). */
async function syncAccount(): Promise<void> {
  try {
    const body = await readAccount();
    if (!body) return;
    if (!body.signedIn) {
      signedIn = false;
      box = emptyOutbox();
      return;
    }
    signedIn = true;
    listen();
    const server = Array.isArray(body.done) ? body.done.filter((x): x is string => typeof x === "string") : [];
    const local = parseDone(readDoneRaw());
    const plan = planSync(local, server, readMarker());
    const places = parseServerPlaces(body);
    if (plan.stale && plan.marker) {
      /* started again on another device: this browser's progress goes too,
       * and so does anything it had waiting to send */
      box = emptyOutbox();
      clearKeys(() => true);
      writeMarker(plan.marker);
      if (places) writeLocalPlaces(places);
      writeDone(plan.here);
      return;
    }
    if (plan.here.length > local.length) writeDone(plan.here);
    if (plan.up.length) queue({ ids: plan.up });
    if (places) {
      const p = planPlaces(readLocalPlaces(), places, V2_READY);
      writeLocalPlaces(p.here);
      const positions: Record<string, Pos> = {};
      for (const { mod, ...pos } of p.up) positions[mod] = pos;
      queue({ positions, last: p.upLast });
      changed();
    }
  } catch {
    /* offline or signed out: this browser's progress stands */
  } finally {
    if (signedIn) schedule(0);
  }
}

let synced: Promise<void> | null = null;
function startSync(): Promise<void> {
  if (!synced) synced = syncAccount();
  return synced;
}

/** Resolves once this page has merged the account's progress into this
 *  browser's copy, or after `waitMs` if the account is slow, so a slow or
 *  failed read never holds a lesson up or hides what this browser has. */
export function whenSynced(waitMs = 4000): Promise<void> {
  return Promise.race([startSync(), new Promise<void>((r) => setTimeout(r, waitMs))]);
}

/** "Start the whole course again" for the account: it forgets first, then
 *  this browser. If the account cannot be reached nothing at all changes,
 *  so the learner is never left half reset. A learner who is not signed in
 *  (the account answers 401) only has this browser to clear. On true this
 *  browser's desk2 places and practice computer are cleared too. */
export async function clearDone(): Promise<boolean> {
  const dropped = await dropPending();
  /* the account kept everything: what was waiting still needs to go up */
  const keep = () => {
    box = foldOutbox(dropped, box);
    schedule(400);
    return false;
  };
  try {
    const res = await fetch(PROGRESS_URL, { method: "DELETE", cache: "no-store" });
    if (res.status !== 401) {
      const body = (await res.json().catch(() => null)) as { ok?: boolean; reset?: unknown } | null;
      if (!res.ok || !body?.ok || typeof body.reset !== "string") return keep();
      writeMarker(body.reset);
    }
  } catch {
    return keep();
  }
  /* the places go before the finished list, so nothing that redraws on the
   * list's change can see a finished module without its "m5done" and send
   * it back up */
  clearKeys(() => true);
  writeDone([]);
  return true;
}

/* The finished ids, live: re-renders when a lesson is finished here, in
 * another tab, or arrives from the account. For client components only. */
export function useDone(): string[] {
  const raw = useSyncExternalStore(subscribeDone, readDoneRaw, serverDoneRaw);
  useEffect(() => {
    void startSync();
  }, []);
  return useMemo(() => parseDone(raw), [raw]);
}

/* How many of a module's lessons are finished. Topic ids are "<module>t<n>",
 * so "m1t" cannot match "m10t1". */
export function doneIn(done: readonly string[], moduleId: string): number {
  return done.filter((id) => id.startsWith(`${moduleId}t`)).length;
}
