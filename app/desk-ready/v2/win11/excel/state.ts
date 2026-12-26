/* The practice Excel's window state, its events and the picture of a
 * workbook that lesson checks read. Types only, plus the fresh state. */

import type { Pos, Range } from "./addr";
import type { CfKind, CfLook, ChartKind, FilterCrit, Style, Workbook, WorkbookOut } from "./workbook";

export interface XlSel {
  ranges: Range[];
  active: Pos;
  anchor: Pos;
  /** Where a run of Tab presses began, so Enter goes back to that column. */
  tabFrom?: number;
}

/** A reference being picked with the mouse or arrows while a formula is
 * typed ("Point" mode). */
export interface XlPoint {
  at: number;
  len: number;
  anchor: Pos;
  range: Range;
  sheet: number;
}

export interface XlEdit {
  sheet: number;
  at: Pos;
  text: string;
  caret: number;
  /** Enter: typing replaced the cell (arrows finish). Edit: F2 or a
   * double-click (arrows move the caret). */
  mode: "enter" | "edit";
  from: "cell" | "bar";
  /** How the edit began: typing over the cell, F2 or a double-click
   * (editing what is there), or a click in the formula bar. */
  began?: "typed" | "edit" | "bar";
  point: XlPoint | null;
  /** The function list under a formula being typed. */
  suggest: { items: string[]; index: number } | null;
}

export type XlTab = "file" | "home" | "insert" | "draw" | "pageLayout" | "formulas" | "data" | "review" | "view" | "help" | "chartDesign" | "format" | "tableDesign";
export type BackstagePage = "home" | "new" | "open" | "info" | "save" | "saveAs" | "print" | "share" | "export" | "close" | "account" | "options";

export type XlDialog =
  | { kind: "sort"; range: Range; header: boolean; levels: { col: number; dir: "asc" | "desc" }[] }
  | { kind: "removeDup"; range: Range; header: boolean; cols: number[] }
  | { kind: "find"; tab: "find" | "replace"; query: string; repl: string; matchCase: boolean; entire: boolean; note: string | null }
  | { kind: "cf"; range: Range; rule: CfKind; a: string; b: string; look: CfLook }
  | { kind: "chart"; range: Range; tab: "recommended" | "all"; pick: ChartKind }
  | { kind: "table"; ref: string; header: boolean; style: string }
  | { kind: "validation"; range: Range; source: string }
  | { kind: "cells"; op: "insert" | "delete"; choice: "right" | "down" | "row" | "col" | "left" | "up" }
  | { kind: "size"; axis: "row" | "col"; value: string }
  | { kind: "goto"; ref: string }
  | { kind: "chartTitle"; chartId: string; value: string }
  | { kind: "sortWarn"; range: Range; region: Range; expand: boolean; dir: "asc" | "desc"; col: number }
  | { kind: "customFilter"; col: number; mode: "number" | "text"; op: string; value: string; value2: string }
  | { kind: "save"; name: string; closing: boolean; isNew: boolean; folder?: string }
  | { kind: "message"; title: string; body: string; icon?: "warning" | "info" | "error" | "question"; buttons: { id: string; label: string; primary?: boolean; run?: () => void }[] };

export interface ExcelState {
  kind: "excel";
  /** The Start screen when Excel opens with no file. */
  start: boolean;
  wb: Workbook;
  /** The file it was opened from or saved to. */
  fileId: string | null;
  /** "Book1", or the file's name with its ending ("Delivery log.xlsx"). */
  name: string;
  format: "xlsx" | "csv";
  /** The workbook as last opened or saved (dirty when wb differs). */
  saved: Workbook;
  /** Opened from an email: read-only until Enable Editing. */
  protectedView: boolean;
  /** By sheet id. */
  sel: Record<string, XlSel>;
  scroll: Record<string, { top: number; left: number }>;
  edit: XlEdit | null;
  undo: { wb: Workbook; what: string; sheet: string; sel: XlSel }[];
  redo: { wb: Workbook; what: string; sheet: string; sel: XlSel }[];
  /** Marching ants round what was copied or cut. */
  ants: { sheet: string; range: Range; cut: boolean } | null;
  tab: XlTab;
  backstage: BackstagePage | null;
  zoom: number;
  dialog: XlDialog | null;
  filterMenu: { col: number; x: number; y: number; search: string; ticks: string[] | null } | null;
  chartSel: string | null;
  painter: { style: Style | undefined; sticky: boolean } | null;
  /** Close the window once the save prompt is answered. */
  closing: boolean;
  view: { gridlines: boolean; headings: boolean; formulaBar: boolean; formulas: boolean };
  /** Number of the "BookN" this new workbook took. */
  bookNo: number;
  /** A short note under the ribbon (e.g. after Remove Duplicates). */
  toast: { id: number; text: string } | null;
}

/* ---------- events ---------- */

type Via = "typed" | "paste" | "fill" | "delete" | "autosum" | "replace" | "undo";

export type ExcelEvent =
  | { type: "workbookOpened"; windowId: string; path: string | null; name: string; via: "file" | "attachment" | "new" | "start"; sheets: string[] }
  | { type: "workbookSaved"; windowId: string; path: string; name: string; folder: string; via: "save" | "saveAs"; format: "xlsx" | "csv"; replaced: boolean }
  | { type: "editingEnabled"; windowId: string; name: string }
  | { type: "cellSelected"; windowId: string; sheet: string; range: string; active: string; via: "click" | "drag" | "keyboard" | "nameBox" | "header" | "all" | "find" | "perform" }
  | {
      type: "cellEdited";
      windowId: string;
      sheet: string;
      addr: string;
      /** The formula bar text before and after. */
      before: string;
      after: string;
      /** Exactly what was typed (or pasted) into the cell. */
      raw: string;
      kind: "value" | "formula" | "empty";
      via: Via;
      /** For typing: whether it replaced the cell, or changed what was
       * there (F2 or a double-click), or was done in the formula bar. */
      how?: "typed" | "edit" | "bar";
      /** The worked-out value and what the cell shows now. */
      value: number | string | boolean | null;
      text: string;
    }
  | { type: "rangeFilled"; windowId: string; sheet: string; from: string; to: string; how: "drag" | "doubleClick" | "menu" | "keyboard" }
  | { type: "formatApplied"; windowId: string; sheet: string; range: string; what: string; value: unknown }
  | { type: "columnResized"; windowId: string; sheet: string; cols: string[]; width: number; how: "drag" | "autofit" | "dialog" }
  | { type: "rowResized"; windowId: string; sheet: string; rows: number[]; height: number; how: "drag" | "autofit" | "dialog" }
  | { type: "rowsInserted" | "rowsDeleted"; windowId: string; sheet: string; at: number; count: number }
  | { type: "columnsInserted" | "columnsDeleted"; windowId: string; sheet: string; at: string; count: number }
  | { type: "cellsShifted"; windowId: string; sheet: string; range: string; dir: "down" | "right" | "up" | "left" }
  | { type: "hidden" | "unhidden"; windowId: string; sheet: string; axis: "row" | "col"; items: string[] }
  | { type: "sorted"; windowId: string; sheet: string; range: string; by: string[]; dir: "asc" | "desc"; dirs: ("asc" | "desc")[]; header: boolean }
  | { type: "filterToggled"; windowId: string; sheet: string; range: string | null; on: boolean }
  | { type: "filtered"; windowId: string; sheet: string; column: string; criteria: FilterCrit | null; shown: number; hiddenRows: number[] }
  | { type: "duplicatesRemoved"; windowId: string; sheet: string; range: string; columns: string[]; removed: number; remaining: number }
  | { type: "tableMade"; windowId: string; sheet: string; range: string; name: string; style: string; header: boolean }
  | { type: "conditionalFormatAdded"; windowId: string; sheet: string; range: string; kind: CfKind; a?: string | number; b?: number; look: string }
  | { type: "conditionalFormatCleared"; windowId: string; sheet: string; range: string | null }
  | { type: "validationSet"; windowId: string; sheet: string; range: string; items: string[] | null }
  | { type: "frozen"; windowId: string; sheet: string; rows: number; cols: number; how: "topRow" | "firstColumn" | "panes" | "unfreeze" }
  | { type: "sheetAdded"; windowId: string; sheet: string; index: number }
  | { type: "sheetRenamed"; windowId: string; from: string; to: string }
  | { type: "sheetDeleted"; windowId: string; sheet: string }
  | { type: "sheetMoved"; windowId: string; sheet: string; to: number }
  | { type: "sheetSwitched"; windowId: string; sheet: string; from: string }
  | { type: "sheetColoured"; windowId: string; sheet: string; color: string | null }
  | { type: "chartInserted"; windowId: string; sheet: string; kind: ChartKind; range: string; id: string; title: string }
  | { type: "chartChanged"; windowId: string; sheet: string; id: string; what: "moved" | "resized" | "title" | "kind" | "legend"; value?: unknown }
  | { type: "chartDeleted"; windowId: string; sheet: string; id: string }
  | { type: "pictureInserted"; windowId: string; sheet: string; id: string; name: string; path: string }
  | { type: "pictureDeleted"; windowId: string; sheet: string; id: string; name: string }
  | { type: "pdfExported"; windowId: string; sheet: string; path: string; name: string; rows: string[][] }
  | { type: "excelUndone" | "excelRedone"; windowId: string; what: string }
  | { type: "found"; windowId: string; query: string; at: string | null; how: "next" | "all" }
  | { type: "replaced"; windowId: string; query: string; with: string; count: number }
  | { type: "zoomed"; windowId: string; zoom: number }
  | { type: "viewToggled"; windowId: string; what: "gridlines" | "headings" | "formulaBar" | "formulas"; on: boolean }
  | { type: "backstageOpened"; windowId: string; page: BackstagePage }
  | { type: "editCancelled"; windowId: string; sheet: string; addr: string }
  | { type: "excelPrompt"; windowId: string; prompt: string; choice: string };

/** What handle.workbook() gives a check. */
export type WorkbookView = WorkbookOut & {
  windowId: string | null;
  path: string | null;
  name: string;
  /** Changed since it was opened or saved. */
  dirty: boolean;
  format: "xlsx" | "csv";
  protectedView: boolean;
  selection: { sheet: string; ranges: string[]; active: string } | null;
  editing: { cell: string; text: string } | null;
  /** Undo has something to take back (false for a file not open, and
   *  after leaving the lesson and coming back, when Excel starts afresh). */
  canUndo?: boolean;
};
