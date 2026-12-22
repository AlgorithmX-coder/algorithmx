import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { phaseMark, PHASE_ORDER } from "./phaseMark";

/* UAT 12-22 (Cyber Awareness Module 5): failed Prove 3 of 5, and the
 * coach's "This module" list still ticked Prove while the page said
 * "Not yet done". The same player runs AI Cleared and AI Fluent. */

/* the class each phase gets, as Player.tsx draws the list */
const marks = (phase: Parameters<typeof phaseMark>[0], passed: boolean) => {
  const at = phaseMark(phase, passed);
  return (["learn", "practise", "prove"] as const).map((p) => {
    const i = PHASE_ORDER.indexOf(p);
    return i < at ? "done" : i === at ? "now" : "";
  });
};

describe("the ticks on the module's phases", () => {
  it("a failed Prove: Learn and Practise ticked, Prove still in hand", () => {
    expect(marks("done", false)).toEqual(["done", "done", "now"]);
  });

  it("a passed Prove ticks all three", () => {
    expect(marks("done", true)).toEqual(["done", "done", "done"]);
  });

  it("during Prove, Prove is in hand whatever the score so far", () => {
    expect(marks("prove", false)).toEqual(["done", "done", "now"]);
    expect(marks("prove", true)).toEqual(["done", "done", "now"]);
  });

  it("Learn and Practise as before", () => {
    expect(marks("learn", false)).toEqual(["now", "", ""]);
    expect(marks("practise", false)).toEqual(["done", "now", ""]);
  });

  it("the player draws the list and the top bar's steps from it", () => {
    const src = readFileSync(join(process.cwd(), "app/corporate-v2/player/Player.tsx"), "utf8");
    expect(src).toMatch(/const phaseIdx = phaseMark\(screen\.phase, passed\);/);
    expect(src).toMatch(/className=\{i < phaseIdx \? "done" : i === phaseIdx \? "now" : ""\}/);
    expect(src).toMatch(/at=\{phaseIdx\}/);
  });
});
