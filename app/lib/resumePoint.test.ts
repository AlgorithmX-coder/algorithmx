import { describe, expect, it } from "vitest";
import { cleanLabel, encodeState, isResumeCourse, isResumeUnit, MAX_STATE_CHARS } from "./resumePoint";

describe("resumePoint rules", () => {
  it("accepts only the three courses that use it", () => {
    expect(isResumeCourse("explorers")).toBe(true);
    expect(isResumeCourse("ops")).toBe(true);
    expect(isResumeCourse("pro")).toBe(true);
    expect(isResumeCourse("heroes")).toBe(false);
    expect(isResumeCourse(undefined)).toBe(false);
  });

  it("accepts plain unit ids and refuses anything else", () => {
    for (const u of ["case04", "7", "m18t1", "case-04:skill.2"]) expect(isResumeUnit(u)).toBe(true);
    for (const u of ["", "a b", "x".repeat(65), "../x", 7]) expect(isResumeUnit(u)).toBe(false);
  });

  it("stores ordinary snapshots and refuses oversized or unserialisable ones", () => {
    expect(encodeState({ beat: "act", step: 3 })).toBe('{"beat":"act","step":3}');
    expect(encodeState(undefined)).toBeNull();
    expect(encodeState("x".repeat(MAX_STATE_CHARS + 10))).toBeNull();
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(encodeState(loop)).toBeNull();
  });

  it("tidies the label", () => {
    expect(cleanLabel("  Skill 2,\n question 1 ")).toBe("Skill 2, question 1");
    expect(cleanLabel("")).toBeNull();
    expect(cleanLabel(3)).toBeNull();
    expect(cleanLabel("y".repeat(400))?.length).toBe(160);
  });
});
