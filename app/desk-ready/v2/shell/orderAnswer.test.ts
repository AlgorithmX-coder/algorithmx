import { describe, expect, it } from "vitest";
import { orderMistake } from "./orderAnswer";
import { MODULES } from "../modules";

const ITEMS = ["Check each row against its delivery note", "Count the rows against the notes", "Save the sheet (Ctrl+S)", "Attach it to an email and send it"];
const [check, count, save, send] = ITEMS;

describe("put-in-order answers", () => {
  it("the order as written is right", () => {
    expect(orderMistake(ITEMS, [check, count, save, send], [[0, 1]])).toBe(-1);
  });
  it("the tester's order (count, then check) is right when those two are free", () => {
    expect(orderMistake(ITEMS, [count, check, save, send], [[0, 1]])).toBe(-1);
  });
  it("without free places, only the written order is right", () => {
    expect(orderMistake(ITEMS, [count, check, save, send])).toBe(0);
  });
  it("still wrong: saving or sending out of place, even with the first two free", () => {
    expect(orderMistake(ITEMS, [check, save, count, send], [[0, 1]])).toBe(1);
    expect(orderMistake(ITEMS, [save, check, count, send], [[0, 1]])).toBe(0);
    expect(orderMistake(ITEMS, [check, count, send, save], [[0, 1]])).toBe(2);
  });
});

describe("a second whole order that is just as good", () => {
  const a = ["Who", "What", "When", "Number"];
  const b = ["Who", "Number", "What", "When"];
  it("either counts; anything else still fails where it first goes wrong", () => {
    expect(orderMistake(a, a, [], [b])).toBe(-1);
    expect(orderMistake(a, b, [], [b])).toBe(-1);
    expect(orderMistake(a, b)).toBe(1);
    expect(orderMistake(a, ["Number", "Who", "What", "When"], [], [b])).toBe(0);
    expect(orderMistake(a, ["Who", "When", "What", "Number"], [], [b])).toBe(1);
  });
  it("UAT 24 Dec, Module 10 lesson 5: the order the Do it steps use is accepted", () => {
    const q = MODULES.m10.lessons[4].check.find((x) => x.kind === "order");
    if (q?.kind !== "order") throw new Error("no order question");
    const said = ["Who rang, and from where", "The number to ring back", "What they want", "By when"];
    expect(orderMistake(q.items, said, q.free, q.also)).toBe(-1);
    expect(orderMistake(q.items, q.items, q.free, q.also)).toBe(-1);
    expect(orderMistake(q.items, ["By when", "Who rang, and from where", "What they want", "The number to ring back"], q.free, q.also)).toBe(0);
  });
});
