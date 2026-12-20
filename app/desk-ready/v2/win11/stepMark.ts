/* Which lesson step a colleague's answer was set off on.
 *
 * When a step starts, answers still on their way are settled (Outlook's
 * settlePending, Teams' settleTeamsPending): one from another step comes in
 * quietly, straight away. But a step with a story clock starts its clock
 * again on a reload, so an answer to a message sent on that same step
 * looked "sent after now" and came in quietly too, with no pop-up, while the
 * learner was still on the step waiting for it. So each answer remembers
 * the step it was sent on (SimHandle.stepMark), and on a reload of that step
 * it keeps coming the usual way. Answers saved before the mark existed have
 * none, and are settled as before. */

interface Waiting {
  ruleId: string;
  dueAt: number;
  /** The lesson step it was sent on, when the simulator knew it. */
  step?: string;
}

/** `after` with every answer not already in `before` marked with `step`. */
export function markNew<P extends Waiting>(before: readonly P[], after: P[], step: string | undefined): P[] {
  if (!step || after === before) return after;
  let changed = false;
  const out = after.map((p) => {
    if (p.step || before.includes(p)) return p;
    changed = true;
    return { ...p, step };
  });
  return changed ? out : after;
}

/** When a step starts: the answers that keep coming (`keep`) and the ones
 *  to put in at once, quietly (`settle`). An answer marked with this step
 *  keeps coming; if the step's clock started again after it was sent, it is
 *  due its usual wait from now, so it never comes in dated after the clock.
 *  Any other keeps coming only when it is one of this step's own rules
 *  (`own`) and was sent before now (as #1605 and #1608 settled them). */
export function splitPending<P extends Waiting>(pending: readonly P[], sentAt: (p: P) => number, now: number, own: readonly string[], step: string | undefined): { keep: P[]; settle: P[] } {
  const keep: P[] = [];
  const settle: P[] = [];
  for (const p of pending) {
    if (step && p.step === step) {
      const s = sentAt(p);
      keep.push(s > now ? { ...p, dueAt: now + (p.dueAt - s) } : p);
    } else if (own.includes(p.ruleId) && sentAt(p) <= now) keep.push(p);
    else settle.push(p);
  }
  return { keep, settle };
}

/** True when splitPending changed nothing. */
export const unchanged = <P>(pending: readonly P[], keep: readonly P[]) => keep.length === pending.length && keep.every((p, i) => p === pending[i]);
