import { describe, expect, it } from "vitest";
import type { CheckRunPlanDoor } from "@/app/ai-cleared/engine/types";
import { DIM, dimLabelAt, doorPaths, tagAt, wallOf, wallPieces, windowRect } from "./plan";

const wall = { x1: 0, y1: 0, x2: 10000, y2: 0, t: 300 };
const door = (o: Partial<CheckRunPlanDoor>): CheckRunPlanDoor => ({ tag: "D01", x: 5000, y: 0, wall: "h", width: 1000, leaves: 1, hinge: -1, swing: 1, side: 1, ...o });

describe("general arrangement geometry", () => {
  it("cuts a wall around its openings and runs it past its ends to close the corners", () => {
    const r = wallPieces(wall, [door({}), { x: 8000, y: 0, wall: "h", width: 1200 }]);
    expect(r).toEqual([
      { x: -150, y: -150, w: 4650, h: 300 },
      { x: 5500, y: -150, w: 1900, h: 300 },
      { x: 8600, y: -150, w: 1550, h: 300 },
    ]);
  });

  it("ignores openings in other walls", () => {
    expect(wallPieces(wall, [door({ y: 2000 }), door({ wall: "v", x: 0, y: 500 })])).toHaveLength(1);
    const v = { x1: 0, y1: 0, x2: 0, y2: 6000, t: 100 };
    expect(wallPieces(v, [door({ wall: "v", x: 0, y: 3000 })])).toEqual([
      { x: -50, y: -50, w: 100, h: 2550 },
      { x: -50, y: 3500, w: 100, h: 2550 },
    ]);
    expect(wallOf([wall, v], door({ wall: "v", x: 0, y: 3000 }))).toBe(v);
    expect(wallOf([wall, v], door({ y: 900 }))).toBeUndefined();
  });

  it("draws a leaf from the hinge, the way the door opens, and an arc back to the latch", () => {
    /* hinge at x 4500, opening down from the face at y 150 */
    expect(doorPaths(door({}), 300)).toEqual(["M4500 150L4500 1150A1000 1000 0 0 0 5500 150"]);
    /* the mirror image turns the other way */
    expect(doorPaths(door({ hinge: 1 }), 300)).toEqual(["M5500 150L5500 1150A1000 1000 0 0 1 4500 150"]);
    expect(doorPaths(door({ swing: -1 }), 300)).toEqual(["M4500 -150L4500 -1150A1000 1000 0 0 1 5500 -150"]);
    expect(doorPaths(door({ leaves: 2, width: 1800 }), 300)).toHaveLength(2);
    /* a double-acting pair is drawn swung both ways: the second pair mirrors the first across the wall */
    const both = doorPaths(door({ leaves: 2, width: 1800, both: true }), 300);
    expect(both).toHaveLength(4);
    expect(both.slice(0, 2)).toEqual(doorPaths(door({ leaves: 2, width: 1800 }), 300));
    expect(both.slice(2)).toEqual(doorPaths(door({ leaves: 2, width: 1800, swing: -1 }), 300));
  });

  it("puts a tag on its room's side, past the latch when the door swings that way", () => {
    expect(tagAt(door({ swing: -1, side: 1 }), 300).x).toBe(5000);
    expect(tagAt(door({ swing: -1, side: 1 }), 300).y).toBeGreaterThan(150);
    const t = tagAt(door({}), 300);
    expect(t.x).toBeGreaterThan(5500);
    expect(t.y).toBeGreaterThan(150);
    expect(tagAt(door({ tagAt: { x: 1, y: 2 } }), 300)).toEqual({ x: 1, y: 2 });
  });

  it("draws a window across the wall's thickness", () => {
    expect(windowRect({ x: 3000, y: 0, wall: "h", width: 1200 }, 300)).toEqual({ x: 2400, y: -150, w: 1200, h: 300 });
  });

  it("keeps every dimension figure clear of its own line", () => {
    const flat = dimLabelAt({ x1: 0, y1: -1550, x2: 6000, y2: -1550 });
    expect(flat).toEqual({ x: 3000, y: -1550 - DIM.size / 2 - DIM.clear, upright: false });
    /* the bottom of the figure sits above the line, with room to spare */
    expect(-1550 - (flat.y + DIM.size / 2)).toBeGreaterThanOrEqual(100);
    const up = dimLabelAt({ x1: -1300, y1: 0, x2: -1300, y2: 15000 });
    expect(up.upright).toBe(true);
    expect(up.y).toBe(7500);
    expect(-1300 - (up.x + DIM.size / 2)).toBeGreaterThanOrEqual(100);
  });
});
