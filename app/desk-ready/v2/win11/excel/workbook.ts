/* The workbook: sheets of cells with their formats, and every change Excel
 * can make to it as a pure reducer. Values are worked out by `compute`,
 * which is memoised on the (immutable) workbook, so a check and the screen
 * always see the same numbers. No React, no DOM, no clock: TODAY() comes in
 * as `today` (a date serial taken from the simulator's clock). */

import { MAX_COLS, MAX_ROWS, addr, colName, inRange, intersect, isSingle, norm, parseAddr, rangeText, type Pos, type Range } from "./addr";
import { adjustFormula, dropSheetRefs, evaluateFormula, moveRefs, normalizeFormula, renameSheetRefs, shiftFormula, type EvalCtx, type Shift } from "./formula";
import { DAYS, MONTHS, autoAlign, bumpDecimals, editText, err, fmtCode, formatValue, isErr, parseInput, round15, ymdFromSerial, type NumFmt, type Scalar } from "./values";

/* ---------- the model ---------- */

export type BorderLine = "thin" | "medium" | "thick" | "double";

export interface Style {
  b?: boolean;
  i?: boolean;
  u?: boolean;
  strike?: boolean;
  font?: string;
  size?: number;
  color?: string;
  fill?: string;
  fmt?: NumFmt;
  h?: "left" | "center" | "right";
  v?: "top" | "middle" | "bottom";
  wrap?: boolean;
  indent?: number;
  bt?: BorderLine;
  bb?: BorderLine;
  bl?: BorderLine;
  br?: BorderLine;
  /** Typed with a leading apostrophe: text on purpose. */
  quote?: boolean;
  /** Cell style from the Styles gallery ("Good", "Heading 1"). */
  named?: string;
}

export interface Cell {
  /** A constant (a typed value). */
  v?: number | string | boolean | null;
  /** A formula, with its "=". */
  f?: string;
  s?: Style;
}

export type FilterCrit =
  | { kind: "values"; values: string[] }
  | { kind: "number"; op: ">" | "<" | "=" | ">=" | "<=" | "<>" | "between"; a: number; b?: number }
  | { kind: "text"; op: "contains" | "begins" | "ends" | "equals" | "notContains"; text: string };

export interface AutoFilter {
  /** Header row first. */
  range: Range;
  /** Keyed by column (from 0, the sheet column). */
  criteria: Record<number, FilterCrit>;
  /** Rows the filter hides right now. */
  hidden: number[];
  sort?: { col: number; dir: "asc" | "desc" };
  table?: string;
}

export interface Table {
  name: string;
  range: Range;
  style: string;
  header: boolean;
  banded: boolean;
}

export type CfKind = "gt" | "lt" | "eq" | "between" | "text" | "duplicate" | "scale";
export type CfLook = "lightRedDark" | "yellowDark" | "greenDark" | "lightRed" | "redText" | "redBorder";
export interface CfRule {
  id: string;
  range: Range;
  kind: CfKind;
  a?: number | string;
  b?: number;
  look: CfLook;
}

export type ChartKind = "column" | "bar" | "line" | "pie";
export interface Chart {
  id: string;
  kind: ChartKind;
  /** The data, on this sheet. */
  range: Range;
  title: string;
  /** Position and size in sheet pixels at 100% (from the top left of A1). */
  x: number;
  y: number;
  w: number;
  h: number;
  legend: "right" | "bottom" | "top" | "none";
  style: number;
}

/** A picture put on the sheet (Insert > Pictures), e.g. a photo of a receipt. */
export interface Picture {
  id: string;
  name: string;
  /** Where it came from on the computer. */
  path: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Validation {
  range: Range;
  kind: "list";
  items: string[];
}

export interface Sheet {
  id: string;
  name: string;
  cells: Record<string, Cell>;
  colW: Record<number, number>;
  rowH: Record<number, number>;
  hiddenRows: number[];
  hiddenCols: number[];
  freeze: { rows: number; cols: number } | null;
  merges: Range[];
  filter: AutoFilter | null;
  tables: Table[];
  cf: CfRule[];
  charts: Chart[];
  validations: Validation[];
  pictures?: Picture[];
  tabColor?: string;
}

export interface Workbook {
  v: 1;
  sheets: Sheet[];
  active: number;
  /** Counters for ids and default names (Sheet2, Chart 1, Table1). */
  seq: number;
}

export const DEFAULT_COL_W = 76;
export const DEFAULT_ROW_H = 22;
export const DEFAULT_FONT = "Aptos Narrow";
export const DEFAULT_SIZE = 11;

export function newSheet(name: string, id: string): Sheet {
  return { id, name, cells: {}, colW: {}, rowH: {}, hiddenRows: [], hiddenCols: [], freeze: null, merges: [], filter: null, tables: [], cf: [], charts: [], validations: [], pictures: [] };
}

export function newWorkbook(sheetNames: string[] = ["Sheet1"]): Workbook {
  return { v: 1, sheets: sheetNames.map((n, i) => newSheet(n, `s${i + 1}`)), active: 0, seq: sheetNames.length + 1 };
}

export const colWidth = (sh: Sheet, c: number) => (sh.hiddenCols.includes(c) ? 0 : sh.colW[c] ?? DEFAULT_COL_W);
export const rowHeight = (sh: Sheet, r: number) => (sh.hiddenRows.includes(r) || sh.filter?.hidden.includes(r) ? 0 : sh.rowH[r] ?? autoRowHeight(sh, r));

/** Taller rows for big text or wrapped text, as Excel autofits them.
 * Worked out once per version of the sheet's cells and widths. */
const autoCache = new WeakMap<Record<string, Cell>, { colW: Record<number, number>; rows: Record<number, number> }>();
function autoRowHeight(sh: Sheet, r: number): number {
  let hit = autoCache.get(sh.cells);
  if (!hit || hit.colW !== sh.colW) {
    const rows: Record<number, number> = {};
    for (const key in sh.cells) {
      const cell = sh.cells[key];
      if (!cell.s?.size && !cell.s?.wrap) continue;
      const p = parseAddr(key)!;
      let h = rows[p.r] ?? DEFAULT_ROW_H;
      if (cell.s?.size && cell.s.size > 11) h = Math.max(h, Math.round(cell.s.size * 1.333 * 1.5) + 2);
      if (cell.s?.wrap && typeof cell.v === "string") {
        const per = Math.max(4, Math.floor(((sh.colW[p.c] ?? DEFAULT_COL_W) - 8) / 7));
        const lines = cell.v.split("\n").reduce((n, l) => n + Math.max(1, Math.ceil(l.length / per)), 0);
        h = Math.max(h, lines * 18 + 4);
      }
      rows[p.r] = h;
    }
    hit = { colW: sh.colW, rows };
    autoCache.set(sh.cells, hit);
  }
  return hit.rows[r] ?? DEFAULT_ROW_H;
}

export function sheetIndexByName(wb: Workbook, name: string): number {
  return wb.sheets.findIndex((s) => s.name.toLowerCase() === name.toLowerCase());
}

/** How far the sheet's data goes: number of rows and columns in use. */
const usedCache = new WeakMap<Record<string, Cell>, { rows: number; cols: number }>();
export function usedSize(sh: Sheet): { rows: number; cols: number } {
  const hit = usedCache.get(sh.cells);
  if (hit) return hit;
  let rows = 0;
  let cols = 0;
  for (const key in sh.cells) {
    const c = sh.cells[key];
    if (c.v === undefined && c.f === undefined && c.v !== null) continue;
    const p = parseAddr(key)!;
    rows = Math.max(rows, p.r + 1);
    cols = Math.max(cols, p.c + 1);
  }
  const out = { rows, cols };
  usedCache.set(sh.cells, out);
  return out;
}

const hasContent = (c: Cell | undefined) => !!c && (c.f !== undefined || (c.v !== undefined && c.v !== null && c.v !== ""));

/* ---------- working values out ---------- */

export interface Computed {
  /** Per sheet: formula cells' values, by address. */
  values: Map<string, Scalar>[];
  /** Cells caught in a loop ("Sheet1!A1"). */
  circular: string[];
}

const compCache = new WeakMap<Workbook, Map<number, Computed>>();

/** Every formula worked out. Memoised per workbook and day. */
export function compute(wb: Workbook, today: number, now = today): Computed {
  let byDay = compCache.get(wb);
  const hit = byDay?.get(today);
  if (hit) return hit;
  const values = wb.sheets.map(() => new Map<string, Scalar>());
  const circular: string[] = [];
  const busy = new Set<string>();
  const cellValue = (si: number, r: number, c: number): Scalar => {
    const sh = wb.sheets[si];
    if (!sh) return err("#REF!");
    const key = addr(r, c);
    const cell = sh.cells[key];
    if (!cell) return null;
    if (cell.f === undefined) return cell.v ?? null;
    const memo = values[si].get(key);
    if (memo !== undefined) return memo;
    const id = `${si}:${key}`;
    if (busy.has(id)) {
      if (!circular.includes(`${sh.name}!${key}`)) circular.push(`${sh.name}!${key}`);
      return 0;
    }
    busy.add(id);
    const ctx: EvalCtx = {
      sheet: si,
      sheetIndex: (n) => sheetIndexByName(wb, n),
      cell: cellValue,
      used: (s) => (wb.sheets[s] ? usedSize(wb.sheets[s]) : { rows: 0, cols: 0 }),
      today,
      now,
    };
    let v = evaluateFormula(cell.f, ctx);
    if (v === null) v = 0;
    busy.delete(id);
    values[si].set(key, v);
    return v;
  };
  wb.sheets.forEach((sh, si) => {
    for (const key in sh.cells) {
      const cell = sh.cells[key];
      if (cell.f !== undefined) {
        const p = parseAddr(key)!;
        cellValue(si, p.r, p.c);
      }
    }
  });
  const out = { values, circular };
  if (!byDay) {
    byDay = new Map();
    compCache.set(wb, byDay);
  }
  byDay.set(today, out);
  return out;
}

export function valueOf(wb: Workbook, comp: Computed, si: number, r: number, c: number): Scalar {
  const cell = wb.sheets[si]?.cells[addr(r, c)];
  if (!cell) return null;
  if (cell.f !== undefined) return comp.values[si].get(addr(r, c)) ?? 0;
  return cell.v ?? null;
}

/** The number format a formula cell gets when it has none of its own:
 * Excel copies the format of the first referenced cell for simple maths
 * (=C2*D2 where D2 is money shows money), and dates for TODAY(). */
export function effectiveFmt(wb: Workbook, si: number, r: number, c: number, depth = 0): NumFmt | undefined {
  const sh = wb.sheets[si];
  const cell = sh?.cells[addr(r, c)];
  if (!cell) return undefined;
  if (cell.s?.fmt) return cell.s.fmt;
  if (cell.f === undefined || depth > 4) return undefined;
  const f = cell.f.toUpperCase();
  if (/^=TODAY\(\)$/.test(f) || /^=DATE\(/.test(f)) return { type: "shortDate" };
  if (/^=NOW\(\)$/.test(f)) return { type: "shortDate" };
  if (/^=(COUNT|COUNTA|COUNTIF|COUNTIFS|COUNTBLANK|LEN|ROUND|INT|DAY|MONTH|YEAR|WEEKDAY|MATCH)\(/.test(f)) return undefined;
  // The first referenced cell with a format of its own decides.
  const body = f.replace(/"[^"]*"/g, "");
  for (const m of body.matchAll(/(?:(?:'([^']+)'|([A-Za-z_][A-Za-z0-9_.]*))!)?[$]?([A-Z]{1,3})[$]?([0-9]+)(?![0-9A-Z(])/g)) {
    const sheetName = m[1] ?? m[2];
    const target = sheetName ? sheetIndexByName(wb, sheetName) : si;
    if (target < 0) continue;
    const p = parseAddr(`${m[3]}${m[4]}`);
    if (!p || (target === si && p.r === r && p.c === c)) continue;
    const fmt = effectiveFmt(wb, target, p.r, p.c, depth + 1);
    if (!fmt || fmt.type === "general" || fmt.type === "text") continue;
    // A percentage or date multiplied or divided is not a percentage or date.
    if (/[*/]/.test(f) && ["percent", "shortDate", "longDate", "dayMonth", "time"].includes(fmt.type)) return undefined;
    return fmt;
  }
  return undefined;
}

/** What a cell shows (full width, no ##### yet). */
export function displayText(wb: Workbook, comp: Computed, si: number, r: number, c: number): string {
  const v = valueOf(wb, comp, si, r, c);
  return formatValue(v, effectiveFmt(wb, si, r, c));
}

/** What the formula bar shows for a cell. */
export function formulaBarText(wb: Workbook, si: number, r: number, c: number): string {
  const cell = wb.sheets[si]?.cells[addr(r, c)];
  if (!cell) return "";
  if (cell.f !== undefined) return cell.f;
  return editText(cell.v ?? null, cell.s?.fmt, cell.s?.quote);
}

export function alignOf(wb: Workbook, comp: Computed, si: number, r: number, c: number): "left" | "center" | "right" {
  const cell = wb.sheets[si]?.cells[addr(r, c)];
  if (cell?.s?.h) return cell.s.h;
  return autoAlign(valueOf(wb, comp, si, r, c));
}

/* ---------- small immutable helpers ---------- */

function withSheet(wb: Workbook, si: number, fn: (sh: Sheet) => Sheet): Workbook {
  const sh = wb.sheets[si];
  if (!sh) return wb;
  const next = fn(sh);
  if (next === sh) return wb;
  return { ...wb, sheets: wb.sheets.map((s, i) => (i === si ? next : s)) };
}

function putCell(cells: Record<string, Cell>, key: string, cell: Cell | null | undefined) {
  if (!cell || (cell.v === undefined && cell.f === undefined && (!cell.s || !Object.keys(cell.s).length))) delete cells[key];
  else cells[key] = cell;
}

function cleanStyle(s: Style | undefined): Style | undefined {
  if (!s) return undefined;
  const out: Style = {};
  for (const [k, v] of Object.entries(s)) if (v !== undefined && v !== false && v !== null) (out as Record<string, unknown>)[k] = v;
  return Object.keys(out).length ? out : undefined;
}

/** Apply fn to every formula in the workbook (all sheets). */
function mapFormulas(wb: Workbook, fn: (f: string, sheetName: string) => string): Workbook {
  let changed = false;
  const sheets = wb.sheets.map((sh) => {
    let cells: Record<string, Cell> | null = null;
    for (const key in sh.cells) {
      const cell = sh.cells[key];
      if (cell.f === undefined) continue;
      const f = fn(cell.f, sh.name);
      if (f !== cell.f) {
        cells ??= { ...sh.cells };
        cells[key] = { ...cell, f };
      }
    }
    if (!cells) return sh;
    changed = true;
    return { ...sh, cells };
  });
  return changed ? { ...wb, sheets } : wb;
}

/** Cells in a range: their keys (only cells that exist). */
function keysIn(sh: Sheet, g: Range): string[] {
  const out: string[] = [];
  const area = (g.r1 - g.r0 + 1) * (g.c1 - g.c0 + 1);
  if (area <= 4096) {
    for (let r = g.r0; r <= g.r1; r++) for (let c = g.c0; c <= g.c1; c++) if (sh.cells[addr(r, c)]) out.push(addr(r, c));
    return out;
  }
  for (const key in sh.cells) {
    const p = parseAddr(key)!;
    if (inRange(g, p.r, p.c)) out.push(key);
  }
  return out;
}

/** Each cell position in a range, capped at the used area for whole rows
 * and columns so formatting a column is cheap. */
function* positions(sh: Sheet, g: Range, styleOnly = false): Generator<Pos> {
  const used = usedSize(sh);
  const r1 = g.r1 >= MAX_ROWS - 1 ? Math.max(g.r0, used.rows - 1, styleOnly ? g.r0 : 0) : g.r1;
  const c1 = g.c1 >= MAX_COLS - 1 ? Math.max(g.c0, used.cols - 1) : g.c1;
  for (let r = g.r0; r <= r1; r++) for (let c = g.c0; c <= c1; c++) yield { r, c };
}

/* ---------- actions ---------- */

export interface Clip {
  sheet: string;
  range: Range;
  /** Row by row; null for an empty cell. */
  cells: (Cell | null)[][];
  /** Text form, tab separated, for Notepad and email. */
  text: string;
  cut: boolean;
  /** Column widths, for Paste > Keep Source Column Widths. */
  widths: number[];
}

export type PasteMode = "all" | "values" | "formulas" | "formats" | "noBorders" | "transpose" | "widths";

export type WbAction =
  | { type: "input"; sheet: number; at: Pos; text: string; today: number }
  | { type: "cells"; sheet: number; cells: Record<string, Cell | null> }
  | { type: "clear"; sheet: number; ranges: Range[]; what: "contents" | "formats" | "all" }
  | { type: "style"; sheet: number; ranges: Range[]; patch: Partial<Style> }
  | { type: "toggle"; sheet: number; ranges: Range[]; key: "b" | "i" | "u" | "strike" | "wrap"; at: Pos }
  | { type: "decimals"; sheet: number; ranges: Range[]; delta: number; today: number }
  | { type: "fontSize"; sheet: number; ranges: Range[]; delta: number; at: Pos }
  | { type: "borders"; sheet: number; ranges: Range[]; kind: "bottom" | "top" | "left" | "right" | "none" | "all" | "outside" | "thickOutside" | "bottomDouble" | "thickBottom" | "topBottom" }
  | { type: "merge"; sheet: number; range: Range; how: "center" | "across" | "cells" | "unmerge" }
  | { type: "fill"; sheet: number; src: Range; to: Range; today: number }
  | { type: "fillDir"; sheet: number; range: Range; dir: "down" | "right" | "up" | "left" }
  | { type: "paste"; sheet: number; target: Range; clip: Clip; mode: PasteMode; today: number }
  | { type: "insert"; sheet: number; axis: "row" | "col"; at: number; count: number }
  | { type: "delete"; sheet: number; axis: "row" | "col"; at: number; count: number }
  | { type: "shiftCells"; sheet: number; range: Range; dir: "down" | "right" | "up" | "left" }
  | { type: "size"; sheet: number; axis: "row" | "col"; indexes: number[]; px: number | null }
  | { type: "hide"; sheet: number; axis: "row" | "col"; indexes: number[]; hidden: boolean }
  | { type: "freeze"; sheet: number; rows: number; cols: number }
  | { type: "sort"; sheet: number; range: Range; keys: { col: number; dir: "asc" | "desc" }[]; header: boolean; today: number }
  | { type: "autoFilter"; sheet: number; range: Range | null }
  | { type: "filterCol"; sheet: number; col: number; crit: FilterCrit | null; today: number }
  | { type: "removeDuplicates"; sheet: number; range: Range; cols: number[]; header: boolean; today: number }
  | { type: "table"; sheet: number; range: Range; header: boolean; style: string; today: number }
  | { type: "cf"; sheet: number; rule: CfRule }
  | { type: "cfClear"; sheet: number; range: Range | null }
  | { type: "chart"; sheet: number; chart: Chart }
  | { type: "chartUpdate"; sheet: number; id: string; patch: Partial<Chart> }
  | { type: "chartDelete"; sheet: number; id: string }
  | { type: "picture"; sheet: number; picture: Picture }
  | { type: "pictureUpdate"; sheet: number; id: string; patch: Partial<Picture> }
  | { type: "pictureDelete"; sheet: number; id: string }
  | { type: "addSheet"; at?: number; name?: string }
  | { type: "renameSheet"; sheet: number; name: string }
  | { type: "deleteSheet"; sheet: number }
  | { type: "moveSheet"; sheet: number; to: number }
  | { type: "activate"; sheet: number }
  | { type: "tabColor"; sheet: number; color: string | null }
  | { type: "validation"; sheet: number; range: Range; items: string[] | null };

/** Why a sheet name is refused, as Excel says it, or null. */
export function sheetNameProblem(wb: Workbook, name: string, except = -1): string | null {
  const n = name.trim();
  if (!n) return "You typed an invalid name for a sheet. Make sure that:\n\n• The name that you type does not exceed 31 characters.\n• The name does not contain any of the following characters: : \\ / ? * [ or ]\n• You did not leave the name blank.";
  if (n.length > 31 || /[:\\/?*[\]]/.test(n) || n.startsWith("'") || n.endsWith("'")) return "You typed an invalid name for a sheet. Make sure that:\n\n• The name that you type does not exceed 31 characters.\n• The name does not contain any of the following characters: : \\ / ? * [ or ]\n• You did not leave the name blank.";
  if (wb.sheets.some((s, i) => i !== except && s.name.toLowerCase() === n.toLowerCase())) return "That name is already taken. Try a different one.";
  return null;
}

export function nextSheetName(wb: Workbook): string {
  let i = wb.sheets.length + 1;
  while (wb.sheets.some((s) => s.name.toLowerCase() === `sheet${i}`)) i++;
  return `Sheet${i}`;
}

const yearOf = (today: number) => ymdFromSerial(today).y;

/** The cell that typing `text` over `old` leaves (null: nothing left). */
export function typedCell(old: Cell | undefined, text: string, today: number): Cell | null {
  const p = parseInput(text, old?.s?.fmt, yearOf(today));
  const s: Style = { ...(old?.s ?? {}) };
  delete s.quote;
  if (p.kind === "formula") return { f: normalizeFormula(p.text), s: cleanStyle(s) };
  // A typed £, % or date sets the format; a plain number keeps the one the cell has.
  if (p.fmt && (!s.fmt || s.fmt.type === "general" || p.fmt.type !== "number")) s.fmt = p.fmt;
  if (p.quote) s.quote = true;
  return p.v === null ? (cleanStyle(s) ? { s: cleanStyle(s) } : null) : { v: p.v, s: cleanStyle(s) };
}

/** Set what was typed into one cell. */
function input(wb: Workbook, si: number, at: Pos, text: string, today: number): Workbook {
  return withSheet(wb, si, (sh) => {
    const key = addr(at.r, at.c);
    const cells = { ...sh.cells };
    putCell(cells, key, typedCell(sh.cells[key], text, today));
    return { ...sh, cells };
  });
}

/** Many cells typed at once (building a workbook): one pass, one copy. */
export function typeMany(wb: Workbook, si: number, entries: [Pos, string][], today: number): Workbook {
  return withSheet(wb, si, (sh) => {
    const cells = { ...sh.cells };
    for (const [p, text] of entries) {
      const key = addr(p.r, p.c);
      putCell(cells, key, typedCell(cells[key], text, today));
    }
    return { ...sh, cells };
  });
}

/* ----- fill handle series ----- */

const SERIES_LISTS = [DAYS.slice(1).concat(DAYS[0]), DAYS.slice(1).concat(DAYS[0]).map((d) => d.slice(0, 3)), MONTHS, MONTHS.map((m) => m.slice(0, 3))];

function listOf(text: string): { list: string[]; i: number } | null {
  for (const list of SERIES_LISTS) {
    const i = list.findIndex((x) => x.toLowerCase() === text.toLowerCase());
    if (i >= 0) return { list, i };
  }
  return null;
}

function matchCase(word: string, like: string): string {
  if (like === like.toUpperCase()) return word.toUpperCase();
  if (like === like.toLowerCase()) return word.toLowerCase();
  return word;
}

/**
 * The value at step `k` of a fill (k = 1 is the first new cell after the
 * source; negative k runs backwards for up/left fills), given the source
 * cells in order. Mirrors Excel's AutoFill: one number copies, two or more
 * make a series; dates, weekdays, months and "Item 1" text count on.
 */
export function seriesAt(src: Cell[], k: number, n: number, dir: 1 | -1): Cell {
  // The source cell this step repeats (for copies, formats and formulas).
  const idx = dir === 1 ? (((k - 1) % n) + n) % n : (((n - (((k - 1) % n) + 1)) % n) + n) % n;
  const base = src[idx];
  const allNums = src.every((c) => c.f === undefined && typeof c.v === "number");
  const isDate = (c: Cell) => !!c.s?.fmt && ["shortDate", "longDate", "dayMonth"].includes(c.s.fmt.type);
  if (src.some((c) => c.f !== undefined)) return base;
  if (allNums) {
    const vals = src.map((c) => c.v as number);
    if (n === 1 && !isDate(src[0])) return base;
    const step = n === 1 ? 1 : (vals[n - 1] - vals[0]) / (n - 1);
    // position of the new cell counted from the first source cell
    const pos = dir === 1 ? n - 1 + k : -k;
    return { ...base, v: round15(vals[0] + step * pos) };
  }
  // Text series: weekdays, months, or text ending in a number.
  const texts = src.map((c) => (typeof c.v === "string" ? c.v : null));
  if (texts.every((t) => t !== null)) {
    const lists = texts.map((t) => listOf(t!));
    if (lists.every((l) => l && l.list === lists[0]!.list)) {
      const L = lists[0]!.list;
      const step = n === 1 ? 1 : (((lists[n - 1]!.i - lists[0]!.i) / (n - 1)) | 0) || 1;
      const pos = dir === 1 ? n - 1 + k : -k;
      const i = (((lists[0]!.i + step * pos) % L.length) + L.length) % L.length;
      return { ...base, v: matchCase(L[i], texts[0]!) };
    }
    const nums = texts.map((t) => /^(.*?)(\d+)$/.exec(t!));
    if (nums.every((m) => m && m[1] === nums[0]![1])) {
      const vals = nums.map((m) => Number(m![2]));
      const step = n === 1 ? 1 : (vals[n - 1] - vals[0]) / (n - 1);
      const pos = dir === 1 ? n - 1 + k : -k;
      const v = Math.round(vals[0] + step * pos);
      return { ...base, v: `${nums[0]![1]}${Math.abs(v)}` };
    }
  }
  return base;
}

function fill(wb: Workbook, si: number, src: Range, to: Range): Workbook {
  const down = to.r1 > src.r1;
  const up = to.r0 < src.r0;
  const right = to.c1 > src.c1;
  const left = to.c0 < src.c0;
  if (!down && !up && !right && !left) return wb;
  return withSheet(wb, si, (sh) => {
    const cells = { ...sh.cells };
    const get = (r: number, c: number) => sh.cells[addr(r, c)];
    if (down || up) {
      const n = src.r1 - src.r0 + 1;
      for (let c = src.c0; c <= src.c1; c++) {
        const col: Cell[] = [];
        for (let r = src.r0; r <= src.r1; r++) col.push(get(r, c) ?? {});
        const targets = down ? range1(src.r1 + 1, to.r1) : range1(to.r0, src.r0 - 1).reverse();
        targets.forEach((r, i) => {
          const k = i + 1;
          const cell = seriesAt(col, k, n, down ? 1 : -1);
          const fromRow = src.r0 + (down ? (k - 1) % n : (n - 1 - ((k - 1) % n)));
          putCell(cells, addr(r, c), cell.f !== undefined ? { ...cell, f: shiftFormula(cell.f, r - fromRow, 0) } : cellCopy(cell));
        });
      }
    } else {
      const n = src.c1 - src.c0 + 1;
      for (let r = src.r0; r <= src.r1; r++) {
        const row: Cell[] = [];
        for (let c = src.c0; c <= src.c1; c++) row.push(get(r, c) ?? {});
        const targets = right ? range1(src.c1 + 1, to.c1) : range1(to.c0, src.c0 - 1).reverse();
        targets.forEach((c, i) => {
          const k = i + 1;
          const cell = seriesAt(row, k, n, right ? 1 : -1);
          const fromCol = src.c0 + (right ? (k - 1) % n : (n - 1 - ((k - 1) % n)));
          putCell(cells, addr(r, c), cell.f !== undefined ? { ...cell, f: shiftFormula(cell.f, 0, c - fromCol) } : cellCopy(cell));
        });
      }
    }
    return { ...sh, cells };
  });
}

const range1 = (a: number, b: number) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
const cellCopy = (c: Cell): Cell | null => (c.v === undefined && c.f === undefined && !c.s ? null : { ...c, ...(c.s ? { s: { ...c.s } } : {}) });

/* ----- copy and paste ----- */

/** Take a copy of a range for the clipboard. */
export function copyRange(wb: Workbook, si: number, g: Range, cut: boolean, today: number): Clip {
  const sh = wb.sheets[si];
  const comp = compute(wb, today);
  const rows: (Cell | null)[][] = [];
  const text: string[] = [];
  const used = usedSize(sh);
  const r1 = Math.min(g.r1, Math.max(g.r0, used.rows - 1));
  const c1 = Math.min(g.c1, Math.max(g.c0, used.cols - 1));
  for (let r = g.r0; r <= r1; r++) {
    if (sh.hiddenRows.includes(r) || sh.filter?.hidden.includes(r)) {
      if (!cut) continue; // Copy skips rows a filter hides, as Excel does.
    }
    const row: (Cell | null)[] = [];
    const line: string[] = [];
    for (let c = g.c0; c <= c1; c++) {
      const cell = sh.cells[addr(r, c)];
      row.push(cell ? { ...cell, ...(cell.s ? { s: { ...cell.s } } : {}) } : null);
      line.push(displayText(wb, comp, si, r, c));
    }
    rows.push(row);
    text.push(line.join("\t"));
  }
  return { sheet: sh.name, range: { r0: g.r0, c0: g.c0, r1, c1 }, cells: rows, text: text.join("\r\n"), cut, widths: range1(g.c0, c1).map((c) => colWidth(sh, c)) };
}

/** Text from Notepad or an email pasted into cells: one row per line, tabs
 * between cells, each piece typed in as if by hand. */
export function clipFromText(text: string): Clip {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  const cells = lines.map((l) => l.split("\t").map((t) => (t === "" ? null : ({ v: t } as Cell))));
  const w = Math.max(1, ...cells.map((r) => r.length));
  return { sheet: "", range: { r0: 0, c0: 0, r1: lines.length - 1, c1: w - 1 }, cells: cells.map((r) => [...r, ...Array(w - r.length).fill(null)]), text, cut: false, widths: [] };
}

function paste(wb: Workbook, si: number, target: Range, clip: Clip, mode: PasteMode, today: number): Workbook {
  const h = clip.cells.length;
  const w = clip.cells[0]?.length ?? 0;
  if (!h || !w) return wb;
  const transpose = mode === "transpose";
  const ph = transpose ? w : h;
  const pw = transpose ? h : w;
  // A bigger selection that holds the copy a whole number of times is tiled.
  const th = rangeRowsOf(target);
  const tw = rangeColsOf(target);
  const reps = { r: th % ph === 0 && th > ph ? th / ph : 1, c: tw % pw === 0 && tw > pw ? tw / pw : 1 };
  let out = wb;
  const srcSi = sheetIndexByName(wb, clip.sheet);
  if (clip.cut && srcSi >= 0 && mode === "all") {
    // Cut: take the cells away first, then put them down; formulas that
    // pointed at them follow.
    const dr = target.r0 - clip.range.r0;
    const dc = target.c0 - clip.range.c0;
    out = withSheet(out, srcSi, (sh) => {
      const cells = { ...sh.cells };
      for (const key of keysIn(sh, clip.range)) delete cells[key];
      return { ...sh, cells };
    });
    out = withSheet(out, si, (sh) => {
      const cells = { ...sh.cells };
      clip.cells.forEach((row, i) => row.forEach((cell, j) => putCell(cells, addr(target.r0 + i, target.c0 + j), cell ? { ...cell } : null)));
      return { ...sh, cells };
    });
    const dst = out.sheets[si].name;
    return mapFormulas(out, (f, own) => moveRefs(f, own, clip.sheet, clip.range, dst, dr, dc));
  }
  if (mode === "widths") {
    return withSheet(out, si, (sh) => {
      const colW = { ...sh.colW };
      clip.widths.forEach((px, j) => (colW[target.c0 + j] = px));
      return { ...sh, colW };
    });
  }
  const comp = srcSi >= 0 ? compute(wb, today) : null;
  return withSheet(out, si, (sh) => {
    const cells = { ...sh.cells };
    const colW = { ...sh.colW };
    for (let rr = 0; rr < reps.r; rr++)
      for (let cc = 0; cc < reps.c; cc++)
        for (let i = 0; i < h; i++)
          for (let j = 0; j < w; j++) {
            const src = clip.cells[i][j];
            const r = target.r0 + rr * ph + (transpose ? j : i);
            const c = target.c0 + cc * pw + (transpose ? i : j);
            if (r >= MAX_ROWS || c >= MAX_COLS) continue;
            const key = addr(r, c);
            const old = sh.cells[key];
            const dr = r - (clip.range.r0 + i);
            const dc = c - (clip.range.c0 + j);
            let next: Cell | null;
            if (!clip.sheet) {
              // Plain text: typed in.
              const typed = src?.v;
              if (typed === undefined || typed === null) next = old?.s ? { s: old.s } : null;
              else {
                const tmp = input({ ...wb, sheets: [{ ...sh, cells: { [key]: old ?? {} } }] }, 0, { r, c }, String(typed), today);
                next = tmp.sheets[0].cells[key] ?? null;
              }
            } else if (mode === "formats") next = { ...(old ?? {}), s: src?.s ? { ...src.s } : undefined };
            else if (mode === "values") {
              const v = src?.f !== undefined && comp ? valueOf(wb, comp, srcSi, clip.range.r0 + i, clip.range.c0 + j) : src?.v;
              next = src ? { v: isErr(v) ? (v as { e: string }).e : (v as Cell["v"]), s: old?.s } : old?.s ? { s: old.s } : null;
            } else if (mode === "formulas") next = src ? { v: src.v, f: src.f !== undefined ? shiftFormula(src.f, dr, dc) : undefined, s: old?.s } : null;
            else {
              next = src ? { ...src, f: src.f !== undefined ? shiftFormula(src.f, dr, dc) : undefined } : null;
              if (next && mode === "noBorders" && next.s) next = { ...next, s: { ...next.s, bt: undefined, bb: undefined, bl: undefined, br: undefined } };
            }
            if (next && next.f === undefined) delete next.f;
            if (next && next.s) next.s = cleanStyle(next.s);
            putCell(cells, key, next);
          }
    return { ...sh, cells, colW };
  });
}

const rangeRowsOf = (g: Range) => g.r1 - g.r0 + 1;
const rangeColsOf = (g: Range) => g.c1 - g.c0 + 1;

/* ----- rows and columns ----- */

function shiftKeyed<T>(map: Record<number, T>, s: Shift): Record<number, T> {
  const out: Record<number, T> = {};
  for (const [k, v] of Object.entries(map)) {
    const i = Number(k);
    const j = s.count > 0 ? (i >= s.at ? i + s.count : i) : i < s.at ? i : i >= s.at - s.count ? i + s.count : -1;
    if (j >= 0) out[j] = v;
  }
  return out;
}

function shiftList(list: number[], s: Shift): number[] {
  return Object.keys(shiftKeyed(Object.fromEntries(list.map((x) => [x, 1])), s)).map(Number);
}

/** A range after rows or columns move; undefined when it was deleted. */
export function shiftRange(g: Range, s: Shift): Range | undefined {
  const lo = s.axis === "row" ? g.r0 : g.c0;
  const hi = s.axis === "row" ? g.r1 : g.c1;
  const whole = s.axis === "row" ? hi >= MAX_ROWS - 1 : hi >= MAX_COLS - 1;
  let a: number;
  let b: number;
  if (s.count > 0) {
    a = lo >= s.at ? lo + s.count : lo;
    b = whole ? hi : hi >= s.at ? hi + s.count : hi;
  } else {
    const d0 = s.at;
    const d1 = s.at - s.count - 1;
    const n = -s.count;
    a = lo < d0 ? lo : lo > d1 ? lo - n : d0;
    b = whole ? hi : hi < d0 ? hi : hi > d1 ? hi - n : d0 - 1;
    if (b < a) return undefined;
  }
  return s.axis === "row" ? { ...g, r0: a, r1: Math.min(b, MAX_ROWS - 1) } : { ...g, c0: a, c1: Math.min(b, MAX_COLS - 1) };
}

function insertDelete(wb: Workbook, si: number, s: Shift): Workbook {
  const name = wb.sheets[si]?.name;
  if (!name) return wb;
  let out = withSheet(wb, si, (sh) => {
    const cells: Record<string, Cell> = {};
    for (const [key, cell] of Object.entries(sh.cells)) {
      const p = parseAddr(key)!;
      const x = s.axis === "row" ? p.r : p.c;
      let y: number;
      if (s.count > 0) y = x >= s.at ? x + s.count : x;
      else if (x < s.at) y = x;
      else if (x >= s.at - s.count) y = x + s.count;
      else continue;
      if (y >= (s.axis === "row" ? MAX_ROWS : MAX_COLS)) continue;
      cells[s.axis === "row" ? addr(y, p.c) : addr(p.r, y)] = cell;
    }
    const keep = <T extends { range: Range }>(list: T[]) => list.map((x) => ({ ...x, range: shiftRange(x.range, s) })).filter((x): x is T => !!x.range);
    let filter = sh.filter;
    if (filter) {
      const range = shiftRange(filter.range, s);
      filter = range ? { ...filter, range, hidden: s.axis === "row" ? shiftList(filter.hidden, s) : filter.hidden, criteria: s.axis === "col" ? shiftKeyed(filter.criteria, s) : filter.criteria } : null;
    }
    return {
      ...sh,
      cells,
      rowH: s.axis === "row" ? shiftKeyed(sh.rowH, s) : sh.rowH,
      colW: s.axis === "col" ? shiftKeyed(sh.colW, s) : sh.colW,
      hiddenRows: s.axis === "row" ? shiftList(sh.hiddenRows, s) : sh.hiddenRows,
      hiddenCols: s.axis === "col" ? shiftList(sh.hiddenCols, s) : sh.hiddenCols,
      merges: sh.merges.map((m) => shiftRange(m, s)).filter((m): m is Range => !!m),
      filter,
      tables: keep(sh.tables),
      cf: keep(sh.cf),
      validations: keep(sh.validations),
      charts: sh.charts.map((c) => ({ ...c, range: shiftRange(c.range, s) ?? c.range })),
    };
  });
  out = mapFormulas(out, (f, own) => adjustFormula(f, own, name, s));
  return out;
}

/** Insert > Shift cells down / right, or Delete > Shift cells up / left. */
function shiftCells(wb: Workbook, si: number, g: Range, dir: "down" | "right" | "up" | "left"): Workbook {
  return withSheet(wb, si, (sh) => {
    const cells: Record<string, Cell> = {};
    const rows = g.r1 - g.r0 + 1;
    const cols = g.c1 - g.c0 + 1;
    for (const [key, cell] of Object.entries(sh.cells)) {
      const p = parseAddr(key)!;
      let { r, c } = p;
      if (dir === "down" && c >= g.c0 && c <= g.c1 && r >= g.r0) r += rows;
      else if (dir === "right" && r >= g.r0 && r <= g.r1 && c >= g.c0) c += cols;
      else if (dir === "up" && c >= g.c0 && c <= g.c1 && r >= g.r0) {
        if (r <= g.r1) continue;
        r -= rows;
      } else if (dir === "left" && r >= g.r0 && r <= g.r1 && c >= g.c0) {
        if (c <= g.c1) continue;
        c -= cols;
      }
      cells[addr(r, c)] = cell;
    }
    return { ...sh, cells };
  });
}

/* ----- sorting, filtering, duplicates ----- */

function sortRank(v: Scalar): number {
  if (v === null || v === "") return 4;
  if (typeof v === "number") return 0;
  if (typeof v === "string") return 1;
  if (typeof v === "boolean") return 2;
  return 3;
}

export function sortCompare(a: Scalar, b: Scalar, dir: "asc" | "desc"): number {
  const ra = sortRank(a);
  const rb = sortRank(b);
  // Blanks always go to the bottom, whichever way.
  if (ra === 4 || rb === 4) return ra === rb ? 0 : ra === 4 ? 1 : -1;
  let k: number;
  if (ra !== rb) k = ra - rb;
  else if (typeof a === "number" && typeof b === "number") k = a - b;
  else if (typeof a === "string" && typeof b === "string") k = a.localeCompare(b, "en-GB", { sensitivity: "base", numeric: false });
  else k = 0;
  return dir === "asc" ? k : -k;
}

function sortRange(wb: Workbook, si: number, g: Range, keys: { col: number; dir: "asc" | "desc" }[], header: boolean, today: number): Workbook {
  const comp = compute(wb, today);
  const r0 = header ? g.r0 + 1 : g.r0;
  if (r0 > g.r1) return wb;
  const rows = range1(r0, g.r1);
  const val = (r: number, c: number) => valueOf(wb, comp, si, r, c);
  const order = rows
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      for (const k of keys) {
        const d = sortCompare(val(a.r, k.col), val(b.r, k.col), k.dir);
        if (d) return d;
      }
      return a.i - b.i;
    })
    .map((x) => x.r);
  return withSheet(wb, si, (sh) => {
    const cells = { ...sh.cells };
    const snap: Record<string, Cell | undefined> = {};
    for (const r of rows) for (let c = g.c0; c <= g.c1; c++) snap[addr(r, c)] = sh.cells[addr(r, c)];
    order.forEach((from, i) => {
      const to = rows[i];
      for (let c = g.c0; c <= g.c1; c++) {
        const cell = snap[addr(from, c)];
        putCell(cells, addr(to, c), cell ? { ...cell, f: cell.f !== undefined ? shiftFormula(cell.f, to - from, 0) : undefined } : null);
        if (cells[addr(to, c)] && cells[addr(to, c)].f === undefined) delete cells[addr(to, c)].f;
      }
    });
    const filter = sh.filter && intersect(sh.filter.range, g) ? { ...sh.filter, sort: keys[0] } : sh.filter;
    return { ...sh, cells, filter };
  });
}

/** The contiguous block of data around a cell (Ctrl+A, Sort, Filter, Table). */
export function currentRegion(sh: Sheet, at: Pos): Range {
  const has = (r: number, c: number) => r >= 0 && c >= 0 && hasContent(sh.cells[addr(r, c)]);
  let g: Range = { r0: at.r, c0: at.c, r1: at.r, c1: at.c };
  for (let guard = 0; guard < 200; guard++) {
    const n = { ...g };
    // Grow while any cell on the border (including diagonals) has data.
    for (let c = g.c0 - 1; c <= g.c1 + 1; c++) {
      if (has(g.r0 - 1, c)) n.r0 = g.r0 - 1;
      if (has(g.r1 + 1, c)) n.r1 = g.r1 + 1;
    }
    for (let r = g.r0 - 1; r <= g.r1 + 1; r++) {
      if (has(r, g.c0 - 1)) n.c0 = g.c0 - 1;
      if (has(r, g.c1 + 1)) n.c1 = g.c1 + 1;
    }
    if (n.r0 === g.r0 && n.r1 === g.r1 && n.c0 === g.c0 && n.c1 === g.c1) break;
    g = n;
  }
  return g;
}

/** Excel guesses the first row is headings when it is text over numbers or
 * styled differently. */
export function looksLikeHeader(wb: Workbook, si: number, g: Range, today: number): boolean {
  if (g.r1 <= g.r0) return false;
  const comp = compute(wb, today);
  const sh = wb.sheets[si];
  let textTop = 0;
  let numBelow = 0;
  let boldTop = 0;
  for (let c = g.c0; c <= g.c1; c++) {
    const top = valueOf(wb, comp, si, g.r0, c);
    const next = valueOf(wb, comp, si, g.r0 + 1, c);
    if (typeof top === "string") textTop++;
    if (typeof next === "number") numBelow++;
    if (sh.cells[addr(g.r0, c)]?.s?.b) boldTop++;
  }
  const cols = g.c1 - g.c0 + 1;
  if (boldTop > 0 && boldTop >= cols / 2) return true;
  return textTop === cols && (numBelow > 0 || colsAllText(wb, comp, si, g) === false);
}
function colsAllText(wb: Workbook, comp: Computed, si: number, g: Range): boolean {
  // When every cell is text, Excel still takes a first row whose words are
  // all different from the rest of the column as headings.
  for (let c = g.c0; c <= g.c1; c++) {
    const top = String(valueOf(wb, comp, si, g.r0, c) ?? "").toLowerCase();
    for (let r = g.r0 + 1; r <= g.r1; r++) if (String(valueOf(wb, comp, si, r, c) ?? "").toLowerCase() === top) return true;
  }
  return false;
}

export function passesFilter(text: string, v: Scalar, crit: FilterCrit): boolean {
  if (crit.kind === "values") return crit.values.includes(text);
  if (crit.kind === "number") {
    if (typeof v !== "number") return crit.op === "<>";
    switch (crit.op) {
      case ">":
        return v > crit.a;
      case "<":
        return v < crit.a;
      case ">=":
        return v >= crit.a;
      case "<=":
        return v <= crit.a;
      case "<>":
        return v !== crit.a;
      case "between":
        return v >= crit.a && v <= (crit.b ?? crit.a);
      default:
        return v === crit.a;
    }
  }
  const t = text.toLowerCase();
  const q = crit.text.toLowerCase();
  if (crit.op === "contains") return t.includes(q);
  if (crit.op === "notContains") return !t.includes(q);
  if (crit.op === "begins") return t.startsWith(q);
  if (crit.op === "ends") return t.endsWith(q);
  return t === q;
}

function refilter(wb: Workbook, si: number, today: number): Workbook {
  const comp = compute(wb, today);
  return withSheet(wb, si, (sh) => {
    if (!sh.filter) return sh;
    const f = sh.filter;
    const hidden: number[] = [];
    for (let r = f.range.r0 + 1; r <= f.range.r1; r++) {
      for (const [k, crit] of Object.entries(f.criteria)) {
        const c = Number(k);
        if (!passesFilter(displayText(wb, comp, si, r, c), valueOf(wb, comp, si, r, c), crit)) {
          hidden.push(r);
          break;
        }
      }
    }
    return { ...sh, filter: { ...f, hidden } };
  });
}

/** Rows a Remove Duplicates would drop (data rows, by sheet row). */
export function duplicateRows(wb: Workbook, si: number, g: Range, cols: number[], header: boolean, today: number): number[] {
  const comp = compute(wb, today);
  const seen = new Set<string>();
  const out: number[] = [];
  for (let r = header ? g.r0 + 1 : g.r0; r <= g.r1; r++) {
    const key = cols.map((c) => displayText(wb, comp, si, r, c).toLowerCase()).join("\u0001");
    if (seen.has(key)) out.push(r);
    else seen.add(key);
  }
  return out;
}

function removeDuplicates(wb: Workbook, si: number, g: Range, cols: number[], header: boolean, today: number): Workbook {
  const drop = new Set(duplicateRows(wb, si, g, cols, header, today));
  if (!drop.size) return wb;
  return withSheet(wb, si, (sh) => {
    const cells = { ...sh.cells };
    const keepRows = range1(header ? g.r0 + 1 : g.r0, g.r1).filter((r) => !drop.has(r));
    const snap: Record<string, Cell | undefined> = {};
    for (let r = g.r0; r <= g.r1; r++) for (let c = g.c0; c <= g.c1; c++) snap[addr(r, c)] = sh.cells[addr(r, c)];
    const start = header ? g.r0 + 1 : g.r0;
    for (let r = start; r <= g.r1; r++) for (let c = g.c0; c <= g.c1; c++) delete cells[addr(r, c)];
    keepRows.forEach((from, i) => {
      for (let c = g.c0; c <= g.c1; c++) {
        const cell = snap[addr(from, c)];
        const to = start + i;
        if (cell) cells[addr(to, c)] = cell.f !== undefined ? { ...cell, f: shiftFormula(cell.f, to - from, 0) } : cell;
      }
    });
    return { ...sh, cells };
  });
}

/* ----- borders ----- */

function borders(wb: Workbook, si: number, ranges: Range[], kind: Extract<WbAction, { type: "borders" }>["kind"]): Workbook {
  return withSheet(wb, si, (sh) => {
    const cells = { ...sh.cells };
    const setB = (r: number, c: number, patch: Partial<Style>) => {
      const key = addr(r, c);
      const old = cells[key] ?? {};
      putCell(cells, key, { ...old, s: cleanStyle({ ...(old.s ?? {}), ...patch }) });
    };
    for (const g0 of ranges) {
      const used = usedSize(sh);
      const g = { ...g0, r1: g0.r1 >= MAX_ROWS - 1 ? Math.max(g0.r0, used.rows - 1) : g0.r1, c1: g0.c1 >= MAX_COLS - 1 ? Math.max(g0.c0, used.cols - 1) : g0.c1 };
      for (let r = g.r0; r <= g.r1; r++)
        for (let c = g.c0; c <= g.c1; c++) {
          const top = r === g.r0;
          const bot = r === g.r1;
          const lft = c === g.c0;
          const rgt = c === g.c1;
          switch (kind) {
            case "none":
              setB(r, c, { bt: undefined, bb: undefined, bl: undefined, br: undefined });
              break;
            case "all":
              setB(r, c, { bt: "thin", bb: "thin", bl: "thin", br: "thin" });
              break;
            case "outside":
            case "thickOutside": {
              const w: BorderLine = kind === "outside" ? "thin" : "thick";
              setB(r, c, { ...(top ? { bt: w } : {}), ...(bot ? { bb: w } : {}), ...(lft ? { bl: w } : {}), ...(rgt ? { br: w } : {}) });
              break;
            }
            case "bottom":
              if (bot) setB(r, c, { bb: "thin" });
              break;
            case "top":
              if (top) setB(r, c, { bt: "thin" });
              break;
            case "left":
              if (lft) setB(r, c, { bl: "thin" });
              break;
            case "right":
              if (rgt) setB(r, c, { br: "thin" });
              break;
            case "bottomDouble":
              if (bot) setB(r, c, { bb: "double" });
              break;
            case "thickBottom":
              if (bot) setB(r, c, { bb: "thick" });
              break;
            case "topBottom":
              setB(r, c, { ...(top ? { bt: "thin" } : {}), ...(bot ? { bb: "thin" } : {}) });
              break;
          }
        }
    }
    return { ...sh, cells };
  });
}

/* ---------- the reducer ---------- */

export function wbReducer(wb: Workbook, a: WbAction): Workbook {
  switch (a.type) {
    case "input":
      return input(wb, a.sheet, a.at, a.text, a.today);
    case "cells":
      return withSheet(wb, a.sheet, (sh) => {
        const cells = { ...sh.cells };
        for (const [k, v] of Object.entries(a.cells)) putCell(cells, k, v);
        return { ...sh, cells };
      });
    case "clear":
      return withSheet(wb, a.sheet, (sh) => {
        const cells = { ...sh.cells };
        for (const g of a.ranges)
          for (const key of keysIn(sh, g)) {
            const old = cells[key];
            if (a.what === "all") delete cells[key];
            else if (a.what === "contents") putCell(cells, key, old.s ? { s: old.s.quote ? cleanStyle({ ...old.s, quote: undefined }) : old.s } : null);
            else putCell(cells, key, { v: old.v, f: old.f });
          }
        for (const k in cells) if (cells[k].f === undefined) delete cells[k].f;
        for (const k in cells) if (cells[k].v === undefined) delete cells[k].v;
        if (a.what !== "contents") {
          // Clear Formats also takes away merges inside the range.
          return { ...sh, cells, merges: sh.merges.filter((m) => !a.ranges.some((g) => intersect(g, m))) };
        }
        return { ...sh, cells };
      });
    case "style":
      return withSheet(wb, a.sheet, (sh) => {
        const cells = { ...sh.cells };
        for (const g of a.ranges)
          for (const p of positions(sh, g, true)) {
            const key = addr(p.r, p.c);
            const old = cells[key] ?? {};
            putCell(cells, key, { ...old, s: cleanStyle({ ...(old.s ?? {}), ...a.patch }) });
          }
        return { ...sh, cells };
      });
    case "toggle": {
      const sh = wb.sheets[a.sheet];
      const cur = !!sh?.cells[addr(a.at.r, a.at.c)]?.s?.[a.key];
      return wbReducer(wb, { type: "style", sheet: a.sheet, ranges: a.ranges, patch: { [a.key]: !cur } });
    }
    case "fontSize": {
      const sh = wb.sheets[a.sheet];
      const cur = sh?.cells[addr(a.at.r, a.at.c)]?.s?.size ?? DEFAULT_SIZE;
      const STEPS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
      const next = a.delta > 0 ? STEPS.find((x) => x > cur) ?? 72 : [...STEPS].reverse().find((x) => x < cur) ?? 8;
      return wbReducer(wb, { type: "style", sheet: a.sheet, ranges: a.ranges, patch: { size: next } });
    }
    case "decimals": {
      const comp = compute(wb, a.today);
      return withSheet(wb, a.sheet, (sh) => {
        const cells = { ...sh.cells };
        const first = a.ranges[0];
        const lead = first ? { r: first.r0, c: first.c0 } : { r: 0, c: 0 };
        // Excel works out the new format from the active cell and applies it to all.
        const fmt = bumpDecimals(effectiveFmt(wb, a.sheet, lead.r, lead.c), valueOf(wb, comp, a.sheet, lead.r, lead.c), a.delta);
        for (const g of a.ranges)
          for (const p of positions(sh, g, true)) {
            const key = addr(p.r, p.c);
            const old = cells[key] ?? {};
            putCell(cells, key, { ...old, s: cleanStyle({ ...(old.s ?? {}), fmt }) });
          }
        return { ...sh, cells };
      });
    }
    case "borders":
      return borders(wb, a.sheet, a.ranges, a.kind);
    case "merge":
      return withSheet(wb, a.sheet, (sh) => {
        const others = sh.merges.filter((m) => !intersect(m, a.range));
        if (a.how === "unmerge") return { ...sh, merges: others };
        if (isSingle(a.range)) return sh;
        const cells = { ...sh.cells };
        const add: Range[] = a.how === "across" ? range1(a.range.r0, a.range.r1).map((r) => ({ r0: r, r1: r, c0: a.range.c0, c1: a.range.c1 })) : [a.range];
        for (const m of add) {
          // Only the top-left value is kept, as Excel warns.
          for (const key of keysIn(sh, m)) {
            const p = parseAddr(key)!;
            if (p.r === m.r0 && p.c === m.c0) continue;
            putCell(cells, key, cells[key].s ? { s: cells[key].s } : null);
          }
          if (a.how === "center") {
            const key = addr(m.r0, m.c0);
            putCell(cells, key, { ...(cells[key] ?? {}), s: cleanStyle({ ...(cells[key]?.s ?? {}), h: "center", v: "middle" }) });
          }
        }
        return { ...sh, cells, merges: [...others, ...add] };
      });
    case "fill":
      return fill(wb, a.sheet, a.src, a.to);
    case "fillDir": {
      const g = a.range;
      if (a.dir === "down") return g.r1 > g.r0 ? fill(wb, a.sheet, { ...g, r1: g.r0 }, g) : wb;
      if (a.dir === "right") return g.c1 > g.c0 ? fill(wb, a.sheet, { ...g, c1: g.c0 }, g) : wb;
      if (a.dir === "up") return g.r1 > g.r0 ? fill(wb, a.sheet, { ...g, r0: g.r1 }, g) : wb;
      return g.c1 > g.c0 ? fill(wb, a.sheet, { ...g, c0: g.c1 }, g) : wb;
    }
    case "paste":
      return paste(wb, a.sheet, a.target, a.clip, a.mode, a.today);
    case "insert":
      return insertDelete(wb, a.sheet, { axis: a.axis, at: a.at, count: Math.abs(a.count) });
    case "delete":
      return insertDelete(wb, a.sheet, { axis: a.axis, at: a.at, count: -Math.abs(a.count) });
    case "shiftCells":
      return shiftCells(wb, a.sheet, a.range, a.dir);
    case "size":
      return withSheet(wb, a.sheet, (sh) => {
        const key = a.axis === "col" ? "colW" : "rowH";
        const map = { ...sh[key] };
        for (const i of a.indexes) {
          if (a.px === null) delete map[i];
          else map[i] = Math.max(0, Math.round(a.px));
        }
        const hidden = a.axis === "col" ? "hiddenCols" : "hiddenRows";
        // Dragging a border to nothing hides it; dragging it open shows it.
        const list = a.px === 0 ? [...new Set([...sh[hidden], ...a.indexes])] : sh[hidden].filter((x) => !a.indexes.includes(x));
        if (a.px === 0) for (const i of a.indexes) delete map[i];
        return { ...sh, [key]: map, [hidden]: list };
      });
    case "hide":
      return withSheet(wb, a.sheet, (sh) => {
        const key = a.axis === "col" ? "hiddenCols" : "hiddenRows";
        const list = a.hidden ? [...new Set([...sh[key], ...a.indexes])] : sh[key].filter((x) => !a.indexes.includes(x));
        return { ...sh, [key]: list.sort((x, y) => x - y) };
      });
    case "freeze":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, freeze: a.rows || a.cols ? { rows: a.rows, cols: a.cols } : null }));
    case "sort":
      return refilter(sortRange(wb, a.sheet, a.range, a.keys, a.header, a.today), a.sheet, a.today);
    case "autoFilter":
      return withSheet(wb, a.sheet, (sh) => {
        if (!a.range) return { ...sh, filter: null, tables: sh.tables };
        return { ...sh, filter: { range: a.range, criteria: {}, hidden: [] } };
      });
    case "filterCol": {
      const sh = wb.sheets[a.sheet];
      if (!sh?.filter) return wb;
      const criteria = { ...sh.filter.criteria };
      if (a.crit) criteria[a.col] = a.crit;
      else delete criteria[a.col];
      const next = withSheet(wb, a.sheet, (s) => ({ ...s, filter: { ...s.filter!, criteria } }));
      return refilter(next, a.sheet, a.today);
    }
    case "removeDuplicates":
      return removeDuplicates(wb, a.sheet, a.range, a.cols, a.header, a.today);
    case "table": {
      const n = wb.sheets.reduce((k, s) => k + s.tables.length, 0) + 1;
      const name = `Table${n}`;
      let out = wb;
      if (!a.header) {
        // No headings: Excel adds a row of Column1, Column2 ... on top.
        out = insertDelete(out, a.sheet, { axis: "row", at: a.range.r0, count: 1 });
        const cells: Record<string, Cell> = {};
        for (let c = a.range.c0; c <= a.range.c1; c++) cells[addr(a.range.r0, c)] = { v: `Column${c - a.range.c0 + 1}` };
        out = wbReducer(out, { type: "cells", sheet: a.sheet, cells });
      }
      const range = a.header ? a.range : { ...a.range, r1: a.range.r1 + 1 };
      return withSheet(out, a.sheet, (sh) => ({ ...sh, tables: [...sh.tables.filter((t) => !intersect(t.range, range)), { name, range, style: a.style, header: true, banded: true }], filter: { range, criteria: {}, hidden: [], table: name } }));
    }
    case "cf":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, cf: [...sh.cf, a.rule] }));
    case "cfClear":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, cf: a.range ? sh.cf.filter((r) => !intersect(r.range, a.range!)) : [] }));
    case "chart":
      return withSheet({ ...wb, seq: wb.seq + 1 }, a.sheet, (sh) => ({ ...sh, charts: [...sh.charts, a.chart] }));
    case "chartUpdate":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, charts: sh.charts.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) }));
    case "chartDelete":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, charts: sh.charts.filter((c) => c.id !== a.id) }));
    case "picture":
      return withSheet({ ...wb, seq: wb.seq + 1 }, a.sheet, (sh) => ({ ...sh, pictures: [...(sh.pictures ?? []), a.picture] }));
    case "pictureUpdate":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, pictures: (sh.pictures ?? []).map((p) => (p.id === a.id ? { ...p, ...Object.fromEntries(Object.entries(a.patch).filter(([, v]) => v !== undefined)) } : p)) }));
    case "pictureDelete":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, pictures: (sh.pictures ?? []).filter((p) => p.id !== a.id) }));
    case "addSheet": {
      const name = a.name ?? nextSheetName(wb);
      const sh = newSheet(name, `s${wb.seq}`);
      const at = a.at ?? wb.active + 1;
      const sheets = [...wb.sheets.slice(0, at), sh, ...wb.sheets.slice(at)];
      return { ...wb, sheets, active: at, seq: wb.seq + 1 };
    }
    case "renameSheet": {
      const old = wb.sheets[a.sheet]?.name;
      const name = a.name.trim();
      if (!old || old === name || sheetNameProblem(wb, name, a.sheet)) return wb;
      const out = withSheet(wb, a.sheet, (sh) => ({ ...sh, name }));
      return mapFormulas(out, (f) => renameSheetRefs(f, old, name));
    }
    case "deleteSheet": {
      if (wb.sheets.length <= 1) return wb;
      const name = wb.sheets[a.sheet]?.name;
      if (!name) return wb;
      const out: Workbook = { ...wb, sheets: wb.sheets.filter((_, i) => i !== a.sheet), active: Math.max(0, Math.min(wb.active > a.sheet || wb.active === wb.sheets.length - 1 ? wb.active - 1 : wb.active, wb.sheets.length - 2)) };
      return mapFormulas(out, (f) => dropSheetRefs(f, name));
    }
    case "moveSheet": {
      const sh = wb.sheets[a.sheet];
      if (!sh || a.to === a.sheet) return wb;
      const rest = wb.sheets.filter((_, i) => i !== a.sheet);
      const to = Math.max(0, Math.min(rest.length, a.to));
      const sheets = [...rest.slice(0, to), sh, ...rest.slice(to)];
      return { ...wb, sheets, active: sheets.indexOf(wb.sheets[wb.active]) };
    }
    case "activate":
      return a.sheet >= 0 && a.sheet < wb.sheets.length && a.sheet !== wb.active ? { ...wb, active: a.sheet } : wb;
    case "tabColor":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, tabColor: a.color ?? undefined }));
    case "validation":
      return withSheet(wb, a.sheet, (sh) => ({ ...sh, validations: [...sh.validations.filter((v) => !intersect(v.range, a.range)), ...(a.items ? [{ range: a.range, kind: "list" as const, items: a.items }] : [])] }));
  }
}

/* ---------- conditional formatting ---------- */

export const CF_LOOKS: Record<CfLook, { label: string; fill?: string; color?: string; border?: string }> = {
  lightRedDark: { label: "Light Red Fill with Dark Red Text", fill: "#FFC7CE", color: "#9C0006" },
  yellowDark: { label: "Yellow Fill with Dark Yellow Text", fill: "#FFEB9C", color: "#9C5700" },
  greenDark: { label: "Green Fill with Dark Green Text", fill: "#C6EFCE", color: "#006100" },
  lightRed: { label: "Light Red Fill", fill: "#FFC7CE" },
  redText: { label: "Red Text", color: "#9C0006" },
  redBorder: { label: "Red Border", border: "#C00000" },
};

/** The highlight a rule gives a cell, or undefined. */
export function cfFor(wb: Workbook, comp: Computed, si: number, r: number, c: number): { fill?: string; color?: string; border?: string } | undefined {
  const sh = wb.sheets[si];
  let out: { fill?: string; color?: string; border?: string } | undefined;
  for (const rule of sh.cf) {
    if (!inRange(rule.range, r, c)) continue;
    const v = valueOf(wb, comp, si, r, c);
    let hit = false;
    if (rule.kind === "scale") {
      const vals: number[] = [];
      for (const p of positions(sh, rule.range)) {
        const x = valueOf(wb, comp, si, p.r, p.c);
        if (typeof x === "number") vals.push(x);
      }
      if (typeof v !== "number" || !vals.length) continue;
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      const t = hi === lo ? 0.5 : (v - lo) / (hi - lo);
      out = { fill: scale3(t) };
      continue;
    }
    if (rule.kind === "duplicate") {
      if (v === null) continue;
      const t = displayText(wb, comp, si, r, c).toLowerCase();
      let n = 0;
      for (const p of positions(sh, rule.range)) if (displayText(wb, comp, si, p.r, p.c).toLowerCase() === t) n++;
      hit = n > 1;
    } else if (rule.kind === "text") hit = typeof v === "string" && v.toLowerCase().includes(String(rule.a ?? "").toLowerCase());
    else if (typeof v === "number") {
      const a = Number(rule.a);
      if (rule.kind === "gt") hit = v > a;
      else if (rule.kind === "lt") hit = v < a;
      else if (rule.kind === "eq") hit = v === a;
      else if (rule.kind === "between") hit = v >= Math.min(a, rule.b ?? a) && v <= Math.max(a, rule.b ?? a);
    } else if (rule.kind === "eq" && typeof v === "string") hit = v.toLowerCase() === String(rule.a ?? "").toLowerCase();
    if (hit) {
      const look = CF_LOOKS[rule.look];
      out = { fill: look.fill, color: look.color, border: look.border };
    }
  }
  return out;
}

function scale3(t: number): string {
  // Green - Yellow - Red colour scale (high is green).
  const lerp = (a: number[], b: number[], k: number) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
  const red = [248, 105, 107];
  const yellow = [255, 235, 132];
  const green = [99, 190, 123];
  const rgb = t < 0.5 ? lerp(red, yellow, t * 2) : lerp(yellow, green, (t - 0.5) * 2);
  return `rgb(${rgb.join(",")})`;
}

/* ---------- charts ---------- */

export interface ChartData {
  categories: string[];
  series: { name: string; values: number[] }[];
}

/** What a chart shows, from its range: the first text column (or row) is
 * the labels, each number column a series named by its heading. */
export function chartData(wb: Workbook, si: number, g: Range, today: number): ChartData {
  const comp = compute(wb, today);
  const v = (r: number, c: number) => valueOf(wb, comp, si, r, c);
  const t = (r: number, c: number) => displayText(wb, comp, si, r, c);
  const header = g.r1 > g.r0 && range1(g.c0, g.c1).some((c) => typeof v(g.r0, c) === "string") && range1(g.c0, g.c1).some((c) => typeof v(g.r0 + 1, c) === "number");
  const r0 = header ? g.r0 + 1 : g.r0;
  const labelCol = range1(g.c0, g.c1).find((c) => range1(r0, g.r1).every((r) => typeof v(r, c) !== "number" || isDateCol(wb, si, r, c)));
  const categories = range1(r0, g.r1).map((r, i) => (labelCol !== undefined ? t(r, labelCol) : String(i + 1)));
  const series = range1(g.c0, g.c1)
    .filter((c) => c !== labelCol)
    .map((c, i) => ({
      name: header ? t(g.r0, c) : `Series${i + 1}`,
      values: range1(r0, g.r1).map((r) => {
        const x = v(r, c);
        return typeof x === "number" ? x : 0;
      }),
    }));
  return { categories, series };
}

function isDateCol(wb: Workbook, si: number, r: number, c: number) {
  const f = effectiveFmt(wb, si, r, c);
  return !!f && ["shortDate", "longDate", "dayMonth"].includes(f.type);
}

/** The rows a filter or Hide leaves on show, as displayed (Export > PDF). */
export function visibleRows(wb: Workbook, si: number, today: number): string[][] {
  const sh = wb.sheets[si];
  const comp = compute(wb, today);
  const used = usedSize(sh);
  const out: string[][] = [];
  for (let r = 0; r < used.rows; r++) {
    if (sh.hiddenRows.includes(r) || sh.filter?.hidden.includes(r)) continue;
    const row: string[] = [];
    for (let c = 0; c < used.cols; c++) if (!sh.hiddenCols.includes(c)) row.push(displayText(wb, comp, si, r, c));
    if (row.some((t) => t !== "")) out.push(row);
  }
  return out;
}

/* ---------- a plain picture of a workbook for checks ---------- */

export interface CellOut {
  /** What was typed (the formula bar text). */
  raw: string;
  formula: string | null;
  /** The worked-out value. Errors come through as their text ("#DIV/0!"). */
  value: number | string | boolean | null;
  error: string | null;
  /** What the cell shows. */
  text: string;
  /** The number format code ("£#,##0.00", "dd/mm/yyyy", "General"). */
  format: string;
  style: Style;
}

export interface SheetOut {
  name: string;
  index: number;
  active: boolean;
  /** Only cells that hold something (a value, formula or format). */
  cells: Record<string, CellOut>;
  /** The used range ("A1:D12"), or null on an empty sheet. */
  used: string | null;
  colWidths: Record<string, number>;
  rowHeights: Record<string, number>;
  hiddenRows: number[];
  hiddenCols: string[];
  frozen: { rows: number; cols: number } | null;
  merges: string[];
  filter: { range: string; columns: Record<string, FilterCrit>; hiddenRows: number[]; sortedBy: { col: string; dir: string } | null } | null;
  tables: { name: string; range: string; style: string }[];
  conditionalFormats: { range: string; kind: CfKind; a?: number | string; b?: number; look: string }[];
  charts: { id: string; kind: ChartKind; range: string; title: string; x: number; y: number; w: number; h: number; categories: string[]; series: { name: string; values: number[] }[] }[];
  validations: { range: string; items: string[] }[];
  pictures: { id: string; name: string; path: string; x: number; y: number; w: number; h: number }[];
  tabColor: string | null;
}

export interface WorkbookOut {
  sheets: SheetOut[];
  activeSheet: string;
  circular: string[];
}


export function workbookOut(wb: Workbook, today: number): WorkbookOut {
  const comp = compute(wb, today);
  return {
    activeSheet: wb.sheets[wb.active]?.name ?? "",
    circular: comp.circular,
    sheets: wb.sheets.map((sh, si) => {
      const cells: Record<string, CellOut> = {};
      for (const key of Object.keys(sh.cells).sort(byAddr)) {
        const p = parseAddr(key)!;
        const v = valueOf(wb, comp, si, p.r, p.c);
        const cell = sh.cells[key];
        cells[key] = {
          raw: formulaBarText(wb, si, p.r, p.c),
          formula: cell.f ?? null,
          value: isErr(v) ? v.e : (v as number | string | boolean | null),
          error: isErr(v) ? v.e : null,
          text: displayText(wb, comp, si, p.r, p.c),
          format: fmtCode(effectiveFmt(wb, si, p.r, p.c)),
          style: { ...(cell.s ?? {}) },
        };
      }
      const used = usedSize(sh);
      return {
        name: sh.name,
        index: si,
        active: si === wb.active,
        cells,
        used: used.rows ? rangeText({ r0: 0, c0: 0, r1: used.rows - 1, c1: Math.max(0, used.cols - 1) }) : null,
        colWidths: Object.fromEntries(Object.entries(sh.colW).map(([k, v]) => [colName(Number(k)), v])),
        rowHeights: Object.fromEntries(Object.entries(sh.rowH).map(([k, v]) => [String(Number(k) + 1), v])),
        hiddenRows: sh.hiddenRows.map((r) => r + 1),
        hiddenCols: sh.hiddenCols.map(colName),
        frozen: sh.freeze,
        merges: sh.merges.map(rangeText),
        filter: sh.filter
          ? {
              range: rangeText(sh.filter.range),
              columns: Object.fromEntries(Object.entries(sh.filter.criteria).map(([k, v]) => [colName(Number(k)), v])),
              hiddenRows: sh.filter.hidden.map((r) => r + 1),
              sortedBy: sh.filter.sort ? { col: colName(sh.filter.sort.col), dir: sh.filter.sort.dir } : null,
            }
          : null,
        tables: sh.tables.map((t) => ({ name: t.name, range: rangeText(t.range), style: t.style })),
        conditionalFormats: sh.cf.map((r) => ({ range: rangeText(r.range), kind: r.kind, a: r.a, b: r.b, look: CF_LOOKS[r.look].label })),
        charts: sh.charts.map((c) => ({ id: c.id, kind: c.kind, range: rangeText(c.range), title: c.title, x: c.x, y: c.y, w: c.w, h: c.h, ...chartData(wb, si, c.range, today) })),
        validations: sh.validations.map((v) => ({ range: rangeText(v.range), items: v.items })),
        pictures: (sh.pictures ?? []).map((p) => ({ ...p })),
        tabColor: sh.tabColor ?? null,
      };
    }),
  };
}

function byAddr(a: string, b: string): number {
  const p = parseAddr(a)!;
  const q = parseAddr(b)!;
  return p.r - q.r || p.c - q.c;
}

export { norm };

/* ---------- table styles (Format as Table) ---------- */

export const TABLE_STYLES: Record<string, { head: string; headText: string; band: string; label: string }> = {
  "Blue, Table Style Medium 2": { head: "#156082", headText: "#FFFFFF", band: "#C1E4F5", label: "Blue, Table Style Medium 2" },
  "Orange, Table Style Medium 3": { head: "#E97132", headText: "#FFFFFF", band: "#FBE2D5", label: "Orange, Table Style Medium 3" },
  "Green, Table Style Medium 4": { head: "#196B24", headText: "#FFFFFF", band: "#C1F0C8", label: "Green, Table Style Medium 4" },
  "Light Blue, Table Style Medium 6": { head: "#0F9ED5", headText: "#FFFFFF", band: "#CAEEFB", label: "Light Blue, Table Style Medium 6" },
  "Purple, Table Style Medium 5": { head: "#A02B93", headText: "#FFFFFF", band: "#F2CEEF", label: "Purple, Table Style Medium 5" },
  "Light Green, Table Style Medium 7": { head: "#4EA72E", headText: "#FFFFFF", band: "#D9F2D0", label: "Light Green, Table Style Medium 7" },
  "Grey, Table Style Light 15": { head: "#FFFFFF", headText: "#000000", band: "#F2F2F2", label: "Grey, Table Style Light 15" },
  "Black, Table Style Medium 1": { head: "#000000", headText: "#FFFFFF", band: "#D9D9D9", label: "Black, Table Style Medium 1" },
};
