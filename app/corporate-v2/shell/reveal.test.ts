import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { revealBehavior, revealInCoach, revealScrollTop, shouldReveal } from "./reveal";

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

describe("the coach's verdict comes into view by itself", () => {
  it("leaves a verdict that is already in view where it is", () => {
    expect(revealScrollTop({ viewTop: 0, viewHeight: 844, scrollTop: 300, elTop: 200, elBottom: 400 })).toBeNull();
  });

  it("brings a verdict below the fold up to sit just above the bottom edge, where Next is", () => {
    /* the phone case from the test run: the verdict's top at 997 in an 844 view */
    const view = 844 - 60; /* a 60px Next bar pinned to the foot */
    const top = revealScrollTop({ viewTop: 0, viewHeight: view, scrollTop: 0, elTop: 997, elBottom: 1157 })!;
    expect(top).toBe(1157 - (view - 12));
    /* after the scroll the verdict ends 12px above the Next bar */
    expect(1157 - top).toBe(view - 12);
    expect(997 - top).toBeGreaterThanOrEqual(12);
  });

  it("lines a verdict taller than the view up with the top, so it is read from its start", () => {
    expect(revealScrollTop({ viewTop: 0, viewHeight: 400, scrollTop: 100, elTop: 600, elBottom: 1200 })).toBe(100 + 600 - 12);
  });

  it("brings a verdict above the view down to the top edge, never below zero", () => {
    expect(revealScrollTop({ viewTop: 120, viewHeight: 500, scrollTop: 300, elTop: 40, elBottom: 140 })).toBe(300 + 40 - 132);
    expect(revealScrollTop({ viewTop: 120, viewHeight: 500, scrollTop: 10, elTop: 40, elBottom: 140 })).toBe(0);
  });

  it("works inside a scroll box that does not start at the top of the screen (the laptop coach)", () => {
    expect(revealScrollTop({ viewTop: 70, viewHeight: 600, scrollTop: 0, elTop: 640, elBottom: 760 })).toBe(760 - (70 + 600 - 12));
  });

  it("is smooth, unless the learner asks for less motion", () => {
    expect(revealBehavior(false)).toBe("smooth");
    expect(revealBehavior(true)).toBe("auto");
  });

  it("is wired into the coach, for a verdict that appears or changes its words, not a quiet one", () => {
    const src = read("app/corporate-v2/shell/Workstation.tsx");
    expect(src).toContain("shouldReveal(was, text)");
    expect(src).toContain("revealInCoach(el, { pageStays })");
    expect(src).toContain("!!verdict && !verdict.quiet");
    expect(src).toContain("ref={fbRef}");
  });
});

describe("when the coach moves", () => {
  it("never on the first paint, and again whenever the verdict's words change", () => {
    expect(shouldReveal(undefined, "Not this one. Choose again. Reason one.")).toBe(false);
    expect(shouldReveal(null, "Correct. Because.")).toBe(true);
    /* a second wrong pick under the same title, with its own reason */
    expect(shouldReveal("Not this one. Choose again. Reason one.", "Not this one. Choose again. Reason two.")).toBe(true);
    expect(shouldReveal("Correct. Because.", "Correct. Because.")).toBe(false);
    expect(shouldReveal("Correct. Because.", null)).toBe(false);
  });

  /* A stand-in for the browser: a verdict 997px down an 844px phone page,
   * or inside a laptop coach's own scroll box. */
  function world(opts: { coachScrolls: boolean }) {
    const calls: { who: string; top: number }[] = [];
    const scroller = {
      scrollHeight: opts.coachScrolls ? 1400 : 600,
      clientHeight: 600,
      clientTop: 0,
      scrollTop: 0,
      getBoundingClientRect: () => ({ top: 70, bottom: 670 }),
      scrollTo: ({ top }: { top: number }) => calls.push({ who: "coach", top }),
    };
    const nav = { getBoundingClientRect: () => ({ height: 60 }) };
    const el = {
      getBoundingClientRect: () => ({ top: 997, bottom: 1157 }),
      closest: (sel: string) => (sel === ".cv2-coach-scroll" ? scroller : { querySelector: () => nav }),
    };
    const g = globalThis as Record<string, unknown>;
    g.window = { innerHeight: 844, scrollY: 0, matchMedia: () => ({ matches: false }), scrollTo: ({ top }: { top: number }) => calls.push({ who: "page", top }) };
    g.getComputedStyle = (n: unknown) => (n === nav ? { position: "sticky" } : { overflowY: "auto" });
    return { el: el as unknown as HTMLElement, calls };
  }
  afterEach(() => {
    const g = globalThis as Record<string, unknown>;
    delete g.window;
    delete g.getComputedStyle;
  });

  it("on a phone, moves the page so the verdict sits just above the pinned Next", () => {
    const { el, calls } = world({ coachScrolls: false });
    revealInCoach(el);
    expect(calls).toEqual([{ who: "page", top: 1157 - (844 - 60 - 12) }]);
  });

  it("leaves the page alone when the screen shows its own copy where the learner tapped", () => {
    const { el, calls } = world({ coachScrolls: false });
    revealInCoach(el, { pageStays: true });
    expect(calls).toEqual([]);
  });

  it("on a laptop, scrolls the coach's own box either way, which never moves the page", () => {
    for (const pageStays of [false, true]) {
      const { el, calls } = world({ coachScrolls: true });
      revealInCoach(el, { pageStays });
      expect(calls.map((c) => c.who)).toEqual(["coach"]);
    }
  });
});

describe("the practices that show their own copy of the verdict", () => {
  /* Every practice that hands the coach a verdict. The ones that also say it
   * on the screen where the learner tapped set onScreen; no other does. */
  const OWN_COPY = ["app/corporate-v2/modules/cleared-m6/ApprovalsPractice.tsx"];
  const ALL = [
    "app/corporate-v2/cleared-m2/PasteTest.tsx",
    "app/corporate-v2/modules/cleared-m1/SortPractice.tsx",
    "app/corporate-v2/modules/cleared-m2/PastePractice.tsx",
    "app/corporate-v2/modules/cleared-m3/ReframePractice.tsx",
    "app/corporate-v2/modules/cleared-m4/InspectPractice.tsx",
    "app/corporate-v2/modules/cleared-m5/TriagePractice.tsx",
    "app/corporate-v2/modules/cleared-m6/ApprovalsPractice.tsx",
    "app/corporate-v2/modules/cyber-m3/PhonePractice.tsx",
    "app/corporate-v2/modules/fluent-check/SourcesPractice.tsx",
    "app/corporate-v2/modules/fluent-check/SpotPractice.tsx",
    "app/corporate-v2/modules/fluent-loop/LoopPractice.tsx",
    "app/corporate-v2/player/learn/Learn.tsx",
  ];
  it.each(ALL)("%s", (file) => {
    const src = read(file);
    expect(src.includes("onScreen: true")).toBe(OWN_COPY.includes(file));
  });

  it("Module 6 says the verdict under the card's buttons", () => {
    const src = read(OWN_COPY[0]);
    expect(src).toContain('className="cc6-said"');
  });
});

describe("AI Cleared on a phone", () => {
  it("pins Back and Next to the foot of the screen while the coach is in view", () => {
    const css = read("app/corporate-v2/player/player.css");
    const block = css.slice(css.indexOf("AI Cleared on a phone"));
    expect(block).toMatch(/\.cv2\[data-look="cleared"\] \.cv2-nav \{ position: sticky; bottom: 0;/);
    /* overflow: hidden on the coach would make it the scroll box and the pin would not hold */
    expect(block).toMatch(/\.cv2\[data-look="cleared"\] \.cv2-coach \{ overflow: clip; \}/);
  });

  it("lets a PDF page wider than the viewer scroll to its left edge", () => {
    const css = read("app/corporate-v2/surfaces/web/pdf.css");
    const doc = css.match(/\.pdx-doc \{[^}]*\}/)![0];
    expect(doc).not.toMatch(/align-items: center/);
    expect(doc).toMatch(/min-width: 100%/);
    expect(css.match(/\.pdx-sheet \{[^}]*\}/)![0]).toMatch(/margin-inline: auto/);
    expect(css).toMatch(/@container \(max-width: 560px\)/);
  });

  it("wraps the course home header rather than run over the logo", () => {
    const src = read("app/ai-cleared/Frame.tsx");
    expect(src).toMatch(/\.cf-top \{[^}]*flex-wrap: wrap;/);
    expect(src).toMatch(/\.cf-top-left \{ flex-shrink: 0;/);
    expect(src).toMatch(/\.cf-top-right \{ flex-wrap: wrap;/);
  });
});
