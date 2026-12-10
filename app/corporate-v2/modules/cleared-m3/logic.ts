import type { ReframeRequest } from "@/app/ai-cleared/engine/types";

/* AI Cleared Module 3, "Get the answer without the data": the plain logic
 * behind the reframe practice, kept out of the component so it can be
 * tested. One pick per request; the tool then answers the clean prompt
 * whatever was picked, so every request ends with the result in hand. */

export type ReframeTone = "ok" | "warn" | "crit";

export const OPTION_LETTERS = ["A", "B", "C", "D", "E"] as const;

export function isRightPick(req: ReframeRequest, picked: number | null): boolean {
  return picked === req.answer;
}

/* The verdict's colour: a RESTRICTED leak is critical, anything else that
 * is not the answer a warning. */
export function reframeTone(req: ReframeRequest, picked: number): ReframeTone {
  if (picked === req.answer) return "ok";
  return req.options[picked]?.leaks === "R" ? "crit" : "warn";
}

/* The verdict's heading. Class names are left as {{class.*}} slots for
 * the player's fill, so a firm's own names for its classes show. */
export function reframeTitle(req: ReframeRequest, picked: number): string {
  if (picked === req.answer) return "Same result, no company data.";
  const leaks = req.options[picked]?.leaks;
  if (leaks === "R") return "That puts {{class.R}} data in the prompt.";
  if (leaks === "C") return "That puts {{class.C}} data in the prompt.";
  if (leaks === "I") return "More company data than the task needs.";
  return "Nothing given away, and no result either.";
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

/* The company data from the reflex that appears in a piece of text,
 * matched whole-word and without regard to case. */
export function factsIn(text: string, facts: string[]): string[] {
  const t = text.toLowerCase();
  return facts.filter((f) => {
    const esc = f.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z0-9])${esc}($|[^a-z0-9])`).test(t);
  });
}
