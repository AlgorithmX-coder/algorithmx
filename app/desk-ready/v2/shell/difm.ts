/* "Do it for me" finishing rules, kept pure so they can be tested.
 *
 * The step's own check can pass part-way through Do it for me (an auto
 * step settles on each event), which shows "Done for you" and the Next
 * step button while the last few actions are still playing. Pressing Next
 * then moved on, and when the actions finished the old step's "Done for
 * you" message was written over the new step. Two rules stop that: Next
 * waits until Do it for me has finished, and a run that finishes on a
 * different step from the one it began on says nothing. */

export type DifmEnd = "skip" | "did" | "nudge";

/** What to show when Do it for me finishes its actions. */
export function difmEnd(startedAt: number, nowAt: number, status: "pass" | "fail" | "pending"): DifmEnd {
  if (startedAt !== nowAt) return "skip";
  return status === "pass" ? "did" : "nudge";
}

/** Whether the Next step button shows. */
export function showNext(done: boolean, busy: boolean, at: number, total: number): boolean {
  return done && !busy && at < total - 1;
}
