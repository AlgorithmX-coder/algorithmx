import { describe, expect, it } from "vitest";
import { FLUENT_MODULE_LIST } from "../manifests";
import { duration, FLUENT_STAGES, fluentHome, rangeOf, resumeLine, stepsFor, type SavedModule } from "./model";

const at = new Date("2026-12-01T10:00:00Z");
const done = (n: number): SavedModule => ({ module: n, phase: "DONE", completedAt: at });

describe("the three stages", () => {
  it("cover every AI Fluent module exactly once, in order", () => {
    const all = FLUENT_STAGES.flatMap((s) => s.modules);
    expect(all).toEqual(FLUENT_MODULE_LIST.map((m) => m.n));
  });

  it("are the foundations 1 to 3, everyday workflows 4 to 8 and your real task 9, with minutes from the manifests", () => {
    const { stages } = fluentHome(FLUENT_MODULE_LIST, [], false);
    expect(stages.map((s) => [s.title, s.range])).toEqual([
      ["The foundations", "Modules 1 to 3"],
      ["Everyday workflows", "Modules 4 to 8"],
      ["Your real task", "Module 9"],
    ]);
    const sum = (ns: number[]) => FLUENT_MODULE_LIST.filter((m) => ns.includes(m.n)).reduce((a, m) => a + m.minutes, 0);
    expect(stages.map((s) => s.minutes)).toEqual([sum([1, 2, 3]), sum([4, 5, 6, 7, 8]), sum([9])]);
  });
});

describe("a new learner", () => {
  const m = fluentHome(FLUENT_MODULE_LIST, [], false);
  it("is greeted as new and starts on Module 1, every step to do", () => {
    expect(m.mood).toBe("new");
    expect(m.resume?.n).toBe(1);
    expect(m.resume?.begun).toBe(false);
    expect(m.resume?.steps).toEqual(["todo", "todo", "todo"]);
    expect(m.rows[0]).toMatchObject({ state: "next", go: "Start" });
    expect(m.rows[1]).toMatchObject({ state: "open", go: "Open" });
  });
  it("has the whole course left", () => {
    expect(m.doneCount).toBe(0);
    expect(m.doneMinutes).toBe(0);
    expect(m.leftMinutes).toBe(FLUENT_MODULE_LIST.reduce((a, x) => a + x.minutes, 0));
  });
});

describe("a learner part way through", () => {
  const m = fluentHome(FLUENT_MODULE_LIST, [done(1), done(2), { module: 3, phase: "PRACTISE", completedAt: null }], false);
  it("welcomes them back and picks up Module 3 in Practise", () => {
    expect(m.mood).toBe("progress");
    expect(m.resume).toMatchObject({ n: 3, begun: true, steps: ["done", "now", "todo"] });
    expect(m.rows.map((r) => r.go)).toEqual(["Done", "Done", "Resume", "Open", "Open", "Open", "Open", "Open", "Open"]);
    expect(m.rows[2].phaseLabel).toBe("in Practise");
  });
  it("counts 2 of 9 done and the minutes left", () => {
    expect(m.doneCount).toBe(2);
    expect(m.total).toBe(9);
    expect(m.doneMinutes).toBe(18 + 22);
    expect(m.pct).toBe(22);
  });
  it("prefers a module begun over an earlier one not begun, as the old home did", () => {
    const h = fluentHome(FLUENT_MODULE_LIST, [done(1), { module: 4, phase: "LEARN", completedAt: null }], false);
    expect(h.resume?.n).toBe(4);
    expect(h.resume?.steps).toEqual(["now", "todo", "todo"]);
    expect(h.rows[1]).toMatchObject({ state: "open", go: "Open" });
  });
  it("offers Start on the next module when the last one was finished", () => {
    const h = fluentHome(FLUENT_MODULE_LIST, [done(1)], false);
    expect(h.resume).toMatchObject({ n: 2, begun: false });
    expect(h.rows[1].go).toBe("Start");
  });
});

describe("modules not released yet", () => {
  it("are locked and never picked up", () => {
    const list = FLUENT_MODULE_LIST.map((x) => ({ ...x, available: x.n <= 2 }));
    const h = fluentHome(list, [done(1), done(2)], false);
    expect(h.resume).toBeNull();
    expect(h.rows[2]).toMatchObject({ state: "locked", go: "Locked" });
  });
});

describe("a finished learner", () => {
  it("sees the complete state and no pick-up card", () => {
    const h = fluentHome(FLUENT_MODULE_LIST, FLUENT_MODULE_LIST.map((x) => done(x.n)), true);
    expect(h.mood).toBe("complete");
    expect(h.resume).toBeNull();
    expect(h.leftMinutes).toBe(0);
    expect(h.pct).toBe(100);
  });
});

describe("the words", () => {
  it("writes durations and ranges plainly", () => {
    expect(duration(40)).toBe("40 min");
    expect(duration(60)).toBe("1 hr");
    expect(duration(145)).toBe("2 hr 25 min");
    expect(rangeOf([9])).toBe("Module 9");
    expect(rangeOf([4, 5, 6, 7, 8])).toBe("Modules 4 to 8");
  });
  it("a Prove that did not pass still reads as in Prove, with Prove the step to do", () => {
    const failed: SavedModule = { module: 1, phase: "DONE", completedAt: null };
    const h = fluentHome(FLUENT_MODULE_LIST, [failed], false);
    expect(h.rows[0]).toMatchObject({ done: false, phaseLabel: "in Prove", state: "next", go: "Resume" });
    expect(h.resume?.steps).toEqual(["done", "done", "now"]);
  });
  it("says where they are in the module", () => {
    expect(stepsFor(undefined)).toEqual(["todo", "todo", "todo"]);
    expect(stepsFor("PROVE")).toEqual(["done", "done", "now"]);
    expect(resumeLine(20, ["done", "now", "todo"], true)).toBe("20 minutes. You have finished Learn and are part way through Practise.");
    expect(resumeLine(18, ["todo", "todo", "todo"], false)).toBe("18 minutes. Learn, then Practise, then Prove.");
  });
});
