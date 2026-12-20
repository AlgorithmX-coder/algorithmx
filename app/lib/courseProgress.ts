import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { countsToCourse, moduleListFor } from "@/app/lib/courseModules";
import { editionOf } from "@/app/ai-fluent/library/editions";
import { CORE_MODULES, FINISH_MODULE, MIN_CHOSEN_PASSED, isChoosable } from "@/app/ai-fluent/library/catalogue";

/* How far one enrolment has got, as "done of total" modules, by its
 * course's own rule. AI Fluent's edition 2 (the module library) is counted
 * by its completion rule: the core modules, the finish, and four chosen
 * (editionTwoComplete), so a learner who passed more than four chosen is
 * still "10 of 10", never more. Every other enrolment counts the modules in
 * its course's list; AI Cleared's optional add-ons never count. Used by
 * the company's team register and the staff lookup. */

export const EDITION_TWO_TOTAL = CORE_MODULES.length + 1 + MIN_CHOSEN_PASSED;

export function modulesProgress(course: CourseSlug, edition: number | null | undefined, modules: readonly { module: number; completedAt: Date | null }[]): { done: number; total: number } {
  const passed = new Set(modules.filter((m) => m.completedAt).map((m) => m.module));
  if (course === "ai-fluent" && editionOf(edition) === 2) {
    const core = CORE_MODULES.filter((n) => passed.has(n)).length;
    const finish = passed.has(FINISH_MODULE) ? 1 : 0;
    const chosen = [...passed].filter(isChoosable).length;
    return { done: core + finish + Math.min(chosen, MIN_CHOSEN_PASSED), total: EDITION_TWO_TOTAL };
  }
  return { done: [...passed].filter((n) => countsToCourse(course, n)).length, total: moduleListFor(course).filter((m) => m.available).length };
}
