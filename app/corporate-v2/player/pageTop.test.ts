import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pageToTop } from "./pageTop";

const page = (y: number) => {
  const calls: number[] = [];
  return { calls, win: { scrollY: y, scrollTo: ({ top }: { top: number }) => calls.push(top) } };
};

describe("a new screen starts at the top of the page", () => {
  it("moves a scrolled AI Cleared page back to the top", () => {
    const p = page(525);
    expect(pageToTop("ai-cleared", p.win)).toBe(true);
    expect(p.calls).toEqual([0]);
  });

  it("leaves a page that is already at the top alone", () => {
    const p = page(0);
    expect(pageToTop("ai-cleared", p.win)).toBe(false);
    expect(p.calls).toEqual([]);
  });

  it("moves a scrolled AI Fluent page back to the top too", () => {
    const p = page(640);
    expect(pageToTop("ai-fluent", p.win)).toBe(true);
    expect(p.calls).toEqual([0]);
  });

  it("leaves Cyber Awareness as it is", () => {
    for (const course of ["cyber-awareness"]) {
      const p = page(400);
      expect(pageToTop(course, p.win)).toBe(false);
      expect(p.calls).toEqual([]);
    }
  });

  it("does nothing without a window", () => {
    expect(pageToTop("ai-cleared", undefined)).toBe(false);
  });

  it("runs on every move, next to the coach's own reset", () => {
    const src = readFileSync(join(process.cwd(), "app/corporate-v2/player/Player.tsx"), "utf8");
    expect(src).toMatch(/document\.querySelector\("\.cvp-page"\)\?\.scrollTo\(\{ top: 0 \}\);\s*pageToTop\(course\);/);
  });
});
