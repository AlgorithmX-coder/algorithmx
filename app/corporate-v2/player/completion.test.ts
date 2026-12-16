import { describe, expect, it } from "vitest";
import { CORE_MODULES, FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";
import { libraryCompletion } from "./completion";

/* The result screen says "That completes the course" only on the pass
 * that completed it; a replay after completion says the module is on the
 * learner's record. */

const FOUR = [201, 202, 203, 204];

describe("libraryCompletion", () => {
  it("the pass that completes the course", () => {
    expect(libraryCompletion([...CORE_MODULES, FINISH_MODULE, 201, 202, 203], 204, true)).toEqual({ courseDone: true, completedNow: true });
    expect(libraryCompletion([...CORE_MODULES, ...FOUR], FINISH_MODULE, true)).toEqual({ courseDone: true, completedNow: true });
  });

  it("a module replayed after the course was complete", () => {
    const done = [...CORE_MODULES, FINISH_MODULE, ...FOUR];
    expect(libraryCompletion(done, 202, true)).toEqual({ courseDone: true, completedNow: false });
    expect(libraryCompletion(done, FINISH_MODULE, true)).toEqual({ courseDone: true, completedNow: false });
    /* an extra module passed after completion */
    expect(libraryCompletion(done, 205, true)).toEqual({ courseDone: true, completedNow: false });
  });

  it("a pass that leaves the course open, and a fail", () => {
    expect(libraryCompletion([...CORE_MODULES, 201], 202, true)).toEqual({ courseDone: false, completedNow: false });
    expect(libraryCompletion([...CORE_MODULES, FINISH_MODULE, 201, 202, 203], 204, false)).toEqual({ courseDone: false, completedNow: false });
  });
});

describe("the result screen's wording", () => {
  it("uses completedNow for every 'That completes the course' line", async () => {
    const src = (await import("node:fs")).readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    const lines = src.split(/\r?\n/).filter((l) => l.includes("That completes the course"));
    expect(lines.length).toBe(3);
    const at = (needle: string) => src.split(/\r?\n/).findIndex((l) => l.includes(needle));
    for (const l of lines) {
      const i = src.split(/\r?\n/).indexOf(l);
      const before = src.split(/\r?\n/).slice(Math.max(0, i - 2), i + 1).join("\n");
      expect(before, l).toMatch(/completedNow/);
    }
    expect(at("const completedNow")).toBeGreaterThan(0);
  });
});
