import { describe, expect, it } from "vitest";
import { buildBook } from "./books";
import { rowToShow } from "./geometry";

const sh = buildBook([{ name: "Sheet1", rows: [["Day", "Sales"]] }]).sheets[0];

describe("scrolling a moved chart into view", () => {
  it("a chart moved to G9 whose bottom is below the window scrolls down just enough", () => {
    // rows are 22px; the chart's top at row 9 (y 176), 250px tall; 330px of cells on screen
    const t = rowToShow(sh, 0, 330, 100, 176, 250);
    expect(t).toBeGreaterThan(0);
    expect(176 + 250 - t * 22).toBeLessThanOrEqual(330);
    expect(176 + 250 - (t - 1) * 22).toBeGreaterThan(330);
  });
  it("never scrolls past the chart's top, even when it is taller than the window", () => {
    const t = rowToShow(sh, 0, 200, 100, 176, 400);
    expect(t).toBe(8);
  });
  it("a chart that already fits, or sits above the view, does not scroll", () => {
    expect(rowToShow(sh, 0, 500, 100, 176, 250)).toBe(0);
    expect(rowToShow(sh, 12, 300, 100, 22, 100)).toBe(12);
  });
});
