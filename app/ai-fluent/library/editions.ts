import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { FLUENT_MODULE_LIST } from "../manifests";
import { CORE_MODULES, FINISH_MODULE, LIBRARY, MIN_CHOSEN_PASSED, isChoosable, libraryFor, libraryModule, type LibraryModule } from "./catalogue";

/* AI Fluent's two editions. Edition 1 is the nine-module course, exactly
 * as it was: every enrolment made before the library is on it, and stays
 * on it. Edition 2 is the library: the five core modules, the skills and
 * jobs the learner ticks, and the finish. The enrolment carries its
 * edition (Enrolment.edition); the server reads it and decides what a
 * learner may open and what counts. Plain functions, so the routes, the
 * pages and the tests share them. */

export type Edition = 1 | 2;

/* Anything that is not 2 is edition 1, so a missing or odd value can only
 * ever give the course a learner already had. */
export function editionOf(v: number | null | undefined): Edition {
  return v === 2 ? 2 : 1;
}

/* The module that carries the final assessment and gives the final score. */
export function finalModuleFor(edition: Edition): number {
  return edition === 2 ? FINISH_MODULE : 9;
}

const summary = (m: LibraryModule): ModuleSummary => ({ n: m.n, title: m.title, minutes: m.minutes, available: m.available });

/* Every module a learner on this edition may open: edition 1's nine, or
 * every available library module (a module they did not tick stays open
 * to them; ticking only shapes their course home). */
export function editionModules(edition: Edition, preview: boolean): ModuleSummary[] {
  if (edition === 1) return FLUENT_MODULE_LIST;
  return libraryFor(preview).filter((m) => m.available).map(summary);
}

/* The server's check on any module number a request carries. */
export function isModuleInEdition(edition: Edition, n: number, preview: boolean): boolean {
  if (!Number.isInteger(n)) return false;
  return editionModules(edition, preview).some((m) => m.n === n);
}

/* The ticked list as the server keeps it: choosable, available, no
 * repeats, in catalogue order. Anything else in what the browser sent is
 * dropped. */
export function cleanPicks(raw: readonly unknown[], preview: boolean): number[] {
  const open = new Set(libraryFor(preview).filter((m) => m.available).map((m) => m.n));
  const wanted = new Set(raw.filter((v): v is number => typeof v === "number" && Number.isInteger(v) && isChoosable(v) && open.has(v)));
  return LIBRARY.filter((m) => wanted.has(m.n)).map((m) => m.n);
}

/* The modules an edition 2 learner's course home shows, in order: the core,
 * then what they ticked, then any skill or job they have started or passed
 * without ticking it (unticking never hides progress), then the finish.
 * Edition 1 is the nine. */
export function courseList(edition: Edition, picks: readonly number[], started: readonly number[], preview: boolean): ModuleSummary[] {
  if (edition === 1) return FLUENT_MODULE_LIST;
  const lib = libraryFor(preview);
  const ticked = new Set(picks);
  const begun = new Set(started);
  const pick = (m: LibraryModule) => m.available && (m.group === "core" || m.group === "finish" || ticked.has(m.n) || begun.has(m.n));
  const order = (m: LibraryModule) => (m.group === "core" ? 0 : m.group === "finish" ? 3 : ticked.has(m.n) ? 1 : 2);
  return lib
    .filter(pick)
    .sort((a, b) => order(a) - order(b) || a.n - b.n)
    .map(summary);
}

/* Edition 2's completion rule: all five core modules, the finish, and at
 * least four passed from the skills and jobs. Passed is a module with a
 * completion date. Every passed skill or job counts, ticked or not. */
export function editionTwoComplete(passed: Iterable<number>): boolean {
  const done = new Set(passed);
  if (!CORE_MODULES.every((n) => done.has(n))) return false;
  if (!done.has(FINISH_MODULE)) return false;
  let chosen = 0;
  for (const n of done) if (isChoosable(n)) chosen++;
  return chosen >= MIN_CHOSEN_PASSED;
}

/* What an edition 2 certificate lists: every library module passed, in
 * catalogue order, and their minutes together. */
export function passedForCertificate(passed: Iterable<number>): { modules: { n: number; title: string; minutes: number }[]; minutes: number } {
  const done = new Set(passed);
  const modules = LIBRARY.filter((m) => done.has(m.n)).map((m) => ({ n: m.n, title: m.title, minutes: m.minutes }));
  return { modules, minutes: modules.reduce((a, m) => a + m.minutes, 0) };
}

export { libraryModule };
