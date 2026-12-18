import { describe, expect, it } from "vitest";
import { carryOn, finishedCount, lessonsDone, lockedBy, nextUp, whereIn, whereInFirst, withDone, type Status } from "./home";
import { ALL_MODULES } from "../../syllabus";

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

/* The whole course on one home: rebuilt modules (v2 store) and the ones still
 * on their first version (v1 list of finished lessons). */
const m9 = ALL_MODULES.find((m) => m.id === "m9")!;
const m10 = ALL_MODULES.find((m) => m.id === "m10")!;
const firsts = [m9, m10];
const all5 = (id: string) => [1, 2, 3, 4, 5].map((n) => `${id}t${n}`);
const both = { m0: { beat: 0, reached: 20 }, m1: { beat: 0, reached: 17 } };

describe("course home across both versions", () => {
  it("counts a first-version module from its own finished lessons", () => {
    expect(lessonsDone(m9, ["m9t1", "m9t3", "m10t1", "m9j1"])).toBe(2);
    expect(lessonsDone(ALL_MODULES.find((m) => m.id === "m1")!, ["m10t1", "m11t2"])).toBe(0);
    expect(whereInFirst(m9, [])).toMatchObject({ status: "new", pct: 0, label: "Not started yet" });
    expect(whereInFirst(m9, ["m9t1", "m9t2"])).toMatchObject({ status: "started", pct: 40, label: `Lesson 3 of 5: ${m9.topics[2]}` });
    expect(whereInFirst(m9, all5("m9"))).toMatchObject({ status: "done", pct: 100, label: "Finished" });
  });
  it("finishes the rebuilt modules first, whatever was done in the others", () => {
    expect(nextUp([m0, m1], {}, null, firsts, ["m10t1"])).toEqual({ kind: "rebuilt", id: "m0" });
    expect(nextUp([m0, m1], { m0: { beat: 0, reached: 20 } }, "m0", firsts, [])).toEqual({ kind: "rebuilt", id: "m1" });
  });
  it("then the first unfinished first-version module, at its next lesson", () => {
    expect(nextUp([m0, m1], both, "m1", firsts, [])).toEqual({ kind: "first", id: "m9", lesson: 0 });
    expect(nextUp([m0, m1], both, "m1", firsts, ["m9t1", "m9t2"])).toEqual({ kind: "first", id: "m9", lesson: 2 });
    // last worked in m10: carry on there, as the first version's own resume does
    expect(nextUp([m0, m1], both, "m1", firsts, ["m9t1", "m10t1"])).toEqual({ kind: "first", id: "m10", lesson: 1 });
    expect(nextUp([m0, m1], both, "m1", firsts, all5("m9"))).toEqual({ kind: "first", id: "m10", lesson: 0 });
  });
  it("then the final task, and only then all done", () => {
    const every = [...all5("m9"), ...all5("m10")];
    expect(nextUp([m0, m1], both, "m1", firsts, every)).toEqual({ kind: "final" });
    expect(nextUp([m0, m1], both, "m1", firsts, [...every, "finalj1"])).toBeNull();
  });
  it("counts finished modules over the whole course", () => {
    expect(finishedCount([m0, m1], {}, firsts, [])).toBe(0);
    expect(finishedCount([m0, m1], { m0: { beat: 0, reached: 20 } }, firsts, all5("m9"))).toBe(2);
    expect(finishedCount([m0, m1], both, firsts, [...all5("m9"), ...all5("m10")])).toBe(4);
  });
});

/* A module finished on another device ("m1done" in the finished list from
 * the account) counts as finished on this one too. */
describe("finished anywhere counts as finished", () => {
  const count = 3 * m1.lessons.length + 3;
  it("a module finished elsewhere but barely started here reads as finished", () => {
    expect(whereIn(m1, withDone({ beat: 2, reached: 2 }, true, count)).status).toBe("done");
    expect(whereIn(m1, withDone(none, true, count)).status).toBe("done");
  });
  it("not finished anywhere: left as it is", () => {
    expect(withDone({ beat: 2, reached: 4 }, false, count)).toEqual({ beat: 2, reached: 4 });
  });
  it("the place to reopen is kept", () => {
    expect(withDone({ beat: 3, reached: 5 }, true, count)).toEqual({ beat: 3, reached: count - 1 });
  });
});

/* Modules open in order (UAT 18 Dec): the one before must be finished,
 * unless the learner has already started or finished this one. */
describe("modules open in order", () => {
  const order = ["m0", "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13"];
  const learner = (st: Record<string, Status>) => (id: string): Status => st[id] ?? "new";

  it("a fresh learner: only Module 0 is open", () => {
    const st = learner({});
    expect(lockedBy(order, "m0", st)).toBeNull();
    expect(lockedBy(order, "m1", st)).toBe("m0");
    expect(lockedBy(order, "m13", st)).toBe("m12");
  });

  it("a learner part way: finished modules, the one in progress and the next after a finished one are open", () => {
    const st = learner({ m0: "done", m1: "done", m2: "started" });
    expect(order.filter((id) => !lockedBy(order, id, st))).toEqual(["m0", "m1", "m2"]);
    expect(lockedBy(order, "m3", st)).toBe("m2");
    const next = learner({ m0: "done", m1: "done", m2: "done" });
    expect(lockedBy(order, "m3", next)).toBeNull();
    expect(lockedBy(order, "m4", next)).toBe("m3");
  });

  it("a learner who went out of order keeps every module they started or finished", () => {
    const st = learner({ m0: "done", m1: "started", m5: "started", m13: "done" });
    expect(lockedBy(order, "m5", st)).toBeNull();
    expect(lockedBy(order, "m13", st)).toBeNull();
    expect(lockedBy(order, "m1", st)).toBeNull();
    expect(lockedBy(order, "m2", st)).toBe("m1");
    expect(lockedBy(order, "m6", st)).toBe("m5");
    expect(lockedBy(order, "m12", st)).toBe("m11");
  });

  it("Carry on never opens a locked module", () => {
    const m2 = { id: "m2", lessons: m1.lessons };
    /* last looked at m2 (before this rule) without starting it, Module 0 not finished */
    expect(carryOn([m0, m1, m2], { m0: { beat: 3, reached: 3 } }, "m2")).toBe("m0");
    /* Module 0 finished: Module 1 is next, not the locked Module 2 */
    expect(carryOn([m0, m1, m2], { m0: { beat: 0, reached: 20 } }, "m2")).toBe("m1");
    /* a module started out of order is still where Carry on goes */
    expect(carryOn([m0, m1, m2], { m2: { beat: 4, reached: 4 } }, "m2")).toBe("m2");
  });
});
