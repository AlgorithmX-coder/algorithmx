import { describe, expect, it } from "vitest";
import { tourAutoStarts, tourSeenKey } from "@/app/components/guided-tour/GuidedTour";
import { tourSeenKey as proTourSeenKey } from "@/app/pro/learn/GuidedTour";
import { OPS_PHASES } from "./opsResume";
import { OPS_TOUR, OPS_TOUR_NS, TOUR_TARGET, moduleTourEligible, moduleTourSteps } from "./moduleTourRules";
import { opsTourAccount } from "./tourAccount";

/* The Cyber Ops first-visit tour of the module screen. */

const FULL = { portfolio: true, cheatsheet: true, stuckMap: true };

describe("the module tour's steps", () => {
  it("is five short, plain steps in the live module", () => {
    const steps = moduleTourSteps(FULL);
    expect(steps.map((s) => s.title)).toEqual(["Your stages", "Take a break any time", "Your cheat sheet", "Help is built in", "Hands-on starts here"]);
    for (const s of steps) {
      expect(s.target.length).toBeGreaterThan(0);
      expect(s.title.split(" ").length).toBeLessThanOrEqual(5);
      expect(s.body.length).toBeLessThan(160);
      // house rules: no long dashes, nothing salesy, no pressure
      expect(`${s.title} ${s.body}`).not.toMatch(/\u2014|\u2013/);
      expect(`${s.title} ${s.body}`).not.toMatch(/\bfree\b|£|\$|hurry|quick(ly)?\b|must\b/i);
    }
  });

  it("points at the parts of the screen it names", () => {
    const steps = moduleTourSteps(FULL);
    expect(steps[0].target).toEqual([TOUR_TARGET.stages]);
    expect(steps[1].target).toEqual([TOUR_TARGET.portfolio]);
    expect(steps[2].target).toEqual([TOUR_TARGET.cheatsheet]);
    expect(steps[3].target).toEqual([TOUR_TARGET.stuck, TOUR_TARGET.hint]);
    // the "Hands-on" caption, or on a phone (captions hidden) the first hands-on segment
    expect(steps[4].target).toEqual([...TOUR_TARGET.handsOn]);
  });

  it("leaves out what the module does not have", () => {
    const noSheet = moduleTourSteps({ ...FULL, cheatsheet: false });
    expect(noSheet.map((s) => s.title)).not.toContain("Your cheat sheet");
    const noExit = moduleTourSteps({ ...FULL, portfolio: false });
    expect(noExit.map((s) => s.title)).not.toContain("Take a break any time");
    const noMap = moduleTourSteps({ ...FULL, stuckMap: false });
    expect(noMap[3].body).toContain("Need a hint?");
    expect(noMap[3].body).not.toContain("Not clicking yet?");
    expect(moduleTourSteps(FULL)[3].body).toContain("Not clicking yet?");
  });

  it("tells the learner how to see it again", () => {
    const steps = moduleTourSteps(FULL);
    expect(steps[steps.length - 1].body).toContain("Show me round");
  });
});

describe("when the module tour starts by itself", () => {
  it("starts in the live module on any working stage", () => {
    for (const phase of OPS_PHASES) {
      if (phase === "report") continue;
      expect(moduleTourEligible({ live: true, phase, cheatOpen: false })).toBe(true);
    }
  });

  it("never in a preview, over the cheat sheet, or on the finished report", () => {
    expect(moduleTourEligible({ live: false, phase: "intro", cheatOpen: false })).toBe(false);
    expect(moduleTourEligible({ live: true, phase: "intro", cheatOpen: true })).toBe(false);
    expect(moduleTourEligible({ live: true, phase: "report", cheatOpen: false })).toBe(false);
  });

  it("once per device, through the shared rule", () => {
    const tag = opsTourAccount("user-1");
    const ok = moduleTourEligible({ live: true, phase: "intro", cheatOpen: false });
    // first visit on this device
    expect(tourAutoStarts(false, tag, true, ok)).toBe(true);
    // seen already (closed, skipped or left part-way)
    expect(tourAutoStarts(true, tag, true, ok)).toBe(false);
    // not before the page is running, and never without an account
    expect(tourAutoStarts(false, tag, false, ok)).toBe(false);
    expect(tourAutoStarts(false, null, true, ok)).toBe(false);
    // and not while the cheat sheet is open
    expect(tourAutoStarts(false, tag, true, moduleTourEligible({ live: true, phase: "act", cheatOpen: true }))).toBe(false);
  });

  it("is remembered once across every module, per account, without the raw id", () => {
    const tag = opsTourAccount("user-123");
    expect(tag).toMatch(/^[0-9a-f]{16}$/);
    expect(tag).not.toContain("user-123");
    expect(opsTourAccount("user-123")).toBe(tag);
    expect(opsTourAccount("user-456")).not.toBe(tag);
    expect(tourSeenKey(OPS_TOUR_NS, OPS_TOUR, tag)).toBe(`ops:tour:module:${tag}`);
    expect(tourSeenKey(OPS_TOUR_NS, OPS_TOUR, tag)).not.toBe(proTourSeenKey(OPS_TOUR, tag));
  });
});
