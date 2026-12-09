/* What finishing Desk Ready means, in one place, so the course home, the
 * finish screens and the certificate count the same thing. Pure data: no
 * Prisma, no React, so the client and the server can both import it.
 *
 * The course is all fourteen modules (Module 0 to Module 13) AND the final
 * task, "Monday morning at the desk", passed at 7 of its 9 jobs. Each of
 * those is one id in the learner's account list (DeskProgress, through
 * /api/desk/progress): "m5done" when a module's last screen, its wrap up,
 * is reached, and "finalj1" when the final task is passed. The certificate
 * reads only the account's list, never the browser's. */

export const DESK_MODULE_COUNT = 14;

/** "m0" to "m13", as the syllabus names them. */
export const DESK_MODULE_IDS: readonly string[] = Array.from({ length: DESK_MODULE_COUNT }, (_, i) => `m${i}`);

/** The final task passed (v2/shell/home.ts FINAL_DONE, the same id). */
export const DESK_FINAL_DONE = "finalj1";

/** The id a module's wrap up records: "m5done". */
export const moduleDoneId = (moduleId: string) => `${moduleId}done`;

/** Every id the whole course needs. */
export const DESK_REQUIRED_IDS: readonly string[] = [...DESK_MODULE_IDS.map(moduleDoneId), DESK_FINAL_DONE];

/** Whether a list of finished ids is the whole course. */
export function isDeskCourseFinished(done: Iterable<string>): boolean {
  const have = new Set(done);
  return DESK_REQUIRED_IDS.every((id) => have.has(id));
}

/** How many of the fourteen modules the list shows finished. */
export function deskModulesFinished(done: Iterable<string>): number {
  const have = new Set(done);
  return DESK_MODULE_IDS.filter((id) => have.has(moduleDoneId(id))).length;
}

/** The day the whole course was finished (the latest of the required
 *  rows), or null while any of them is missing. */
export function deskFinishedOn(rows: readonly { itemId: string; completedAt: Date }[]): Date | null {
  const need = new Set(DESK_REQUIRED_IDS);
  const got = new Map<string, Date>();
  for (const r of rows) if (need.has(r.itemId)) got.set(r.itemId, r.completedAt);
  if (got.size < need.size) return null;
  let latest: Date | null = null;
  for (const d of got.values()) if (!latest || d > latest) latest = d;
  return latest;
}
