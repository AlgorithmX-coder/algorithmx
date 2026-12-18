import type { DoStep } from "./types";

/* Who may write back during a Do it step: only the colleagues the step
 * brings with it (the reply rules in its seed, or in the seed of the run
 * of steps it carries on from). Every rule stays on the one remembered
 * computer, so without this an email that happened to match an older
 * step's rule (Module 1's timesheet to Priya, attached again by mistake in
 * Module 2) set off that step's answer. */
export function stepAnswers(steps: DoStep[], at: number): string[] {
  for (let i = Math.min(at, steps.length - 1); i >= 0; i--) {
    const s = steps[i];
    if (s.kind === "sim" && s.seed) return (s.seed.needs?.rules ?? []).map((r) => r.id);
  }
  return [];
}
