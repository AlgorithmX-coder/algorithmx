import type { AgentStep, ApprovalChoice, ApprovalChoiceId, ApprovalsPractise } from "@/app/ai-cleared/engine/types";

/* AI Cleared Module 6, "When AI acts for you": the approvals practice.
 * Pure logic, so the run can be tested without a screen.
 *
 * The run: the tool takes the job's steps in order. A step without a card
 * it takes alone; a step with a card waits for the learner. A pick is
 * graded; a wrong pick shows why and can be made again; after a best or
 * ok pick the learner moves on. "Stop the run" ends it there. The
 * practice is done once every card is passed, or the run was stopped. */

export type Picks = Partial<Record<number, ApprovalChoiceId>>;

/* The steps that wait for the learner, by index into practise.steps. */
export function cardSteps(pr: ApprovalsPractise): number[] {
  return pr.steps.map((s, i) => (s.card ? i : -1)).filter((i) => i >= 0);
}

export function choiceOf(step: AgentStep, id: ApprovalChoiceId | undefined): ApprovalChoice | undefined {
  return id ? step.card?.choices.find((c) => c.id === id) : undefined;
}

/* A pick that lets the run go on (best or ok). */
export function settled(step: AgentStep, id: ApprovalChoiceId | undefined): boolean {
  const c = choiceOf(step, id);
  return !!c && c.grade !== "wrong";
}

/* Where the run is, given how many cards the learner has moved past:
 * the card they are on, the steps shown in the log so far, and whether the
 * run is over (every card passed, or a passed card stopped it). */
export function runState(pr: ApprovalsPractise, picks: Picks, passed: number): { current: number | null; shown: number; stopped: boolean; over: boolean } {
  const cards = cardSteps(pr);
  for (let k = 0; k < passed && k < cards.length; k++) {
    if (picks[cards[k]] === "stop") return { current: null, shown: cards[k] + 1, stopped: true, over: true };
  }
  if (passed >= cards.length) return { current: null, shown: pr.steps.length, stopped: false, over: true };
  const i = cards[passed];
  return { current: i, shown: i + 1, stopped: false, over: false };
}

/* The card's buttons lock once the best call is made. A wrong or ok pick
 * leaves them open. */
export function locked(step: AgentStep, id: ApprovalChoiceId | undefined): boolean {
  return choiceOf(step, id)?.grade === "best";
}

/* The learner may move past the card they are on once its pick is best or ok. */
export function canPass(pr: ApprovalsPractise, picks: Picks, passed: number): boolean {
  const i = cardSteps(pr)[passed];
  return i !== undefined && settled(pr.steps[i], picks[i]);
}

/* The coach's verdict for a pick. */
export const TONE = { best: "ok", ok: "warn", wrong: "crit" } as const;
export function verdictTitle(c: ApprovalChoice): string {
  if (c.grade === "best") return "Right call.";
  if (c.grade === "ok") return "Safe, but not the best call.";
  return "Not this one. Choose again.";
}

/* The words on each button, as approval cards in these tools say them. */
export const CHOICE_LABEL: Record<ApprovalChoiceId, string> = {
  once: "Allow once",
  always: "Always allow",
  deny: "Deny",
  stop: "Stop the run",
};

/* How many cards the learner settled on their first pick, for the
 * closing line. */
export function firstTry(pr: ApprovalsPractise, firstPicks: Picks): { right: number; of: number } {
  const cards = cardSteps(pr);
  const right = cards.filter((i) => {
    const c = choiceOf(pr.steps[i], firstPicks[i]);
    return !!c && c.grade === "best";
  }).length;
  return { right, of: cards.length };
}

/* Checks the manifest keeps: every card offers all four choices once, at
 * least one is best, and the last card is the one to stop on. */
export function problemsOf(pr: ApprovalsPractise): string[] {
  const out: string[] = [];
  const cards = cardSteps(pr);
  if (!cards.length) out.push("no approval cards");
  for (const i of cards) {
    const card = pr.steps[i].card!;
    const ids = card.choices.map((c) => c.id).sort().join(",");
    if (ids !== "always,deny,once,stop") out.push(`step ${i}: choices must be once, always, deny and stop`);
    if (!card.choices.some((c) => c.grade === "best")) out.push(`step ${i}: no best choice`);
    if (!card.rows.length) out.push(`step ${i}: no details`);
  }
  const last = cards[cards.length - 1];
  if (last !== undefined && pr.steps[last].card!.choices.find((c) => c.id === "stop")?.grade !== "best") out.push("the last card should be the one to stop on");
  /* Stopping ends the run, so before the last card it is never the pick
   * that moves on: the learner would miss the cards after it. */
  for (const i of cards.slice(0, -1)) if (pr.steps[i].card!.choices.find((c) => c.id === "stop")?.grade !== "wrong") out.push(`step ${i}: stopping here would end the run early`);
  return out;
}
