/* Module 5 Do-it steps: putting Northfield's real business data into the
 * practice Excel, on the ONE remembered practice computer (desk2:pc). Pure
 * data plus the pure checks from m5Checks.ts and xlChecks.ts (and, for the
 * last step, Module 1's email checks), so the tests can read it.
 *
 * Each lesson's first step lays out the workbook it is about, put back as it
 * began, with Excel windows from before put away; the steps after it carry
 * on in it. The delivery notes the learner types from sit on the desk beside
 * the computer (the help rail), as paper does at a real desk. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { FileNeed } from "../win11/ensure";
import { BOOKS, buildBook, northfieldBooks } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { wbReducer, type Workbook } from "../win11/excel/workbook";
import { MAIL_PEOPLE } from "../win11/seed";
import type { ReplyRule } from "../win11/outlook/mail";
import { ADDR, type ComposeSpec } from "./m1Checks";
import { out } from "./m4Steps";
import { cellsStep, STORY_DAY, type Want } from "./xlChecks";
import { boldStep, clearFilterStep, dedupeStep, filterStep, freezeStep, saveRowsStep, sendCheckedHold, sendCheckedStep, sortStep, typedRowsStep, widenStep, type CheckedSpec, type Col, type Rec, type RowsSpec } from "./m5Checks";
import { notePaper, type DeliveryNoteData } from "./paperDocs";


const need = (path: string, wb: Workbook, fresh = true): FileNeed => ({ path, content: writeWorkbook(wb), fresh });
const inExcel = (path: string, wb: Workbook, extra: SimSeed["needs"] = {}): SimSeed => ({ open: [`excel:${path}`], closeExcel: true, maximise: true, needs: { ...extra, folders: [path.split("/").slice(0, -1).join("/"), ...(extra.folders ?? [])], files: [need(path, wb), ...(extra.files ?? [])] } });
const set = (wb: Workbook, cells: Record<string, string>): Workbook =>
  Object.entries(cells).reduce((w, [a, text]) => {
    const m = /^([A-Z])(\d+)$/.exec(a)!;
    return wbReducer(w, { type: "input", sheet: 0, at: { r: Number(m[2]) - 1, c: m[1].charCodeAt(0) - 65 }, text, today: STORY_DAY });
  }, wb);

/* ── today's delivery notes (Monday 30 November 2026) ──────────────── */

const DAY: [number, number, number] = [2026, 11, 30];
export const NOTES: Record<string, DeliveryNoteData> = {
  kent: { supplier: "Kent Flour Mills", from: "Mill Lane, Ashford, Kent", dn: "DN-40971", date: "30/11/2026", order: "4466", item: "Plain flour 25kg", ordered: 40, delivered: 40, signed: "SP" },
  harlow: { supplier: "Harlow Packaging", from: "Edinburgh Way, Harlow, Essex", dn: "DN-77902", date: "30/11/2026", order: "4468", item: "Pallet wrap", ordered: 12, delivered: 10, signed: "SP" },
  cups: { supplier: "Brightwater Cups", from: "Quay Street, Bristol", dn: "DN-11705", date: "30/11/2026", order: "4469", item: "Paper cups 8oz", ordered: 30, delivered: 30, signed: "DO" },
  ashby: { supplier: "Ashby Foods", from: "Station Road, Ashby-de-la-Zouch", dn: "DN-30288", date: "30/11/2026", order: "4471", item: "Tinned tomatoes", ordered: 24, delivered: 24, signed: "SP" },
};
const rec = (d: DeliveryNoteData): Rec => [DAY, d.dn, d.supplier, d.item, d.ordered, d.delivered];
const typed = (d: DeliveryNoteData) => [d.date, d.dn, d.supplier, d.item, String(d.ordered), String(d.delivered)];

/* ── 1. One row for one thing: from the paper to the sheet ─────────── */

export const TODAY_PATH = "Documents/Deliveries/Deliveries 30-11-2026.xlsx";
export const TODAY_COLS: Col[] = [
  { col: "A", head: "Date", kind: "date" },
  { col: "B", head: "Delivery note", kind: "text" },
  { col: "C", head: "Supplier", kind: "text" },
  { col: "D", head: "Item", kind: "text" },
  { col: "E", head: "Number expected", kind: "number" },
  { col: "F", head: "Number received", kind: "number" },
];
/** Today's sheet, with headings a beginner cannot misread and nothing else yet. */
export const TODAY: Workbook = buildBook([{ name: "Deliveries", rows: [TODAY_COLS.map((c) => c.head)], widths: [92, 104, 150, 150, 124, 124] }]);
const TODAY_OUT = out(TODAY);
const today = (records: Rec[], rows: number[], keep: number[] = []): RowsSpec => ({ path: TODAY_PATH, sheet: "Deliveries", start: TODAY_OUT, cols: TODAY_COLS, key: 1, records, rows, keep });

export const ROWS_DO: DoIt = {
  format: "From the paper to the sheet",
  intro: "This morning's delivery notes are on your desk. Type each one into today's delivery sheet: one delivery on each row, each detail under its heading.",
  steps: [
    {
      kind: "sim",
      id: "m5-rows-first",
      say: "Type delivery note DN-40971 (on your desk, right) into row 2: the date, the note number, the supplier, the item, then Qty ordered under Number expected and Qty delivered under Number received. Press Tab to move right.",
      hints: ["Click A2 and type the date the UK way, 30/11/2026. Press Tab: you move to B2.", "Then DN-40971, Tab, Kent Flour Mills, Tab, Plain flour 25kg, Tab, 40, Tab, 40, and Enter. Just the numbers: the headings say what they count."],
      didIt: "I clicked A2 and typed DN-40971 across row 2, pressing Tab between the details: 30/11/2026, DN-40971, Kent Flour Mills, Plain flour 25kg, 40 and 40.",
      done: "One delivery, one row, every detail under its heading.",
      seed: inExcel(TODAY_PATH, TODAY),
      showMe: "excel.col.A",
      paper: [notePaper(NOTES.kent)],
      perform: [{ action: "typeCells", arg: { start: "A2", rows: [typed(NOTES.kent)] } }],
      commit: "auto",
      check: typedRowsStep(today([rec(NOTES.kent)], [2])),
      keyNote: "Qty ordered is what Northfield expected; Qty delivered is what came off the lorry. Each goes under the heading that says so.",
    },
    {
      kind: "sim",
      id: "m5-rows-more",
      say: "Two more delivery notes: DN-77902 and DN-11705 (switch between them with the tabs on the paper). Type each on its own row, rows 3 and 4.",
      hints: ["After row 2, press Enter: Excel takes you back to column A on the next row, ready for the next delivery.", "Row 3: 30/11/2026, DN-77902, Harlow Packaging, Pallet wrap, 12, 10. Row 4: 30/11/2026, DN-11705, Brightwater Cups, Paper cups 8oz, 30, 30."],
      didIt: "I typed DN-77902 across row 3 and DN-11705 across row 4, one detail in each cell.",
      done: "Three deliveries, three rows. Each can now be sorted, counted and found on its own.",
      showMe: "excel.row.3",
      paper: [notePaper(NOTES.harlow), notePaper(NOTES.cups)],
      perform: [{ action: "typeCells", arg: { start: "A3", rows: [typed(NOTES.harlow), typed(NOTES.cups)] } }],
      commit: "auto",
      check: typedRowsStep(today([rec(NOTES.harlow), rec(NOTES.cups)], [3, 4], [2])),
    },
    {
      kind: "sim",
      id: "m5-rows-late",
      say: "A late delivery has just come in: DN-30288 from Ashby Foods. Add it on the next empty row, with no gap above it.",
      hints: ["The next empty row is the one straight under your last delivery. A gap in the list stops Excel seeing it as one list.", "Row 5: 30/11/2026, DN-30288, Ashby Foods, Tinned tomatoes, 24, 24."],
      didIt: "I typed DN-30288 across row 5, straight under the others.",
      done: "No gaps: the list runs from row 1 down without a break.",
      showMe: "excel.row.5",
      paper: [notePaper(NOTES.ashby)],
      perform: [{ action: "typeCells", arg: { start: "A5", rows: [typed(NOTES.ashby)] } }],
      commit: "auto",
      check: typedRowsStep(today([rec(NOTES.ashby)], [5], [2, 3, 4])),
    },
    {
      kind: "sim",
      id: "m5-rows-save",
      say: "Save today's sheet where it lives: press Ctrl+S, or the Save button at the top left.",
      hints: ["Ctrl is at the bottom corners of the keyboard: hold it down and press S once.", "Or click the small disk picture at the very top left of Excel. The title bar changes to Saved."],
      didIt: "I pressed Ctrl+S. Today's sheet is saved in Documents > Deliveries.",
      done: "Saved, so Daniel and Sarah can open it.",
      showMe: "excel.qat.save",
      perform: [{ action: "excelSave" }],
      commit: "auto",
      check: saveRowsStep(today([rec(NOTES.kent), rec(NOTES.harlow), rec(NOTES.cups), rec(NOTES.ashby)], [2, 3, 4, 5])),
    },
  ],
};

/* ── 2. Headings that make sense: name the columns ─────────────────── */

export const LOG_PATH = "Documents/Deliveries/Delivery log.xlsx";
/** Last month's log as a new starter left it: headings that do not say what goes under them. */
export const LOG_OLD: Workbook = set(northfieldBooks()[LOG_PATH], { E1: "Expected", F1: "Received", G1: "Short by" });
const LOG_OLD_OUT = out(LOG_OLD);

export const SHIFT_PATH = "Documents/Rotas/Shift log.xlsx";
export const SHIFT: Workbook = BOOKS["Shift log.xlsx"]();
const SHIFT_OUT = out(SHIFT);

export const LIST_PATH = "Documents/Deliveries/Deliveries.xlsx";
/** November's deliveries, 22 rows, with the heading row not frozen yet. */
export const LIST: Workbook = wbReducer(northfieldBooks()[LIST_PATH], { type: "freeze", sheet: 0, rows: 0, cols: 0 });
const LIST_OUT = out(LIST);

const head = (sheet: string, addr: string, value: string, where = addr): Want => ({ sheet, addr, kind: "text", value, where });

export const HEADINGS_DO: DoIt = {
  format: "Name the columns",
  intro: "Headings tell everyone what goes in each column. Mend three that a new starter misread, write four from scratch, then make them stand out and stay in view.",
  steps: [
    {
      kind: "sim",
      id: "m5-head-fix",
      say: "A new starter typed a date under Expected, because the heading did not say it was a number. Change E1, F1 and G1 to Number expected, Number received and Number missing.",
      hints: ["E1, F1 and G1 are the headings over the three columns of numbers, along the top row.", "Click E1, type Number expected and press Tab. Then Number received, Tab, Number missing, Enter. A capital N, the rest small."],
      didIt: "I clicked E1 and typed Number expected, Number received and Number missing across E1, F1 and G1.",
      done: "Now each heading says what goes under it, and that it is a number.",
      seed: inExcel(LOG_PATH, LOG_OLD),
      showMe: "excel.col.E",
      perform: [{ action: "typeCells", arg: { start: "E1", rows: [["Number expected", "Number received", "Number missing"]] } }],
      commit: "auto",
      check: cellsStep({ path: LOG_PATH, start: LOG_OLD_OUT, wants: [head("November", "E1", "Number expected"), head("November", "F1", "Number received"), head("November", "G1", "Number missing")] }),
    },
    {
      kind: "sim",
      id: "m5-head-add",
      say: "The shift log has no headings at all. In row 1, type Date in A1, Staff name in B1, Shift in C1 and Hours worked in D1.",
      hints: ["Row 1 is empty, above the first shift. Click A1 to start.", "Type Date, press Tab, Staff name, Tab, Shift, Tab, Hours worked, then Enter. Capital first letter only."],
      didIt: "I clicked A1 and typed Date, Staff name, Shift and Hours worked across row 1.",
      done: "Four short headings. Now 7.5 means 7.5 hours worked, not a price or a date.",
      seed: inExcel(SHIFT_PATH, SHIFT),
      showMe: "excel.col.A",
      perform: [{ action: "typeCells", arg: { start: "A1", rows: [["Date", "Staff name", "Shift", "Hours worked"]] } }],
      commit: "auto",
      check: cellsStep({ path: SHIFT_PATH, start: SHIFT_OUT, wants: [head("Sheet1", "A1", "Date"), head("Sheet1", "B1", "Staff name"), head("Sheet1", "C1", "Shift"), head("Sheet1", "D1", "Hours worked")] }),
    },
    {
      kind: "sim",
      id: "m5-head-bold",
      say: "Make the headings stand out: select A1 to D1, then press Bold on the Home tab (or Ctrl+B).",
      hints: ["Press on A1 and drag across to D1, or click the row number 1 to select the whole row.", "Bold is the B on the Home tab, under the font name. Or hold Ctrl and press B."],
      didIt: "I selected A1 to D1 and pressed Bold.",
      done: "Bold headings: nobody mistakes them for a row of data.",
      showMe: "excel.rb.bold",
      perform: [{ action: "format", arg: { range: "A1:D1", what: "bold" } }],
      commit: "auto",
      check: boldStep(SHIFT_PATH, "Sheet1", ["A1", "B1", "C1", "D1"]),
    },
    {
      kind: "sim",
      id: "m5-head-freeze",
      say: "November's deliveries run to 22 rows. Keep the headings in view as you scroll: on the View tab, choose Freeze Panes, then Freeze Top Row.",
      hints: ["The tabs along the top of Excel: Home, Insert, ... View is near the right.", "On View, click Freeze Panes and choose Freeze Top Row from the list. Then scroll down: row 1 stays put."],
      didIt: "I opened the View tab, chose Freeze Panes, then Freeze Top Row.",
      done: "Row 1 stays at the top whatever you scroll to.",
      seed: inExcel(LIST_PATH, LIST),
      showMe: "excel.tab.view",
      perform: [{ action: "freeze", arg: "topRow" }],
      commit: "auto",
      check: freezeStep(LIST_PATH, "Deliveries"),
    },
  ],
};

/* ── 3. Dates and numbers done the same way: tidy it up ────────────── */

export const ORDERS_PATH = "Documents/Stock/Stock orders.xlsx";
export const ORDERS: Workbook = BOOKS["Stock orders.xlsx"]();
const ORDERS_OUT = out(ORDERS);
const ORDER_CELLS = ["A2", "A3", "A5", "C2", "C4", "A6", "B6", "C6"].map((a) => `Sheet1!${a}`);
const others = (own: string[]) => ORDER_CELLS.filter((x) => !own.includes(x));

/** The delivery log with its date column too narrow, so the dates show #####. */
export const LOG_NARROW: Workbook = wbReducer(northfieldBooks()[LOG_PATH], { type: "size", sheet: 0, axis: "col", indexes: [0], px: 44 });

export const TIDY_DO: DoIt = {
  format: "Tidy it up",
  intro: "Someone typed these orders four different ways. Make every date a real date and every quantity a real number, add one more the same way, then mend a column showing #####.",
  steps: [
    {
      kind: "sim",
      id: "m5-dates-fix",
      say: "Three dates in column A are text, not real dates: you can tell because they sit on the left. Retype them the UK way, day first: A2 03/11/2026, A3 04/11/2026, A5 06/11/2026.",
      hints: ["Real dates line up on the right of the cell, like the one in A4. Text lines up on the left.", "Click A2 and type 03/11/2026, Enter. A3: 04/11/2026. A5: 06/11/2026. Day, then month, then year, with slashes."],
      didIt: "I typed 03/11/2026 in A2, 04/11/2026 in A3 and 06/11/2026 in A5.",
      done: "Four real dates, all on the right. Now they sort oldest to newest.",
      seed: inExcel(ORDERS_PATH, ORDERS),
      showMe: "excel.col.A",
      perform: [
        { action: "typeCell", arg: { cell: "A2", text: "03/11/2026" } },
        { action: "typeCell", arg: { cell: "A3", text: "04/11/2026" } },
        { action: "typeCell", arg: { cell: "A5", text: "06/11/2026" } },
      ],
      commit: "auto",
      check: cellsStep({
        path: ORDERS_PATH,
        start: ORDERS_OUT,
        wants: [
          { sheet: "Sheet1", addr: "A2", kind: "date", value: [2026, 11, 3], where: "A2" },
          { sheet: "Sheet1", addr: "A3", kind: "date", value: [2026, 11, 4], where: "A3" },
          { sheet: "Sheet1", addr: "A5", kind: "date", value: [2026, 11, 6], where: "A5" },
        ],
        allow: others(["Sheet1!A2", "Sheet1!A3", "Sheet1!A5"]),
      }),
    },
    {
      kind: "sim",
      id: "m5-nums-fix",
      say: "Qty (boxes) must hold just numbers. Change C2 from 12 boxes to 12, and C4 from twenty to 20.",
      hints: ["The heading already says boxes, so the cell only needs the number.", "Click C2, type 12, Enter. Click C4, type 20, Enter. Numbers line up on the right when Excel can count them."],
      didIt: "I typed 12 in C2 and 20 in C4.",
      done: "Every quantity is a real number now, so the column can be added up.",
      showMe: "excel.col.C",
      perform: [
        { action: "typeCell", arg: { cell: "C2", text: "12" } },
        { action: "typeCell", arg: { cell: "C4", text: "20" } },
      ],
      commit: "auto",
      check: cellsStep({
        path: ORDERS_PATH,
        start: ORDERS_OUT,
        wants: [
          { sheet: "Sheet1", addr: "C2", kind: "number", value: 12, where: "C2" },
          { sheet: "Sheet1", addr: "C4", kind: "number", value: 20, where: "C4" },
        ],
        allow: others(["Sheet1!C2", "Sheet1!C4"]),
      }),
    },
    {
      kind: "sim",
      id: "m5-dates-add",
      say: "One more order to add, the same way as the rest: on row 6, the 9th of November 2026, Labels, 9 boxes.",
      hints: ["Same way as the rest: the date day first with slashes, the item, then just the number.", "A6: 09/11/2026, B6: Labels, C6: 9."],
      didIt: "I typed 09/11/2026 in A6, Labels in B6 and 9 in C6.",
      done: "Typed the same way as every other row, so it sorts and adds up with them.",
      showMe: "excel.row.6",
      perform: [{ action: "typeCells", arg: { start: "A6", rows: [["09/11/2026", "Labels", "9"]] } }],
      commit: "auto",
      check: cellsStep({
        path: ORDERS_PATH,
        start: ORDERS_OUT,
        wants: [
          { sheet: "Sheet1", addr: "A6", kind: "date", value: [2026, 11, 9], where: "A6" },
          { sheet: "Sheet1", addr: "B6", kind: "text", value: "Labels", where: "B6" },
          { sheet: "Sheet1", addr: "C6", kind: "number", value: 9, where: "C6" },
        ],
        allow: others(["Sheet1!A6", "Sheet1!B6", "Sheet1!C6"]),
      }),
    },
    {
      kind: "sim",
      id: "m5-dates-wide",
      say: "In the delivery log, column A shows ##### instead of dates. Nothing is wrong with the dates: the column is too narrow. Make column A wider so they show.",
      hints: ["Point at the thin line between the letters A and B at the top. The pointer turns into a double arrow.", "Double-click that line: Excel makes the column just wide enough. Or press on it and drag to the right."],
      didIt: "I double-clicked the line between the A and B headings. Column A fitted itself to the dates.",
      done: "##### never means the data is wrong. It means: make me wider.",
      seed: inExcel(LOG_PATH, LOG_NARROW),
      showMe: "excel.colEdge.A",
      perform: [{ action: "resizeColumn", arg: { col: "A", autofit: true } }],
      commit: "auto",
      check: widenStep(LOG_PATH, "November", "A", 66),
    },
  ],
};

/* ── 4. Sort and filter: answer Daniel's questions ─────────────────── */

const LIST_COLS = ["A", "B", "C", "D", "E", "F"];
const sortSpec = (by: string, dir: "asc" | "desc", headName: string, order: string, note: string) => ({ path: LIST_PATH, sheet: "Deliveries", start: LIST_OUT, cols: LIST_COLS, last: 23, by, dir, head: headName, order, note });

export const SORT_DO: DoIt = {
  format: "Answer a question",
  intro: "Daniel has three questions about November's deliveries. Sort and filter answer them in seconds, without changing a single delivery.",
  steps: [
    {
      kind: "sim",
      id: "m5-sort-supplier",
      say: "Daniel wants November's deliveries in supplier order. Click any supplier's name in column B, then on the Data tab choose Sort A to Z.",
      hints: ["Click ONE cell in the Supplier column, such as B5. Do not select the whole column: then only that column would move.", "Data is a tab along the top. Sort A to Z is the A-over-Z arrow. Every row moves together."],
      didIt: "I clicked a supplier's name in column B, then chose Data, Sort A to Z. The whole list is in supplier order.",
      done: "Ashby Foods first, every delivery still on its own row.",
      seed: inExcel(LIST_PATH, LIST),
      showMe: "excel.tab.data",
      perform: [{ action: "sort", arg: { col: "B", dir: "asc" } }],
      commit: "auto",
      check: sortStep(sortSpec("B", "asc", "Supplier", "A to Z", "")),
    },
    {
      kind: "sim",
      id: "m5-sort-pallets",
      say: "Which delivery had the most pallets? Sort by the Pallets column, largest first: click a number in column D, then Data, Sort Z to A.",
      hints: ["For numbers, Sort Z to A means largest first.", "Click one cell in column D, such as D3, then on the Data tab choose Sort Z to A."],
      didIt: "I clicked a cell in column D and chose Data, Sort Z to A. The biggest delivery is at the top.",
      done: "The answer is on row 2: Kent Flour Mills, 14 pallets, on 19 November.",
      showMe: "excel.rb.sortZA",
      perform: [{ action: "sort", arg: { col: "D", dir: "desc" } }],
      commit: "auto",
      check: sortStep(sortSpec("D", "desc", "Pallets", "largest first", "")),
    },
    {
      kind: "sim",
      id: "m5-filter",
      say: "How many deliveries came from Kent Flour Mills? Filter the Supplier column to show only Kent Flour Mills: Data, Filter, then the arrow on Supplier.",
      hints: ["Click one cell in the list, then Data, Filter. Small arrows appear on every heading.", "Click the arrow on Supplier. Untick Select All, tick Kent Flour Mills, and press OK."],
      didIt: "I turned on Filter, opened the arrow on Supplier, unticked Select All, ticked Kent Flour Mills and pressed OK.",
      done: "4 of 22 records found: that is Daniel's answer, at the bottom left.",
      showMe: "excel.rb.filter",
      perform: [{ action: "filter", arg: { col: "B", values: ["Kent Flour Mills"] } }],
      commit: "auto",
      check: filterStep(LIST_PATH, "Deliveries", LIST_OUT, "B", "Kent Flour Mills", 22, "Four deliveries from Kent Flour Mills. The other 18 are hidden, not deleted."),
    },
    {
      kind: "sim",
      id: "m5-filter-clear",
      say: "Clear the filter, so the next person sees every delivery: click the funnel on Supplier and choose Clear Filter, or Data, Clear.",
      hints: ["A funnel on the Supplier heading means a filter is on.", "Click it and choose Clear Filter From \"Supplier\". Or on the Data tab, press Clear."],
      didIt: "I opened the filter on Supplier and chose Clear Filter. All 22 deliveries are showing.",
      done: "All 22 back. Hidden was never deleted.",
      showMe: "excel.filter.B",
      perform: [{ action: "clearFilter", arg: { col: "B" } }],
      commit: "auto",
      check: clearFilterStep(LIST_PATH, "Deliveries", 22),
    },
  ],
};

/* ── 5. Checking your own work: check it against the paper ─────────── */

export const CHECK_PATH = "Documents/Deliveries/Deliveries 10 to 11 November.xlsx";
export const CHECK: Workbook = BOOKS["Deliveries to check.xlsx"]();
const CHECK_OUT = out(CHECK);
const CHECK_FIX = ["Sheet1!B2", "Sheet1!D3", "Sheet1!A4"];
const CHECK_ROWS = ["A", "B", "C", "D"].flatMap((c) => [5, 6].map((r) => `Sheet1!${c}${r}`));
const checkAllow = (own: string) => [...CHECK_FIX.filter((x) => x !== own), ...CHECK_ROWS];

const pallets = (supplier: string, from: string, dn: string, date: string, order: string, n: number, signed: string): DeliveryNoteData => ({ supplier, from, dn, date, order, item: "Pallets of mixed stock", ordered: n, delivered: n, signed });
export const CHECK_NOTES = [
  pallets("Brightline Supplies", "Riverside Park, Coventry", "DN-11630", "10/11/2026", "4417", 10, "SP"),
  pallets("Fenwick Packaging", "Fenwick Road, Hinckley", "DN-52210", "10/11/2026", "4420", 4, "SP"),
  pallets("Ashby Foods", "Station Road, Ashby-de-la-Zouch", "DN-30230", "10/11/2026", "4425", 7, "DO"),
  pallets("Ashby Foods", "Station Road, Ashby-de-la-Zouch", "DN-30241", "11/11/2026", "4431", 6, "DO"),
].map(notePaper);

const FIXED: Want[] = [
  { sheet: "Sheet1", addr: "B2", kind: "text", value: "Brightline Supplies", where: "B2 (the supplier for order 4417)" },
  { sheet: "Sheet1", addr: "D3", kind: "number", value: 4, where: "D3 (the pallets for order 4420)" },
  { sheet: "Sheet1", addr: "A4", kind: "date", value: [2026, 11, 10], where: "A4 (the date of order 4425)" },
];

export const DANIEL_THANKS: ReplyRule = {
  id: "r-m5-daniel-checked",
  when: { to: ADDR.daniel, attachment: "Deliveries 10 to 11 November" },
  delayMs: 6000,
  once: false,
  reply: { id: "r-m5-daniel-checked-reply", from: MAIL_PEOPLE.daniel, body: "Thanks Jordan, that matches the delivery notes now. Good catch on the 40.\n\nDaniel\n\nDaniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400" },
};

const SEND: ComposeSpec = {
  mode: ["new", "reply", "replyAll"],
  want: { to: [ADDR.daniel] },
  subject: { re: /deliver/i, say: "Make the subject say what it is, for example Deliveries checked." },
  attach: { base: "Deliveries 10 to 11 November", where: "Documents > Deliveries" },
  body: { says: [{ re: /\b(attach|attached|attaching|here|enclosed|checked|corrected)/i, need: "say the checked sheet is attached" }], example: "Hi Daniel, I've checked the deliveries against the notes. The corrected sheet is attached." },
};
/** The checked sheet as it must go: judged once it goes, and kept back at Send while it is wrong. */
const CHECKED: CheckedSpec = { path: CHECK_PATH, sheet: "Sheet1", start: CHECK_OUT, wants: FIXED, keyCol: "C", keys: ["4417", "4420", "4425", "4431"], cols: ["A", "B", "C", "D"] };

export const CHECK_DO: DoIt = {
  format: "Check it against the paper",
  intro: "Someone typed these deliveries in a hurry. Go through them against the four delivery notes on your desk, fix the four usual mistakes, then send Daniel the checked sheet.",
  steps: [
    {
      kind: "sim",
      id: "m5-check-spell",
      say: "Check the supplier names against the delivery notes on your desk. One is misspelt: correct it.",
      hints: ["Read each name in column B letter by letter against the top of its delivery note.", "B2 says Brightline Suplies, with one p. Click B2, press F2 and add the missing p, or type Brightline Supplies."],
      didIt: "I corrected B2 to Brightline Supplies.",
      done: "Spelt right, so a filter on Brightline Supplies finds this delivery too.",
      seed: inExcel(CHECK_PATH, CHECK, { rules: [DANIEL_THANKS] }),
      showMe: "excel.col.B",
      paper: CHECK_NOTES,
      perform: [{ action: "editCell", arg: { cell: "B2", text: "Brightline Supplies" } }],
      commit: "auto",
      check: cellsStep({ path: CHECK_PATH, start: CHECK_OUT, wants: [FIXED[0]], allow: checkAllow("Sheet1!B2") }),
    },
    {
      kind: "sim",
      id: "m5-check-zero",
      say: "Now the pallets. One number has an extra 0 compared with its delivery note. Correct it.",
      hints: ["Check each Pallets number in column D against Qty delivered on its note.", "Order 4420, Fenwick Packaging, was 4 pallets, not 40. Click D3, type 4 and press Enter."],
      didIt: "I typed 4 in D3, Fenwick Packaging's pallets.",
      done: "40 pallets would have been a lorry-load that never came.",
      showMe: "excel.col.D",
      paper: CHECK_NOTES,
      perform: [{ action: "typeCell", arg: { cell: "D3", text: "4" } }],
      commit: "auto",
      check: cellsStep({ path: CHECK_PATH, start: CHECK_OUT, wants: [FIXED[1]], allow: checkAllow("Sheet1!D3") }),
    },
    {
      kind: "sim",
      id: "m5-check-date",
      say: "One delivery has no date. Find it, and type the date from its delivery note.",
      hints: ["Look down column A for an empty cell.", "A4 is empty: order 4425, Ashby Foods. Its note says 10/11/2026. Click A4 and type it."],
      didIt: "I typed 10/11/2026 in A4, from the delivery note for order 4425.",
      done: "Every row dated, so it sorts into the right place.",
      showMe: "excel.col.A",
      paper: CHECK_NOTES,
      perform: [{ action: "typeCell", arg: { cell: "A4", text: "10/11/2026" } }],
      commit: "auto",
      check: cellsStep({ path: CHECK_PATH, start: CHECK_OUT, wants: [FIXED[2]], allow: checkAllow("Sheet1!A4") }),
    },
    {
      kind: "sim",
      id: "m5-check-dup",
      say: "There are four delivery notes but five rows: one delivery was typed in twice. Delete the extra row: right-click its row number and choose Delete.",
      hints: ["Count the rows against the notes. Two rows say the same thing: order 4431, Ashby Foods, 6 pallets.", "Right-click the row number 6 at the left (the second copy) and choose Delete. The row goes and nothing is left behind."],
      didIt: "I right-clicked row 6, the second copy of order 4431, and chose Delete.",
      done: "Four notes, four rows.",
      showMe: "excel.row.6",
      paper: CHECK_NOTES,
      perform: [{ action: "deleteRows", arg: { at: 6 } }],
      commit: "auto",
      check: dedupeStep(CHECK_PATH, "Sheet1", ["A", "B", "C", "D"], "C", ["4417", "4420", "4425", "4431"]),
    },
    {
      kind: "sim",
      id: "m5-check-send",
      say: "Save the checked sheet (Ctrl+S). Then open Outlook from the taskbar, start a New mail to Daniel Okafor, subject Deliveries checked, attach Deliveries 10 to 11 November from Documents > Deliveries, say it is attached, and Send.",
      hints: ["Save first, so the file you attach has your fixes in it. Then Outlook is the blue envelope on the taskbar.", "New mail, type dan in To and choose Daniel Okafor (Office Manager). Attach file, Browse this computer, Documents, Deliveries, Deliveries 10 to 11 November, Open. Then a line and Send."],
      didIt: "I saved the sheet, opened Outlook, wrote a new email to Daniel Okafor with the subject Deliveries checked, attached Deliveries 10 to 11 November, said it is attached and pressed Send.",
      done: "Checked, saved and sent. Watch the inbox: Daniel may write back.",
      showMe: "taskbar.outlook",
      paper: CHECK_NOTES,
      perform: [
        { action: "excelSave" },
        { action: "openOutlook" },
        { action: "newMail" },
        { action: "addRecipient", arg: { text: "dan", field: "to", address: ADDR.daniel } },
        { action: "typeSubject", arg: "Deliveries checked" },
        { action: "typeBody", arg: "Hi Daniel, I've checked the deliveries for 10 and 11 November against the delivery notes. The corrected sheet is attached." },
        { action: "attachFile", arg: CHECK_PATH },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: sendCheckedStep(CHECKED, SEND),
      holdSend: sendCheckedHold(CHECKED, SEND),
    },
  ],
};

/** Every Module 5 step, for the tests. */
export const M5_DO = [ROWS_DO, HEADINGS_DO, TIDY_DO, SORT_DO, CHECK_DO];
export const M5_SIM_STEPS: SimStep[] = M5_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
