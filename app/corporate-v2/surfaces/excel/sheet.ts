/* The Excel surface's arithmetic, kept apart from the drawing so it can be
 * tested: what a cell shows, what the formula bar shows, cell addresses,
 * the selected range, and the status bar's Average, Count and Sum.
 * Number formats and their wording are the Desk Ready Excel's (values.ts),
 * so a £, a % and a dd/mm/yyyy date look the same in both. */

import { editText, formatValue, serialFromYmd, type NumFmt } from "@/app/desk-ready/v2/win11/excel/values";

export type { NumFmt };

/** One cell. A plain string is text as typed. The object form can carry a
 * number (`n`) shown through a number format (`fmt`), a formula (`f`) for
 * the formula bar, and the look of the cell. `v`, when given, is what the
 * cell shows, whatever `n` is. */
export type XlCell =
  | string
  | {
      v?: string;
      n?: number;
      fmt?: NumFmt;
      f?: string;
      b?: boolean;
      align?: "left" | "center" | "right";
      fill?: string;
      color?: string;
    };

export type XlSheet = {
  name: string;
  hidden?: boolean;
  /** Column widths in pixels (Excel's default is 64). */
  widths?: number[];
  rows: XlCell[][];
};

/** A rectangle of cells, inclusive, rows and columns from 0. */
export type XlRange = { r1: number; c1: number; r2: number; c2: number };

/** What onSelect reports: the range, its address ("B5:C8" or "C9") and the
 * active cell (where the selection started). */
export type XlSelection = XlRange & { address: string; active: { r: number; c: number } };

/* ---------- formats ---------- */

/** Pounds with pence: £42,300.00. */
export const GBP: NumFmt = { type: "currency", dp: 2 };
/** Pounds, whole: £42,300. */
export const GBP0: NumFmt = { type: "currency", dp: 0 };
/** Percent with one place: 51.0%. */
export const PCT1: NumFmt = { type: "percent", dp: 1 };
/** Percent, whole: 51%. */
export const PCT: NumFmt = { type: "percent", dp: 0 };
/** A date as dd/mm/yyyy (Excel's short date, English (United Kingdom)). */
export const DATE: NumFmt = { type: "shortDate" };
/** A plain number with thousands commas and no places: 1,234. */
export const NUM0: NumFmt = { type: "number", dp: 0, sep: true };

/** Excel's serial number for a date, for a cell's `n`. */
export const xlDate = (y: number, m: number, d: number) => serialFromYmd(y, m, d);

/* ---------- cells ---------- */

/** Excel's column letters: 0 is A, 25 is Z, 26 is AA. */
export const colName = (i: number) => {
  let s = "";
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

export const cellAddress = (r: number, c: number) => `${colName(c)}${r + 1}`;

/** What the cell shows. */
export function cellText(c: XlCell | undefined): string {
  if (c === undefined) return "";
  if (typeof c === "string") return c;
  if (c.v !== undefined) return c.v;
  if (c.n !== undefined) return formatValue(c.n, c.fmt);
  return "";
}

/** What the formula bar shows: the formula if there is one, otherwise the
 * value as Excel keeps it (42300 for £42,300.00, 51% for 51.0%, a date as
 * dd/mm/yyyy). A cell with only text shows that text. */
export function formulaBarText(c: XlCell | undefined): string {
  if (c === undefined) return "";
  if (typeof c === "string") return c;
  if (c.f) return c.f;
  if (c.n !== undefined) return editText(c.n, c.fmt);
  return c.v ?? "";
}

/** Text that reads as a number (typed figures such as "£40,000", "12%"). */
export const numericText = (t: string) => /^[-(]?[£$€]?[0-9,]+([.][0-9]+)?%?[)]?$/.test(t.trim());

/** The number a cell holds, if any: its `n`, or a typed figure. */
export function cellNumber(c: XlCell | undefined): number | null {
  if (c === undefined) return null;
  if (typeof c !== "string" && c.n !== undefined) return c.n;
  const t = cellText(c).trim();
  if (!t || !numericText(t)) return null;
  const neg = t.startsWith("-") || t.startsWith("(");
  const pct = t.endsWith("%") || t.endsWith("%)");
  const n = Number(t.replace(/[^0-9.]/g, ""));
  if (!Number.isFinite(n)) return null;
  return (neg ? -n : n) / (pct ? 100 : 1);
}

/* ---------- ranges ---------- */

/** The range between two corners, whichever way round they were dragged. */
export const rangeOf = (a: { r: number; c: number }, b: { r: number; c: number }): XlRange => ({
  r1: Math.min(a.r, b.r),
  c1: Math.min(a.c, b.c),
  r2: Math.max(a.r, b.r),
  c2: Math.max(a.c, b.c),
});

export const isSingle = (g: XlRange) => g.r1 === g.r2 && g.c1 === g.c2;

export const rangeAddress = (g: XlRange) => (isSingle(g) ? cellAddress(g.r1, g.c1) : `${cellAddress(g.r1, g.c1)}:${cellAddress(g.r2, g.c2)}`);

/** "B5:C8" or "C9" back to a range; undefined if it is not an address. */
export function parseRange(a: string): XlRange | undefined {
  const one = (s: string) => {
    const m = /^([A-Z]{1,3})([1-9][0-9]*)$/.exec(s.trim().toUpperCase());
    if (!m) return undefined;
    let c = 0;
    for (const ch of m[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
    return { r: Number(m[2]) - 1, c: c - 1 };
  };
  const [x, y] = a.split(":");
  const p = one(x);
  const q = y === undefined ? p : one(y);
  return p && q ? rangeOf(p, q) : undefined;
}

/* ---------- the status bar ---------- */

/** Excel's quick totals for a selection: shown only when more than one
 * cell is selected and more than one of them holds something. Average and
 * Sum appear only when at least one is a number, in the first number's
 * format (so £ stays £ and % stays %). */
export function statusStats(sheet: XlSheet, g: XlRange): { average?: string; count: number; sum?: string } | null {
  if (isSingle(g)) return null;
  let count = 0;
  let nums = 0;
  let sum = 0;
  let fmt: NumFmt | undefined;
  for (let r = g.r1; r <= g.r2; r++) {
    const row = sheet.rows[r];
    if (!row) continue;
    for (let c = g.c1; c <= g.c2; c++) {
      const cell = row[c];
      if (!cellText(cell)) continue;
      count++;
      const n = cellNumber(cell);
      if (n === null) continue;
      nums++;
      sum += n;
      if (!fmt) fmt = typeof cell === "object" && cell.n !== undefined ? cell.fmt : guessFmt(cellText(cell));
    }
  }
  if (count < 2) return null;
  const show = (n: number) => formatValue(Math.round(n * 1e9) / 1e9, fmt);
  return nums ? { average: show(sum / nums), count, sum: show(sum) } : { count };
}

/* A typed figure's format, as Excel would have read it on entry. */
function guessFmt(t: string): NumFmt | undefined {
  const dp = /[.]([0-9]+)/.exec(t)?.[1].length ?? 0;
  if (t.includes("£")) return { type: "currency", dp };
  if (t.includes("%")) return { type: "percent", dp };
  if (t.includes(",")) return { type: "number", dp, sep: true };
  return undefined;
}

/* ---------- Copilot replies ---------- */

/** A reply's paragraph split into sentences, for a caller that has prose
 * rather than a list. Splits after . ! or ? followed by a space and a
 * capital, a digit, a £ or a quote; never after "e.g.", "i.e.", "approx.",
 * "vs." or a title, and never inside a figure such as £4.2m. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  /* Written without backslashes, like the rest of this folder. */
  const keep = /(?:^|[^a-z])(?:e[.]g|i[.]e|approx|vs|mr|mrs|ms|dr)[.]$/i;
  let start = 0;
  const re = /[.!?]["')]? +(?=["'(£$€0-9A-Z])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].trimEnd().length;
    const piece = text.slice(start, end);
    if (keep.test(piece)) continue;
    out.push(piece.trim());
    start = m.index + m[0].length;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

/** A suggestion's text with its fill-in parts marked: "Add a column for
 * {description}" gives the plain run and the run Copilot colours. */
export function suggestionParts(s: string): { t: string; slot?: boolean }[] {
  const parts: { t: string; slot?: boolean }[] = [];
  const re = /[{]([^}]*)[}]/g;
  let at = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > at) parts.push({ t: s.slice(at, m.index) });
    parts.push({ t: m[1], slot: true });
    at = m.index + m[0].length;
  }
  if (at < s.length) parts.push({ t: s.slice(at) });
  return parts;
}

/** A suggestion as it is sent: the braces dropped. */
export const suggestionText = (s: string) => suggestionParts(s).map((p) => p.t).join("");
