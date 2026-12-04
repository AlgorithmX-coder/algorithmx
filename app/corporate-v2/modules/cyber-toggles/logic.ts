import type { LearnScreen } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_7 } from "@/app/cyber-awareness/manifests/module7";
import { AWARENESS_MODULE_8 } from "@/app/cyber-awareness/manifests/module8";

/* Cyber Awareness Modules 7 and 8 have a "toggles" Learn screen that is
 * not about software: "Feels like / Proves" about a call (M7) and "You
 * think / Report it" (M8). The v2 player gives them the reading-page
 * treatment (learn/Learn.tsx) instead of a software view: every item on
 * the page at once, each a switch that turns its first words into the
 * second, split at most four to a screen like the player's cards. */

type Toggles = Extract<LearnScreen, { kind: "toggles" }>;

const labelsOf = (s: Pick<Toggles, "toggles">) => s.toggles.map((g) => g.label).join("|");
const READING = [AWARENESS_MODULE_7, AWARENESS_MODULE_8].flatMap((m) => m.learn.filter((l): l is Toggles => l.kind === "toggles").map(labelsOf));

/** True for the toggles screens that are a reading page, not software. */
export function isReadingToggles(L: LearnScreen): boolean {
  return L.kind === "toggles" && READING.includes(labelsOf(L));
}

/** "Feels like: it is definitely her." is a tag ("Feels like") and the
 * words after it. Words without a short lead-in are all text. Nothing is
 * reworded: tag + ": " + text is the manifest's string. */
export function splitTag(s: string): { tag?: string; text: string } {
  const m = s.match(/^([A-Z][A-Za-z ]{1,20}): ([\s\S]+)$/);
  return m ? { tag: m[1], text: m[2] } : { text: s };
}
