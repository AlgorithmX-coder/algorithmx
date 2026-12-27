/* "Do it for me" for Excel: each action moves the pretend pointer to the
 * real control (a cell, a heading, a ribbon button, a box in a dialog),
 * presses it, types at a person's pace where typing is needed, and waits.
 * Every event these cause carries auto: true. Cells are given in A1 form. */

import { colIndex, parseAddr, parseRange, rangeText, type Pos, type Range } from "./addr";
import { findByPath } from "../fs";
import type { PerformKit } from "../outlook/perform";
import type { ExcelState } from "./state";
import { formulaBarText, type CfKind, type CfLook, type ChartKind } from "./workbook";

/** The action names, and what each takes. */
export const EXCEL_ACTIONS = new Set([
  "openExcel", //          no argument (the Start screen)
  "newWorkbook", //        no argument (Blank workbook)
  "openWorkbook", //       "Documents/Stock/Stock November.xlsx" | { path, via?: "explorer" | "excel" }
  "enableEditing", //      no argument (Protected View bar)
  "selectCell", //         "B5" | { cell, sheet? }
  "selectRange", //        "A1:C5" | { range, sheet? }   (drags across it)
  "selectColumn", //       "B" | { col, to? }
  "selectRow", //          5 | { row, to? }
  "nameBox", //            "B5" (types it in the Name Box)
  "typeCell", //           { cell, text, then?: "down" | "right" | "stay" }
  "typeCells", //          { start: "A2", rows: string[][] }   (Tab across, Enter down)
  "typeFormula", //        { cell, parts: (string | { click: "B2" } | { drag: "B2:B6" })[] }
  "editCell", //           { cell, text }   (F2, replaces what is there)
  "clearCells", //         "B2:B5" | { range }   (Delete key)
  "putBackCells", //       { want: { G7: "=SUM(G2:G6)", ... }, keep?: ["G2"], ok?: { F2: 8 }, sheet? }   (every other cell made what want says, empty if not listed; only the ones that differ are touched, and one whose number is already ok[cell] is left)
  "autoSum", //            { cell, fn?: "SUM" | "AVERAGE" | "COUNT" | "MAX" | "MIN" }
  "fillHandle", //         { from: "E2", to: "E9" }   (drags the fill handle)
  "fillDouble", //         { cell: "E2" }   (double-clicks the fill handle)
  "fillDown", //           { range: "E2:E9" }   (Home > Fill > Down)
  "format", //             { range, what, value? }   what: bold | italic | underline | currency | accounting | percent | comma | incDecimal | decDecimal | wrap | mergeCenter | alignLeft | alignCenter | alignRight | borderAll | borderBottom | borderOutside | fill | fontColor | fontSize | numberFormat
  "cellStyle", //          { range, name }
  "formatPainter", //      { from, to }
  "resizeColumn", //       { col: "B", width } | { col, autofit: true }
  "resizeRow", //          { row: 1, height } | { row, autofit: true }
  "insertRows", //         { at: 5, count? }
  "deleteRows", //         { at: 5, count? }
  "insertColumns", //      { at: "C", count? }
  "deleteColumns", //      { at: "C", count? }
  "hideColumns", //        { col: "C", to? }
  "unhideColumns", //      { from: "B", to: "D" }
  "sort", //               { col: "B", dir: "asc" | "desc", range? }   (Data > Sort A to Z / Z to A)
  "customSort", //         { range?, by: { col, dir }[], header? }   (the Sort box)
  "toggleFilter", //       { cell? }   (Data > Filter)
  "filter", //             { col: "B", values?: string[], number?: { op, a, b? }, text?: { op, text }, cell? }   (turns Filter on from cell (default the heading) if needed)
  "clearFilter", //        { col: "B" } | no argument (all)
  "removeDuplicates", //   { range?, cols?: string[], header? }
  "freeze", //             "topRow" | "firstColumn" | "panes" | { how, cell? }
  "addSheet", //           no argument
  "renameSheet", //        { from?, to }   (double-click the tab; no from: the sheet on show)
  "deleteSheet", //        "Sheet2" | { name }
  "switchSheet", //        "December" | { name }
  "moveSheet", //          { name, to }   (drags the tab)
  "insertChart", //        { range, kind?: "column" | "bar" | "line" | "pie", via?: "button" | "recommended" }
  "chartTitle", //         { title, id?, via?: "click" }   (Add Chart Element, or click the title on the chart)
  "moveChart", //          { x, y, id? }   (sheet pixels)
  "formatAsTable", //      { range, style?, header? }
  "conditionalFormat", //  { range, kind: "gt" | "lt" | "between" | "eq" | "text" | "duplicate", a?, b?, look? }
  "dataValidation", //     { range, items: string[] }
  "excelCopy", //          "A1:C4" | { range, cut? }
  "excelPaste", //         "E1" | { cell, mode? }
  "excelUndo", //          no argument
  "excelRedo", //          no argument
  "excelSave", //          { name?, folder? }   (Ctrl+S; names a new file in the save box)
  "excelSaveAs", //        { folder, name, type?: "xlsx" | "csv" }   (F12, the Windows Save As box)
  "excelClose", //         { choice?: "save" | "dontSave" | "cancel", name?, folder? }
  "find", //               "Napkins" | { query }
  "zoom", //               120
  "excelTab", //           "data"   (clicks a ribbon tab)
  "insertPicture", //      "Pictures/Warehouse front.jpg" | { path, cell? }   (Insert > Illustrations > Pictures > This Device)
  "exportPdf", //          { folder?, name? }   (File > Export > Create PDF/XPS: the rows on show)
]);

type A = Record<string, unknown>;

export async function performExcel(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, setGhost, find, st, root, toDesign } = k;
  const xl = ctl.excel;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : typeof arg === "number" ? String(arg) : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : typeof a[key] === "number" ? String(a[key]) : "");
  const x = (w: string) => st().apps[w] as ExcelState;

  /* ----- moving the pointer ----- */

  const ghostTo = async (cx: number, cy: number, label: string) => {
    const p = toDesign(cx, cy);
    k.setLast(p);
    setGhost({ ...p, label, press: false });
    await sleep(650);
    setGhost({ ...p, label, press: true });
    await sleep(200);
  };
  const ghostMove = async (cx: number, cy: number, label: string, press: boolean) => {
    const from = k.last();
    const to = toDesign(cx, cy);
    for (let i = 1; i <= 10; i++) {
      setGhost({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10, label, press });
      await sleep(45);
    }
    k.setLast(to);
  };

  /* ----- the window ----- */

  const front = () => st().wm.wins.filter((w) => w.app === "excel").sort((p, q) => q.z - p.z)[0];
  const ensure = async (): Promise<string> => {
    let w = front();
    if (!w) {
      await point("taskbar.excel", "Opening Excel");
      xl.open();
      await settle();
      w = front();
    } else if (w.minimised || st().wm.focus !== w.id) {
      await point("taskbar.excel", "Bringing Excel to the front");
      ctl.focusWin(w.id);
      await settle();
    }
    const id = w!.id;
    if (x(id).dialog?.kind === "message") xl.closeDialog(id, "ok");
    return id;
  };
  /** A workbook window ready for work (not the Start screen or Backstage). */
  const book = async (): Promise<string> => {
    const id = await ensure();
    if (x(id).start) {
      await point("excel.bs.blank", "Choosing Blank workbook");
      xl.blank(id);
      await settle();
    } else if (x(id).backstage) {
      await point("excel.bs.back", "Going back to the sheet");
      xl.closeBackstage(id);
      await settle();
    }
    if (x(id).protectedView) {
      await point("excel.enableEditing", "Choosing Enable Editing");
      xl.enableEditing(id);
      await settle();
    }
    if (x(id).edit) xl.commit(id, "none");
    return id;
  };
  const tab = async (id: string, t: ExcelState["tab"]) => {
    if (x(id).tab === t) return;
    await point(`excel.tab.${t}`, `Opening the ${t === "pageLayout" ? "Page Layout" : t[0].toUpperCase() + t.slice(1)} tab`);
    xl.setTab(id, t);
    await settle();
  };
  const sheetTo = async (id: string, name: string | undefined) => {
    if (!name) return;
    const i = x(id).wb.sheets.findIndex((q) => q.name.toLowerCase() === name.toLowerCase());
    if (i < 0) throw new Error(`There is no sheet called ${name}`);
    if (x(id).wb.active === i) return;
    await point(`excel.sheet.${x(id).wb.sheets[i].name}`, `Opening the ${x(id).wb.sheets[i].name} sheet`);
    xl.switchSheet(id, i);
    await settle();
  };

  /** Where a cell is on screen (scrolling it into view first). */
  const cellBox = async (id: string, p: Pos): Promise<DOMRect | null> => {
    const win = root.querySelector<HTMLElement>(`[data-win="${id}"]`);
    if (!win) return null;
    const look = () => {
      const col = win.querySelector<HTMLElement>(`[data-sim="excel.col.${colName(p.c)}"]`);
      const row = win.querySelector<HTMLElement>(`[data-sim="excel.row.${p.r + 1}"]`);
      if (!col || !row) return null;
      const cr = col.getBoundingClientRect();
      const rr = row.getBoundingClientRect();
      const cells = win.querySelector<HTMLElement>(".xl-cells")!.getBoundingClientRect();
      if (cr.right > cells.right - 4 || rr.bottom > cells.bottom - 2) return null;
      return new DOMRect(cr.left, rr.top, cr.width, rr.height);
    };
    let box = look();
    if (!box) {
      xl.reveal(id, p);
      xl.patch(id, (y) => ({ ...y }));
      await sleep(120);
      box = look();
    }
    return box;
  };
  const colName = (c: number) => {
    let n = c + 1;
    let out = "";
    while (n > 0) {
      const m = (n - 1) % 26;
      out = String.fromCharCode(65 + m) + out;
      n = Math.floor((n - 1) / 26);
    }
    return out;
  };
  const pos = (cell: string): Pos => {
    const p = parseAddr(cell);
    if (!p) throw new Error(`${cell} is not a cell address`);
    return p;
  };
  const rng = (text: string): Range => {
    const g = parseRange(text);
    if (!g) throw new Error(`${text} is not a range`);
    return g;
  };

  const clickCell = async (id: string, cell: string, label = `Clicking ${cell}`) => {
    const p = pos(cell);
    const b = await cellBox(id, p);
    if (b) await ghostTo(b.left + Math.min(b.width / 2, 40), b.top + b.height / 2, label);
    xl.select(id, p, "single", "perform");
    await sleep(160);
  };
  const dragCells = async (id: string, g: Range, label: string) => {
    const a0 = { r: g.r0, c: g.c0 };
    const b0 = await cellBox(id, a0);
    if (b0) await ghostTo(b0.left + Math.min(b0.width / 2, 40), b0.top + b0.height / 2, label);
    xl.select(id, a0, "single", null);
    const b1 = await cellBox(id, { r: g.r1, c: g.c1 });
    if (b1) await ghostMove(b1.left + Math.min(b1.width / 2, 40), b1.top + b1.height / 2, label, true);
    xl.dragTo(id, { r: g.r1, c: g.c1 });
    await sleep(120);
    xl.dragEnd(id);
    setGhost((gh) => (gh ? { ...gh, press: false } : gh));
    await sleep(200);
  };
  const selectAny = async (id: string, text: string, label?: string) => {
    const g = rng(text);
    if (g.r0 === g.r1 && g.c0 === g.c1) await clickCell(id, text, label);
    else if (g.r0 === 0 && g.r1 >= 1_048_575) {
      await point(`excel.col.${colName(g.c0)}`, label ?? `Selecting column ${colName(g.c0)}`);
      xl.selectCols(id, g.c0, g.c1);
      await sleep(200);
    } else await dragCells(id, g, label ?? `Selecting ${rangeText(g)}`);
  };
  const typeText = async (id: string, text: string, ms = 70) => {
    let t = "";
    for (const ch of text) {
      t += ch;
      if (!x(id).edit) xl.startEdit(id, "enter", t);
      else xl.setEditText(id, t, t.length);
      await sleep(ms);
    }
  };
  const typeMore = async (id: string, more: string, ms = 70) => {
    for (const ch of more) {
      const e = x(id).edit;
      if (!e) {
        xl.startEdit(id, "enter", ch);
      } else {
        const t = e.text.slice(0, e.caret) + ch + e.text.slice(e.caret);
        xl.setEditText(id, t, e.caret + 1);
      }
      await sleep(ms);
    }
  };
  const pressLabel = async (label: string, ms = 550) => {
    setGhost((g) => ({ x: g?.x ?? k.last().x, y: g?.y ?? k.last().y, label, press: true }));
    await sleep(ms);
  };
  const menuPick = async (sim: string, label: string, run: () => void) => {
    await point(sim, label);
    ctl.closeMenu();
    run();
    await settle();
  };
  const boxType = async (sim: string, text: string, set: (t: string) => void, label = "Typing") => {
    await point(sim, label);
    let t = "";
    set("");
    for (const ch of text) {
      t += ch;
      set(t);
      await sleep(55);
    }
  };

  switch (action) {
    case "openExcel":
      await ensure();
      break;
    case "newWorkbook": {
      const id = await ensure();
      if (!x(id).start) {
        await point("excel.tab.file", "Opening the File tab");
        xl.openBackstage(id, "new");
        await settle();
      }
      await point("excel.bs.blank", "Choosing Blank workbook");
      xl.blank(id);
      break;
    }
    case "openWorkbook": {
      const path = str || s("path");
      const n = findByPath(st().fs, path);
      if (!n) throw new Error(`Nothing at ${path}`);
      if (s("via") === "excel") {
        const id = await ensure();
        await point("excel.tab.file", "Opening the File tab");
        xl.openBackstage(id, "open");
        await settle();
        await point(`excel.bs.recent.${n.name}`, `Opening ${n.name}`);
        xl.openFile(n.id, id);
      } else {
        // Win11's perform sends the File Explorer way to "openFile" before this.
        throw new Error("openWorkbook without via: excel is handled as openFile");
      }
      await settle();
      break;
    }
    case "enableEditing": {
      const id = await ensure();
      await point("excel.enableEditing", "Choosing Enable Editing");
      xl.enableEditing(id);
      break;
    }
    case "selectCell": {
      const id = await book();
      await sheetTo(id, s("sheet"));
      await clickCell(id, str || s("cell"));
      break;
    }
    case "selectRange": {
      const id = await book();
      await sheetTo(id, s("sheet"));
      await selectAny(id, str || s("range"));
      break;
    }
    case "selectColumn": {
      const id = await book();
      const c0 = colIndex(str || s("col"));
      const c1 = s("to") ? colIndex(s("to")) : c0;
      await point(`excel.col.${colName(c0)}`, `Clicking the column ${colName(c0)} heading`);
      xl.selectCols(id, Math.min(c0, c1), Math.max(c0, c1));
      break;
    }
    case "selectRow": {
      const id = await book();
      const r0 = Number(str || s("row")) - 1;
      const r1 = s("to") ? Number(s("to")) - 1 : r0;
      await point(`excel.row.${r0 + 1}`, `Clicking the row ${r0 + 1} heading`);
      xl.selectRows(id, Math.min(r0, r1), Math.max(r0, r1));
      break;
    }
    case "nameBox": {
      const id = await book();
      const ref = str || s("cell") || s("range");
      await point("excel.nameBox", "Clicking the Name Box");
      await pressLabel(`Typing ${ref}`, 700);
      xl.nameBox(id, ref);
      break;
    }
    case "typeCell": {
      const id = await book();
      await sheetTo(id, s("sheet"));
      await clickCell(id, s("cell"));
      await pressLabel(`Typing ${s("text")}`, 250);
      await typeText(id, s("text"));
      const then = s("then") || "down";
      await pressLabel(then === "right" ? "Pressing Tab" : then === "stay" ? "Pressing Enter" : "Pressing Enter", 400);
      xl.commit(id, then === "right" ? "right" : then === "stay" ? "none" : "down");
      break;
    }
    case "typeCells": {
      const id = await book();
      await sheetTo(id, s("sheet"));
      const rows = (a.rows as (string | number)[][]) ?? [];
      const start = pos(s("start"));
      await clickCell(id, s("start"));
      for (let i = 0; i < rows.length; i++) {
        for (let j = 0; j < rows[i].length; j++) {
          const v = String(rows[i][j] ?? "");
          if (v) {
            setGhost((g) => (g ? { ...g, label: `Typing ${v}`, press: false } : g));
            await typeText(id, v, 45);
          }
          const last = j === rows[i].length - 1;
          if (last) {
            xl.commit(id, "none");
            const p = { r: start.r + i + 1, c: start.c };
            xl.select(id, p, "single", "perform");
          } else if (v) xl.commit(id, "right");
          else xl.advance(id, "right");
          await sleep(90);
        }
      }
      break;
    }
    case "typeFormula": {
      const id = await book();
      await sheetTo(id, s("sheet"));
      await clickCell(id, s("cell"));
      const parts = (a.parts as (string | { click?: string; drag?: string; sheet?: string })[]) ?? [];
      for (const part of parts) {
        if (typeof part === "string") {
          setGhost((g) => (g ? { ...g, label: `Typing ${part}`, press: false } : g));
          await typeMore(id, part);
          continue;
        }
        if (part.sheet) {
          const i = x(id).wb.sheets.findIndex((q) => q.name.toLowerCase() === part.sheet!.toLowerCase());
          await point(`excel.sheet.${x(id).wb.sheets[i].name}`, `Clicking the ${part.sheet} sheet`);
          xl.switchSheet(id, i);
          await settle();
        }
        const ref = part.click ?? part.drag ?? "";
        const g = rng(ref);
        const b0 = await cellBox(id, { r: g.r0, c: g.c0 });
        if (b0) await ghostTo(b0.left + Math.min(b0.width / 2, 40), b0.top + b0.height / 2, part.drag ? `Dragging over ${ref}` : `Clicking ${ref}`);
        xl.point(id, { r0: g.r0, c0: g.c0, r1: g.r0, c1: g.c0 }, { r: g.r0, c: g.c0 }, x(id).wb.active);
        if (part.drag) {
          const b1 = await cellBox(id, { r: g.r1, c: g.c1 });
          if (b1) await ghostMove(b1.left + Math.min(b1.width / 2, 40), b1.top + b1.height / 2, `Dragging over ${ref}`, true);
          xl.point(id, g, { r: g.r0, c: g.c0 }, x(id).wb.active);
        }
        await sleep(250);
      }
      await pressLabel("Pressing Enter", 450);
      xl.commit(id, s("then") === "right" ? "right" : "down");
      break;
    }
    case "editCell": {
      const id = await book();
      await clickCell(id, s("cell"));
      await pressLabel("Pressing F2 to edit", 500);
      xl.startEdit(id, "edit");
      await sleep(200);
      xl.setEditText(id, "", 0);
      await typeMore(id, s("text"));
      await pressLabel("Pressing Enter", 400);
      xl.commit(id, "down");
      break;
    }
    case "clearCells": {
      const id = await book();
      await selectAny(id, str || s("range"));
      await pressLabel("Pressing Delete", 500);
      xl.clearContents(id);
      break;
    }
    case "putBackCells": {
      /* Before a step's own work: put the sheet back as the step starts it,
       * whatever was left in it (a fill dragged one row too far onto the
       * Total, a stray number), so the step is judged on what it does. */
      const path = s("path");
      if (path) {
        /* the workbook may have been closed, or another one be in front */
        const n = findByPath(st().fs, path);
        if (!n || n.kind !== "file") throw new Error(`No file at ${path}`);
        const w = front();
        if (!w || x(w.id).fileId !== n.id || w.minimised || st().wm.focus !== w.id) {
          await point("taskbar.excel", `Opening ${n.name}`);
          xl.openFile(n.id);
          await settle();
        }
      }
      const id = await book();
      await sheetTo(id, s("sheet"));
      const want = (a.want as Record<string, string>) ?? {};
      const keep = new Set(((a.keep as string[]) ?? []).map((c) => c.toUpperCase()));
      /* a cell whose worked-out number is already this is right, however it was written */
      const ok = (a.ok as Record<string, number>) ?? {};
      const differs = () => {
        const wb = x(id).wb;
        const si = wb.active;
        const shown = xl.workbook(id)?.sheets[si]?.cells ?? {};
        const keys = new Set([...Object.keys(wb.sheets[si].cells), ...Object.keys(want)]);
        return [...keys]
          .filter((key) => !keep.has(key))
          .filter((key) => !(key in ok && typeof shown[key]?.value === "number" && !shown[key]?.error && Math.abs((shown[key]!.value as number) - ok[key]) < 1e-9))
          .map((key) => ({ key, p: pos(key) }))
          .sort((p, q) => p.p.r - q.p.r || p.p.c - q.p.c)
          .filter(({ key, p }) => formulaBarText(wb, si, p.r, p.c) !== (want[key] ?? ""));
      };
      for (const { key } of differs()) {
        const to = want[key] ?? "";
        if (!to) {
          await clickCell(id, key);
          await pressLabel("Pressing Delete", 450);
          xl.clearContents(id);
          continue;
        }
        await clickCell(id, key);
        await pressLabel(`Typing ${to}`, 250);
        await typeText(id, to);
        await pressLabel("Pressing Enter", 400);
        xl.commit(id, "none");
      }
      if (differs().length) throw new Error(`Could not put back ${differs().map((d) => d.key).join(", ")}`);
      break;
    }
    case "autoSum": {
      const id = await book();
      await clickCell(id, s("cell"));
      await tab(id, "home");
      const fn = (s("fn") || "SUM") as "SUM";
      if (fn === "SUM") {
        await point("excel.rb.autosum", "Choosing AutoSum");
      } else {
        await point("excel.rb.autosum.more", `Opening the AutoSum list: ${fn === "AVERAGE" ? "Average" : fn === "COUNT" ? "Count Numbers" : fn === "MAX" ? "Max" : "Min"}`);
        await sleep(300);
      }
      xl.autoSum(id, fn);
      await sleep(900);
      await pressLabel("Pressing Enter to accept", 600);
      xl.commit(id, "down");
      break;
    }
    case "fillHandle": {
      const id = await book();
      const from = rng(s("from"));
      const to = rng(s("to"));
      await selectAny(id, s("from"));
      const h = find("excel.fillHandle");
      if (h) {
        const r = h.getBoundingClientRect();
        await ghostTo(r.left + r.width / 2, r.top + r.height / 2, "Pressing on the fill handle");
      }
      const target = { r0: Math.min(from.r0, to.r0), c0: Math.min(from.c0, to.c0), r1: Math.max(from.r1, to.r1), c1: Math.max(from.c1, to.c1) };
      const end = await cellBox(id, { r: target.r1, c: target.c1 });
      if (end) await ghostMove(end.left + end.width - 4, end.top + end.height - 4, "Dragging the fill handle", true);
      xl.fillTo(id, target, "drag");
      setGhost((g) => (g ? { ...g, label: "Letting go", press: false } : g));
      break;
    }
    case "fillDouble": {
      const id = await book();
      await selectAny(id, s("cell") || s("range"));
      const h = find("excel.fillHandle");
      if (h) {
        const r = h.getBoundingClientRect();
        await ghostTo(r.left + r.width / 2, r.top + r.height / 2, "Double-clicking the fill handle");
      }
      xl.fillDouble(id);
      break;
    }
    case "fillDown": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "home");
      await point("excel.rb.fill2", "Opening Fill");
      await sleep(300);
      await pressLabel("Choosing Down", 500);
      xl.fillDir(id, "down");
      break;
    }
    case "format": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "home");
      const what = s("what");
      const v = a.value;
      const btn: Record<string, [string, string, () => void]> = {
        bold: ["excel.rb.bold", "Choosing Bold", () => xl.toggle(id, "b")],
        italic: ["excel.rb.italic", "Choosing Italic", () => xl.toggle(id, "i")],
        underline: ["excel.rb.underline", "Choosing Underline", () => xl.toggle(id, "u")],
        currency: ["excel.rb.numberFormat", "Choosing Currency", () => xl.numberFormat(id, { type: "currency", dp: 2 })],
        accounting: ["excel.rb.accounting", "Choosing Accounting Number Format", () => xl.numberFormat(id, { type: "accounting", dp: 2 })],
        percent: ["excel.rb.percent", "Choosing Percent Style", () => xl.numberFormat(id, { type: "percent", dp: 0 })],
        comma: ["excel.rb.comma", "Choosing Comma Style", () => xl.numberFormat(id, { type: "accounting", dp: 2, symbol: "" })],
        shortDate: ["excel.rb.numberFormat", "Choosing Short Date", () => xl.numberFormat(id, { type: "shortDate" })],
        longDate: ["excel.rb.numberFormat", "Choosing Long Date", () => xl.numberFormat(id, { type: "longDate" })],
        general: ["excel.rb.numberFormat", "Choosing General", () => xl.numberFormat(id, { type: "general" })],
        incDecimal: ["excel.rb.incDecimal", "Choosing Increase Decimal", () => xl.decimals(id, 1)],
        decDecimal: ["excel.rb.decDecimal", "Choosing Decrease Decimal", () => xl.decimals(id, -1)],
        wrap: ["excel.rb.wrap", "Choosing Wrap Text", () => xl.toggle(id, "wrap")],
        mergeCenter: ["excel.rb.merge", "Choosing Merge & Centre", () => xl.merge(id, "center")],
        alignLeft: ["excel.rb.alignLeft", "Choosing Align Left", () => xl.style(id, "align", { h: "left" })],
        alignCenter: ["excel.rb.alignCenter", "Choosing Centre", () => xl.style(id, "align", { h: "center" })],
        alignRight: ["excel.rb.alignRight", "Choosing Align Right", () => xl.style(id, "align", { h: "right" })],
        borderAll: ["excel.rb.borders.more", "Choosing All Borders", () => xl.borders(id, "all")],
        borderBottom: ["excel.rb.borders", "Choosing Bottom Border", () => xl.borders(id, "bottom")],
        borderOutside: ["excel.rb.borders.more", "Choosing Outside Borders", () => xl.borders(id, "outside")],
        fill: ["excel.rb.fill", "Choosing Fill Colour", () => xl.style(id, "fill", { fill: String(v ?? "#FFFF00") }, v ?? "#FFFF00")],
        fontColor: ["excel.rb.fontColor", "Choosing Font Colour", () => xl.style(id, "fontColor", { color: String(v ?? "#FF0000") }, v ?? "#FF0000")],
        fontSize: ["excel.rb.fontSize", `Choosing size ${v}`, () => xl.style(id, "fontSize", { size: Number(v ?? 14) }, Number(v ?? 14))],
        increaseFont: ["excel.rb.growFont", "Choosing Increase Font Size", () => xl.fontSize(id, 1)],
      };
      const b = btn[what];
      if (!b) throw new Error(`Excel cannot format "${what}"`);
      await point(b[0], b[1]);
      b[2]();
      break;
    }
    case "cellStyle": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "home");
      await point("excel.rb.cellStyles", "Opening Cell Styles");
      await sleep(400);
      await pressLabel(`Choosing ${s("name")}`, 500);
      xl.cellStyle(id, s("name"));
      break;
    }
    case "formatPainter": {
      const id = await book();
      await selectAny(id, s("from"));
      await tab(id, "home");
      await point("excel.rb.painter", "Choosing Format Painter");
      xl.startPainter(id);
      await sleep(300);
      await selectAny(id, s("to"), "Brushing the format on");
      break;
    }
    case "resizeColumn": {
      const id = await book();
      const c = colIndex(s("col"));
      const edge = find(`excel.colEdge.${s("col").toUpperCase()}`);
      if (edge) {
        const r = edge.getBoundingClientRect();
        await ghostTo(r.left + r.width / 2, r.top + r.height / 2, a.autofit ? "Double-clicking the column's right edge" : "Dragging the column's right edge");
      }
      if (a.autofit) {
        const win = root.querySelector<HTMLElement>(`[data-win="${id}"] .xl-colheads`);
        win?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: edge ? edge.getBoundingClientRect().left + 4 : 0, clientY: edge ? edge.getBoundingClientRect().top + 4 : 0 }));
        await sleep(200);
      } else {
        const w = Number(s("width"));
        const sh = x(id).wb.sheets[x(id).wb.active];
        const cur = sh.colW[c] ?? 76;
        if (edge) {
          const r = edge.getBoundingClientRect();
          const k2 = r.width / 8 || 1;
          await ghostMove(r.left + r.width / 2 + (w - cur) * k2, r.top + r.height / 2, "Dragging the column's right edge", true);
        }
        xl.resize(id, "col", [c], w, "drag");
      }
      break;
    }
    case "resizeRow": {
      const id = await book();
      const r0 = Number(s("row")) - 1;
      await point(`excel.rowEdge.${r0 + 1}`, a.autofit ? "Double-clicking the row's bottom edge" : "Dragging the row's bottom edge");
      xl.resize(id, "row", [r0], a.autofit ? null : Number(s("height")), a.autofit ? "autofit" : "drag");
      break;
    }
    case "insertRows":
    case "deleteRows": {
      const id = await book();
      const at = Number(s("at")) - 1;
      const n = Number(s("count") || 1);
      await point(`excel.row.${at + 1}`, `Selecting row${n > 1 ? "s" : ""} ${at + 1}${n > 1 ? ` to ${at + n}` : ""}`);
      xl.selectRows(id, at, at + n - 1);
      await sleep(300);
      await point(`excel.row.${at + 1}`, "Right-clicking");
      await pressLabel(action === "insertRows" ? "Choosing Insert" : "Choosing Delete", 600);
      if (action === "insertRows") xl.insert(id, "row");
      else xl.remove(id, "row");
      break;
    }
    case "insertColumns":
    case "deleteColumns": {
      const id = await book();
      const at = colIndex(s("at"));
      const n = Number(s("count") || 1);
      await point(`excel.col.${colName(at)}`, `Selecting column ${colName(at)}`);
      xl.selectCols(id, at, at + n - 1);
      await sleep(300);
      await pressLabel(action === "insertColumns" ? "Right-click, Insert" : "Right-click, Delete", 700);
      if (action === "insertColumns") xl.insert(id, "col");
      else xl.remove(id, "col");
      break;
    }
    case "hideColumns": {
      const id = await book();
      const c0 = colIndex(s("col"));
      const c1 = s("to") ? colIndex(s("to")) : c0;
      await point(`excel.col.${colName(c0)}`, `Selecting column ${colName(c0)}`);
      xl.selectCols(id, c0, c1);
      await pressLabel("Right-click, Hide", 700);
      xl.hide(id, "col", true);
      break;
    }
    case "unhideColumns": {
      const id = await book();
      const c0 = colIndex(s("from"));
      const c1 = colIndex(s("to"));
      await point(`excel.col.${colName(c0)}`, `Selecting columns ${colName(c0)} to ${colName(c1)}`);
      xl.selectCols(id, c0, c1);
      await pressLabel("Right-click, Unhide", 700);
      xl.hide(id, "col", false);
      break;
    }
    case "sort": {
      const id = await book();
      const col = s("col");
      if (s("range")) await selectAny(id, s("range"));
      const g = s("range") ? rng(s("range")) : null;
      const row = g ? g.r0 + 1 : (x(id).sel[x(id).wb.sheets[x(id).wb.active].id]?.active.r ?? 1);
      await clickCell(id, `${col}${Math.max(2, row + (g ? 1 : 1))}`, `Clicking a cell in column ${col}`);
      await tab(id, "data");
      const dir = (s("dir") || "asc") as "asc" | "desc";
      await point(dir === "asc" ? "excel.rb.sortAZ" : "excel.rb.sortZA", dir === "asc" ? "Choosing Sort A to Z" : "Choosing Sort Z to A");
      xl.sortQuick(id, dir);
      break;
    }
    case "customSort": {
      const id = await book();
      if (s("range")) await selectAny(id, s("range"));
      await tab(id, "data");
      await point("excel.rb.sort", "Choosing Sort");
      xl.openSortDialog(id);
      await settle();
      const by = (a.by as { col: string; dir?: "asc" | "desc" }[]) ?? [];
      if (typeof a.header === "boolean" && (x(id).dialog as { header?: boolean })?.header !== a.header) {
        await point("excel.sort.header", "Ticking My data has headers");
        xl.patchDialog(id, { header: a.header });
      }
      const levels = [];
      for (let i = 0; i < by.length; i++) {
        if (i > 0) {
          await point("excel.sort.addLevel", "Choosing Add Level");
          await sleep(200);
        }
        await point(`excel.sort.col${Math.min(i, Math.max(0, levels.length))}`, `Choosing column ${by[i].col}`);
        levels.push({ col: colIndex(by[i].col), dir: by[i].dir ?? "asc" });
        xl.patchDialog(id, { levels: [...levels] });
        await sleep(250);
      }
      await point("excel.sort.ok", "Choosing OK");
      xl.sortDialogOk(id);
      break;
    }
    case "toggleFilter": {
      const id = await book();
      if (s("cell")) await clickCell(id, s("cell"));
      await tab(id, "data");
      await point("excel.rb.filter", "Choosing Filter");
      xl.toggleFilter(id);
      break;
    }
    case "filter": {
      const id = await book();
      const col = colIndex(s("col"));
      const sh = () => x(id).wb.sheets[x(id).wb.active];
      if (!sh().filter) {
        // Filter works on the data round the active cell: click into the column first.
        await clickCell(id, s("cell") || `${s("col").toUpperCase()}1`);
        await tab(id, "data");
        await point("excel.rb.filter", "Choosing Filter");
        xl.toggleFilter(id);
        await settle();
      }
      const btn = find(`excel.filter.${s("col").toUpperCase()}`);
      await point(`excel.filter.${s("col").toUpperCase()}`, `Opening the filter on column ${s("col").toUpperCase()}`);
      const r = btn?.getBoundingClientRect();
      const p = r ? toDesign(r.right, r.bottom) : { x: 600, y: 300 };
      const win = st().wm.wins.find((w) => w.id === id)!;
      void win;
      xl.openFilterMenu(id, col, p.x, p.y);
      await settle();
      if (a.number || a.text) {
        const num = a.number as { op: string; a: number; b?: number } | undefined;
        const txt = a.text as { op: string; text: string } | undefined;
        await point(num ? "excel.filterMenu.numberFilters" : "excel.filterMenu.textFilters", num ? "Choosing Number Filters" : "Choosing Text Filters");
        xl.closeFilterMenu(id);
        xl.setDialog(id, { kind: "customFilter", col, mode: num ? "number" : "text", op: num ? num.op : txt!.op, value: num ? String(num.a) : txt!.text, value2: num?.b !== undefined ? String(num.b) : "" });
        await settle();
        await point("excel.customFilter.ok", "Choosing OK");
        xl.closeDialog(id);
        xl.filterColumn(id, col, num ? { kind: "number", op: num.op as ">", a: Number(num.a), b: num.b } : { kind: "text", op: txt!.op as "contains", text: txt!.text });
        break;
      }
      const want = (a.values as string[]) ?? [];
      await point("excel.filterMenu.all", "Unticking Select All");
      xl.setFilterMenu(id, { ticks: [] });
      await sleep(250);
      for (const v of want) {
        await point(`excel.filterMenu.value.${v}`, `Ticking ${v}`);
        const cur = x(id).filterMenu?.ticks ?? [];
        xl.setFilterMenu(id, { ticks: [...cur, v] });
        await sleep(200);
      }
      await point("excel.filterMenu.ok", "Choosing OK");
      xl.filterColumn(id, col, { kind: "values", values: want });
      break;
    }
    case "clearFilter": {
      const id = await book();
      if (s("col")) {
        const col = colIndex(s("col"));
        const btn = find(`excel.filter.${s("col").toUpperCase()}`);
        await point(`excel.filter.${s("col").toUpperCase()}`, "Opening the filter");
        const r = btn?.getBoundingClientRect();
        const p = r ? toDesign(r.right, r.bottom) : { x: 600, y: 300 };
        xl.openFilterMenu(id, col, p.x, p.y);
        await settle();
        await point("excel.filterMenu.clear", "Choosing Clear Filter");
        xl.filterColumn(id, col, null);
      } else {
        await tab(id, "data");
        await point("excel.rb.clearFilter", "Choosing Clear");
        xl.clearFilters(id);
      }
      break;
    }
    case "removeDuplicates": {
      const id = await book();
      if (s("range")) await selectAny(id, s("range"));
      await tab(id, "data");
      await point("excel.rb.removeDup", "Choosing Remove Duplicates");
      xl.openRemoveDuplicates(id);
      await settle();
      if (Array.isArray(a.cols)) {
        await point("excel.removeDup.unselectAll", "Choosing Unselect All");
        xl.patchDialog(id, { cols: [] });
        const cols: number[] = [];
        for (const c of a.cols as string[]) {
          await point(`excel.removeDup.col.${c.toUpperCase()}`, `Ticking column ${c}`);
          cols.push(colIndex(c));
          xl.patchDialog(id, { cols: [...cols].sort((p, q) => p - q) });
        }
      }
      if (typeof a.header === "boolean") xl.patchDialog(id, { header: a.header });
      await point("excel.removeDup.ok", "Choosing OK");
      xl.removeDuplicatesOk(id);
      await settle();
      await point("excel.msg.ok", "Choosing OK");
      xl.closeDialog(id, "ok");
      break;
    }
    case "freeze": {
      const id = await book();
      const how = (str || s("how") || "topRow") as "topRow" | "firstColumn" | "panes";
      if (s("cell")) await clickCell(id, s("cell"));
      await tab(id, "view");
      await point("excel.rb.freeze", "Opening Freeze Panes");
      await sleep(300);
      await pressLabel(how === "topRow" ? "Choosing Freeze Top Row" : how === "firstColumn" ? "Choosing Freeze First Column" : "Choosing Freeze Panes", 600);
      xl.freeze(id, how);
      break;
    }
    case "addSheet": {
      const id = await book();
      await point("excel.addSheet", "Choosing New sheet (+)");
      xl.addSheet(id);
      break;
    }
    case "renameSheet": {
      const id = await book();
      // No "from": the sheet on show (the one + just added).
      const from = s("from") || x(id).wb.sheets[x(id).wb.active].name;
      const i = x(id).wb.sheets.findIndex((q) => q.name === from);
      if (i < 0) throw new Error(`There is no sheet called ${from}`);
      await point(`excel.sheet.${from}`, `Double-clicking the ${from} tab`);
      await pressLabel(`Typing ${s("to")}`, 900);
      xl.renameSheet(id, i, s("to"));
      break;
    }
    case "deleteSheet": {
      const id = await book();
      const name = str || s("name");
      const i = x(id).wb.sheets.findIndex((q) => q.name === name);
      await point(`excel.sheet.${name}`, `Right-clicking the ${name} tab`);
      await pressLabel("Choosing Delete", 600);
      xl.deleteSheet(id, i);
      await settle();
      if (x(id).dialog?.kind === "message") {
        await point("excel.msg.delete", "Choosing Delete");
        xl.closeDialog(id, "delete");
      }
      break;
    }
    case "switchSheet": {
      const id = await book();
      await sheetTo(id, str || s("name"));
      break;
    }
    case "moveSheet": {
      const id = await book();
      const i = x(id).wb.sheets.findIndex((q) => q.name === s("name"));
      await point(`excel.sheet.${s("name")}`, `Dragging the ${s("name")} tab`);
      await pressLabel("Dropping it in its new place", 700);
      xl.moveSheet(id, i, Number(s("to")));
      break;
    }
    case "insertChart": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "insert");
      const kind = (s("kind") || "column") as ChartKind;
      if (s("via") === "recommended") {
        await point("excel.rb.recCharts", "Choosing Recommended Charts");
        xl.openChartDialog(id, "recommended", kind);
        await settle();
        await point(`excel.chartDlg.${kind}`, "Choosing the chart");
        xl.patchDialog(id, { pick: kind });
        await point("excel.chartDlg.ok", "Choosing OK");
        xl.chartDialogOk(id);
      } else {
        await point(kind === "line" ? "excel.rb.chartLine" : kind === "pie" ? "excel.rb.chartPie" : kind === "bar" ? "excel.rb.chartBar" : "excel.rb.chartColumn", "Opening the chart list");
        await sleep(300);
        await pressLabel(kind === "column" ? "Choosing Clustered Column" : kind === "bar" ? "Choosing Clustered Bar" : kind === "line" ? "Choosing Line" : "Choosing Pie", 600);
        xl.insertChart(id, kind);
      }
      break;
    }
    case "chartTitle": {
      const id = await book();
      const sh = x(id).wb.sheets[x(id).wb.active];
      const ch = sh.charts.find((c) => c.id === s("id")) ?? sh.charts[sh.charts.length - 1];
      if (!ch) throw new Error("There is no chart on this sheet");
      await point(`excel.chart.${ch.id}`, "Clicking the chart");
      xl.selectChart(id, ch.id);
      await settle();
      if (s("via") === "click") {
        /* as a person does: click the title on the chart and type over it */
        await point(`excel.chart.${ch.id}.title`, "Clicking the title");
        await pressLabel(`Typing ${s("title")}`, 900);
        await pressLabel("Pressing Enter", 400);
        xl.updateChart(id, ch.id, { title: s("title") }, "title");
        break;
      }
      await point("excel.rb.addElement", "Choosing Add Chart Element");
      await pressLabel("Chart Title, Above Chart", 600);
      xl.setDialog(id, { kind: "chartTitle", chartId: ch.id, value: "" });
      await settle();
      await boxType("excel.chartTitle.value", s("title"), (t) => xl.patchDialog(id, { value: t }), "Typing the title");
      await point("excel.chartTitle.ok", "Choosing OK");
      xl.closeDialog(id);
      xl.updateChart(id, ch.id, { title: s("title") }, "title");
      break;
    }
    case "moveChart": {
      const id = await book();
      const sh = x(id).wb.sheets[x(id).wb.active];
      const ch = sh.charts.find((c) => c.id === s("id")) ?? sh.charts[sh.charts.length - 1];
      if (!ch) throw new Error("There is no chart on this sheet");
      await point(`excel.chart.${ch.id}`, "Dragging the chart");
      xl.selectChart(id, ch.id);
      await pressLabel("Dropping it", 600);
      xl.updateChart(id, ch.id, { x: Number(s("x")), y: Number(s("y")) }, "moved");
      break;
    }
    case "formatAsTable": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "home");
      await point("excel.rb.formatTable", "Opening Format as Table");
      await sleep(400);
      const style = s("style") || "Blue, Table Style Medium 2";
      await pressLabel(`Choosing ${style.split(",")[0]}`, 500);
      xl.openTableDialog(id, style);
      await settle();
      if (typeof a.header === "boolean") xl.patchDialog(id, { header: a.header });
      await point("excel.tableDlg.ok", "Choosing OK");
      xl.tableOk(id);
      break;
    }
    case "conditionalFormat": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "home");
      await point("excel.rb.condFmt", "Opening Conditional Formatting");
      await sleep(300);
      const kind = s("kind") as CfKind;
      await pressLabel("Highlight Cells Rules", 600);
      xl.openCf(id, kind);
      await settle();
      if (kind !== "scale") {
        if (kind !== "duplicate") await boxType("excel.cf.value", s("a"), (t) => xl.patchDialog(id, { a: t }), `Typing ${s("a")}`);
        if (kind === "between") await boxType("excel.cf.value2", s("b"), (t) => xl.patchDialog(id, { b: t }), `Typing ${s("b")}`);
        if (s("look")) xl.patchDialog(id, { look: s("look") as CfLook });
        await point("excel.cf.ok", "Choosing OK");
        xl.cfOk(id);
      }
      break;
    }
    case "dataValidation": {
      const id = await book();
      await selectAny(id, s("range"));
      await tab(id, "data");
      await point("excel.rb.validation", "Choosing Data Validation");
      xl.openValidation(id);
      await settle();
      await boxType("excel.dv.source", ((a.items as string[]) ?? []).join(","), (t) => xl.patchDialog(id, { source: t }), "Typing the choices");
      await point("excel.dv.ok", "Choosing OK");
      xl.validationOk(id);
      break;
    }
    case "excelCopy": {
      const id = await book();
      await selectAny(id, str || s("range"));
      await pressLabel(a.cut ? "Pressing Ctrl+X (Cut)" : "Pressing Ctrl+C (Copy)", 600);
      xl.copy(id, !!a.cut);
      break;
    }
    case "excelPaste": {
      const id = await book();
      await clickCell(id, str || s("cell"));
      await pressLabel("Pressing Ctrl+V (Paste)", 600);
      xl.paste(id, (s("mode") || "all") as "all");
      break;
    }
    case "excelUndo":
    case "excelRedo": {
      const id = await book();
      await point(action === "excelUndo" ? "excel.qat.undo" : "excel.qat.redo", action === "excelUndo" ? "Choosing Undo (Ctrl+Z)" : "Choosing Redo (Ctrl+Y)");
      if (action === "excelUndo") xl.undo(id);
      else xl.redo(id);
      break;
    }
    case "excelSave": {
      const id = await book();
      await point("excel.qat.save", "Pressing Ctrl+S (Save)");
      xl.save(id);
      await settle();
      if (x(id).dialog?.kind === "save") {
        await boxType("excel.saveBox.name", s("name") || "Book1", (t) => xl.patchDialog(id, { name: t }), "Typing the file name");
        const folder = s("folder") || "Documents";
        await point("excel.saveBox.folder", `Choosing ${folder}`);
        xl.patchDialog(id, { folder });
        await point("excel.saveBox.save", "Choosing Save");
        xl.saveDialogOk(id, s("name") || "Book1", folder, "save");
        await settle();
        if (x(id).dialog?.kind === "message") {
          await point("excel.msg.yes", "Choosing Yes to replace it");
          xl.closeDialog(id, "yes");
        }
      }
      break;
    }
    case "excelSaveAs": {
      const id = await book();
      await pressLabel("Pressing F12 (Save As)", 600);
      xl.saveAsDialog(id);
      await settle();
      if (s("type") === "csv") {
        await point("saveas.type", "Choosing CSV");
        ctl.fdSetType("csv");
      }
      const parts = (s("folder") || "Documents").split("/");
      await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
      const top = findByPath(st().fs, parts[0]);
      if (top) ctl.fdNavigate(top.id);
      await settle();
      for (let i = 1; i < parts.length; i++) {
        await point(`saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
        const n = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
        if (n) ctl.fdNavigate(n.id);
        await settle();
      }
      await point("saveas.filename", "Typing the file name");
      let t = "";
      for (const ch of s("name")) {
        t += ch;
        ctl.fdSetName(t);
        await sleep(55);
      }
      await point("saveas.save", "Choosing Save");
      ctl.fdCommit(false);
      await settle();
      if (st().fileDialog?.confirm) {
        await point("replace.yes", "Choosing Yes to replace it");
        ctl.fdConfirm(true);
      }
      break;
    }
    case "excelClose": {
      const w = front();
      if (!w) break;
      const id = w.id;
      await point("window.excel.close", "Closing Excel");
      ctl.closeWin(id);
      await settle();
      const d = x(id)?.dialog;
      if (d?.kind === "save") {
        const choice = (s("choice") || "save") as "save" | "dontSave" | "cancel";
        if (choice === "save" && d.isNew) {
          await boxType("excel.saveBox.name", s("name") || d.name, (t) => xl.patchDialog(id, { name: t }), "Typing the file name");
        }
        await point(`excel.saveBox.${choice}`, choice === "save" ? "Choosing Save" : choice === "dontSave" ? "Choosing Don't Save" : "Choosing Cancel");
        xl.saveDialogOk(id, s("name") || d.name, s("folder") || "Documents", choice);
      }
      break;
    }
    case "find": {
      const id = await book();
      await pressLabel("Pressing Ctrl+F", 500);
      xl.openFind(id, "find");
      await settle();
      await boxType("excel.find.what", str || s("query"), (t) => xl.patchDialog(id, { query: t }), "Typing what to find");
      await point("excel.find.next", "Choosing Find Next");
      xl.findNext(id);
      await settle();
      await point("excel.find.close", "Closing the box");
      xl.closeDialog(id);
      break;
    }
    case "zoom": {
      const id = await book();
      await point("excel.zoomSlider", "Dragging the zoom slider");
      xl.setZoom(id, Number(str || s("zoom")));
      break;
    }
    case "excelTab": {
      const id = await ensure();
      await tab(id, (str || s("tab")) as ExcelState["tab"]);
      break;
    }
    case "insertPicture": {
      const id = await book();
      const path = str || s("path");
      const n = findByPath(st().fs, path);
      if (!n) throw new Error(`Nothing at ${path}`);
      if (s("cell")) await clickCell(id, s("cell"));
      await tab(id, "insert");
      await point("excel.rb.illustrations", "Opening Illustrations");
      await pressLabel("Pictures, This Device", 600);
      xl.pictureDialog(id);
      await settle();
      const parts = path.split("/");
      for (let i = 0; i < parts.length - 1; i++) {
        await point(i === 0 ? `saveas.nav.${parts[0]}` : `saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
        const f = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
        if (f) ctl.fdNavigate(f.id);
        await settle();
      }
      await point(`saveas.item.${n.name}`, `Choosing ${n.name}`);
      ctl.fdSelect(n.id);
      await point("saveas.save", "Choosing Insert");
      ctl.fdCommit(false);
      break;
    }
    case "exportPdf": {
      const id = await book();
      await point("excel.tab.file", "Opening the File tab");
      xl.openBackstage(id, "export");
      await settle();
      await point("excel.bs.createPdf", "Choosing Create PDF/XPS");
      xl.pdfDialog(id);
      await settle();
      if (s("folder")) {
        const parts = s("folder").split("/");
        for (let i = 0; i < parts.length; i++) {
          await point(i === 0 ? `saveas.nav.${parts[0]}` : `saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
          const f = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
          if (f) ctl.fdNavigate(f.id);
          await settle();
        }
      }
      if (s("name")) {
        await point("saveas.filename", "Typing the file name");
        let t = "";
        for (const ch of s("name")) {
          t += ch;
          ctl.fdSetName(t);
          await sleep(55);
        }
      }
      await point("saveas.save", "Choosing Publish");
      ctl.fdCommit(false);
      await settle();
      if (st().fileDialog?.confirm) {
        await point("replace.yes", "Choosing Yes to replace it");
        ctl.fdConfirm(true);
      }
      break;
    }
    default:
      throw new Error(`Excel cannot "${action}" yet`);
  }
  void root;
}
