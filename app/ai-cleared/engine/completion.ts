import type { ModuleSummary } from "../manifests";

/* When a firm course is complete, and what happens when modules are added.
 *
 * AI Cleared grew from five modules to seven in December 2026 (Module 6,
 * When AI acts for you; Module 7, Meetings, voices and fakes). The rules:
 *
 *  1. A course is complete when every module in its list has a completion
 *     date (courseDone). Module 5 keeps the final assessment.
 *  2. Completion is a date on the enrolment, stamped once by
 *     completeIfFinished (app/lib/aiCleared.ts) and never cleared by
 *     anything. So a learner who finished the five keeps "complete", their
 *     certificate (issued from that date) and the "Finished" mark in their
 *     company's register. Nothing re-checks a complete course against a
 *     longer list.
 *  3. For that learner, Modules 6 and 7 are offered on the course home as
 *     new modules, never owed (ConsoleHome); taking them changes nothing
 *     about the certificate they hold.
 *  4. A learner part way keeps every module they finished; they now finish
 *     when all seven are done.
 *  5. The certificate says what was done by its completion date: the seven
 *     topics for a learner who finished all seven by then, the five-module
 *     wording it always had for one who finished the five (clearedEdition
 *     in app/lib/aiClearedCertificate.ts).
 *
 * Tested in completion.test.ts. */

export function courseDone(list: ModuleSummary[], doneModules: ReadonlySet<number>): boolean {
  const available = list.filter((m) => m.available);
  /* A course still releasing modules (Cyber Awareness ships one at a
   * time) is never complete: finishing Module 1 of 8 must not stamp the
   * enrolment done. */
  return available.length > 0 && available.length === list.length && available.every((m) => doneModules.has(m.n));
}

/* Whether the enrolment is complete now: already stamped, or every module
 * done. A stamp is never taken back. */
export function isComplete(stampedAt: Date | null | undefined, list: ModuleSummary[], doneModules: ReadonlySet<number>): boolean {
  return !!stampedAt || courseDone(list, doneModules);
}
