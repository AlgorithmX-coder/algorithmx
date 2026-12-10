/* A save that is never silently dropped. Only the newest body waits to be
 * sent (an older one still waiting is merged into it, so nothing it carried
 * is lost); a failed send is tried again after short pauses; when those
 * run out the body stays waiting, the status turns "failing", and the next
 * push, the browser coming back online, or the page closing sends it again.
 * Used by the v2 player for its progress row and its resume snapshot. */

export type SaveStatus = "ok" | "failing";

export type SaveQueue<T> = {
  push: (body: T) => void;
  /* Send what is waiting once more, now (the page is closing; the browser
   * is back online). */
  flush: () => void;
  status: () => SaveStatus;
  /* Whether anything is waiting to be confirmed. */
  pending: () => boolean;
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
  const wait = opts.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  let waiting: T | null = null;
  let running = false;
  let state: SaveStatus = "ok";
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
  const run = async () => {
    if (running) return;
    running = true;
    try {
      while (waiting !== null) {
        const body = waiting;
        let ok = await attempt(body);
        for (let k = 0; !ok && k < delays.length && waiting === body; k++) {
          await wait(delays[k]);
          if (waiting !== body) break; /* a newer save arrived: send that (it carries this one) */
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
    } finally {
      running = false;
    }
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
  };
}
