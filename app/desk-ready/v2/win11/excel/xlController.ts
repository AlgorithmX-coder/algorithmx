/* Excel's controller: every user-level action in the practice Excel (select,
 * type, format, fill, sort, filter, chart, save) as a method that changes
 * the window's state through the pure workbook reducer and writes the event
 * log. No React here; the components and "Do it for me" both call these. */

import { MAX_COLS, MAX_ROWS, addr, colName, inRange, isSingle, norm, parseRange, rangeText, single, type Pos, type Range } from "./addr";
import { argumentAt, formulaProblem, functionsStarting, tokenize } from "./formula";
import { csvOf, readWorkbook, writeWorkbook } from "./file";
import { BOOKS } from "./books";
import { fillDoubleEnd } from "./fillRange";
import {
  CF_LOOKS,
  compute,
  copyRange,
  clipFromText,
  currentRegion,
  displayText,
  duplicateRows,
  formulaBarText,
  looksLikeHeader,
  newWorkbook,
  sheetNameProblem,
  usedSize,
  valueOf,
  visibleRows,
  wbReducer,
  workbookOut,
  colWidth,
  rowHeight,
  type CfKind,
  type CfLook,
  type ChartKind,
  type FilterCrit,
  type PasteMode,
  type Style,
  type WbAction,
  type Workbook,
} from "./workbook";
import { isErr, serialFromMs, type NumFmt } from "./values";
import type { BackstagePage, ExcelState, WorkbookView, XlDialog, XlEdit, XlSel, XlTab } from "./state";
import { applyFs, childrenOf, extOf, findByPath, getNode, isInBin, knownFolderId, pathOf, type SimFs } from "../fs";
import type { WmAction } from "../wm";
import type { EventInput, SimState } from "../types";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface ExcelBase {
  get: Get;
  set: SetS;
  emit: Emit;
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeWin: (id: string, force?: boolean) => void;
  closeTransient: () => void;
  info: (topic: string) => void;
}

let seq = 0;
let books = 0;

export interface ExcelSnap {
  wb: Workbook;
  dirty: boolean;
  name: string;
  fileId: string | null;
  format: "xlsx" | "csv";
  sel: ExcelState["sel"];
  scroll: ExcelState["scroll"];
  protectedView: boolean;
  start: boolean;
  zoom: number;
  bounds?: { x: number; y: number; w: number; h: number };
  maximised?: boolean;
}

const EMPTY_SEL: XlSel = { ranges: [{ r0: 0, c0: 0, r1: 0, c1: 0 }], active: { r: 0, c: 0 }, anchor: { r: 0, c: 0 } };

export function newExcelState(wb: Workbook, opts: Partial<ExcelState> = {}): ExcelState {
  return {
    kind: "excel",
    start: false,
    wb,
    fileId: null,
    name: "Book1",
    format: "xlsx",
    saved: wb,
    protectedView: false,
    sel: {},
    scroll: {},
    edit: null,
    undo: [],
    redo: [],
    ants: null,
    tab: "home",
    backstage: null,
    zoom: 100,
    dialog: null,
    filterMenu: null,
    chartSel: null,
    painter: null,
    closing: false,
    view: { gridlines: true, headings: true, formulaBar: true, formulas: false },
    bookNo: 1,
    toast: null,
    ...opts,
  };
}

export const isDirty = (x: ExcelState) => !x.start && x.wb !== x.saved;

/** Text for a selection: "A1:B5" or "A1:A3,C1". */
export const selText = (sel: XlSel) => sel.ranges.map(rangeText).join(",");

/** Excel's title text: "Book1 - Excel" or "Delivery log.xlsx - Excel". */
export const excelTitle = (x: ExcelState) => (x.start ? "Excel" : `${x.name} - Excel`);

export type ExcelController = ReturnType<typeof createExcelController>;

export function createExcelController(b: ExcelBase) {
  const { get, set, emit, now } = b;
  const today = () => serialFromMs(now());

  /* ----- state helpers ----- */

  const xlOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "excel" ? a : undefined;
  };
  const patch = (id: string, fn: (x: ExcelState) => ExcelState) =>
    set((s) => {
      const a = s.apps[id];
      return a?.kind === "excel" ? { ...s, apps: { ...s.apps, [id]: fn(a) } } : s;
    });
  const sheetOf = (x: ExcelState) => x.wb.sheets[x.wb.active];
  const selOf = (x: ExcelState): XlSel => x.sel[sheetOf(x).id] ?? EMPTY_SEL;
  const activeRange = (x: ExcelState) => selOf(x).ranges[selOf(x).ranges.length - 1];
  const sheetName = (x: ExcelState) => sheetOf(x).name;
  const comp = (x: ExcelState) => compute(x.wb, today());

  /** Clamp the selection inside the sheet for actions on whole columns. */
  const usedClamp = (x: ExcelState, g: Range): Range => {
    const used = usedSize(sheetOf(x));
    return { ...g, r1: g.r1 >= MAX_ROWS - 1 ? Math.max(g.r0, used.rows - 1) : g.r1, c1: g.c1 >= MAX_COLS - 1 ? Math.max(g.c0, used.cols - 1) : g.c1 };
  };

  function toast(id: string, text: string) {
    const t = ++seq;
    patch(id, (x) => ({ ...x, toast: { id: t, text } }));
    setTimeout(() => patch(id, (x) => (x.toast?.id === t ? { ...x, toast: null } : x)), 6000);
  }

  function message(id: string, title: string, body: string, buttons: { id: string; label: string; primary?: boolean; run?: () => void }[] = [{ id: "ok", label: "OK", primary: true }], icon: "warning" | "info" | "error" | "question" = "warning") {
    patch(id, (x) => ({ ...x, dialog: { kind: "message", title, body, icon, buttons } }));
  }
  function closeDialog(id: string, buttonId?: string) {
    const d = xlOf(id)?.dialog;
    patch(id, (x) => ({ ...x, dialog: null }));
    if (d?.kind === "message") {
      emit({ type: "excelPrompt", windowId: id, prompt: d.title, choice: buttonId ?? "close" });
      d.buttons.find((x) => x.id === buttonId)?.run?.();
    }
  }
  function setDialog(id: string, d: XlDialog | null) {
    patch(id, (x) => ({ ...x, dialog: d }));
  }
  function patchDialog(id: string, p: Partial<XlDialog>) {
    patch(id, (x) => (x.dialog ? { ...x, dialog: { ...x.dialog, ...p } as XlDialog } : x));
  }

  const blocked = (id: string) => {
    const x = xlOf(id);
    if (!x) return true;
    if (x.protectedView) {
      toast(id, "This file is in Protected View. To change it, select Enable Editing on the yellow bar.");
      return true;
    }
    return false;
  };

  /** Change the workbook with an undo step. */
  function change(id: string, what: string, fn: (wb: Workbook) => Workbook, opts: { keepAnts?: boolean; sel?: XlSel } = {}): boolean {
    const x = xlOf(id);
    if (!x || blocked(id)) return false;
    const before = x.wb;
    const after = fn(before);
    if (after === before) return false;
    const sh = sheetOf(x);
    patch(id, (y) => ({
      ...y,
      wb: after,
      undo: [...y.undo, { wb: before, what, sheet: sh.id, sel: selOf(y) }].slice(-100),
      redo: [],
      ants: opts.keepAnts ? y.ants : null,
      sel: opts.sel ? { ...y.sel, [sheetOf({ ...y, wb: after }).id]: opts.sel } : y.sel,
    }));
    return true;
  }
  const act = (id: string, what: string, a: WbAction, opts?: { keepAnts?: boolean; sel?: XlSel }) => change(id, what, (wb) => wbReducer(wb, a), opts);

  /** cellEdited for every cell whose formula-bar text changed in a range. */
  function emitEdits(id: string, before: Workbook, ranges: Range[], via: "typed" | "paste" | "fill" | "delete" | "autosum" | "replace" | "undo", raw?: (key: string) => string, how?: "typed" | "edit" | "bar") {
    const x = xlOf(id);
    if (!x) return;
    const si = x.wb.active;
    const after = x.wb;
    const c = compute(after, today());
    let n = 0;
    for (const g0 of ranges) {
      const g = usedClamp(x, g0);
      for (let r = g.r0; r <= g.r1 && n < 400; r++)
        for (let col = g.c0; col <= g.c1 && n < 400; col++) {
          const b0 = formulaBarText(before, si, r, col);
          const a0 = formulaBarText(after, si, r, col);
          if (b0 === a0) continue;
          n++;
          const v = valueOf(after, c, si, r, col);
          const key = addr(r, col);
          emit({ type: "cellEdited", windowId: id, sheet: sheetName(x), addr: key, before: b0, after: a0, raw: raw ? raw(key) : a0, kind: a0 === "" ? "empty" : a0.startsWith("=") ? "formula" : "value", via, ...(how ? { how } : {}), value: isErr(v) ? v.e : (v as number | string | boolean | null), text: displayText(after, c, si, r, col) });
        }
    }
  }

  /* ----- windows ----- */

  function newWindow(x: ExcelState): string {
    b.closeTransient();
    const id = `excel-${get().wm.opened + 1}`;
    set((s) => ({ ...s, apps: { ...s.apps, [id]: x }, anim: { ...s.anim, [id]: "open" } }));
    // Excel opens large and on screen, a little lower and right for each new window.
    const step = (get().wm.wins.filter((w) => w.app === "excel").length % 4) * 22;
    b.wm({ type: "open", id, app: "excel", title: excelTitle(x), bounds: { x: 46 + step, y: 10 + step, w: 1150, h: 636 } });
    emit({ type: "opened", app: "excel", windowId: id, path: x.fileId ? pathOf(get().fs, x.fileId) : undefined });
    return id;
  }
  const retitle = (id: string) => {
    const x = xlOf(id);
    if (x) b.wm({ type: "setTitle", id, title: excelTitle(x) });
  };

  /** Excel from the taskbar or Start: the Start screen. */
  function open(): string {
    const existing = get().wm.wins.filter((w) => w.app === "excel").sort((p, q) => q.z - p.z)[0];
    if (existing) {
      b.focusWin(existing.id);
      return existing.id;
    }
    return newWindow(newExcelState(newWorkbook(), { start: true, tab: "home", backstage: "home" }));
  }
  /** A new blank workbook (from the Start screen or File > New). */
  function blank(fromId?: string): string {
    books++;
    const wb = newWorkbook();
    const name = `Book${books}`;
    const from = fromId ? xlOf(fromId) : undefined;
    let id: string;
    if (from?.start) {
      id = fromId!;
      patch(id, (x) => ({ ...newExcelState(wb, { name, bookNo: books }), zoom: x.zoom }));
      retitle(id);
    } else id = newWindow(newExcelState(wb, { name, bookNo: books }));
    emit({ type: "workbookOpened", windowId: id, path: null, name, via: "new", sheets: ["Sheet1"] });
    return id;
  }

  const openWindowFor = (fileId: string) => Object.entries(get().apps).find(([, a]) => a.kind === "excel" && a.fileId === fileId)?.[0];

  /** The workbook in a file, or (for a file with no workbook in it yet) the
   * Northfield workbook of that name, so nothing opens empty by surprise. */
  function bookFromFile(name: string, content: string | undefined): { wb: Workbook; format: "xlsx" | "csv" } {
    if (!content && BOOKS[name]) return { wb: BOOKS[name](), format: "xlsx" };
    return readWorkbook(name, content, today());
  }

  function openFile(nodeId: string, fromId?: string): string | undefined {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || n.kind !== "file") return undefined;
    const already = openWindowFor(nodeId);
    if (already) {
      b.focusWin(already);
      patch(already, (x) => ({ ...x, backstage: null }));
      return already;
    }
    const { wb, format } = bookFromFile(n.name, n.content);
    const x = newExcelState(wb, { fileId: n.id, name: n.name, format });
    let id: string;
    const from = fromId ? xlOf(fromId) : undefined;
    // From the Start screen, the file opens in the same window.
    if (from && (from.start || (!isDirty(from) && !from.fileId && from.undo.length === 0))) {
      id = fromId!;
      patch(id, () => x);
      retitle(id);
      b.focusWin(id);
    } else id = newWindow(x);
    emit({ type: "workbookOpened", windowId: id, path: pathOf(fs, n.id), name: n.name, via: "file", sheets: wb.sheets.map((s) => s.name) });
    return id;
  }

  /** An attachment: a temporary copy in Protected View, as Excel does. */
  function openText(name: string, content: string | undefined): string {
    const { wb, format } = bookFromFile(name, content);
    const id = newWindow(newExcelState(wb, { name, format, protectedView: true }));
    emit({ type: "workbookOpened", windowId: id, path: null, name, via: "attachment", sheets: wb.sheets.map((s) => s.name) });
    return id;
  }

  function enableEditing(id: string) {
    const x = xlOf(id);
    if (!x?.protectedView) return;
    patch(id, (y) => ({ ...y, protectedView: false }));
    emit({ type: "editingEnabled", windowId: id, name: x.name });
  }

  /** Close, asking about unsaved changes first. Returns true when it closed. */
  function requestClose(id: string): boolean {
    const x = xlOf(id);
    if (!x) return true;
    if (x.edit) commit(id, "none");
    const y = xlOf(id)!;
    if (isDirty(y) && !y.protectedView) {
      b.focusWin(id);
      patch(id, (z) => ({ ...z, closing: true, backstage: null, dialog: { kind: "save", name: z.name.replace(/\.(xlsx|csv)$/i, ""), closing: true, isNew: !z.fileId } }));
      return false;
    }
    b.closeWin(id, true);
    return true;
  }

  /* ----- selection ----- */

  function setSel(id: string, sel: XlSel, via: Parameters<typeof emitSel>[2] | null = "click") {
    const x = xlOf(id);
    if (!x) return;
    const sh = sheetOf(x);
    const old = x.sel[sh.id];
    patch(id, (y) => ({ ...y, sel: { ...y.sel, [sh.id]: sel }, chartSel: null, filterMenu: null }));
    if (via && (!old || selText(old) !== selText(sel) || old.active.r !== sel.active.r || old.active.c !== sel.active.c)) emitSel(id, sel, via);
    applyPainter(id);
  }
  function emitSel(id: string, sel: XlSel, via: "click" | "drag" | "keyboard" | "nameBox" | "header" | "all" | "find" | "perform") {
    const x = xlOf(id);
    if (!x) return;
    emit({ type: "cellSelected", windowId: id, sheet: sheetName(x), range: selText(sel), active: addr(sel.active.r, sel.active.c), via });
  }

  /** Click (single), Shift+click (extend) or Ctrl+click (add a range). */
  function select(id: string, p: Pos, mode: "single" | "extend" | "add" = "single", via: "click" | "drag" | "keyboard" | "perform" | null = "click") {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    let next: XlSel;
    if (mode === "extend") next = { ...sel, ranges: [...sel.ranges.slice(0, -1), norm(sel.anchor, p)] };
    else if (mode === "add") next = { ranges: [...sel.ranges, single(p)], active: p, anchor: p };
    else next = { ranges: [single(p)], active: p, anchor: p };
    setSel(id, expandMerges(x, next), via);
  }
  /** Drag over cells: the last range grows from the anchor. No event until the end. */
  function dragTo(id: string, p: Pos, emitNow = false) {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    const next = expandMerges(x, { ...sel, ranges: [...sel.ranges.slice(0, -1), norm(sel.anchor, p)] });
    setSel(id, next, emitNow ? "drag" : null);
  }
  function dragEnd(id: string) {
    const x = xlOf(id);
    if (x) emitSel(id, selOf(x), "drag");
    applyPainter(id);
  }
  /** A selection covering merged cells covers all of each merge. */
  function expandMerges(x: ExcelState, sel: XlSel): XlSel {
    const sh = sheetOf(x);
    if (!sh.merges.length) return sel;
    const ranges = sel.ranges.map((g) => {
      let out = { ...g };
      for (let k = 0; k < 4; k++)
        for (const m of sh.merges) {
          if (m.r1 < out.r0 || m.r0 > out.r1 || m.c1 < out.c0 || m.c0 > out.c1) continue;
          out = { r0: Math.min(out.r0, m.r0), c0: Math.min(out.c0, m.c0), r1: Math.max(out.r1, m.r1), c1: Math.max(out.c1, m.c1) };
        }
      return out;
    });
    return { ...sel, ranges };
  }
  function selectRange(id: string, g: Range, via: "click" | "drag" | "keyboard" | "nameBox" | "header" | "all" | "find" | "perform" = "click", add = false) {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    const active = { r: g.r0, c: g.c0 };
    const next: XlSel = add ? { ranges: [...sel.ranges, g], active, anchor: active } : { ranges: [g], active, anchor: active };
    setSel(id, next, via);
  }
  function selectCols(id: string, c0: number, c1: number, mode: "single" | "extend" | "add" = "single") {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    const top = x.scroll[sheetOf(x).id]?.top ?? 0;
    if (mode === "extend") {
      const a = sel.anchor.c;
      setSel(id, { ...sel, ranges: [...sel.ranges.slice(0, -1), { r0: 0, r1: MAX_ROWS - 1, c0: Math.min(a, c1), c1: Math.max(a, c1) }] }, "header");
      return;
    }
    const g = { r0: 0, r1: MAX_ROWS - 1, c0, c1 };
    const active = { r: top, c: c0 };
    setSel(id, mode === "add" ? { ranges: [...sel.ranges, g], active, anchor: active } : { ranges: [g], active, anchor: active }, "header");
  }
  function selectRows(id: string, r0: number, r1: number, mode: "single" | "extend" | "add" = "single") {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    if (mode === "extend") {
      const a = sel.anchor.r;
      setSel(id, { ...sel, ranges: [...sel.ranges.slice(0, -1), { c0: 0, c1: MAX_COLS - 1, r0: Math.min(a, r1), r1: Math.max(a, r1) }] }, "header");
      return;
    }
    const g = { c0: 0, c1: MAX_COLS - 1, r0, r1 };
    const active = { r: r0, c: x.scroll[sheetOf(x).id]?.left ?? 0 };
    setSel(id, mode === "add" ? { ranges: [...sel.ranges, g], active, anchor: active } : { ranges: [g], active, anchor: active }, "header");
  }
  /** Ctrl+A: the data around the cell first, then the whole sheet. */
  function selectAll(id: string, whole = false) {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    const region = currentRegion(sheetOf(x), sel.active);
    const isRegion = sel.ranges.length === 1 && rangeText(sel.ranges[0]) === rangeText(region);
    const g = whole || isSingle(region) || isRegion ? { r0: 0, c0: 0, r1: MAX_ROWS - 1, c1: MAX_COLS - 1 } : region;
    setSel(id, { ranges: [g], active: sel.active, anchor: { r: g.r0, c: g.c0 } }, "all");
  }
  /** The Name Box: jump to (and select) an address. */
  function nameBox(id: string, text: string): boolean {
    const x = xlOf(id);
    if (!x) return false;
    const g = parseRange(text);
    if (!g) {
      message(id, "Microsoft Excel", "The reference isn't valid.", undefined, "error");
      return false;
    }
    setSel(id, { ranges: [g], active: { r: g.r0, c: g.c0 }, anchor: { r: g.r0, c: g.c0 } }, "nameBox");
    reveal(id, { r: g.r0, c: g.c0 });
    return true;
  }

  const isHidden = (x: ExcelState, axis: "row" | "col", i: number) => (axis === "row" ? rowHeight(sheetOf(x), i) === 0 : colWidth(sheetOf(x), i) === 0);
  const filled = (x: ExcelState, r: number, c: number) => {
    const cell = sheetOf(x).cells[addr(r, c)];
    return !!cell && (cell.f !== undefined || (cell.v !== undefined && cell.v !== null && cell.v !== ""));
  };

  /** Where Ctrl+arrow lands, Excel's way: to the end of a run of data, or
   * the next data, or the edge of the sheet. */
  function edgeFrom(x: ExcelState, p: Pos, dr: number, dc: number): Pos {
    const maxR = MAX_ROWS - 1;
    const maxC = MAX_COLS - 1;
    const ok = (q: Pos) => q.r >= 0 && q.c >= 0 && q.r <= maxR && q.c <= maxC;
    const step = (q: Pos) => ({ r: q.r + dr, c: q.c + dc });
    let q = step(p);
    if (!ok(q)) return p;
    const used = usedSize(sheetOf(x));
    if (filled(x, p.r, p.c) && filled(x, q.r, q.c)) {
      while (ok(step(q)) && filled(x, step(q).r, step(q).c)) q = step(q);
      return q;
    }
    while (ok(q) && !filled(x, q.r, q.c)) {
      // Past the data there is nothing more to find: go to the sheet's edge.
      if ((dr > 0 && q.r >= used.rows) || (dc > 0 && q.c >= used.cols)) return dr > 0 ? { r: maxR, c: p.c } : { r: p.r, c: maxC };
      if (!ok(step(q))) return q;
      q = step(q);
    }
    return ok(q) ? q : p;
  }

  /** Arrow keys (with Shift to extend, Ctrl to jump). */
  function move(id: string, dr: number, dc: number, opts: { extend?: boolean; jump?: boolean } = {}) {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    // Extending moves the far corner; plain arrows move the active cell.
    const from = opts.extend ? farCorner(sel) : sel.active;
    let p: Pos;
    if (opts.jump) p = edgeFrom(x, from, dr, dc);
    else {
      p = { r: from.r + dr, c: from.c + dc };
      while (p.r > 0 && p.r < MAX_ROWS - 1 && dr && isHidden(x, "row", p.r)) p = { ...p, r: p.r + dr };
      while (p.c > 0 && p.c < MAX_COLS - 1 && dc && isHidden(x, "col", p.c)) p = { ...p, c: p.c + dc };
    }
    p = { r: Math.max(0, Math.min(MAX_ROWS - 1, p.r)), c: Math.max(0, Math.min(MAX_COLS - 1, p.c)) };
    if (opts.extend) setSel(id, expandMerges(x, { ...sel, ranges: [...sel.ranges.slice(0, -1), norm(sel.anchor, p)] }), "keyboard");
    else {
      // Leaving a merged cell steps past the whole merge.
      const m = sheetOf(x).merges.find((g) => inRange(g, from.r, from.c));
      if (m && !opts.jump) p = { r: dr > 0 ? m.r1 + 1 : dr < 0 ? m.r0 - 1 : from.r, c: dc > 0 ? m.c1 + 1 : dc < 0 ? m.c0 - 1 : from.c };
      p = { r: Math.max(0, p.r), c: Math.max(0, p.c) };
      setSel(id, { ranges: [single(p)], active: p, anchor: p }, "keyboard");
    }
    reveal(id, opts.extend ? p : p);
  }
  function farCorner(sel: XlSel): Pos {
    const g = sel.ranges[sel.ranges.length - 1];
    return { r: g.r0 === sel.anchor.r ? g.r1 : g.r0, c: g.c0 === sel.anchor.c ? g.c1 : g.c0 };
  }
  function goHome(id: string, ctrl: boolean) {
    const x = xlOf(id);
    if (!x) return;
    const sh = sheetOf(x);
    const fr = sh.freeze?.rows ?? 0;
    const fc = sh.freeze?.cols ?? 0;
    const p = ctrl ? { r: fr, c: fc } : { r: selOf(x).active.r, c: fc };
    setSel(id, { ranges: [single(p)], active: p, anchor: p }, "keyboard");
    reveal(id, p, true);
  }
  function goEnd(id: string) {
    const x = xlOf(id);
    if (!x) return;
    const used = usedSize(sheetOf(x));
    const p = { r: Math.max(0, used.rows - 1), c: Math.max(0, used.cols - 1) };
    setSel(id, { ranges: [single(p)], active: p, anchor: p }, "keyboard");
    reveal(id, p);
  }
  /** Enter / Tab: move the active cell, inside a multi-cell selection when there is one. */
  function advance(id: string, dir: "down" | "up" | "right" | "left") {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    const g = sel.ranges[sel.ranges.length - 1];
    if (sel.ranges.length === 1 && !isSingle(g)) {
      let { r, c } = sel.active;
      if (dir === "down") {
        r++;
        if (r > g.r1) {
          r = g.r0;
          c = c + 1 > g.c1 ? g.c0 : c + 1;
        }
      } else if (dir === "up") {
        r--;
        if (r < g.r0) {
          r = g.r1;
          c = c - 1 < g.c0 ? g.c1 : c - 1;
        }
      } else if (dir === "right") {
        c++;
        if (c > g.c1) {
          c = g.c0;
          r = r + 1 > g.r1 ? g.r0 : r + 1;
        }
      } else {
        c--;
        if (c < g.c0) {
          c = g.c1;
          r = r - 1 < g.r0 ? g.r1 : r - 1;
        }
      }
      setSel(id, { ...sel, active: { r, c } }, "keyboard");
      return;
    }
    const tabFrom = dir === "right" ? sel.tabFrom ?? sel.active.c : undefined;
    let p: Pos;
    if (dir === "down" && sel.tabFrom !== undefined) p = { r: sel.active.r + 1, c: sel.tabFrom };
    else p = { r: sel.active.r + (dir === "down" ? 1 : dir === "up" ? -1 : 0), c: sel.active.c + (dir === "right" ? 1 : dir === "left" ? -1 : 0) };
    p = { r: Math.max(0, Math.min(MAX_ROWS - 1, p.r)), c: Math.max(0, Math.min(MAX_COLS - 1, p.c)) };
    setSel(id, { ranges: [single(p)], active: p, anchor: p, ...(tabFrom !== undefined ? { tabFrom } : {}) }, "keyboard");
    reveal(id, p);
  }
  /** Page Down / Page Up: a screenful of rows. */
  function page(id: string, dir: 1 | -1, rows: number) {
    const x = xlOf(id);
    if (!x) return;
    const sh = sheetOf(x);
    const sel = selOf(x);
    const p = { r: Math.max(0, sel.active.r + dir * rows), c: sel.active.c };
    const top = Math.max(sh.freeze?.rows ?? 0, (x.scroll[sh.id]?.top ?? 0) + dir * rows);
    patch(id, (y) => ({ ...y, scroll: { ...y.scroll, [sh.id]: { top, left: y.scroll[sh.id]?.left ?? 0 } } }));
    setSel(id, { ranges: [single(p)], active: p, anchor: p }, "keyboard");
  }

  /** Ask the grid to bring a cell into view (it measures the viewport). */
  const revealReq = new Map<string, { p: Pos; home: boolean; n: number }>();
  function reveal(id: string, p: Pos, home = false) {
    revealReq.set(id, { p, home, n: ++seq });
  }
  const takeReveal = (id: string) => {
    const r = revealReq.get(id);
    revealReq.delete(id);
    return r;
  };
  function setScroll(id: string, top: number, left: number) {
    const x = xlOf(id);
    if (!x) return;
    const sh = sheetOf(x);
    const cur = x.scroll[sh.id];
    const t = Math.max(sh.freeze?.rows ?? 0, Math.min(MAX_ROWS - 1, Math.round(top)));
    const l = Math.max(sh.freeze?.cols ?? 0, Math.min(MAX_COLS - 1, Math.round(left)));
    if (cur && cur.top === t && cur.left === l) return;
    patch(id, (y) => ({ ...y, scroll: { ...y.scroll, [sh.id]: { top: t, left: l } } }));
  }

  /* ----- typing ----- */

  function startEdit(id: string, mode: "enter" | "edit", initial?: string, from: "cell" | "bar" = "cell") {
    const x = xlOf(id);
    if (!x || x.start) return;
    if (blocked(id)) return;
    const sel = selOf(x);
    const si = x.wb.active;
    const p = sel.active;
    const text = initial ?? formulaBarText(x.wb, si, p.r, p.c);
    const began = from === "bar" ? "bar" : mode === "edit" ? "edit" : "typed";
    const e: XlEdit = { sheet: si, at: p, text, caret: text.length, mode, from, began, point: null, suggest: null };
    /* Typing in a cell half off the edge brings it fully into view first, as Excel does. */
    if (from === "cell") reveal(id, p);
    patch(id, (y) => ({ ...y, edit: suggestFor(e), chartSel: null, painter: null }));
  }

  /** Can a reference go in at the caret (after =, an operator, ( or ,)? */
  function canPoint(text: string, caret: number): boolean {
    if (!text.startsWith("=")) return false;
    const before = text.slice(0, caret).trimEnd();
    return /[=+\-*/^&(,<>:%]$/.test(before);
  }
  function suggestFor(e: XlEdit): XlEdit {
    if (!e.text.startsWith("=")) return { ...e, suggest: null };
    const m = /(?:^=|[=+\-*/^&(,<> ])([A-Za-z][A-Za-z0-9.]*)$/.exec(e.text.slice(0, e.caret));
    if (!m || /^[A-Za-z]{1,3}[0-9]+$/.test(m[1])) return { ...e, suggest: null };
    const items = functionsStarting(m[1]);
    return { ...e, suggest: items.length ? { items, index: Math.min(e.suggest?.index ?? 0, items.length - 1) } : null };
  }
  /** The text changed (typing in the cell or the formula bar). */
  function setEditText(id: string, text: string, caret: number) {
    patch(id, (y) => (y.edit ? { ...y, edit: suggestFor({ ...y.edit, text, caret, point: null }) } : y));
  }
  function setCaret(id: string, caret: number) {
    patch(id, (y) => (y.edit ? { ...y, edit: suggestFor({ ...y.edit, caret }) } : y));
  }
  function editModeToggle(id: string) {
    patch(id, (y) => (y.edit ? { ...y, edit: { ...y.edit, mode: y.edit.mode === "enter" ? "edit" : "enter", point: null } } : y));
  }
  /** Pick a reference with the mouse or arrows while typing a formula. */
  function point(id: string, g: Range, anchor: Pos, sheet?: number): boolean {
    const x = xlOf(id);
    const e = x?.edit;
    if (!x || !e) return false;
    const si = sheet ?? x.wb.active;
    if (!e.point && !canPoint(e.text, e.caret)) return false;
    const crossSheet = si !== e.sheet;
    const ref = (crossSheet ? sheetPrefixFor(x.wb.sheets[si].name) : "") + rangeText(g);
    const at = e.point ? e.point.at : e.caret;
    const len = e.point ? e.point.len : 0;
    const text = e.text.slice(0, at) + ref + e.text.slice(at + len);
    patch(id, (y) => ({ ...y, edit: { ...e, text, caret: at + ref.length, point: { at, len: ref.length, anchor, range: g, sheet: si }, suggest: null } }));
    return true;
  }
  const sheetPrefixFor = (name: string) => (/[^A-Za-z0-9_]/.test(name) || /^[0-9]/.test(name) ? `'${name.replace(/'/g, "''")}'!` : `${name}!`);
  /** Arrow keys in Enter mode inside a formula: move the pointed cell. */
  function pointMove(id: string, dr: number, dc: number, extend: boolean): boolean {
    const x = xlOf(id);
    const e = x?.edit;
    if (!x || !e || e.mode !== "enter") return false;
    if (!e.point && !canPoint(e.text, e.caret)) return false;
    const base = e.point ? (extend ? { r: e.point.range.r0 === e.point.anchor.r ? e.point.range.r1 : e.point.range.r0, c: e.point.range.c0 === e.point.anchor.c ? e.point.range.c1 : e.point.range.c0 } : e.point.anchor) : e.at;
    const p = { r: Math.max(0, base.r + dr), c: Math.max(0, base.c + dc) };
    const anchor = e.point && extend ? e.point.anchor : p;
    point(id, norm(anchor, p), anchor, e.point?.sheet);
    reveal(id, p);
    return true;
  }
  /** Tab or a click on the list: put the chosen function in. */
  function acceptSuggestion(id: string, name?: string) {
    const e = xlOf(id)?.edit;
    if (!e?.suggest) return;
    const fn = name ?? e.suggest.items[e.suggest.index];
    const m = /([A-Za-z][A-Za-z0-9.]*)$/.exec(e.text.slice(0, e.caret));
    const start = e.caret - (m?.[1].length ?? 0);
    const text = `${e.text.slice(0, start)}${fn}(${e.text.slice(e.caret)}`;
    patch(id, (y) => ({ ...y, edit: { ...e, text, caret: start + fn.length + 1, suggest: null, point: null } }));
  }
  function moveSuggestion(id: string, d: number) {
    patch(id, (y) => (y.edit?.suggest ? { ...y, edit: { ...y.edit, suggest: { ...y.edit.suggest, index: (y.edit.suggest.index + d + y.edit.suggest.items.length) % y.edit.suggest.items.length } } } : y));
  }

  function cancelEdit(id: string) {
    const x = xlOf(id);
    const e = x?.edit;
    if (!x || !e) return;
    patch(id, (y) => ({ ...y, edit: null }));
    emit({ type: "editCancelled", windowId: id, sheet: x.wb.sheets[e.sheet].name, addr: addr(e.at.r, e.at.c) });
  }

  /** Enter, Tab, a click elsewhere or the tick: put the typing in the cell.
   * `all` (Ctrl+Enter) fills every selected cell. */
  function commit(id: string, moveDir: "down" | "up" | "right" | "left" | "none", all = false): boolean {
    const x = xlOf(id);
    const e = x?.edit;
    if (!x || !e) return true;
    const sh = x.wb.sheets[e.sheet];
    let text = e.text;
    if (text.startsWith("=")) {
      const problem = text.length > 1 ? formulaProblem(text) : null;
      if (problem) {
        message(id, "Microsoft Excel", problem === "There's a problem with this formula." ? "There's a problem with this formula.\n\nNot trying to type a formula? When the first character is an equal (=) or minus (-) sign, Excel thinks it's a formula. To get around this, type an apostrophe (') first." : problem);
        return false;
      }
    }
    // Data validation: a list cell only takes what is on its list.
    const dv = sh.validations.find((v) => inRange(v.range, e.at.r, e.at.c));
    if (dv && text !== "" && !dv.items.some((i) => i.toLowerCase() === text.toLowerCase())) {
      message(id, "Microsoft Excel", "This value doesn't match the data validation restrictions defined for this cell.", [
        { id: "retry", label: "Retry", primary: true },
        { id: "cancel", label: "Cancel", run: () => cancelEdit(id) },
      ], "error");
      return false;
    }
    if (dv) text = dv.items.find((i) => i.toLowerCase() === text.toLowerCase()) ?? text;
    const before = x.wb;
    const targets: Pos[] = all ? selOf(x).ranges.flatMap((g) => cellsIn(usedClamp(x, g))) : [e.at];
    patch(id, (y) => ({ ...y, edit: null }));
    const t = today();
    const changed = change(id, `Typing '${text}' in ${addr(e.at.r, e.at.c)}`, (wb) => targets.reduce((w, p) => wbReducer(w, { type: "input", sheet: e.sheet, at: p, text, today: t }), wb));
    if (changed) emitEdits(id, before, targets.map((p) => single(p)), "typed", () => text, e.began);
    if (moveDir !== "none" && !all) advance(id, moveDir);
    return true;
  }
  const plain = (v: ReturnType<typeof valueOf>) => (isErr(v) ? v.e : v);
  const cellsIn = (g: Range): Pos[] => {
    const out: Pos[] = [];
    for (let r = g.r0; r <= g.r1 && out.length < 5000; r++) for (let c = g.c0; c <= g.c1; c++) out.push({ r, c });
    return out;
  };

  /** Delete: clear what is in the selected cells (formats stay). */
  function clearContents(id: string) {
    const x = xlOf(id);
    if (!x) return;
    if (x.chartSel) return deleteChart(id, x.chartSel);
    const before = x.wb;
    const ranges = selOf(x).ranges;
    if (act(id, "Clear", { type: "clear", sheet: x.wb.active, ranges, what: "contents" })) emitEdits(id, before, ranges, "delete", () => "");
  }
  function clear(id: string, what: "all" | "formats" | "contents") {
    const x = xlOf(id);
    if (!x) return;
    const before = x.wb;
    const ranges = selOf(x).ranges;
    if (act(id, what === "all" ? "Clear All" : what === "formats" ? "Clear Formats" : "Clear Contents", { type: "clear", sheet: x.wb.active, ranges, what })) {
      if (what !== "formats") emitEdits(id, before, ranges, "delete", () => "");
      else emit({ type: "formatApplied", windowId: id, sheet: sheetName(x), range: selText(selOf(x)), what: "clearFormats", value: null });
    }
  }

  /* ----- undo ----- */

  function undo(id: string) {
    const x = xlOf(id);
    const last = x?.undo[x.undo.length - 1];
    if (!x || !last) return;
    if (x.edit) return cancelEdit(id);
    const cur = { wb: x.wb, what: last.what, sheet: sheetOf(x).id, sel: selOf(x) };
    patch(id, (y) => {
      const sheetIdx = Math.max(0, last.wb.sheets.findIndex((s) => s.id === last.sheet));
      return { ...y, wb: { ...last.wb, active: sheetIdx }, undo: y.undo.slice(0, -1), redo: [...y.redo, cur], sel: { ...y.sel, [last.sheet]: last.sel }, ants: null };
    });
    emit({ type: "excelUndone", windowId: id, what: last.what });
  }
  function redo(id: string) {
    const x = xlOf(id);
    const next = x?.redo[x.redo.length - 1];
    if (!x || !next) return;
    const cur = { wb: x.wb, what: next.what, sheet: sheetOf(x).id, sel: selOf(x) };
    patch(id, (y) => ({ ...y, wb: next.wb, redo: y.redo.slice(0, -1), undo: [...y.undo, cur], sel: { ...y.sel, [next.sheet]: next.sel } }));
    emit({ type: "excelRedone", windowId: id, what: next.what });
  }

  /* ----- clipboard ----- */

  function copy(id: string, cut = false) {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) return;
    const sel = selOf(x);
    if (sel.ranges.length > 1) {
      message(id, "Microsoft Excel", "This action won't work on multiple selections.");
      return;
    }
    if (cut && blocked(id)) return;
    const clip = copyRange(x.wb, x.wb.active, sel.ranges[0], cut, today());
    set((s) => ({ ...s, clip: { kind: "text", text: clip.text, excel: { ...clip, winId: id } } }));
    patch(id, (y) => ({ ...y, ants: { sheet: sheetOf(y).id, range: clip.range, cut } }));
    emit({ type: cut ? "cut" : "copied", source: "excel", text: clip.text });
  }

  function paste(id: string, mode: PasteMode = "all") {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    const c = get().clip;
    if (!c || c.kind !== "text") return;
    const sel = selOf(x);
    const target = sel.ranges[sel.ranges.length - 1];
    const before = x.wb;
    const other = c.excel && c.excel.winId !== id ? xlOf(c.excel.winId) : undefined;
    let clip = c.excel && c.excel.winId === id ? c.excel : clipFromText(c.text);
    let how = mode;
    if (c.excel && other) {
      // From another workbook: the cells come over as if copied on this
      // sheet (formulas move the same way); Paste Values takes their values.
      const oi = other.wb.sheets.findIndex((s) => s.name === c.excel!.sheet);
      const oc = compute(other.wb, today());
      const cells = how === "values" && oi >= 0 ? c.excel.cells.map((row, i) => row.map((cell, j) => (cell ? { v: plain(valueOf(other.wb, oc, oi, c.excel!.range.r0 + i, c.excel!.range.c0 + j)), s: cell.s } : null))) : c.excel.cells;
      clip = { ...c.excel, cells, sheet: sheetOf(x).name, cut: false };
      if (how === "values") how = "all";
    }
    const h = clip.cells.length;
    const w = clip.cells[0]?.length ?? 1;
    const area = { r0: target.r0, c0: target.c0, r1: Math.max(target.r1, target.r0 + h - 1), c1: Math.max(target.c1, target.c0 + w - 1) };
    const t = today();
    const ok = change(id, "Paste", (wb) => wbReducer(wb, { type: "paste", sheet: wb.active, target, clip, mode: how, today: t }));
    if (!ok) return;
    if (c.excel?.cut && other && c.excel.winId !== id) {
      const src = c.excel;
      const oi = other.wb.sheets.findIndex((s) => s.name === src.sheet);
      if (oi >= 0) {
        const ow = src.winId;
        patch(ow, (y) => ({ ...y, wb: wbReducer(y.wb, { type: "clear", sheet: oi, ranges: [src.range], what: "all" }), ants: null }));
      }
    }
    if (clip.cut || c.excel?.cut) {
      set((s) => ({ ...s, clip: null }));
      if (other) patch(c.excel!.winId, (y) => ({ ...y, ants: null }));
    }
    patch(id, (y) => ({ ...y, ants: clip.cut ? null : y.ants, sel: { ...y.sel, [sheetOf(y).id]: { ranges: [area], active: { r: area.r0, c: area.c0 }, anchor: { r: area.r0, c: area.c0 } } } }));
    const ranges = [area];
    if (clip.cut && c.excel && c.excel.winId === id) ranges.push(clip.range);
    emitEdits(id, before, ranges, "paste");
    emit({ type: "pasted", target: "excel", text: c.text, to: rangeText(area), mode: clip.cut ? "cut" : "copy" });
  }

  /** Ctrl+V of text copied outside the practice computer: it becomes what is
   *  on the clipboard, as on a real computer, and goes in as if typed. */
  function pasteText(id: string, text: string) {
    set((s) => ({ ...s, clip: { kind: "text", text } }));
    paste(id);
  }

  /* ----- formatting ----- */

  function fmtEvent(id: string, what: string, value: unknown) {
    const x = xlOf(id);
    if (!x) return;
    emit({ type: "formatApplied", windowId: id, sheet: sheetName(x), range: selText(selOf(x)), what, value });
  }
  function style(id: string, what: string, patchStyle: Partial<Style>, value: unknown = Object.values(patchStyle)[0]) {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) commit(id, "none");
    const y = xlOf(id)!;
    if (act(id, what, { type: "style", sheet: y.wb.active, ranges: selOf(y).ranges, patch: patchStyle }, { keepAnts: true })) fmtEvent(id, what, value);
  }
  function toggle(id: string, key: "b" | "i" | "u" | "strike" | "wrap") {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) commit(id, "none");
    const y = xlOf(id)!;
    const sel = selOf(y);
    const on = !sheetOf(y).cells[addr(sel.active.r, sel.active.c)]?.s?.[key];
    const names = { b: "bold", i: "italic", u: "underline", strike: "strikethrough", wrap: "wrap" };
    if (act(id, names[key], { type: "toggle", sheet: y.wb.active, ranges: sel.ranges, key, at: sel.active }, { keepAnts: true })) fmtEvent(id, names[key], on);
  }
  function numberFormat(id: string, fmt: NumFmt) {
    style(id, "numberFormat", { fmt }, fmt);
  }
  function decimals(id: string, delta: number) {
    const x = xlOf(id);
    if (!x) return;
    if (act(id, delta > 0 ? "Increase Decimal" : "Decrease Decimal", { type: "decimals", sheet: x.wb.active, ranges: selOf(x).ranges, delta, today: today() }, { keepAnts: true })) fmtEvent(id, "decimals", delta);
  }
  function fontSize(id: string, delta: number) {
    const x = xlOf(id);
    if (!x) return;
    const sel = selOf(x);
    if (act(id, "Font Size", { type: "fontSize", sheet: x.wb.active, ranges: sel.ranges, delta, at: sel.active }, { keepAnts: true })) {
      const y = xlOf(id)!;
      fmtEvent(id, "fontSize", sheetOf(y).cells[addr(sel.active.r, sel.active.c)]?.s?.size ?? 11);
    }
  }
  function borders(id: string, kind: Extract<WbAction, { type: "borders" }>["kind"]) {
    const x = xlOf(id);
    if (!x) return;
    if (act(id, "Borders", { type: "borders", sheet: x.wb.active, ranges: selOf(x).ranges, kind }, { keepAnts: true })) fmtEvent(id, "borders", kind);
  }
  function merge(id: string, how: "center" | "across" | "cells" | "unmerge") {
    const x = xlOf(id);
    if (!x) return;
    const g = activeRange(x);
    const sh = sheetOf(x);
    const already = sh.merges.some((m) => m.r0 === g.r0 && m.c0 === g.c0 && m.r1 === g.r1 && m.c1 === g.c1);
    const real = how === "center" && already ? "unmerge" : how;
    const run = () => {
      if (act(id, "Merge", { type: "merge", sheet: x.wb.active, range: g, how: real })) fmtEvent(id, "merge", real);
    };
    if (real !== "unmerge") {
      // Excel warns when merging would throw values away.
      let n = 0;
      for (let r = g.r0; r <= g.r1; r++) for (let c = g.c0; c <= g.c1; c++) if (filled(x, r, c)) n++;
      if (n > 1) {
        message(id, "Microsoft Excel", "Merging cells only keeps the upper-left value and discards other values.", [
          { id: "ok", label: "OK", primary: true, run },
          { id: "cancel", label: "Cancel" },
        ]);
        return;
      }
    }
    run();
  }
  function cellStyle(id: string, name: string) {
    const LOOKS: Record<string, Partial<Style>> = {
      Normal: { b: undefined, i: undefined, fill: undefined, color: undefined, size: undefined, bb: undefined, bt: undefined, named: undefined, font: undefined },
      Bad: { fill: "#FFC7CE", color: "#9C0006", named: "Bad" },
      Good: { fill: "#C6EFCE", color: "#006100", named: "Good" },
      Neutral: { fill: "#FFEB9C", color: "#9C5700", named: "Neutral" },
      Title: { size: 18, color: "#0E2841", font: "Aptos Display", named: "Title" },
      "Heading 1": { b: true, size: 15, color: "#0E2841", bb: "thick", named: "Heading 1" },
      "Heading 2": { b: true, size: 13, color: "#0E2841", bb: "medium", named: "Heading 2" },
      Total: { b: true, bt: "thin", bb: "double", named: "Total" },
      Note: { fill: "#FFFFCC", bt: "thin", bb: "thin", bl: "thin", br: "thin", named: "Note" },
      Input: { fill: "#FFCC99", color: "#3F3F76", named: "Input" },
      Calculation: { fill: "#F2F2F2", color: "#FA7D00", b: true, named: "Calculation" },
      "Check Cell": { fill: "#A5A5A5", color: "#FFFFFF", b: true, named: "Check Cell" },
      Currency: { fmt: { type: "currency", dp: 2 }, named: "Currency" },
      Percent: { fmt: { type: "percent", dp: 0 }, named: "Percent" },
      Comma: { fmt: { type: "accounting", dp: 2, symbol: "" }, named: "Comma" },
    };
    style(id, "cellStyle", LOOKS[name] ?? {}, name);
  }

  /* Format Painter: pick up the active cell's look; the next selection gets it. */
  function startPainter(id: string, sticky = false) {
    const x = xlOf(id);
    if (!x) return;
    if (x.painter) {
      patch(id, (y) => ({ ...y, painter: null }));
      return;
    }
    const sel = selOf(x);
    patch(id, (y) => ({ ...y, painter: { style: sheetOf(x).cells[addr(sel.active.r, sel.active.c)]?.s, sticky } }));
  }
  function applyPainter(id: string) {
    const x = xlOf(id);
    if (!x?.painter) return;
    const p = x.painter;
    const keep = p.style ?? {};
    const clearAll: Partial<Style> = { b: undefined, i: undefined, u: undefined, strike: undefined, font: undefined, size: undefined, color: undefined, fill: undefined, fmt: undefined, h: undefined, v: undefined, wrap: undefined, bt: undefined, bb: undefined, bl: undefined, br: undefined, named: undefined };
    if (act(id, "Format Painter", { type: "style", sheet: x.wb.active, ranges: selOf(x).ranges, patch: { ...clearAll, ...keep, quote: undefined } }, { keepAnts: true })) fmtEvent(id, "painter", keep);
    if (!p.sticky) patch(id, (y) => ({ ...y, painter: null }));
  }

  /* ----- AutoSum and the function buttons ----- */

  function autoSum(id: string, fn: "SUM" | "AVERAGE" | "COUNT" | "MAX" | "MIN" = "SUM") {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    const y = xlOf(id)!;
    const si = y.wb.active;
    const sel = selOf(y);
    const g = sel.ranges[sel.ranges.length - 1];
    const c = comp(y);
    const isNum = (r: number, col: number) => typeof valueOf(y.wb, c, si, r, col) === "number";
    if (!isSingle(g) && sel.ranges.length === 1) {
      // A selected list of numbers: the answer goes underneath (or beside).
      const below = g.r1 + 1;
      const before = y.wb;
      const t = today();
      const cells: Pos[] = [];
      const ok = change(id, "AutoSum", (wb) => {
        let out = wb;
        for (let col = g.c0; col <= g.c1; col++) {
          let r1 = g.r1;
          while (r1 >= g.r0 && !isNum(r1, col)) r1--;
          if (r1 < g.r0) continue;
          const at = { r: below, c: col };
          cells.push(at);
          out = wbReducer(out, { type: "input", sheet: si, at, text: `=${fn}(${rangeText({ r0: g.r0, c0: col, r1: g.r1, c1: col })})`, today: t });
        }
        return out;
      });
      if (ok) emitEdits(id, before, cells.map(single), "autosum");
      return;
    }
    const p = sel.active;
    // Excel looks up past any blank cells to the numbers above, and takes
    // the blanks in too (a total under a gap gives =SUM(B2:B7)).
    let r = p.r - 1;
    while (r >= 0 && !filled(y, r, p.c) && p.r - r < 30) r--;
    const top = r;
    while (r >= 0 && isNum(r, p.c)) r--;
    let sug: Range | null = r < top && top >= 0 ? { r0: r + 1, c0: p.c, r1: p.r - 1, c1: p.c } : null;
    if (!sug) {
      let col = p.c - 1;
      while (col >= 0 && isNum(p.r, col)) col--;
      if (col < p.c - 1) sug = { r0: p.r, c0: col + 1, r1: p.r, c1: p.c - 1 };
    }
    const ref = sug ? rangeText(sug) : "";
    const text = `=${fn}(${ref})`;
    const e: XlEdit = { sheet: si, at: p, text, caret: sug ? text.length - 1 : text.length - 1, mode: "enter", from: "cell", point: sug ? { at: fn.length + 2, len: ref.length, anchor: { r: sug.r0, c: sug.c0 }, range: sug, sheet: si } : null, suggest: null };
    patch(id, (z) => ({ ...z, edit: e }));
  }

  /** Formulas tab: put a function into the active cell, ready for its arguments. */
  function insertFunction(id: string, name: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    const e = x.edit;
    if (e && e.text.startsWith("=")) {
      const text = `${e.text.slice(0, e.caret)}${name}(${e.text.slice(e.caret)}`;
      patch(id, (y) => ({ ...y, edit: { ...e, text, caret: e.caret + name.length + 1, point: null, suggest: null } }));
      return;
    }
    startEdit(id, "enter", `=${name}()`);
    patch(id, (y) => (y.edit ? { ...y, edit: { ...y.edit, caret: y.edit.text.length - 1 } } : y));
  }

  /* ----- fill ----- */

  function fillTo(id: string, to: Range, how: "drag" | "doubleClick" | "menu" | "keyboard" = "drag") {
    const x = xlOf(id);
    if (!x) return;
    const src = activeRange(x);
    const before = x.wb;
    if (act(id, "Auto Fill", { type: "fill", sheet: x.wb.active, src, to, today: today() }, { sel: { ranges: [to], active: selOf(x).active, anchor: selOf(x).anchor } })) {
      emit({ type: "rangeFilled", windowId: id, sheet: sheetName(x), from: rangeText(src), to: rangeText(to), how });
      emitEdits(id, before, [to], "fill");
    }
  }
  /** Double-click the fill handle: down as far as the list beside it goes. */
  function fillDouble(id: string) {
    const x = xlOf(id);
    if (!x) return;
    const g = activeRange(x);
    const r1 = fillDoubleEnd(g, (r, c) => filled(x, r, c));
    if (r1 === null) return;
    fillTo(id, { ...g, r1 }, "doubleClick");
  }
  function fillDir(id: string, dir: "down" | "right" | "up" | "left") {
    const x = xlOf(id);
    if (!x) return;
    const g = activeRange(x);
    const before = x.wb;
    if (act(id, "Fill", { type: "fillDir", sheet: x.wb.active, range: g, dir })) {
      const src = dir === "down" ? { ...g, r1: g.r0 } : dir === "up" ? { ...g, r0: g.r1 } : dir === "right" ? { ...g, c1: g.c0 } : { ...g, c0: g.c1 };
      emit({ type: "rangeFilled", windowId: id, sheet: sheetName(x), from: rangeText(src), to: rangeText(g), how: "menu" });
      emitEdits(id, before, [g], "fill");
    }
  }

  /* ----- rows and columns ----- */

  function resize(id: string, axis: "row" | "col", indexes: number[], px: number | null, how: "drag" | "autofit" | "dialog" = "drag") {
    const x = xlOf(id);
    if (!x) return;
    if (act(id, axis === "col" ? "Column Width" : "Row Height", { type: "size", sheet: x.wb.active, axis, indexes, px }, { keepAnts: true })) {
      const w = px ?? 0;
      if (axis === "col") emit({ type: "columnResized", windowId: id, sheet: sheetName(x), cols: indexes.map(colName), width: w, how });
      else emit({ type: "rowResized", windowId: id, sheet: sheetName(x), rows: indexes.map((r) => r + 1), height: w, how });
    }
  }
  /** Rows or columns the selection covers (whole ones, or all it touches). */
  const spans = (x: ExcelState, axis: "row" | "col") => {
    const g = activeRange(x);
    return axis === "row" ? { at: g.r0, count: g.r1 - g.r0 + 1 } : { at: g.c0, count: g.c1 - g.c0 + 1 };
  };
  function insert(id: string, axis: "row" | "col") {
    const x = xlOf(id);
    if (!x) return;
    const { at, count } = spans(x, axis);
    if (act(id, axis === "row" ? "Insert Rows" : "Insert Columns", { type: "insert", sheet: x.wb.active, axis, at, count })) {
      if (axis === "row") emit({ type: "rowsInserted", windowId: id, sheet: sheetName(x), at: at + 1, count });
      else emit({ type: "columnsInserted", windowId: id, sheet: sheetName(x), at: colName(at), count });
    }
  }
  function remove(id: string, axis: "row" | "col") {
    const x = xlOf(id);
    if (!x) return;
    const { at, count } = spans(x, axis);
    if (act(id, axis === "row" ? "Delete Rows" : "Delete Columns", { type: "delete", sheet: x.wb.active, axis, at, count })) {
      if (axis === "row") emit({ type: "rowsDeleted", windowId: id, sheet: sheetName(x), at: at + 1, count });
      else emit({ type: "columnsDeleted", windowId: id, sheet: sheetName(x), at: colName(at), count });
    }
  }
  /** Insert or Delete with whole rows/columns selected acts at once; with
   * cells selected, Excel asks how (the Insert / Delete box). */
  function insertOrAsk(id: string, op: "insert" | "delete") {
    const x = xlOf(id);
    if (!x) return;
    const g = activeRange(x);
    if (g.c0 === 0 && g.c1 === MAX_COLS - 1) return op === "insert" ? insert(id, "row") : remove(id, "row");
    if (g.r0 === 0 && g.r1 === MAX_ROWS - 1) return op === "insert" ? insert(id, "col") : remove(id, "col");
    setDialog(id, { kind: "cells", op, choice: op === "insert" ? "down" : "up" });
  }
  function cellsDialogOk(id: string) {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "cells") return;
    setDialog(id, null);
    if (d.choice === "row") return d.op === "insert" ? insert(id, "row") : remove(id, "row");
    if (d.choice === "col") return d.op === "insert" ? insert(id, "col") : remove(id, "col");
    const g = activeRange(x);
    if (act(id, d.op === "insert" ? "Insert Cells" : "Delete Cells", { type: "shiftCells", sheet: x.wb.active, range: g, dir: d.choice })) emit({ type: "cellsShifted", windowId: id, sheet: sheetName(x), range: rangeText(g), dir: d.choice });
  }
  function hide(id: string, axis: "row" | "col", hidden: boolean) {
    const x = xlOf(id);
    if (!x) return;
    const g = activeRange(x);
    let idx: number[] = [];
    if (axis === "row") for (let r = g.r0; r <= Math.min(g.r1, Math.max(g.r0, usedSize(sheetOf(x)).rows + 50)); r++) idx.push(r);
    else for (let c = g.c0; c <= Math.min(g.c1, Math.max(g.c0, usedSize(sheetOf(x)).cols + 26)); c++) idx.push(c);
    if (!hidden) {
      // Unhide works on the hidden ones between the selected edges.
      const list = axis === "row" ? sheetOf(x).hiddenRows : sheetOf(x).hiddenCols;
      const lo = axis === "row" ? g.r0 : g.c0;
      const hi = axis === "row" ? g.r1 : g.c1;
      idx = list.filter((i) => i >= lo && i <= hi);
      if (!idx.length && lo === 0) idx = list.filter((i) => i < Math.max(1, hi));
    }
    if (!idx.length) return;
    if (act(id, hidden ? "Hide" : "Unhide", { type: "hide", sheet: x.wb.active, axis, indexes: idx, hidden })) emit({ type: hidden ? "hidden" : "unhidden", windowId: id, sheet: sheetName(x), axis, items: idx.map((i) => (axis === "row" ? String(i + 1) : colName(i))) });
  }
  function freeze(id: string, how: "topRow" | "firstColumn" | "panes") {
    const x = xlOf(id);
    if (!x) return;
    const sh = sheetOf(x);
    const sel = selOf(x);
    const top = x.scroll[sh.id]?.top ?? 0;
    const left = x.scroll[sh.id]?.left ?? 0;
    let rows = 0;
    let cols = 0;
    if (how === "topRow") rows = top + 1;
    else if (how === "firstColumn") cols = left + 1;
    else if (!sh.freeze) {
      rows = sel.active.r;
      cols = sel.active.c;
    }
    if (how === "panes" && !sh.freeze && rows === 0 && cols === 0) {
      // Freezing at A1 freezes the middle of the screen in Excel; keep it simple and plain.
      rows = 1;
    }
    if (act(id, "Freeze Panes", { type: "freeze", sheet: x.wb.active, rows, cols }, { keepAnts: true })) {
      if (rows || cols) patch(id, (y) => ({ ...y, scroll: { ...y.scroll, [sh.id]: { top: Math.max(rows, top), left: Math.max(cols, left) } } }));
      emit({ type: "frozen", windowId: id, sheet: sh.name, rows, cols, how: rows || cols ? how : "unfreeze" });
    }
  }

  /* ----- sort, filter, duplicates ----- */

  /** The range a Sort or Filter works on: the selection, or the data round the active cell. */
  function dataRange(x: ExcelState): Range {
    const g = activeRange(x);
    const sh = sheetOf(x);
    if (sh.filter && inRange(sh.filter.range, selOf(x).active.r, selOf(x).active.c) && isSingle(g)) return sh.filter.range;
    if (!isSingle(g)) return usedClamp(x, g);
    // The block of data round the cell, without empty rows or columns at its edges.
    const out = { ...currentRegion(sh, selOf(x).active) };
    const rowEmpty = (r: number) => Array.from({ length: out.c1 - out.c0 + 1 }, (_, k) => out.c0 + k).every((c) => !filled(x, r, c));
    const colEmpty = (c: number) => Array.from({ length: out.r1 - out.r0 + 1 }, (_, k) => out.r0 + k).every((r) => !filled(x, r, c));
    while (out.r1 > out.r0 && rowEmpty(out.r1)) out.r1--;
    while (out.r1 > out.r0 && rowEmpty(out.r0)) out.r0++;
    while (out.c1 > out.c0 && colEmpty(out.c1)) out.c1--;
    while (out.c1 > out.c0 && colEmpty(out.c0)) out.c0++;
    return out;
  }
  function sortQuick(id: string, dir: "asc" | "desc") {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    const sel = selOf(x);
    const g = activeRange(x);
    if (!isSingle(g)) {
      const region = currentRegion(sheetOf(x), sel.active);
      if ((region.c0 < g.c0 || region.c1 > g.c1) && g.c0 === g.c1) {
        setDialog(id, { kind: "sortWarn", range: usedClamp(x, g), region, expand: true, dir, col: sel.active.c });
        return;
      }
    }
    const range = dataRange(x);
    const header = sheetOf(x).filter && rangeText(sheetOf(x).filter!.range) === rangeText(range) ? true : looksLikeHeader(x.wb, x.wb.active, range, today());
    sortBy(id, range, [{ col: sel.active.c, dir }], header);
  }
  function sortWarnOk(id: string) {
    const d = xlOf(id)?.dialog;
    if (d?.kind !== "sortWarn") return;
    setDialog(id, null);
    const x = xlOf(id)!;
    const range = d.expand ? d.region : d.range;
    sortBy(id, range, [{ col: d.col, dir: d.dir }], looksLikeHeader(x.wb, x.wb.active, range, today()));
  }
  function sortBy(id: string, range: Range, keys: { col: number; dir: "asc" | "desc" }[], header: boolean) {
    const x = xlOf(id);
    if (!x) return;
    const before = x.wb;
    if (act(id, "Sort", { type: "sort", sheet: x.wb.active, range, keys, header, today: today() })) {
      emit({ type: "sorted", windowId: id, sheet: sheetName(x), range: rangeText(range), by: keys.map((k) => colName(k.col)), dir: keys[0].dir, dirs: keys.map((k) => k.dir), header });
      void before;
    }
  }
  function openSortDialog(id: string) {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) commit(id, "none");
    const range = dataRange(x);
    const header = looksLikeHeader(x.wb, x.wb.active, range, today());
    setDialog(id, { kind: "sort", range, header, levels: [{ col: Math.min(Math.max(selOf(x).active.c, range.c0), range.c1), dir: "asc" }] });
  }
  function sortDialogOk(id: string) {
    const d = xlOf(id)?.dialog;
    if (d?.kind !== "sort") return;
    setDialog(id, null);
    sortBy(id, d.range, d.levels, d.header);
  }

  function toggleFilter(id: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    const sh = sheetOf(x);
    if (sh.filter) {
      const range = sh.filter.range;
      if (act(id, "Filter", { type: "autoFilter", sheet: x.wb.active, range: null })) emit({ type: "filterToggled", windowId: id, sheet: sh.name, range: rangeText(range), on: false });
      return;
    }
    const range = dataRange(x);
    if (isSingle(range) && !filled(x, range.r0, range.c0)) {
      message(id, "Microsoft Excel", "This can't be applied to the selected range. Select a single cell in a range and try again.");
      return;
    }
    if (act(id, "Filter", { type: "autoFilter", sheet: x.wb.active, range })) emit({ type: "filterToggled", windowId: id, sheet: sh.name, range: rangeText(range), on: true });
  }
  function filterColumn(id: string, col: number, crit: FilterCrit | null) {
    const x = xlOf(id);
    if (!x) return;
    patch(id, (y) => ({ ...y, filterMenu: null }));
    const sh = sheetOf(x);
    if (!sh.filter) return;
    act(id, "Filter", { type: "filterCol", sheet: x.wb.active, col, crit, today: today() }, { keepAnts: true });
    const y = xlOf(id)!;
    const f = sheetOf(y).filter!;
    const total = f.range.r1 - f.range.r0;
    emit({ type: "filtered", windowId: id, sheet: sh.name, column: colName(col), criteria: crit, shown: total - f.hidden.length, hiddenRows: f.hidden.map((r) => r + 1) });
  }
  function clearFilters(id: string) {
    const x = xlOf(id);
    const f = x && sheetOf(x).filter;
    if (!x || !f) return;
    for (const k of Object.keys(f.criteria)) filterColumn(id, Number(k), null);
  }
  function openFilterMenu(id: string, col: number, x0: number, y0: number) {
    patch(id, (y) => ({ ...y, filterMenu: y.filterMenu?.col === col ? null : { col, x: x0, y: y0, search: "", ticks: null } }));
  }
  function closeFilterMenu(id: string) {
    patch(id, (y) => ({ ...y, filterMenu: null }));
  }
  function setFilterMenu(id: string, p: Partial<NonNullable<ExcelState["filterMenu"]>>) {
    patch(id, (y) => (y.filterMenu ? { ...y, filterMenu: { ...y.filterMenu, ...p } } : y));
  }
  /** The distinct values a filter list shows for a column (sorted, blanks last). */
  function filterValues(id: string, col: number): string[] {
    const x = xlOf(id);
    const f = x && sheetOf(x).filter;
    if (!x || !f) return [];
    const c = comp(x);
    const si = x.wb.active;
    const set1 = new Set<string>();
    const vals: { t: string; v: unknown }[] = [];
    for (let r = f.range.r0 + 1; r <= f.range.r1; r++) {
      const t = displayText(x.wb, c, si, r, col);
      if (set1.has(t)) continue;
      set1.add(t);
      vals.push({ t, v: valueOf(x.wb, c, si, r, col) });
    }
    return vals
      .sort((a, b) => (a.t === "" ? 1 : b.t === "" ? -1 : typeof a.v === "number" && typeof b.v === "number" ? a.v - b.v : a.t.localeCompare(b.t, "en-GB", { sensitivity: "base" })))
      .map((v) => v.t);
  }

  function openRemoveDuplicates(id: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    const range = dataRange(x);
    const header = looksLikeHeader(x.wb, x.wb.active, range, today());
    setDialog(id, { kind: "removeDup", range, header, cols: Array.from({ length: range.c1 - range.c0 + 1 }, (_, i) => range.c0 + i) });
  }
  function removeDuplicatesOk(id: string) {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "removeDup") return;
    setDialog(id, null);
    if (!d.cols.length) return;
    const drop = duplicateRows(x.wb, x.wb.active, d.range, d.cols, d.header, today());
    const total = d.range.r1 - d.range.r0 + (d.header ? 0 : 1);
    const before = x.wb;
    if (drop.length) act(id, "Remove Duplicates", { type: "removeDuplicates", sheet: x.wb.active, range: d.range, cols: d.cols, header: d.header, today: today() });
    emit({ type: "duplicatesRemoved", windowId: id, sheet: sheetName(x), range: rangeText(d.range), columns: d.cols.map(colName), removed: drop.length, remaining: total - drop.length });
    if (drop.length) emitEdits(id, before, [d.range], "delete");
    message(id, "Microsoft Excel", drop.length ? `${drop.length} duplicate value${drop.length === 1 ? "" : "s"} found and removed; ${total - drop.length} unique value${total - drop.length === 1 ? "" : "s"} remain.` : `No duplicate values found.`, undefined, "info");
  }

  /* ----- tables, conditional formatting, validation ----- */

  function openTableDialog(id: string, style = "Blue, Table Style Medium 2") {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    const range = dataRange(x);
    setDialog(id, { kind: "table", ref: "=" + rangeTextAbs(range), header: looksLikeHeader(x.wb, x.wb.active, range, today()) || true, style });
  }
  const rangeTextAbs = (g: Range) => rangeText(g).replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
  function tableOk(id: string) {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "table") return;
    const range = parseRange(d.ref.replace(/^=/, ""));
    if (!range) {
      message(id, "Microsoft Excel", "The reference isn't valid.", undefined, "error");
      return;
    }
    setDialog(id, null);
    if (act(id, "Format as Table", { type: "table", sheet: x.wb.active, range, header: d.header, style: d.style, today: today() })) {
      const y = xlOf(id)!;
      const t = sheetOf(y).tables[sheetOf(y).tables.length - 1];
      emit({ type: "tableMade", windowId: id, sheet: sheetName(x), range: rangeText(t.range), name: t.name, style: d.style, header: d.header });
      patch(id, (z) => ({ ...z, tab: "tableDesign" }));
    }
  }
  function openCf(id: string, rule: CfKind) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (rule === "scale") return addCf(id, { kind: "scale", look: "lightRedDark" });
    if (rule === "duplicate") return setDialog(id, { kind: "cf", range: usedClamp(x, activeRange(x)), rule, a: "", b: "", look: "lightRedDark" });
    setDialog(id, { kind: "cf", range: usedClamp(x, activeRange(x)), rule, a: "", b: "", look: "lightRedDark" });
  }
  function cfOk(id: string) {
    const d = xlOf(id)?.dialog;
    if (d?.kind !== "cf") return;
    const numeric = d.rule === "gt" || d.rule === "lt" || d.rule === "between";
    const a = numeric ? Number(d.a.replace(/[£,%\s]/g, "")) : d.rule === "eq" && /^-?[\d.,£]+$/.test(d.a.trim()) ? Number(d.a.replace(/[£,\s]/g, "")) : d.a;
    if (numeric && !Number.isFinite(a as number)) {
      patchDialog(id, {});
      return;
    }
    setDialog(id, null);
    addCf(id, { kind: d.rule, a, b: d.rule === "between" ? Number(d.b.replace(/[£,%\s]/g, "")) : undefined, look: d.look }, d.range);
  }
  function addCf(id: string, r: { kind: CfKind; a?: number | string; b?: number; look: CfLook }, range?: Range) {
    const x = xlOf(id);
    if (!x) return;
    const g = range ?? usedClamp(x, activeRange(x));
    const rule = { id: `cf${++seq}`, range: g, ...r };
    if (act(id, "Conditional Formatting", { type: "cf", sheet: x.wb.active, rule }, { keepAnts: true })) emit({ type: "conditionalFormatAdded", windowId: id, sheet: sheetName(x), range: rangeText(g), kind: r.kind, a: r.a, b: r.b, look: CF_LOOKS[r.look].label });
  }
  function clearCf(id: string, whole: boolean) {
    const x = xlOf(id);
    if (!x) return;
    const g = whole ? null : activeRange(x);
    if (act(id, "Clear Rules", { type: "cfClear", sheet: x.wb.active, range: g })) emit({ type: "conditionalFormatCleared", windowId: id, sheet: sheetName(x), range: g ? rangeText(g) : null });
  }
  function openValidation(id: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    const g = usedClamp(x, activeRange(x));
    const cur = sheetOf(x).validations.find((v) => inRange(v.range, g.r0, g.c0));
    setDialog(id, { kind: "validation", range: g, source: cur?.items.join(",") ?? "" });
  }
  function validationOk(id: string, clearIt = false) {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "validation") return;
    setDialog(id, null);
    const items = clearIt ? null : d.source.split(",").map((s) => s.trim()).filter(Boolean);
    if (act(id, "Data Validation", { type: "validation", sheet: x.wb.active, range: d.range, items: items && items.length ? items : null })) emit({ type: "validationSet", windowId: id, sheet: sheetName(x), range: rangeText(d.range), items });
  }

  /* ----- charts ----- */

  function openChartDialog(id: string, tab: "recommended" | "all" = "recommended", pick: ChartKind = "column") {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    setDialog(id, { kind: "chart", range: dataRange(x), tab, pick });
  }
  function chartDialogOk(id: string) {
    const d = xlOf(id)?.dialog;
    if (d?.kind !== "chart") return;
    setDialog(id, null);
    insertChart(id, d.pick, d.range);
  }
  function insertChart(id: string, kind: ChartKind, range?: Range) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    const g = range ?? dataRange(x);
    const sh = sheetOf(x);
    const c = comp(x);
    const si = x.wb.active;
    // Place it beside the data, as Excel does: a little right of the last column.
    let left = 0;
    for (let col = 0; col <= g.c1; col++) left += colWidth(sh, col);
    let top = 0;
    for (let r = 0; r < g.r0; r++) top += rowHeight(sh, r);
    const nums = Array.from({ length: g.c1 - g.c0 + 1 }, (_, i) => g.c0 + i).filter((col) => typeof valueOf(x.wb, c, si, g.r0 + 1, col) === "number");
    const title = nums.length === 1 && typeof valueOf(x.wb, c, si, g.r0, nums[0]) === "string" ? displayText(x.wb, c, si, g.r0, nums[0]) : "Chart Title";
    const chart = { id: `chart${x.wb.seq}`, kind, range: g, title, x: left + 24, y: top + 8, w: 480, h: 288, legend: (kind === "pie" ? "right" : "bottom") as "right" | "bottom", style: 1 };
    if (act(id, "Insert Chart", { type: "chart", sheet: si, chart }, { keepAnts: true })) {
      patch(id, (y) => ({ ...y, chartSel: chart.id, tab: "chartDesign" }));
      emit({ type: "chartInserted", windowId: id, sheet: sh.name, kind, range: rangeText(g), id: chart.id, title });
    }
  }
  function selectChart(id: string, chartId: string | null) {
    patch(id, (y) => ({ ...y, chartSel: chartId, tab: chartId ? (y.tab === "format" || chartId.startsWith("pic") ? "format" : "chartDesign") : y.tab === "chartDesign" || y.tab === "format" ? "home" : y.tab, edit: null }));
  }
  function updateChart(id: string, chartId: string, p: Partial<{ x: number; y: number; w: number; h: number; title: string; kind: ChartKind; legend: "right" | "bottom" | "top" | "none" }>, what: "moved" | "resized" | "title" | "kind" | "legend") {
    const x = xlOf(id);
    if (!x) return;
    if (chartId.startsWith("pic")) {
      act(id, "Picture", { type: "pictureUpdate", sheet: x.wb.active, id: chartId, patch: { x: p.x, y: p.y, w: p.w ?? undefined, h: p.h ?? undefined } as never }, { keepAnts: true });
      return;
    }
    if (act(id, "Chart", { type: "chartUpdate", sheet: x.wb.active, id: chartId, patch: p }, { keepAnts: true })) emit({ type: "chartChanged", windowId: id, sheet: sheetName(x), id: chartId, what, value: what === "moved" ? { x: p.x, y: p.y } : what === "resized" ? { w: p.w, h: p.h } : Object.values(p)[0] });
  }
  function deleteChart(id: string, chartId: string) {
    const x = xlOf(id);
    if (!x) return;
    if (chartId.startsWith("pic")) {
      const pic = (sheetOf(x).pictures ?? []).find((p) => p.id === chartId);
      if (pic && act(id, "Delete Picture", { type: "pictureDelete", sheet: x.wb.active, id: chartId })) {
        patch(id, (y) => ({ ...y, chartSel: null }));
        emit({ type: "pictureDeleted", windowId: id, sheet: sheetName(x), id: chartId, name: pic.name });
      }
      return;
    }
    if (act(id, "Delete Chart", { type: "chartDelete", sheet: x.wb.active, id: chartId })) {
      patch(id, (y) => ({ ...y, chartSel: null, tab: y.tab === "chartDesign" || y.tab === "format" ? "home" : y.tab }));
      emit({ type: "chartDeleted", windowId: id, sheet: sheetName(x), id: chartId });
    }
  }

  /* ----- pictures and PDF ----- */

  /** Insert > Pictures > This Device: the Windows Open box, in Pictures. */
  function pictureDialog(id: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    const fs = get().fs;
    const folder = knownFolderId(fs, "Pictures") ?? knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "excelPicture", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: "", type: "img", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  /** Put a picture file on the sheet, at the active cell. */
  function insertPicture(id: string, nodeId: string) {
    const x = xlOf(id);
    const n = getNode(get().fs, nodeId);
    if (!x || !n) return;
    const sh = sheetOf(x);
    const a = selOf(x).active;
    let px = 0;
    for (let c = 0; c < a.c; c++) px += colWidth(sh, c);
    let py = 0;
    for (let r = 0; r < a.r; r++) py += rowHeight(sh, r);
    const picture = { id: `pic${x.wb.seq}`, name: n.name, path: pathOf(get().fs, n.id), x: px, y: py, w: 240, h: 180 };
    if (act(id, "Insert Picture", { type: "picture", sheet: x.wb.active, picture }, { keepAnts: true })) {
      patch(id, (y) => ({ ...y, chartSel: picture.id }));
      emit({ type: "pictureInserted", windowId: id, sheet: sh.name, id: picture.id, name: n.name, path: picture.path });
    }
  }
  /** File > Export > Create PDF: the rows on show (a filter's rows only) as a PDF. */
  function pdfDialog(id: string) {
    const x = xlOf(id);
    if (!x || x.start) return;
    if (x.edit) commit(id, "none");
    const fs = get().fs;
    const node = x.fileId ? getNode(fs, x.fileId) : undefined;
    const folder = node?.parent && !isInBin(fs, node.id) ? node.parent : knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "save", purpose: { kind: "excelPdf", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: x.name.replace(/\.(xlsx|csv)$/i, ""), type: "pdf", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  function writePdf(id: string, folder: string, name: string, replace: boolean): "ok" | "clash" | string {
    const x = xlOf(id);
    if (!x) return "gone";
    const rows = visibleRows(x.wb, x.wb.active, today());
    const widths = rows[0]?.map((_, j) => Math.max(...rows.map((r) => (r[j] ?? "").length))) ?? [];
    const content = [`${x.name.replace(/\.(xlsx|csv)$/i, "")}: ${sheetName(x)}`, "", ...rows.map((r) => r.map((t, j) => t.padEnd(widths[j] ?? 0)).join("   ").trimEnd())].join("\n");
    const fs = get().fs;
    const r = applyFs(fs, { type: "writeFile", parent: folder, name, content, replace, now: now() });
    if (!r.ok) return r.clashes?.length ? "clash" : r.error ?? "error";
    set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "export" }].slice(-30) }));
    patch(id, (y) => ({ ...y, backstage: null }));
    emit({ type: "pdfExported", windowId: id, sheet: sheetName(x), path: pathOf(r.fs, r.ids[0]), name, rows });
    toast(id, `Published as a PDF: ${name}. It shows the rows on show, as they will print.`);
    return "ok";
  }

  /* ----- sheets ----- */

  function switchSheet(id: string, index: number) {
    const x = xlOf(id);
    if (!x || index === x.wb.active || !x.wb.sheets[index]) return;
    if (x.edit && !x.edit.text.startsWith("=")) commit(id, "none");
    const from = sheetName(x);
    // While a formula is typed, another sheet can be clicked to point at it.
    patch(id, (y) => ({ ...y, wb: { ...y.wb, active: index }, chartSel: null, filterMenu: null }));
    emit({ type: "sheetSwitched", windowId: id, sheet: x.wb.sheets[index].name, from });
  }
  function addSheet(id: string) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.edit) commit(id, "none");
    if (act(id, "Insert Sheet", { type: "addSheet" }, { keepAnts: true })) {
      const y = xlOf(id)!;
      emit({ type: "sheetAdded", windowId: id, sheet: sheetName(y), index: y.wb.active });
    }
  }
  /** Returns the problem (shown in a box) or null when renamed. */
  function renameSheet(id: string, index: number, name: string): string | null {
    const x = xlOf(id);
    if (!x) return null;
    const from = x.wb.sheets[index]?.name;
    if (!from || name.trim() === from) return null;
    if (blocked(id)) return "blocked";
    const problem = sheetNameProblem(x.wb, name, index);
    if (problem) {
      message(id, "Microsoft Excel", problem);
      return problem;
    }
    if (act(id, "Rename Sheet", { type: "renameSheet", sheet: index, name }, { keepAnts: true })) emit({ type: "sheetRenamed", windowId: id, from, to: name.trim() });
    return null;
  }
  function deleteSheet(id: string, index: number) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (x.wb.sheets.length <= 1) {
      message(id, "Microsoft Excel", "A workbook must contain at least one visible worksheet.\n\nTo hide, delete, or move the selected sheets, you must first insert a new sheet or unhide a sheet that is already hidden.");
      return;
    }
    const sh = x.wb.sheets[index];
    const run = () => {
      if (act(id, "Delete Sheet", { type: "deleteSheet", sheet: index })) emit({ type: "sheetDeleted", windowId: id, sheet: sh.name });
    };
    if (Object.keys(sh.cells).length || sh.charts.length) {
      message(id, "Microsoft Excel", "Microsoft Excel will permanently delete this sheet. Do you want to continue?", [
        { id: "delete", label: "Delete", primary: true, run },
        { id: "cancel", label: "Cancel" },
      ]);
      return;
    }
    run();
  }
  function moveSheet(id: string, index: number, to: number) {
    const x = xlOf(id);
    if (!x || blocked(id)) return;
    if (act(id, "Move Sheet", { type: "moveSheet", sheet: index, to }, { keepAnts: true })) emit({ type: "sheetMoved", windowId: id, sheet: x.wb.sheets[index].name, to });
  }
  function tabColor(id: string, index: number, color: string | null) {
    const x = xlOf(id);
    if (!x) return;
    if (act(id, "Tab Color", { type: "tabColor", sheet: index, color }, { keepAnts: true })) emit({ type: "sheetColoured", windowId: id, sheet: x.wb.sheets[index].name, color });
  }

  /* ----- find and replace ----- */

  function openFind(id: string, tab: "find" | "replace" = "find") {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) commit(id, "none");
    const prev = x.dialog?.kind === "find" ? x.dialog : null;
    setDialog(id, { kind: "find", tab, query: prev?.query ?? "", repl: prev?.repl ?? "", matchCase: prev?.matchCase ?? false, entire: prev?.entire ?? false, note: null });
  }
  function findNext(id: string): string | null {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "find" || !d.query) return null;
    const si = x.wb.active;
    const c = comp(x);
    const used = usedSize(sheetOf(x));
    const cur = selOf(x).active;
    const q = d.matchCase ? d.query : d.query.toLowerCase();
    const test = (r: number, col: number) => {
      const t0 = displayText(x.wb, c, si, r, col);
      const t = d.matchCase ? t0 : t0.toLowerCase();
      return d.entire ? t === q : t.includes(q);
    };
    const total = used.rows * used.cols;
    let k = cur.r * used.cols + cur.c;
    for (let i = 0; i < total; i++) {
      k = (k + 1) % Math.max(1, total);
      const r = Math.floor(k / used.cols);
      const col = k % used.cols;
      if (test(r, col)) {
        const p = { r, c: col };
        setSel(id, { ranges: [single(p)], active: p, anchor: p }, "find");
        reveal(id, p);
        emit({ type: "found", windowId: id, query: d.query, at: addr(r, col), how: "next" });
        patchDialog(id, { note: null });
        return addr(r, col);
      }
    }
    emit({ type: "found", windowId: id, query: d.query, at: null, how: "next" });
    message(id, "Microsoft Excel", "We couldn't find what you were looking for. Select Options for more ways to search.", undefined, "info");
    return null;
  }
  function replaceAll(id: string) {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "find" || !d.query) return;
    const si = x.wb.active;
    const sh = sheetOf(x);
    const before = x.wb;
    let n = 0;
    const cells: Record<string, import("./workbook").Cell | null> = {};
    const flags = d.matchCase ? "g" : "gi";
    const re = new RegExp(d.query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags);
    for (const [key, cell] of Object.entries(sh.cells)) {
      if (typeof cell.v === "string" && (d.entire ? (d.matchCase ? cell.v === d.query : cell.v.toLowerCase() === d.query.toLowerCase()) : re.test(cell.v))) {
        re.lastIndex = 0;
        cells[key] = { ...cell, v: d.entire ? d.repl : cell.v.replace(re, d.repl) };
        n++;
      }
      re.lastIndex = 0;
    }
    if (n) act(id, "Replace", { type: "cells", sheet: si, cells });
    emit({ type: "replaced", windowId: id, query: d.query, with: d.repl, count: n });
    if (n) emitEdits(id, before, [{ r0: 0, c0: 0, r1: usedSize(sh).rows - 1, c1: usedSize(sh).cols - 1 }], "replace");
    message(id, "Microsoft Excel", n ? `All done. We made ${n} replacement${n === 1 ? "" : "s"}.` : "We couldn't find anything to replace. Select Options for more ways to search.", undefined, "info");
  }

  /* ----- views ----- */

  function setZoom(id: string, z: number) {
    const v = Math.max(10, Math.min(400, Math.round(z)));
    const x = xlOf(id);
    if (!x || x.zoom === v) return;
    patch(id, (y) => ({ ...y, zoom: v }));
    emit({ type: "zoomed", windowId: id, zoom: v });
  }
  function toggleView(id: string, what: "gridlines" | "headings" | "formulaBar" | "formulas") {
    const x = xlOf(id);
    if (!x) return;
    const on = !x.view[what];
    patch(id, (y) => ({ ...y, view: { ...y.view, [what]: on } }));
    emit({ type: "viewToggled", windowId: id, what, on });
  }
  function setTab(id: string, tab: XlTab) {
    if (tab === "file") return openBackstage(id, "home");
    patch(id, (y) => ({ ...y, tab, backstage: null }));
  }

  /* ----- File ----- */

  function openBackstage(id: string, page: BackstagePage) {
    const x = xlOf(id);
    if (!x) return;
    if (x.edit) commit(id, "none");
    patch(id, (y) => ({ ...y, backstage: page, filterMenu: null }));
    emit({ type: "backstageOpened", windowId: id, page });
  }
  function closeBackstage(id: string) {
    patch(id, (y) => (y.start ? y : { ...y, backstage: null }));
  }

  /** Write the workbook into a folder. Returns "clash" when a file of that name is there. */
  function writeTo(id: string, folder: string, name: string, format: "xlsx" | "csv", replace: boolean, via: "save" | "saveAs"): "ok" | "clash" | string {
    const x = xlOf(id);
    if (!x) return "gone";
    const fs = get().fs;
    const content = format === "csv" ? csvOf(x.wb, today()) : writeWorkbook(x.wb);
    let r = applyFs(fs, { type: "writeFile", parent: folder, name, content, replace, now: now() });
    if (!r.ok) return r.clashes?.length ? "clash" : r.error ?? "error";
    // Saving over "Stock Count.xlsx" as "Stock count.xlsx": Excel writes a
    // new file and swaps it in, so the name ends up exactly as typed.
    const over = getNode(r.fs, r.ids[0]);
    if (over && over.name !== name && over.name.toLowerCase() === name.toLowerCase()) {
      const rn = applyFs(r.fs, { type: "rename", id: over.id, name, now: now() });
      if (rn.ok) r = { ...r, fs: rn.fs };
    }
    const node = getNode(r.fs, r.ids[0])!;
    set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "save" }].slice(-30) }));
    patch(id, (y) => ({ ...y, fileId: node.id, name: node.name, format, saved: y.wb, backstage: null, protectedView: false }));
    retitle(id);
    emit({ type: "workbookSaved", windowId: id, path: pathOf(r.fs, node.id), name: node.name, folder: pathOf(r.fs, folder), via, format, replaced: replace });
    emit({ type: "saved", path: pathOf(r.fs, node.id), name: node.name, folder: pathOf(r.fs, folder), content: format === "csv" ? content : `[workbook ${node.name}]`, replaced: replace, via });
    if (format === "csv") toast(id, "POSSIBLE DATA LOSS Some features might be lost if you save this workbook in the comma-delimited (.csv) format. To keep these features, save it in an Excel file format.");
    afterSaved(id);
    return "ok";
  }
  function afterSaved(id: string) {
    const x = xlOf(id);
    if (x?.closing) {
      patch(id, (y) => ({ ...y, closing: false }));
      b.closeWin(id, true);
    }
  }

  /** Ctrl+S and the Save button. A file that has never been saved asks for a name. */
  function save(id: string) {
    const x = xlOf(id);
    if (!x || x.start) return;
    if (x.edit) commit(id, "none");
    const y = xlOf(id)!;
    const fs = get().fs;
    const node = y.fileId ? getNode(fs, y.fileId) : undefined;
    if (node && !isInBin(fs, node.id) && node.parent) {
      const ext = extOf(node.name);
      writeTo(id, node.parent, node.name, ext === "csv" ? "csv" : "xlsx", true, "save");
      return;
    }
    patch(id, (z) => ({ ...z, dialog: { kind: "save", name: z.name.replace(/\.(xlsx|csv)$/i, ""), closing: false, isNew: true } }));
  }
  /** The "Save this file" box: a name and a folder. */
  function saveDialogOk(id: string, name: string, folderPath: string, choice: "save" | "dontSave" | "cancel" = "save") {
    const x = xlOf(id);
    const d = x?.dialog;
    if (!x || d?.kind !== "save") return;
    if (d.closing) emit({ type: "savePrompt", choice, name: x.name });
    if (choice === "cancel") {
      patch(id, (y) => ({ ...y, dialog: null, closing: false }));
      return;
    }
    if (choice === "dontSave") {
      patch(id, (y) => ({ ...y, dialog: null }));
      b.closeWin(id, true);
      return;
    }
    if (!d.isNew) {
      patch(id, (y) => ({ ...y, dialog: null }));
      save(id);
      return;
    }
    const folder = findByPath(get().fs, folderPath)?.id ?? knownFolderId(get().fs, "Documents");
    const clean = name.trim().replace(/\.xlsx$/i, "");
    if (!clean || !folder) return;
    const r = writeTo(id, folder, `${clean}.xlsx`, "xlsx", false, "saveAs");
    if (r === "clash") {
      message(id, "Microsoft Excel", `A file named '${clean}.xlsx' already exists in this location. Do you want to replace it?`, [
        {
          id: "yes",
          label: "Yes",
          primary: true,
          run: () => {
            patch(id, (y) => ({ ...y, dialog: null }));
            writeTo(id, folder, `${clean}.xlsx`, "xlsx", true, "saveAs");
          },
        },
        { id: "no", label: "No", run: () => patch(id, (y) => ({ ...y, dialog: d })) },
      ]);
      return;
    }
    if (r === "ok") patch(id, (y) => ({ ...y, dialog: y.dialog?.kind === "save" ? null : y.dialog }));
  }
  /** F12 and Save As > Browse: the Windows Save As box. */
  function saveAsDialog(id: string) {
    const x = xlOf(id);
    if (!x || x.start) return;
    if (x.edit) commit(id, "none");
    const fs = get().fs;
    const node = x.fileId ? getNode(fs, x.fileId) : undefined;
    const folder = node?.parent && !isInBin(fs, node.id) ? node.parent : knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({
      ...s,
      fileDialog: { mode: "save", purpose: { kind: "excelSave", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: x.name.replace(/\.(xlsx|csv)$/i, ""), type: x.format === "csv" ? "csv" : "xlsx", selection: null, confirm: null, error: null, renaming: null, search: "" },
    }));
  }
  /** File > Open > Browse: the Windows Open box. */
  function openDialog(id: string) {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "excelOpen", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: "", type: "excel", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }

  /** Workbooks for File > Open and the Start screen's Recent list. */
  function recent(n = 12) {
    const fs = get().fs;
    return Object.values(fs.nodes)
      .filter((x) => x.kind === "file" && ["xlsx", "csv"].includes(extOf(x.name)) && !isInBin(fs, x.id))
      .sort((p, q) => q.modified - p.modified)
      .slice(0, n)
      .map((x) => ({ id: x.id, name: x.name, folder: x.parent ? pathOf(fs, x.parent) : "", modified: x.modified }));
  }
  /** Folders the "Save this file" box offers. */
  function saveFolders(): string[] {
    const fs = get().fs;
    const docs = knownFolderId(fs, "Documents");
    const out = ["Documents"];
    const walk = (id: string, path: string, depth: number) => {
      for (const c of childrenOf(fs, id).filter((n) => n.kind === "folder").sort((p, q) => p.name.localeCompare(q.name))) {
        out.push(`${path}/${c.name}`);
        if (depth < 2) walk(c.id, `${path}/${c.name}`, depth + 1);
      }
    };
    if (docs) walk(docs, "Documents", 1);
    out.push("Desktop", "Downloads");
    return out;
  }

  /* ----- keyboard (ready mode; the cell editor handles its own keys) ----- */

  function onKey(id: string, e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }, inField: boolean): boolean {
    const x = xlOf(id);
    if (!x) return false;
    if (inField) return false;
    if (x.dialog || x.filterMenu) return false;
    const k = e.key.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (x.backstage) {
      if (e.key === "Escape" && !x.start) {
        closeBackstage(id);
        return true;
      }
      if (ctrl && k === "s") {
        save(id);
        return true;
      }
      return false;
    }
    if (x.start) return false;
    // Keys that arrive before the cell editor has the focus (fast typing)
    // carry on the typing rather than starting it again.
    if (x.edit) {
      const ed = x.edit;
      if (e.key.length === 1 && !ctrl && !e.altKey) {
        setEditText(id, ed.text.slice(0, ed.caret) + e.key + ed.text.slice(ed.caret), ed.caret + 1);
        return true;
      }
      if (e.key === "Backspace") {
        if (ed.caret > 0) setEditText(id, ed.text.slice(0, ed.caret - 1) + ed.text.slice(ed.caret), ed.caret - 1);
        return true;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        commit(id, e.key === "Tab" ? (e.shiftKey ? "left" : "right") : e.shiftKey ? "up" : "down", e.key === "Enter" && ctrl);
        return true;
      }
      if (e.key === "Escape") {
        cancelEdit(id);
        return true;
      }
      if (e.key.startsWith("Arrow")) {
        const [dr, dc] = arrow(e.key);
        if (!pointMove(id, dr, dc, e.shiftKey) && commit(id, "none")) move(id, dr, dc);
        return true;
      }
      return false;
    }
    if (x.chartSel) {
      if (e.key === "Delete" || e.key === "Backspace") {
        deleteChart(id, x.chartSel);
        return true;
      }
      if (e.key === "Escape") {
        selectChart(id, null);
        return true;
      }
    }
    if (ctrl) {
      if (k === "c") copy(id);
      else if (k === "x") copy(id, true);
      else if (k === "v") paste(id);
      else if (k === "z") undo(id);
      else if (k === "y") redo(id);
      else if (k === "b" || k === "2") toggle(id, "b");
      else if (k === "i" || k === "3") toggle(id, "i");
      else if (k === "u" || k === "4") toggle(id, "u");
      else if (k === "s") save(id);
      else if (k === "f") openFind(id, "find");
      else if (k === "h") openFind(id, "replace");
      else if (k === "g") setDialog(id, { kind: "goto", ref: "" });
      else if (k === "a") selectAll(id);
      else if (k === "d") fillDir(id, "down");
      else if (k === "r") fillDir(id, "right");
      else if (k === "l" && e.shiftKey) toggleFilter(id);
      else if (k === "t" || k === "l") openTableDialog(id);
      else if (k === "n") blank();
      else if (k === "o") openBackstage(id, "open");
      else if (k === "p") openBackstage(id, "print");
      else if (k === "w") requestClose(id);
      else if (k === "1") b.info("formatCells");
      else if (e.key === ";") startEdit(id, "enter", formatTodayText());
      else if (e.key === " ") {
        const a = selOf(x).active;
        selectCols(id, a.c, a.c);
      } else if (e.key === "Home") goHome(id, true);
      else if (e.key === "End") goEnd(id);
      else if (e.key === "PageDown") switchSheet(id, Math.min(x.wb.sheets.length - 1, x.wb.active + 1));
      else if (e.key === "PageUp") switchSheet(id, Math.max(0, x.wb.active - 1));
      else if (e.key === "+" || e.key === "=") insertOrAsk(id, "insert");
      else if (e.key === "-") insertOrAsk(id, "delete");
      else if (e.key === "$" || (e.shiftKey && k === "4")) numberFormat(id, { type: "currency", dp: 2 });
      else if (e.key === "%" || (e.shiftKey && k === "5")) numberFormat(id, { type: "percent", dp: 0 });
      else if (e.key.startsWith("Arrow")) {
        const [dr, dc] = arrow(e.key);
        move(id, dr, dc, { extend: e.shiftKey, jump: true });
      } else if (e.key === "Enter") return false;
      else return false;
      return true;
    }
    if (e.altKey) {
      if (e.key === "=") {
        autoSum(id);
        return true;
      }
      return false;
    }
    switch (e.key) {
      case "ArrowUp":
      case "ArrowDown":
      case "ArrowLeft":
      case "ArrowRight": {
        const [dr, dc] = arrow(e.key);
        move(id, dr, dc, { extend: e.shiftKey });
        return true;
      }
      case "Enter":
        advance(id, e.shiftKey ? "up" : "down");
        return true;
      case "Tab":
        advance(id, e.shiftKey ? "left" : "right");
        return true;
      case "Home":
        goHome(id, false);
        return true;
      case "PageDown":
      case "PageUp":
        page(id, e.key === "PageDown" ? 1 : -1, 20);
        return true;
      case "F2":
        startEdit(id, "edit");
        return true;
      case "F12":
        saveAsDialog(id);
        return true;
      case "F5":
        setDialog(id, { kind: "goto", ref: "" });
        return true;
      case "F11":
        if (e.shiftKey) addSheet(id);
        else insertChart(id, "column");
        return true;
      case "Delete":
        clearContents(id);
        return true;
      case "Backspace":
        if (blocked(id)) return true;
        startEdit(id, "enter", "");
        return true;
      case "Escape":
        if (x.painter) patch(id, (y) => ({ ...y, painter: null }));
        else if (x.ants) {
          patch(id, (y) => ({ ...y, ants: null }));
          const c = get().clip;
          if (c?.kind === "text" && c.excel?.winId === id) set((s) => ({ ...s, clip: { kind: "text", text: c.text } }));
        }
        return true;
    }
    if (e.key === " " && e.shiftKey) {
      const a = selOf(x).active;
      selectRows(id, a.r, a.r);
      return true;
    }
    if (e.key.length === 1) {
      startEdit(id, "enter", e.key);
      return true;
    }
    return false;
  }
  const arrow = (key: string): [number, number] => (key === "ArrowUp" ? [-1, 0] : key === "ArrowDown" ? [1, 0] : key === "ArrowLeft" ? [0, -1] : [0, 1]);
  const formatTodayText = () => {
    const d = new Date(now());
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
  };

  /* ----- surviving a page reload ----- */

  /** What to keep of the open workbooks when the page is left. */
  function snapshot(): ExcelSnap[] {
    const s = get();
    return s.wm.wins
      .filter((w) => w.app === "excel")
      .sort((p, q) => p.z - q.z)
      .map((w) => {
        const x = xlOf(w.id)!;
        return { wb: x.wb, dirty: isDirty(x), name: x.name, fileId: x.fileId, format: x.format, sel: x.sel, scroll: x.scroll, protectedView: x.protectedView, start: x.start, zoom: x.zoom, bounds: w.bounds, maximised: w.maximised };
      });
  }
  /** Open them again (Excel's Document Recovery, in effect). */
  function restoreWindows(list: ExcelSnap[]) {
    for (const k of list) {
      if (k.fileId && !getNode(get().fs, k.fileId)) k.fileId = null;
      const x = newExcelState(k.wb, { name: k.name, fileId: k.fileId, format: k.format, sel: k.sel ?? {}, scroll: k.scroll ?? {}, protectedView: !!k.protectedView, start: !!k.start, backstage: k.start ? "home" : null, zoom: k.zoom ?? 100 });
      // A workbook with unsaved changes stays unsaved after the reload.
      if (k.dirty) x.saved = newWorkbook();
      const id = newWindow(x);
      if (k.bounds) b.wm({ type: "resize", id, bounds: k.bounds });
      if (k.maximised) b.wm({ type: "maximise", id });
    }
  }

  /* ----- a plain picture for checks ----- */

  function view(winId: string): WorkbookView | null {
    const x = xlOf(winId);
    if (!x) return null;
    const fs = get().fs;
    const sel = selOf(x);
    return {
      ...workbookOut(x.wb, today()),
      windowId: winId,
      path: x.fileId && getNode(fs, x.fileId) ? pathOf(fs, x.fileId) : null,
      name: x.name,
      dirty: isDirty(x),
      format: x.format,
      protectedView: x.protectedView,
      selection: x.start ? null : { sheet: sheetName(x), ranges: sel.ranges.map(rangeText), active: addr(sel.active.r, sel.active.c) },
      editing: x.edit ? { cell: addr(x.edit.at.r, x.edit.at.c), text: x.edit.text } : null,
      canUndo: x.undo.length > 0,
    };
  }
  /** By window id, by path (the open window, or the file read from disk), or the front Excel window. */
  function workbook(pathOrId?: string): WorkbookView | null {
    const s = get();
    if (!pathOrId) {
      const w = s.wm.wins.filter((x) => x.app === "excel").sort((p, q) => q.z - p.z)[0];
      return w ? view(w.id) : null;
    }
    if (xlOf(pathOrId)) return view(pathOrId);
    const n = findByPath(s.fs, pathOrId);
    if (!n || n.kind !== "file") return null;
    const open1 = openWindowFor(n.id);
    if (open1) return view(open1);
    const { wb, format } = bookFromFile(n.name, n.content);
    return { ...workbookOut(wb, today()), windowId: null, path: pathOf(s.fs, n.id), name: n.name, dirty: false, format, protectedView: false, selection: null, editing: null };
  }

  return {
    xlOf,
    patch,
    selOf,
    sheetOf,
    today,
    comp,
    open,
    blank,
    openFile,
    openText,
    enableEditing,
    requestClose,
    message,
    closeDialog,
    setDialog,
    patchDialog,
    toast,
    // selection
    select,
    dragTo,
    dragEnd,
    selectRange,
    selectCols,
    selectRows,
    selectAll,
    nameBox,
    move,
    advance,
    goHome,
    goEnd,
    takeReveal,
    reveal,
    setScroll,
    // typing
    startEdit,
    setEditText,
    setCaret,
    editModeToggle,
    point,
    pointMove,
    canPoint,
    acceptSuggestion,
    moveSuggestion,
    cancelEdit,
    commit,
    clearContents,
    clear,
    undo,
    redo,
    copy,
    paste,
    pasteText,
    // format
    style,
    toggle,
    numberFormat,
    decimals,
    fontSize,
    borders,
    merge,
    cellStyle,
    startPainter,
    autoSum,
    insertFunction,
    fillTo,
    fillDouble,
    fillDir,
    // structure
    resize,
    insert,
    remove,
    insertOrAsk,
    cellsDialogOk,
    hide,
    freeze,
    // data
    sortQuick,
    sortWarnOk,
    sortBy,
    openSortDialog,
    sortDialogOk,
    toggleFilter,
    filterColumn,
    clearFilters,
    openFilterMenu,
    closeFilterMenu,
    setFilterMenu,
    filterValues,
    openRemoveDuplicates,
    removeDuplicatesOk,
    openTableDialog,
    tableOk,
    openCf,
    cfOk,
    addCf,
    clearCf,
    openValidation,
    validationOk,
    // charts
    openChartDialog,
    chartDialogOk,
    insertChart,
    selectChart,
    updateChart,
    pictureDialog,
    insertPicture,
    pdfDialog,
    writePdf,
    deleteChart,
    // sheets
    switchSheet,
    addSheet,
    renameSheet,
    deleteSheet,
    moveSheet,
    tabColor,
    // find
    openFind,
    findNext,
    replaceAll,
    // views and file
    setZoom,
    toggleView,
    setTab,
    openBackstage,
    closeBackstage,
    writeTo,
    save,
    saveDialogOk,
    saveAsDialog,
    openDialog,
    recent,
    saveFolders,
    onKey,
    view,
    workbook,
    snapshot,
    restoreWindows,
    argumentAt,
    tokenize,
  };
}

export type { SimFs };
