import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { COACH_SCROLL, coachToTop } from "./coachTop";

/* UAT 12-24 row 11: after "Next window" (Module 1) or "Next request"
 * (Module 3) the coach stayed scrolled down, so the title, the request and
 * the account were out of sight. */

function fakeDoc() {
  const calls: { top: number; behavior?: ScrollBehavior }[] = [];
  const asked: string[] = [];
  return {
    calls,
    asked,
    doc: {
      querySelector: (sel: string) => {
        asked.push(sel);
        return { scrollTo: (o: { top: number; behavior?: ScrollBehavior }) => void calls.push(o) };
      },
    },
  };
}

describe("coachToTop", () => {
  it("sets the coach to the top at once, and again on the next frame", () => {
    const f = fakeDoc();
    const frames: (() => void)[] = [];
    coachToTop(f.doc, (run) => frames.push(run));
    expect(f.asked).toEqual([COACH_SCROLL]);
    expect(f.calls).toEqual([{ top: 0, behavior: "instant" }]);
    frames.forEach((run) => run());
    expect(f.calls).toHaveLength(2);
    expect(f.calls[1]).toEqual({ top: 0, behavior: "instant" });
  });

  it("does nothing without a document (server render)", () => {
    expect(() => coachToTop(undefined, undefined)).not.toThrow();
  });
});

describe("the practices that step through items call it on every item", () => {
  it.each([
    ["Module 1, the six windows", "app/corporate-v2/modules/cleared-m1/SortPractice.tsx"],
    ["Module 3, the requests", "app/corporate-v2/modules/cleared-m3/ReframePractice.tsx"],
  ])("%s", (_, file) => {
    const src = readFileSync(join(process.cwd(), file), "utf8");
    expect(src).toMatch(/coachToTop\(\);?\s*\}?,\s*\[i\]\)/);
  });
});
