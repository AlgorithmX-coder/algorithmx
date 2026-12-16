import { editionTwoComplete } from "@/app/ai-fluent/library/catalogue";

/* AI Fluent's library (edition 2): whether the course is complete once this
 * pass counts, and whether this pass is what completed it. A module
 * replayed after the course was complete leaves `completedNow` false, so
 * the result screen never says "That completes the course" twice. `done`:
 * the modules passed before this pass. */
export function libraryCompletion(done: readonly number[], module: number, passed: boolean): { courseDone: boolean; completedNow: boolean } {
  const courseDone = passed && editionTwoComplete([...done, module]);
  return { courseDone, completedNow: courseDone && !editionTwoComplete(done) };
}
