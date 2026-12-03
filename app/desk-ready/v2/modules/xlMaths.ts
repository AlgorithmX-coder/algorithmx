/* Part 2 maths checks (Modules 6 and 7): a formula judged strictly, kindly.
 *
 * Pure functions of what the simulator reports (xlChecks.ts says how): the
 * workbook as Excel has it now, the files on disk and the events since the
 * step began. Never the page.
 *
 * The rules:
 *   - The cell must hold a FORMULA that works the answer out from the right
 *     cells. A typed-in answer is refused, kindly: it is right today and
 *     wrong the day a number changes.
 *   - The right function (SUM is not AVERAGE), over exactly the right range
 *     (not one row short, not the heading, not the total underneath).
 *   - The right cells the right way round (received out of expected, not
 *     expected out of received); a $ where the step is about $.
 *   - Formulas that are written differently but do the same sum from the
 *     same cells count as right: (E3-F3) is E3-F3. A formula with the
 *     answer typed into it does not.
 *   - Nothing else on the sheet changed by accident; a total that was a
 *     formula is still that formula (fix the cause, not the symptom). */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import type { CellOut, WorkbookOut } from "../win11/excel/workbook";
import { colIndex, colName, parseRange, type Range } from "../win11/excel/addr";
import { parse, shiftFormula, type Node } from "../win11/excel/formula";
import { andList } from "./m1Checks";
import { baseName, cellAt, changedCells, describe, diskBook, nice, of, openBook, saveReason, sheetOf, strayReason, wantReason, type Want } from "./xlChecks";

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ── reading a formula ─────────────────────────────────────────────── */

export interface RefInfo {
  sheet?: string;
  /** "E3", "I2:I13", "$K$1". */
  text: string;
  range: Range;
  /** Row fixed with $ (on every corner). */
  rowFixed: boolean;
  colFixed: boolean;
}

export interface FInfo {
  /** As Excel keeps it: "=SUM(I2:I13)". */
  formula: string;
  /** No spaces, capitals: for comparing. */
  canon: string;
  node: Node | null;
  refs: RefInfo[];
  /** Every cell it reads, "Sheet!A1" (the sheet left out for this sheet). */
  cells: Set<string>;
  /** Numbers typed into it (20% read as 0.2). */
  consts: number[];
  /** The function the whole formula is, when it is one: "SUM". */
  top: string | null;
  /** Every function it uses. */
  fns: string[];
  /** The first argument of the top function, when it is a range. */
  firstRange: RefInfo | null;
  /** Text typed into it in quote marks ("Late", ">500"). */
  strings: string[];
}

const CAP_CELLS = 2000;

function refOf(n: Extract<Node, { t: "ref" }>): RefInfo | null {
  const r = n.ref;
  if (r.kind === "cell") return { sheet: n.sheet, text: `${r.a.ac ? "$" : ""}${colName(r.a.c)}${r.a.ar ? "$" : ""}${r.a.r + 1}`, range: { r0: r.a.r, c0: r.a.c, r1: r.a.r, c1: r.a.c }, rowFixed: r.a.ar, colFixed: r.a.ac };
  if (r.kind === "area") {
    const g = { r0: Math.min(r.a.r, r.b.r), c0: Math.min(r.a.c, r.b.c), r1: Math.max(r.a.r, r.b.r), c1: Math.max(r.a.c, r.b.c) };
    return { sheet: n.sheet, text: `${colName(g.c0)}${g.r0 + 1}:${colName(g.c1)}${g.r1 + 1}`, range: g, rowFixed: r.a.ar && r.b.ar, colFixed: r.a.ac && r.b.ac };
  }
  if (r.kind === "cols") return { sheet: n.sheet, text: `${colName(r.c0)}:${colName(r.c1)}`, range: { r0: 0, c0: r.c0, r1: 1_048_575, c1: r.c1 }, rowFixed: false, colFixed: r.ac0 && r.ac1 };
  return { sheet: n.sheet, text: `${r.r0 + 1}:${r.r1 + 1}`, range: { r0: r.r0, c0: 0, r1: r.r1, c1: 16_383 }, rowFixed: r.ar0 && r.ar1, colFixed: false };
}

/** What a formula is made of, or null when it is not a formula. */
export function formulaInfo(formula: string | null | undefined): FInfo | null {
  if (!formula || !formula.startsWith("=")) return null;
  let node: Node | null = null;
  try {
    node = parse(formula);
  } catch {
    node = null;
  }
  const refs: RefInfo[] = [];
  const consts: number[] = [];
  const fns: string[] = [];
  const strings: string[] = [];
  const walk = (n: Node, pct = false) => {
    if (n.t === "ref") {
      const r = refOf(n);
      if (r) refs.push(r);
    } else if (n.t === "num") consts.push(pct ? n.v / 100 : n.v);
    else if (n.t === "str") strings.push(n.v);
    else if (n.t === "fn") {
      fns.push(n.name);
      n.args.forEach((a) => walk(a));
    } else if (n.t === "pct") walk(n.x, true);
    else if (n.t === "un") {
      if (n.op === "-" && n.x.t === "num") consts.push(-n.x.v);
      else walk(n.x);
    } else if (n.t === "bin") {
      walk(n.a);
      walk(n.b);
    }
  };
  if (node) walk(node);
  const cells = new Set<string>();
  for (const r of refs) {
    const pre = r.sheet ? `${r.sheet}!` : "";
    if ((r.range.r1 - r.range.r0 + 1) * (r.range.c1 - r.range.c0 + 1) > CAP_CELLS) {
      cells.add(`${pre}${r.text}`);
      continue;
    }
    for (let row = r.range.r0; row <= r.range.r1; row++) for (let c = r.range.c0; c <= r.range.c1; c++) cells.add(`${pre}${colName(c)}${row + 1}`);
  }
  const top = node && node.t === "fn" ? node.name : null;
  const a0 = node && node.t === "fn" ? node.args[0] : undefined;
  const firstRange = a0 && a0.t === "ref" ? refOf(a0) : null;
  return { formula, canon: canon(formula), node, refs, cells, consts, top, fns, firstRange, strings };
}

/** A formula with no spaces, in capitals, for comparing. */
export const canon = (f: string) => f.replace(/\s+/g, "").toUpperCase();
const noDollar = (f: string) => f.replace(/\$/g, "");

/* ── numbers, said plainly ─────────────────────────────────────────── */

export const near = (a: unknown, b: number) => typeof a === "number" && Math.abs(a - b) < 0.005 + Math.abs(b) * 1e-9;

/** 2170, 462.54, 83%: a value as a learner would say it. */
export function say(v: number, as: "plain" | "money" | "percent" = "plain"): string {
  if (as === "money") return `£${v.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (as === "percent") return `${Math.round(v * 1000) / 10}%`;
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
}

/* ── one formula, wanted ───────────────────────────────────────────── */

export interface Slip {
  /** Spots the slip in what was typed. */
  test: (f: FInfo, c: CellOut) => boolean;
  /** What to say, kindly, and how to put it right. */
  say: string;
}

export interface FormulaWant {
  sheet: string;
  addr: string;
  /** "G3 (the Number missing for DN-77902)". */
  where: string;
  /** The answer it must work out. */
  value: number;
  /** How a value is said: "plain", "money", "percent". */
  as?: "plain" | "money" | "percent";
  /** The formula the step suggests, as a learner types it: "=E3-F3". */
  model: string;
  /** Other ways of writing it that count as right (as typed). */
  also?: string[];
  /** Numbers allowed in the formula (0.2 for VAT), besides those in the model. */
  consts?: number[];
  /** The function asked for. */
  fn?: string;
  /** Other functions that answer the question as well ("COUNTA" for COUNT). */
  fnAlso?: string[];
  /** The range it must cover, exactly: "I2:I13". */
  range?: string;
  /** What the rows round the range are, for the messages. */
  rows?: { head?: number; total?: number; last?: string; first?: string; colWhat?: Record<string, string> };
  /** The cell that must keep still with $ when filled down: "K1". */
  dollar?: string;
  /** Careless attempts to name before the general ones. */
  slips?: Slip[];
  /** Why the answer matters, for the "you typed the answer" message. */
  stays?: string;
}

/** The cells a model formula reads, written as the canonical set. */
const modelInfo = (w: FormulaWant) => formulaInfo(w.model.startsWith("=") ? w.model : `=${w.model}`)!;
const sameSet = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x));

/** Why a cell does not hold the wanted formula, or null when it does. */
export function formulaReason(c: CellOut | undefined, w: FormulaWant): string | null {
  const where = w.where;
  const show = (v: number) => say(v, w.as);
  const model = w.model;
  const raw = c?.raw ?? "";
  if (!c || raw === "") return `${cap(where)} is empty. Type ${model} in it.`;
  const f = formulaInfo(c.formula);
  if (!f) {
    if (typeof c.value === "number") {
      if (near(c.value, w.value) || (w.as === "percent" && near(c.value / 100, w.value)))
        return `You typed ${c.text} in ${w.addr}, a number. It may be right just now, but a typed number never changes by itself: ${w.stays ?? "the day one of the numbers changes, it will be wrong"}. Ask Excel to work it out instead, so it stays right: type ${model}.`;
      return `${cap(where)} says ${c.text}, a number typed in. Use a formula so Excel works it out: ${model}.`;
    }
    const t = String(c.value ?? "").trim();
    if (/^[+-]?\s*(\(?\$?[A-Z]{1,3}\$?\d+|[A-Z]+\s*\()/i.test(t) && /[A-Z]{1,3}\$?\d/i.test(t)) return `${cap(where)} says ${t}, but it does not start with =, so Excel kept it as words and worked nothing out. Click ${w.addr} and type it again with = at the start: ${model}.`;
    return `${cap(where)} says "${t}", which is words, not a formula. Click ${w.addr} and type ${model}: every formula starts with =.`;
  }
  const v = c.value;
  if (c.error) {
    if (c.error === "#NAME?" && /[A-Z]+\$?\d+\s*X\s*\$?[A-Z(]|\d\s*X\s*\d/i.test(f.formula.slice(1))) return `${w.addr} shows #NAME?: Excel did not understand the x. For times, Excel uses * (the star: Shift and 8). Type ${model}.`;
    if (c.error === "#NAME?") return `${w.addr} shows #NAME?, which means Excel did not recognise a word in ${f.formula}. Check the spelling of the function, and that words to look for are in quote marks. Type ${model}.`;
    if (c.error === "#DIV/0!") return `${w.addr} shows #DIV/0!: the formula divides by an empty cell or by 0. Check which cell it divides by: ${model}.`;
    return `${w.addr} shows ${c.error}: Excel cannot work out ${f.formula}. Type ${model}.`;
  }
  const accepted0 = [w.model, ...(w.also ?? [])].map((x) => canon(x.startsWith("=") ? x : `=${x}`));
  const same0 = (x: string) => (w.dollar ? x : noDollar(x));
  if (accepted0.map(same0).includes(same0(f.canon)) && near(v, w.value)) return null;
  for (const s of w.slips ?? []) if (s.test(f, c)) return s.say;
  if (!f.refs.length) return `${f.formula} has the numbers typed into it, so it will not follow if a number changes. Point it at the cells instead: ${model}. (Click each cell as you type the formula.)`;
  const m = modelInfo(w);
  if (w.fn) {
    const okFn = [w.fn, ...(w.fnAlso ?? [])];
    if (!f.top || !okFn.includes(f.top)) {
      const got = f.top ?? f.fns[0];
      if (!got && f.node?.t === "bin" && f.node.op === "+" && w.fn === "SUM") return `${f.formula} adds the cells one by one. It works, but it is slow and easy to miss one: use SUM, which adds a whole range at once: ${model}.`;
      if (!got) return `This one asks for ${w.fn}: ${model}.`;
      const what: Record<string, string> = { SUM: "adds them up", AVERAGE: "works out the average", COUNT: "counts the numbers", COUNTA: "counts the cells that are not empty", COUNTIF: "counts the cells that match", MAX: "finds the biggest", MIN: "finds the smallest" };
      return `${got} ${what[got] ?? "does something else"}, but this one asks for ${w.fn}, which ${what[w.fn] ?? "is the one wanted"}. Type ${model}.`;
    }
  }
  if (w.range && f.firstRange) {
    const want = parseRange(w.range)!;
    const got = f.firstRange.range;
    const g = f.firstRange;
    const colOf = (c0: number) => colName(c0);
    const whatCol = (c0: number) => w.rows?.colWhat?.[colOf(c0)];
    if (g.sheet && !w.range.includes("!")) return `${f.formula} looks on another sheet, ${g.sheet}. The cells it needs are on this sheet: ${model}.`;
    if (got.c0 !== want.c0 || got.c1 !== want.c1) {
      const gw = whatCol(got.c0);
      const ww = whatCol(want.c0);
      return `${g.text} is column ${colOf(got.c0)}${gw ? ` (${gw})` : ""}. The question is about column ${colOf(want.c0)}${ww ? ` (${ww})` : ""}: ${model}.`;
    }
    if (got.r0 !== want.r0 || got.r1 !== want.r1) {
      const head = w.rows?.head ?? 1;
      if (got.r0 < want.r0 && got.r0 + 1 <= head) return `${g.text} starts at row ${got.r0 + 1}, the heading. The heading is not a number to work with: start at row ${want.r0 + 1}, ${model}.`;
      if (got.r1 > want.r1 && w.rows?.total && got.r1 + 1 >= w.rows.total) return `${g.text} runs down to row ${got.r1 + 1}, which takes in the total in ${colOf(want.c0)}${w.rows.total}, so it is counted as well. Stop at row ${want.r1 + 1}: ${model}.`;
      if (got.r1 > want.r1) return `${g.text} runs past the last row, ${want.r1 + 1}. Stop at ${colOf(want.c0)}${want.r1 + 1}: ${model}.`;
      if (got.r1 < want.r1) return `${g.text} stops at row ${got.r1 + 1}, ${want.r1 - got.r1 === 1 ? "one row short" : `${want.r1 - got.r1} rows short`}: ${colOf(want.c0)}${want.r1 + 1}${w.rows?.last ? ` (${w.rows.last})` : ""} is left out. Make it ${colOf(want.c0)}${want.r0 + 1}:${colOf(want.c1)}${want.r1 + 1}: ${model}.`;
      if (got.r0 > want.r0) return `${g.text} starts at row ${got.r0 + 1}, so ${colOf(want.c0)}${want.r0 + 1}${w.rows?.first ? ` (${w.rows.first})` : ""} is left out. Start at row ${want.r0 + 1}: ${model}.`;
    }
  }
  /* the same cells, worked the wrong way round */
  if (sameSet(new Set([...f.cells].map(noDollar)), new Set([...m.cells].map(noDollar))) && typeof v === "number" && !near(v, w.value)) {
    if (near(v, -w.value) && w.value !== 0) return `${f.formula} is the wrong way round: it gives ${show(v)}, a minus number. Take away the other way: ${model}.`;
    if (w.value !== 0 && near(v, 1 / w.value)) return `${f.formula} is upside down: it gives ${show(v)}. Divide the other way: ${model}.`;
  }
  const okConsts = [...m.consts, ...(w.consts ?? [])];
  const strayConst = f.consts.find((k) => !okConsts.some((x) => Math.abs(x - k) < 1e-9));
  if (strayConst !== undefined && near(strayConst, w.value)) return `${f.formula} has the answer typed into it. Point it at the cells instead: ${model}.`;
  /* the cells it reads */
  const gotCells = new Set([...f.cells].map(noDollar));
  const wantCells = new Set([...m.cells].map(noDollar));
  if (!sameSet(gotCells, wantCells) && !(w.range && f.firstRange)) {
    const rowsOf = (s: Set<string>) => [...new Set([...s].map((x) => Number(x.replace(/^.*!/, "").replace(/[A-Z]+/, ""))))];
    const gr = rowsOf(gotCells);
    const wr = rowsOf(wantCells);
    if (gr.length === 1 && wr.length === 1 && gr[0] !== wr[0]) return `${f.formula} works with row ${gr[0]}'s numbers, but ${w.addr} is on row ${wr[0]}: use row ${wr[0]}'s cells, ${model}.`;
    const missing = [...wantCells].filter((x) => !gotCells.has(x));
    const extra = [...gotCells].filter((x) => !wantCells.has(x));
    if (missing.length && missing.length <= 3) return `${f.formula} does not use ${andList(missing)}${extra.length && extra.length <= 3 ? `, and uses ${andList(extra)} instead` : ""}. ${cap(where)} is worked out from ${andList([...wantCells].slice(0, 4))}${wantCells.size > 4 ? " and the rest" : ""}: ${model}.`;
    return `${f.formula} works with the wrong cells. Type ${model}.`;
  }
  if (w.dollar) {
    const d = w.dollar.replace(/\$/g, "");
    const r = f.refs.find((x) => noDollar(x.text) === d);
    if (r && !r.rowFixed) return `That gives the right answer in ${w.addr}, but ${d} has no $, so when you fill it down, ${d} moves down too (to ${d.replace(/\d+/, (n) => String(Number(n) + 1))}, which is empty) and the answers below go wrong. Make it $${d.replace(/\d+/, "")}$${d.replace(/[A-Z]+/, "")}: click in the formula on ${d} and press F4, or type the $ signs. ${model}.`;
  }
  const accepted = [model, ...(w.also ?? [])].map((x) => canon(x.startsWith("=") ? x : `=${x}`));
  const same = (x: string) => (w.dollar ? x : noDollar(x));
  if (accepted.map(same).includes(same(f.canon))) return near(v, w.value) ? null : `${cap(where)} gives ${typeof v === "number" ? show(v) : String(v)}; it should give ${show(w.value)}. Check the numbers in the cells it uses.`;
  if (typeof v !== "number" || !near(v, w.value)) return `${cap(where)} gives ${typeof v === "number" ? show(v) : `"${v ?? ""}"`}, but it should give ${show(w.value)}. Type ${model}.`;
  if (w.fn && f.top !== w.fn && !(w.fnAlso ?? []).includes(f.top ?? "")) return `This one asks for ${w.fn}: ${model}.`;
  if (strayConst !== undefined) return `${f.formula} has ${strayConst} typed into it. Work it out from the cells: ${model}.`;
  return null;
}

/* ── a step that writes formulas ───────────────────────────────────── */

export interface MathsSpec {
  path: string;
  start: WorkbookOut;
  formulas: FormulaWant[];
  /** Plain values the step also asks for (a number changed). */
  values?: Want[];
  /** Formulas that must still be there, as they were (a total): fix the cause, not the symptom. */
  keep?: { sheet: string; addr: string; where: string; value?: number; as?: "plain" | "money" | "percent" }[];
  /** Cells an earlier step of the lesson may already have changed. */
  allow?: string[];
  note?: string;
  /** Say what is still wrong even before anything is typed (for a later step that checks this work). */
  explain?: boolean;
}

/** Name the tab in messages when a change is on another sheet than the work. */
const otherTab = (stray: { sheet: string }[], spec: { formulas?: { sheet: string }[]; values?: { sheet: string }[]; sheet?: string }) => {
  const home = spec.formulas?.[0]?.sheet ?? spec.values?.[0]?.sheet ?? spec.sheet;
  return stray.some((s) => s.sheet !== home);
};

/** The answer went in the wrong cell: say where it went. */
function misplacedFormula(book: WorkbookOut, start: WorkbookOut, w: FormulaWant, stray: { sheet: string; addr: string }[]): string | null {
  const m = modelInfo(w);
  for (const s of stray) {
    const c = cellAt(sheetOf(book, s.sheet), s.addr);
    if (!c || c.raw === "") continue;
    const f = formulaInfo(c.formula);
    /* the same sum (same function over the same cells), or the very answer */
    const same = f && f.top === m.top && (sameSet(new Set([...f.cells].map(noDollar)), new Set([...m.cells].map(noDollar))) || (!!w.fn && f.top === w.fn));
    if (!same && !near(c.value, w.value)) continue;
    const back = cellAt(sheetOf(start, s.sheet), s.addr)?.raw;
    if (s.sheet !== w.sheet) return `That went in ${s.addr} on the ${s.sheet} tab, not ${w.sheet}. Press Ctrl+Z to take it out, click the ${w.sheet} tab at the bottom, then put it in ${w.addr}.`;
    return `That went in ${describe(start, s.sheet, s.addr)}. It belongs in ${w.where}. Press Ctrl+Z to take it out of ${s.addr}${back ? ` (it should say ${back})` : ""}, then click ${w.addr} and type it there.`;
  }
  return null;
}

/** Why a formula that should still be there is not, or null. */
export function keepReason(book: WorkbookOut, start: WorkbookOut, k: NonNullable<MathsSpec["keep"]>[number]): string | null {
  const was = cellAt(sheetOf(start, k.sheet), k.addr);
  const now = cellAt(sheetOf(book, k.sheet), k.addr);
  if (!was?.formula) return null;
  if (now?.formula && canon(now.formula) === canon(was.formula)) {
    if (k.value !== undefined && !near(now.value, k.value)) return null; // the caller says what is still wrong
    return null;
  }
  if (!now || now.raw === "") return `${cap(k.where)} is empty now: it held the formula ${was.formula}. Press Ctrl+Z to put it back.`;
  return `You typed over ${k.where}. It was a formula, ${was.formula}, and it was adding up correctly: the trouble was a wrong number in the list, not the total. Typing the right total in only hides it, and it will be wrong again the next time a number changes. Press Ctrl+Z to put the formula back, then fix the number that is wrong.`;
}

/**
 * Passes once every wanted formula is right (and every wanted value), the
 * kept formulas are still there, and nothing else changed. A wanted cell
 * that has been typed in but is wrong fails with its reason; before that,
 * pending, with a nudge when some are done.
 */
export function mathsStep(spec: MathsSpec) {
  const fileName = spec.path.split("/").pop()!;
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending(`Open ${baseName(fileName)} first: it is in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`);
    const edits = of(ctx, "cellEdited").filter((e) => !e.windowId || e.windowId === book.windowId);
    const touched = (sheet: string, a: string) => edits.some((e) => e.sheet === sheet && e.addr === a);
    const values = spec.values ?? [];
    const allowed = [...spec.formulas.map((w) => `${w.sheet}!${w.addr}`), ...values.map((w) => `${w.sheet}!${w.addr}`), ...(spec.allow ?? [])];
    const stray = changedCells(book, spec.start, allowed);
    for (const k of spec.keep ?? []) {
      const r = keepReason(book, spec.start, k);
      if (r) return fail(r);
    }
    const fr = spec.formulas.map((w) => formulaReason(cellAt(sheetOf(book, w.sheet), w.addr), w));
    const vr = values.map((w) => wantReason(book, w));
    if (fr.every((r) => r === null) && vr.every((r) => r === null)) {
      if (stray.length) {
        const filled = stray.filter((s) => cellAt(sheetOf(book, s.sheet), s.addr)?.formula);
        if (filled.length && filled.length === stray.length && edits.some((e) => e.via === "fill")) return fail(`${andList(filled.map((s) => s.addr))} ${filled.length > 1 ? "have" : "has"} a formula too now. Only ${andList(spec.formulas.map((w) => w.addr))} ${spec.formulas.length > 1 ? "were" : "was"} asked for: select the extra ${filled.length > 1 ? "cells" : "cell"} and press Delete.`);
        return fail(strayReason(book, spec.start, stray, otherTab(stray, spec)));
      }
      return pass(spec.note);
    }
    for (let i = 0; i < values.length; i++) if (vr[i] !== null && touched(values[i].sheet, values[i].addr)) return fail(vr[i]!);
    for (let i = 0; i < spec.formulas.length; i++) {
      const w = spec.formulas[i];
      if (fr[i] === null) continue;
      if (touched(w.sheet, w.addr)) return fail(fr[i]!);
      const moved = misplacedFormula(book, spec.start, w, stray);
      if (moved) return fail(moved);
    }
    if (stray.length && edits.length) return fail(strayReason(book, spec.start, stray, otherTab(stray, spec)));
    const done = [...spec.formulas.filter((_, i) => fr[i] === null).map((w) => w.addr), ...values.filter((_, i) => vr[i] === null).map((w) => w.addr)];
    const left = [...spec.formulas.filter((_, i) => fr[i] !== null).map((w) => w.where), ...values.filter((_, i) => vr[i] !== null).map((w) => w.where)];
    if (done.length && edits.length) return pending(`${andList(done)} ${done.length > 1 ? "are" : "is"} right. Now ${andList(left)}.`);
    /* asked from a later step (a save): say what is still wrong */
    if (spec.explain) return pending([...fr, ...vr].find((r) => r !== null) ?? undefined);
    return pending();
  };
}

/* ── filling a formula down ────────────────────────────────────────── */

export interface FillSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  /** The first cell's formula, as it must be: "=E2*F2". */
  model: string;
  /** Other ways of writing the first one that count as right. */
  also?: string[];
  col: string;
  /** First and last row to fill. */
  from: number;
  to: number;
  /** The answer each row must give, by row. */
  values: Record<number, number>;
  as?: "plain" | "money" | "percent";
  /** A cell every row must keep fixed with $ ("K1"). */
  dollar?: string;
  /** What the last row is ("order 4410"), for messages. */
  lastWhat: string;
  /** Cells an earlier step may already have changed. */
  allow?: string[];
  note?: string;
}

/** "Copy the formula in COL{from} down to row TO." Every row its own answer. */
export function fillStep(spec: FillSpec) {
  const rows = Array.from({ length: spec.to - spec.from + 1 }, (_, i) => spec.from + i);
  const own = rows.map((r) => `${spec.sheet}!${spec.col}${r}`);
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending();
    const sh = sheetOf(book, spec.sheet);
    const edits = of(ctx, "cellEdited").filter((e) => e.windowId === book.windowId || !e.windowId);
    const filled = of(ctx, "rangeFilled");
    const first = cellAt(sh, `${spec.col}${spec.from}`);
    const firstInfo = formulaInfo(first?.formula);
    const stray = changedCells(book, spec.start, [...own, ...(spec.allow ?? [])]);
    /* gone past the end of the list */
    const over = stray.filter((s) => s.sheet === spec.sheet && s.addr.replace(/\d+/, "") === spec.col && Number(s.addr.replace(/[A-Z]+/, "")) > spec.to);
    if (over.length) {
      const n = over.length;
      return fail(`${andList(over.map((s) => s.addr))} ${n > 1 ? "have" : "has"} a formula now, but there ${n > 1 ? "are no orders on those rows" : "is no order on that row"}, so ${n > 1 ? "they show" : "it shows"} 0. The list ends at row ${spec.to}, ${spec.lastWhat}. Select ${n > 1 ? `${over[0].addr} to ${over[n - 1].addr}` : over[0].addr} and press Delete.`);
    }
    if (stray.length && (edits.length || filled.length)) return fail(strayReason(book, spec.start, stray, otherTab(stray, { sheet: spec.sheet })));
    /* each row's formula */
    const bad: number[] = [];
    const empty: number[] = [];
    let drift: { r: number; f: string } | null = null;
    for (const r of rows) {
      const c = cellAt(sh, `${spec.col}${r}`);
      if (!c || c.raw === "") {
        empty.push(r);
        continue;
      }
      const got = c.formula ? canon(c.formula) : "";
      const ok = [spec.model, ...(spec.also ?? [])].some((m) => {
        const want = canon(shiftFormula(m, r - spec.from, 0));
        return spec.dollar ? got === want || got.replace(/\$([A-Z]+)(\d)/g, "$1$2") === want.replace(/\$([A-Z]+)(\d)/g, "$1$2") : got.replace(/\$/g, "") === want.replace(/\$/g, "");
      });
      if (ok && near(c.value, spec.values[r])) continue;
      if (!c.formula) {
        bad.push(r);
        continue;
      }
      if (spec.dollar && !drift) {
        const d = spec.dollar;
        const info = formulaInfo(c.formula)!;
        const moved = info.refs.find((x) => x.text.replace(/\$/g, "").replace(/\d+/, "") === d.replace(/\d+/, "") && x.text.replace(/\$/g, "") !== d);
        if (moved) drift = { r, f: c.formula };
      }
      bad.push(r);
    }
    if (!firstInfo) return pending();
    if (drift) {
      const d = spec.dollar!;
      return fail(`The answers drift: ${spec.col}${drift.r} says ${drift.f}, so it looks at ${drift.f.match(new RegExp(`\\$?${d.replace(/\d+/, "")}\\$?\\d+`))?.[0] ?? "the wrong cell"} instead of ${d}. Filling down moves every cell in a formula down a row, unless it has a $. Press Ctrl+Z, change ${spec.col}${spec.from} to ${spec.model} (F4 puts the $ signs in), then fill it down again.`);
    }
    const typed = bad.filter((r) => !cellAt(sh, `${spec.col}${r}`)?.formula);
    if (typed.length) return fail(`${andList(typed.map((r) => `${spec.col}${r}`))} ${typed.length > 1 ? "have numbers" : "has a number"} typed in, not a formula. Fill the formula down from ${spec.col}${spec.from} instead, so every row works out its own answer.`);
    if (bad.length) {
      const r = bad[0];
      const c = cellAt(sh, `${spec.col}${r}`)!;
      return fail(`${spec.col}${r} says ${c.formula}, but it should be ${shiftFormula(spec.model, r - spec.from, 0)}. Check ${spec.col}${spec.from} first (it should be ${spec.model}), then fill it down again.`);
    }
    if (empty.length === rows.length - 1 && empty[0] === spec.from + 1) return filled.length || edits.length > 1 ? pending(`${spec.col}${spec.from} is ready. Now fill it down to row ${spec.to}.`) : pending();
    if (empty.length) {
      const typedSome = edits.some((e) => e.via !== "fill" && rows.includes(Number(e.addr.replace(/[A-Z]+/, ""))) && Number(e.addr.replace(/[A-Z]+/, "")) !== spec.from);
      if (filled.length || typedSome) return fail(`${andList(empty.map((r) => `${spec.col}${r}`))} ${empty.length > 1 ? "are" : "is"} still empty: the fill stopped short. Drag the small square at the corner of ${spec.col}${spec.from} down to row ${spec.to}, ${spec.lastWhat}, or double-click it.`);
      return pending();
    }
    if (!filled.length && edits.filter((e) => rows.includes(Number(e.addr.replace(/[A-Z]+/, "")))).length > 2) return pass(`Right on every row. Next time, fill it down: one drag instead of ${rows.length} formulas.`);
    return pass(spec.note);
  };
}

/* ── showing a number as a percentage ──────────────────────────────── */

/** "Show it as a percentage": the formula still there, the cell formatted with %. */
export function percentStep(path: string, start: WorkbookOut, w: FormulaWant) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const c = cellAt(sheetOf(book, w.sheet), w.addr);
    const r = formulaReason(c, w);
    if (r) return fail(r);
    const stray = changedCells(book, start, [`${w.sheet}!${w.addr}`]);
    if (stray.length) return fail(strayReason(book, start, stray));
    if (/%/.test(c!.format)) return pass();
    const fmts = of(ctx, "formatApplied");
    const last = fmts[fmts.length - 1];
    if (last && /currency|accounting|£/i.test(`${last.what} ${c!.format}`)) return fail(`That shows it as money, ${c!.text}. This one is a share of the order: press Ctrl+Z, then the % button instead.`);
    if (last) return fail(`${w.addr} shows ${c!.text}. Press the % button, in the Number group on the Home tab, to show it as a percentage.`);
    return pending();
  };
}

/* ── a step that ends with Ctrl+S ──────────────────────────────────── */

/** The step's own check, and then the file saved where it lives with that work in it. */
export function savedStep(inner: (ctx: StepCtx) => CheckResult, path: string, what: string) {
  const folder = path.split("/").slice(0, -1).join("/");
  const name = path.split("/").pop()!;
  return (ctx: StepCtx): CheckResult => {
    const r = inner(ctx);
    const s = saveReason(ctx, { folder, name, via: "save", what });
    if (s.reason) return fail(s.reason);
    if (r.status !== "pass") return r.status === "fail" ? r : s.ok ? pending(`Saved, but not everything is right yet. ${r.nudge ?? "Check the sheet again."}`) : r;
    if (!s.ok) return pending("Right. Now save it: press Ctrl+S.");
    /* the file on disk must have the work in it (saved after the last change) */
    const disk = diskBook(ctx.fs, path);
    const fake = { ...ctx, book: () => (disk ? { ...disk, windowId: "disk", path, name, dirty: false, format: "xlsx" as const, protectedView: false, selection: null, editing: null } : null) };
    const d = inner(fake as StepCtx);
    if (d.status !== "pass") return pending("It was saved before the last change went in. Press Ctrl+S again.");
    return pass(r.status === "pass" ? r.note : undefined);
  };
}

/** A cell's column letters and row ("H12" -> ["H", 12]). */
export const splitAddr = (a: string): [string, number] => [a.replace(/\d+/g, ""), Number(a.replace(/[A-Z$]+/gi, ""))];
export { colIndex };
