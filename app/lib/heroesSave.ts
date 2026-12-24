/**
 * Cyber Heroes saving: the pieces shared by the lesson (client), the save
 * route (server) and the dashboards. No database and no React in here, so
 * every rule can be unit tested and imported from either side.
 *
 * WHY THIS EXISTS. Child testers lost whole visits of progress without any
 * sign. The lesson saved through server actions, and the first call made an
 * "attempt id" that every later save needed. If that one call failed (a slow
 * network, or a new deploy that changed the server action ids, "Failed to
 * find Server Action"), every save after it was silently dropped until the
 * page was reloaded. Saves now go to a plain API route, keyed on the week
 * rather than an id, through a small queue that retries, keeps the newest
 * unsent save and sends it again on the next screen, and can be flushed with
 * navigator.sendBeacon when the page is hidden or closed.
 */

import { classifyStatus, type SendResult } from "./saveQueue";

/** The route every Heroes save, start and restart goes through. */
export const HEROES_SAVE_URL = "/api/heroes-progress";

/** One save for one week. Every field is max-merged on the server. */
export interface HeroesSave {
  week: number;
  /** Last screen index the child has FINISHED (0-based). */
  screen: number;
  stars: number;
  /** Running XP for the week so far. */
  xp: number;
  completed: boolean;
}

/**
 * True when a week has a saved place worth offering "Carry on" for: the child
 * finished at least one screen past the first and the week is not done. The
 * lesson's Carry on choice and every dashboard line use this one rule, so the
 * dashboard can never promise a place the lesson will not offer.
 */
export function hasResumablePlace(row: { screen: number; completed: boolean }): boolean {
  return row.screen > 0 && !row.completed;
}

/**
 * The screen a child lands on when they carry on, counted from 1 the way a
 * person counts: the stored screen is the last one they finished (0-based),
 * and they carry on at the one after it.
 */
export function carryOnScreenNumber(savedScreen: number): number {
  return savedScreen + 2;
}

/**
 * Two saves for the same week folded into one. The server keeps the highest
 * of each value and never clears "completed", so sending the merged save is
 * the same as sending both in order, and only the newest needs to be kept.
 */
export function mergeSaves(a: HeroesSave | null, b: HeroesSave | null): HeroesSave | null {
  if (!a) return b ? { ...b } : null;
  if (!b) return { ...a };
  return {
    week: b.week,
    screen: Math.max(a.screen, b.screen),
    stars: Math.max(a.stars, b.stars),
    xp: Math.max(a.xp, b.xp),
    completed: a.completed || b.completed,
  };
}

/* What to do after the server answers (shared with the other course saves):
 * a server error, a timeout or a rate limit is tried again; any other refusal
 * (signed out, no child, a week that does not exist) will say the same thing
 * every time, so the save is dropped quietly, the same as before. */
export { classifyStatus, type SendResult };

/** idle: nothing sent yet. saving: on its way. saved: the server has it. unsaved: retries ran out; it waits for the next chance. */
export type SaveState = "idle" | "saving" | "saved" | "unsaved";

export interface SaveQueue {
  /** Add a save. It is merged with anything not yet sent and sent as soon as possible. */
  push(save: HeroesSave): void;
  /** Try again now if a save is waiting (a new screen, back online, the tab shown again). */
  retry(): void;
  /** Everything not yet confirmed, merged, for a last-chance sendBeacon. Leaves the queue as it is. */
  unconfirmed(): HeroesSave | null;
  /** Forget everything waiting ("Start this week again"). */
  clear(): void;
}

export const DEFAULT_RETRY_DELAYS_MS = [1000, 3000] as const;

/**
 * A one-lane save queue. Only one request is ever in flight, and whatever
 * arrives meanwhile is merged into a single waiting save, so the newest place
 * always wins and nothing older can overwrite it. A failed send is tried
 * again after each delay in `retryDelaysMs` (three tries in all by default);
 * if every try fails the save is kept, the state becomes "unsaved", and the
 * next push or retry() starts again.
 */
export function createSaveQueue(opts: {
  send: (save: HeroesSave) => Promise<SendResult>;
  onState: (state: SaveState) => void;
  sleep?: (ms: number) => Promise<void>;
  retryDelaysMs?: readonly number[];
}): SaveQueue {
  const { send, onState } = opts;
  const sleep = opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const delays = opts.retryDelaysMs ?? DEFAULT_RETRY_DELAYS_MS;

  let pending: HeroesSave | null = null;
  let inFlight: HeroesSave | null = null;
  let running = false;
  // Bumped by clear(), so a run that started before a restart stops.
  let generation = 0;

  async function run(): Promise<void> {
    if (running || !pending) return;
    running = true;
    const gen = generation;
    try {
      while (pending && gen === generation) {
        onState("saving");
        let batch: HeroesSave | null = null;
        let outcome: SendResult = "retry";
        for (let attempt = 0; attempt <= delays.length; attempt++) {
          // Each try sends the newest save, folding in anything that arrived
          // while the last one was out.
          batch = mergeSaves(batch, pending);
          pending = null;
          inFlight = batch;
          outcome = await send(batch as HeroesSave);
          inFlight = null;
          if (gen !== generation) return;
          if (outcome !== "retry") break;
          if (attempt < delays.length) {
            await sleep(delays[attempt]);
            if (gen !== generation) return;
          }
        }
        if (outcome === "retry") {
          pending = mergeSaves(batch, pending);
          onState("unsaved");
          return;
        }
        if (!pending) onState(outcome === "ok" ? "saved" : "idle");
      }
    } finally {
      running = false;
      inFlight = null;
      // A restart while this run was out leaves the new week's save waiting.
      if (gen !== generation && pending) void run();
    }
  }

  return {
    push(save) {
      pending = mergeSaves(pending, save);
      void run();
    },
    retry() {
      void run();
    },
    unconfirmed() {
      return mergeSaves(inFlight, pending);
    },
    clear() {
      generation += 1;
      pending = null;
      inFlight = null;
      onState("idle");
    },
  };
}

/**
 * Read a save from a request body, clamping every number. Returns null when
 * the week is missing or not a whole number in range.
 */
export function parseSaveBody(body: unknown): HeroesSave | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  const week = typeof b.week === "number" && Number.isInteger(b.week) ? b.week : NaN;
  if (!(week >= 1 && week <= 200)) return null;
  const int = (v: unknown, min: number, max: number) => {
    const n = typeof v === "number" && Number.isFinite(v) ? Math.trunc(v) : min;
    return Math.max(min, Math.min(max, n));
  };
  return {
    week,
    screen: int(b.screen, 0, 200),
    stars: int(b.stars, 0, 3),
    xp: int(b.xp, 0, 1_000_000),
    completed: b.completed === true,
  };
}

/**
 * True when a save records a finished step (a screen, a boss result, the
 * week), so the day counts for the weekly streak. The lesson's opening call,
 * and the one after "Start this week again", is the same POST with every
 * value zero: opening a week is not learning yet. A finished screen always
 * carries at least one star, so finishing the very first screen counts.
 */
export function isFinishedStep(save: HeroesSave): boolean {
  return save.screen > 0 || save.stars > 0 || save.xp > 0 || save.completed;
}
