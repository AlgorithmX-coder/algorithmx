import { describe, expect, it } from "vitest";
import type { SimEvent } from "../shell/sim";
import { LESSONS } from "./finalData";
import type { JobMark } from "./finalChecks";
import { addEvent, attemptOf, better, clockOf, keepBest, newRun, readAttempt, readRun, type Attempt } from "./finalScore";

const marks = (right: number): JobMark[] => Array.from({ length: 9 }, (_, i) => ({ id: `j${i}`, status: i < right ? "right" : "wrong", say: i < right ? "" : "x", lesson: LESSONS.m2Say }));
const at = (right: number, hints = 0, when = 1): Attempt => attemptOf(marks(right), { ...newRun(), hints: Array.from({ length: hints }, (_, i) => `h${i}`) }, when);

describe("the final's score", () => {
  it("seven of nine passes; six does not", () => {
    expect(at(7).passed).toBe(true);
    expect(at(6).passed).toBe(false);
    expect(at(9).right).toBe(9);
  });
  it("a retake keeps the best: a pass beats a fail, more right beats fewer, then fewer hints", () => {
    expect(keepBest(at(8, 0, 1), at(5, 0, 2)).right).toBe(8);
    expect(keepBest(at(5, 0, 1), at(7, 3, 2)).right).toBe(7);
    expect(keepBest(at(7, 2, 1), at(7, 0, 2)).at).toBe(2);
    expect(keepBest(at(7, 0, 1), at(7, 0, 2)).at).toBe(1);
    expect(keepBest(null, at(3)).right).toBe(3);
    expect(better(at(9), at(7))).toBe(true);
  });
  it("keeps the events the checks read, drops the noisy ones, and caps the list", () => {
    const e = (type: string, t: number) => ({ type, t }) as unknown as SimEvent;
    let list: SimEvent[] = [];
    list = addEvent(list, e("typed", 1));
    list = addEvent(list, e("mailSent", 2));
    list = addEvent(list, e("cellSelected", 3));
    expect(list.map((x) => (x as { type: string }).type)).toEqual(["mailSent"]);
    for (let i = 0; i < 10; i++) list = addEvent(list, e("saved", 10 + i), 5);
    expect(list.length).toBe(5);
    expect((list[4] as { t: number }).t).toBe(19);
  });
  it("a reload starts the clock where it was", () => {
    expect(clockOf(new Date(2026, 11, 7, 10, 7).getTime())).toBe("10:07");
    expect(clockOf(undefined)).toBeUndefined();
  });
  it("a saved run or attempt that is broken is ignored", () => {
    expect(readRun("not json")).toBeNull();
    expect(readRun(JSON.stringify({ phase: "elsewhere", hints: [], ticks: [] }))).toBeNull();
    expect(readRun(JSON.stringify({ phase: "work", attempt: 2, hints: ["reply", "nope"], ticks: [] }))).toMatchObject({ phase: "work", attempt: 2, hints: ["reply"] });
    expect(readAttempt(JSON.stringify({ right: 3 }))).toBeNull();
    expect(readAttempt(JSON.stringify(at(7)))?.passed).toBe(true);
  });
});
