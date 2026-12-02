import { describe, expect, it } from "vitest";
import { carryOn, whereIn } from "./home";

const m0 = { id: "m0", lessons: Array.from({ length: 6 }, (_, i) => ({ title: `L${i + 1}` })) };
const m1 = { id: "m1", lessons: Array.from({ length: 5 }, (_, i) => ({ title: `M1 L${i + 1}` })) };
const none = { beat: null, reached: null };

describe("v2 home", () => {
  it("says where a learner is in a module", () => {
    expect(whereIn(m1, none)).toMatchObject({ status: "new", pct: 0, beat: 0 });
    const w = whereIn(m1, { beat: 9, reached: 9 });
    expect(w.status).toBe("started");
    expect(w.label).toBe("Lesson 3 of 5: M1 L3. Do it");
    expect(whereIn(m1, { beat: 3, reached: 17 })).toMatchObject({ status: "done", pct: 100 });
  });
  it("never trusts a saved beat past what was reached", () => {
    expect(whereIn(m1, { beat: 12, reached: 4 }).beat).toBe(4);
  });
  it("carries on in the module last used, then the next unfinished one", () => {
    expect(carryOn([m0, m1], {}, null)).toBe("m0");
    expect(carryOn([m0, m1], { m1: { beat: 5, reached: 5 } }, "m1")).toBe("m1");
    expect(carryOn([m0, m1], { m0: { beat: 0, reached: 20 } }, "m0")).toBe("m1");
    expect(carryOn([m0, m1], { m1: { beat: 0, reached: 17 } }, "m1")).toBe("m0");
    expect(carryOn([m0, m1], { m0: { beat: 0, reached: 20 }, m1: { beat: 0, reached: 17 } }, "m1")).toBeNull();
  });
});
