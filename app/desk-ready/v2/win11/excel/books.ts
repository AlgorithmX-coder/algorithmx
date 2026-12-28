/* Northfield Supplies' spreadsheets, built from v1 Desk Ready's data, so
 * every .xlsx on the practice computer really opens in Excel. Also the
 * practice workbooks v1's Excel lessons and jobs start from (BOOKS), ready
 * for a v2 step to put on the computer with ensure(). Pure data. */

import { parseRange } from "./addr";
import { typeRows, writeWorkbook, xlsxBytes } from "./file";
import { newWorkbook, wbReducer, type Style, type WbAction, type Workbook } from "./workbook";
import { serialFromYmd } from "./values";

const DAY = serialFromYmd(2026, 11, 30);

export interface SheetSpec {
  name: string;
  rows: (string | number | null)[][];
  /** Column widths in pixels, from A. */
  widths?: number[];
  /** Bold the first row (default true). */
  head?: boolean;
  /** Extra formats: range text to style. */
  styles?: Record<string, Partial<Style>>;
  freezeTop?: boolean;
}

/** Build a workbook by typing each sheet in, then formatting it. */
export function buildBook(sheets: SheetSpec[]): Workbook {
  let wb = newWorkbook(sheets.map((s) => s.name));
  sheets.forEach((s, si) => {
    wb = typeRows(wb, si, s.rows, { r: 0, c: 0 }, DAY);
    const acts: WbAction[] = [];
    const w = Math.max(...s.rows.map((r) => r.length));
    if (s.head !== false && s.rows.length) acts.push({ type: "style", sheet: si, ranges: [{ r0: 0, c0: 0, r1: 0, c1: Math.max(0, w - 1) }], patch: { b: true } });
    for (const [range, patch] of Object.entries(s.styles ?? {})) acts.push({ type: "style", sheet: si, ranges: [parseRange(range)!], patch });
    if (s.widths?.length) s.widths.forEach((px, c) => acts.push({ type: "size", sheet: si, axis: "col", indexes: [c], px }));
    if (s.freezeTop) acts.push({ type: "freeze", sheet: si, rows: 1, cols: 0 });
    wb = acts.reduce(wbReducer, wb);
  });
  return { ...wb, active: 0 };
}

const money = { fmt: { type: "currency" as const, dp: 2 } };

/* ---------- the files on Jordan's computer ---------- */

const DELIVERIES: (string | number)[][] = [
  ["02/11/2026", "Brightline Supplies", 4398, 6, "DN-11590", "SP"],
  ["03/11/2026", "Harlow Packaging", 4401, 8, "DN-77751", "SP"],
  ["04/11/2026", "Kent Flour Mills", 4404, 12, "DN-40861", "DO"],
  ["05/11/2026", "Ashby Foods", 4407, 5, "DN-30214", "SP"],
  ["06/11/2026", "Brightwater Cups", 4409, 4, "DN-11602", "DO"],
  ["09/11/2026", "Kent Flour Mills", 4412, 10, "DN-40877", "DO"],
  ["09/11/2026", "Harlow Packaging", 4413, 8, "DN-77790", "DO"],
  ["10/11/2026", "Brightline Supplies", 4417, 10, "DN-11630", "SP"],
  ["10/11/2026", "Fenwick Packaging", 4420, 4, "DN-52210", "SP"],
  ["11/11/2026", "Ashby Foods", 4425, 7, "DN-30230", "SP"],
  ["12/11/2026", "Corran Tools", 4428, 2, "DN-60117", "DO"],
  ["13/11/2026", "Ashby Foods", 4431, 6, "DN-30241", "DO"],
  ["16/11/2026", "Brightline Supplies", 4433, 12, "DN-11658", "SP"],
  ["17/11/2026", "Corran Tools", 4440, 2, "DN-60125", "SP"],
  ["18/11/2026", "Ashby Foods", 4442, 9, "DN-30256", "DO"],
  ["19/11/2026", "Kent Flour Mills", 4445, 14, "DN-40944", "SP"],
  ["20/11/2026", "Harlow Packaging", 4448, 9, "DN-77851", "SP"],
  ["23/11/2026", "Brightwater Cups", 4451, 5, "DN-11671", "DO"],
  ["24/11/2026", "Fenwick Packaging", 4453, 3, "DN-52236", "SP"],
  ["25/11/2026", "Kent Flour Mills", 4456, 11, "DN-40958", "DO"],
  ["26/11/2026", "Brightline Supplies", 4459, 8, "DN-11690", "SP"],
  ["27/11/2026", "Harlow Packaging", 4462, 10, "DN-77880", "SP"],
];

const LOG: [string, string, string, string, number, number, string, number][] = [
  ["09/11/2026", "DN-40877", "Kent Flour Mills", "Plain flour 25kg", 40, 40, "On time", 620],
  ["09/11/2026", "DN-77790", "Harlow Packaging", "Pallet wrap", 8, 8, "On time", 384],
  ["09/11/2026", "DN-11618", "Brightwater Cups", "Paper cups (case of 500)", 25, 25, "Late", 450],
  ["10/11/2026", "DN-77812", "Harlow Packaging", "Pallet wrap", 12, 10, "On time", 576],
  ["10/11/2026", "DN-40915", "Kent Flour Mills", "Plain flour 25kg", 40, 40, "Late", 620],
  ["10/11/2026", "DN-11630", "Brightwater Cups", "Paper cups (case of 500)", 30, 30, "On time", 540],
  ["11/11/2026", "DN-11641", "Brightwater Cups", "Lids (case of 500)", 20, 18, "On time", 228],
  ["11/11/2026", "DN-40922", "Kent Flour Mills", "Plain flour 25kg", 30, 30, "On time", 465],
  ["12/11/2026", "DN-77829", "Harlow Packaging", "Cardboard boxes, large", 150, 150, "Late", 337.5],
  ["12/11/2026", "DN-40926", "Kent Flour Mills", "Plain flour 25kg", 20, 17, "On time", 310],
  ["13/11/2026", "DN-77836", "Harlow Packaging", "Pallet wrap", 10, 10, "On time", 480],
  ["13/11/2026", "DN-11652", "Brightwater Cups", "Paper cups (case of 500)", 30, 26, "Late", 540],
];

/** The delivery sheets' headings: each says what goes under it. */
export const DELIVERY_HEAD_LOG = ["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received", "Number missing", "Status", "Value"];
export const DELIVERY_HEAD_REPORT = ["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received", "Number missing", "Checked by"];

function timesheet(days: string[], hours: [string, string, number, string?][]): Workbook {
  const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const rows: (string | number | null)[][] = [["Day", "Date", "Start", "Finish", "Lunch (hours)", "Hours worked", "Overtime", "Notes"]];
  days.forEach((d, i) => {
    const [start, finish, lunch, note] = hours[i];
    rows.push([names[i], d, start, finish, lunch, `=(D${i + 2}-C${i + 2})*24-E${i + 2}`, `=MAX(F${i + 2}-8,0)`, note ?? null]);
  });
  rows.push([], ["Total", null, null, null, null, "=SUM(F2:F6)", "=SUM(G2:G6)"], [], ["Name", "Jordan Miles"], ["Week ending", days[4]], ["Manager", "Daniel Okafor"]);
  return buildBook([{ name: "Timesheet", rows, widths: [96, 92, 64, 64, 104, 108, 84, 200], styles: { "A8:G8": { b: true, bt: "thin" } } }]);
}

/** Every workbook on Northfield's practice computer, by path. */
export function northfieldBooks(): Record<string, Workbook> {
  return {
    "Downloads/Price list.xlsx": buildBook([
      {
        name: "Prices",
        rows: [
          ["Item", "Sold by", "Price before VAT"],
          ["Paper cups, 8 oz", "Case of 500", "£18.00"],
          ["Paper cups, 12 oz", "Case of 500", "£21.50"],
          ["Lids, 8 oz", "Case of 500", "£11.40"],
          ["Napkins", "Pack of 500", "£3.25"],
          ["Paper bags, small", "Pack of 250", "£6.75"],
          ["Glass cloths", "Each", "£1.80"],
          ["Pallet wrap, 400 mm", "Roll", "£4.50"],
          ["Labels", "Roll of 1000", "£9.99"],
          [],
          ["All prices are before VAT. Add VAT at 20%."],
        ],
        widths: [170, 110, 130],
      },
    ]),
    "Documents/Deliveries/Deliveries.xlsx": buildBook([{ name: "Deliveries", rows: [["Date", "Supplier", "Order no", "Pallets", "Delivery note", "Checked by"], ...DELIVERIES], widths: [92, 160, 80, 70, 110, 90], freezeTop: true }]),
    /* Headings a beginner cannot misread (tester feedback, 12-2026): "Short
     * by" read as a typo, and "Expected" / "Received" did not say they hold
     * numbers, so a date and a name went in them. */
    "Documents/Deliveries/Delivery log.xlsx": buildBook([
      {
        name: "November",
        rows: [DELIVERY_HEAD_LOG, ...LOG.map((r, i) => [r[0], r[1], r[2], r[3], r[4], r[5], `=E${i + 2}-F${i + 2}`, r[6], `£${r[7].toFixed(2)}`])],
        widths: [92, 104, 150, 190, 124, 124, 120, 80, 84],
      },
    ]),
    "Documents/Deliveries/Delivery report.xlsx": buildBook([
      {
        name: "Report",
        rows: [
          DELIVERY_HEAD_REPORT,
          ["20/11/2026", "DN-77851", "Harlow Packaging", "Pallet wrap", 10, 10, "=E2-F2", "SP"],
          ["20/11/2026", "DN-40944", "Kent Flour Mills", "Plain flour 25kg", 40, 40, "=E3-F3", "SP"],
          ["20/11/2026", "DN-11671", "Brightwater Cups", "Paper cups (case of 500)", 30, 27, "=E4-F4", "SP"],
        ],
        widths: [92, 104, 150, 190, 124, 124, 120, 90],
      },
    ]),
    "Documents/Timesheets/Timesheet 16-11-2026.xlsx": timesheet(
      ["16/11/2026", "17/11/2026", "18/11/2026", "19/11/2026", "20/11/2026"],
      [
        ["08:30", "17:00", 0.5],
        ["08:30", "17:00", 0.5],
        ["08:30", "17:30", 0.5, "Stock count"],
        ["08:30", "17:00", 0.5],
        ["08:30", "16:30", 0.5],
      ],
    ),
    "Documents/Timesheets/Timesheet 23-11-2026.xlsx": timesheet(
      ["23/11/2026", "24/11/2026", "25/11/2026", "26/11/2026", "27/11/2026"],
      [
        ["08:30", "17:00", 0.5],
        ["08:30", "18:30", 0.5, "Late delivery"],
        ["08:30", "17:00", 0.5],
        ["08:30", "17:00", 0.5],
        ["08:30", "17:00", 0.5],
      ],
    ),
    "Documents/Timesheets/Overtime November.xlsx": buildBook([
      {
        name: "Overtime",
        rows: [
          ["Name", "Staff no", "Team", "Overtime hours", "Rate (£ an hour)", "Overtime pay"],
          ["Sarah Patel", "NS-0412", "Warehouse", 4.5, "£18.45", "=D2*E2"],
          ["Kieran Doyle", "NS-0418", "Warehouse", 7, "£16.20", "=D3*E3"],
          ["Hannah Price", "NS-0423", "Warehouse", 3, "£16.20", "=D4*E4"],
          ["Marek Nowak", "NS-0427", "Drivers", 8.5, "£17.10", "=D5*E5"],
          ["Ruth Adeyemi", "NS-0431", "Drivers", 6, "£17.10", "=D6*E6"],
          [],
          ["Total", null, null, "=SUM(D2:D6)", null, "=SUM(F2:F6)"],
        ],
        widths: [130, 80, 96, 116, 126, 110],
        styles: { "A8:F8": { b: true, bt: "thin", bb: "double" } },
      },
    ]),
    "Documents/Stock/Stock November.xlsx": buildBook([
      { name: "Aisle A", rows: [["Item", "Boxes", "Location", "Counted by"], ["Plain flour 25kg", 60, "A-01", "SP"], ["Sugar 25kg", 32, "A-02", "SP"], ["Rice 10kg", 28, "A-03", "SP"], ["Cooking oil 20L", 14, "A-04", "SP"], ["Salt 25kg", 9, "A-05", "SP"], ["Pasta 5kg", 41, "A-06", "SP"], ["Tinned tomatoes", 75, "A-07", "SP"], ["Baked beans", 88, "A-08", "SP"], ["Stock cubes", 36, "A-09", "SP"]], widths: [180, 90, 100, 110] },
      { name: "Aisle B", rows: [["Item", "Boxes", "Location", "Counted by"], ["Washing-up liquid", 22, "B-01", "DO"], ["Hand soap 5L", 18, "B-02", "DO"], ["Blue roll", 54, "B-03", "DO"], ["Bin liners", 47, "B-04", "DO"], ["Antibac spray", 30, "B-05", "DO"], ["Mop heads", 12, "B-06", "DO"], ["Gloves (100)", 66, "B-07", "DO"], ["Bleach 5L", 20, "B-08", "DO"], ["Sponges (10)", 25, "B-09", "DO"]], widths: [180, 90, 100, 110] },
      {
        name: "Aisle C",
        rows: [["Item", "Boxes", "Location", "Counted by"], ["Pallet wrap", 24, "C-01", "SP"], ["Labels (1000)", 18, "C-02", "SP"], ["Paper cups 8oz", 40, "C-03", "SP"], ["Lids 8oz", 35, "C-04", "SP"], ["Paper bags small", 22, "C-05", "SP"], ["Glass cloths", 15, "C-06", "SP"], ["Bin liners", 30, "C-07", "SP"], ["Napkins", 95, "C-08", "SP"], ["Paper straws", 12, "C-09", "SP"], ["Cling film", 28, "C-10", "SP"], ["Foil rolls", 19, "C-11", "SP"], ["Takeaway boxes", 44, "C-12", "SP"], ["Paper bags large", 63, "C-13", "SP"], ["Sauce pots", 50, "C-14", "SP"]],
        widths: [180, 90, 100, 110],
      },
    ]),
    "Documents/Stock/Stock October.xlsx": buildBook([
      {
        name: "Stock",
        rows: [
          ["Code", "Item", "Supplier", "In stock", "Reorder at", "Counted"],
          ["HP-101", "Pallet wrap 500mm", "Harlow Packaging", 18, 20, "30/10/2026"],
          ["KF-201", "Plain flour 25kg", "Kent Flour Mills", 75, 40, "30/10/2026"],
          ["BC-301", "Paper cups 8oz (case of 500)", "Brightwater Cups", 22, 30, "30/10/2026"],
          ["HP-114", "Bubble wrap roll", "Harlow Packaging", 9, 10, "30/10/2026"],
          ["OC-401", "Blue roll (pack of 6)", "Oakfield Cleaning", 52, 40, "30/10/2026"],
          ["BC-305", "Cup lids 8oz (case of 500)", "Brightwater Cups", 20, 30, "30/10/2026"],
          ["HP-120", "Cardboard boxes, large", "Harlow Packaging", 135, 150, "30/10/2026"],
          ["KF-210", "Strong bread flour 16kg", "Kent Flour Mills", 41, 25, "30/10/2026"],
          ["BC-312", "Napkins (box of 2000)", "Brightwater Cups", 30, 15, "30/10/2026"],
          ["HP-131", "Parcel tape (pack of 36)", "Harlow Packaging", 48, 60, "30/10/2026"],
          ["OC-408", "Hand soap 5L", "Oakfield Cleaning", 16, 12, "30/10/2026"],
        ],
        widths: [80, 220, 156, 80, 92, 96],
      },
    ]),
    "Documents/Stock/Bay C count.xlsx": buildBook([{ name: "Sheet1", rows: [["Item", "Boxes", "Location"], ["Pallet wrap", 24, "C-01"], ["Labels (1000)", 18, "C-02"], ["Paper cups 8oz", 40, "C-03"], ["Lids 8oz", 35, "C-04"], ["Napkins", 95, "C-08"]], widths: [150, 80, 90] }]),
    "Documents/Customer contacts.xlsx": buildBook([
      {
        name: "Customers",
        rows: [
          ["Customer", "Contact", "Phone", "Email", "Account no"],
          ["Bright Cafe", "Daniel Price", "'01632 960 233", "daniel.price@brightcafe.example", "'00418"],
          ["Kent Bakery", "Imran Ahmed", "'01632 960 571", "imran.ahmed@kentbakery.example", "'00422"],
          ["Oak Street Deli", "Rita Gomes", "'01632 960 118", "rita.gomes@oakstreetdeli.example", "'00431"],
          ["Harlow Foods", "Megan Ward", "'01632 960 642", "orders@harlowfoods.example", "'00437"],
          ["Corner Kitchen", "Tariq Aziz", "'01632 960 905", "tariq@cornerkitchen.example", "'00440"],
          ["The Green Room", "Lucy Bennett", "'01632 960 377", "lucy.bennett@thegreenroom.example", "'00446"],
          ["Riverside Cafe", "Owen Hughes", "'01632 960 814", "owen@riversidecafe.example", "'00452"],
        ],
        widths: [130, 110, 112, 250, 90],
        freezeTop: true,
      },
    ]),
    "Documents/Rotas/Rota 2026.xlsx": buildBook([
      {
        /* the usual week, not a month: the final task's day is whatever day it is */
        name: "Weekly",
        rows: [
          ["Name", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
          ["Sarah Patel", "E", "E", "E", "E", "E", "-"],
          ["Daniel Okafor", "E", "E", "E", "E", "E", "-"],
          ["Jordan Miles", "L", "L", "E", "E", "L", "-"],
          ["Priya Shah", "E", "E", "E", "-", "E", "-"],
          ["Sam Reid", "L", "L", "L", "L", "-", "E"],
          ["Aisha Noor", "-", "E", "L", "L", "L", "E"],
          [],
          ["E = early 07:00 to 15:00, L = late 12:00 to 20:00, - = day off"],
        ],
        widths: [150, 64, 64, 64, 64, 64, 64],
        styles: { "B1:G7": { h: "center" } },
      },
    ]),
  };
}

/** Content and size for a seed file entry. */
export function bookFile(wb: Workbook): { content: string; bytes: number } {
  const content = writeWorkbook(wb);
  return { content, bytes: xlsxBytes(content) };
}

/* ---------- v1's lesson and job workbooks, for v2 steps ---------- */

const SALES_WEEK: (string | number)[][] = [["Day", "Sales"], ["Monday", "£412.50"], ["Tuesday", "£389.00"], ["Wednesday", "£455.00"], ["Thursday", "£401.50"], ["Friday", "£512.00"]];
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

/** Workbooks v1's lessons and jobs start from, by the name they use. */
export const BOOKS: Record<string, () => Workbook> = {
  /** M4: Stock aisle C (rows lab, address lab). */
  "Stock aisle C.xlsx": () => buildBook([{ name: "Sheet1", rows: [["Item", "Boxes", "Location"], ["Pallet wrap", 24, "C-01"], ["Labels (1000)", 18, "C-02"], ["Paper cups 8oz", 40, "C-03"], ["Lids 8oz", 35, "C-04"], ["Napkins", 95, "C-08"]], widths: [150, 80, 90] }]),
  /** M5: three deliveries to type in under fixed headings. */
  "Deliveries.xlsx": () => buildBook([{ name: "Sheet1", rows: [["Date", "Supplier", "Order no", "Pallets"]], widths: [92, 160, 80, 70] }]),
  /** M5: the shift log with no headings yet (row 1 empty). */
  "Shift log.xlsx": () =>
    buildBook([{ name: "Sheet1", head: false, rows: [[], ["10/11/2026", "Priya Shah", "Early", 8], ["10/11/2026", "Sam Okafor", "Late", 7.5], ["11/11/2026", "Dave Morris", "Early", 8], ["11/11/2026", "Priya Shah", "Night", 10]], widths: [92, 120, 80, 70] }]),
  /** M5: untidy orders to tidy (text dates and quantities, as typed by someone else). */
  "Stock orders.xlsx": () => buildBook([{ name: "Sheet1", rows: [["Date", "Item", "Qty (boxes)"], ["'3/11/2026", "Paper cups 8oz", "12 boxes"], ["4th Nov 2026", "Lids 8oz", 8], ["05/11/2026", "Napkins", "twenty"], ["Nov 6 2026", "Pallet wrap", 15]], widths: [110, 150, 100] }]),
  /** M5: six deliveries to sort and filter. */
  "Deliveries this week.xlsx": () =>
    buildBook([{ name: "Sheet1", rows: [["Date", "Supplier", "Order no", "Pallets"], ["10/11/2026", "Fenwick Packaging", 4420, 4], ["10/11/2026", "Brightline Supplies", 4417, 10], ["11/11/2026", "Ashby Foods", 4431, 6], ["11/11/2026", "Brightline Supplies", 4433, 12], ["12/11/2026", "Corran Tools", 4440, 2], ["12/11/2026", "Ashby Foods", 4442, 9]], widths: [92, 160, 80, 70] }]),
  /** M5: mistakes to find (a typo, 40 for 4, a missing date, a duplicate). */
  "Deliveries to check.xlsx": () =>
    buildBook([{ name: "Sheet1", rows: [["Date", "Supplier", "Order no", "Pallets"], ["10/11/2026", "Brightline Suplies", 4417, 10], ["10/11/2026", "Fenwick Packaging", 4420, 40], [null, "Ashby Foods", 4425, 7], ["11/11/2026", "Ashby Foods", 4431, 6], ["11/11/2026", "Ashby Foods", 4431, 6]], widths: [92, 160, 80, 70] }]),
  /** M6: first formulas (Qty x Unit price). */
  "Orders.xlsx": () => buildBook([{ name: "Sheet1", rows: [["Order no", "Customer", "Qty", "Unit price", "Total"], [4401, "Harlow Foods", 12, "£4.50"], [4402, "Bright Cafe", 6, "£18.00"], [4403, "Kent Bakery", 20, "£14.20"]], widths: [80, 130, 60, 90, 90] }]),
  /** M6/M7: a week of sales (SUM, AVERAGE, COUNT; chart). */
  "Sales this week.xlsx": () => buildBook([{ name: "Sheet1", rows: SALES_WEEK, widths: [110, 90] }]),
  /** M6: VAT and change in percent. */
  "VAT.xlsx": () => buildBook([{ name: "Sheet1", rows: [["Quote", ""], ["Net", "£228.00"], ["VAT at 20%", null], ["Total", null], [], ["Last month", "£389.50"], ["This month", "£452.00"], ["Change", null]], widths: [120, 90] }]),
  /** M6/M7: delivery notes with a status and a value (COUNTIF, highlight). */
  "Delivery log.xlsx": () =>
    buildBook([
      {
        name: "Sheet1",
        rows: [["Delivery note", "Supplier", "Status", "Value"], ["DN-77812", "Harlow Packaging", "Late", "£576.00"], ["DN-40915", "Kent Flour Mills", "On time", "£620.00"], ["DN-11630", "Brightwater Cups", "On time", "£540.00"], ["DN-11641", "Brightwater Cups", "Late", "£228.00"], ["DN-40922", "Kent Flour Mills", "On time", "£465.00"], ["DN-77829", "Harlow Packaging", "Late", "£337.50"], ["DN-40926", "Kent Flour Mills", "On time", "£310.00"]],
        widths: [110, 150, 80, 90],
      },
    ]),
  /** M6 fill lab and E6.1: ten orders with the first total in. */
  "Orders November.xlsx": () =>
    buildBook([{ name: "Orders", rows: [["Order no", "Date", "Customer", "Item", "Qty", "Unit price", "Total"], ...ORDER_ROWS.map((r, i) => (i === 0 ? [...r, "=E2*F2"] : r))], widths: [78, 92, 130, 160, 56, 86, 90] }]),
  /** M7: mistakes in September's orders (20 typed as 200, 31/09, a duplicate). */
  "September orders.xlsx": () =>
    buildBook([{ name: "Sheet1", rows: [["Order no", "Date", "Customer", "Qty"], [4401, "28/09/2026", "Harlow Foods", 12], [4402, "29/09/2026", "Bright Cafe", 6], [4403, "30/09/2026", "Kent Bakery", 200], [4404, "31/09/2026", "Oak Street Deli", 9], [4404, "31/09/2026", "Oak Street Deli", 9]], widths: [80, 92, 130, 60] }]),
  /** E7.1: spend by customer (SUMIF, change, chart). */
  "Customer spend November.xlsx": () =>
    buildBook([
      {
        name: "November",
        rows: [
          ["Order no", "Date", "Customer", "Item", "Qty", "Unit price", "Total", null, "Customer", "November", "October", "Change"],
          [4401, "02/11/2026", "Kent Bakery", "Paper bags small", 20, "£14.20", "=E2*F2", null, "Kent Bakery", null, "£389.50"],
          [4402, "02/11/2026", "Bright Cafe", "Paper cups 8oz", 6, "£18.00", "=E3*F3", null, "Bright Cafe", null, "£260.00"],
          [4403, "04/11/2026", "Oak Street Deli", "Napkins", 9, "£3.33", "=E4*F4", null, "Oak Street Deli", null, "£95.00"],
          [4404, "05/11/2026", "Kent Bakery", "Labels", 16, "£10.50", "=E5*F5", null, "Harlow Foods", null, "£120.00"],
          [4405, "06/11/2026", "Harlow Foods", "Pallet wrap 400mm", 12, "£4.50", "=E6*F6"],
          [4406, "09/11/2026", "Bright Cafe", "Lids 8oz", 5, "£6.50", "=E7*F7"],
          [4407, "10/11/2026", "Oak Street Deli", "Paper cups 12oz", 2, "£21.50", "=E8*F8"],
          [4408, "11/11/2026", "Harlow Foods", "Takeaway boxes", 12, "£3.60", "=E9*F9"],
          [4409, "12/11/2026", "Bright Cafe", "Sauce pots", 24, "£4.82", "=E10*F10"],
          [4410, "13/11/2026", "Corner Kitchen", "Glass cloths", 4, "£1.80", "=E11*F11"],
        ],
        widths: [76, 92, 124, 150, 52, 84, 84, 24, 124, 92, 92, 80],
      },
    ]),
  /** E7.2: weekly sales with one number stored as text. */
  "Weekly sales summary.xlsx": () =>
    buildBook([
      {
        name: "Sheet1",
        rows: [
          ["Day", "Customer", "Order no", "Value"],
          ["Monday", "Kent Bakery", 4501, "£284.00"],
          ["Monday", "Bright Cafe", 4502, "£108.00"],
          ["Tuesday", "Oak Street Deli", 4503, "£29.97"],
          ["Tuesday", "Harlow Foods", 4504, "£54.00"],
          ["Wednesday", "Bright Cafe", 4505, "'1080"],
          ["Wednesday", "Corner Kitchen", 4506, "£68.40"],
          ["Thursday", "Kent Bakery", 4507, "£168.00"],
          ["Thursday", "Oak Street Deli", 4508, "£215.00"],
          ["Thursday", "Harlow Foods", 4509, "£43.20"],
          ["Friday", "Bright Cafe", 4510, "£115.68"],
          ["Friday", "Kent Bakery", 4511, "£512.00"],
          ["Friday", "The Green Room", 4512, "£96.00"],
          [],
          ["Total", null, null, "=SUM(D2:D13)"],
        ],
        widths: [96, 130, 80, 96],
        styles: { "A15:D15": { b: true } },
      },
    ]),
  /** E6.2: the quote template. */
  "Quote template.xlsx": () =>
    buildBook([
      {
        name: "Quote",
        head: false,
        rows: [["Northfield Supplies quote"], [null, "Customer"], [null, "Date"], [], ["Item", "Qty", "Unit price", "Net"], [], [], [null, null, "Net", null], [null, null, "VAT at 20%", null], [null, null, "Total with VAT", null]],
        widths: [170, 70, 110, 100],
        styles: { A1: { b: true, size: 14 }, "A5:D5": { b: true, bb: "thin" }, "C8:C10": { b: true } },
      },
    ]),
  /** M10 and E10.2: an empty timesheet. */
  "Timesheet template.xlsx": () =>
    buildBook([
      {
        name: "Timesheet",
        rows: [["Day", "Date", "Start", "Finish", "Lunch (hours)", "Hours worked", "Overtime", "Notes"], ["Monday", "09/11/2026"], ["Tuesday", "10/11/2026"], ["Wednesday", "11/11/2026"], ["Thursday", "12/11/2026"], ["Friday", "13/11/2026"], [], ["Total", null, null, null, null, "=SUM(F2:F6)", "=SUM(G2:G6)"], [], ["Name"], ["Week ending", "13/11/2026"], ["Normal day (hours)", 8], ["Manager", "Daniel Okafor"]],
        widths: [120, 92, 64, 64, 104, 108, 84, 200],
      },
    ]),
  /** E13.2: the agency's Excel test. */
  "Pennyford Excel test.xlsx": () =>
    buildBook([
      {
        name: "Orders",
        rows: [["Item", "Supplier", "Qty", "Unit price", "Cost", "Share of total"], ["Copier paper A4", "Paper Direct", 10, "£4.20"], ["Envelopes DL", "Paper Direct", 5, "£3.10"], ["Toner black", "Office Hub", 1, "£48.00"], ["Staples", "Office Hub", 4, "£1.25"], ["Sticky notes", "Paper Direct", 12, "£0.95"], ["Box files", "Office Hub", 6, "£2.40"], ["Whiteboard pens", "Office Hub", 3, "£3.60"], ["Printer labels", "Paper Direct", 2, "£9.99"]],
        widths: [150, 120, 56, 90, 90, 110],
      },
      { name: "Staff", rows: [["First name", "Surname", "Team", "Start date"], ["Ella", "Wright", "Sales", "03/02/2025"], ["Tom", "Baker", "Finance", "14/07/2024"], ["Amira", "Hussain", "Sales", "01/09/2025"], ["Jack", "Evans", "Admin", "22/04/2023"], ["Grace", "Chen", "Admin", "10/11/2025"]], widths: [100, 100, 80, 96] },
    ]),
};

/** A FileNeed for ensure(): put one of BOOKS on the computer at a path. */
export function bookNeed(path: string, book: keyof typeof BOOKS | Workbook, opts: { fresh?: boolean; modified?: number } = {}) {
  const wb = typeof book === "string" ? BOOKS[book]() : book;
  return { path, content: writeWorkbook(wb), ...opts };
}
