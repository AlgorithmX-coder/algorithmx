/* Where rows and columns sit on screen: frozen ones first, then from the
 * scroll position until the viewport is full. Pure, in design pixels. */

import { MAX_COLS, MAX_ROWS, type Range } from "./addr";
import { colWidth, rowHeight, type Sheet } from "./workbook";

export interface Seg {
  i: number;
  /** Offset from the start of the cell area. */
  at: number;
  size: number;
}

export interface Layout {
  cols: Seg[];
  rows: Seg[];
  /** Pixel edge where the frozen part ends. */
  frozenW: number;
  frozenH: number;
  zoom: number;
}

function segs(count: number, frozen: number, from: number, limit: number, size: (i: number) => number, max: number): Seg[] {
  const out: Seg[] = [];
  let at = 0;
  for (let i = 0; i < frozen; i++) {
    const s = size(i);
    out.push({ i, at, size: s });
    at += s;
  }
  for (let i = Math.max(from, frozen); i < max && at < limit; i++) {
    const s = size(i);
    out.push({ i, at, size: s });
    at += s;
  }
  void count;
  return out;
}

export function layout(sh: Sheet, top: number, left: number, w: number, h: number, zoom: number): Layout {
  const z = zoom / 100;
  const fr = sh.freeze?.rows ?? 0;
  const fc = sh.freeze?.cols ?? 0;
  const cols = segs(0, fc, left, w + 1, (c) => Math.round(colWidth(sh, c) * z), MAX_COLS);
  const rows = segs(0, fr, top, h + 1, (r) => Math.round(rowHeight(sh, r) * z), MAX_ROWS);
  const frozenW = cols.filter((s) => s.i < fc).reduce((a, s) => a + s.size, 0);
  const frozenH = rows.filter((s) => s.i < fr).reduce((a, s) => a + s.size, 0);
  return { cols, rows, frozenW, frozenH, zoom: z };
}

/** The segment under a pixel offset (past the end: the next index along). */
export function hit(list: Seg[], at: number): number {
  if (!list.length) return 0;
  for (const s of list) if (at >= s.at && at < s.at + s.size) return s.i;
  if (at < 0) return list[0].i;
  const last = list[list.length - 1];
  return last.i + 1;
}

/** The on-screen box of a range, clipped to what is visible, or null. */
export function rectOf(L: Layout, g: Range): { x: number; y: number; w: number; h: number } | null {
  const cs = L.cols.filter((s) => s.i >= g.c0 && s.i <= g.c1 && s.size > 0);
  const rs = L.rows.filter((s) => s.i >= g.r0 && s.i <= g.r1 && s.size > 0);
  if (!cs.length || !rs.length) return null;
  const x = cs[0].at;
  const y = rs[0].at;
  return { x, y, w: cs[cs.length - 1].at + cs[cs.length - 1].size - x, h: rs[rs.length - 1].at + rs[rs.length - 1].size - y };
}

/** Sheet pixels (100%) from the top-left of A1 to a cell's top-left. */
export function sheetOffset(sh: Sheet, r: number, c: number): { x: number; y: number } {
  let x = 0;
  for (let i = 0; i < c; i++) x += colWidth(sh, i);
  let y = 0;
  for (let i = 0; i < r; i++) y += rowHeight(sh, i);
  return { x, y };
}

/** Where sheet pixel (x, y) shows on screen given the scroll, or null when scrolled away. */
export function toScreen(sh: Sheet, L: Layout, top: number, left: number, x: number, y: number): { x: number; y: number } {
  const fc = sh.freeze?.cols ?? 0;
  const fr = sh.freeze?.rows ?? 0;
  const scrolledX = sheetOffset(sh, 0, Math.max(left, fc)).x - sheetOffset(sh, 0, fc).x;
  const scrolledY = sheetOffset(sh, Math.max(top, fr), 0).y - sheetOffset(sh, fr, 0).y;
  return { x: (x - scrolledX) * L.zoom, y: (y - scrolledY) * L.zoom };
}

/** The scroll row that shows sheet pixels y to y+h (a chart just moved):
 *  scrolls down only as far as its bottom needs, never past its top, and
 *  never up. `areaH` is the screen height of the cells. */
export function rowToShow(sh: Sheet, top: number, areaH: number, zoom: number, y: number, h: number): number {
  const z = zoom / 100;
  const fr = sh.freeze?.rows ?? 0;
  const frozenH = sheetOffset(sh, fr, 0).y * z;
  const scrolled = (t: number) => sheetOffset(sh, Math.max(t, fr), 0).y - sheetOffset(sh, fr, 0).y;
  let t = top;
  while (t < MAX_ROWS - 1 && (y + h - scrolled(t)) * z > areaH && (y - scrolled(t + 1)) * z >= frozenH) t++;
  return t;
}
