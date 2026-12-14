import type { ProveItem } from "@/app/ai-cleared/engine/types";

/* A Prove question with no situation line above it can run to several
 * lines (every Cyber Awareness item does). Set as the large accent heading
 * it reads too heavy, so past this many characters it takes the situation
 * line's size and style instead (bold ink). Short questions, and every
 * question with a situation above it, keep the large heading. */
export const LONG_STEM_CHARS = 110;

/* `stem` is the question as shown (placeholders filled). */
export function isLongStem(q: ProveItem, stem: string): boolean {
  return q.kind === "choose" && !q.scenario && stem.length > LONG_STEM_CHARS;
}
