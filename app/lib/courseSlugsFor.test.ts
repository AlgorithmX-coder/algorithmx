import { describe, it, expect } from "vitest";
import {
  SCHOOL_STAGES,
  courseSlugsFor,
  defaultStagesFor,
  parseStages,
  stagesLabel,
  toggleStage,
} from "./schoolStages";

/**
 * Owner, 2026-12-07: the stages of education staff mark on a school decide
 * which courses it may put a class on.
 *
 *   PRIMARY    Cyber Heroes
 *   SECONDARY  Cyber Explorers and Cyber Ops
 *   COLLEGE    Cyber Ops and Cyber Pro
 *
 * Cyber Pro is only ever available through COLLEGE. The failure is silent
 * (a school would simply be offered a course, and nothing would complain),
 * which is why every combination is spelt out here.
 */
const HEROES = "cyber-heroes";
const EXPLORERS = "cyberexplorers";
const OPS = "cyberstart";
const PRO = "cyberstart-pro";

describe("courseSlugsFor: which courses a school's stages open", () => {
  it("opens Cyber Heroes alone for a primary", () => {
    expect(courseSlugsFor(["PRIMARY"])).toEqual([HEROES]);
  });

  it("opens Cyber Explorers and Cyber Ops for a secondary", () => {
    expect(courseSlugsFor(["SECONDARY"])).toEqual([EXPLORERS, OPS]);
  });

  it("opens Cyber Ops and Cyber Pro for a college or university", () => {
    expect(courseSlugsFor(["COLLEGE"])).toEqual([OPS, PRO]);
  });

  it("opens the union of each pair, youngest first", () => {
    expect(courseSlugsFor(["PRIMARY", "SECONDARY"])).toEqual([HEROES, EXPLORERS, OPS]);
    expect(courseSlugsFor(["PRIMARY", "COLLEGE"])).toEqual([HEROES, OPS, PRO]);
    expect(courseSlugsFor(["SECONDARY", "COLLEGE"])).toEqual([EXPLORERS, OPS, PRO]);
  });

  it("opens all four for all three stages", () => {
    expect(courseSlugsFor(["PRIMARY", "SECONDARY", "COLLEGE"])).toEqual([HEROES, EXPLORERS, OPS, PRO]);
  });

  it("lists Cyber Ops once when Secondary and College both open it", () => {
    const slugs = courseSlugsFor(["SECONDARY", "COLLEGE"]);
    expect(slugs.filter((s) => s === OPS)).toHaveLength(1);
  });

  it("keeps the fixed order whatever order the stages come in", () => {
    expect(courseSlugsFor(["COLLEGE", "PRIMARY"])).toEqual([HEROES, OPS, PRO]);
    expect(courseSlugsFor(["COLLEGE", "SECONDARY", "PRIMARY"])).toEqual([HEROES, EXPLORERS, OPS, PRO]);
    expect(courseSlugsFor(["SECONDARY", "SECONDARY"])).toEqual([EXPLORERS, OPS]);
  });

  it("never offers Cyber Pro without College and university", () => {
    for (const stages of [["PRIMARY"], ["SECONDARY"], ["PRIMARY", "SECONDARY"]]) {
      expect(courseSlugsFor(stages)).not.toContain(PRO);
    }
  });

  it("opens nothing for no stages, or for a value that is not a stage", () => {
    expect(courseSlugsFor([])).toEqual([]);
    expect(courseSlugsFor(["SCHOOL", "ORGANISATION", "primary"])).toEqual([]);
    expect(courseSlugsFor(["NURSERY", "PRIMARY"])).toEqual([HEROES]);
  });

  /**
   * A school picking AI Cleared for a class of nine year olds must not be
   * possible, nor a college picking it for a group of seventeen year olds.
   */
  it("never offers a corporate course", () => {
    const all = courseSlugsFor([...SCHOOL_STAGES]);
    for (const corporate of ["ai-cleared", "ai-fluent", "cyber-awareness", "desk-ready"]) {
      expect(all).not.toContain(corporate);
    }
  });
});

describe("parseStages: stages from a form or a request", () => {
  it("keeps known stages, each once, youngest first", () => {
    expect(parseStages(["COLLEGE", "PRIMARY"])).toEqual(["PRIMARY", "COLLEGE"]);
    expect(parseStages(["SECONDARY", "SECONDARY"])).toEqual(["SECONDARY"]);
    expect(parseStages(["PRIMARY", "SECONDARY", "COLLEGE"])).toEqual(["PRIMARY", "SECONDARY", "COLLEGE"]);
  });

  it("refuses an empty list: at least one stage is required", () => {
    expect(parseStages([])).toBeNull();
  });

  it("refuses anything that is not a list of stages", () => {
    expect(parseStages(null)).toBeNull();
    expect(parseStages(undefined)).toBeNull();
    expect(parseStages("PRIMARY")).toBeNull();
    expect(parseStages(["PRIMARY", "SIXTH_FORM"])).toBeNull();
    expect(parseStages(["primary"])).toBeNull();
    expect(parseStages([1, 2])).toBeNull();
  });
});

describe("toggleStage", () => {
  it("ticks and unticks one stage, keeping the order", () => {
    expect(toggleStage([], "COLLEGE")).toEqual(["COLLEGE"]);
    expect(toggleStage(["COLLEGE"], "PRIMARY")).toEqual(["PRIMARY", "COLLEGE"]);
    expect(toggleStage(["PRIMARY", "COLLEGE"], "PRIMARY")).toEqual(["COLLEGE"]);
    expect(toggleStage(["SECONDARY"], "SECONDARY")).toEqual([]);
  });
});

describe("defaultStagesFor: what a row with no choice gets", () => {
  /**
   * The migration backfilled with this mapping, so it must open exactly the
   * courses each kind could choose before stages existed: three for a
   * school, four (Cyber Pro included) for an organisation.
   */
  it("keeps a school on the courses it already had", () => {
    expect(courseSlugsFor(defaultStagesFor("SCHOOL"))).toEqual([HEROES, EXPLORERS, OPS]);
  });

  it("keeps an organisation on all four", () => {
    expect(courseSlugsFor(defaultStagesFor("ORGANISATION"))).toEqual([HEROES, EXPLORERS, OPS, PRO]);
  });
});

describe("stagesLabel", () => {
  it("names the stages in order, with the full college label", () => {
    expect(stagesLabel(["COLLEGE", "PRIMARY"])).toBe("Primary, College and university");
    expect(stagesLabel([])).toBe("None set");
  });
});
