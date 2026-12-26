import { describe, expect, it } from "vitest";
import { fillDoubleEnd } from "./fillRange";

/** A tiny sheet: the set holds "r,c" for every cell with something in it. */
const sheet = (cells: [number, number][]) => {
  const s = new Set(cells.map(([r, c]) => `${r},${c}`));
  return (r: number, c: number) => s.has(`${r},${c}`);
};
const col = (c: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, c] as [number, number]);

describe("fillDoubleEnd (double-click the fill handle)", () => {
  it("UAT 25 Dec: G2 above a Total in G7 stops at G6, not on the Total", () => {
    /* rows 1-6 hold the days (0-based: header row 0, days 1-5, Total row 6);
     * column F (5) runs on to its own total in F7 (row 6); G7 holds the Total */
    const f = sheet([...col(5, 0, 6), [0, 6], [1, 6], [6, 6]]);
    expect(fillDoubleEnd({ r0: 1, c0: 6, r1: 1, c1: 6 }, f)).toBe(5);
  });
  it("fills as far as the list beside it goes when nothing is below", () => {
    const f = sheet([...col(5, 0, 10), [1, 6]]);
    expect(fillDoubleEnd({ r0: 1, c0: 6, r1: 1, c1: 6 }, f)).toBe(10);
  });
  it("uses the right-hand column when the left one is empty", () => {
    const f = sheet([...col(3, 0, 7), [1, 2]]);
    expect(fillDoubleEnd({ r0: 1, c0: 2, r1: 1, c1: 2 }, f)).toBe(7);
  });
  it("fills nothing when there is no list beside it", () => {
    expect(fillDoubleEnd({ r0: 1, c0: 6, r1: 1, c1: 6 }, sheet([[1, 6]]))).toBeNull();
  });
  it("fills nothing when the cell just below is already taken", () => {
    const f = sheet([...col(5, 0, 6), [1, 6], [2, 6]]);
    expect(fillDoubleEnd({ r0: 1, c0: 6, r1: 1, c1: 6 }, f)).toBeNull();
  });
  it("a wider selection stops above the first row with anything in any of its columns", () => {
    const f = sheet([...col(1, 0, 9), [1, 2], [1, 3], [7, 3]]);
    expect(fillDoubleEnd({ r0: 1, c0: 2, r1: 1, c1: 3 }, f)).toBe(6);
  });
});
