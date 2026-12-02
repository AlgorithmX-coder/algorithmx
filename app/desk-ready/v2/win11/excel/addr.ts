/* Cell addresses the Excel way: columns A..XFD, rows 1..1048576. Inside the
 * code rows and columns count from 0; everything a person sees (and every
 * event) uses the A1 form. Pure. */

export const MAX_ROWS = 1_048_576;
export const MAX_COLS = 16_384;

export interface Pos {
  r: number;
  c: number;
}

/** A rectangle of cells, corners included, always normalised (r0 <= r1). */
export interface Range {
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}

export function colName(c: number): string {
  let n = c + 1;
  let s = "";
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export function colIndex(name: string): number {
  let n = 0;
  for (const ch of name.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export const addr = (r: number, c: number) => `${colName(c)}${r + 1}`;

/** "B5" -> {r: 4, c: 1}. Accepts $ signs. Undefined when it is not an address. */
export function parseAddr(text: string): Pos | undefined {
  const m = /^\$?([A-Za-z]{1,3})\$?([0-9]{1,7})$/.exec(text.trim());
  if (!m) return undefined;
  const c = colIndex(m[1]);
  const r = Number(m[2]) - 1;
  if (c < 0 || c >= MAX_COLS || r < 0 || r >= MAX_ROWS) return undefined;
  return { r, c };
}

export function norm(a: Pos, b: Pos = a): Range {
  return { r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c), r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c) };
}

export const single = (p: Pos): Range => ({ r0: p.r, c0: p.c, r1: p.r, c1: p.c });

export const isSingle = (g: Range) => g.r0 === g.r1 && g.c0 === g.c1;

export function inRange(g: Range, r: number, c: number): boolean {
  return r >= g.r0 && r <= g.r1 && c >= g.c0 && c <= g.c1;
}

export const rangeRows = (g: Range) => g.r1 - g.r0 + 1;
export const rangeCols = (g: Range) => g.c1 - g.c0 + 1;

export const isWholeCols = (g: Range) => g.r0 === 0 && g.r1 === MAX_ROWS - 1;
export const isWholeRows = (g: Range) => g.c0 === 0 && g.c1 === MAX_COLS - 1;

/** "A1:B5", "B5", "A:C" or "2:4", as the Name Box and events show it. */
export function rangeText(g: Range): string {
  if (isWholeCols(g) && !isWholeRows(g)) return `${colName(g.c0)}:${colName(g.c1)}`;
  if (isWholeRows(g) && !isWholeCols(g)) return `${g.r0 + 1}:${g.r1 + 1}`;
  if (isSingle(g)) return addr(g.r0, g.c0);
  return `${addr(g.r0, g.c0)}:${addr(g.r1, g.c1)}`;
}

/** Parse what can be typed in the Name Box: "B5", "a1:c9", "C:C", "3:3". */
export function parseRange(text: string): Range | undefined {
  const t = text.trim().replace(/\$/g, "");
  const parts = t.split(":");
  if (parts.length === 1) {
    const p = parseAddr(t);
    return p ? single(p) : undefined;
  }
  if (parts.length !== 2) return undefined;
  const [a, b] = parts;
  if (/^[A-Za-z]{1,3}$/.test(a) && /^[A-Za-z]{1,3}$/.test(b)) {
    const c0 = colIndex(a);
    const c1 = colIndex(b);
    if (c0 >= MAX_COLS || c1 >= MAX_COLS) return undefined;
    return { r0: 0, r1: MAX_ROWS - 1, c0: Math.min(c0, c1), c1: Math.max(c0, c1) };
  }
  if (/^[0-9]+$/.test(a) && /^[0-9]+$/.test(b)) {
    const r0 = Number(a) - 1;
    const r1 = Number(b) - 1;
    if (r0 < 0 || r1 < 0 || r0 >= MAX_ROWS || r1 >= MAX_ROWS) return undefined;
    return { c0: 0, c1: MAX_COLS - 1, r0: Math.min(r0, r1), r1: Math.max(r0, r1) };
  }
  const p = parseAddr(a);
  const q = parseAddr(b);
  return p && q ? norm(p, q) : undefined;
}

/** Every address in a range, row by row (keep ranges small). */
export function* cellsOf(g: Range): Generator<Pos> {
  for (let r = g.r0; r <= g.r1; r++) for (let c = g.c0; c <= g.c1; c++) yield { r, c };
}

export function intersect(a: Range, b: Range): Range | undefined {
  const g = { r0: Math.max(a.r0, b.r0), c0: Math.max(a.c0, b.c0), r1: Math.min(a.r1, b.r1), c1: Math.min(a.c1, b.c1) };
  return g.r0 <= g.r1 && g.c0 <= g.c1 ? g : undefined;
}

export const sameRange = (a: Range, b: Range) => a.r0 === b.r0 && a.c0 === b.c0 && a.r1 === b.r1 && a.c1 === b.c1;

/** Split "B5" into its key parts quickly (for the sparse cell map). */
export function keyPos(key: string): Pos {
  const p = parseAddr(key);
  if (!p) throw new Error(`Not an address: ${key}`);
  return p;
}
