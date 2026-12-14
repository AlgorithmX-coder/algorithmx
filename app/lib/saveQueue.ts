/* A save that is never silently dropped. Only the newest body waits to be
 * sent (an older one still waiting is merged into it, so nothing it carried
 * is lost); a failed send is tried again after short pauses; when those
 * run out the body stays waiting, the status turns "failing", and the next
 * push, the browser coming back online, or the page closing sends it again.
 *
 * Shared by the corporate v2 player (its progress row and resume snapshot),
 * the save-and-resume hook for Explorers, Ops and Pro (useResumePoint) and
 * Cyber Pro's finished topics (app/pro/learn/topicDoneSync.ts). */

export type SaveStatus = "ok" | "failing";

export type SaveQueue<T> = {
  push: (body: T) => void;
  /* Send what is waiting once more, now (the page is closing; the browser
   * is back online). */
  flush: () => void;
  status: () => SaveStatus;
  /* Whether anything is waiting to be confirmed. */
  pending: () => boolean;
  /* The body waiting to be confirmed (still set while it is on its way), or
   * null. For a last-chance keepalive send as the page closes. */
  peek: () => T | null;
  /* Forget what is waiting and stop retrying it (the unit was finished or
   * started again). A send already on its way still completes. */
  drop: () => void;
  /* Resolves once no send is on its way. */
  idle: () => Promise<void>;
};

export const RETRY_DELAYS = [700, 2000];

export function createSaveQueue<T>(opts: {
  send: (body: T) => Promise<boolean>;
  merge?: (older: T, newer: T) => T;
  delays?: number[];
  onStatus?: (s: SaveStatus) => void;
  wait?: (ms: number) => Promise<void>;
}): SaveQueue<T> {
  const delays = opts.delays ?? RETRY_DELAYS;
  const baseWait = opts.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let waiting: T | null = null;
  let running: Promise<void> | null = null;
  let state: SaveStatus = "ok";
  /* Ends a pause between tries early, so drop() never waits out a delay. */
  let wake: (() => void) | null = null;
  const wait = (ms: number) =>
    Promise.race([
      baseWait(ms),
      new Promise<void>((r) => {
        wake = r;
      }),
    ]).finally(() => {
      wake = null;
    });
  const set = (s: SaveStatus) => {
    if (s === state) return;
    state = s;
    opts.onStatus?.(s);
  };
  const attempt = async (body: T) => {
    try {
      return await opts.send(body);
    } catch {
      return false;
    }
  };
  const loop = async () => {
    while (waiting !== null) {
      const body = waiting;
      let ok = await attempt(body);
      for (let k = 0; !ok && k < delays.length && waiting === body; k++) {
        await wait(delays[k]);
        if (waiting !== body) break; /* a newer save arrived (it carries this one), or it was dropped */
        ok = await attempt(body);
      }
      if (ok) {
        if (waiting === body) waiting = null;
        set("ok");
      } else if (waiting === body) {
        set("failing");
        break;
      }
    }
  };
  const run = () => {
    if (running) return running;
    running = loop().finally(() => {
      running = null;
    });
    return running;
  };
  return {
    push(body) {
      waiting = waiting !== null && opts.merge ? opts.merge(waiting, body) : body;
      void run();
    },
    flush() {
      if (waiting === null) return;
      if (running) {
        /* one extra send that survives the page closing; the loop carries on */
        void attempt(waiting);
        return;
      }
      void run();
    },
    status: () => state,
    pending: () => waiting !== null,
    peek: () => waiting,
    drop() {
      waiting = null;
      wake?.();
      set("ok");
    },
    idle: () => (running ? running.then(() => undefined) : Promise.resolve()),
  };
}

export type SendResult = "ok" | "retry" | "drop";

/**
 * What to do after the server answers. A server error, a timeout or a rate
 * limit is worth trying again. Any other refusal (signed out, bad input) will
 * say the same thing every time, so there is no point repeating it now.
 */
export function classifyStatus(status: number): SendResult {
  if (status >= 200 && status < 300) return "ok";
  if (status === 408 || status === 429 || status >= 500) return "retry";
  return "drop";
}
