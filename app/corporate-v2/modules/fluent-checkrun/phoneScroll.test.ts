import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { followScrollTop, scrollBehaviorFor } from "./logic";

describe("the phone thread scrolls to the new reply", () => {
  it("puts the newest follow-up just below the top of the panel", () => {
    /* panel at 200 on screen, not yet scrolled; follow-up 640 down the page */
    expect(followScrollTop(200, 0, 640)).toBe(432);
    /* already scrolled 100: the follow-up's screen top has moved up by 100 */
    expect(followScrollTop(200, 100, 540)).toBe(432);
    expect(followScrollTop(200, 0, 640, 0)).toBe(440);
  });

  it("never scrolls above the top", () => {
    expect(followScrollTop(200, 0, 150)).toBe(0);
  });

  it("is smooth, unless the learner asks for less motion", () => {
    expect(scrollBehaviorFor(false)).toBe("smooth");
    expect(scrollBehaviorFor(true)).toBe("auto");
  });

  /* the phone scrolls its own panel, never the page */
  it("scrolls inside the phone only", () => {
    const src = readFileSync(join(__dirname, "PhoneRun.tsx"), "utf8");
    expect(src).toContain("panel.scrollTo(");
    expect(src).toContain("prefers-reduced-motion: reduce");
    expect(src).not.toMatch(/scrollIntoView|window\.scrollTo|document\.(documentElement|body)\.scroll/);
  });
});
