import { MAX_SUMMARISE_TEXT, MIN_SELECTION, tidy } from "@/app/lib/summariseNote";
import { hasAiSummary } from "./notes";

/* "Summarise to notes" in the course player (Cyber Awareness, UAT 12-25):
 * the pure parts, so they can be tested without a browser. The learner
 * highlights lesson text on a Learn screen, a pill offers to summarise it,
 * and the note streams in from /api/cyber-awareness/summarise. */

export const SUMMARISE_URL = "/api/cyber-awareness/summarise";

/* Only ever on a Learn screen of a course that opts in: never Practise or
 * Prove, where the learner types their own words and none of them may be
 * sent to the model. */
export function summaryOffered(course: string, screenKind: string): boolean {
  return hasAiSummary(course) && screenKind === "learn";
}

/* The text a selection offers, or null: long enough to be worth a note,
 * wholly inside the Learn content, and touching nothing the learner can
 * type in. */
export function pickSelection(s: { text: string; inside: boolean; editable: boolean }): string | null {
  if (!s.inside || s.editable) return null;
  const text = s.text.trim();
  return text.length >= MIN_SELECTION ? text : null;
}

export type Box = { left: number; top: number; width: number; bottom: number };

/* Where the pill sits: centred above the selection, kept on screen by
 * margin on every side; below the selection when there is no room above.
 * x is the pill's centre; y is its bottom edge when above, its top edge
 * when below. */
export function pillPlace(rect: Box, view: { width: number; height: number }, pill: { width: number; height: number }, margin = 8, gap = 10): { x: number; y: number; below: boolean } {
  const half = pill.width / 2;
  const lo = margin + half;
  const hi = view.width - margin - half;
  const x = lo > hi ? view.width / 2 : Math.min(Math.max(rect.left + rect.width / 2, lo), hi);
  const above = rect.top - gap;
  if (above - pill.height >= margin) return { x, y: Math.min(above, view.height - margin), below: false };
  const below = Math.max(margin, Math.min(rect.bottom + gap, view.height - margin - pill.height));
  return { x, y: below, below: true };
}

export const SUMMARY_WORKING = "Summarising your highlight.";
export const SUMMARY_SAVED = "Summary saved to your notes.";
export const SUMMARY_ALLOWANCE = "Today's AI allowance is used up, so your highlight is kept as the note.";
export const SUMMARY_FALLBACK = "The summary did not come through, so your highlight is kept as the note.";
export const SUMMARY_PREVIEW = "Preview: no summary is made here, so your highlight is kept as the note.";

/* Make the note. Live, the passage goes to the note maker and the reply
 * streams in (onText gets the whole note so far); the daily limit, any
 * refusal and any failure keep the tidied highlight, with a calm word.
 * A dev preview sends nothing and keeps the highlight. Never throws. */
export async function summariseHighlight(o: {
  title: string;
  text: string;
  live: boolean;
  onText?: (soFar: string) => void;
  fetcher?: typeof fetch;
}): Promise<{ body: string; notice: string | null }> {
  const kept = tidy(o.text);
  if (!o.live) return { body: kept, notice: SUMMARY_PREVIEW };
  const fetcher = o.fetcher ?? fetch;
  try {
    const res = await fetcher(SUMMARISE_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: o.title.slice(0, 200), text: o.text.slice(0, MAX_SUMMARISE_TEXT) }),
    });
    if (!res.ok || !res.body) return { body: kept, notice: res.status === 429 ? SUMMARY_ALLOWANCE : SUMMARY_FALLBACK };
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let acc = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      acc += dec.decode(value, { stream: true });
      o.onText?.(acc);
    }
    acc += dec.decode();
    return acc.trim() ? { body: acc.trim(), notice: null } : { body: kept, notice: SUMMARY_FALLBACK };
  } catch {
    return { body: kept, notice: SUMMARY_FALLBACK };
  }
}
