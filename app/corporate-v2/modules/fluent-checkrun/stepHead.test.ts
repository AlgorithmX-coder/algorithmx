import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { stepHeadScrollTop } from "./stepHead";

/* Between the checks of one practice, on a phone: after Continue, the next
 * check's heading and task are in view. Figures from a 390 x 844 phone. */

describe("the next check's heading after Continue", () => {
  it("comes back into view when the page was left below it", () => {
    /* Continue sits at the foot of the coach; the heading is 300px above the view */
    expect(stepHeadScrollTop({ viewHeight: 844, scrollY: 1400, headTop: -300, headBottom: -120 })).toBe(1400 - 300 - 12);
  });

  it("comes up into view when it sits below the fold, clear of a pinned Next bar", () => {
    const top = stepHeadScrollTop({ viewHeight: 844, inset: 64, scrollY: 0, headTop: 700, headBottom: 900 })!;
    expect(top).toBe(900 - (844 - 64 - 12));
    /* after the move, the task's foot sits above the bar */
    expect(900 - top).toBeLessThanOrEqual(844 - 64);
  });

  it("leaves the page alone when the heading and task are already in view", () => {
    expect(stepHeadScrollTop({ viewHeight: 844, scrollY: 500, headTop: 40, headBottom: 260 })).toBeNull();
  });

  it("lines a heading taller than the view up with the top", () => {
    expect(stepHeadScrollTop({ viewHeight: 400, scrollY: 900, headTop: -50, headBottom: 600 })).toBe(900 - 50 - 12);
  });

  it("never scrolls above the top of the page", () => {
    expect(stepHeadScrollTop({ viewHeight: 844, scrollY: 5, headTop: -20, headBottom: 100 })).toBe(0);
  });
});

describe("both check practices use it", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), "app", "corporate-v2", "modules", "fluent-checkrun", f), "utf8").replace(/\r\n/g, "\n");
  for (const f of ["CheckRunPractice.tsx", "PhoneRun.tsx"]) {
    it(`${f}: on a new check, not on the practice's first paint`, () => {
      const s = src(f);
      expect(s).toContain('import { revealStepHead } from "./stepHead";');
      expect(s).toMatch(/const shownAt = useRef\(s\.at\);\s*useEffect\(\(\) => \{\s*document\.querySelector\("\.cv2-coach-scroll"\)\?\.scrollTo\(\{ top: 0 \}\);\s*if \(shownAt\.current === s\.at\) return;/);
      expect(s).toMatch(/requestAnimationFrame\(\(\) => revealStepHead\(\)\)/);
    });
  }
});
