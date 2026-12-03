/* Part 2 Do-it checks: shared pieces for real work in the practice Excel,
 * judged strictly (docs/desk-ready/v2-module-spec.md section 6).
 *
 * Pure functions of what the simulator reports: the events since the step
 * began (StepCtx.raw, every field kept), the workbook as Excel has it now
 * (StepCtx.book) and the files on disk (StepCtx.fs). Never the page.
 *
 * The rules:
 *   - The right cell on the right sheet, holding exactly the asked-for value
 *     of the asked-for kind: a number must be a real number and a date a
 *     real date, not text that looks like one. When it is text, say so
 *     kindly, and say exactly what made it text.
 *   - Words exactly as asked: capitals, spaces and spelling (a heading that
 *     is nearly right is not right). Say precisely what differs.
 *   - Nothing else in the list changed by accident (a value typed into the
 *     neighbouring cell is found and named).
 *   - The asked-for method, where the method is the lesson (F2, Undo, Save).
 *   - The exact file name in the exact folder. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import type { Win11Event } from "../win11/types";
import type { WorkbookView } from "../win11/excel/state";
import type { CellOut, SheetOut, WorkbookOut } from "../win11/excel/workbook";
import { workbookOut } from "../win11/excel/workbook";
import { readWorkbook } from "../win11/excel/file";
import { serialFromYmd, ymdFromSerial } from "../win11/excel/values";
import { findByPath, type SimFs } from "../win11/fs";
import { andList } from "./m1Checks";

/* ── reading the events ────────────────────────────────────────────── */

export type Ev = Win11Event;
type Of<T extends Ev["type"]> = Extract<Ev, { type: T }>;
export const evs = (ctx: StepCtx): Ev[] => (ctx.raw ?? []) as unknown as Ev[];
export const of = <T extends Ev["type"]>(ctx: StepCtx, type: T): Of<T>[] => evs(ctx).filter((e) => e.type === type) as Of<T>[];
export type Edit = Of<"cellEdited">;

/** The day the stories happen on: Monday 30 November 2026. */
export const STORY_DAY = serialFromYmd(2026, 11, 30);

/** "Documents/Stock" -> "Documents > Stock". */
export const nice = (path: string) => path.split("/").join(" > ");
export const baseName = (n: string) => n.replace(/\.[a-z0-9]{1,5}$/i, "");
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ── workbooks ─────────────────────────────────────────────────────── */

/** A workbook as it is saved on disk (not the open window), or null. */
export function diskBook(fs: SimFs | unknown, path: string): WorkbookOut | null {
  if (!fs) return null;
  const n = findByPath(fs as SimFs, path);
  if (!n || n.kind !== "file") return null;
  const { wb } = readWorkbook(n.name, n.content, STORY_DAY);
  return workbookOut(wb, STORY_DAY);
}

export function sheetOf(book: WorkbookOut | WorkbookView | null | undefined, name: string): SheetOut | undefined {
  return book?.sheets.find((s) => s.name === name);
}

export const cellAt = (sh: SheetOut | undefined, addr: string): CellOut | undefined => sh?.cells[addr];

/** The open workbook for a path, if Excel has it open. */
export function openBook(ctx: StepCtx, path: string): WorkbookView | null {
  const b = ctx.book?.(path) ?? null;
  return b && b.windowId ? b : null;
}

/** What a cell holds, as a learner would read it: its formula-bar text. */
export const shown = (c: CellOut | undefined) => (c ? c.raw : "");

/* ── kind and exact value ──────────────────────────────────────────── */

const WORD_NUMBERS = /\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b/i;

/** Why a cell does not hold the number `want`, or null when it does.
 *  `where` names the cell for the learner: "B6 (the salt's Boxes)". */
export function numberReason(c: CellOut | undefined, want: number, where: string): string | null {
  const raw = c?.raw ?? "";
  if (!c || c.value === null || raw === "") return `${cap(where)} is empty. Type ${want} in it.`;
  // Excel keeps a cell's date look after a date was typed in it, so the
  // right number typed over it still shows as a date (40 shows 08/02/1900).
  if (typeof c.value === "number" && !c.formula && isDateFormat(c.format) && c.value === want) return `${cap(where)} has the right number, ${want}, but Excel shows it as a date, ${c.text}, because a date was typed there first and the cell kept that look. Put the cell back to plain: click it, then on the Home tab choose Clear, Clear All, and type ${want} again. (Or press Ctrl+Z until the date has gone.)`;
  if (typeof c.value === "number" && !c.formula && isDateFormat(c.format)) return `${cap(where)} holds a date, ${c.text}, but it wants a number: ${want}. The heading says what goes under it.`;
  if (typeof c.value === "number" && !c.formula) {
    if (c.value === want) return null;
    if (c.value === want * 10 || c.value === want * 100) return `${cap(where)} says ${c.text}: there is an extra 0. It should be ${want}.`;
    if (want === c.value * 10) return `${cap(where)} says ${c.text}: a 0 is missing. It should be ${want}.`;
    return `${cap(where)} says ${c.text}. It should be ${want}.`;
  }
  if (c.formula) return `${cap(where)} holds a formula, ${raw}. Type just the number ${want}.`;
  const t = String(c.value);
  const why = textNumberWhy(raw, t);
  return `${cap(where)} says ${t.trim() ? `"${t}"` : "nothing you can see"}, which Excel keeps as text, so it cannot be added up or sorted as a number. ${why} Type just ${want}.`;
}

/** What made a number-like entry text, in plain words. */
export function textNumberWhy(raw: string, t: string): string {
  if (raw.startsWith("'")) return "The apostrophe ' at the start tells Excel to keep it as text.";
  if (/^\s+$/.test(t)) return "There is only a space in it.";
  if (/^\d+\s+\d+$/.test(t.trim())) return "There is a space in the middle of the number.";
  if (/^\d+\.$/.test(t.trim())) return "There is a full stop at the end.";
  if (/^[0-9lIoO]+$/.test(t.trim()) && /[lIoO]/.test(t)) return /[lI]/.test(t) ? "There is a letter l in place of a 1." : "There is a letter O in place of a 0.";
  if (WORD_NUMBERS.test(t)) return "Excel cannot add up words: numbers go in as figures.";
  if (/\d/.test(t) && /[a-z]/i.test(t)) return "It has words in it. The heading already says what the number counts.";
  return "It is not a number.";
}

const pad2 = (n: number) => String(n).padStart(2, "0");
export const ukDate = (y: number, m: number, d: number) => `${pad2(d)}/${pad2(m)}/${y}`;
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function isDateFormat(f: string) { return DATE_FMT(f); }
const DATE_FMT = (f: string) => /d|y/i.test(f) && !/general|0\.0|#/i.test(f.replace(/\[.*?\]/g, ""));

/** Why a cell does not hold the real date y-m-d, or null when it does. */
export function dateReason(c: CellOut | undefined, ymd: [number, number, number], where: string): string | null {
  const [y, m, d] = ymd;
  const want = ukDate(y, m, d);
  const raw = c?.raw ?? "";
  if (!c || c.value === null || raw === "") return `${cap(where)} is empty. Type the date, ${want}.`;
  if (typeof c.value === "number" && isDateFormat(c.format)) {
    const got = ymdFromSerial(c.value);
    if (got.y === y && got.m === m && got.d === d) return null;
    if (got.y === y && got.m === d && got.d === m) return `${cap(where)} reads as ${got.d} ${MONTH[got.m - 1]}, because you put the month first, the American way. In the UK the day goes first: ${want}.`;
    return `${cap(where)} says ${c.text}, but the date is ${want} (${d} ${MONTH[m - 1]} ${y}).`;
  }
  if (typeof c.value === "number") return `${cap(where)} holds the number ${c.text}, not a date. Type the date, day first: ${want}.`;
  const t = String(c.value).trim();
  if (raw.startsWith("'")) return `${cap(where)} is text, not a date: the apostrophe ' at the start tells Excel to keep it as text, so it will not sort with the other dates. Type ${want} with no apostrophe.`;
  const us = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/.exec(t);
  if (us && Number(us[2]) > 12 && Number(us[1]) <= 12) return `Excel could not read ${t} as a date, because there is no month ${Number(us[2])}: the month went first, the American way. In the UK the day goes first: ${want}.`;
  if (us) return `Excel could not read ${t} as a date, so it is kept as text. Type it day first, then month, then year: ${want}.`;
  if (/\d(st|nd|rd|th)\b/i.test(t)) return `${cap(where)} says "${t}". Excel keeps that as text, because of the ${/\d(st|nd|rd|th)/i.exec(t)![1]} after the number, so it will not sort with the other dates. Type ${want}.`;
  return `${cap(where)} says "${t}", which Excel keeps as text, not a date, so it will not sort with the other dates. Type it day first with slashes: ${want}.`;
}

/** The first letter whose capital is wrong: "The W should be a small w." */
export function caseNote(got: string, want: string): string | null {
  if (got === want || got.toLowerCase() !== want.toLowerCase()) return null;
  for (let i = 0; i < want.length; i++) {
    if (got[i] === want[i]) continue;
    return want[i] === want[i].toUpperCase() ? `The ${got[i]} should be a capital ${want[i]}.` : `The ${got[i]} should be a small ${want[i]}.`;
  }
  return null;
}

/** Why a cell does not hold exactly the words `want`, or null when it does. */
export function textReason(c: CellOut | undefined, want: string, where: string): string | null {
  const raw = c?.raw ?? "";
  if (!c || c.value === null || raw === "") return `${cap(where)} is empty. Type ${want} in it.`;
  const got = typeof c.value === "string" ? c.value : c.text;
  if (got === want) return null;
  if (got.trim() === want) return `There is a space ${got.startsWith(" ") ? "at the start" : "at the end"} of ${where}. You cannot see it, but Excel can, and a sort or a filter treats it as different. Click it, press F2, take the space out, then press Enter.`;
  if (got.replace(/\s+/g, " ").trim() === want) return `There are two spaces together in ${where}. Use one space between words.`;
  const cn = caseNote(got.trim(), want);
  if (cn) return `${cap(where)} says "${got.trim()}". ${cn} It should say ${want}, exactly like that.`;
  if (near(got.trim().toLowerCase(), want.toLowerCase())) return `${cap(where)} says "${got.trim()}". Check the spelling: it should say ${want}.`;
  return `${cap(where)} says "${got.trim()}". It should say ${want}.`;
}

/** Two words a slip apart (one letter added, dropped, changed or swapped). */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 2) return false;
  const dp: number[][] = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
    }
  return dp[a.length][b.length] <= 2;
}

/* ── one cell, wanted ──────────────────────────────────────────────── */

export type Want =
  | { sheet: string; addr: string; kind: "number"; value: number; where: string }
  | { sheet: string; addr: string; kind: "text"; value: string; where: string }
  | { sheet: string; addr: string; kind: "date"; value: [number, number, number]; where: string }
  | { sheet: string; addr: string; kind: "empty"; where: string };

export function wantReason(book: WorkbookOut | null | undefined, w: Want): string | null {
  const c = cellAt(sheetOf(book, w.sheet), w.addr);
  if (w.kind === "number") return numberReason(c, w.value, w.where);
  if (w.kind === "date") return dateReason(c, w.value, w.where);
  if (w.kind === "text") return textReason(c, w.value, w.where);
  if (!c || c.raw === "") return null;
  if (typeof c.value === "string" && c.value.trim() === "") return `There is a space in ${w.where} now. You cannot see it, but Excel can: it counts as something in the cell. Click it and press Delete.`;
  return `${cap(w.where)} still says ${c.text}. Click it and press Delete.`;
}

/** Cells (on any sheet) that now differ from how the step began, apart
 *  from the ones the step asks for. Each as "Sheet!A1". */
export function changedCells(now: WorkbookOut | null | undefined, start: WorkbookOut, allowed: string[]): { sheet: string; addr: string }[] {
  if (!now) return [];
  const ok = new Set(allowed);
  const out: { sheet: string; addr: string }[] = [];
  for (const sh of now.sheets) {
    const was = start.sheets.find((s) => s.name === sh.name);
    if (!was) continue;
    const keys = new Set([...Object.keys(sh.cells), ...Object.keys(was.cells)]);
    for (const k of keys) {
      if (ok.has(`${sh.name}!${k}`)) continue;
      if ((sh.cells[k]?.raw ?? "") !== (was.cells[k]?.raw ?? "")) out.push({ sheet: sh.name, addr: k });
    }
  }
  return out;
}

/** "C6 (the Location for Salt 25kg)": a cell named by its heading and its row's first cell. */
export function describe(start: WorkbookOut, sheet: string, addr: string): string {
  const sh = sheetOf(start, sheet);
  const col = addr.replace(/\d+/g, "");
  const row = addr.replace(/[A-Z]+/g, "");
  const head = sh?.cells[`${col}1`]?.raw;
  // The row named by its first cell that is a word, not a date or a number.
  const name = ["A", "B", "C"].map((c) => sh?.cells[`${c}${row}`]?.raw ?? "").find((t) => t && !/^[\d']/.test(t));
  if (row === "1") return `${addr} (the heading of column ${col})`;
  if (head && name && col !== "A") return `${addr} (the ${head} for ${name})`;
  if (head) return `${addr} (in the ${head} column)`;
  return addr;
}

/** Why a stray change is wrong, naming it and how to put it back. */
export function strayReason(now: WorkbookOut, start: WorkbookOut, stray: { sheet: string; addr: string }[], multiSheet = false): string {
  const s = stray[0];
  const c = cellAt(sheetOf(now, s.sheet), s.addr);
  const was = cellAt(sheetOf(start, s.sheet), s.addr);
  const tab = multiSheet ? ` on the ${s.sheet} tab` : "";
  const what = c?.raw ? `it now says ${c.raw}` : "it is empty now";
  const back = was?.raw ? `type ${was.raw} back in` : "press Delete to empty it";
  return `You also changed ${describe(start, s.sheet, s.addr)}${tab}: ${what}. Only the cell${stray.length > 1 ? "s" : ""} asked for should change. Press Ctrl+Z to undo it, or click it and ${back}.`;
}

/**
 * A wanted cell is wrong, and the value it should hold went into another
 * cell (the neighbouring cell, the next row): say where it went.
 */
export function misplacedReason(now: WorkbookOut, start: WorkbookOut, w: Want, stray: { sheet: string; addr: string }[], multiSheet = false): string | null {
  if (w.kind === "empty") return null;
  const target = w.kind === "date" ? null : String(w.value).toLowerCase();
  for (const s of stray) {
    const c = cellAt(sheetOf(now, s.sheet), s.addr);
    if (!c) continue;
    const hit = target !== null ? String(c.value ?? "").trim().toLowerCase() === target || c.raw.trim().toLowerCase().startsWith(target) : w.kind === "date" && typeof c.value === "number" && /d|y/.test(c.format);
    if (!hit) continue;
    const tab = s.sheet !== w.sheet ? ` on the ${s.sheet} tab, not ${w.sheet}` : multiSheet ? ` on the ${s.sheet} tab` : "";
    const back = cellAt(sheetOf(start, s.sheet), s.addr)?.raw;
    return `That went in ${describe(start, s.sheet, s.addr)}${tab}. It belongs in ${w.where}. Press Ctrl+Z to take it out of ${s.addr}${back ? ` (it should say ${back})` : ""}, then click ${w.addr}${s.sheet !== w.sheet ? ` on the ${w.sheet} tab` : ""} and type it there.`;
  }
  return null;
}

/* ── a step that changes cells ─────────────────────────────────────── */

export interface CellsSpec {
  /** The workbook's path; the check reads Excel's open window of it. */
  path: string;
  /** The workbook as the step begins. */
  start: WorkbookOut;
  wants: Want[];
  /** How a wanted cell must be changed, where the method is the lesson. */
  method?: { addr: string; how: "edit"; refuse: string };
  /** Other cells ("Sheet1!B3") the lesson may already have changed. */
  allow?: string[];
  /** Several sheets in play: name the tab in every message. */
  multiSheet?: boolean;
  /** Said when every cell is right. */
  note?: string;
}

/**
 * Passes once every wanted cell holds exactly what is asked, nothing else
 * has changed, and (where asked) the method was the lesson's. A wanted cell
 * that has been typed in but is wrong fails with the reason; before that,
 * pending, with a nudge when some are done.
 */
export function cellsStep(spec: CellsSpec) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending(`Open ${baseName(spec.path.split("/").pop()!)} first: it is in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`);
    const edits = of(ctx, "cellEdited").filter((e) => !e.windowId || e.windowId === book.windowId);
    const allowed = [...spec.wants.map((w) => `${w.sheet}!${w.addr}`), ...(spec.allow ?? [])];
    const stray = changedCells(book, spec.start, allowed);
    const reasons = spec.wants.map((w) => wantReason(book, w));
    const touched = (w: Want) => edits.some((e) => e.sheet === w.sheet && e.addr === w.addr);
    if (reasons.every((r) => r === null)) {
      if (stray.length) return fail(strayReason(book, spec.start, stray, spec.multiSheet));
      if (spec.method) {
        const m = spec.method;
        const last = edits.filter((e) => e.addr === m.addr).pop();
        if (last && last.how === "typed") return fail(m.refuse);
      }
      return pass(spec.note);
    }
    for (let i = 0; i < spec.wants.length; i++) {
      const w = spec.wants[i];
      if (reasons[i] === null) continue;
      const moved = misplacedReason(book, spec.start, w, stray, spec.multiSheet);
      if (moved) return fail(moved);
      if (touched(w)) return fail(reasons[i]!);
    }
    if (stray.length && edits.length) return fail(strayReason(book, spec.start, stray, spec.multiSheet));
    const done = spec.wants.filter((_, i) => reasons[i] === null);
    if (done.length) return pending(`${andList(done.map((w) => w.addr))} ${done.length > 1 ? "are" : "is"} right. Now ${andList(spec.wants.filter((_, i) => reasons[i] !== null).map((w) => w.where))}.`);
    return pending();
  };
}

/* ── saving ────────────────────────────────────────────────────────── */

export interface SaveSpec {
  folder: string;
  /** With its ending: "Stock count 30-11-2026.xlsx". */
  name: string;
  via: "save" | "saveAs";
  /** What it is, for messages: "the team's stock list". */
  what: string;
}

/** Why the saves in this step are not the asked-for one, or null when the right save happened. */
export function saveReason(ctx: StepCtx, spec: SaveSpec): { ok: boolean; reason: string | null } {
  const saves = of(ctx, "workbookSaved");
  if (!saves.length) return { ok: false, reason: null };
  const want = baseName(spec.name);
  for (let i = saves.length - 1; i >= 0; i--) {
    const s = saves[i];
    if (s.folder === spec.folder && s.name === spec.name && (spec.via === "saveAs" || s.via === "save")) return { ok: true, reason: null };
  }
  const s = saves[saves.length - 1];
  const got = baseName(s.name);
  if (spec.via === "save" && s.via === "saveAs" && s.path !== `${spec.folder}/${spec.name}`) return { ok: false, reason: `That made a new file, ${s.name} in ${nice(s.folder)}, and ${spec.what} still has the old numbers. Save updates the file where it already lives: close this copy, open ${want} from ${nice(spec.folder)}, make the change again and press Ctrl+S.` };
  if (s.format === "csv") return { ok: false, reason: `That was saved as a CSV file, which keeps only the words and numbers of one sheet. In the Save As box, set Save as type to Excel Workbook, then save it again.` };
  if (got !== want) {
    const cn = caseNote(got, want);
    if (cn) return { ok: false, reason: `It was saved as ${got}. ${cn} File names show exactly as typed, so save it again as ${want}.` };
    if (got.replace(/\s+/g, " ").trim() === want) return { ok: false, reason: `It was saved as "${s.name}", with a space too many. Save it again as ${want}.` };
    const dateGot = /(\d{1,2})[-./](\d{1,2})[-./](\d{2,4})/.exec(got);
    const dateWant = /(\d{2})-(\d{2})-(\d{4})/.exec(want);
    if (dateGot && dateWant && got.replace(dateGot[0], "") === want.replace(dateWant[0], "")) return { ok: false, reason: `The date in the name is ${dateGot[0]}. Write it the way the team does, day-month-year with dashes and the whole year: ${dateWant[0]}. Save it again as ${want}.` };
    return { ok: false, reason: `It was saved as ${got}. It should be called ${want}, exactly, so the team can find it. Press F12 (Save As) and save it again with that name.` };
  }
  if (s.folder !== spec.folder) return { ok: false, reason: `${s.name} went into ${nice(s.folder) || "another place"}. It belongs in ${nice(spec.folder)}: press F12 (Save As), open ${spec.folder.split("/").join(", then ")}, then press Save.` };
  return { ok: false, reason: null };
}
