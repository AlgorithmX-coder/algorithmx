import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { revealBehavior, revealScrollTop } from "./reveal";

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

  it("is wired into the coach, for a verdict that appears, not a quiet one", () => {
    const src = read("app/corporate-v2/shell/Workstation.tsx");
    expect(src).toContain("revealInCoach(fbRef.current)");
    expect(src).toContain("verdict && !verdict.quiet");
    expect(src).toContain("ref={fbRef}");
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
