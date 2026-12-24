/**
 * The rules behind useResumePoint, with no React in them so they can be
 * tested: reading a unit's saved place, sending each new place, and clearing
 * it. The hook supplies the server calls, the browser copy and the clock.
 *
 * Three promises this keeps:
 *
 *  - A read that FAILS is not the same as "no save". It is tried again a few
 *    times while the course waits. If it still fails the course opens fresh,
 *    but nothing is sent until a later read succeeds: a learner who could not
 *    be shown their place must not overwrite it with a new start. If that
 *    later read finds no save, the newest place made meanwhile is sent; if it
 *    finds one, that save is kept and this page does not replace it.
 *  - A write that fails is NOT treated as delivered. It goes through the
 *    shared retrying queue (saveQueue.ts) and stays waiting until the server
 *    confirms it, or a newer place replaces it.
 *  - Which save is newest is decided on the server (incomingWins in
 *    resumePoint.ts): each save names the page that sent it (`sid`) and that
 *    page's own sequence (`at`), never one device's clock against another's.
 */

import { createSaveQueue } from "./saveQueue";
import { cleanLabel, type ResumeCourse } from "./resumePoint";

export type ResumeSnapshot<S> = { state: S; label: string | null };

/** legacy: a place carried over from an older save (the browser copy or an
 *  older table), not a move the learner just made, so it does not count as
 *  learning (the weekly streak). */
export type Outgoing = { course: ResumeCourse; unit: string; state: unknown; label: string | null; at: number; sid: string; legacy?: true };

/** stale: there was a save, but the unit changed since it was made, so it
 *  reads as none (resumePoint.actions.ts getResumePoint). */
export type ResumeRead = { signedIn: boolean; point: { state: unknown; label: string | null } | null; failed?: boolean; stale?: boolean };
export type ResumeWrite = { signedIn: boolean; ok: boolean; failed?: boolean };
export type ResumeClear = { signedIn: boolean; failed?: boolean };

export type ResumeSyncDeps<S> = {
  course: ResumeCourse;
  unit: string;
  /** This page's save id (see cleanSid). */
  sid: string;
  read: () => Promise<ResumeRead>;
  write: (out: Outgoing) => Promise<ResumeWrite>;
  clear: () => Promise<ResumeClear>;
  /** The browser copy, used only when nobody is signed in. */
  local: { read: () => ResumeSnapshot<S> | null; write: (snap: ResumeSnapshot<unknown> | null) => void };
  legacy?: () => ResumeSnapshot<S> | null;
  dropLegacy?: () => void;
  /** Strictly increasing within this page. */
  stamp: () => number;
  wait?: (ms: number) => Promise<void>;
  /** Pauses between reads while the course waits to open. */
  readDelays?: number[];
  /** Pauses between reads after it has opened without one. */
  laterReadDelays?: number[];
  /** Pauses between tries of one write or clear. */
  writeDelays?: number[];
};

export const READ_DELAYS = [600, 1500, 3000];
export const LATER_READ_DELAYS = [5000, 10000, 20000, 40000, 60000];

/**
 * reading: the first read is not back yet. open: normal saving.
 * held: the read failed; saves wait for a read that works.
 * kept: a later read found a save this page never offered; it is left alone.
 */
export type ResumeMode = "reading" | "open" | "held" | "kept";

export type ResumeSync<S> = {
  /** Read the saved place (retrying). readOk is false when every try failed. */
  load: () => Promise<{ point: ResumeSnapshot<S> | null; readOk: boolean }>;
  save: (state: S, label?: string | null) => void;
  clear: () => Promise<void>;
  /** The newest place the server has not confirmed, for the closing-tab send. Null while saves are held. */
  unconfirmed: () => Outgoing | null;
  /** Back online or shown again: resend a failing save, reread a failed read. */
  retry: () => void;
  signedIn: () => boolean | null;
  mode: () => ResumeMode;
  /** The unit is no longer on screen: stop reading in the background (sends already queued still finish). */
  dispose: () => void;
};

export function createResumeSync<S>(d: ResumeSyncDeps<S>): ResumeSync<S> {
  const wait = d.wait ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const readDelays = d.readDelays ?? READ_DELAYS;
  const laterDelays = d.laterReadDelays ?? LATER_READ_DELAYS;
  const writeDelays = d.writeDelays ?? [700, 2000];

  let signedIn: boolean | null = null;
  let mode: ResumeMode = "reading";
  /** The newest place made while saves are held. */
  let held: Outgoing | null = null;
  let disposed = false;
  let rereading = false;
  /** A clear on its way: sends wait for it, so it can never wipe a newer place. */
  let clearing: Promise<void> | null = null;
  /** Bumped by every save, so a clear still retrying stops once a new place exists. */
  let saveGen = 0;
  let clearedWhileReading = false;

  const queue = createSaveQueue<Outgoing>({
    delays: writeDelays,
    wait,
    send: async (out) => {
      if (clearing) await clearing;
      const r = await d.write(out);
      signedIn = r.signedIn;
      if (!r.signedIn) {
        d.local.write({ state: out.state, label: out.label });
        return true;
      }
      return !r.failed;
    },
  });

  const tryRead = async (): Promise<ResumeRead | null> => {
    try {
      const r = await d.read();
      return r && !r.failed ? r : null;
    } catch {
      return null;
    }
  };

  /** A read worked while saves were held (or before the first read was back). */
  const settleHeld = (r: ResumeRead) => {
    signedIn = r.signedIn;
    const h = held;
    held = null;
    if (r.signedIn && r.point) {
      mode = "kept";
      return;
    }
    mode = "open";
    if (h) queue.push(h);
  };

  const rereadOnce = async () => {
    if (rereading || mode !== "held" || disposed) return;
    rereading = true;
    try {
      const r = await tryRead();
      if (r && mode === "held") settleHeld(r);
    } finally {
      rereading = false;
    }
  };

  const rereadLater = async () => {
    for (const ms of laterDelays) {
      await wait(ms);
      if (disposed || mode !== "held") return;
      await rereadOnce();
    }
  };

  const out = (state: unknown, label: string | null): Outgoing => ({
    course: d.course,
    unit: d.unit,
    state,
    label: cleanLabel(label),
    at: d.stamp(),
    sid: d.sid,
  });

  return {
    async load() {
      for (let i = 0; ; i++) {
        const r = await tryRead();
        if (disposed) return { point: null, readOk: false };
        if (r) {
          signedIn = r.signedIn;
          if (held) {
            // The course saved before the read was back: same rule as a late read.
            settleHeld(r);
            return { point: null, readOk: true };
          }
          mode = "open";
          if (clearedWhileReading) return { point: null, readOk: true };
          if (!r.signedIn) return { point: d.local.read() ?? d.legacy?.() ?? null, readOk: true };
          if (r.point) return { point: { state: r.point.state as S, label: r.point.label }, readOk: true };
          if (r.stale) {
            // The account's place is out of date (the unit changed since). An
            // older browser copy is older still: never bring it back instead.
            d.dropLegacy?.();
            return { point: null, readOk: true };
          }
          const old = d.legacy?.() ?? null;
          if (old) queue.push({ ...out(old.state, old.label), legacy: true });
          d.dropLegacy?.();
          return { point: old, readOk: true };
        }
        if (i >= readDelays.length) break;
        await wait(readDelays[i]);
        if (disposed) return { point: null, readOk: false };
      }
      if (mode === "reading") mode = "held";
      void rereadLater();
      return { point: null, readOk: false };
    },

    save(state, label) {
      saveGen += 1;
      const o = out(state, label ?? null);
      if (mode === "open") queue.push(o);
      else if (mode === "reading" || mode === "held") held = o;
      // "kept": this page never offered the account's save, so it leaves it be.
    },

    async clear() {
      // Finishing or restarting the unit is the learner's own choice, so it
      // applies even when this page could not read the save.
      held = null;
      if (mode === "reading") clearedWhileReading = true;
      else mode = "open";
      queue.drop();
      d.local.write(null);
      await queue.idle();
      const gen = saveGen;
      const tryClear = async (): Promise<boolean> => {
        try {
          const r = await d.clear();
          return !r.failed;
        } catch {
          return false;
        }
      };
      const attempt = async () => {
        let done!: () => void;
        const mine = new Promise<void>((r) => (done = r));
        clearing = mine;
        try {
          return await tryClear();
        } finally {
          done();
          if (clearing === mine) clearing = null;
        }
      };
      if (await attempt()) return;
      // Keep trying in the background, but never once a new place exists.
      void (async () => {
        for (const ms of writeDelays) {
          await wait(ms);
          if (saveGen !== gen) return;
          if (await attempt()) return;
        }
      })();
    },

    unconfirmed: () => (mode === "open" ? queue.peek() : null),

    retry() {
      queue.flush();
      void rereadOnce();
    },

    signedIn: () => signedIn,
    mode: () => mode,

    dispose() {
      disposed = true;
    },
  };
}
