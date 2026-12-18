import { describe, expect, it } from "vitest";
import { orderMistake } from "./orderAnswer";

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
