import { describe, expect, it } from "vitest";
import { placeCards } from "./commentPlace";

describe("where Word's comment cards sit", () => {
  it("level with their words, and stacked so they never overlap", () => {
    const t = placeCards(
      [
        { id: "a", anchor: 100, h: 120 },
        { id: "b", anchor: 150, h: 80 },
        { id: "c", anchor: 600, h: 80 },
      ],
      null,
    );
    expect(t).toEqual({ a: 92, b: 220, c: 592 });
  });
  it("lifts a card low in the window so its Reply is inside it", () => {
    const t = placeCards([{ id: "k1", anchor: 520, h: 150 }], { top: 200, bottom: 600 });
    expect(t.k1 + 150).toBeLessThanOrEqual(600 - 12);
    expect(t.k1).toBe(438);
  });
  it("leaves a card that already fits where it is", () => {
    expect(placeCards([{ id: "k1", anchor: 300, h: 150 }], { top: 200, bottom: 600 })).toEqual({ k1: 292 });
  });
  it("the cards above make room, still without overlapping", () => {
    const t = placeCards(
      [
        { id: "a", anchor: 400, h: 100 },
        { id: "b", anchor: 520, h: 150 },
      ],
      { top: 200, bottom: 600 },
    );
    expect(t.b).toBe(438);
    expect(t.a + 100 + 8).toBeLessThanOrEqual(t.b);
  });
  it("does not move a card for words out of sight", () => {
    expect(placeCards([{ id: "k1", anchor: 900, h: 150 }], { top: 200, bottom: 600 })).toEqual({ k1: 892 });
  });
  it("never lifts a card above the top of the window", () => {
    const t = placeCards([{ id: "k1", anchor: 260, h: 500 }], { top: 200, bottom: 600 });
    expect(t.k1).toBe(212);
  });
});
