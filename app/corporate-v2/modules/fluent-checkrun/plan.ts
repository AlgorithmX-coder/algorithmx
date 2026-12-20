/* Geometry for the general arrangement plan in the checkRun practice
 * (module 320). Pure: the component draws what these return. Everything is
 * in millimetres on the sheet; walls run straight across ("h") or straight
 * up and down ("v"). */

import type { CheckRunPlan, CheckRunPlanDoor } from "@/app/ai-cleared/engine/types";

type Wall = CheckRunPlan["walls"][number];
type Opening = { x: number; y: number; wall: "h" | "v"; width: number };
export type Rect = { x: number; y: number; w: number; h: number };

const isH = (w: Wall) => w.y1 === w.y2;

/* The solid pieces of a wall once its door and window openings are cut out,
 * as rectangles the wall's full thickness. An opening belongs to a wall when
 * its centre sits on the wall's centre line, inside the wall's length. */
export function wallPieces(w: Wall, openings: Opening[]): Rect[] {
  const h = isH(w);
  const a = Math.min(h ? w.x1 : w.y1, h ? w.x2 : w.y2);
  const b = Math.max(h ? w.x1 : w.y1, h ? w.x2 : w.y2);
  /* the wall runs on past its ends by half a thickness, so corners close */
  const lo = a - w.t / 2;
  const hi = b + w.t / 2;
  const line = h ? w.y1 : w.x1;
  const cuts = openings
    .filter((o) => (o.wall === "h") === h && Math.abs((h ? o.y : o.x) - line) < w.t / 2 && (h ? o.x : o.y) > a && (h ? o.x : o.y) < b)
    .map((o) => [(h ? o.x : o.y) - o.width / 2, (h ? o.x : o.y) + o.width / 2] as const)
    .sort((p, q) => p[0] - q[0]);
  const spans: [number, number][] = [];
  let at = lo;
  for (const [c0, c1] of cuts) {
    if (c0 > at) spans.push([at, c0]);
    at = Math.max(at, c1);
  }
  if (hi > at) spans.push([at, hi]);
  return spans.map(([s, e]) => (h ? { x: s, y: line - w.t / 2, w: e - s, h: w.t } : { x: line - w.t / 2, y: s, w: w.t, h: e - s }));
}

/* The wall a door or window sits in: the first whose centre line it is on. */
export function wallOf(walls: Wall[], o: Opening): Wall | undefined {
  return walls.find((w) => {
    const h = isH(w);
    if ((o.wall === "h") !== h) return false;
    const a = Math.min(h ? w.x1 : w.y1, h ? w.x2 : w.y2);
    const b = Math.max(h ? w.x1 : w.y1, h ? w.x2 : w.y2);
    const along = h ? o.x : o.y;
    return Math.abs((h ? o.y : o.x) - (h ? w.y1 : w.x1)) < w.t / 2 && along > a && along < b;
  });
}

/* Map "along the wall" (u) and "across it" (v) to sheet x and y. */
const at = (d: CheckRunPlanDoor, u: number, v: number) => (d.wall === "h" ? { x: d.x + u, y: d.y + v } : { x: d.x + v, y: d.y + u });

/* A door's leaves and swing arcs as SVG path data, drawn from the face of
 * the wall it opens to. A double-acting door is drawn swung both ways. */
export function doorPaths(d: CheckRunPlanDoor, t: number): string[] {
  const swings = d.both ? [d.swing, -d.swing] : [d.swing];
  const leaves = d.leaves === 2 ? [{ hinge: -1, w: d.width / 2 }, { hinge: 1, w: d.width / 2 }] : [{ hinge: d.hinge, w: d.width }];
  return swings.flatMap((swing) => leaves.map(({ hinge, w }) => {
    const face = swing * (t / 2);
    const hingeU = hinge * (d.width / 2);
    const h0 = at(d, hingeU, face);
    const tip = at(d, hingeU, face + swing * w);
    const latch = at(d, hingeU - hinge * w, face);
    /* the arc turns from the open leaf back to the latch side of the
     * opening; its direction follows from where those points lie */
    const cross = (tip.x - h0.x) * (latch.y - h0.y) - (tip.y - h0.y) * (latch.x - h0.x);
    const sweep = cross > 0 ? 1 : 0;
    const r = (n: number) => Math.round(n);
    return `M${r(h0.x)} ${r(h0.y)}L${r(tip.x)} ${r(tip.y)}A${r(w)} ${r(w)} 0 0 ${sweep} ${r(latch.x)} ${r(latch.y)}`;
  }));
}

/* Door tags are this size on the sheet, and sit this far from the wall. */
export const TAG = { w: 1150, h: 560, gap: 520 };

/* Where a door's tag sits: on the side of the room it serves, beside the
 * opening. If the door also opens into that room, the tag moves past the
 * latch side so the swing stays clear. */
export function tagAt(d: CheckRunPlanDoor, t: number): { x: number; y: number } {
  if (d.tagAt) return d.tagAt;
  const across = d.side * (t / 2 + TAG.gap + (d.wall === "h" ? TAG.h : TAG.w) / 2);
  if (d.swing !== d.side) return at(d, 0, across);
  const latchEnd = d.leaves === 2 ? 1 : -d.hinge;
  const along = latchEnd * (d.width / 2 + 200 + (d.wall === "h" ? TAG.w : TAG.h) / 2);
  return at(d, along, d.side * (t / 2 + 200 + (d.wall === "h" ? TAG.h : TAG.w) / 2));
}

/* A window: the opening across the wall, with the glass line along it. */
export function windowRect(o: Opening, t: number): Rect {
  return o.wall === "h" ? { x: o.x - o.width / 2, y: o.y - t / 2, w: o.width, h: t } : { x: o.x - t / 2, y: o.y - o.width / 2, w: t, h: o.width };
}

/* A dimension's figure sits above its line (left of it, for an upright
 * line), with clear space between the line and the bottom of the figure. The
 * text is drawn centred on this point, so the gap is half the size plus a
 * margin. The ticks are 220 each side of the line. */
export const DIM = { size: 440, clear: 140 };
export function dimLabelAt(d: { x1: number; y1: number; x2: number; y2: number }): { x: number; y: number; upright: boolean } {
  const off = DIM.size / 2 + DIM.clear;
  const upright = d.x1 === d.x2;
  return upright ? { x: d.x1 - off, y: (d.y1 + d.y2) / 2, upright } : { x: (d.x1 + d.x2) / 2, y: d.y1 - off, upright };
}

export const inside =(p: { x: number; y: number }, r: Rect) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h;
