import type { Phase } from "@/app/ai-cleared/engine/types";

/* Which phase the ticks treat as the one in hand: the coach's "This module"
 * list and the top bar's steps tick every phase before it. On the result
 * after a Prove that did not pass, Prove is not done: it is still the one in
 * hand (UAT 12-22: a failed Prove showed a green tick while the page said
 * "Not yet done"). A pass ticks all three, as before. */

export const PHASE_ORDER: Phase[] = ["learn", "practise", "prove", "done"];

export function phaseMark(phase: Phase, passed: boolean): number {
  if (phase === "done" && !passed) return PHASE_ORDER.indexOf("prove");
  return PHASE_ORDER.indexOf(phase);
}
