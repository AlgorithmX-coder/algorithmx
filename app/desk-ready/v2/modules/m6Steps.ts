/* Module 6 Do-it steps: making the practice Excel do the maths, on the ONE
 * remembered practice computer (desk2:pc). Pure data plus the pure checks
 * from xlMaths.ts, so the tests can read it.
 *
 * The sheets are Northfield's own: today's delivery sheet the learner typed
 * in Module 5, November's orders, the delivery log, and an invoice for
 * Bright Cafe. Each lesson's first step lays out its workbook as it began
 * (Excel windows from before put away); the steps after it carry on in it.
 * Every formula is checked as a formula: from the right cells, the right
 * way round, with the right function over exactly the right range. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { FileNeed } from "../win11/ensure";
import { buildBook, northfieldBooks } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { wbReducer, type Workbook, type WorkbookOut } from "../win11/excel/workbook";
import { out } from "./m4Steps";
import { NOTES, TODAY_PATH } from "./m5Steps";
import { STORY_DAY, cellAt, sheetOf } from "./xlChecks";
import { fillStep, mathsStep, percentStep, savedStep as savedMaths, type FormulaWant } from "./xlMaths";

const need = (path: string, wb: Workbook): FileNeed => ({ path, content: writeWorkbook(wb), fresh: true });
const inExcel = (path: string, wb: Workbook): SimSeed => ({ open: [`excel:${path}`], closeExcel: true, maximise: true, needs: { folders: [path.split("/").slice(0, -1).join("/")], files: [need(path, wb)] } });
/** Type into cells, as the workbook's owner did ("A14": "Total"). */
export const typed = (wb: Workbook, cells: Record<string, string>, sheet = 0): Workbook =>
  Object.entries(cells).reduce((w, [a, text]) => {
    const m = /^([A-Z])(\d+)$/.exec(a)!;
    return wbReducer(w, { type: "input", sheet, at: { r: Number(m[2]) - 1, c: m[1].charCodeAt(0) - 65 }, text, today: STORY_DAY });
  }, wb);
const bold = (wb: Workbook, range: [number, number, number, number], sheet = 0): Workbook => wbReducer(wb, { type: "style", sheet, ranges: [{ r0: range[0], c0: range[1], r1: range[2], c1: range[3] }], patch: { b: true } });
const width = (wb: Workbook, col: number, px: number, sheet = 0): Workbook => wbReducer(wb, { type: "size", sheet, axis: "col", indexes: [col], px });
/** A number in a workbook, for working out the answers the steps want. */
export const num = (b: WorkbookOut, sheet: string, addr: string) => Number(cellAt(sheetOf(b, sheet), addr)?.value ?? 0);
const sum = (xs: number[]) => Math.round(xs.reduce((a, x) => a + x, 0) * 100) / 100;
const rowsFrom = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);

/* ── the workbooks ─────────────────────────────────────────────────── */

/** Today's delivery sheet from Module 5, the four deliveries in, with a column for what is missing. */
const deliveryRow = (d: (typeof NOTES)[string]) => [d.date, d.dn, d.supplier, d.item, String(d.ordered), String(d.delivered)];
function todaySheet(extra: string): Workbook {
  const wb = buildBook([{ name: "Deliveries", rows: [["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received", extra], ...[NOTES.kent, NOTES.harlow, NOTES.cups, NOTES.ashby].map(deliveryRow)], widths: [92, 104, 150, 150, 124, 124, 124] }]);
  return wb;
}
export const TODAY_MISSING: Workbook = todaySheet("Number missing");
export const TODAY_PERCENT: Workbook = todaySheet("Percent received");

export const ORDERS_PATH = "Documents/Orders/Orders November.xlsx";
const ORDER_ROWS: (string | number)[][] = [
  [4401, "02/11/2026", "Harlow Foods", "Pallet wrap 400mm", 12, "£4.50"],
  [4402, "02/11/2026", "Bright Cafe", "Paper cups 8oz", 6, "£18.00"],
  [4403, "03/11/2026", "Kent Bakery", "Paper bags small", 20, "£14.20"],
  [4404, "03/11/2026", "Oak Street Deli", "Napkins", 9, "£3.33"],
  [4405, "04/11/2026", "Bright Cafe", "Lids 8oz", 5, "£6.50"],
  [4406, "05/11/2026", "Corner Kitchen", "Glass cloths", 38, "£1.80"],
  [4407, "05/11/2026", "Kent Bakery", "Labels", 16, "£10.50"],
  [4408, "06/11/2026", "Harlow Foods", "Takeaway boxes", 12, "£3.60"],
  [4409, "09/11/2026", "Oak Street Deli", "Paper cups 12oz", 10, "£21.50"],
  [4410, "10/11/2026", "Bright Cafe", "Sauce pots", 24, "£4.82"],
];
/** November's orders: quantity and unit price, the totals still to work out. */
export const ORDERS: Workbook = buildBook([{ name: "Orders", rows: [["Order no", "Date", "Customer", "Item", "Qty", "Unit price", "Total"], ...ORDER_ROWS], widths: [78, 92, 130, 150, 56, 86, 90] }]);
/** The same, with the first total in, a VAT column and the VAT rate kept in one cell. */
export const ORDERS_FILL: Workbook = (() => {
  let wb = typed(ORDERS, { G2: "=E2*F2", H1: "VAT", I1: "Total with VAT", K1: "VAT rate", L1: "20%" });
  wb = bold(wb, [0, 7, 0, 10]);
  wb = width(wb, 7, 86);
  wb = width(wb, 8, 110);
  wb = width(wb, 9, 22);
  wb = width(wb, 10, 72);
  return width(wb, 11, 56);
})();

export const LOG_PATH = "Documents/Deliveries/Delivery log.xlsx";
/** November's delivery log as it lives on the computer. */
export const LOG: Workbook = northfieldBooks()[LOG_PATH];
/** With a row to total it, one to average it and one to count it. */
export const LOG_TOTALS: Workbook = bold(typed(width(LOG, 7, 104), { H14: "Total", H15: "Average", H16: "Deliveries" }), [13, 7, 15, 7]);
/** With labels for three counts. */
export const LOG_COUNTS: Workbook = bold(typed(LOG, { G15: "Late", G16: "On time", G17: "Over £500" }), [14, 6, 16, 6]);

export const INVOICE_PATH = "Documents/Invoices/Invoice 4473 Bright Cafe.xlsx";
/** Bright Cafe's invoice: two lines and the net, the VAT and total to add. */
export const INVOICE: Workbook = (() => {
  const wb = buildBook([
    {
      name: "Invoice",
      rows: [
        ["Item", "Qty", "Unit price", "Net"],
        ["Paper cups 8oz (case of 500)", 6, "£18.00", "=B2*C2"],
        ["Lids 8oz (case of 500)", 6, "£11.40", "=B3*C3"],
        [],
        [null, null, "Net", "=SUM(D2:D3)"],
        [null, null, "VAT at 20%"],
        [null, null, "Total with VAT"],
      ],
      widths: [210, 56, 120, 100],
      styles: { "C5:C7": { b: true }, "D5:D7": { fmt: { type: "currency", dp: 2 } } },
    },
  ]);
  return wb;
})();

const TODAY_MISSING_OUT = out(TODAY_MISSING);
const TODAY_PERCENT_OUT = out(TODAY_PERCENT);
const ORDERS_OUT = out(ORDERS);
const ORDERS_FILL_OUT = out(ORDERS_FILL);
const LOG_TOTALS_OUT = out(LOG_TOTALS);
const LOG_COUNTS_OUT = out(LOG_COUNTS);
const INVOICE_OUT = out(INVOICE);

/* The answers, worked out from the sheets themselves. */
const LOG_OUT = out(LOG);
const logCol = (c: string) => rowsFrom(2, 13).map((r) => num(LOG_OUT, "November", `${c}${r}`));
export const LOG_VALUE_TOTAL = sum(logCol("I"));
export const LOG_RECEIVED_TOTAL = sum(logCol("F"));
export const LOG_VALUE_AVERAGE = LOG_VALUE_TOTAL / 12;
const statuses = rowsFrom(2, 13).map((r) => String(cellAt(sheetOf(LOG_OUT, "November"), `H${r}`)?.value));
export const LATE = statuses.filter((x) => x === "Late").length;
export const ON_TIME = statuses.filter((x) => x === "On time").length;
export const OVER_500 = logCol("I").filter((v) => v > 500).length;
const orderTotal = (i: number) => Math.round(Number(ORDER_ROWS[i][4]) * Number(String(ORDER_ROWS[i][5]).replace("£", "")) * 100) / 100;
const INVOICE_NET = 6 * 18 + 6 * 11.4;

/* Column names for the messages. */
const LOG_COLS = { A: "Date", B: "Delivery note", C: "Supplier", D: "Item", E: "Number expected", F: "Number received", G: "Number missing", H: "Status", I: "Value" };

/* ── 1. Your first formula ─────────────────────────────────────────── */

const MISSING_G3: FormulaWant = {
  sheet: "Deliveries",
  addr: "G3",
  where: "G3 (the Number missing for DN-77902)",
  value: NOTES.harlow.ordered - NOTES.harlow.delivered,
  model: "=E3-F3",
  stays: "if the last 2 rolls turn up and F3 changes, a typed 2 stays 2",
};

export const FIRST_DO: DoIt = {
  format: "Your first formula",
  intro: "Real sums on real sheets: how many rolls never came, and what two orders cost. Each one a formula, so Excel works it out and keeps it right.",
  steps: [
    {
      kind: "sim",
      id: "m6-first-missing",
      say: "Harlow Packaging sent 10 rolls of pallet wrap, not 12. In G3, make Excel work out how many are missing: click G3, type =, click E3, type -, click F3, then press Enter.",
      hints: ["Every formula starts with =. Clicking a cell while you type puts its name into the formula, so you never type a number that might change.", "Click G3. Type = then click E3 (the 12). Type - (the minus key) then click F3 (the 10). The formula reads =E3-F3. Press Enter: G3 shows 2."],
      didIt: "I clicked G3, typed =, clicked E3, typed -, clicked F3 and pressed Enter. G3 shows 2.",
      done: "=E3-F3: Number expected take away Number received. Excel did the sum.",
      seed: inExcel(TODAY_PATH, TODAY_MISSING),
      showMe: "excel.col.G",
      perform: [{ action: "typeFormula", arg: { cell: "G3", parts: ["=", { click: "E3" }, "-", { click: "F3" }] } }],
      commit: "auto",
      check: mathsStep({ path: TODAY_PATH, start: TODAY_MISSING_OUT, formulas: [MISSING_G3] }),
    },
    {
      kind: "sim",
      id: "m6-first-update",
      say: "Good news: the driver found the last 2 rolls on the lorry. Change F3 (Number received) to 12, press Enter, and watch G3.",
      hints: ["Click F3, the 10 for Harlow Packaging. Typing replaces what is there.", "Click F3, type 12 and press Enter. Do not touch G3: its formula works the new answer out by itself."],
      didIt: "I clicked F3, typed 12 and pressed Enter. G3 changed to 0 by itself.",
      done: "G3 says 0 now, and you did not touch it. That is why a formula beats a typed answer.",
      showMe: "excel.col.F",
      perform: [{ action: "typeCell", arg: { cell: "F3", text: "12" } }],
      commit: "auto",
      check: mathsStep({
        path: TODAY_PATH,
        start: TODAY_MISSING_OUT,
        formulas: [{ ...MISSING_G3, value: 0, stays: "it will not follow F3 the next time it changes" }],
        values: [{ sheet: "Deliveries", addr: "F3", kind: "number", value: 12, where: "F3 (the Number received for DN-77902)" }],
        note: "Change a number, and every formula that uses it changes too.",
      }),
    },
    {
      kind: "sim",
      id: "m6-first-times",
      say: "Now November's orders. Order 4401 is 12 rolls at £4.50 each. In G2, work out its Total: =, click E2 (Qty), type * (the star means times), click F2 (Unit price), Enter.",
      hints: ["In Excel, * means times. It is the star: hold Shift and press 8. An x will not work.", "Click G2, type =, click E2, type *, click F2, press Enter. The formula is =E2*F2 and G2 shows £54.00."],
      didIt: "I clicked G2, typed =, clicked E2, typed *, clicked F2 and pressed Enter. G2 shows £54.00.",
      done: "12 times £4.50 is £54.00, worked out by Excel.",
      seed: inExcel(ORDERS_PATH, ORDERS),
      showMe: "excel.col.G",
      perform: [{ action: "typeFormula", arg: { cell: "G2", parts: ["=", { click: "E2" }, "*", { click: "F2" }] } }],
      commit: "auto",
      check: mathsStep({
        path: ORDERS_PATH,
        start: ORDERS_OUT,
        formulas: [{ sheet: "Orders", addr: "G2", where: "G2 (the Total for order 4401)", value: orderTotal(0), as: "money", model: "=E2*F2", also: ["=F2*E2"], stays: "if the customer changes the quantity, a typed £54.00 stays £54.00" }],
      }),
    },
    {
      kind: "sim",
      id: "m6-first-save",
      say: "Do the same for order 4402 in G3, by yourself this time. Then save the orders: press Ctrl+S.",
      hints: ["Order 4402 is on row 3, so its formula uses row 3's cells: E3 and F3.", "Click G3, type =, click E3, type *, click F3, press Enter. Then hold Ctrl and press S."],
      didIt: "I typed =E3*F3 in G3 (it shows £108.00), then pressed Ctrl+S.",
      done: "Two totals, both worked out by Excel, and saved.",
      showMe: "excel.col.G",
      perform: [
        { action: "typeFormula", arg: { cell: "G3", parts: ["=", { click: "E3" }, "*", { click: "F3" }] } },
        { action: "excelSave" },
      ],
      commit: "auto",
      check: savedMaths(
        mathsStep({
          path: ORDERS_PATH,
          start: ORDERS_OUT,
          formulas: [
            { sheet: "Orders", addr: "G2", where: "G2 (the Total for order 4401)", value: orderTotal(0), as: "money", model: "=E2*F2", also: ["=F2*E2"] },
            { sheet: "Orders", addr: "G3", where: "G3 (the Total for order 4402)", value: orderTotal(1), as: "money", model: "=E3*F3", also: ["=F3*E3"], stays: "if Bright Cafe change their order, a typed £108.00 will be wrong" },
          ],
          explain: true,
        }),
        ORDERS_PATH,
        "the orders",
      ),
    },
  ],
};

/* ── 2. SUM, AVERAGE and COUNT ─────────────────────────────────────── */

const VALUE_ROWS = { head: 1, total: 14, first: "DN-40877, the first delivery", last: "DN-11652, the last delivery", colWhat: LOG_COLS };
const TOTAL_I14: FormulaWant = { sheet: "November", addr: "I14", where: "I14 (the total Value)", value: LOG_VALUE_TOTAL, as: "money", model: "=SUM(I2:I13)", fn: "SUM", range: "I2:I13", rows: VALUE_ROWS, stays: "the day a delivery is added or a value corrected, a typed total is wrong" };
const TOTAL_F14: FormulaWant = { sheet: "November", addr: "F14", where: "F14 (the total Number received)", value: LOG_RECEIVED_TOTAL, model: "=SUM(F2:F13)", fn: "SUM", range: "F2:F13", rows: VALUE_ROWS, stays: "it will not change when a number in the column does" };
const AVERAGE_I15: FormulaWant = { sheet: "November", addr: "I15", where: "I15 (the average Value)", value: LOG_VALUE_AVERAGE, as: "money", model: "=AVERAGE(I2:I13)", fn: "AVERAGE", range: "I2:I13", rows: { ...VALUE_ROWS, total: 14 }, stays: "it will not change when a value does" };
const COUNT_I16: FormulaWant = {
  sheet: "November",
  addr: "I16",
  where: "I16 (how many deliveries)",
  value: 12,
  model: "=COUNT(I2:I13)",
  fn: "COUNT",
  fnAlso: ["COUNTA"],
  range: "I2:I13",
  also: ["=COUNT(E2:E13)", "=COUNT(F2:F13)", "=COUNT(G2:G13)", ...["A", "B", "C", "D", "E", "F", "G", "H", "I"].map((c) => `=COUNTA(${c}2:${c}13)`)],
  rows: { ...VALUE_ROWS, total: 14 },
  stays: "add a delivery and a typed 12 is wrong",
  slips: [{ test: (f, c) => f.top === "COUNT" && c.value === 0, say: "That counts 0, because COUNT only counts numbers, and the cells it looked at hold words. Count a column of numbers, such as Value: =COUNT(I2:I13)." }],
};

export const SUMS_DO: DoIt = {
  format: "Answer with a function",
  intro: "Daniel has three questions about November's delivery log: what it all came to, the average delivery, and how many there were. SUM, AVERAGE and COUNT answer each one, and keep answering as the log grows.",
  steps: [
    {
      kind: "sim",
      id: "m6-sum-autosum",
      say: "What did November's deliveries come to? Click I14 (beside Total, under the Value column), then press AutoSum on the Home tab. Check it has chosen I2:I13, then press Enter.",
      hints: ["AutoSum is the Σ (a sideways M) on the right of the Home tab. It writes a SUM for you, using the numbers above the cell.", "Click I14, press AutoSum. Excel shows =SUM(I2:I13) with a moving border round the values. That is right, so press Enter."],
      didIt: "I clicked I14, pressed AutoSum, checked it showed =SUM(I2:I13) and pressed Enter.",
      done: "AutoSum wrote =SUM(I2:I13): every value from I2 down to I13, added up.",
      seed: inExcel(LOG_PATH, LOG_TOTALS),
      showMe: "excel.rb.autosum",
      perform: [{ action: "autoSum", arg: { cell: "I14" } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_TOTALS_OUT, formulas: [TOTAL_I14] }),
    },
    {
      kind: "sim",
      id: "m6-sum-typed",
      say: "Now type one yourself: the total Number received, in F14. Type =SUM( then drag from F2 down to F13, type ) and press Enter.",
      hints: ["SUM adds up a range. F2:F13 means every cell from F2 down to F13: the colon means down to.", "Click F14 and type =SUM( . Press on F2 and drag down to F13 (or type F2:F13), type ) and press Enter. F14 shows the total."],
      didIt: "I clicked F14, typed =SUM(, dragged from F2 to F13, typed ) and pressed Enter.",
      done: "=SUM(F2:F13): all twelve deliveries' numbers received, in one formula.",
      showMe: "excel.col.F",
      perform: [{ action: "typeFormula", arg: { cell: "F14", parts: ["=SUM(", { drag: "F2:F13" }, ")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_TOTALS_OUT, formulas: [TOTAL_F14], allow: ["November!I14"] }),
    },
    {
      kind: "sim",
      id: "m6-sum-average",
      say: "Daniel asks: what is an average delivery worth? In I15, work out the AVERAGE of the values, I2 to I13. Careful: not the total in I14.",
      hints: ["AVERAGE adds them up and divides by how many there are. The total in I14 is not a delivery, so leave it out of the range.", "Click I15 and type =AVERAGE(I2:I13), then Enter. (The AutoSum list has Average too, but it reaches up to I14: change the range to I2:I13 before you press Enter.)"],
      didIt: "I clicked I15, typed =AVERAGE(I2:I13) and pressed Enter.",
      done: "About £462.54 a delivery. The total stayed out of it.",
      showMe: "excel.col.I",
      perform: [{ action: "typeFormula", arg: { cell: "I15", parts: ["=AVERAGE(", { drag: "I2:I13" }, ")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_TOTALS_OUT, formulas: [AVERAGE_I15], allow: ["November!I14", "November!F14"] }),
    },
    {
      kind: "sim",
      id: "m6-sum-count",
      say: "And how many deliveries were there? In I16, COUNT the values: =COUNT(I2:I13).",
      hints: ["COUNT counts the cells that hold numbers. The values are all numbers, one for each delivery.", "Click I16, type =COUNT(I2:I13) and press Enter. It shows 12."],
      didIt: "I clicked I16, typed =COUNT(I2:I13) and pressed Enter. It shows 12.",
      done: "12 deliveries. Add a thirteenth inside the range and every answer here follows.",
      showMe: "excel.col.I",
      perform: [{ action: "typeFormula", arg: { cell: "I16", parts: ["=COUNT(", { drag: "I2:I13" }, ")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_TOTALS_OUT, formulas: [COUNT_I16], allow: ["November!I14", "November!F14", "November!I15"] }),
    },
  ],
};

/* ── 3. Adding VAT and working out a percentage ────────────────────── */

const VAT: FormulaWant = {
  sheet: "Invoice",
  addr: "D6",
  where: "D6 (the VAT at 20%)",
  value: Math.round(INVOICE_NET * 0.2 * 100) / 100,
  as: "money",
  model: "=D5*20%",
  also: ["=D5*0.2", "=D5/5", "=20%*D5", "=0.2*D5", "=SUM(D2:D3)*20%", "=SUM(D2:D3)*0.2"],
  consts: [0.2, 5],
  stays: "if Bright Cafe change their order, the VAT must change with it",
  slips: [
    { test: (f) => f.consts.some((k) => k === 20) && /\*/.test(f.formula) && !/%/.test(f.formula), say: "That is 20 times the net, not 20% of it. A percentage needs its % sign: =D5*20% (or =D5*0.2)." },
    { test: (f) => /\+/.test(f.formula) && f.consts.some((k) => k === 20 || k === 0.2), say: "That adds 20 to the net, whatever the price. VAT is 20% of the net, so it is a times: =D5*20%." },
    { test: (f) => /\//.test(f.formula) && f.consts.some((k) => k === 20), say: "Dividing by 20 gives 5% of the net, not 20%. VAT is the net times 20%: =D5*20%." },
  ],
};
const TOTAL_VAT: FormulaWant = {
  sheet: "Invoice",
  addr: "D7",
  where: "D7 (the Total with VAT)",
  value: Math.round(INVOICE_NET * 1.2 * 100) / 100,
  as: "money",
  model: "=D5+D6",
  also: ["=D6+D5", "=SUM(D5:D6)", "=D5*1.2", "=D5*120%"],
  consts: [1.2],
  stays: "if the order changes, a typed total will not",
  slips: [{ test: (f) => f.formula.includes("+") && f.consts.some((k) => k === 0.2), say: "That adds 20% of £1, which is 20p, not the VAT. The total with VAT is the Net plus the VAT already worked out in D6: =D5+D6." }],
};
const PERCENT: FormulaWant = {
  sheet: "Deliveries",
  addr: "G3",
  where: "G3 (the Percent received for DN-77902)",
  value: NOTES.harlow.delivered / NOTES.harlow.ordered,
  as: "percent",
  model: "=F3/E3",
  stays: "if more rolls turn up, it has to change",
  slips: [{ test: (f) => f.consts.some((k) => k === 100), say: "Leave out the 100. Excel's % button does the times-by-100 for you, so with it, this would show 8333%. Type =F3/E3, then press %." }],
};

export const VAT_DO: DoIt = {
  format: "Money and percentages",
  intro: "Priya needs Bright Cafe's invoice finished with its VAT and total, and Daniel wants to know what share of Harlow's order actually arrived.",
  steps: [
    {
      kind: "sim",
      id: "m6-vat-vat",
      say: "Bright Cafe's invoice needs its VAT. In D6, work out 20% of the Net in D5: type =, click D5, then type *20% and press Enter.",
      hints: ["VAT is 20% of the price before VAT (the Net). 20% of something is that something times 20%.", "Click D6, type =, click D5, type *20% and press Enter. =D5*20% shows £35.28. (=D5*0.2 is the same thing.)"],
      didIt: "I clicked D6, typed =, clicked D5, typed *20% and pressed Enter. D6 shows £35.28.",
      done: "20% of £176.40 is £35.28, worked out from the Net.",
      seed: inExcel(INVOICE_PATH, INVOICE),
      showMe: "excel.col.D",
      perform: [{ action: "typeFormula", arg: { cell: "D6", parts: ["=", { click: "D5" }, "*20%"] } }],
      commit: "auto",
      check: mathsStep({ path: INVOICE_PATH, start: INVOICE_OUT, formulas: [VAT] }),
    },
    {
      kind: "sim",
      id: "m6-vat-total",
      say: "Now the Total with VAT in D7: the Net plus the VAT. Type =, click D5, type +, click D6, Enter.",
      hints: ["The total the customer pays is the price before VAT, plus the VAT.", "Click D7, type =, click D5, type +, click D6 and press Enter. It shows £211.68."],
      didIt: "I clicked D7, typed =D5+D6 by clicking the cells, and pressed Enter. D7 shows £211.68.",
      done: "Net plus VAT: £211.68 for Bright Cafe to pay.",
      showMe: "excel.col.D",
      perform: [{ action: "typeFormula", arg: { cell: "D7", parts: ["=", { click: "D5" }, "+", { click: "D6" }] } }],
      commit: "auto",
      check: mathsStep({ path: INVOICE_PATH, start: INVOICE_OUT, formulas: [TOTAL_VAT], allow: ["Invoice!D6"] }),
    },
    {
      kind: "sim",
      id: "m6-vat-percent",
      say: "On today's delivery sheet, Harlow sent 10 of the 12 rolls ordered. In G3, work out what share arrived: received divided by expected. Type =, click F3, type /, click E3, Enter.",
      hints: ["A share is the part divided by the whole: what came (received), divided by what should have come (expected).", "Click G3, type =, click F3, type / (the slash), click E3 and press Enter. It shows 0.833333."],
      didIt: "I clicked G3, typed =F3/E3 by clicking the cells, and pressed Enter. G3 shows 0.833333.",
      done: "0.83 of the order arrived. Next, show it the way people say it.",
      seed: inExcel(TODAY_PATH, TODAY_PERCENT),
      showMe: "excel.col.G",
      perform: [{ action: "typeFormula", arg: { cell: "G3", parts: ["=", { click: "F3" }, "/", { click: "E3" }] } }],
      commit: "auto",
      check: mathsStep({ path: TODAY_PATH, start: TODAY_PERCENT_OUT, formulas: [PERCENT] }),
    },
    {
      kind: "sim",
      id: "m6-vat-format",
      say: "0.833333 is hard to read. Show it as a percentage: click G3, then press the % button on the Home tab.",
      hints: ["The % button is in the Number group of the Home tab, under the box that says General.", "Click G3, then press %. It shows 83%: the same number, shown as a percentage."],
      didIt: "I clicked G3 and pressed the % button. It shows 83%.",
      done: "83% of Harlow's order arrived. The formula is the same; only the look changed.",
      showMe: "excel.rb.percent",
      perform: [{ action: "format", arg: { range: "G3", what: "percent" } }],
      commit: "auto",
      check: percentStep(TODAY_PATH, TODAY_PERCENT_OUT, PERCENT),
    },
  ],
};

/* ── 4. Counting what matches: COUNTIF ─────────────────────────────── */

const countif = (addr: string, crit: string, value: number, col = "H", what = "Status"): FormulaWant => ({
  sheet: "November",
  addr,
  where: `${addr} (how many ${crit === ">500" ? "were worth over £500" : `were ${crit.toLowerCase()}`})`,
  value,
  model: `=COUNTIF(${col}2:${col}13,"${crit}")`,
  fn: "COUNTIF",
  range: `${col}2:${col}13`,
  rows: { head: 1, colWhat: LOG_COLS, last: "DN-11652, the last delivery", first: "DN-40877, the first delivery" },
  stays: "the moment one delivery changes, a typed count is wrong",
});

function critSlip(crit: string, col: string): FormulaWant["slips"] {
  return [
    {
      test: (f) => f.top === "COUNTIF" && f.strings.length > 0 && !crit.startsWith(">") && f.strings[0] !== crit && f.strings[0].trim().toLowerCase() !== crit.toLowerCase(),
      say: `The words in the quote marks must match the cells exactly. The cells in column ${col} say ${crit}: type =COUNTIF(${col}2:${col}13,"${crit}").`,
    },
    {
      test: (f) => f.top === "COUNTIF" && f.strings.length > 0 && !crit.startsWith(">") && f.strings[0] !== crit && f.strings[0].trim().toLowerCase() === crit.toLowerCase() && f.strings[0].trim() !== f.strings[0],
      say: `There is a space inside the quote marks: "${crit} " is not the same as "${crit}". Take the space out: =COUNTIF(${col}2:${col}13,"${crit}").`,
    },
    { test: (f) => crit.startsWith(">") && f.strings.some((x) => x.startsWith("<")), say: `That counts the ones under £500. More than is the > sign: =COUNTIF(${col}2:${col}13,"${crit}").` },
  ];
}
const COUNT_LATE: FormulaWant = { ...countif("H15", "Late", LATE), slips: critSlip("Late", "H") };
const COUNT_ON_TIME: FormulaWant = { ...countif("H16", "On time", ON_TIME), slips: critSlip("On time", "H") };
const COUNT_500: FormulaWant = { ...countif("H17", ">500", OVER_500, "I", "Value"), where: "H17 (how many were worth over £500)", slips: critSlip(">500", "I"), also: ['=COUNTIF(I2:I13,">£500")'] };

export const COUNTIF_DO: DoIt = {
  format: "Count what matches",
  intro: "How many deliveries were late? How many on time? How many big ones? COUNTIF answers each in one formula, and keeps counting when a delivery changes.",
  steps: [
    {
      kind: "sim",
      id: "m6-countif-late",
      say: "Daniel asks how many of November's deliveries were late. In H15, beside Late, type =COUNTIF(H2:H13,\"Late\") and press Enter.",
      hints: ["COUNTIF needs two things: where to look (the Status column, H2 to H13), then a comma, then what to count, in quote marks.", "Click H15 and type =COUNTIF(H2:H13,\"Late\") exactly: the quote marks are Shift and 2. Press Enter: it shows 4."],
      didIt: "I clicked H15, typed =COUNTIF(H2:H13,\"Late\") and pressed Enter. It shows 4.",
      done: "4 late deliveries, counted by Excel.",
      seed: inExcel(LOG_PATH, LOG_COUNTS),
      showMe: "excel.col.H",
      perform: [{ action: "typeFormula", arg: { cell: "H15", parts: ["=COUNTIF(", { drag: "H2:H13" }, ",\"Late\")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_COUNTS_OUT, formulas: [COUNT_LATE] }),
    },
    {
      kind: "sim",
      id: "m6-countif-ontime",
      say: "And how many came on time? In H16, count the Status cells that say On time.",
      hints: ["The same as H15, with different words in the quote marks.", "Click H16 and type =COUNTIF(H2:H13,\"On time\"), with the space between On and time. Press Enter: it shows 8."],
      didIt: "I clicked H16, typed =COUNTIF(H2:H13,\"On time\") and pressed Enter. It shows 8.",
      done: "8 on time and 4 late: all 12 deliveries counted.",
      showMe: "excel.col.H",
      perform: [{ action: "typeFormula", arg: { cell: "H16", parts: ["=COUNTIF(", { drag: "H2:H13" }, ",\"On time\")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_COUNTS_OUT, formulas: [COUNT_ON_TIME], allow: ["November!H15"] }),
    },
    {
      kind: "sim",
      id: "m6-countif-over",
      say: "Deliveries worth more than £500 need a second signature. How many were there? In H17, count the Value cells, I2 to I13, that are more than 500.",
      hints: ["To count numbers over something, put the comparison in the quote marks: \">500\" means more than 500.", "Click H17 and type =COUNTIF(I2:I13,\">500\") and press Enter. It shows 5."],
      didIt: "I clicked H17, typed =COUNTIF(I2:I13,\">500\") and pressed Enter. It shows 5.",
      done: "5 deliveries over £500.",
      showMe: "excel.col.I",
      perform: [{ action: "typeFormula", arg: { cell: "H17", parts: ["=COUNTIF(", { drag: "I2:I13" }, ",\">500\")"] } }],
      commit: "auto",
      check: mathsStep({ path: LOG_PATH, start: LOG_COUNTS_OUT, formulas: [COUNT_500], allow: ["November!H15", "November!H16"] }),
    },
    {
      kind: "sim",
      id: "m6-countif-update",
      say: "Kent Flour Mills have rung: DN-40922, on row 9, was late after all. Change H9 from On time to Late, and watch your counts.",
      hints: ["Click H9 and type Late (a capital L, nothing else), then press Enter. Typing replaces what is there.", "Do not change H15 or H16 yourself. Their COUNTIFs see the change and count again: H15 becomes 5 and H16 becomes 7."],
      didIt: "I clicked H9, typed Late and pressed Enter. H15 went up to 5 and H16 down to 7 by themselves.",
      done: "The counts kept up by themselves. That is what a formula gives you that counting by eye does not.",
      showMe: "excel.row.9",
      perform: [{ action: "typeCell", arg: { cell: "H9", text: "Late" } }],
      commit: "auto",
      check: mathsStep({
        path: LOG_PATH,
        start: LOG_COUNTS_OUT,
        formulas: [
          { ...COUNT_LATE, value: LATE + 1, stays: "it will not count the next change either" },
          { ...COUNT_ON_TIME, value: ON_TIME - 1, stays: "it will not count the next change either" },
          COUNT_500,
        ],
        values: [{ sheet: "November", addr: "H9", kind: "text", value: "Late", where: "H9 (the Status for DN-40922)" }],
      }),
    },
  ],
};

/* ── 5. Copying a formula down ─────────────────────────────────────── */

const ORDER_TOTALS: Record<number, number> = Object.fromEntries(ORDER_ROWS.map((_, i) => [i + 2, orderTotal(i)]));
const ORDER_VAT: Record<number, number> = Object.fromEntries(ORDER_ROWS.map((_, i) => [i + 2, Math.round(orderTotal(i) * 0.2 * 1e6) / 1e6]));
const ORDER_GROSS: Record<number, number> = Object.fromEntries(ORDER_ROWS.map((_, i) => [i + 2, Math.round(orderTotal(i) * 1.2 * 1e6) / 1e6]));
const VAT_H2: FormulaWant = { sheet: "Orders", addr: "H2", where: "H2 (the VAT on order 4401)", value: ORDER_VAT[2], as: "money", model: "=G2*$L$1", also: ["=G2*L$1", "=$L$1*G2", "=L$1*G2"], dollar: "L1", stays: "when the VAT rate in L1 changes, it must follow" };

export const FILL_DO: DoIt = {
  format: "Write it once, copy it down",
  intro: "Ten orders, one formula. Write it at the top, copy it down the column, and every row works out its own answer. Then the one cell that must not move: the VAT rate.",
  steps: [
    {
      kind: "sim",
      id: "m6-fill-totals",
      say: "G2 already works out order 4401's Total (=E2*F2). Copy it down to the last order, row 11: click G2, then drag the small square at its bottom-right corner down to G11 (or double-click the square).",
      hints: ["The small square at the corner of the selected cell is the fill handle. The pointer turns into a thin black cross over it.", "Click G2. Press on the small square and drag down to G11, then let go. Or double-click the square: Excel fills down as far as the list goes."],
      didIt: "I clicked G2 and double-clicked the fill handle. Excel copied the formula down to G11.",
      done: "Click G11: it says =E11*F11. Each row uses its own numbers.",
      seed: inExcel(ORDERS_PATH, ORDERS_FILL),
      showMe: "excel.fillHandle",
      perform: [{ action: "fillDouble", arg: { cell: "G2" } }],
      commit: "auto",
      check: fillStep({ path: ORDERS_PATH, sheet: "Orders", start: ORDERS_FILL_OUT, model: "=E2*F2", col: "G", from: 2, to: 11, values: ORDER_TOTALS, as: "money", lastWhat: "order 4410" }),
    },
    {
      kind: "sim",
      id: "m6-fill-dollar",
      say: "Now the VAT, using the rate in L1. In H2 type =G2*$L$1 and press Enter. The $ signs fix L1, so it stays put when you copy the formula down.",
      hints: ["Copying down moves every cell in a formula down a row: G2 becomes G3, which is right. But L1 would become L2, which is empty. A $ before the letter and the number stops that.", "Click H2, type =, click G2, type *, click L1 and press F4 (it adds the $ signs: $L$1). Press Enter. H2 shows £10.80."],
      didIt: "I clicked H2, typed =, clicked G2, typed *$L$1 with its two $ signs, and pressed Enter. H2 shows £10.80.",
      done: "=G2*$L$1: G2 will move as it is copied; $L$1 will not.",
      showMe: "excel.col.H",
      perform: [{ action: "typeFormula", arg: { cell: "H2", parts: ["=", { click: "G2" }, "*$L$1"] } }],
      commit: "auto",
      check: mathsStep({ path: ORDERS_PATH, start: ORDERS_FILL_OUT, formulas: [VAT_H2], allow: rowsFrom(3, 11).map((r) => `Orders!G${r}`) }),
    },
    {
      kind: "sim",
      id: "m6-fill-vat",
      say: "Copy H2 down to H11, the last order. Then click H11 and read the formula bar: G11 has moved, and $L$1 has stayed.",
      hints: ["Click H2, then drag its fill handle down to H11, or double-click it.", "H11 should say =G11*$L$1. If an answer shows £0.00, the formula had no $: put it back with Ctrl+Z and fix H2 first."],
      didIt: "I clicked H2 and double-clicked the fill handle. H11 says =G11*$L$1.",
      done: "Every row's VAT, all from the one rate in L1. Change L1 and every row follows.",
      showMe: "excel.fillHandle",
      perform: [{ action: "fillDouble", arg: { cell: "H2" } }],
      commit: "auto",
      check: fillStep({ path: ORDERS_PATH, sheet: "Orders", start: ORDERS_FILL_OUT, model: "=G2*$L$1", col: "H", from: 2, to: 11, values: ORDER_VAT, as: "money", dollar: "L1", lastWhat: "order 4410", allow: rowsFrom(3, 11).map((r) => `Orders!G${r}`) }),
    },
    {
      kind: "sim",
      id: "m6-fill-gross",
      say: "Last column: the Total with VAT. In I2 type =G2+H2 and press Enter, then copy it down to I11.",
      hints: ["The total the customer pays is the order total plus its VAT, on the same row.", "Click I2, type =G2+H2 and press Enter. Click I2 again and double-click its fill handle."],
      didIt: "I typed =G2+H2 in I2, then double-clicked the fill handle to copy it down to I11.",
      done: "Ten orders, three columns of answers, and you wrote three formulas.",
      showMe: "excel.col.I",
      perform: [
        { action: "typeFormula", arg: { cell: "I2", parts: ["=", { click: "G2" }, "+", { click: "H2" }] } },
        { action: "fillDouble", arg: { cell: "I2" } },
      ],
      commit: "auto",
      check: fillStep({ path: ORDERS_PATH, sheet: "Orders", start: ORDERS_FILL_OUT, model: "=G2+H2", also: ["=H2+G2", "=SUM(G2:H2)", "=G2*1.2"], col: "I", from: 2, to: 11, values: ORDER_GROSS, as: "money", lastWhat: "order 4410", allow: rowsFrom(2, 11).flatMap((r) => [`Orders!G${r}`, `Orders!H${r}`]) }),
    },
  ],
};

/** Every Module 6 step, for the tests. */
export const M6_DO = [FIRST_DO, SUMS_DO, VAT_DO, COUNTIF_DO, FILL_DO];
export const M6_SIM_STEPS: SimStep[] = M6_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
