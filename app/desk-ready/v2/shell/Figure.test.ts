import { describe, expect, it } from "vitest";
import { GUT_TIGHT, GUT_WIDE, TIP_GAP, withTipGap } from "./Figure";

/* The arrow on a figure stops a little short of what it points to
 * (UAT 18 Dec: "leave a small gap between the tip of each arrow and what
 * it points to"). */
describe("withTipGap", () => {
  const box: [number, number, number, number] = [100, 100, 80, 40];

  it("stops short of the box edge when the line runs into the part", () => {
    const pts = withTipGap([[0, 120], [130, 120]], box);
    expect(pts).toEqual([[0, 120], [100 - TIP_GAP, 120]]);
  });

  it("stops short of the box from above", () => {
    const pts = withTipGap([[140, 0], [140, 110]], box);
    expect(pts[1][0]).toBeCloseTo(140);
    expect(pts[1][1]).toBeCloseTo(100 - TIP_GAP);
  });

  it("stops short of the point when the line never reaches the box", () => {
    const pts = withTipGap([[0, 20], [60, 20]], box);
    expect(pts).toEqual([[0, 20], [60 - TIP_GAP, 20]]);
  });

  it("merges points in a straight line so a short last stretch still pulls back", () => {
    const pts = withTipGap([[0, 120], [96, 120], [110, 120]], box);
    expect(pts).toEqual([[0, 120], [100 - TIP_GAP, 120]]);
  });

  it("keeps the corner of an elbow and a stub for the arrowhead", () => {
    const pts = withTipGap([[0, 0], [95, 0], [95, 120], [102, 120]], box);
    expect(pts.slice(0, 3)).toEqual([[0, 0], [95, 0], [95, 120]]);
    expect(pts[3][0]).toBeCloseTo(99);
    expect(pts[3][1]).toBeCloseTo(120);
  });

  it("a slanted line stops short along its own direction", () => {
    const pts = withTipGap([[0, 0], [140, 120]], box);
    const [x, y] = pts[1];
    /* on the line y = 6/7 x, short of where it enters the box (x = 116.7, y = 100) */
    expect(y / x).toBeCloseTo(120 / 140);
    expect(Math.hypot(116.6667 - x, 100 - y)).toBeCloseTo(TIP_GAP, 3);
  });
});

/* UAT 25 Dec: "circles around numbers get cut off at the edges". A number
 * is 26px, sits 10px out from the picture at the sides and 12px out at the
 * top and bottom (Figure's label placement), and a lit one wears a 5px ring
 * (dr2.css). The gutter must hold all of it, or the figure's edge cuts the
 * ring off. */
describe("figure gutters leave room for a lit number", () => {
  const NUM = 26;
  const RING = 5;
  for (const [name, gut] of [["tight", GUT_TIGHT], ["wide", GUT_WIDE]] as const) {
    it(`${name}: top and bottom`, () => {
      expect(gut.top - 12 - NUM - RING).toBeGreaterThanOrEqual(0);
    });
  }
  it("tight: left and right (numbers only, no names)", () => {
    expect(GUT_TIGHT.side - 10 - NUM - RING).toBeGreaterThanOrEqual(0);
  });
});
