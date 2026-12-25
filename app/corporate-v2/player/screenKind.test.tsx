import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import { Coach } from "@/app/corporate-v2/shell/Workstation";
import { SCREEN_KIND_LABEL, screenKind, screenLabelFor } from "./screenKind";
import { ScreenKindChip } from "./ScreenKindChip";
import type { V2Screen } from "./screens";

/* The Theory / Interactive label in the workplace player's coach. */

const SCREENS: V2Screen[] = [
  { kind: "learn", i: 0, part: 0, parts: 1, phase: "learn", legacy: 0 },
  { kind: "practise", p: 0, phase: "practise", legacy: 1 },
  { kind: "prove", i: 0, phase: "prove", legacy: 2 },
  { kind: "result", phase: "done", legacy: 3 },
];

describe("reading or doing, from the screen kind", () => {
  it("calls a Learn screen Theory, a practice and a Prove question Interactive, and leaves the result unlabelled", () => {
    expect(SCREENS.map((s) => screenKind(s))).toEqual(["theory", "interactive", "interactive", null]);
  });

  it("uses Cyber Pro's words", () => {
    expect(SCREEN_KIND_LABEL).toEqual({ theory: "Theory", interactive: "Interactive" });
  });
});

describe("opt-in per course", () => {
  it("is switched on for AI Fluent only", () => {
    const on = (Object.keys(COURSES) as CourseSlug[]).filter((k) => COURSES[k].screenLabels);
    expect(on).toEqual(["ai-fluent"]);
  });

  it("gives AI Cleared and Cyber Awareness no label on any screen", () => {
    for (const slug of ["ai-cleared", "cyber-awareness"] as const) {
      for (const s of SCREENS) expect(screenLabelFor(COURSES[slug], s)).toBeNull();
    }
  });

  it("labels every AI Fluent screen but the result", () => {
    expect(SCREENS.map((s) => screenLabelFor(COURSES["ai-fluent"], s))).toEqual(["theory", "interactive", "interactive", null]);
  });
});

describe("the coach markup", () => {
  it("is unchanged when no label is given (AI Cleared, Cyber Awareness)", () => {
    const plain = renderToStaticMarkup(<Coach eyebrow="Learn" title="A module" hint="1 of 4" />);
    expect(plain).toContain('<div class="cv2-eyebrow">Learn</div><h1 class="cv2-title">A module</h1>');
    expect(plain).not.toContain("cvp-kind");
    // passing nothing and passing an empty label draw the same
    expect(renderToStaticMarkup(<Coach eyebrow="Learn" title="A module" hint="1 of 4" label={null} />)).toBe(plain);
  });

  it("shows the chip beside the eyebrow when given one (AI Fluent)", () => {
    const out = renderToStaticMarkup(<Coach eyebrow="Learn" title="A module" label={<ScreenKindChip kind="theory" />} />);
    expect(out).toMatch(/<div class="cv2-eyebrow">Learn<span class="cvp-kind" data-kind="theory">.*Theory<\/span><\/div>/);
    const doing = renderToStaticMarkup(<ScreenKindChip kind="interactive" />);
    expect(doing).toContain('data-kind="interactive"');
    expect(doing).toContain("Interactive");
    // read out as "Learn, Theory": the comma is for screen readers only
    expect(out).toContain('<span class="cvp-kind-sep">, </span>');
  });
});
