import { MAX_CHOSEN, MIN_CHOSEN_PASSED } from "../library/catalogue";
import { isBegun, type SavedModule } from "../home/model";

/* The AI Fluent picker's rules, as plain functions the picker and the tests
 * share: choose at least four (all of them while fewer are open) and at
 * most MAX_CHOSEN at one time. Data only, safe on the client. */

export type PickLimit = {
  /* how many more to reach the minimum */
  short: number;
  /* how many over the most (only someone saved before the limit) */
  over: number;
  /* at or over the most: an unticked module cannot be ticked */
  full: boolean;
  canSave: boolean;
  /* the plain line the bar shows, or null */
  line: string | null;
};

export function pickLimit(count: number, open: number, max: number = MAX_CHOSEN): PickLimit {
  const need = Math.min(MIN_CHOSEN_PASSED, open);
  const short = Math.max(0, need - count);
  const over = Math.max(0, count - max);
  const full = count >= max;
  let line: string | null = null;
  if (short > 0) line = `Choose ${short} more to start.`;
  else if (over > 0) line = `You have ${count}, and up to ${max} can be chosen at one time. Untick ${over} to save.`;
  else if (full) line = `You have ${max}, the most at one time. Untick one to add another.`;
  return { short, over, full, canSave: short === 0 && over === 0, line };
}

/* What the picker shows on a module the learner has saved progress in, so
 * someone unticking it knows: "Done" (passed) or "Started" (real progress,
 * the course home's isBegun: past Learn, or a Learn screen past the first).
 * A module only opened shows nothing. */
export type ProgressMark = "done" | "started";
export const MARK_LABEL: Record<ProgressMark, string> = { done: "Done", started: "Started" };

export function progressMarks(saved: readonly SavedModule[]): Record<number, ProgressMark> {
  const marks: Record<number, ProgressMark> = {};
  for (const m of saved) {
    if (m.completedAt) marks[m.module] = "done";
    else if (isBegun(m)) marks[m.module] = "started";
  }
  return marks;
}

/* The step's lead line. */
export function workLead(editing: boolean, need: number, max: number = MAX_CHOSEN): string {
  return editing
    ? `Tick or untick as you like. Up to ${max} at a time. Your progress in a module is kept if you add it back.`
    : `Tick the things you do. Each one is a short module on that task. Choose ${need} to ${max}, and change them any time.`;
}
