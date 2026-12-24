import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import { FLUENT_MODULE_LIST } from "../manifests";
import { FINISH_MODULE, LIBRARY, WORK_GROUPS, editionTwoComplete, isChoosable, libraryFor, libraryModule, type LibraryModule } from "./catalogue";
import { isTool } from "@/app/corporate-v2/player/toolChoice";

/* AI Fluent's two editions. Edition 1 is the nine-module course, exactly
 * as it was. Edition 2 is the library: the five core modules, the skills
 * and jobs the learner ticks, and the finish. The enrolment carries its
 * edition (Enrolment.edition); the server reads it and decides what a
 * learner may open and what counts. Plain functions, so the routes, the
 * pages and the tests share them.
 *
 * On 2026-12-24 (owner: course updates reach every existing account) every
 * edition 1 enrolment moved to the library, keeping its old rows for
 * modules 1 to 9, which never count in the library (switch.ts):
 *  - unfinished ones to 2;
 *  - finished or certified ones to 3, "the library, with a certificate
 *    from the earlier course". 3 is the library in every way (editionOf
 *    gives 2) except the certificate's words, which stay the nine
 *    modules' (certificateEditionOf gives 1). Their completion date and
 *    final score stand as they were.
 * No edition 1 rows remain; 1 stays for any odd or missing value. Nothing
 * writes 3 but that migration. */

export type Edition = 1 | 2;

/* The edition a learner's course is: what they may open and what counts.
 * 2 and 3 are the library. Anything else is edition 1, so a missing or
 * odd value can only ever give the course a learner already had. */
export function editionOf(v: number | null | undefined): Edition {
  return v === 2 || v === 3 ? 2 : 1;
}

/* The edition a certificate's words follow. 3 was certified (or finished)
 * on the nine modules before it moved to the library, so its certificate
 * keeps the nine modules' words: 1. Only 2 is a library certificate. */
export function certificateEditionOf(v: number | null | undefined): Edition {
  return v === 2 ? 2 : 1;
}

/* A learner moved to the library after finishing the earlier course (3):
 * their earlier certificate stays theirs, and the course home says so. */
export function hasEarlierCourseCertificate(v: number | null | undefined): boolean {
  return v === 3;
}

/* The module that carries the final assessment and gives the final score. */
export function finalModuleFor(edition: Edition): number {
  return edition === 2 ? FINISH_MODULE : 9;
}

/* Where a module's kind of work comes in the picker; the core and the
 * finish have none and sort by their own group. */
const workOrder = (m: LibraryModule) => {
  const i = WORK_GROUPS.findIndex((g) => g.id === m.work);
  return i < 0 ? WORK_GROUPS.length : i;
};

const summary = (m: LibraryModule): ModuleSummary => ({ n: m.n, title: m.title, minutes: m.minutes, available: m.available });

/* Every module a learner on this edition may open: edition 1's nine, or
 * every available library module (a module they did not tick still opens
 * by its address, numbered in the place it would take; ticking shapes
 * their course home). */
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
 * then their modules, then the finish. Their modules are exactly what they
 * ticked: unticking a module takes it off the course, begun or passed, and
 * ticking it again brings it back with its saved progress (progress is
 * never deleted, and every pass still counts: editionTwoComplete,
 * passedForCertificate). `opening`: modules that join wherever they are
 * ticked or not (the one the player has open). In the picker's order of
 * kinds of work (WORK_GROUPS), then by number. This order is the one rule
 * behind every "Module n" (learnerMap.ts): the home shows its stages in it
 * and never sorts them again. Edition 1 is the nine. */
export function courseList(edition: Edition, picks: readonly number[], opening: readonly number[], preview: boolean): ModuleSummary[] {
  if (edition === 1) return FLUENT_MODULE_LIST;
  const lib = libraryFor(preview);
  const ticked = new Set(picks);
  const open = new Set(opening);
  const pick = (m: LibraryModule) => m.available && (m.group === "core" || m.group === "finish" || ticked.has(m.n) || open.has(m.n));
  const order = (m: LibraryModule) => (m.group === "core" ? 0 : m.group === "finish" ? 2 : 1);
  return lib
    .filter(pick)
    .sort((a, b) => order(a) - order(b) || workOrder(a) - workOrder(b) || a.n - b.n)
    .map(summary);
}

/* Whether an edition 2 learner goes to the picker (/ai-fluent/start)
 * before their course home: their tool, its version or their modules are
 * not chosen yet. A learner moved from edition 1 has a tool but no version
 * and no modules, so they choose first. Edition 1 has no picker. */
export function needsPicker(e: { edition: number | null | undefined; tool?: string | null; toolPlan?: string | null; picks?: readonly number[] | null }): boolean {
  if (editionOf(e.edition) !== 2) return false;
  return !isTool(e.tool) || !e.toolPlan || (e.picks ?? []).length === 0;
}

/* Edition 2's completion rule lives with the catalogue (client-safe, so
 * the player can say "Course complete" by the same rule). */
export { editionTwoComplete };

/* What an edition 2 certificate lists: every library module passed, in
 * catalogue order, and their minutes together. */
export function passedForCertificate(passed: Iterable<number>): { modules: { n: number; title: string; minutes: number }[]; minutes: number } {
  const done = new Set(passed);
  const modules = LIBRARY.filter((m) => done.has(m.n)).map((m) => ({ n: m.n, title: m.title, minutes: m.minutes }));
  return { modules, minutes: modules.reduce((a, m) => a + m.minutes, 0) };
}

export { libraryModule };
