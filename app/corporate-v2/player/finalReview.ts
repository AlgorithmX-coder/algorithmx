/* AI Cleared's final assessment, failed: which questions were wrong, the
 * right answer to each, and which module to go back to. A final item names
 * the module it came from with `from` (a module id); an item without one is
 * from the final module's own bank. The learner reads a module's place in
 * the running order ("Module 3"), never its id. */

import type { DataClass, ProveItem } from "@/app/ai-cleared/engine/types";
import { MODULE_LIST, placeOf, type ModuleSummary } from "@/app/ai-cleared/moduleList";
import { isRight } from "./prove";

export type ReviewModule = { n: number; place: number; title: string };

export type MissedQuestion = {
  /* the question as the learner saw it: the situation, when there is one,
   * then the question */
  scenario?: string;
  stem: string;
  /* the right answer, in the learner's words */
  answer: string;
  back: ReviewModule;
};

export type FinalReview = {
  missed: MissedQuestion[];
  /* each module to go back to once, in the running order */
  modules: ReviewModule[];
};

export function finalReview(
  items: ProveItem[],
  answers: (string | null)[],
  finalModule: number,
  names: Record<DataClass, string>,
  t: (s: string) => string,
  list: ModuleSummary[] = MODULE_LIST,
): FinalReview {
  const moduleOf = (n: number): ReviewModule => ({ n, place: placeOf(n, list), title: list.find((m) => m.n === n)?.title ?? "" });
  const missed: MissedQuestion[] = [];
  items.forEach((q, i) => {
    if (isRight(q, answers[i] ?? null)) return;
    const back = moduleOf(q.from ?? finalModule);
    if (q.kind === "classify") missed.push({ stem: t(q.stem), answer: names[q.answer], back });
    else missed.push({ scenario: q.scenario ? t(q.scenario) : undefined, stem: t(q.stem), answer: t(q.options[q.answer]), back });
  });
  const seen = new Map<number, ReviewModule>();
  for (const m of missed) seen.set(m.back.n, m.back);
  const modules = [...seen.values()].sort((a, b) => a.place - b.place);
  return { missed, modules };
}
