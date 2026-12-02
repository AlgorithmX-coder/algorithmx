/* Module 4 Do-it checks: finding your way round a real workbook in the
 * practice Excel, judged strictly. Pure functions of the events since the
 * step began, the workbook as Excel has it now and the files on disk
 * (xlChecks.ts says how). Every check is unit-tested in m4Checks.test.ts,
 * including the careless tester's attempts, each refused with a reason that
 * names what went wrong and how to put it right. */

import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";
import type { WorkbookOut } from "../win11/excel/workbook";
import { baseName, caseNote, cellAt, changedCells, describe, diskBook, evs, nice, numberReason, of, openBook, saveReason, sheetOf, strayReason, type SaveSpec } from "./xlChecks";

/* ── opening a workbook from Documents ─────────────────────────────── */

/** "Open PATH from File Explorer." Another workbook is a detour, said kindly. */
export function openWorkbookStep(path: string, wrong: Record<string, string> = {}) {
  const name = path.split("/").pop()!;
  const folder = path.split("/").slice(0, -1).join("/");
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    let viaExplorer = false;
    for (const e of evs(ctx)) {
      if (e.type === "fileOpened" && e.path === path) viaExplorer = true;
      if (e.type === "workbookOpened") {
        if (e.path === path) return pass(viaExplorer ? undefined : "Opening it from Excel's own list works too. File Explorer finds it even when Excel has never opened it before.");
        const n = e.path?.split("/").pop() ?? e.name;
        r = fail(`${wrong[e.path ?? ""] ?? `That is ${baseName(n)}.`} The one to open is ${baseName(name)}, in ${nice(folder)}. Close this one with the X at its top right, then double-click ${baseName(name)}.`);
      }
      if (e.type === "fileOpened" && e.path !== path && !/\.(xlsx|csv)$/i.test(e.path)) r = pending(`That is ${e.name}. Look in ${nice(folder)} for ${baseName(name)}.`);
    }
    return r;
  };
}

/* ── selecting by row, column and address ──────────────────────────── */

const sel = (ctx: StepCtx) => of(ctx, "cellSelected");
const itemOn = (start: WorkbookOut, sheet: string, row: number) => cellAt(sheetOf(start, sheet), `A${row}`)?.raw ?? "";
const headOf = (start: WorkbookOut, sheet: string, col: string) => cellAt(sheetOf(start, sheet), `${col}1`)?.raw ?? "";

/** "Select the whole row for ITEM: click its number on the left." */
export function selectRowStep(start: WorkbookOut, sheet: string, row: number) {
  const item = itemOn(start, sheet, row);
  return (ctx: StepCtx): CheckResult => {
    const last = sel(ctx).pop();
    if (!last) return pending();
    if (last.sheet !== sheet) return pending(`You are on the ${last.sheet} tab. Click the ${sheet} tab at the bottom first.`);
    const m = /^(\d+):(\d+)$/.exec(last.range);
    if (m && m[1] === String(row) && m[2] === String(row)) return pass(`The whole of row ${row} is selected: everything about ${item}, from left to right.`);
    if (m && m[1] === m[2]) return fail(`That is row ${m[1]}${itemOn(start, sheet, Number(m[1])) ? `: ${itemOn(start, sheet, Number(m[1]))}` : ""}. ${item} is on row ${row}: click the number ${row} on the left.`);
    if (/^[A-Z]+:[A-Z]+$/.test(last.range)) return fail(`That selected column ${last.range.split(":")[0]}, which runs down the screen. A row runs across: click the number ${row} at the left edge, by ${item}.`);
    if (last.active.replace(/[A-Z]+/, "") === String(row)) return pending(`That is one cell on the right row. To select the whole row, click the number ${row} at the very left.`);
    return pending(`That is ${last.active}. Find ${item} in column A, then click the row number on its left.`);
  };
}

/** "Select the whole COLUMN: click its letter at the top." */
export function selectColumnStep(start: WorkbookOut, sheet: string, col: string) {
  const head = headOf(start, sheet, col);
  return (ctx: StepCtx): CheckResult => {
    const last = sel(ctx).pop();
    if (!last) return pending();
    if (last.sheet !== sheet) return pending(`You are on the ${last.sheet} tab. Click the ${sheet} tab at the bottom first.`);
    const m = /^([A-Z]+):([A-Z]+)$/.exec(last.range);
    if (m && m[1] === col && m[2] === col) return pass(`Column ${col}, the ${head} column, is selected: the number of boxes for every item.`);
    if (m && m[1] === m[2]) return fail(`That is column ${m[1]}${headOf(start, sheet, m[1]) ? `, ${headOf(start, sheet, m[1])}` : ""}. ${head} is column ${col}: click the letter ${col} at the top.`);
    if (/^\d+:\d+$/.test(last.range)) return fail(`That selected row ${last.range.split(":")[0]}, which runs across. A column runs down: click the letter ${col} at the top, above ${head}.`);
    if (last.active.replace(/\d+/, "") === col) return pending(`That is one cell in the right column. To select the whole column, click the letter ${col} at the very top.`);
    return pending(`That is ${last.active}. Find the ${head} heading, then click the letter above it.`);
  };
}

const colLetter = (a: string) => a.replace(/\d+/g, "");
const rowNum = (a: string) => a.replace(/[A-Z]+/g, "");

/** "Click cell ADDR." A wrong cell says which column and row it is. */
export function clickCellStep(sheet: string, addr: string) {
  return (ctx: StepCtx): CheckResult => {
    const last = sel(ctx).pop();
    if (!last) return pending();
    if (last.sheet !== sheet) return pending(`You are on the ${last.sheet} tab. Click the ${sheet} tab at the bottom first.`);
    if (last.active === addr && !last.range.includes(":")) return pass(`The Name Box says ${addr}: column ${colLetter(addr)}, row ${rowNum(addr)}.`);
    const a = last.active;
    if (colLetter(a) === colLetter(addr)) return pending(`That is ${a}: the right column, ${colLetter(a)}, but row ${rowNum(a)}. ${addr} is row ${rowNum(addr)}: go ${Number(rowNum(addr)) > Number(rowNum(a)) ? "down" : "up"} to it.`);
    if (rowNum(a) === rowNum(addr)) return pending(`That is ${a}: the right row, ${rowNum(a)}, but column ${colLetter(a)}. ${addr} is in column ${colLetter(addr)}.`);
    return pending(`That is ${a}: column ${colLetter(a)}, row ${rowNum(a)}. ${addr} is column ${colLetter(addr)}, then down to row ${rowNum(addr)}.`);
  };
}

/** "Go to ADDR with the Name Box." Clicking the cell is refused: the Name Box is the lesson. */
export function nameBoxStep(sheet: string, addr: string) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of sel(ctx)) {
      if (e.sheet !== sheet) continue;
      if (e.via === "nameBox") {
        if (e.active === addr && !e.range.includes(":")) return pass(`Straight to ${addr}. On a list of a thousand rows, that saves a lot of scrolling.`);
        r = fail(`The Name Box took you to ${e.range}. Click in the Name Box again, type ${addr} (the letter, then the number) and press Enter.`);
      } else if (e.active === addr) {
        r = fail(`You clicked ${addr}, which works on a short list. This step is about the Name Box: click any other cell, then click the Name Box at the top left, type ${addr} and press Enter.`);
      }
    }
    return r;
  };
}

/** "Press Ctrl+Home to go back to A1." Clicking A1 is pointed at the keys. */
export function ctrlHomeStep(sheet: string) {
  return (ctx: StepCtx): CheckResult => {
    let away = false;
    let r: CheckResult = pending();
    for (const e of sel(ctx)) {
      if (e.sheet !== sheet) continue;
      if (e.active !== "A1") {
        away = true;
        r = pending("Now hold down Ctrl and press Home.");
        continue;
      }
      if (e.via === "keyboard" && away) return pass("A1 is always the top-left cell, the first heading. Ctrl+Home takes you there from anywhere.");
      if (e.via === "keyboard") r = pending("You were on A1 already. Click any other cell in the list first, then press Ctrl+Home.");
      else r = pending("You clicked A1. Try the keys instead: click any other cell, then hold down Ctrl and press Home (on some laptops Home shares a key with an arrow: hold Fn too).");
    }
    return r;
  };
}

/* ── fixing with Undo ──────────────────────────────────────────────── */

/** "Type WRONG in ADDR, press Enter, then undo it." The sequence is the lesson. */
export function undoStep(path: string, sheet: string, addr: string, wrong: string, start: WorkbookOut, allow: string[] = []) {
  const was = cellAt(sheetOf(start, sheet), addr)?.raw ?? "";
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    if (!book) return pending(`Open ${baseName(path.split("/").pop()!)} first.`);
    let typedWrong = false;
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "cellEdited" && e.addr === addr && e.sheet === sheet) {
        if (e.via === "undo") continue;
        if (e.after.trim() === wrong) {
          typedWrong = true;
          r = pending(`${addr} says ${wrong} now. Press Ctrl+Z (or the Undo arrow at the top left) to take it back.`);
        } else if (typedWrong && e.after === was) r = fail(`You typed ${was} back in by hand. That works when you remember what was there; Undo remembers it for you. Type ${wrong} in ${addr} again, press Enter, then press Ctrl+Z.`);
        else r = fail(`${addr} says ${e.after || "nothing"}. Type ${wrong} in ${addr} and press Enter, then press Ctrl+Z.`);
      } else if (e.type === "cellEdited" && e.via !== "undo" && !(e.addr === addr && e.sheet === sheet)) {
        r = fail(`That went in ${e.addr}, not ${addr}. Press Ctrl+Z to take it out, then click ${addr}.`);
      } else if (e.type === "excelUndone") {
        const now = cellAt(sheetOf(book, sheet), addr)?.raw ?? "";
        if (typedWrong && now === was && !changedCells(book, start, allow).length) return pass(`Undo put ${addr} back to ${was}. Ctrl+Z undoes your last change, then the one before, as far back as you need.`);
        if (!typedWrong) r = pending(`Undo takes back your last change, but you have not changed ${addr} yet. Type ${wrong} in it and press Enter first.`);
      } else if (e.type === "editCancelled" && e.addr === addr) {
        r = pending(`Esc stopped the typing before it went in, which is handy too. For this step, press Enter after ${wrong} so it goes in, then press Ctrl+Z.`);
      }
    }
    return r;
  };
}

/* ── sheets ────────────────────────────────────────────────────────── */

/** "Open the SHEET tab, then click ADDR on it." */
export function tabThenCellStep(start: WorkbookOut, sheet: string, addr: string) {
  return (ctx: StepCtx): CheckResult => {
    const last = sel(ctx).pop();
    const switched = of(ctx, "sheetSwitched").pop();
    if (!last) return switched && switched.sheet === sheet ? pending(`You are on ${sheet}. Now click the cell.`) : switched ? pending(`That is the ${switched.sheet} tab. Click ${sheet}.`) : pending();
    if (last.sheet !== sheet) {
      const there = describe(start, last.sheet, last.active);
      return pending(`You are on the ${last.sheet} tab, so ${there} is in the wrong aisle. Click the ${sheet} tab at the bottom, then the cell.`);
    }
    if (last.active === addr) return pass(`${describe(start, sheet, addr)}: ${cellAt(sheetOf(start, sheet), addr)?.raw}.`);
    return pending(`That is ${describe(start, sheet, last.active)}. Look down column A for the item, then across to the Boxes column.`);
  };
}

/** "Add a sheet with +, then rename it NAME." Existing sheets keep their names. */
export function addRenameStep(path: string, name: string, originals: string[]) {
  return (ctx: StepCtx): CheckResult => {
    const added = of(ctx, "sheetAdded").map((e) => e.sheet);
    let r: CheckResult = added.length ? pending(`A new sheet, ${added[added.length - 1]}. Now double-click its tab, type ${name} and press Enter.`) : pending();
    for (const e of of(ctx, "sheetRenamed")) {
      if (originals.includes(e.from)) {
        r = fail(`You renamed ${e.from}, which was already there${e.from.startsWith("Aisle") ? ` with all of ${e.from}'s counts on it` : ""}. Double-click its tab and type ${e.from} again. Then add a new sheet with the + and rename that one.`);
        continue;
      }
      const to = e.to;
      if (to === name) r = pass(`A tab called ${name}, ready for the new aisle's count. Every aisle in one workbook, where everyone expects it.`);
      else {
        const cn = caseNote(to, name);
        r = fail(cn ? `The tab says ${to}. ${cn} Double-click it and type ${name}.` : to.replace(/\s+/g, " ") === name ? `The tab says "${to}", with a space too many. Double-click it and type ${name}.` : `The tab says ${to}. It should say ${name}: double-click it, type ${name} and press Enter.`);
      }
    }
    if (r.status === "pass") {
      const book = openBook(ctx, path);
      if (book && !book.sheets.some((s) => s.name === name)) return pending(`The ${name} tab has gone again. Add a sheet with the + and rename it ${name}.`);
    }
    return r;
  };
}

/** "Delete the empty SHEET tab." Deleting a sheet with work on it is refused at once. */
export function deleteSheetStep(path: string, name: string, keep: string[]) {
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    for (const e of evs(ctx)) {
      if (e.type === "sheetDeleted") {
        if (e.sheet === name) r = pass(`${name} has gone. Every tab left has a name that says what is on it.`);
        else if (keep.includes(e.sheet)) r = fail(`That deleted ${e.sheet}, with all its counts. Press Ctrl+Z straight away to bring it back, then right-click the ${name} tab and choose Delete.`);
      }
      if (e.type === "excelUndone" && /Delete Sheet/.test(e.what) && r.status === "fail") r = pending(`${keep.find((k) => openBook(ctx, path)?.sheets.some((s) => s.name === k)) ? "It is back." : ""} Now right-click the ${name} tab and choose Delete.`.trim());
    }
    const book = openBook(ctx, path);
    if (r.status === "pass" && book && keep.some((k) => !book.sheets.some((s) => s.name === k))) return fail(`A sheet with counts on it is missing: ${keep.filter((k) => !book.sheets.some((s) => s.name === k)).join(", ")}. Press Ctrl+Z until it is back.`);
    return r;
  };
}

/* ── saving ────────────────────────────────────────────────────────── */

/** "Change SHEET!ADDR to N, then Save (Ctrl+S)." The file on disk must have it. */
export function saveInPlaceStep(path: string, sheet: string, addr: string, value: number, start: WorkbookOut) {
  const folder = path.split("/").slice(0, -1).join("/");
  const name = path.split("/").pop()!;
  const spec: SaveSpec = { folder, name, via: "save", what: "the team's stock list" };
  const where = `${addr} on ${sheet}`;
  return (ctx: StepCtx): CheckResult => {
    const book = openBook(ctx, path);
    const s = saveReason(ctx, spec);
    if (s.reason) return fail(s.reason);
    const disk = diskBook(ctx.fs, path);
    const inWindow = numberReason(cellAt(sheetOf(book, sheet), addr), value, where);
    const onDisk = numberReason(cellAt(sheetOf(disk, sheet), addr), value, where);
    const stray = changedCells(disk, start, [`${sheet}!${addr}`]);
    if (s.ok && !onDisk) {
      if (stray.length) return fail(strayReason(disk!, start, stray, true));
      return pass(`Saved. ${baseName(name)} in ${nice(folder)} now says ${value}, so everyone who opens it sees the new count.`);
    }
    const edited = of(ctx, "cellEdited").filter((e) => e.addr === addr && e.sheet === sheet);
    const wrongSheet = of(ctx, "cellEdited").find((e) => e.addr === addr && e.sheet !== sheet && e.via !== "undo");
    if (wrongSheet && inWindow) return fail(`That went in ${addr} on the ${wrongSheet.sheet} tab. Press Ctrl+Z, click the ${sheet} tab at the bottom, then change ${addr} there.`);
    if (inWindow && edited.length) return fail(inWindow);
    if (s.ok && !inWindow) return pending(`It was saved before the change went in, so the file still has the old number. Press Ctrl+S again.`);
    if (!inWindow) return pending(`${addr} says ${value}. Now save: press Ctrl+S, or the Save button at the top left.`);
    return pending();
  };
}

/** "Save a copy as NAME in FOLDER (Save As)." */
export function saveAsStep(spec: SaveSpec) {
  return (ctx: StepCtx): CheckResult => {
    const s = saveReason(ctx, spec);
    if (s.ok) return pass(`A copy called ${baseName(spec.name)} is in ${nice(spec.folder)}. The title bar now shows the copy's name: that is the one you are working in.`);
    if (s.reason) return fail(s.reason);
    const opened = of(ctx, "backstageOpened").pop();
    if (opened?.page === "saveAs") return pending("That is Save As in the File menu. Choose Browse to open the Save As box, or press F12.");
    return pending();
  };
}

/** "Find PATH in File Explorer and double-click it." */
export function findFileStep(path: string, others: Record<string, string>) {
  const name = path.split("/").pop()!;
  const folder = path.split("/").slice(0, -1).join("/");
  return (ctx: StepCtx): CheckResult => {
    let r: CheckResult = pending();
    let nav = false;
    for (const e of evs(ctx)) {
      if (e.type === "navigated" && e.path === folder) nav = true;
      if (e.type === "fileOpened") {
        if (e.path === path) return pass(`Found it, in ${nice(folder)}, where you saved it. That is the whole point of a good name in the right folder.`);
        r = fail(`${others[e.path] ?? `That is ${e.name}.`} Your copy is ${baseName(name)}, in ${nice(folder)}.`);
      }
      if (e.type === "workbookOpened" && e.path === path && r.status !== "pass") r = pending(`That opened it from Excel's list of recent files. This step is about File Explorer, which finds any file: close Excel, open File Explorer from the taskbar, and go to ${nice(folder)}.`);
    }
    if (r.status === "pending" && !r.nudge && nav) return pending(`You are in ${nice(folder)}. Double-click ${baseName(name)}.`);
    return r;
  };
}

/** "Change SHEET!ADDR, close Excel, and choose Save when asked." */
export function closeAndSaveStep(path: string, sheet: string, addr: string, value: number) {
  const name = path.split("/").pop()!;
  return (ctx: StepCtx): CheckResult => {
    const disk = diskBook(ctx.fs, path);
    const onDisk = numberReason(cellAt(sheetOf(disk, sheet), addr), value, `${addr} on ${sheet}`);
    let r: CheckResult = pending();
    let changed = false;
    for (const e of evs(ctx)) {
      if (e.type === "cellEdited" && e.addr === addr && e.sheet === sheet && e.via !== "undo") changed = true;
      if (e.type === "workbookOpened" && r.status === "fail") r = pending(); // opened again to put it right
      if (e.type === "savePrompt") {
        if (e.choice === "dontSave") r = fail(`Don't Save threw the change away: the file still says ${cellAt(sheetOf(disk, sheet), addr)?.raw ?? "the old number"}. Open ${baseName(name)} again from ${nice(path.split("/").slice(0, -1).join("/"))}, type ${value} in ${addr} on the ${sheet} tab, close it, and this time choose Save.`);
        else if (e.choice === "cancel") r = pending("Cancel keeps Excel open with your change still unsaved. Close it again and choose Save.");
      }
      if (e.type === "closed" && e.app === "excel" && r.status !== "fail") {
        if (!onDisk) {
          const prompted = of(ctx, "savePrompt").some((p) => p.choice === "save");
          return pass(prompted ? `Saved as it closed. Save keeps your changes; Don't Save throws them away. Always read the box before you click.` : "You saved before closing, so Excel had nothing to ask. That is the safest habit of all.");
        }
        if (!changed) r = pending(`Excel closed before ${addr} was changed. Open ${baseName(name)} again, change ${addr} on the ${sheet} tab, then close it.`);
      }
    }
    if (r.status === "pending" && !r.nudge && changed && onDisk) return pending("Now close Excel with the X at its top right, and read the box that comes up.");
    return r;
  };
}
