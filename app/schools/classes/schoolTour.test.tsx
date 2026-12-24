import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import GuidedTour, { tourAutoStarts, tourSeenKey } from "@/app/components/guided-tour/GuidedTour";
import { tourSeenKey as proTourSeenKey } from "@/app/pro/learn/GuidedTour";
import { ORGANISATION_WORDS, SCHOOL_WORDS } from "../words";
import { classesTour, classesTourAutoStarts } from "./tours";
import { schoolTourAccount } from "./tourAccount";

/* The school portal's first-visit tour of /schools/classes. */

describe("the classes tour", () => {
  it("is five short, plain steps", () => {
    const steps = classesTour(SCHOOL_WORDS);
    expect(steps).toHaveLength(5);
    for (const s of steps) {
      expect(s.target.length).toBeGreaterThan(0);
      expect(s.title.split(" ").length).toBeLessThanOrEqual(6);
      expect(s.body.length).toBeLessThan(200);
      expect(`${s.title} ${s.body}`).not.toMatch(/\u2014|\u2013/);
      expect(`${s.title} ${s.body}`).not.toMatch(/\bfree\b|£|\$|guarantee/i);
    }
  });

  it("opens on the places and ends on progress", () => {
    const steps = classesTour(SCHOOL_WORDS);
    expect(steps[0].title).toBe("Your places");
    expect(steps[0].target).toEqual([".sp-licence"]);
    expect(steps[4].title).toBe("See how they are getting on");
  });

  it("points at the make-a-class panel when there is no class yet", () => {
    // every step that looks for a class card names a fallback that is always on the page
    for (const s of classesTour(SCHOOL_WORDS)) {
      if (s.target.some((t) => t.includes(".sp-card"))) expect(s.target.length).toBeGreaterThan(1);
    }
  });

  it("starts by itself only for a teacher with no class yet", () => {
    // a new teacher: nothing on the page yet
    expect(classesTourAutoStarts(0, 0)).toBe(true);
    // a teacher who already has classes, or only last year’s, is never interrupted
    expect(classesTourAutoStarts(2, 0)).toBe(false);
    expect(classesTourAutoStarts(0, 1)).toBe(false);
    expect(classesTourAutoStarts(3, 4)).toBe(false);
    // and through the shared rule: a new teacher once per device, never a teacher with classes
    expect(tourAutoStarts(false, "tag", true, classesTourAutoStarts(0, 0))).toBe(true);
    expect(tourAutoStarts(true, "tag", true, classesTourAutoStarts(0, 0))).toBe(false);
    expect(tourAutoStarts(false, "tag", true, classesTourAutoStarts(1, 0))).toBe(false);
  });

  it("speaks a youth organisation's words", () => {
    const text = classesTour(ORGANISATION_WORDS).map((s) => `${s.title} ${s.body}`).join(" ");
    expect(text).toContain("young person");
    expect(text).toContain("Make a group");
    expect(text).not.toMatch(/\b(pupil|pupils|class)\b/);
  });

  it("is remembered apart from Cyber Pro's tours, per account, without the raw id", () => {
    const tag = schoolTourAccount("user-123");
    expect(tag).toMatch(/^[0-9a-f]{16}$/);
    expect(tag).not.toContain("user-123");
    expect(schoolTourAccount("user-123")).toBe(tag);
    expect(schoolTourAccount("user-456")).not.toBe(tag);
    expect(tourSeenKey("school", "classes", tag)).toBe(`school:tour:classes:${tag}`);
    expect(tourSeenKey("school", "classes", tag)).not.toBe(proTourSeenKey("classes", tag));
  });

  it("draws in its own skin", () => {
    const out = renderToStaticMarkup(<GuidedTour steps={classesTour(SCHOOL_WORDS)} label="Tour" onClose={() => {}} skin="sxt" />);
    expect(out).toContain('class="sxt"');
    expect(out).toContain('class="sxt-card"');
    expect(out).toContain('aria-describedby="sxt-body"');
    expect(out).toContain("Step 1 of 5");
    expect(out).not.toContain("pro-tour");
  });
});
