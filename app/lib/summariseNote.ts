import { z } from "zod";

/* The note maker's fixed parts, shared by every course that offers
 * "Summarise to notes" (Cyber Pro's /api/pro/summarise and Cyber
 * Awareness's /api/cyber-awareness/summarise, through summariseRoute.ts)
 * so the two cannot drift. Pure: no database, no model, safe to import
 * on the client. */

/* What a summarise request carries: the lesson or screen title, and the
 * passage the learner highlighted. */
export const SummariseBody = z.object({
  title: z.string().min(1).max(200),
  text: z.string().min(1).max(6000),
});

/* The longest passage the client sends. */
export const MAX_SUMMARISE_TEXT = 6000;

/* Characters, so a stray click never offers a note. */
export const MIN_SELECTION = 12;

/* Tidy the raw highlight into a usable note when the model is unavailable:
 * collapse whitespace and keep it to a sensible length. */
export function tidy(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 400 ? clean.slice(0, 397).trimEnd() + "..." : clean;
}

export function summariseSystem(): string {
  return `You turn a passage a learner highlighted in a cyber security lesson into a short revision note.

How to write the note:
- Condense the passage to the key points only. Use 1 to 3 short bullet lines, each starting with "- ", or a single short sentence if that is enough.
- Plain English a non-technical adult can revise from later. Keep it tight.
- Keep ONLY facts that are in the passage. Do not add new facts, examples, figures or opinions, and do not pad it out.
- British spelling. Do not use em dashes.
- Output just the note. No preamble, no "Here is", no heading, no sign-off.`;
}

/* The user turn the model is given. */
export function summariseUserTurn(title: string, text: string): string {
  return `Passage to turn into a note (from the lesson "${title}"):\n\n${text}`;
}
