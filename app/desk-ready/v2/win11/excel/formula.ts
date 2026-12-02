/* Excel's formula language for the practice Excel: tokens, a parser that
 * follows Excel's operator precedence, an evaluator with Excel's real error
 * values, and the reference rewriting Excel does when a formula is copied,
 * filled, or when rows, columns and sheets are inserted, deleted or renamed.
 *
 * It grows out of v1's engine (office/formula.ts): the same COUNTIF and
 * SUMIF criteria rules, money typed as £, whole-column ranges (F:F) and $
 * references, now with typed values (text, TRUE/FALSE, errors), multi-letter
 * columns, cross-sheet references and the functions the course touches.
 * Pure: no React, no DOM, no clock (TODAY comes in through the context). */

import { MAX_COLS, MAX_ROWS, colIndex, colName } from "./addr";
import { ERRORS, err, formatValue, generalNumber, isErr, parseDate, parseTime, round15, serialFromYmd, ymdFromSerial, type ErrCode, type NumFmt, type Scalar, type XlError } from "./values";

/* ---------- tokens ---------- */

export interface CellPart {
  r: number;
  c: number;
  ar: boolean;
  ac: boolean;
}
export type RefParts =
  | { kind: "cell"; a: CellPart }
  | { kind: "area"; a: CellPart; b: CellPart }
  | { kind: "cols"; c0: number; c1: number; ac0: boolean; ac1: boolean }
  | { kind: "rows"; r0: number; r1: number; ar0: boolean; ar1: boolean };

export type Tok =
  | { k: "num"; s: string; at: number; v: number }
  | { k: "str"; s: string; at: number; v: string }
  | { k: "bool"; s: string; at: number; v: boolean }
  | { k: "err"; s: string; at: number; v: ErrCode }
  | { k: "ref"; s: string; at: number; sheet?: string; ref: RefParts }
  | { k: "fn"; s: string; at: number; name: string }
  | { k: "name"; s: string; at: number }
  | { k: "op"; s: string; at: number }
  | { k: "("; s: string; at: number }
  | { k: ")"; s: string; at: number }
  | { k: ","; s: string; at: number }
  | { k: "ws"; s: string; at: number };

export class FormulaError extends Error {}

const CELL_RE = /\$?([A-Za-z]{1,3})\$?([0-9]{1,7})/y;
const AREA_RE = /(\$?)([A-Za-z]{1,3})(\$?)([0-9]{1,7}):(\$?)([A-Za-z]{1,3})(\$?)([0-9]{1,7})(?![A-Za-z0-9_(.!])/y;
const ONE_RE = /(\$?)([A-Za-z]{1,3})(\$?)([0-9]{1,7})(?![A-Za-z0-9_(.!:])/y;
const COLS_RE = /(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![A-Za-z0-9_(.!])/y;
const ROWS_RE = /(\$?)([0-9]{1,7}):(\$?)([0-9]{1,7})(?![0-9.A-Za-z_])/y;
void CELL_RE;

function at<T extends RegExp>(re: T, src: string, i: number): RegExpExecArray | null {
  re.lastIndex = i;
  return re.exec(src);
}

function okCol(c: number) {
  return c >= 0 && c < MAX_COLS;
}
function okRow(r: number) {
  return r >= 0 && r < MAX_ROWS;
}

/** Read a reference starting at i (after any sheet prefix). */
function readRef(src: string, i: number): { len: number; ref: RefParts } | null {
  let m = at(AREA_RE, src, i);
  if (m) {
    const a = { c: colIndex(m[2]), r: Number(m[4]) - 1, ac: !!m[1], ar: !!m[3] };
    const b = { c: colIndex(m[6]), r: Number(m[8]) - 1, ac: !!m[5], ar: !!m[7] };
    if (okCol(a.c) && okCol(b.c) && okRow(a.r) && okRow(b.r)) return { len: m[0].length, ref: { kind: "area", a, b } };
  }
  m = at(ONE_RE, src, i);
  if (m) {
    const a = { c: colIndex(m[2]), r: Number(m[4]) - 1, ac: !!m[1], ar: !!m[3] };
    if (okCol(a.c) && okRow(a.r)) return { len: m[0].length, ref: { kind: "cell", a } };
  }
  m = at(COLS_RE, src, i);
  if (m) {
    const c0 = colIndex(m[2]);
    const c1 = colIndex(m[4]);
    if (okCol(c0) && okCol(c1)) return { len: m[0].length, ref: { kind: "cols", c0, c1, ac0: !!m[1], ac1: !!m[3] } };
  }
  m = at(ROWS_RE, src, i);
  if (m) {
    const r0 = Number(m[2]) - 1;
    const r1 = Number(m[4]) - 1;
    if (okRow(r0) && okRow(r1)) return { len: m[0].length, ref: { kind: "rows", r0, r1, ar0: !!m[1], ar1: !!m[3] } };
  }
  return null;
}

/** Split a formula (with or without its leading =) into tokens. `at` is the
 * offset in the text given, so the editor can colour each reference. */
export function tokenize(text: string): Tok[] {
  const off = text.startsWith("=") ? 1 : 0;
  const src = text.slice(off);
  const out: Tok[] = [];
  let i = 0;
  const push = (t: Tok) => out.push(t);
  while (i < src.length) {
    const ch = src[i];
    const pos = i + off;
    if (/\s/.test(ch)) {
      let j = i;
      while (j < src.length && /\s/.test(src[j])) j++;
      push({ k: "ws", s: src.slice(i, j), at: pos });
      i = j;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let v = "";
      for (;;) {
        if (j >= src.length) throw new FormulaError("unterminated text");
        if (src[j] === '"') {
          if (src[j + 1] === '"') {
            v += '"';
            j += 2;
            continue;
          }
          j++;
          break;
        }
        v += src[j++];
      }
      push({ k: "str", s: src.slice(i, j), at: pos, v });
      i = j;
      continue;
    }
    if (ch === "#") {
      const e = ERRORS.find((x) => src.slice(i, i + x.length).toUpperCase() === x);
      if (!e) throw new FormulaError("bad error");
      push({ k: "err", s: e, at: pos, v: e });
      i += e.length;
      continue;
    }
    // A sheet name in quotes: 'Aisle C'!B9
    if (ch === "'") {
      let j = i + 1;
      let name = "";
      for (;;) {
        if (j >= src.length) throw new FormulaError("unterminated sheet name");
        if (src[j] === "'") {
          if (src[j + 1] === "'") {
            name += "'";
            j += 2;
            continue;
          }
          j++;
          break;
        }
        name += src[j++];
      }
      if (src[j] !== "!") throw new FormulaError("sheet name without !");
      const r = readRef(src, j + 1);
      if (!r) throw new FormulaError("bad reference");
      push({ k: "ref", s: src.slice(i, j + 1 + r.len), at: pos, sheet: name, ref: r.ref });
      i = j + 1 + r.len;
      continue;
    }
    if (/[0-9.]/.test(ch) || (ch === "$" && /[0-9]/.test(src[i + 1] ?? ""))) {
      const rows = at(ROWS_RE, src, i);
      if (rows) {
        const r = readRef(src, i);
        if (r) {
          push({ k: "ref", s: src.slice(i, i + r.len), at: pos, ref: r.ref });
          i += r.len;
          continue;
        }
      }
      const m = /^(\d+\.?\d*|\.\d+)(E[+-]?\d+)?/i.exec(src.slice(i));
      if (!m) throw new FormulaError("bad number");
      push({ k: "num", s: m[0], at: pos, v: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/[A-Za-z_$]/.test(ch)) {
      const id = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i))?.[0] ?? "";
      if (id && src[i + id.length] === "!") {
        const r = readRef(src, i + id.length + 1);
        if (!r) throw new FormulaError("bad reference");
        push({ k: "ref", s: src.slice(i, i + id.length + 1 + r.len), at: pos, sheet: id, ref: r.ref });
        i += id.length + 1 + r.len;
        continue;
      }
      if (id && src[i + id.length] === "(") {
        push({ k: "fn", s: id, at: pos, name: id.toUpperCase() });
        i += id.length;
        continue;
      }
      const r = readRef(src, i);
      if (r) {
        push({ k: "ref", s: src.slice(i, i + r.len), at: pos, ref: r.ref });
        i += r.len;
        continue;
      }
      if (!id) throw new FormulaError("bad character");
      const up = id.toUpperCase();
      if (up === "TRUE" || up === "FALSE") push({ k: "bool", s: id, at: pos, v: up === "TRUE" });
      else push({ k: "name", s: id, at: pos });
      i += id.length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === "<>" || two === "<=" || two === ">=") {
      push({ k: "op", s: two, at: pos });
      i += 2;
      continue;
    }
    if ("+-*/^&=<>%:".includes(ch)) {
      push({ k: "op", s: ch, at: pos });
      i++;
      continue;
    }
    if (ch === "(" || ch === ")" || ch === ",") {
      push({ k: ch, s: ch, at: pos } as Tok);
      i++;
      continue;
    }
    throw new FormulaError(`bad character ${ch}`);
  }
  return out;
}

/* ---------- writing references back ---------- */

const NEEDS_QUOTES = /[^A-Za-z0-9_.]|^[0-9]|^[A-Za-z]{1,3}[0-9]+$/;
export function sheetPrefix(name: string | undefined): string {
  if (name === undefined) return "";
  return NEEDS_QUOTES.test(name) ? `'${name.replace(/'/g, "''")}'!` : `${name}!`;
}

const cellText = (p: CellPart) => `${p.ac ? "$" : ""}${colName(p.c)}${p.ar ? "$" : ""}${p.r + 1}`;

export function refText(sheet: string | undefined, ref: RefParts): string {
  const pre = sheetPrefix(sheet);
  switch (ref.kind) {
    case "cell":
      return pre + cellText(ref.a);
    case "area":
      return `${pre}${cellText(ref.a)}:${cellText(ref.b)}`;
    case "cols":
      return `${pre}${ref.ac0 ? "$" : ""}${colName(ref.c0)}:${ref.ac1 ? "$" : ""}${colName(ref.c1)}`;
    case "rows":
      return `${pre}${ref.ar0 ? "$" : ""}${ref.r0 + 1}:${ref.ar1 ? "$" : ""}${ref.r1 + 1}`;
  }
}

/** Rebuild a formula, letting `fn` replace each reference (return null to
 * keep it, or the new text, "#REF!" when the reference no longer exists). */
export function mapRefs(formula: string, fn: (t: Extract<Tok, { k: "ref" }>) => string | null): string {
  if (!formula.startsWith("=")) return formula;
  let toks: Tok[];
  try {
    toks = tokenize(formula);
  } catch {
    return formula;
  }
  return "=" + toks.map((t) => (t.k === "ref" ? fn(t) ?? t.s : t.s)).join("");
}

const shiftPart = (p: CellPart, dr: number, dc: number): CellPart | null => {
  const r = p.ar ? p.r : p.r + dr;
  const c = p.ac ? p.c : p.c + dc;
  return okRow(r) && okCol(c) ? { ...p, r, c } : null;
};

/** Copying or filling a formula dr rows down and dc columns across moves
 * each relative reference with it and leaves $ parts where they are. */
export function shiftFormula(formula: string, dr: number, dc: number): string {
  if (!dr && !dc) return formula;
  return mapRefs(formula, (t) => {
    const ref = t.ref;
    if (ref.kind === "cell") {
      const a = shiftPart(ref.a, dr, dc);
      return a ? refText(t.sheet, { kind: "cell", a }) : "#REF!";
    }
    if (ref.kind === "area") {
      const a = shiftPart(ref.a, dr, dc);
      const b = shiftPart(ref.b, dr, dc);
      return a && b ? refText(t.sheet, { kind: "area", a, b }) : "#REF!";
    }
    if (ref.kind === "cols") {
      const c0 = ref.ac0 ? ref.c0 : ref.c0 + dc;
      const c1 = ref.ac1 ? ref.c1 : ref.c1 + dc;
      return okCol(c0) && okCol(c1) ? refText(t.sheet, { ...ref, c0, c1 }) : "#REF!";
    }
    const r0 = ref.ar0 ? ref.r0 : ref.r0 + dr;
    const r1 = ref.ar1 ? ref.r1 : ref.r1 + dr;
    return okRow(r0) && okRow(r1) ? refText(t.sheet, { ...ref, r0, r1 }) : "#REF!";
  });
}

export interface Shift {
  axis: "row" | "col";
  /** First row/column inserted, or first deleted. */
  at: number;
  /** Positive: inserted; negative: deleted. */
  count: number;
}

/** Move one coordinate for an insert or delete. null: it was deleted. */
function moveOne(x: number, s: Shift): number | null {
  if (s.count > 0) return x >= s.at ? x + s.count : x;
  const d0 = s.at;
  const d1 = s.at - s.count - 1;
  if (x < d0) return x;
  if (x > d1) return x + s.count;
  return null;
}
function moveSpan(x0: number, x1: number, s: Shift): [number, number] | null {
  if (s.count > 0) return [x0 >= s.at ? x0 + s.count : x0, x1 >= s.at ? x1 + s.count : x1];
  const d0 = s.at;
  const d1 = s.at - s.count - 1;
  const n = -s.count;
  const a = x0 < d0 ? x0 : x0 > d1 ? x0 - n : d0;
  const b = x1 < d0 ? x1 : x1 > d1 ? x1 - n : d0 - 1;
  return b < a ? null : [a, b];
}

const same = (a: string | undefined, b: string | undefined) => (a ?? "").toLowerCase() === (b ?? "").toLowerCase();

/**
 * Rows or columns were inserted or deleted on `target`: fix a formula that
 * lives on `own`. References to deleted cells become #REF!, as in Excel.
 */
export function adjustFormula(formula: string, own: string, target: string, s: Shift): string {
  return mapRefs(formula, (t) => {
    if (!same(t.sheet ?? own, target)) return null;
    const ref = t.ref;
    const rowAxis = s.axis === "row";
    if (ref.kind === "cell") {
      const x = moveOne(rowAxis ? ref.a.r : ref.a.c, s);
      if (x === null) return "#REF!";
      return refText(t.sheet, { kind: "cell", a: rowAxis ? { ...ref.a, r: x } : { ...ref.a, c: x } });
    }
    if (ref.kind === "area") {
      const lo = rowAxis ? Math.min(ref.a.r, ref.b.r) : Math.min(ref.a.c, ref.b.c);
      const hi = rowAxis ? Math.max(ref.a.r, ref.b.r) : Math.max(ref.a.c, ref.b.c);
      const span = moveSpan(lo, hi, s);
      if (!span) return "#REF!";
      const a = { ...ref.a };
      const b = { ...ref.b };
      if (rowAxis) {
        a.r = span[0];
        b.r = span[1];
      } else {
        a.c = span[0];
        b.c = span[1];
      }
      return refText(t.sheet, { kind: "area", a, b });
    }
    if (ref.kind === "cols") {
      if (rowAxis) return null;
      const span = moveSpan(ref.c0, ref.c1, s);
      return span ? refText(t.sheet, { ...ref, c0: span[0], c1: span[1] }) : "#REF!";
    }
    if (!rowAxis) return null;
    const span = moveSpan(ref.r0, ref.r1, s);
    return span ? refText(t.sheet, { ...ref, r0: span[0], r1: span[1] }) : "#REF!";
  });
}

/** A sheet was renamed: every reference to it follows. */
export function renameSheetRefs(formula: string, from: string, to: string): string {
  return mapRefs(formula, (t) => (t.sheet !== undefined && same(t.sheet, from) ? refText(to, t.ref) : null));
}

/** A sheet was deleted: references to it become #REF!. */
export function dropSheetRefs(formula: string, name: string): string {
  return mapRefs(formula, (t) => (t.sheet !== undefined && same(t.sheet, name) ? "#REF!" : null));
}

/** Cells were cut from `src` (on sheet srcSheet) and pasted dr/dc away on
 * dstSheet: references that pointed inside the cut block follow it. */
export function moveRefs(formula: string, own: string, srcSheet: string, src: { r0: number; c0: number; r1: number; c1: number }, dstSheet: string, dr: number, dc: number): string {
  const inside = (r: number, c: number) => r >= src.r0 && r <= src.r1 && c >= src.c0 && c <= src.c1;
  return mapRefs(formula, (t) => {
    if (!same(t.sheet ?? own, srcSheet)) return null;
    const ref = t.ref;
    const sheet = same(dstSheet, own) ? (t.sheet && !same(t.sheet, own) ? dstSheet : t.sheet) : dstSheet;
    if (ref.kind === "cell" && inside(ref.a.r, ref.a.c)) return refText(sheet, { kind: "cell", a: { ...ref.a, r: ref.a.r + dr, c: ref.a.c + dc } });
    if (ref.kind === "area" && inside(ref.a.r, ref.a.c) && inside(ref.b.r, ref.b.c)) {
      return refText(sheet, { kind: "area", a: { ...ref.a, r: ref.a.r + dr, c: ref.a.c + dc }, b: { ...ref.b, r: ref.b.r + dr, c: ref.b.c + dc } });
    }
    return null;
  });
}

/* ---------- the parser ---------- */

export type Node =
  | { t: "num"; v: number }
  | { t: "str"; v: string }
  | { t: "bool"; v: boolean }
  | { t: "err"; v: ErrCode }
  | { t: "ref"; sheet?: string; ref: RefParts }
  | { t: "fn"; name: string; args: Node[] }
  | { t: "name"; name: string }
  | { t: "un"; op: string; x: Node }
  | { t: "pct"; x: Node }
  | { t: "bin"; op: string; a: Node; b: Node }
  | { t: "missing" };

export function parse(formula: string): Node {
  const toks = tokenize(formula).filter((t) => t.k !== "ws");
  let i = 0;
  const peek = () => toks[i];
  const isOp = (...ops: string[]) => peek()?.k === "op" && ops.includes(peek()!.s);
  const comparison = (): Node => {
    let a = concat();
    while (isOp("=", "<>", "<", ">", "<=", ">=")) {
      const op = toks[i++].s;
      a = { t: "bin", op, a, b: concat() };
    }
    return a;
  };
  const concat = (): Node => {
    let a = additive();
    while (isOp("&")) {
      i++;
      a = { t: "bin", op: "&", a, b: additive() };
    }
    return a;
  };
  const additive = (): Node => {
    let a = mult();
    while (isOp("+", "-")) {
      const op = toks[i++].s;
      a = { t: "bin", op, a, b: mult() };
    }
    return a;
  };
  const mult = (): Node => {
    let a = power();
    while (isOp("*", "/")) {
      const op = toks[i++].s;
      a = { t: "bin", op, a, b: power() };
    }
    return a;
  };
  const power = (): Node => {
    let a = unary();
    while (isOp("^")) {
      i++;
      a = { t: "bin", op: "^", a, b: unary() };
    }
    return a;
  };
  const unary = (): Node => {
    if (isOp("-", "+")) {
      const op = toks[i++].s;
      const x = unary();
      return op === "-" ? { t: "un", op, x } : x;
    }
    return postfix();
  };
  const postfix = (): Node => {
    let x = primary();
    while (isOp("%")) {
      i++;
      x = { t: "pct", x };
    }
    return x;
  };
  const primary = (): Node => {
    const t = toks[i++];
    if (!t) throw new FormulaError("unexpected end");
    switch (t.k) {
      case "num":
        return { t: "num", v: t.v };
      case "str":
        return { t: "str", v: t.v };
      case "bool":
        return { t: "bool", v: t.v };
      case "err":
        return { t: "err", v: t.v };
      case "ref":
        return { t: "ref", sheet: t.sheet, ref: t.ref };
      case "name":
        return { t: "name", name: t.s };
      case "(": {
        const x = comparison();
        if (toks[i++]?.k !== ")") throw new FormulaError("missing )");
        return x;
      }
      case "fn": {
        if (toks[i++]?.k !== "(") throw new FormulaError("missing (");
        const args: Node[] = [];
        if (peek()?.k === ")") {
          i++;
          return { t: "fn", name: t.name, args };
        }
        for (;;) {
          if (peek()?.k === "," || peek()?.k === ")") args.push({ t: "missing" });
          else args.push(comparison());
          const sep = toks[i++];
          if (sep?.k === ")") break;
          if (sep?.k !== ",") throw new FormulaError("missing )");
        }
        return { t: "fn", name: t.name, args };
      }
      default:
        throw new FormulaError(`unexpected ${t.s}`);
    }
  };
  if (!toks.length) throw new FormulaError("empty");
  const node = comparison();
  if (i !== toks.length) throw new FormulaError("extra text");
  return node;
}

/* ---------- functions: what each takes (for checks and the tooltips) ---------- */

export interface FnSpec {
  min: number;
  max: number;
  sig: string;
  what: string;
}

const S = (min: number, max: number, sig: string, what: string): FnSpec => ({ min, max, sig, what });
const MANY = 255;

export const FUNCTIONS: Record<string, FnSpec> = {
  SUM: S(1, MANY, "SUM(number1, [number2], ...)", "Adds all the numbers in a range of cells."),
  AVERAGE: S(1, MANY, "AVERAGE(number1, [number2], ...)", "Returns the average (arithmetic mean) of its arguments."),
  MIN: S(1, MANY, "MIN(number1, [number2], ...)", "Returns the smallest number in a set of values."),
  MAX: S(1, MANY, "MAX(number1, [number2], ...)", "Returns the largest value in a set of values."),
  COUNT: S(1, MANY, "COUNT(value1, [value2], ...)", "Counts the number of cells in a range that contain numbers."),
  COUNTA: S(1, MANY, "COUNTA(value1, [value2], ...)", "Counts the number of cells in a range that are not empty."),
  COUNTBLANK: S(1, 1, "COUNTBLANK(range)", "Counts the number of empty cells in a range."),
  COUNTIF: S(2, 2, "COUNTIF(range, criteria)", "Counts the number of cells within a range that meet the given condition."),
  COUNTIFS: S(2, MANY, "COUNTIFS(criteria_range1, criteria1, ...)", "Counts the number of cells specified by a given set of conditions or criteria."),
  SUMIF: S(2, 3, "SUMIF(range, criteria, [sum_range])", "Adds the cells specified by a given condition or criteria."),
  SUMIFS: S(3, MANY, "SUMIFS(sum_range, criteria_range1, criteria1, ...)", "Adds the cells specified by a given set of conditions or criteria."),
  AVERAGEIF: S(2, 3, "AVERAGEIF(range, criteria, [average_range])", "Finds the average for the cells specified by a given condition or criteria."),
  IF: S(1, 3, "IF(logical_test, [value_if_true], [value_if_false])", "Checks whether a condition is met, and returns one value if TRUE, and another value if FALSE."),
  IFERROR: S(2, 2, "IFERROR(value, value_if_error)", "Returns value_if_error if expression is an error and the value of the expression itself otherwise."),
  IFNA: S(2, 2, "IFNA(value, value_if_na)", "Returns the value you specify if the expression resolves to #N/A, otherwise returns the result of the expression."),
  AND: S(1, MANY, "AND(logical1, [logical2], ...)", "Checks whether all arguments are TRUE, and returns TRUE if all arguments are TRUE."),
  OR: S(1, MANY, "OR(logical1, [logical2], ...)", "Checks whether any of the arguments are TRUE, and returns TRUE or FALSE."),
  NOT: S(1, 1, "NOT(logical)", "Changes FALSE to TRUE, or TRUE to FALSE."),
  ROUND: S(2, 2, "ROUND(number, num_digits)", "Rounds a number to a specified number of digits."),
  ROUNDUP: S(2, 2, "ROUNDUP(number, num_digits)", "Rounds a number up, away from zero."),
  ROUNDDOWN: S(2, 2, "ROUNDDOWN(number, num_digits)", "Rounds a number down, toward zero."),
  INT: S(1, 1, "INT(number)", "Rounds a number down to the nearest integer."),
  ABS: S(1, 1, "ABS(number)", "Returns the absolute value of a number, a number without its sign."),
  MOD: S(2, 2, "MOD(number, divisor)", "Returns the remainder after a number is divided by a divisor."),
  SQRT: S(1, 1, "SQRT(number)", "Returns the square root of a number."),
  POWER: S(2, 2, "POWER(number, power)", "Returns the result of a number raised to a power."),
  PRODUCT: S(1, MANY, "PRODUCT(number1, [number2], ...)", "Multiplies all the numbers given as arguments."),
  SUMPRODUCT: S(1, MANY, "SUMPRODUCT(array1, [array2], ...)", "Returns the sum of the products of corresponding ranges or arrays."),
  TODAY: S(0, 0, "TODAY()", "Returns the current date formatted as a date."),
  NOW: S(0, 0, "NOW()", "Returns the current date and time formatted as a date and time."),
  DATE: S(3, 3, "DATE(year, month, day)", "Returns the number that represents the date in Microsoft Excel date-time code."),
  DAY: S(1, 1, "DAY(serial_number)", "Returns the day of the month, a number from 1 to 31."),
  MONTH: S(1, 1, "MONTH(serial_number)", "Returns the month, a number from 1 (January) to 12 (December)."),
  YEAR: S(1, 1, "YEAR(serial_number)", "Returns the year of a date, an integer in the range 1900-9999."),
  WEEKDAY: S(1, 2, "WEEKDAY(serial_number, [return_type])", "Returns a number from 1 to 7 identifying the day of the week of a date."),
  VLOOKUP: S(3, 4, "VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])", "Looks for a value in the leftmost column of a table, and then returns a value in the same row from a column you specify."),
  HLOOKUP: S(3, 4, "HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])", "Looks for a value in the top row of a table, and returns the value in the same column from a row you specify."),
  XLOOKUP: S(3, 6, "XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode], [search_mode])", "Searches a range or an array for a match and returns the corresponding item from a second range or array."),
  INDEX: S(2, 3, "INDEX(array, row_num, [column_num])", "Returns a value or reference of the cell at the intersection of a particular row and column, in a given range."),
  MATCH: S(2, 3, "MATCH(lookup_value, lookup_array, [match_type])", "Returns the relative position of an item in an array that matches a specified value in a specified order."),
  LEN: S(1, 1, "LEN(text)", "Returns the number of characters in a text string."),
  LEFT: S(1, 2, "LEFT(text, [num_chars])", "Returns the specified number of characters from the start of a text string."),
  RIGHT: S(1, 2, "RIGHT(text, [num_chars])", "Returns the specified number of characters from the end of a text string."),
  MID: S(3, 3, "MID(text, start_num, num_chars)", "Returns the characters from the middle of a text string, given a starting position and length."),
  UPPER: S(1, 1, "UPPER(text)", "Converts a text string to all uppercase letters."),
  LOWER: S(1, 1, "LOWER(text)", "Converts all letters in a text string to lowercase."),
  PROPER: S(1, 1, "PROPER(text)", "Converts a text string to proper case; the first letter in each word to uppercase."),
  TRIM: S(1, 1, "TRIM(text)", "Removes all spaces from a text string except for single spaces between words."),
  CONCAT: S(1, MANY, "CONCAT(text1, ...)", "Concatenates a list or range of text strings."),
  CONCATENATE: S(1, MANY, "CONCATENATE(text1, [text2], ...)", "Joins several text strings into one text string."),
  TEXT: S(2, 2, "TEXT(value, format_text)", "Converts a value to text in a specific number format."),
  VALUE: S(1, 1, "VALUE(text)", "Converts a text string that represents a number to a number."),
  ISBLANK: S(1, 1, "ISBLANK(value)", "Checks whether a reference is to an empty cell, and returns TRUE or FALSE."),
  ISNUMBER: S(1, 1, "ISNUMBER(value)", "Checks whether a value is a number, and returns TRUE or FALSE."),
  ISTEXT: S(1, 1, "ISTEXT(value)", "Checks whether a value is text, and returns TRUE or FALSE."),
  ISERROR: S(1, 1, "ISERROR(value)", "Checks whether a value is an error, and returns TRUE or FALSE."),
};

/** Function names starting with `prefix`, for the autocomplete list. */
export function functionsStarting(prefix: string, n = 9): string[] {
  const p = prefix.toUpperCase();
  return Object.keys(FUNCTIONS)
    .filter((k) => k.startsWith(p))
    .sort()
    .slice(0, n);
}

/** Why Excel would refuse this formula when Enter is pressed, or null. */
export function formulaProblem(formula: string): string | null {
  let node: Node;
  try {
    node = parse(formula);
  } catch {
    return "There's a problem with this formula.";
  }
  let problem: string | null = null;
  const walk = (n: Node) => {
    if (problem) return;
    if (n.t === "fn") {
      const spec = FUNCTIONS[n.name];
      if (spec) {
        if (n.args.length < spec.min) problem = "You've entered too few arguments for this function.";
        else if (n.args.length > spec.max) problem = "You've entered too many arguments for this function.";
      }
      n.args.forEach(walk);
    } else if (n.t === "un" || n.t === "pct") walk(n.x);
    else if (n.t === "bin") {
      walk(n.a);
      walk(n.b);
    }
  };
  walk(node);
  return problem;
}

/** Tidy a formula the way Excel does when you press Enter: function names
 * and references in capitals, and missing closing brackets added. */
export function normalizeFormula(text: string): string {
  let toks: Tok[];
  try {
    toks = tokenize(text);
  } catch {
    return text;
  }
  let depth = 0;
  const body = toks
    .map((t) => {
      if (t.k === "(") depth++;
      if (t.k === ")") depth--;
      if (t.k === "fn") return t.name;
      if (t.k === "bool") return t.v ? "TRUE" : "FALSE";
      if (t.k === "ref") return refText(t.sheet, t.ref);
      return t.s;
    })
    .join("");
  return `=${body}${depth > 0 ? ")".repeat(depth) : ""}`;
}

/* ---------- evaluation ---------- */

export interface Area {
  area: true;
  sheet: number;
  r0: number;
  c0: number;
  r1: number;
  c1: number;
}
type Val = Scalar | Area;
const isArea = (v: unknown): v is Area => !!v && typeof v === "object" && "area" in (v as object);

export interface EvalCtx {
  /** The sheet the formula is on. */
  sheet: number;
  sheetIndex(name: string): number;
  /** A cell's worked-out value. */
  cell(sheet: number, r: number, c: number): Scalar;
  /** How far a sheet's data goes (rows, cols), for whole-column ranges. */
  used(sheet: number): { rows: number; cols: number };
  /** TODAY() as a serial, and NOW(). */
  today: number;
  now: number;
}

/** A number from text the way Excel coerces it ("5", "£4.50", "25%", a date). */
export function textToNumber(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const m = /^(-)?£?\s?(\d{1,3}(?:,\d{3})+|\d+)?(\.\d+)?(%)?$/.exec(t);
  if (m && (m[2] || m[3])) {
    let n = Number(`${(m[2] ?? "0").replace(/,/g, "")}${m[3] ?? ""}`);
    if (m[4]) n /= 100;
    return m[1] ? -n : n;
  }
  const time = parseTime(t);
  if (time !== undefined) return time;
  const d = parseDate(t, 2026);
  return d && /\d{4}|\d{2}$/.test(t) ? d.serial : null;
}

function toNum(v: Scalar): number | XlError {
  if (v === null) return 0;
  if (isErr(v)) return v;
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const n = textToNumber(v);
  return n === null ? err("#VALUE!") : n;
}

export function toText(v: Scalar): string {
  if (v === null) return "";
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  if (typeof v === "number") return generalNumber(round15(v), 20);
  if (isErr(v)) return v.e;
  return v;
}

function toBool(v: Scalar): boolean | XlError {
  if (v === null) return false;
  if (isErr(v)) return v;
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  const u = v.trim().toUpperCase();
  if (u === "TRUE") return true;
  if (u === "FALSE") return false;
  return err("#VALUE!");
}

/** Excel's ordering for comparisons: numbers < text < TRUE/FALSE. */
function compare(a: Scalar, b: Scalar): number {
  const rank = (v: Scalar) => (v === null ? -1 : typeof v === "number" ? 0 : typeof v === "string" ? 1 : 2);
  let x = a;
  let y = b;
  if (x === null) x = typeof y === "string" ? "" : typeof y === "boolean" ? false : 0;
  if (y === null) y = typeof x === "string" ? "" : typeof x === "boolean" ? false : 0;
  const ra = rank(x);
  const rb = rank(y);
  if (ra !== rb) return ra - rb;
  if (typeof x === "number" && typeof y === "number") return x === y ? 0 : x < y ? -1 : 1;
  if (typeof x === "string" && typeof y === "string") {
    const p = x.toLowerCase();
    const q = y.toLowerCase();
    return p === q ? 0 : p < q ? -1 : 1;
  }
  return Number(x) - Number(y);
}

function excelRound(n: number, digits: number, mode: "half" | "up" | "down"): number {
  const f = 10 ** digits;
  const x = Number((Math.abs(n) * f).toPrecision(15));
  const r = mode === "half" ? Math.round(x) : mode === "up" ? Math.ceil(x) : Math.floor(x);
  return round15((Math.sign(n) * r) / f);
}

/** COUNTIF-style condition: "Late", ">500", "<>Late", 5, "", "B*". */
export function criterion(c: Scalar): (v: Scalar) => boolean {
  if (isErr(c)) return (v) => isErr(v) && v.e === c.e;
  if (typeof c === "number") return (v) => (typeof v === "number" ? v === c : typeof v === "string" && textToNumber(v) === c);
  if (typeof c === "boolean") return (v) => v === c;
  const text = c ?? "";
  const m = /^(>=|<=|<>|>|<|=)?([\s\S]*)$/.exec(text)!;
  const op = m[1] ?? "=";
  const rest = m[2];
  if (rest === "") {
    if (op === "=") return (v) => v === null || v === "";
    if (op === "<>") return (v) => v !== null && v !== "";
    return () => false;
  }
  const num = textToNumber(rest);
  const ub = rest.toUpperCase();
  if (num !== null) {
    return (v) => {
      const n = typeof v === "number" ? v : null;
      if (n === null) return op === "<>";
      switch (op) {
        case ">":
          return n > num;
        case "<":
          return n < num;
        case ">=":
          return n >= num;
        case "<=":
          return n <= num;
        case "<>":
          return n !== num;
        default:
          return n === num;
      }
    };
  }
  if (ub === "TRUE" || ub === "FALSE") {
    const b = ub === "TRUE";
    return (v) => (op === "<>" ? v !== b : op === "=" ? v === b : false);
  }
  const wild = /[*?]/.test(rest);
  const re = wild
    ? new RegExp(
        `^${rest
          .replace(/~([*?])|([.+^${}()|[\]\\])|(\*)|(\?)/g, (_, lit, meta, star, q) => (lit ? `\\${lit}` : meta ? `\\${meta}` : star ? "[\\s\\S]*" : q ? "[\\s\\S]" : ""))}$`,
        "i",
      )
    : null;
  const eq = (v: Scalar) => {
    if (typeof v !== "string" && v !== null) return false;
    const s = (v ?? "") as string;
    return re ? re.test(s) : s.toLowerCase() === rest.toLowerCase();
  };
  if (op === "=") return eq;
  if (op === "<>") return (v) => !eq(v);
  return (v) => {
    if (typeof v !== "string") return false;
    const k = compare(v, rest);
    return op === ">" ? k > 0 : op === "<" ? k < 0 : op === ">=" ? k >= 0 : k <= 0;
  };
}

class Calc {
  constructor(private ctx: EvalCtx) {}

  sheetOf(name: string | undefined): number {
    if (name === undefined) return this.ctx.sheet;
    return this.ctx.sheetIndex(name);
  }

  areaOf(n: Extract<Node, { t: "ref" }>): Area | XlError {
    const sheet = this.sheetOf(n.sheet);
    if (sheet < 0) return err("#REF!");
    const ref = n.ref;
    if (ref.kind === "cell") return { area: true, sheet, r0: ref.a.r, c0: ref.a.c, r1: ref.a.r, c1: ref.a.c };
    if (ref.kind === "area") return { area: true, sheet, r0: Math.min(ref.a.r, ref.b.r), c0: Math.min(ref.a.c, ref.b.c), r1: Math.max(ref.a.r, ref.b.r), c1: Math.max(ref.a.c, ref.b.c) };
    const used = this.ctx.used(sheet);
    if (ref.kind === "cols") return { area: true, sheet, r0: 0, r1: Math.max(0, used.rows - 1), c0: Math.min(ref.c0, ref.c1), c1: Math.max(ref.c0, ref.c1) };
    return { area: true, sheet, c0: 0, c1: Math.max(0, used.cols - 1), r0: Math.min(ref.r0, ref.r1), r1: Math.max(ref.r0, ref.r1) };
  }

  /** Every value in an area, row by row (whole columns stop at the data). */
  values(a: Area): Scalar[] {
    const used = this.ctx.used(a.sheet);
    const r1 = Math.min(a.r1, Math.max(a.r0, used.rows - 1));
    const c1 = Math.min(a.c1, Math.max(a.c0, used.cols - 1));
    const out: Scalar[] = [];
    for (let r = a.r0; r <= a.r1; r++)
      for (let c = a.c0; c <= a.c1; c++) {
        // Past the data everything is empty: no need to look.
        out.push(r > r1 || c > c1 ? null : this.ctx.cell(a.sheet, r, c));
      }
    return out;
  }

  /** The values of an area as rows. */
  rows(a: Area): Scalar[][] {
    const flat = this.values(a);
    const w = a.c1 - a.c0 + 1;
    const out: Scalar[][] = [];
    for (let i = 0; i < flat.length; i += w) out.push(flat.slice(i, i + w));
    return out;
  }

  scalar(v: Val): Scalar {
    if (!isArea(v)) return v;
    if (v.r0 === v.r1 && v.c0 === v.c1) return this.ctx.cell(v.sheet, v.r0, v.c0);
    // Implicit intersection is not part of the course: a range where one
    // value is wanted gives #VALUE!, as dynamic-array Excel would spill.
    return err("#VALUE!");
  }

  ev(n: Node): Val {
    switch (n.t) {
      case "num":
        return n.v;
      case "str":
        return n.v;
      case "bool":
        return n.v;
      case "err":
        return err(n.v);
      case "missing":
        return null;
      case "name":
        return err("#NAME?");
      case "ref":
        return this.areaOf(n);
      case "un": {
        const x = toNum(this.scalar(this.ev(n.x)));
        return isErr(x) ? x : -x;
      }
      case "pct": {
        const x = toNum(this.scalar(this.ev(n.x)));
        return isErr(x) ? x : x / 100;
      }
      case "bin":
        return this.bin(n.op, this.scalar(this.ev(n.a)), this.scalar(this.ev(n.b)));
      case "fn":
        return this.fn(n.name, n.args);
    }
  }

  bin(op: string, a: Scalar, b: Scalar): Scalar {
    if (isErr(a)) return a;
    if (isErr(b)) return b;
    if (op === "&") return toText(a) + toText(b);
    if (["=", "<>", "<", ">", "<=", ">="].includes(op)) {
      const k = compare(a, b);
      return op === "=" ? k === 0 : op === "<>" ? k !== 0 : op === "<" ? k < 0 : op === ">" ? k > 0 : op === "<=" ? k <= 0 : k >= 0;
    }
    const x = toNum(a);
    if (isErr(x)) return x;
    const y = toNum(b);
    if (isErr(y)) return y;
    switch (op) {
      case "+":
        return round15(x + y);
      case "-":
        return round15(x - y);
      case "*":
        return round15(x * y);
      case "/":
        return y === 0 ? err("#DIV/0!") : round15(x / y);
      case "^": {
        const p = x ** y;
        return Number.isFinite(p) ? round15(p) : err("#NUM!");
      }
    }
    return err("#VALUE!");
  }

  /** Numbers for SUM and friends: from ranges only real numbers count;
   * typed arguments count when they can be numbers. Errors spread. */
  numbers(args: Node[]): number[] | XlError {
    const out: number[] = [];
    for (const a of args) {
      const v = this.ev(a);
      if (isArea(v)) {
        for (const x of this.values(v)) {
          if (isErr(x)) return x;
          if (typeof x === "number") out.push(x);
        }
      } else {
        if (a.t === "missing") continue;
        const n = toNum(v);
        if (isErr(n)) return n;
        out.push(n);
      }
    }
    return out;
  }

  /** All values of the arguments, flattened (for COUNTA, CONCAT, AND). */
  flat(args: Node[]): Scalar[] {
    const out: Scalar[] = [];
    for (const a of args) {
      const v = this.ev(a);
      if (isArea(v)) out.push(...this.values(v));
      else out.push(v);
    }
    return out;
  }

  areaArg(n: Node): Area | XlError {
    const v = this.ev(n);
    if (isArea(v)) return v;
    return isErr(v) ? v : err("#VALUE!");
  }

  arg(n: Node | undefined): Scalar {
    return n ? this.scalar(this.ev(n)) : null;
  }

  num(n: Node | undefined): number | XlError {
    return toNum(this.arg(n));
  }

  /** The cells of `range` that pass every condition (for the -IFS family). */
  matches(pairs: [Node, Node][]): { ok: boolean[]; first: Area } | XlError {
    let ok: boolean[] | null = null;
    let first: Area | null = null;
    for (const [rn, cn] of pairs) {
      const area = this.areaArg(rn);
      if (isErr(area)) return area;
      if (first && (area.r1 - area.r0 !== first.r1 - first.r0 || area.c1 - area.c0 !== first.c1 - first.c0)) return err("#VALUE!");
      first ??= area;
      const test = criterion(this.arg(cn));
      const vals = this.values(area);
      const pass = vals.map(test);
      ok = ok ? ok.map((x, i) => x && pass[i]) : pass;
    }
    return { ok: ok ?? [], first: first! };
  }

  /** A same-shaped area starting where `like` says, for SUMIF's sum_range. */
  sameShape(a: Area, like: Area): Area {
    return { ...a, r1: a.r0 + (like.r1 - like.r0), c1: a.c0 + (like.c1 - like.c0) };
  }

  lookupIn(look: Scalar, list: Scalar[], approx: boolean): number {
    if (!approx) {
      const test = typeof look === "string" ? criterion(look.replace(/^([<>=])/, "=$1")) : (v: Scalar) => compare(v, look) === 0 && typeof v === typeof look;
      return list.findIndex((v) => (typeof look === "string" ? typeof v === "string" && test(v) : test(v)));
    }
    let best = -1;
    for (let i = 0; i < list.length; i++) {
      const v = list[i];
      if (v === null || typeof v !== typeof look) continue;
      if (compare(v, look) <= 0) best = i;
      else break;
    }
    return best;
  }

  fn(name: string, args: Node[]): Val {
    const spec = FUNCTIONS[name];
    if (!spec) return err("#NAME?");
    if (args.length < spec.min || args.length > spec.max) return err("#VALUE!");
    const A = args;
    switch (name) {
      case "SUM": {
        const xs = this.numbers(A);
        return isErr(xs) ? xs : round15(xs.reduce((s, x) => s + x, 0));
      }
      case "PRODUCT": {
        const xs = this.numbers(A);
        return isErr(xs) ? xs : xs.length ? round15(xs.reduce((s, x) => s * x, 1)) : 0;
      }
      case "AVERAGE": {
        const xs = this.numbers(A);
        if (isErr(xs)) return xs;
        return xs.length ? round15(xs.reduce((s, x) => s + x, 0) / xs.length) : err("#DIV/0!");
      }
      case "MIN":
      case "MAX": {
        const xs = this.numbers(A);
        if (isErr(xs)) return xs;
        return xs.length ? (name === "MIN" ? Math.min(...xs) : Math.max(...xs)) : 0;
      }
      case "COUNT": {
        let n = 0;
        for (const a of A) {
          const v = this.ev(a);
          if (isArea(v)) n += this.values(v).filter((x) => typeof x === "number").length;
          else if (typeof v === "number" || (typeof v === "string" && textToNumber(v) !== null) || typeof v === "boolean") n++;
        }
        return n;
      }
      case "COUNTA":
        return A.reduce((n, a) => {
          const v = this.ev(a);
          return n + (isArea(v) ? this.values(v).filter((x) => x !== null).length : a.t === "missing" ? 0 : 1);
        }, 0);
      case "COUNTBLANK": {
        const area = this.areaArg(A[0]);
        return isErr(area) ? area : this.values(area).filter((x) => x === null || x === "").length;
      }
      case "COUNTIF":
      case "COUNTIFS": {
        if (A.length % 2) return err("#VALUE!");
        const pairs: [Node, Node][] = [];
        for (let i = 0; i < A.length; i += 2) pairs.push([A[i], A[i + 1]]);
        const m = this.matches(pairs);
        return isErr(m) ? m : m.ok.filter(Boolean).length;
      }
      case "SUMIF":
      case "AVERAGEIF": {
        const range = this.areaArg(A[0]);
        if (isErr(range)) return range;
        const test = criterion(this.arg(A[1]));
        let sumArea = range;
        if (A[2] && A[2].t !== "missing") {
          const s = this.areaArg(A[2]);
          if (isErr(s)) return s;
          sumArea = this.sameShape(s, range);
        }
        const keys = this.values(range);
        const vals = this.values(sumArea);
        let total = 0;
        let count = 0;
        for (let i = 0; i < keys.length; i++) {
          if (!test(keys[i])) continue;
          const v = vals[i];
          if (isErr(v)) return v;
          if (typeof v === "number") {
            total += v;
            count++;
          }
        }
        if (name === "SUMIF") return round15(total);
        return count ? round15(total / count) : err("#DIV/0!");
      }
      case "SUMIFS": {
        if ((A.length - 1) % 2) return err("#VALUE!");
        const sumArea = this.areaArg(A[0]);
        if (isErr(sumArea)) return sumArea;
        const pairs: [Node, Node][] = [];
        for (let i = 1; i < A.length; i += 2) pairs.push([A[i], A[i + 1]]);
        const m = this.matches(pairs);
        if (isErr(m)) return m;
        const vals = this.values(this.sameShape(sumArea, m.first));
        let total = 0;
        for (let i = 0; i < m.ok.length; i++) {
          if (!m.ok[i]) continue;
          const v = vals[i];
          if (isErr(v)) return v;
          if (typeof v === "number") total += v;
        }
        return round15(total);
      }
      case "IF": {
        const c = toBool(this.arg(A[0]));
        if (isErr(c)) return c;
        if (c) return A.length > 1 ? (A[1].t === "missing" ? 0 : this.ev(A[1])) : true;
        return A.length > 2 ? (A[2].t === "missing" ? 0 : this.ev(A[2])) : false;
      }
      case "IFERROR":
      case "IFNA": {
        const v = this.arg(A[0]);
        if (isErr(v) && (name === "IFERROR" || v.e === "#N/A")) return this.arg(A[1]);
        return v;
      }
      case "AND":
      case "OR": {
        const vals = this.flat(A).filter((v) => v !== null && typeof v !== "string");
        if (!vals.length) return err("#VALUE!");
        const bs: boolean[] = [];
        for (const v of vals) {
          const b = toBool(v);
          if (isErr(b)) return b;
          bs.push(b);
        }
        return name === "AND" ? bs.every(Boolean) : bs.some(Boolean);
      }
      case "NOT": {
        const b = toBool(this.arg(A[0]));
        return isErr(b) ? b : !b;
      }
      case "ROUND":
      case "ROUNDUP":
      case "ROUNDDOWN": {
        const x = this.num(A[0]);
        if (isErr(x)) return x;
        const d = this.num(A[1]);
        if (isErr(d)) return d;
        return excelRound(x, Math.trunc(d), name === "ROUND" ? "half" : name === "ROUNDUP" ? "up" : "down");
      }
      case "INT": {
        const x = this.num(A[0]);
        return isErr(x) ? x : Math.floor(x);
      }
      case "ABS": {
        const x = this.num(A[0]);
        return isErr(x) ? x : Math.abs(x);
      }
      case "SQRT": {
        const x = this.num(A[0]);
        return isErr(x) ? x : x < 0 ? err("#NUM!") : round15(Math.sqrt(x));
      }
      case "MOD":
      case "POWER": {
        const x = this.num(A[0]);
        if (isErr(x)) return x;
        const y = this.num(A[1]);
        if (isErr(y)) return y;
        if (name === "POWER") return this.bin("^", x, y);
        return y === 0 ? err("#DIV/0!") : round15(x - y * Math.floor(x / y));
      }
      case "SUMPRODUCT": {
        const areas: Scalar[][] = [];
        for (const a of A) {
          const area = this.areaArg(a);
          if (isErr(area)) return area;
          areas.push(this.values(area));
        }
        if (areas.some((x) => x.length !== areas[0].length)) return err("#VALUE!");
        let total = 0;
        for (let i = 0; i < areas[0].length; i++) total += areas.reduce((p, x) => p * (typeof x[i] === "number" ? (x[i] as number) : 0), 1);
        return round15(total);
      }
      case "TODAY":
        return this.ctx.today;
      case "NOW":
        return this.ctx.now;
      case "DATE": {
        const y = this.num(A[0]);
        const m = this.num(A[1]);
        const d = this.num(A[2]);
        for (const x of [y, m, d]) if (isErr(x)) return x;
        let yy = Math.trunc(y as number);
        if (yy < 1900) yy += 1900;
        const dt = new Date(Date.UTC(yy, Math.trunc(m as number) - 1, Math.trunc(d as number)));
        return serialFromYmd(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
      }
      case "DAY":
      case "MONTH":
      case "YEAR":
      case "WEEKDAY": {
        const x = this.num(A[0]);
        if (isErr(x)) return x;
        if (x < 0) return err("#NUM!");
        const p = ymdFromSerial(x);
        if (name === "DAY") return p.d;
        if (name === "MONTH") return p.m;
        if (name === "YEAR") return p.y;
        const type = A[1] ? this.num(A[1]) : 1;
        if (isErr(type)) return type;
        if (type === 2) return ((p.dow + 6) % 7) + 1;
        if (type === 3) return (p.dow + 6) % 7;
        return p.dow + 1;
      }
      case "VLOOKUP":
      case "HLOOKUP": {
        const look = this.arg(A[0]);
        if (isErr(look)) return look;
        const table = this.areaArg(A[1]);
        if (isErr(table)) return table;
        const idx = this.num(A[2]);
        if (isErr(idx)) return idx;
        const approxV = A[3] ? toBool(this.arg(A[3])) : true;
        if (isErr(approxV)) return approxV;
        const rows = this.rows(table);
        const vertical = name === "VLOOKUP";
        const width = vertical ? table.c1 - table.c0 + 1 : table.r1 - table.r0 + 1;
        if (idx < 1) return err("#VALUE!");
        if (idx > width) return err("#REF!");
        const keys = vertical ? rows.map((r) => r[0]) : rows[0];
        const i = this.lookupIn(look, keys, approxV);
        if (i < 0) return err("#N/A");
        return vertical ? rows[i][Math.trunc(idx) - 1] : rows[Math.trunc(idx) - 1][i];
      }
      case "XLOOKUP": {
        const look = this.arg(A[0]);
        if (isErr(look)) return look;
        const la = this.areaArg(A[1]);
        if (isErr(la)) return la;
        const ra = this.areaArg(A[2]);
        if (isErr(ra)) return ra;
        const keys = this.values(la);
        const rets = this.values(ra);
        if (keys.length !== rets.length) return err("#VALUE!");
        const i = this.lookupIn(look, keys, false);
        if (i < 0) return A[3] && A[3].t !== "missing" ? this.arg(A[3]) : err("#N/A");
        return rets[i];
      }
      case "INDEX": {
        const area = this.areaArg(A[0]);
        if (isErr(area)) return area;
        const r = this.num(A[1]);
        if (isErr(r)) return r;
        const c = A[2] ? this.num(A[2]) : 1;
        if (isErr(c)) return c;
        const h = area.r1 - area.r0 + 1;
        const w = area.c1 - area.c0 + 1;
        let rr = Math.trunc(r);
        let cc = Math.trunc(c);
        if (h === 1 && A.length === 2) {
          cc = rr;
          rr = 1;
        }
        if (rr < 1 || cc < 1 || rr > h || cc > w) return err("#REF!");
        return this.ctx.cell(area.sheet, area.r0 + rr - 1, area.c0 + cc - 1);
      }
      case "MATCH": {
        const look = this.arg(A[0]);
        if (isErr(look)) return look;
        const area = this.areaArg(A[1]);
        if (isErr(area)) return area;
        const type = A[2] ? this.num(A[2]) : 1;
        if (isErr(type)) return type;
        const i = this.lookupIn(look, this.values(area), type !== 0);
        return i < 0 ? err("#N/A") : i + 1;
      }
      case "LEN":
        return this.textFn(A[0], (s) => s.length);
      case "UPPER":
        return this.textFn(A[0], (s) => s.toUpperCase());
      case "LOWER":
        return this.textFn(A[0], (s) => s.toLowerCase());
      case "PROPER":
        return this.textFn(A[0], (s) => s.toLowerCase().replace(/(^|[^a-z'])([a-z])/g, (_, a, b) => a + b.toUpperCase()));
      case "TRIM":
        return this.textFn(A[0], (s) => s.trim().replace(/ {2,}/g, " "));
      case "LEFT":
      case "RIGHT": {
        const n = A[1] ? this.num(A[1]) : 1;
        if (isErr(n)) return n;
        if (n < 0) return err("#VALUE!");
        return this.textFn(A[0], (s) => (name === "LEFT" ? s.slice(0, n) : n === 0 ? "" : s.slice(-n)));
      }
      case "MID": {
        const st = this.num(A[1]);
        if (isErr(st)) return st;
        const n = this.num(A[2]);
        if (isErr(n)) return n;
        if (st < 1 || n < 0) return err("#VALUE!");
        return this.textFn(A[0], (s) => s.slice(st - 1, st - 1 + n));
      }
      case "CONCAT":
      case "CONCATENATE": {
        const vals = name === "CONCAT" ? this.flat(A) : A.map((a) => this.arg(a));
        const bad = vals.find(isErr);
        return bad ?? vals.map(toText).join("");
      }
      case "TEXT": {
        const v = this.arg(A[0]);
        if (isErr(v)) return v;
        const code = toText(this.arg(A[1]));
        return textFormat(v, code);
      }
      case "VALUE": {
        const v = this.arg(A[0]);
        if (isErr(v) || typeof v === "number") return v;
        const n = textToNumber(toText(v));
        return n === null ? err("#VALUE!") : n;
      }
      case "ISBLANK":
        return this.arg(A[0]) === null;
      case "ISNUMBER":
        return typeof this.arg(A[0]) === "number";
      case "ISTEXT":
        return typeof this.arg(A[0]) === "string";
      case "ISERROR":
        return isErr(this.arg(A[0]));
    }
    return err("#NAME?");
  }

  textFn(n: Node, f: (s: string) => string | number): Scalar {
    const v = this.arg(n);
    if (isErr(v)) return v;
    return f(toText(v));
  }
}

/** TEXT(value, "format") for the common codes. */
export function textFormat(v: Scalar, code: string): Scalar {
  const n = typeof v === "number" ? v : typeof v === "string" ? textToNumber(v) : null;
  if (n === null) return toText(v);
  const c = code.trim().toLowerCase();
  const fmt: NumFmt | undefined =
    c === "dd/mm/yyyy" ? { type: "shortDate" } : c === "dd mmmm yyyy" ? { type: "longDate" } : c === "hh:mm" ? { type: "time" } : /^£#,##0(\.0+)?$/.test(c) ? { type: "currency", dp: c.split(".")[1]?.length ?? 0 } : /^0(\.0+)?%$/.test(c) ? { type: "percent", dp: (c.split(".")[1]?.length ?? 1) - 1 } : /^#,##0(\.0+)?$/.test(c) ? { type: "number", sep: true, dp: c.split(".")[1]?.length ?? 0 } : /^0(\.0+)?$/.test(c) ? { type: "number", dp: c.split(".")[1]?.length ?? 0 } : undefined;
  return fmt ? formatValue(n, fmt) : toText(n);
}

/** Work a formula out. Errors in the formula itself give #NAME? (as Excel
 * shows for text it cannot read). Areas left over give their one value. */
export function evaluateFormula(formula: string, ctx: EvalCtx): Scalar {
  let node: Node;
  try {
    node = parse(formula);
  } catch {
    return err("#NAME?");
  }
  const calc = new Calc(ctx);
  const v = calc.ev(node);
  const s = calc.scalar(v);
  if (typeof s === "number" && !Number.isFinite(s)) return err("#NUM!");
  return s;
}

/** The references in a formula, in order, for the coloured outlines. */
export function formulaRefs(text: string): { at: number; len: number; sheet?: string; ref: RefParts }[] {
  let toks: Tok[];
  try {
    toks = tokenize(text);
  } catch {
    return [];
  }
  return toks.filter((t): t is Extract<Tok, { k: "ref" }> => t.k === "ref").map((t) => ({ at: t.at, len: t.s.length, sheet: t.sheet, ref: t.ref }));
}

/** Which function's brackets the caret is inside, and which argument. */
export function argumentAt(text: string, caret: number): { name: string; index: number } | null {
  let toks: Tok[];
  try {
    toks = tokenize(text.slice(0, caret));
  } catch {
    return null;
  }
  const stack: { name: string; index: number }[] = [];
  let last: Tok | undefined;
  for (const t of toks) {
    if (t.k === "(") stack.push({ name: last?.k === "fn" ? last.name : "", index: 0 });
    else if (t.k === ")") stack.pop();
    else if (t.k === "," && stack.length) stack[stack.length - 1].index++;
    if (t.k !== "ws") last = t;
  }
  for (let i = stack.length - 1; i >= 0; i--) if (stack[i].name) return stack[i];
  return null;
}
