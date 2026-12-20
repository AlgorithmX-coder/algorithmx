import type { Practise } from "@/app/ai-cleared/engine/types";
import { MADE_UP_CHIP, PRACTICE_SENDS, chipFor } from "./practice/disclosure";

/* The top bar chip on a module's Learn, Check and Result screens. A module
 * where any practice sends what the learner types to an AI model must not
 * say "nothing is sent" there: it shows the chip of that sending practice,
 * and with several, the one that says the most about what is sent (a
 * practice's own words before the general "use made-up details"). A module
 * that sends nothing returns undefined and keeps the shell's default. Each
 * practice step still sets its own chip. */
export function moduleChip(practises: Practise[]): string | undefined {
  const sending = practises.filter((p) => (PRACTICE_SENDS[p.kind]?.model ?? "none") !== "none");
  if (sending.length === 0) return undefined;
  const chips = sending.map((p) => chipFor(p));
  return chips.find((c) => c !== MADE_UP_CHIP) ?? MADE_UP_CHIP;
}
