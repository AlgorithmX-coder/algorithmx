import { describe, expect, it } from "vitest";
import { UNIT_COURSES, firstFinishes, isUnitCourse, unitCourseFinishedOn, unitsFinished } from "./unitCourses";

/* What "finished" means for Cyber Explorers and Cyber Ops: every unit from
 * 1 to 20 recorded on the server, the day being the last of their first
 * finishes. */

const day = (d: number) => new Date(Date.UTC(2026, 10, d));
const all = (n = 20) => Array.from({ length: n }, (_, i) => ({ unit: i + 1, completedAt: day(i + 1) }));

describe("unitCourses", () => {
  it("both courses are twenty units", () => {
    expect(UNIT_COURSES.explorers.units).toBe(20);
    expect(UNIT_COURSES.ops.units).toBe(20);
  });

  it("knows its own courses only", () => {
    expect(isUnitCourse("explorers")).toBe(true);
    expect(isUnitCourse("ops")).toBe(true);
    for (const v of ["pro", "desk-ready", "", null, 3]) expect(isUnitCourse(v)).toBe(false);
  });

  it("nineteen of twenty is not finished", () => {
    expect(unitCourseFinishedOn("explorers", all(19))).toBeNull();
    expect(unitsFinished("explorers", all(19))).toBe(19);
  });

  it("twenty is finished, on the day of the last first finish", () => {
    expect(unitCourseFinishedOn("ops", all())).toEqual(day(20));
  });

  it("a unit done twice counts once, from its first finish", () => {
    const rows = [...all(), { unit: 20, completedAt: day(1) }, { unit: 20, completedAt: day(28) }];
    expect(firstFinishes("ops", rows).get(20)).toEqual(day(1));
    expect(unitCourseFinishedOn("ops", rows)).toEqual(day(19));
  });

  it("units out of range never make up the numbers", () => {
    const rows = [...all(19), { unit: 0, completedAt: day(2) }, { unit: 21, completedAt: day(2) }, { unit: 2.5, completedAt: day(2) }];
    expect(unitsFinished("explorers", rows)).toBe(19);
    expect(unitCourseFinishedOn("explorers", rows)).toBeNull();
  });

  it("repeats of one unit are not twenty units", () => {
    const rows = Array.from({ length: 20 }, () => ({ unit: 1, completedAt: day(1) }));
    expect(unitCourseFinishedOn("explorers", rows)).toBeNull();
  });
});
