import { editionTwoComplete } from "@/app/ai-fluent/library/catalogue";
import type { CertifiedCourseSlug } from "@/app/ai-cleared/engine/courses";

/* AI Fluent's library (edition 2): whether the course is complete once this
 * pass counts, and whether this pass is what completed it. A module
 * replayed after the course was complete leaves `completedNow` false, so
 * the result screen never says "That completes the course" twice. `done`:
 * the modules passed before this pass. */
export function libraryCompletion(done: readonly number[], module: number, passed: boolean): { courseDone: boolean; completedNow: boolean } {
  const courseDone = passed && editionTwoComplete([...done, module]);
  return { courseDone, completedNow: courseDone && !editionTwoComplete(done) };
}

/** The one sentence the result screen says on the pass that completes the
 * library course, whether that is the finish or an ordinary module. */
export const COMPLETES_LINE = "That completes the course, and it is on your record.";

/** The module that ends the course, for the stamp: one with a final
 * assessment, or the course's last module by its definition. Cyber
 * Awareness's Module 8 has an ordinary Prove but still closes the course. */
export function endsCourse(p: { isFinal: boolean; n: number; finalModule: number }): boolean {
  return p.isFinal || p.n === p.finalModule;
}

/** The result screen's stamp (the chip, and the coach's title). "Course
 * complete" only on the pass that completes the course: in the library
 * that is completedNow, whichever module it is, so a replay says the
 * module is done; elsewhere the final module, once every module is done. */
export function resultStamp(p: { passed: boolean; library: boolean; completedNow: boolean; isFinal: boolean; courseDone: boolean; addon: boolean; doneWord: string }): string {
  if (!p.passed) return p.addon ? "Not yet" : `Not yet ${p.doneWord}`;
  if (p.library ? p.completedNow : p.isFinal && p.courseDone) return "Course complete";
  return p.addon ? "Add-on done" : `Module ${p.doneWord}`;
}

/* The courses that issue a certificate, each on its own certificate page. */
const CERTIFIED: readonly CertifiedCourseSlug[] = ["ai-cleared", "ai-fluent", "cyber-awareness"];

/* AI Cleared, AI Fluent and Cyber Awareness: the result screen offers the
 * course's certificate on the pass that leaves the course complete (and on
 * a replay after it), never on an add-on, and only while the course issues
 * certificates (the course definition's `certificate`). */
export function certificateReady(p: { passed: boolean; courseDone: boolean; addon: boolean; course: string; certificate: boolean }): boolean {
  return p.passed && p.courseDone && !p.addon && (CERTIFIED as readonly string[]).includes(p.course) && p.certificate;
}
