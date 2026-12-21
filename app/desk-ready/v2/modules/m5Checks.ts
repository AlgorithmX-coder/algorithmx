/* Module 5 Do-it checks: putting business data into the practice Excel,
 * judged strictly. Pure functions of the events since the step began, the
 * workbook as Excel has it now and the files on disk (xlChecks.ts says how).
 * Unit-tested in m5Checks.test.ts against the real practice Excel, with the
 * careless tester's attempts each refused for a named reason. */

import { type CheckResult, type StepCtx, fail, pass, pending, quiet } from "../shell/sim";
import type { SheetOut, WorkbookOut } from "../win11/excel/workbook";
import type { SendPreview } from "../win11/types";
import { asSent, composeStep, heldSay, sentReason, type ComposeSpec, type Sent } from "./m1Checks";
import { baseName, cellAt, changedCells, diskBook, evs, nice, of, openBook, saveReason, sheetOf, strayReason, wantReason, type Want } from "./xlChecks";

/* ── a list of records, one row each ───────────────────────────────── */

export interface Col {
  col: string;
  head: string;
  kind: "text" | "number" | "date";
}
/** One record: a value per column (dates as [y, m, d]). */
export type Rec = (string | number | [number, number, number])[];

export interface RowsSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  cols: Col[];
  /** Which column tells the records apart (the delivery note number). */
  key: number;
  records: Rec[];
  /** The rows the records go on, in any order ([3, 4]). */
  rows: number[];
  /** Rows filled by an earlier step, left alone. */
  keep?: number[];
}

const rowText = (sh: SheetOut | undefined, r: number, cols: Col[]) => cols.map((c) => cellAt(sh, `${c.col}${r}`)?.raw ?? "").join(" ").trim();
const keyOf = (rec: Rec, i: number) => String(rec[i]);
const want = (spec: RowsSpec, rec: Rec, r: number): Want[] =>
  spec.cols.map((c, i) => {
    const where = `${c.col}${r} (${c.head})`;
    const v = rec[i];
    if (c.kind === "date") return { sheet: spec.sheet, addr: `${c.col}${r}`, kind: "date", value: v as [number, number, number], where };
    if (c.kind === "number") return { sheet: spec.sheet, addr: `${c.col}${r}`, kind: "number", value: v as number, where };
    return { sheet: spec.sheet, addr: `${c.col}${r}`, kind: "text", value: v as string, where };
  });

/** Why the records are not each on their own row, exactly; null when they are. Also says when nothing has been typed yet. */
export function rowsReason(book: WorkbookOut | null, spec: RowsSpec, touched: (r: number) => boolean): { reason: string | null; final: boolean } {
  const sh = sheetOf(book, spec.sheet);
  const keyCol = spec.cols[spec.key];
  const keys = spec.records.map((r) => keyOf(r, spec.key));
  // Two records squashed into one row (or one cell).
  for (let r = 2; r <= 40; r++) {
    const t = rowText(sh, r, spec.cols).toLowerCase();
    const hits = keys.filter((k) => t.includes(k.toLowerCase()));
    if (hits.length > 1) return { reason: `Row ${r} has two deliveries in it: ${hits.join(" and ")}. One row is one delivery: give each its own row, and put just one thing in each cell.`, final: true };
  }
  const found: number[] = [];
  for (const rec of spec.records) {
    const k = keyOf(rec, spec.key);
    let at = -1;
    for (let r = 2; r <= 40; r++) if ((cellAt(sh, `${keyCol.col}${r}`)?.raw ?? "").trim().toLowerCase() === k.toLowerCase()) at = r;
    if (at < 0) {
      // Typed somewhere, but not under its heading.
      for (let r = 2; r <= 40; r++)
        for (const c of spec.cols) {
          if (c === keyCol) continue;
          if ((cellAt(sh, `${c.col}${r}`)?.raw ?? "").trim().toLowerCase() === k.toLowerCase()) return { reason: `${k} is in ${c.col}${r}, under ${c.head}. It is the ${keyCol.head.toLowerCase()}, so it belongs in column ${keyCol.col}, under ${keyCol.head}. Each detail goes under its own heading.`, final: true };
        }
      continue;
    }
    if (!spec.rows.includes(at)) {
      const free = spec.rows.filter((r) => !found.includes(r));
      if (at > Math.max(...spec.rows)) return { reason: `${k} is on row ${at}, leaving an empty row above it. Keep the list with no gaps: it goes on row ${free[0] ?? spec.rows[0]}. Select row ${at}'s cells, cut them (Ctrl+X) and paste them (Ctrl+V) in row ${free[0] ?? spec.rows[0]}, or type it again there and delete row ${at}.`, final: true };
      if (spec.keep?.includes(at)) return { reason: `${k} went over row ${at}, which already held a delivery. Press Ctrl+Z until that delivery is back, then put ${k} on row ${free[0] ?? spec.rows[0]}, the next empty row.`, final: true };
      return { reason: `${k} is on row ${at}. It goes on row ${free[0] ?? spec.rows[0]}.`, final: true };
    }
    found.push(at);
    for (const w of want(spec, rec, at)) {
      const why = wantReason(book, w);
      if (why) return { reason: `${k}: ${why}`, final: touched(at) };
    }
  }
  if (found.length < spec.records.length) {
    const left = spec.records.filter((rec) => !found.some((r) => (cellAt(sh, `${keyCol.col}${r}`)?.raw ?? "").trim() === keyOf(rec, spec.key)));
    return { reason: found.length ? `Now ${left.map((rec) => keyOf(rec, spec.key)).join(" and ")}, on ${left.length > 1 ? "rows" : "row"} ${spec.rows.filter((r) => !found.includes(r)).join(" and ")}.` : null, final: false };
  }
  return { reason: null, final: true };
}

/** "Type these delivery notes in, one delivery on each row." */
export function rowsStep(spec: RowsSpec) {
  const allowed = [...spec.rows, ...(spec.keep ?? [])].flatMap((r) => spec.cols.map((c) => `${spec.sheet}!${c.col}${r}`));
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending(`Open ${baseName(spec.path.split("/").pop()!)} first: it is in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`);
    const edited = new Set(of(ctx, "cellEdited").map((e) => Number(e.addr.replace(/[A-Z]+/, ""))));
    const r = rowsReason(book, spec, (row) => edited.has(row));
    const stray = changedCells(book, spec.start, allowed);
    if (r.reason === null && r.final) return stray.length ? fail(strayReason(book, spec.start, stray)) : pass();
    // The workbook is open: an earlier "Open it first" no longer applies, so it goes.
    if (!r.reason) return quiet();
    if (r.final && edited.size) return fail(r.reason);
    return r.final ? quiet() : pending(r.reason);
  };
}

/** A whole row of a record is filled in: every column has something. */
export const rowFull = (sh: SheetOut | undefined, r: number, cols: Col[]) => cols.every((c) => (cellAt(sh, `${c.col}${r}`)?.raw ?? "") !== "");

/**
 * Like rowsStep, but a row is only judged once all of it is typed (so a
 * half-typed delivery is never called wrong), or once a later row is begun.
 */
export function typedRowsStep(spec: RowsSpec) {
  const inner = rowsStep(spec);
  return (ctx: StepCtx): CheckResult => {
    const r = inner(ctx);
    if (r.status !== "fail") return r;
    const book = openBook(ctx, spec.path);
    const sh = sheetOf(book, spec.sheet);
    const rows = spec.rows;
    const last = of(ctx, "cellEdited").pop();
    const lastRow = last ? Number(last.addr.replace(/[A-Z]+/, "")) : 0;
    // The row being typed: if it is not full and the learner is still on it, wait.
    const m = /^(DN-\d+): /.exec(r.reason);
    if (m) {
      const row = rows.find((x) => (cellAt(sh, `${spec.cols[spec.key].col}${x}`)?.raw ?? "").trim() === m[1]);
      if (row && !rowFull(sh, row, spec.cols) && lastRow === row) return quiet();
    }
    return r;
  };
}

/** "Then save it with Ctrl+S." The file on disk must hold every record, right. */
export function saveRowsStep(spec: RowsSpec) {
  const folder = spec.path.split("/").slice(0, -1).join("/");
  const name = spec.path.split("/").pop()!;
  return (ctx: StepCtx): CheckResult => {
    const s = saveReason(ctx, { folder, name, via: "save", what: "today's delivery sheet" });
    if (s.reason) return fail(s.reason);
    const disk = diskBook(ctx.fs, spec.path);
    const onDisk = rowsReason(disk, spec, () => true);
    const book = openBook(ctx, spec.path);
    const inWindow = rowsReason(book, spec, () => true);
    if (s.ok && !onDisk.reason) return pass(`Saved in ${nice(folder)}: ${spec.records.length} deliveries, one on each row.`);
    if (inWindow.reason) return pending(`Before you save, put this right: ${inWindow.reason}`);
    if (s.ok) return pending("It was saved before the last change went in. Press Ctrl+S again.");
    return pending();
  };
}

/* ── headings: bold and frozen ─────────────────────────────────────── */

/** "Make the headings in row 1 bold." */
export function boldStep(path: string, sheet: string, cells: string[]) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const sh = sheetOf(book, sheet);
    const plain = cells.filter((a) => !cellAt(sh, a)?.style.b);
    if (!plain.length) return pass();
    // Excel's own (Word's carry app: "word" and no range).
    const fmt = of(ctx, "formatApplied").filter((e): e is Extract<typeof e, { range: string }> => "range" in e && e.what === "bold");
    if (fmt.length) {
      const last = fmt[fmt.length - 1];
      if (last.value === false) return fail(`That took bold off ${last.range}: it was bold already. Select ${cells[0]} to ${cells[cells.length - 1]} again and press Bold once more.`);
      return fail(`${plain.join(", ")} ${plain.length > 1 ? "are" : "is"} not bold yet. Select all the headings, ${cells[0]} to ${cells[cells.length - 1]}, then press Bold (or Ctrl+B).`);
    }
    return pending();
  };
}

/** "Freeze the top row." */
export function freezeStep(path: string, sheet: string) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    const fr = sheetOf(book, sheet)?.frozen;
    if (fr && fr.rows === 1 && fr.cols === 0) return pass();
    const last = of(ctx, "frozen").pop();
    if (!last) return pending();
    if (last.how === "unfreeze") return pending("That unfroze it. Choose Freeze Panes again, then Freeze Top Row.");
    if (last.cols > 0 && last.rows === 0) return fail("That froze column A, so the first column stays put when you scroll sideways. The headings are in row 1: choose Freeze Panes, Unfreeze Panes, then Freeze Panes, Freeze Top Row.");
    return fail(`That froze ${last.rows} row${last.rows === 1 ? "" : "s"}${last.cols ? ` and ${last.cols} column${last.cols === 1 ? "" : "s"}` : ""}, from wherever the cell was. Choose Freeze Panes, Unfreeze Panes, then Freeze Panes, Freeze Top Row: it always freezes just row 1.`);
  };
}

/* ── ##### : a column too narrow ───────────────────────────────────── */

/** "Widen column COL so the dates show." */
export function widenStep(path: string, sheet: string, col: string, min: number) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    const w = sheetOf(book, sheet)?.colWidths[col] ?? 0;
    if (w >= min) return pass();
    const rs = of(ctx, "columnResized").pop();
    const typed = of(ctx, "cellEdited").find((e) => e.addr.startsWith(col) && e.via !== "undo");
    if (typed) return fail(`Nothing was wrong with the dates, so there is no need to type them again. Press Ctrl+Z, then make column ${col} wider: double-click the line on the right of the ${col} at the top.`);
    if (!rs) return pending();
    if (!rs.cols.includes(col)) return fail(`That changed column ${rs.cols.join(", ")}. The ##### is in column ${col}: double-click the line between the letters ${col} and ${String.fromCharCode(col.charCodeAt(0) + 1)} at the top.`);
    return pending(`Wider, but not quite enough: some dates still show #####. Drag it a little further, or double-click the line to fit it exactly.`);
  };
}

/* ── sort and filter ───────────────────────────────────────────────── */

/** The rows of a list, as text tuples, for checking every row stayed together. */
export function tuples(sh: SheetOut | undefined, cols: string[], from: number, to: number): string[] {
  const out: string[] = [];
  for (let r = from; r <= to; r++) out.push(cols.map((c) => cellAt(sh, `${c}${r}`)?.raw ?? "").join("|"));
  return out;
}

export interface SortSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  cols: string[];
  last: number;
  by: string;
  dir: "asc" | "desc";
  /** "Supplier", "Pallets". */
  head: string;
  /** How the step says the order: "A to Z", "largest first". */
  order: string;
  note: string;
}

/** "Sort the list by HEAD, ORDER." Every row must stay together. */
export function sortStep(spec: SortSpec) {
  const before = tuples(sheetOf(spec.start, spec.sheet), spec.cols, 2, spec.last).slice().sort().join("\n");
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, spec.path);
    if (!book) return pending();
    const sh = sheetOf(book, spec.sheet);
    const now = tuples(sh, spec.cols, 2, spec.last);
    const sorts = of(ctx, "sorted");
    if (!sorts.length) return pending();
    if (now.slice().sort().join("\n") !== before) return fail(`Only column ${sorts[sorts.length - 1].range.replace(/\d+/g, "").split(":")[0]} moved, so every ${spec.head.toLowerCase()} now sits next to someone else's delivery. Press Ctrl+Z straight away. Then click one cell in the ${spec.head} column (not the whole column) and sort again: Excel moves the whole row.`);
    if (cellAt(sh, `${spec.cols[0]}1`)?.raw !== cellAt(sheetOf(spec.start, spec.sheet), `${spec.cols[0]}1`)?.raw) return fail("The headings were sorted in with the rows. Press Ctrl+Z, click one cell in the list, and sort with the Data tab's Sort buttons: they leave the headings at the top.");
    const last = sorts[sorts.length - 1];
    const ci = spec.cols.indexOf(spec.by);
    const vals = now.map((t) => t.split("|")[ci]);
    const num = vals.every((v) => v !== "" && !Number.isNaN(Number(v)));
    const ordered = vals.every((v, i) => i === 0 || (num ? (spec.dir === "asc" ? Number(vals[i - 1]) <= Number(v) : Number(vals[i - 1]) >= Number(v)) : spec.dir === "asc" ? vals[i - 1].localeCompare(v, "en-GB") <= 0 : vals[i - 1].localeCompare(v, "en-GB") >= 0));
    if (ordered && last.by[0] === spec.by) return pass(spec.note);
    if (last.by[0] !== spec.by) {
      const h = cellAt(sheetOf(spec.start, spec.sheet), `${last.by[0]}1`)?.raw ?? `column ${last.by[0]}`;
      return fail(`That sorted by ${h}. Click a cell in the ${spec.head} column first, then sort ${spec.order}.`);
    }
    return fail(`That is sorted the other way round. This one is ${spec.order}: use ${spec.dir === "asc" ? "Sort A to Z" : "Sort Z to A"}.`);
  };
}

/** "Filter COLUMN to show only VALUE." Rows hidden, never deleted. */
export function filterStep(path: string, sheet: string, start: WorkbookOut, col: string, value: string, rowsTotal: number, note: string) {
  const head = cellAt(sheetOf(start, sheet), `${col}1`)?.raw ?? col;
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const sh = sheetOf(book, sheet);
    const used = Object.keys(sh?.cells ?? {}).filter((k) => /^A\d+$/.test(k) && sh!.cells[k].raw !== "").length - 1;
    if (used < rowsTotal) return fail(`Some deliveries have gone from the sheet: ${rowsTotal - used} row${rowsTotal - used === 1 ? "" : "s"} deleted. A filter hides rows; it never deletes them. Press Ctrl+Z until all ${rowsTotal} are back, then use Data, Filter.`);
    const f = sh?.filter;
    if (!f) return pending();
    const crit = f.columns;
    const keys = Object.keys(crit);
    if (!keys.length) return pending(`The filter arrows are on. Now click the arrow on ${head}, untick Select All, tick ${value} and press OK.`);
    const other = keys.find((k) => k !== col);
    if (other) return fail(`The filter is on column ${other}${cellAt(sheetOf(start, sheet), `${other}1`)?.raw ? ` (${cellAt(sheetOf(start, sheet), `${other}1`)?.raw})` : ""}. Daniel's question is about the ${head}. Clear that filter (its arrow, then Clear Filter), then filter ${head}.`);
    const c = crit[col];
    if (c.kind !== "values") return fail(`Use the list of names under the ${head} arrow: untick Select All, then tick just ${value}.`);
    const ticked = c.values;
    if (ticked.length === 1 && ticked[0] === value) return pass(note);
    if (!ticked.includes(value)) return fail(`That shows ${ticked.join(" and ")}. Open the ${head} arrow again, untick ${ticked.length > 1 ? "them" : "it"} and tick ${value}.`);
    return fail(`That shows ${ticked.join(" and ")}. Daniel asked about ${value} only: open the ${head} arrow and untick the others.`);
  };
}

/** "Clear the filter so the next person sees everything." */
export function clearFilterStep(path: string, sheet: string, rowsTotal: number) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const f = sheetOf(book, sheet)?.filter;
    if (!f || (!Object.keys(f.columns).length && !f.hiddenRows.length)) return pass();
    return pending();
  };
}

/* ── checking against the paperwork ────────────────────────────────── */

/** "There is one delivery typed in twice: take the extra row out." */
export function dedupeStep(path: string, sheet: string, cols: string[], keyCol: string, expectKeys: string[]) {
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending();
    const sh = sheetOf(book, sheet);
    const rows: { r: number; t: string; key: string }[] = [];
    for (let r = 2; r <= 12; r++) rows.push({ r, t: cols.map((c) => cellAt(sh, `${c}${r}`)?.raw ?? "").join("|"), key: (cellAt(sh, `${keyCol}${r}`)?.raw ?? "").trim() });
    const filled = rows.filter((x) => x.t.replace(/\|/g, "") !== "");
    const keys = filled.map((x) => x.key);
    const missing = expectKeys.filter((k) => !keys.includes(k));
    if (missing.length) return fail(`Order ${missing.join(" and ")} has gone from the sheet, and it was a real delivery. Press Ctrl+Z until it is back, then take out only the extra copy of ${expectKeys.find((k) => keys.filter((x) => x === k).length > 1) ?? "the repeated row"}.`);
    const dups = keys.filter((k, i) => keys.indexOf(k) !== i);
    if (dups.length) {
      const touched = of(ctx, "rowsDeleted").length || of(ctx, "cellEdited").some((e) => e.via === "delete");
      return touched ? fail(`Order ${dups[0]} is still in the sheet twice. Right-click the row number of one of them and choose Delete.`) : pending();
    }
    const lastFilled = Math.max(...filled.map((x) => x.r));
    const gap = rows.find((x) => x.r < lastFilled && x.t.replace(/\|/g, "") === "");
    if (gap) return fail(`Row ${gap.r} is empty now, in the middle of the list. Clearing the cells left a gap: right-click the row number ${gap.r} and choose Delete, so the rows close up.`);
    return pass();
  };
}

/** The checked list as it should be, for the send step. */
export interface CheckedSpec {
  path: string;
  sheet: string;
  start: WorkbookOut;
  wants: Want[];
  keyCol: string;
  keys: string[];
  cols: string[];
}

/** Why the file on disk is not the corrected list, or null. */
export function checkedReason(disk: WorkbookOut | null, spec: CheckedSpec): string | null {
  if (!disk) return `There is no ${baseName(spec.path.split("/").pop()!)} in ${nice(spec.path.split("/").slice(0, -1).join("/"))}.`;
  for (const w of spec.wants) if (wantReason(disk, w)) return `The saved file still has a mistake: ${wantReason(disk, w)}`;
  const sh = sheetOf(disk, spec.sheet);
  const keys: string[] = [];
  for (let r = 2; r <= 12; r++) {
    const k = (cellAt(sh, `${spec.keyCol}${r}`)?.raw ?? "").trim();
    if (k) keys.push(k);
  }
  if (keys.length !== new Set(keys).size) return "The saved file still has a delivery in it twice.";
  return null;
}

/** Why the checked file on the email is not the saved, corrected one, or
 *  null. `held`: Send is keeping it back (sendCheckedHold), the draft still
 *  open, so the reason says how to put it right where it is. */
function checkedFileReason(ctx: StepCtx, sent: Sent, spec: CheckedSpec, held = false): string | null {
  const fileName = spec.path.split("/").pop()!;
  const bad = checkedReason(diskBook(ctx.fs, spec.path), spec);
  const all = evs(ctx);
  /* the copy that goes is the last one attached before Send (held: Send is now) */
  const sentAt = held ? all.length : all.indexOf(sent as never);
  let attachedAt = -1;
  for (let i = 0; i < sentAt && i < all.length; i++) {
    const e = all[i];
    if (e.type === "attachmentAdded" && baseName(e.name) === baseName(fileName)) attachedAt = i;
  }
  const savedAfter = all.some((e, i) => e.type === "workbookSaved" && e.path === spec.path && i > attachedAt && attachedAt >= 0 && sentAt > i);
  const where = nice(spec.path.split("/").slice(0, -1).join("/"));
  const again = `take the file off this email (the small x on it), attach it again from ${where}, and press Send.`;
  if (savedAfter) return held ? `The file went on this email before your last save, so it is the old copy. Now it is saved, ${again}` : `The file went on the email before your last save, so Daniel got the old copy. Attach it again now it is saved, and send it again.`;
  if (bad) {
    const book = openBook(ctx, spec.path);
    const fixedInWindow = book && !checkedReason(book, spec);
    if (held) return fixedInWindow ? `The file attached is the copy on disk, which still has the mistakes: your fixes are not saved. In Excel, press Ctrl+S. Then ${again}` : `${bad} Put it right in Excel and press Ctrl+S. Then ${again}`;
    return fixedInWindow ? `Daniel got the copy on disk, which still has the mistakes: your fixes were not saved. In Excel, press Ctrl+S. Then send it again with the saved file attached.` : bad;
  }
  return null;
}

/** "Save it, then email it to Daniel with the file attached." */
export function sendCheckedStep(spec: CheckedSpec, mail: ComposeSpec) {
  return composeStep(mail, (ctx, sent) => checkedFileReason(ctx, sent, spec));
}

/** For the send step's holdSend: an email that would be refused (the
 *  wrong file, or the sheet not saved before it went on) is kept back when
 *  Send is pressed, draft open, saying what to change (as composeHold does
 *  in Module 1). Nothing wrong goes, so Daniel answers once, after the
 *  email that passes. */
export function sendCheckedHold(spec: CheckedSpec, mail: ComposeSpec) {
  return (ctx: StepCtx, draft: SendPreview): string | null => {
    const s = asSent(draft);
    const r = sentReason(ctx, s, mail, true) ?? checkedFileReason(ctx, s, spec, true);
    return r ? heldSay(mail, draft, r) : null;
  };
}

