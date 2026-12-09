/* What finishing Cyber Explorers or Cyber Ops means, in one place, so the
 * course homes, the finish screens and the certificate all count the same
 * thing. Pure data and pure functions: no Prisma, no React, so a client
 * component and the server can both import it.
 *
 * Both courses are twenty units played in the browser: Cyber Explorers'
 * twenty cases, Cyber Ops' twenty modules. A unit is finished when the
 * server holds a record of it (a CourseUnitCompletion row, or for a child
 * profile a completed Progress row written before that table existed). The
 * course is finished when every unit from 1 to 20 is; the day it was
 * finished is the day the last of them was first finished. */

export type UnitCourse = "explorers" | "ops";

export const UNIT_COURSES: Record<UnitCourse, { units: number; product: string; unitWord: string }> = {
  /* the cases, in Progress under the "cyberexplorers" product */
  explorers: { units: 20, product: "cyberexplorers", unitWord: "case" },
  /* the modules, in Progress under the "cyberstart" product (Cyber Ops' old slug) */
  ops: { units: 20, product: "cyberstart", unitWord: "module" },
};

export function isUnitCourse(v: unknown): v is UnitCourse {
  return v === "explorers" || v === "ops";
}

export interface UnitDone {
  unit: number;
  completedAt: Date;
}

/** The first finish of each unit in range, by unit number. */
export function firstFinishes(course: UnitCourse, rows: readonly UnitDone[]): Map<number, Date> {
  const n = UNIT_COURSES[course].units;
  const out = new Map<number, Date>();
  for (const r of rows) {
    if (!Number.isInteger(r.unit) || r.unit < 1 || r.unit > n) continue;
    const had = out.get(r.unit);
    if (!had || r.completedAt < had) out.set(r.unit, r.completedAt);
  }
  return out;
}

/** How many different units are finished. */
export function unitsFinished(course: UnitCourse, rows: readonly UnitDone[]): number {
  return firstFinishes(course, rows).size;
}

/** The day the whole course was finished, or null while any unit is not. */
export function unitCourseFinishedOn(course: UnitCourse, rows: readonly UnitDone[]): Date | null {
  const firsts = firstFinishes(course, rows);
  if (firsts.size < UNIT_COURSES[course].units) return null;
  let latest: Date | null = null;
  for (const d of firsts.values()) if (!latest || d > latest) latest = d;
  return latest;
}
