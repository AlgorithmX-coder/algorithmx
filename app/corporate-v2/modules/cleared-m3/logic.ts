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

/* ---- the order the ways of asking are shown in (UAT 12-24) ----
 * Authored, the better way was B in five requests of six, so a learner
 * could pick B without reading. Each learner gets their own order, the same
 * every visit (seeded from who they are and which practice it is), and the
 * better way is spread across the letters: over the requests each letter
 * holds it as evenly as the count allows. Picks are still stored and marked
 * by the authored index; only the letters on screen move. */

/* FNV-1a, 32-bit: a stable number from a string. */
function hashOf(s: string): number {
  let h = 0x811c9dc5;
  for (let k = 0; k < s.length; k++) {
    h ^= s.charCodeAt(k);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/* mulberry32: a small seeded generator, 0 <= x < 1. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(xs: T[], rnd: () => number): T[] {
  const out = xs.slice();
  for (let k = out.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [out[k], out[j]] = [out[j], out[k]];
  }
  return out;
}

/** For each request, the authored option indices in the order they are
 * shown. The better way lands on each letter in turn (0, 1, 2, 0, 1, 2 for
 * six requests of three), shuffled by the seed; the others fill the rest in
 * a seeded order. */
export function optionOrders(requests: Pick<ReframeRequest, "options" | "answer">[], seed: string): number[][] {
  const rnd = seeded(hashOf(seed));
  const width = Math.max(1, ...requests.map((r) => r.options.length));
  const slots = shuffled(
    requests.map((_, k) => k % width),
    rnd,
  );
  return requests.map((r, k) => {
    const n = r.options.length;
    const at = slots[k] % n;
    const rest = shuffled(
      r.options.map((_, o) => o).filter((o) => o !== r.answer),
      rnd,
    );
    rest.splice(at, 0, r.answer);
    return rest;
  });
}

/** The letter an authored option shows under, given the request's order. */
export function letterOf(order: number[], option: number): string {
  return OPTION_LETTERS[Math.max(0, order.indexOf(option))];
}

/** The question over the ways of asking, without the line before it. */
export function pickQuestion(req: ReframeRequest): string {
  return pickLine(req).replace(/^.*?not sent\.\s*/, "");
}
