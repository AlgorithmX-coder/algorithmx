/* Module 4 Do-it steps: real work in the practice Excel, on the ONE
 * remembered practice computer every module shares (desk2:pc). Pure data
 * plus the pure checks from m4Checks.ts and xlChecks.ts, so the tests can
 * read it without React.
 *
 * Each lesson's first step lays out what it needs: the workbook, put back
 * exactly as it began (so every go starts the same), with Excel windows
 * from before put away; the steps after it carry on in the same workbook.
 * Every step is a believable request from Sarah Patel, the warehouse
 * supervisor, about Northfield's real stock list, and every step can be
 * done by hand or by "Do it for me" (win11/excel/perform.ts). */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { FileNeed } from "../win11/ensure";
import { buildBook, northfieldBooks } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { wbReducer, workbookOut, type Workbook, type WorkbookOut } from "../win11/excel/workbook";
import { STORY_DAY, cellsStep } from "./xlChecks";
import {
  addRenameStep,
  clickCellStep,
  closeAndSaveStep,
  ctrlHomeStep,
  deleteSheetStep,
  findFileStep,
  nameBoxStep,
  openWorkbookStep,
  saveAsStep,
  saveInPlaceStep,
  selectColumnStep,
  selectRowStep,
  tabThenCellStep,
  undoStep,
} from "./m4Checks";

/* ── the workbooks ─────────────────────────────────────────────────── */

export const STOCK_PATH = "Documents/Stock/Stock November.xlsx";
export const RECOUNT_PATH = "Documents/Stock/Bay C recount.xlsx";
export const COPY_PATH = "Documents/Stock/Stock count 30-11-2026.xlsx";

/** Sarah's stock list as it lives on the computer: Aisle A, Aisle B, Aisle C. */
export const STOCK: Workbook = northfieldBooks()[STOCK_PATH];

/** The same, with an empty Sheet2 someone added and never used. */
export const STOCK_TABS: Workbook = { ...[{ type: "addSheet" as const, at: 3, name: "Sheet2" }, { type: "activate" as const, sheet: 0 }].reduce(wbReducer, STOCK), active: 0 };

/** A quick recount of bay C, typed in a hurry: four slips to put right. */
export const RECOUNT: Workbook = buildBook([
  {
    name: "Sheet1",
    rows: [
      ["Item", "Boxes", "Location", null],
      ["Pallet wrapp", 24, "C-01"],
      ["Labels (1000)", 1888, "C-02"],
      ["Paper cups 8oz", 40, "C-3"],
      ["Lids 8oz", 35, "C-04"],
      ["Napkins", 95, "C-08"],
      ["Glass cloths", 15, "C-06", "ask Sarah"],
    ],
    widths: [150, 80, 90, 90],
  },
]);

export const out = (wb: Workbook): WorkbookOut => workbookOut(wb, STORY_DAY);
const STOCK_OUT = out(STOCK);
const STOCK_TABS_OUT = out(STOCK_TABS);
const RECOUNT_OUT = out(RECOUNT);

const need = (path: string, wb: Workbook, fresh = true): FileNeed => ({ path, content: writeWorkbook(wb), fresh });

/** Excel open on a workbook put back as it began, nothing else on screen, maximised. */
const inExcel = (path: string, wb: Workbook): SimSeed => ({ open: [`excel:${path}`], closeExcel: true, maximise: true, needs: { folders: ["Documents/Stock"], files: [need(path, wb)] } });

/* ── 1. Rows, columns and cells: find it in the grid ───────────────── */

export const ROWS_DO: DoIt = {
  format: "Find it in the grid",
  intro: "Sarah's stock list for November, in the practice Excel. Open it from Documents, then find your way round it by row and column.",
  steps: [
    {
      kind: "sim",
      id: "m4-rows-open",
      say: "Sarah's stock list is in Documents > Stock. Open File Explorer from the taskbar, go to Documents, then Stock, and double-click Stock November.",
      hints: ["File Explorer is the yellow folder on the taskbar at the bottom of the screen.", "In File Explorer, click Documents on the left, double-click the Stock folder, then double-click Stock November. Excel opens it."],
      didIt: "I opened File Explorer, went to Documents, then Stock, and double-clicked Stock November. It opened in Excel.",
      done: "Open. A workbook opens on its first sheet: here, Aisle A.",
      seed: { open: [], closeExcel: true, needs: { folders: ["Documents/Stock"], files: [need(STOCK_PATH, STOCK)] } },
      showMe: "taskbar.explorer",
      perform: [
        { action: "navigate", arg: { path: "Documents/Stock" } },
        { action: "openFile", arg: { path: STOCK_PATH } },
        { action: "maximise", arg: "excel" },
      ],
      commit: "auto",
      check: openWorkbookStep(STOCK_PATH, { "Documents/Stock/Stock October.xlsx": "That is October's count, from last month.", "Documents/Stock/Bay C count.xlsx": "That is the bay C count on its own." }),
    },
    {
      kind: "sim",
      id: "m4-rows-row",
      say: "Find Rice 10kg in column A. Select its whole row: click the row number at the very left of it.",
      hints: ["Rows run across the screen. Their numbers are down the left-hand edge: 1, 2, 3.", "Rice 10kg is the third item down, on row 4. Click the grey number 4 at the left edge: the whole row lights up."],
      didIt: "I clicked the row number 4, at the left of Rice 10kg. The whole row is selected.",
      done: "That is a row: one item, everything about it, from left to right.",
      showMe: "excel.row.4",
      perform: [{ action: "selectRow", arg: 4 }],
      commit: "auto",
      check: selectRowStep(STOCK_OUT, "Aisle A", 4),
    },
    {
      kind: "sim",
      id: "m4-rows-col",
      say: "Now select the whole Boxes column: click its letter at the top.",
      hints: ["Columns run down the screen. Their letters are along the top, above the headings: A, B, C.", "Boxes is the second heading, so it is column B. Click the grey letter B at the top."],
      didIt: "I clicked the letter B, above the Boxes heading. The whole column is selected.",
      done: "That is a column: one detail, the number of boxes, for every item.",
      showMe: "excel.col.B",
      perform: [{ action: "selectColumn", arg: "B" }],
      commit: "auto",
      check: selectColumnStep(STOCK_OUT, "Aisle A", "B"),
    },
    {
      kind: "sim",
      id: "m4-rows-cell",
      say: "Sarah has counted the salt again: 12 boxes, not 9. Click the cell where the Salt 25kg row meets the Boxes column, type 12 and press Enter.",
      hints: ["Find Salt 25kg in column A, then move across that row to the Boxes column.", "The salt is on row 6, and Boxes is column B, so the cell is B6. Click it, type 12 and press Enter. Typing replaces the 9."],
      didIt: "I clicked B6, where the salt row meets the Boxes column, typed 12 and pressed Enter.",
      done: "Row and column together find the one cell you need. That cell is called B6.",
      showMe: "excel.col.B",
      perform: [{ action: "typeCell", arg: { cell: "B6", text: "12" } }],
      commit: "auto",
      check: cellsStep({ path: STOCK_PATH, start: STOCK_OUT, wants: [{ sheet: "Aisle A", addr: "B6", kind: "number", value: 12, where: "B6 (the Boxes for Salt 25kg)" }] }),
    },
  ],
};

/* ── 2. Cell addresses like B4: go to the cell ─────────────────────── */

export const ADDRESS_DO: DoIt = {
  format: "Go to the cell",
  intro: "Sarah leaves notes like \"check C7\". Four moves that find any cell by its name.",
  steps: [
    {
      kind: "sim",
      id: "m4-addr-click",
      say: "Sarah's note says: check C7. Click cell C7. The Name Box, at the top left above the letter A, says C7 when you are on it.",
      hints: ["The letter comes first: find column C along the top. Then the number: go down to row 7.", "Column C is Location. Row 7 is Pasta 5kg. Click the cell where they meet: it says A-06."],
      didIt: "I found column C, went down to row 7 and clicked the cell. The Name Box says C7.",
      done: "C7: column C, row 7. That is all a cell's name is.",
      seed: inExcel(STOCK_PATH, STOCK),
      showMe: "excel.col.C",
      perform: [{ action: "selectCell", arg: "C7" }],
      commit: "auto",
      check: clickCellStep("Aisle A", "C7"),
    },
    {
      kind: "sim",
      id: "m4-addr-namebox",
      say: "Go straight to B9 with the Name Box: click in the Name Box at the top left, type B9 and press Enter.",
      hints: ["The Name Box is the small white box on the left, just above the letter A. It shows the name of the cell you are on.", "Click in it once, type B9 (the letter, then the number) and press Enter. Excel jumps to B9."],
      didIt: "I clicked in the Name Box, typed B9 and pressed Enter. Excel jumped to B9.",
      done: "On a list with a thousand rows, the Name Box saves a lot of scrolling.",
      showMe: "excel.nameBox",
      perform: [{ action: "nameBox", arg: "B9" }],
      commit: "auto",
      check: nameBoxStep("Aisle A", "B9"),
    },
    {
      kind: "sim",
      id: "m4-addr-type",
      say: "Sarah's note: \"Stock cubes are 48 boxes, in B10. And type Checked in E1.\" Put 48 in B10 and Checked in E1.",
      hints: ["Use the Name Box, or find the cells yourself. B10 is column B, row 10. E1 is column E, row 1: the top of the empty column after Counted by.", "Click B10, type 48 and press Enter. Then click E1, type Checked with a capital C, and press Enter."],
      didIt: "I clicked B10 and typed 48, then clicked E1 and typed Checked.",
      done: "Two cells, found by their names, with exactly what Sarah asked for.",
      showMe: "excel.nameBox",
      perform: [
        { action: "typeCell", arg: { cell: "B10", text: "48" } },
        { action: "typeCell", arg: { cell: "E1", text: "Checked" } },
      ],
      commit: "auto",
      check: cellsStep({
        path: STOCK_PATH,
        start: STOCK_OUT,
        wants: [
          { sheet: "Aisle A", addr: "B10", kind: "number", value: 48, where: "B10 (the Boxes for Stock cubes)" },
          { sheet: "Aisle A", addr: "E1", kind: "text", value: "Checked", where: "E1" },
        ],
      }),
    },
    {
      kind: "sim",
      id: "m4-addr-home",
      say: "However far you go, Ctrl+Home takes you back to A1, the top-left cell. Click any cell in the list, then hold Ctrl and press Home.",
      hints: ["Ctrl is in the bottom corners of the keyboard. Home is in the group of keys above the arrows (on a laptop it may share a key with an arrow: hold Fn too).", "Click any cell other than A1. Then hold Ctrl down, press Home once, and let go. The Name Box says A1."],
      didIt: "I clicked a cell, then pressed Ctrl+Home. Excel jumped back to A1.",
      done: "A1 is always the top-left cell. Ctrl+Home gets you there from anywhere.",
      showMe: "excel.nameBox",
      perform: [
        { action: "selectCell", arg: "C8" },
        { action: "pressKey", arg: "Ctrl+Home" },
      ],
      commit: "auto",
      check: ctrlHomeStep("Aisle A"),
      keyNote: "Ctrl+Home works the same in real Excel. If your keyboard has no Home key, click the Name Box, type A1 and press Enter instead.",
    },
  ],
};

/* ── 3. Typing in and fixing mistakes: fix the mistake ─────────────── */

const FIX_ALL = ["Sheet1!A2", "Sheet1!B3", "Sheet1!C4", "Sheet1!D7"];
const fixes = (own: string) => FIX_ALL.filter((x) => x !== own);

export const FIX_DO: DoIt = {
  format: "Fix the mistake",
  intro: "A quick recount of bay C, typed in a hurry. Five slips, each put right the best way: type over it, change part of it, undo it, or clear it.",
  steps: [
    {
      kind: "sim",
      id: "m4-fix-retype",
      say: "The labels say 1888, but Sarah counted 18. Click B3, type 18 and press Enter. Typing replaces what was there.",
      hints: ["B3 is column B, row 3: the Boxes for Labels (1000).", "Click B3 once (do not double-click), type 18 and press Enter. No need to delete the 1888 first."],
      didIt: "I clicked B3, typed 18 and pressed Enter. The 1888 is gone.",
      done: "Typing over a cell replaces it. For a short number, that is the quickest fix.",
      seed: inExcel(RECOUNT_PATH, RECOUNT),
      showMe: "excel.col.B",
      perform: [{ action: "typeCell", arg: { cell: "B3", text: "18" } }],
      commit: "auto",
      check: cellsStep({ path: RECOUNT_PATH, start: RECOUNT_OUT, wants: [{ sheet: "Sheet1", addr: "B3", kind: "number", value: 18, where: "B3 (the Boxes for Labels)" }], allow: fixes("Sheet1!B3") }),
    },
    {
      kind: "sim",
      id: "m4-fix-f2",
      say: "A2 says Pallet wrapp, with one p too many. Change just that letter: click A2, press F2 (or double-click the cell), press Backspace once to remove the last p, then press Enter.",
      hints: ["F2 is in the row of keys along the very top of the keyboard. It lets you change part of a cell instead of typing all of it again.", "After F2 the flashing line sits at the end of Pallet wrapp. One Backspace removes the last p. Then press Enter."],
      didIt: "I clicked A2, pressed F2, removed the extra p and pressed Enter. It says Pallet wrap.",
      done: "F2 changes part of a cell. On a long name, it saves typing it all again, and making a new slip.",
      showMe: "excel.col.A",
      perform: [{ action: "editCell", arg: { cell: "A2", text: "Pallet wrap" } }],
      commit: "auto",
      check: cellsStep({
        path: RECOUNT_PATH,
        start: RECOUNT_OUT,
        wants: [{ sheet: "Sheet1", addr: "A2", kind: "text", value: "Pallet wrap", where: "A2" }],
        allow: fixes("Sheet1!A2"),
        method: { addr: "A2", how: "edit", refuse: "You typed the whole name again. That works on a short word, but on a long one it is easy to make a new slip. This step is about F2: click A2, press F2, and change just the last letter. (Type Pallet wrapp back in first if you like, or press Ctrl+Z.)" },
      }),
    },
    {
      kind: "sim",
      id: "m4-fix-code",
      say: "The paper cups are in C-03, but C4 says C-3. Fix C4 so it says C-03, written like the other locations.",
      hints: ["Look down column C: every location is a C, a dash and two figures. C4 is missing its 0.", "Click C4 and type C-03 (a capital C), or press F2 and put the 0 in after the dash. Then press Enter."],
      didIt: "I clicked C4, typed C-03 and pressed Enter.",
      done: "Every location written the same way. A search for C-03 now finds the cups.",
      showMe: "excel.col.C",
      perform: [{ action: "typeCell", arg: { cell: "C4", text: "C-03" } }],
      commit: "auto",
      check: cellsStep({ path: RECOUNT_PATH, start: RECOUNT_OUT, wants: [{ sheet: "Sheet1", addr: "C4", kind: "text", value: "C-03", where: "C4 (the Location for Paper cups 8oz)" }], allow: fixes("Sheet1!C4") }),
    },
    {
      kind: "sim",
      id: "m4-fix-undo",
      say: "Practise the rescue for a wrong number: type 999 in B5 and press Enter. Then press Ctrl+Z (or the Undo arrow at the top left) to put the 35 back.",
      hints: ["Click B5, the Boxes for Lids 8oz. Type 999 and press Enter. That is your pretend mistake.", "Now hold Ctrl and press Z once. The 999 goes and 35 comes back. The Undo arrow, at the top left of Excel, does the same."],
      didIt: "I typed 999 in B5 and pressed Enter, then chose Undo. B5 says 35 again.",
      done: "Ctrl+Z takes back your last change, whatever it was. Press it again to go back further.",
      showMe: "excel.qat.undo",
      perform: [
        { action: "typeCell", arg: { cell: "B5", text: "999" } },
        { action: "excelUndo" },
      ],
      commit: "auto",
      check: undoStep(RECOUNT_PATH, "Sheet1", "B5", "999", RECOUNT_OUT, FIX_ALL),
    },
    {
      kind: "sim",
      id: "m4-fix-clear",
      say: "D7 has a stray note, \"ask Sarah\", in a column with no heading. Click D7 and press Delete to empty it.",
      hints: ["D7 is column D, row 7: to the right of Glass cloths' location.", "Click D7 once and press the Delete key. Do not press the space bar: a space looks empty but is not."],
      didIt: "I clicked D7 and pressed Delete. The cell is empty.",
      done: "Empty, really empty. A note belongs in a column with a heading that says Notes.",
      showMe: "excel.col.D",
      perform: [{ action: "clearCells", arg: "D7" }],
      commit: "auto",
      check: cellsStep({ path: RECOUNT_PATH, start: RECOUNT_OUT, wants: [{ sheet: "Sheet1", addr: "D7", kind: "empty", where: "D7" }], allow: fixes("Sheet1!D7") }),
    },
  ],
};
/* ── 4. Sheets and tabs: find your way round a workbook ────────────── */

export const TABS_DO: DoIt = {
  format: "Round the workbook",
  intro: "One workbook, a sheet for each aisle. Find the right tab, add one, change a number on the right sheet, and tidy away a stray one.",
  steps: [
    {
      kind: "sim",
      id: "m4-tabs-switch",
      say: "Sarah asks how many boxes of napkins are in aisle C. Click the Aisle C tab at the bottom, then click the napkins' Boxes cell.",
      hints: ["The tabs are along the bottom of the sheet: Aisle A, Aisle B, Aisle C. The white, underlined one is the sheet you are looking at.", "Click Aisle C. Napkins is on row 9, so click B9, in the Boxes column."],
      didIt: "I clicked the Aisle C tab, then B9, the Boxes for Napkins: 95.",
      done: "95 boxes. The same cell on another tab would be a different item altogether.",
      seed: inExcel(STOCK_PATH, STOCK_TABS),
      showMe: "excel.sheet.Aisle C",
      perform: [{ action: "selectCell", arg: { cell: "B9", sheet: "Aisle C" } }],
      commit: "auto",
      check: tabThenCellStep(STOCK_TABS_OUT, "Aisle C", "B9"),
    },
    {
      kind: "sim",
      id: "m4-tabs-add",
      say: "The warehouse has opened a new aisle, D. Add a sheet for it: click the + next to the tabs, then double-click the new tab, type Aisle D and press Enter.",
      hints: ["The + is just to the right of the last tab. It adds a new, empty sheet.", "Double-click the new tab's name: it goes white so you can type. Type Aisle D (capital A, capital D, one space) and press Enter."],
      didIt: "I clicked the + to add a sheet, double-clicked its tab, typed Aisle D and pressed Enter.",
      done: "A new tab with a name that says what is on it.",
      showMe: "excel.addSheet",
      perform: [
        { action: "addSheet" },
        { action: "renameSheet", arg: { to: "Aisle D" } },
      ],
      commit: "auto",
      check: addRenameStep(STOCK_PATH, "Aisle D", ["Aisle A", "Aisle B", "Aisle C", "Sheet2"]),
    },
    {
      kind: "sim",
      id: "m4-tabs-edit",
      say: "Daniel says aisle B has 26 boxes of blue roll, not 54. Change it on the Aisle B tab: the Boxes for Blue roll, B4.",
      hints: ["Check the tab first: click Aisle B at the bottom. B4 on another tab is a different item.", "On Aisle B, click B4 (Blue roll's Boxes), type 26 and press Enter."],
      didIt: "I clicked the Aisle B tab, then B4, typed 26 and pressed Enter.",
      done: "The right number on the right tab. The same cell on Aisle A is the rice.",
      showMe: "excel.sheet.Aisle B",
      perform: [{ action: "typeCell", arg: { cell: "B4", text: "26", sheet: "Aisle B" } }],
      commit: "auto",
      check: cellsStep({ path: STOCK_PATH, start: STOCK_TABS_OUT, multiSheet: true, wants: [{ sheet: "Aisle B", addr: "B4", kind: "number", value: 26, where: "B4 on Aisle B (the Boxes for Blue roll)" }] }),
    },
    {
      kind: "sim",
      id: "m4-tabs-delete",
      say: "Someone added an empty Sheet2 and never used it. Delete it: right-click the Sheet2 tab and choose Delete.",
      hints: ["Right-click means press the right-hand mouse button, on the Sheet2 tab at the bottom.", "A menu opens with Insert, Delete, Rename and more. Choose Delete. Make sure it is Sheet2, not an aisle."],
      didIt: "I right-clicked the Sheet2 tab and chose Delete. It has gone.",
      done: "Sheet2 has been deleted.",
      showMe: "excel.sheet.Sheet2",
      perform: [{ action: "deleteSheet", arg: "Sheet2" }],
      commit: "auto",
      check: deleteSheetStep(STOCK_PATH, "Sheet2", ["Aisle A", "Aisle B", "Aisle C"]),
    },
  ],
};

/* ── 5. Saving your work: keep it safe ─────────────────────────────── */

/** Stock November as step 1 leaves it: 44 boxes of Paper cups 8oz on Aisle C,
 *  saved. The dated copy and the last step carry on from this, never from 40. */
export const STOCK_SAVED: Workbook = wbReducer(STOCK, { type: "input", sheet: 2, at: { r: 3, c: 1 }, text: "44", today: STORY_DAY });
const COPY: Workbook = STOCK_SAVED;

export const SAVE_DO: DoIt = {
  format: "Keep it safe",
  intro: "Four saving moments: save the team's file where it lives, keep a dated copy, find the copy again, and close without losing anything.",
  steps: [
    {
      kind: "sim",
      id: "m4-save-ctrl-s",
      say: "Sarah's recount: aisle C has 44 boxes of Paper cups 8oz, not 40. Change B4 on the Aisle C tab, then save the file where it is: press Ctrl+S, or the Save button at the top left.",
      hints: ["Click the Aisle C tab, then B4 (Paper cups 8oz, Boxes). Type 44 and press Enter.", "Then hold Ctrl and press S. Or click the small disk picture at the very top left. The title bar changes to Saved."],
      didIt: "I clicked the Aisle C tab, changed B4 to 44, then pressed Ctrl+S. The file is saved where it lives.",
      done: "Save updates the file where it already is, so everyone who opens it sees 44.",
      seed: inExcel(STOCK_PATH, STOCK),
      showMe: "excel.qat.save",
      perform: [
        { action: "typeCell", arg: { cell: "B4", text: "44", sheet: "Aisle C" } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: saveInPlaceStep(STOCK_PATH, "Aisle C", "B4", 44, STOCK_OUT),
    },
    {
      kind: "sim",
      id: "m4-save-as",
      say: "Sarah wants a dated copy kept: press F12 (or File, Save As, Browse) and save it in Documents > Stock as Stock count 30-11-2026.",
      hints: ["F12 is on the top row of the keyboard. It opens the Save As box. (On some laptops, hold Fn too.)", "In the Save As box, check you are in Documents > Stock. Click in File name, delete what is there, type Stock count 30-11-2026 and press Save."],
      didIt: "I pressed F12, checked the folder was Documents > Stock, typed Stock count 30-11-2026 as the name and pressed Save.",
      done: "A dated copy in the right folder. Day, month and year with dashes, because a file name cannot have a / in it.",
      showMe: "excel.tab.file",
      perform: [{ action: "excelSaveAs", arg: { folder: "Documents/Stock", name: "Stock count 30-11-2026" } }],
      commit: "auto",
      check: saveAsStep({ folder: "Documents/Stock", name: "Stock count 30-11-2026.xlsx", via: "saveAs", what: "the copy" }),
      keyNote: "Some browsers keep F12 for themselves. If nothing happens, use File, then Save As, then Browse.",
    },
    {
      kind: "sim",
      id: "m4-save-find",
      say: "Find your copy again: open File Explorer from the taskbar, go to Documents > Stock, and double-click Stock count 30-11-2026.",
      hints: ["The yellow folder on the taskbar is File Explorer. Documents is on the left.", "Double-click the Stock folder. Your copy is there beside Stock November: double-click Stock count 30-11-2026."],
      didIt: "I opened File Explorer, went to Documents, then Stock, and double-clicked Stock count 30-11-2026.",
      done: "A clear name in the right folder means anyone can find it, including you next month.",
      seed: { open: [], closeExcel: true, needs: { folders: ["Documents/Stock"], files: [need(COPY_PATH, COPY, false)] } },
      showMe: "taskbar.explorer",
      perform: [
        { action: "navigate", arg: { path: "Documents/Stock" } },
        { action: "openFile", arg: { path: COPY_PATH } },
      ],
      commit: "auto",
      check: findFileStep(COPY_PATH, { [STOCK_PATH]: "That is the team's own stock list.", "Documents/Stock/Stock October.xlsx": "That is October's count." }),
    },
    {
      kind: "sim",
      id: "m4-save-close",
      say: "Back in the team's Stock November, with your 44 saved. One last count: aisle C has 33 boxes of Lids 8oz. Change B5 on the Aisle C tab to 33. Then close Excel with the X at its top right, and when Excel asks, choose Save.",
      hints: ["Aisle C tab, then B5 (Lids 8oz, Boxes): type 33 and press Enter.", "The X is at the very top right of the Excel window. A box asks whether to save: Save keeps your change, Don't Save throws it away."],
      didIt: "I changed B5 on Aisle C to 33, closed Excel with the X, and chose Save when it asked.",
      done: "Closed, with nothing lost.",
      seed: inExcel(STOCK_PATH, STOCK_SAVED),
      showMe: "window.excel.close",
      perform: [
        { action: "typeCell", arg: { cell: "B5", text: "33", sheet: "Aisle C" } },
        { action: "excelClose", arg: { choice: "save" } },
      ],
      commit: "auto",
      check: closeAndSaveStep(STOCK_PATH, "Aisle C", "B5", 33),
    },
  ],
};

/** Every Module 4 step, for the tests. */
export const M4_DO = [ROWS_DO, ADDRESS_DO, FIX_DO, TABS_DO, SAVE_DO];
export const M4_SIM_STEPS: SimStep[] = M4_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
