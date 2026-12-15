import { accountOfTier, type Account, type ReframeRequest } from "@/app/ai-cleared/engine/types";

/* AI Cleared Module 3, "Get the answer without the data": the plain logic
 * behind the reframe practice, kept out of the component so it can be
 * tested. One pick per request; the tool then answers the clean prompt
 * whatever was picked, so every request ends with the result in hand.
 * Each request is on a named account, and the account decides what may go
 * in: work data in the company's account, nothing from work in a personal
 * one, and health, pay, bank details and client secrets only with a yes. */

export type ReframeTone = "ok" | "warn" | "crit";

export const OPTION_LETTERS = ["A", "B", "C", "D", "E"] as const;

export function accountOf(req: ReframeRequest): Account {
  return accountOfTier(req.tier);
}

export function isRightPick(req: ReframeRequest, picked: number | null): boolean {
  return picked === req.answer;
}

/* The verdict's colour: a RESTRICTED leak is critical anywhere, and so is
 * client data in a personal account; anything else that is not the answer
 * is a warning. */
export function reframeTone(req: ReframeRequest, picked: number): ReframeTone {
  if (picked === req.answer) return "ok";
  const leaks = req.options[picked]?.leaks;
  if (leaks === "R") return "crit";
  if (leaks === "C" && accountOf(req) === "personal") return "crit";
  return "warn";
}

/* The verdict's heading. Class names are left as {{class.*}} slots for
 * the player's fill, so a company's own names for its classes show. */
export function reframeTitle(req: ReframeRequest, picked: number): string {
  const personal = accountOf(req) === "personal";
  if (picked === req.answer) return personal ? "Same result, nothing from work in it." : "Same result, nothing that needs a yes.";
  const leaks = req.options[picked]?.leaks;
  if (leaks === "R") return "That puts {{class.R}} data in the prompt.";
  if (leaks === "C") return personal ? "That puts {{class.C}} data into a personal account." : "That puts {{class.C}} data in the prompt.";
  if (leaks === "I") return personal ? "That puts work data into a personal account." : "More company data than the task needs.";
  return personal ? "Nothing given away, and no result either." : "Nothing given away, but less help than you could have had.";
}

/* Which account the request is on, said plainly, for the coach. */
export function accountLine(req: ReframeRequest): string {
  return accountOf(req) === "work"
    ? "You are in {{tool}} on the account your company gave you. Work details can go in; health, pay, bank details and client secrets need a yes."
    : "You are in {{tool}} on your own personal account. Nothing from work goes in here.";
}

/* The question over the three ways of asking, before a pick. */
export function pickLine(req: ReframeRequest): string {
  return accountOf(req) === "work"
    ? "The prompt you were about to send is in the box, not sent. Which of these gets the result without anything that needs a yes?"
    : "The prompt you were about to send is in the box, not sent. Which of these gets the same result with nothing from work in it?";
}

/* How an option button reads once a pick is made. */
export function optionState(k: number, picked: number | null, answer: number): "" | "right" | "wrong" {
  if (picked === null) return "";
  if (k === answer) return "right";
  return k === picked ? "wrong" : "";
}

export function nextLabel(i: number, total: number): string {
  return i >= total - 1 ? "Continue to Prove" : "Next request";
}

/* The data from the reflex that appears in a piece of text, matched
 * whole-word and without regard to case. */
export function factsIn(text: string, facts: string[]): string[] {
  const t = text.toLowerCase();
  return facts.filter((f) => {
    const esc = f.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`).test(t);
  });
}
