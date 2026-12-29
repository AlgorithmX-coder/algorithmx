import type { HeroesExtension } from "@/app/lesson/extensions/types";

/* The step numbers of an extension and the pure save/resume rules, kept out
   of the player so they can be tested without a browser. */

export const OPENER = 0;
export const FIRST_CHALLENGE = 1;
export const REFLECTION_INTRO = 4;
export const FIRST_QUESTION = 5;
export const FINISH = 10;

export type Stored = { hx: 1; v: string; step: number };

/** A short, stable fingerprint of the extension's content (djb2). */
export function contentFingerprint(ext: HeroesExtension): string {
  const s = JSON.stringify(ext);
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/** The saved step, or null when the save is not ours, out of range, or from older content. */
export function readStoredStep(state: unknown, fingerprint: string): number | null {
  if (!state || typeof state !== "object") return null;
  const st = state as Partial<Stored>;
  if (st.hx !== 1 || st.v !== fingerprint) return null;
  const step = st.step;
  if (typeof step !== "number" || !Number.isInteger(step) || step < FIRST_CHALLENGE || step >= FINISH) return null;
  return step;
}

/**
 * The step the resume card should offer, or null for no card. Only before
 * play starts and before the child has chosen: saving a step during play
 * updates the stored point, and that must not bring the card back.
 */
export function resumeStepToOffer(args: {
  choice: "carry" | "fresh" | null;
  started: boolean;
  state: unknown;
  fingerprint: string;
  /** The save is left over from before the finish (saveIsFromBeforeFinish). */
  staleAfterFinish?: boolean;
}): number | null {
  if (args.choice !== null || args.started || args.staleAfterFinish) return null;
  return readStoredStep(args.state, args.fingerprint);
}

/**
 * True when the saved place was written no later than the Power-Up's first
 * finish: a place left over from that play (the tab closed before the save
 * was cleared), not a replay left part-way. Such a save must never beat the
 * finish view. Reaches accounts that already hold one: it is decided from
 * the two stored times on every visit.
 */
export function saveIsFromBeforeFinish(savedAt: Date | null, finishedAt: Date | null): boolean {
  if (!savedAt || !finishedAt) return false;
  return savedAt.getTime() <= finishedAt.getTime();
}

/**
 * True when the save is the mark left at the moment of finishing (this
 * content, step FINISH). A reload can land before the finish call reaches the
 * server; the mark still opens the finish view, and the finish is sent again
 * (recording it twice is harmless).
 */
export function isFinishMark(state: unknown, fingerprint: string): boolean {
  if (!state || typeof state !== "object") return false;
  const st = state as Partial<Stored>;
  return st.hx === 1 && st.v === fingerprint && st.step === FINISH;
}
