import { describe, expect, it } from "vitest";
import { DESK_FINAL_DONE, DESK_MODULE_COUNT, DESK_MODULE_IDS, DESK_REQUIRED_IDS, deskFinishedOn, deskModulesFinished, isDeskCourseFinished, moduleDoneId } from "./deskCourse";
import { PARTS } from "./syllabus";
import { FINAL_DONE } from "./v2/shell/home";
import { DESK_ITEM } from "@/app/lib/deskProgress";

/* What finishing Desk Ready means: all fourteen modules (their wrap ups
 * reached) and the final task passed. */

const day = (d: number) => new Date(Date.UTC(2026, 10, d));
const rows = (ids: readonly string[]) => ids.map((itemId, i) => ({ itemId, completedAt: day(i + 1) }));

describe("deskCourse", () => {
  it("matches the syllabus, module for module", () => {
    expect(DESK_MODULE_COUNT).toBe(14);
    expect([...DESK_MODULE_IDS]).toEqual(PARTS.flatMap((p) => p.modules.map((m) => m.id)));
  });

  it("uses the final task's own pass id", () => {
    expect(DESK_FINAL_DONE).toBe(FINAL_DONE);
  });

  it("every id it needs can be stored on the account", () => {
    for (const id of DESK_REQUIRED_IDS) expect(DESK_ITEM.test(id)).toBe(true);
    expect(moduleDoneId("m13")).toBe("m13done");
  });

  it("all fourteen and the final task is finished, on the day of the last", () => {
    expect(isDeskCourseFinished(DESK_REQUIRED_IDS)).toBe(true);
    expect(deskFinishedOn(rows(DESK_REQUIRED_IDS))).toEqual(day(15));
  });

  it("the final task not passed is not finished", () => {
    const ids = DESK_REQUIRED_IDS.filter((id) => id !== DESK_FINAL_DONE);
    expect(isDeskCourseFinished(ids)).toBe(false);
    expect(deskFinishedOn(rows(ids))).toBeNull();
    expect(deskModulesFinished(ids)).toBe(14);
  });

  it("a module missing is not finished", () => {
    const ids = DESK_REQUIRED_IDS.filter((id) => id !== "m0done");
    expect(isDeskCourseFinished(ids)).toBe(false);
    expect(deskFinishedOn(rows(ids))).toBeNull();
    expect(deskModulesFinished(ids)).toBe(13);
  });

  it("lessons and jobs are not modules", () => {
    const ids = ["m0t1", "m0t2", "m5j1", "finalj1"];
    expect(deskModulesFinished(ids)).toBe(0);
    expect(isDeskCourseFinished(ids)).toBe(false);
  });

  it("a reset marker is not progress", () => {
    expect(deskFinishedOn(rows(["reset:2026-12-01T00:00:00.000Z"]))).toBeNull();
  });
});
