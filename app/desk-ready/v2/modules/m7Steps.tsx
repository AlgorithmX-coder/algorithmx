/* Module 7 Do-it steps: what the numbers mean, on the ONE remembered
 * practice computer (desk2:pc). Pure data plus the pure checks from
 * m7Checks.ts, xlMaths.ts and xlChecks.ts (and Module 1's email checks),
 * so the tests can read it.
 *
 * Four lessons work on last week's sales sheet, as it moves through the
 * week: typed in a hurry with three slips (lesson 1), charted (lesson 3),
 * read to answer Daniel's questions (lesson 4) and sent to him with a late
 * correction (lesson 5). Lesson 2 colours November's delivery log. Each
 * lesson's first step lays out its workbook as the lesson before left it,
 * so a lesson can be played on its own. */

import type { DoIt, SimStep } from "../shell/types";
import type { SimSeed } from "../shell/sim";
import type { FileNeed, Needs } from "../win11/ensure";
import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { wbReducer, type Chart, type Workbook } from "../win11/excel/workbook";
import { MAIL_PEOPLE } from "../win11/seed";
import { msg, type ReplyRule } from "../win11/outlook/mail";
import { ADDR, openMailStep } from "./m1Checks";
import { out } from "./m4Steps";
import { LOG, LOG_PATH, num, typed } from "./m6Steps";
import { orderPaper, type OrderFormData } from "./paperDocs";
import { cellAt, sheetOf, type Want } from "./xlChecks";
import { mathsStep, savedStep, type FormulaWant } from "./xlMaths";
import { answerMailHold, answerMailStep, cfStep, chartMoveStep, chartStep, chartTitleStep, sentenceStep, type AnswerMail, type CfWant, type ChartWant } from "./m7Checks";
import { type CheckResult, type StepCtx, fail, pass, pending } from "../shell/sim";

const need = (path: string, wb: Workbook): FileNeed => ({ path, content: writeWorkbook(wb), fresh: true });
const inExcel = (path: string, wb: Workbook, extra: Needs = {}, alsoOpen: string[] = []): SimSeed => ({
  open: [`excel:${path}`, ...alsoOpen],
  closeExcel: true,
  maximise: true,
  needs: { ...extra, folders: [path.split("/").slice(0, -1).join("/"), ...(extra.folders ?? [])], files: [need(path, wb), ...(extra.files ?? [])] },
});
const rowsFrom = (a: number, z: number) => Array.from({ length: z - a + 1 }, (_, i) => a + i);

/* ── last week's sales ─────────────────────────────────────────────── */

export const SALES_PATH = "Documents/Sales/Weekly sales 23-11-2026.xlsx";
export const SALES_SHEET = "Week of 23 Nov";
const WEEK_BEFORE = "Week of 16 Nov";

type Sale = [string, string, string, number, number];
const SALES: Sale[] = [
  ["23/11/2026", "Monday", "Kent Bakery", 4501, 284],
  ["23/11/2026", "Monday", "Bright Cafe", 4502, 108],
  ["24/11/2026", "Tuesday", "Oak Street Deli", 4503, 29.97],
  ["24/11/2026", "Tuesday", "Harlow Foods", 4504, 54],
  ["25/11/2026", "Wednesday", "Bright Cafe", 4505, 126.5],
  ["25/11/2026", "Wednesday", "Corner Kitchen", 4506, 68.4],
  ["26/11/2026", "Thursday", "Kent Bakery", 4507, 168],
  ["26/11/2026", "Thursday", "Oak Street Deli", 4508, 215],
  ["26/11/2026", "Thursday", "Harlow Foods", 4509, 43.2],
  ["27/11/2026", "Friday", "Bright Cafe", 4510, 115.68],
  ["27/11/2026", "Friday", "Kent Bakery", 4511, 512],
  ["27/11/2026", "Friday", "The Green Room", 4512, 96],
];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const money = (v: number) => `£${v.toFixed(2)}`;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const WEEK_TOTAL = r2(SALES.reduce((a, s) => a + s[4], 0));
const dayTotal = (d: string, sales = SALES) => r2(sales.filter((s) => s[1] === d).reduce((a, s) => a + s[4], 0));
export const BEST_DAY = r2(Math.max(...DAYS.map((d) => dayTotal(d))));
export const OVER_250 = SALES.filter((s) => s[4] > 250).length;
const BEFORE: [string, number][] = [
  ["Monday", 356.2],
  ["Tuesday", 141.75],
  ["Wednesday", 230.4],
  ["Thursday", 388.9],
  ["Friday", 612.35],
];
export const BEFORE_TOTAL = r2(BEFORE.reduce((a, b) => a + b[1], 0));
/** Kent Bakery's Friday order, corrected in lesson 5. */
export const LATE_FIX = 521;
export const WEEK_TOTAL_FIXED = r2(WEEK_TOTAL - 512 + LATE_FIX);
export const BEST_DAY_FIXED = r2(BEST_DAY - 512 + LATE_FIX);

/** The sheet as it was typed: the order lines, the total, and sales by day. */
function salesBook(rows: (string | number)[][]): Workbook {
  const side = (i: number): (string | null)[] => (i < 5 ? [null, DAYS[i], `=SUMIF($B$2:$B$13,G${i + 2},$E$2:$E$13)`] : i === 5 ? [null, "Total", "=SUM(H2:H6)"] : []);
  return buildBook([
    {
      name: SALES_SHEET,
      rows: [["Date", "Day", "Customer", "Order no", "Value", null, "Day", "Sales"], ...rows.map((r, i) => [...r, ...side(i)]), [], ["Total", null, null, null, "=SUM(E2:E13)"]],
      widths: [92, 90, 130, 72, 90, 20, 90, 96, 20, 170, 96],
      styles: { "E2:E15": { fmt: { type: "currency", dp: 2 } }, "H2:H7": { fmt: { type: "currency", dp: 2 } }, "A15:E15": { b: true }, "G7:H7": { b: true } },
    },
    { name: WEEK_BEFORE, rows: [["Day", "Sales"], ...BEFORE.map(([d, v]) => [d, money(v)]), ["Total", "=SUM(B2:B6)"]], widths: [110, 96], styles: { "A7:B7": { b: true } } },
  ]);
}
const saleRow = (s: Sale) => [s[0], s[1], s[2], s[3], money(s[4])];
/** As typed in a hurry: an extra 0 on order 4502, order 4505 dated last year, order 4507 typed as text. */
export const SALES_SLIPS: Workbook = salesBook(
  SALES.map((s) => {
    if (s[3] === 4502) return [s[0], s[1], s[2], s[3], "£1080.00"];
    if (s[3] === 4505) return ["25/11/2025", s[1], s[2], s[3], money(s[4])];
    if (s[3] === 4507) return [s[0], s[1], s[2], s[3], "'168"];
    return saleRow(s);
  }),
);
/** With the three slips put right. */
export const SALES_FIXED: Workbook = salesBook(SALES.map(saleRow));

/** The chart from lesson 3, sitting under the sales-by-day table. */
const CHART_TITLE = "Sales by day, week of 23 November 2026";
const PLACED: Chart = { id: "chart1", kind: "column", range: { r0: 0, c0: 6, r1: 5, c1: 7 }, title: CHART_TITLE, x: 494, y: 184, w: 420, h: 250, legend: "none", style: 1 };
const withChart = (wb: Workbook): Workbook => ({ ...wbReducer(wb, { type: "chart", sheet: 0, chart: PLACED }), seq: wb.seq + 1 });
const labels = (wb: Workbook) =>
  wbReducer(typed(wb, { J1: "Daniel's questions", J2: "Total taken last week", J3: "Best day's takings", J4: "Orders over £250", J6: "Answer in one line:" }), {
    type: "style",
    sheet: 0,
    ranges: [
      { r0: 0, c0: 9, r1: 0, c1: 9 },
      { r0: 5, c0: 9, r1: 5, c1: 9 },
    ],
    patch: { b: true },
  });
/** Ready for Daniel's questions. */
export const SALES_QUESTIONS: Workbook = labels(withChart(SALES_FIXED));
const ANSWER = "Last week we took £1,820.75, and Friday was the best day with £723.68.";
/** Questions answered, as lesson 4 left it. */
export const SALES_ANSWERED: Workbook = wbReducer(
  typed(SALES_QUESTIONS, { K2: "=SUM(E2:E13)", K3: "=MAX(H2:H6)", K4: '=COUNTIF(E2:E13,">250")', J7: ANSWER }),
  { type: "style", sheet: 0, ranges: [{ r0: 1, c0: 10, r1: 2, c1: 10 }], patch: { fmt: { type: "currency", dp: 2 } } },
);

const SLIPS_OUT = out(SALES_SLIPS);
const FIXED_OUT = out(SALES_FIXED);
const QUESTIONS_OUT = out(SALES_QUESTIONS);
const ANSWERED_OUT = out(SALES_ANSWERED);

/* The order forms the sales sheet was typed from: on the desk for lesson 1. */
const FORMS: OrderFormData[] = [
  { order: "4502", date: "23/11/2026", customer: "Bright Cafe", lines: [{ item: "Paper cups 8oz (case of 500)", qty: 6, price: "£18.00", total: "£108.00" }], total: "£108.00" },
  {
    order: "4505",
    date: "25/11/2026",
    customer: "Bright Cafe",
    lines: [
      { item: "Paper cups 12oz (case)", qty: 4, price: "£21.50", total: "£86.00" },
      { item: "Napkins (pack of 500)", qty: 4, price: "£3.25", total: "£13.00" },
      { item: "Sauce pots (case)", qty: 5, price: "£5.50", total: "£27.50" },
    ],
    total: "£126.50",
  },
  {
    order: "4507",
    date: "26/11/2026",
    customer: "Kent Bakery",
    lines: [
      { item: "Paper bags small (pack)", qty: 10, price: "£14.20", total: "£142.00" },
      { item: "Glass cloths", qty: 10, price: "£2.60", total: "£26.00" },
    ],
    total: "£168.00",
  },
];
const PAPERS = FORMS.map(orderPaper);

/* ── 1. Spotting data that looks wrong ─────────────────────────────── */

const S = SALES_SHEET;
const TOTAL_KEPT = { sheet: S, addr: "E15", where: "the total in E15" };
const FIX_TEXT: Want = { sheet: S, addr: "E8", kind: "number", value: 168, where: "E8 (the Value of order 4507)" };
const FIX_ZERO: Want = { sheet: S, addr: "E3", kind: "number", value: 108, where: "E3 (the Value of order 4502)" };
const FIX_DATE: Want = { sheet: S, addr: "A6", kind: "date", value: [2026, 11, 25], where: "A6 (the Date of order 4505)" };
const FIXES = [FIX_TEXT, FIX_ZERO, FIX_DATE];
const fixAllow = (own: Want) => FIXES.filter((w) => w !== own).map((w) => `${w.sheet}!${w.addr}`);

export const WRONG_DO: DoIt = {
  format: "Find what cannot be right",
  intro: "Last week's sales were typed in a hurry. The total looks wrong, and three things in the sheet cannot be right. Find each one, check it against the order form on your desk, and put it right where it starts, never in the total.",
  steps: [
    {
      kind: "sim",
      id: "m7-wrong-text",
      say: "One value is text, not a number, so the total in E15 leaves it out. Find it in column E (it sits on the left of its cell), check it against its order form, and type it again as a number.",
      hints: ["Numbers line up on the right of a cell; text on the left. Look down the Value column for the odd one out.", "E8, order 4507, says 168 on the left: it was typed with an apostrophe. Click E8 and type 168, then press Enter. The total in E15 goes up by itself."],
      didIt: "I clicked E8 and typed 168. It sits on the right now, and the total in E15 counts it.",
      done: "A number now, so SUM counts it. You fixed the cell, not the total.",
      seed: inExcel(SALES_PATH, SALES_SLIPS),
      showMe: "excel.col.E",
      paper: PAPERS,
      perform: [{ action: "typeCell", arg: { cell: "E8", text: "168" } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: SLIPS_OUT, formulas: [], values: [FIX_TEXT], keep: [TOTAL_KEPT], allow: fixAllow(FIX_TEXT) }),
    },
    {
      kind: "sim",
      id: "m7-wrong-zero",
      say: "One order looks too high. Find it, check it against its order form on your desk, and put the right value in.",
      hints: ["Every other order is under £600. Look down column E for the one far bigger than the rest.", "E3, order 4502, says £1,080.00; its order form says £108.00. Click E3, type 108 and press Enter."],
      didIt: "I clicked E3 and typed 108, from order form 4502.",
      done: "£108.00, as the order form says. An extra 0 made it look like Bright Cafe's biggest week ever.",
      showMe: "excel.col.E",
      paper: PAPERS,
      perform: [{ action: "typeCell", arg: { cell: "E3", text: "108" } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: SLIPS_OUT, formulas: [], values: [FIX_ZERO], keep: [TOTAL_KEPT], allow: fixAllow(FIX_ZERO) }),
    },
    {
      kind: "sim",
      id: "m7-wrong-date",
      say: "One date is in the wrong year: every order here is from last week, in November 2026. Find it, and type the date from its order form.",
      hints: ["Read down the Date column, column A. One of them is a year out.", "A6, order 4505, says 25/11/2025. Its order form says 25/11/2026. Click A6, type 25/11/2026 and press Enter."],
      didIt: "I clicked A6 and typed 25/11/2026, from order form 4505.",
      done: "Right year. A date a year out sorts and filters into the wrong place.",
      showMe: "excel.col.A",
      paper: PAPERS,
      perform: [{ action: "typeCell", arg: { cell: "A6", text: "25/11/2026" } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: SLIPS_OUT, formulas: [], values: [FIX_DATE], keep: [TOTAL_KEPT], allow: fixAllow(FIX_DATE) }),
    },
    {
      kind: "sim",
      id: "m7-wrong-save",
      say: "All three put right: the total in E15 now says £1,820.75. Save the sheet: press Ctrl+S.",
      hints: ["Ctrl is at the bottom corners of the keyboard: hold it and press S once.", "Or click the small disk at the very top left of Excel. The title bar changes to Saved."],
      didIt: "I pressed Ctrl+S. The corrected sheet is saved in Documents > Sales.",
      done: "Saved: everyone who opens it now sees the right numbers.",
      showMe: "excel.qat.save",
      perform: [{ action: "excelSave" }],
      commit: "auto",
      check: savedStep(mathsStep({ path: SALES_PATH, start: SLIPS_OUT, formulas: [], values: FIXES, keep: [TOTAL_KEPT], explain: true }), SALES_PATH, "the weekly sales"),
    },
  ],
};

/* ── 2. Colour that points things out ──────────────────────────────── */

const LOG_OUT = out(LOG);
const LATE_RULE: CfWant = { path: LOG_PATH, sheet: "November", range: "H2:H13", kind: "text", a: "Late", means: "late deliveries", head: 1 };
const YELLOW = "Yellow Fill with Dark Yellow Text";
const RED = "Light Red Fill with Dark Red Text";
const BIG_RULE: CfWant = { path: LOG_PATH, sheet: "November", range: "I2:I13", kind: "gt", a: 500, look: YELLOW, means: "deliveries worth over £500", head: 1, keep: [{ range: "H2:H13", kind: "text", look: RED, means: "late deliveries" }] };

/** Both colour rules still there, as made. */
function rulesStay(ctx: StepCtx): string | null {
  const b = ctx.book?.(LOG_PATH);
  const rules = sheetOf(b, "November")?.conditionalFormats ?? [];
  if (!rules.some((r) => r.range === "H2:H13" && r.kind === "text")) return "The colour rule on the Status column has gone. Press Ctrl+Z until it is back.";
  if (!rules.some((r) => r.range === "I2:I13" && r.kind === "gt")) return "The colour rule on the Value column has gone. Press Ctrl+Z until it is back.";
  return null;
}
const withRules = (inner: (ctx: StepCtx) => CheckResult) => (ctx: StepCtx): CheckResult => {
  const gone = rulesStay(ctx);
  if (gone) return fail(gone);
  return inner(ctx);
};

export const COLOUR_DO: DoIt = {
  format: "Make it stand out",
  intro: "Daniel wants the problems in November's delivery log to jump out: late deliveries in red, big ones in yellow. Rules do the colouring, and keep it right by themselves.",
  steps: [
    {
      kind: "sim",
      id: "m7-colour-late",
      say: "Make every late delivery red. Select the Status cells, H2 to H13 (not the heading). Then Home, Conditional Formatting, Highlight Cells Rules, Text that Contains, type Late and press OK.",
      hints: ["Press on H2 and drag down to H13, so just the statuses are selected. Conditional Formatting is on the Home tab, in the middle.", "Conditional Formatting, Highlight Cells Rules, Text that Contains. In the box type Late; leave Light Red Fill with Dark Red Text; press OK."],
      didIt: "I selected H2 to H13, chose Conditional Formatting, Highlight Cells Rules, Text that Contains, typed Late and pressed OK.",
      done: "Every Late is red. Red means late, and only late.",
      seed: inExcel(LOG_PATH, LOG),
      showMe: "excel.rb.condFmt",
      perform: [{ action: "conditionalFormat", arg: { range: "H2:H13", kind: "text", a: "Late" } }],
      commit: "auto",
      check: cfStep(LATE_RULE),
    },
    {
      kind: "sim",
      id: "m7-colour-big",
      say: "Now the big ones, in a different colour: select the values, I2 to I13. Then Conditional Formatting, Highlight Cells Rules, Greater Than, type 500, choose Yellow Fill with Dark Yellow Text, and OK.",
      hints: ["Red already means late. A different meaning needs a different colour, so nobody mixes them up.", "Select I2 to I13. Conditional Formatting, Highlight Cells Rules, Greater Than. Type 500. In the box on the right choose Yellow Fill with Dark Yellow Text. OK."],
      didIt: "I selected I2 to I13, chose Greater Than, typed 500, picked Yellow Fill with Dark Yellow Text and pressed OK.",
      done: "Yellow means over £500. Two colours, two meanings.",
      showMe: "excel.rb.condFmt",
      perform: [{ action: "conditionalFormat", arg: { range: "I2:I13", kind: "gt", a: "500", look: "yellowDark" } }],
      commit: "auto",
      check: cfStep(BIG_RULE),
    },
    {
      kind: "sim",
      id: "m7-colour-update",
      say: "Kent Flour Mills have rung: DN-40922, on row 9, was late after all. Change H9 to Late, and watch it turn red by itself.",
      hints: ["Click H9, on row 9 in the Status column. It says On time.", "Click H9, type Late with a capital L, and press Enter. The rule colours it red: you do not colour anything."],
      didIt: "I clicked H9, typed Late and pressed Enter. It turned red by itself.",
      done: "The rule did the colouring. Change it back and the red goes too.",
      showMe: "excel.row.9",
      perform: [{ action: "typeCell", arg: { cell: "H9", text: "Late" } }],
      commit: "auto",
      check: withRules(mathsStep({ path: LOG_PATH, start: LOG_OUT, formulas: [], values: [{ sheet: "November", addr: "H9", kind: "text", value: "Late", where: "H9 (the Status for DN-40922)" }] })),
    },
    {
      kind: "sim",
      id: "m7-colour-key",
      say: "Say what the colours mean, so nobody has to guess. In A15, under the list, type a key: Key: red means late, yellow means over £500.",
      hints: ["Some people cannot tell red from green, and nobody can read your mind: a key on the sheet says what each colour means.", "Click A15 and type Key: red means late, yellow means over £500. Then press Enter."],
      didIt: "I clicked A15 and typed Key: red means late, yellow means over £500.",
      done: "Colour, with its meaning written down. That is a sheet anyone can read.",
      showMe: "excel.row.15",
      perform: [{ action: "typeCell", arg: { cell: "A15", text: "Key: red means late, yellow means over £500" } }],
      commit: "auto",
      check: withRules(
        sentenceStep({
          path: LOG_PATH,
          sheet: "November",
          addr: "A15",
          start: LOG_OUT,
          allow: ["November!H9"],
          must: [
            { re: /\bred\b[^.,;]*\blate\b|\blate\b[^.,;]*\bred\b/i, need: "say that red means late" },
            { re: /\byellow\b[^.;]*500|500[^.;]*\byellow\b/i, need: "say that yellow means over £500" },
          ],
          example: "Key: red means late, yellow means over £500.",
        }),
      ),
    },
  ],
};

/* ── 3. One simple chart ───────────────────────────────────────────── */

const CHART: ChartWant = { path: SALES_PATH, sheet: S, range: "G1:H6", kind: "column", labels: "Days", numbers: "Sales", total: 7 };
const colLeft = (c: number) => [92, 90, 130, 72, 90, 20, 90, 96, 20, 170, 96].slice(0, c).reduce((a, b) => a + b, 0);
const MOVE_SAY = "Drag the chart by its edge so its top-left corner sits under the sales-by-day table, near G9.";
const MOVE = { box: { x0: colLeft(5) - 40, x1: colLeft(7) + 30, y0: 8 * 22 - 6 }, hide: [{ x0: 0, y0: 0, x1: colLeft(5), y1: 15 * 22 }, { x0: colLeft(6), y0: 0, x1: colLeft(8), y1: 7 * 22 }] };

export const CHART_DO: DoIt = {
  format: "One clear chart",
  intro: "Daniel wants to see last week's sales by day at a glance. One column chart of the right cells, a title that says what and when, and somewhere it hides nothing.",
  steps: [
    {
      kind: "sim",
      id: "m7-chart-insert",
      say: "Select the days and their sales, G1 to H6 (not the Total row). Then on the Insert tab, press the column chart button and choose Clustered Column.",
      hints: ["Press on G1 and drag to H6: the Day and Sales headings and the five days. Leave out row 7, the Total: it would tower over the days.", "Insert tab. In the Charts group, the button with upright bars is Insert Column or Bar Chart: open it and choose Clustered Column, the first picture."],
      didIt: "I selected G1 to H6, opened the Insert tab and chose Clustered Column.",
      done: "Five bars, one for each day. Friday stands out without reading a number.",
      seed: inExcel(SALES_PATH, SALES_FIXED),
      showMe: "excel.tab.insert",
      perform: [{ action: "insertChart", arg: { range: "G1:H6", kind: "column" } }],
      commit: "auto",
      check: chartStep(CHART),
    },
    {
      kind: "sim",
      id: "m7-chart-title",
      say: "Give the chart a title that says what it shows and when. Click the chart, click its title, and type: Sales by day, week of 23 November 2026. Press Enter.",
      hints: ["A title like Sales or Chart Title tells nobody which week it is. Say what the bars are, and when.", "Click the chart once to select it, then click the title at its top: it turns into a box to type in. Type Sales by day, week of 23 November 2026 and press Enter."],
      didIt: "I clicked the chart, clicked its title and typed Sales by day, week of 23 November 2026.",
      done: "Anyone can tell what it is and when, without asking you.",
      showMe: "excel.chart.chart1",
      perform: [{ action: "chartTitle", arg: { title: CHART_TITLE, via: "click" } }],
      commit: "auto",
      check: chartTitleStep({ ...CHART, what: /sales/i, whatSay: "Say it shows sales.", when: /23(rd)?\s*(nov|november)\b|23\/11/i, whenSay: "Say it is the week of 23 November.", example: CHART_TITLE }),
    },
    {
      kind: "sim",
      id: "m7-chart-move",
      say: MOVE_SAY,
      hints: ["Point at the chart's edge or an empty part of it: the pointer turns into a four-way arrow. Press and hold, drag, then let go.", "Drag it down and to the left until its top-left corner is near G9, under the Day and Sales table. Keep it off the numbers."],
      didIt: "I dragged the chart down under the sales-by-day table, with its corner at G9.",
      done: "Near the numbers it shows, and covering none of them.",
      showMe: "excel.chart.chart1",
      perform: [{ action: "moveChart", arg: { x: colLeft(6), y: 8 * 22 + 8 } }],
      commit: "auto",
      check: chartMoveStep(SALES_PATH, S, MOVE.box, MOVE.hide, MOVE_SAY),
    },
    {
      kind: "sim",
      id: "m7-chart-save",
      say: "Save the sheet with its chart: press Ctrl+S.",
      hints: ["Ctrl+S, or the small disk at the top left.", "The title bar changes to Saved."],
      didIt: "I pressed Ctrl+S. The sheet and its chart are saved.",
      done: "Saved, chart and all.",
      showMe: "excel.qat.save",
      perform: [{ action: "excelSave" }],
      commit: "auto",
      check: savedStep(
        (ctx) => {
          const c = chartTitleStep({ ...CHART, what: /sales/i, whatSay: "", when: /23(rd)?\s*(nov|november)\b|23\/11/i, whenSay: "", example: CHART_TITLE });
          const b = ctx.book?.(SALES_PATH);
          const ch = sheetOf(b, S)?.charts[0];
          if (!ch) return fail("There is no chart on the sheet. Press Ctrl+Z until it is back.");
          const r = c({ ...ctx, raw: [...(ctx.raw ?? []), { t: 0, type: "chartChanged", what: "title" }] });
          if (r.status !== "pass") return r;
          return ch.y >= MOVE.box.y0 ? pass() : fail(`The chart is back on top of the table. ${MOVE_SAY}`);
        },
        SALES_PATH,
        "the weekly sales",
      ),
    },
  ],
};

/* ── 4. Answering the question ─────────────────────────────────────── */

const DAY_COLS = { A: "the dates", B: "the days", C: "the customers", D: "the order numbers", E: "each order's value", G: "the days", H: "the day totals" };
const otherWeek = (f: { refs: { sheet?: string }[] }) => f.refs.some((r) => r.sheet === WEEK_BEFORE);
const WEEK_SAY = `That is the week before: the tab at the bottom says ${WEEK_BEFORE}. Daniel asked about last week, the week of 23 November, on this tab.`;
const Q_TOTAL: FormulaWant = {
  sheet: S,
  addr: "K2",
  where: "K2 (the total taken last week)",
  value: WEEK_TOTAL,
  as: "money",
  model: "=SUM(E2:E13)",
  also: ["=E15", "=H7", "=SUM(H2:H6)"],
  stays: "if an order is corrected, it must change too",
  slips: [
    { test: otherWeek, say: `${WEEK_SAY} Use =SUM(E2:E13), or point at the total in E15.` },
    { test: (f) => [...f.cells].some((c) => c === "E15" || c === "H7") && f.cells.size > 1, say: "That takes in the total as well as the orders, so it counts everything twice. Add up E2 to E13 (=SUM(E2:E13)), or just point at the total: =E15." },
  ],
};
const Q_BEST: FormulaWant = {
  sheet: S,
  addr: "K3",
  where: "K3 (the best day's takings)",
  value: BEST_DAY,
  as: "money",
  model: "=MAX(H2:H6)",
  fn: "MAX",
  range: "H2:H6",
  rows: { head: 1, total: 7, colWhat: DAY_COLS, last: "Friday", first: "Monday" },
  stays: "if a day's orders change, it must change too",
  slips: [
    { test: otherWeek, say: `${WEEK_SAY} The day totals for last week are in H2 to H6: =MAX(H2:H6).` },
    { test: (f) => f.top === "MAX" && !!f.firstRange && f.firstRange.range.c0 === 4, say: "That is the biggest single order, £512.00. Daniel asked about the best day: the day totals are in H2 to H6, so =MAX(H2:H6)." },
  ],
};
const Q_COUNT: FormulaWant = {
  sheet: S,
  addr: "K4",
  where: "K4 (how many orders were over £250)",
  value: OVER_250,
  model: '=COUNTIF(E2:E13,">250")',
  fn: "COUNTIF",
  range: "E2:E13",
  rows: { head: 1, total: 15, colWhat: DAY_COLS, last: "order 4512", first: "order 4501" },
  stays: "a new big order would not be counted",
  slips: [{ test: (f) => f.strings.some((x) => x.startsWith("<")), say: 'That counts the orders under £250. More than is the > sign: =COUNTIF(E2:E13,">250").' }],
};
const ANSWER_WANT = {
  path: SALES_PATH,
  sheet: S,
  addr: "J7",
  must: [
    { re: /1,?820\.75/, need: "give last week's total, £1,820.75" },
    { re: /\bfriday\b/i, need: "name the best day, Friday" },
  ],
  wrong: [
    { re: /1,?729\.6/, say: `£1,729.60 is the week before (the ${WEEK_BEFORE} tab). Daniel asked about last week: £1,820.75.` },
    { re: /\b(monday|tuesday|wednesday|thursday)\b[^.]*\bbest\b|\bbest\b[^.]*\b(monday|tuesday|wednesday|thursday)\b/i, say: "Check the day: Friday took the most, £723.68 (the tallest bar)." },
  ],
  near: { word: /\bfriday\b/, value: BEST_DAY, others: [WEEK_TOTAL], say: "Check the figure next to Friday: Friday took £723.68, as K3 shows. Use that figure, or leave it out." },
  example: ANSWER,
};

export const ANSWER_DO: DoIt = {
  format: "Answer the question asked",
  intro: "Daniel has three questions about last week's sales. Find each answer in the right column, on the right tab, as a formula so it stays right, then say it in one line.",
  steps: [
    {
      kind: "sim",
      id: "m7-answer-total",
      say: "Daniel: \"What did we take last week?\" In K2, beside the question, put a formula that gives last week's total: =SUM(E2:E13), or point at the total, =E15.",
      hints: ["Last week is this tab, Week of 23 Nov. The other tab is the week before. The total of the orders is already in E15.", "Click K2 and type =E15 (or =SUM(E2:E13)) and press Enter. It shows £1,820.75."],
      didIt: "I clicked K2, typed =SUM(E2:E13) and pressed Enter. It shows £1,820.75.",
      done: "£1,820.75, from this week's tab. And it stays right if an order changes.",
      seed: inExcel(SALES_PATH, SALES_QUESTIONS),
      showMe: "excel.col.K",
      perform: [{ action: "typeFormula", arg: { cell: "K2", parts: ["=SUM(", { drag: "E2:E13" }, ")"] } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: QUESTIONS_OUT, formulas: [Q_TOTAL] }),
    },
    {
      kind: "sim",
      id: "m7-answer-best",
      say: "\"How much did our best day take?\" In K3, find the biggest of the day totals, H2 to H6: =MAX(H2:H6).",
      hints: ["MAX finds the biggest number in a range. The question is about days, so use the day totals in H2 to H6, not the single orders in column E.", "Click K3 and type =MAX(H2:H6), then Enter. It shows £723.68: Friday, the tallest bar."],
      didIt: "I clicked K3, typed =MAX(H2:H6) and pressed Enter. It shows £723.68.",
      done: "£723.68: Friday. The right column for the question asked.",
      showMe: "excel.col.H",
      perform: [{ action: "typeFormula", arg: { cell: "K3", parts: ["=MAX(", { drag: "H2:H6" }, ")"] } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: QUESTIONS_OUT, formulas: [Q_BEST], allow: [`${S}!K2`] }),
    },
    {
      kind: "sim",
      id: "m7-answer-count",
      say: "\"How many orders were over £250?\" In K4, count the order values in E2 to E13 that are more than 250.",
      hints: ["COUNTIF counts the cells that match: where to look, then what to count in quote marks.", "Click K4 and type =COUNTIF(E2:E13,\">250\") and press Enter. It shows 2."],
      didIt: "I clicked K4, typed =COUNTIF(E2:E13,\">250\") and pressed Enter. It shows 2.",
      done: "2 orders over £250.",
      showMe: "excel.col.E",
      perform: [{ action: "typeFormula", arg: { cell: "K4", parts: ["=COUNTIF(", { drag: "E2:E13" }, ",\">250\")"] } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: QUESTIONS_OUT, formulas: [Q_COUNT], allow: [`${S}!K2`, `${S}!K3`] }),
    },
    {
      kind: "sim",
      id: "m7-answer-line",
      say: "Now say it the way you would to Daniel, in one line, in J7: the total first, with its number, then the best day. For example: Last week we took £1,820.75, and Friday was the best day with £723.68.",
      hints: ["Answer first, with the number. A number is what Daniel can act on; \"quite a lot\" is not.", "Click J7 and type Last week we took £1,820.75, and Friday was the best day with £723.68. Then press Enter."],
      didIt: `I clicked J7 and typed: ${ANSWER}`,
      done: "The answer, with its numbers, in one line. That is what goes in the email.",
      showMe: "excel.col.J",
      perform: [{ action: "typeCell", arg: { cell: "J7", text: ANSWER } }],
      commit: "auto",
      check: sentenceStep({ ...ANSWER_WANT, start: QUESTIONS_OUT, allow: [`${S}!K2`, `${S}!K3`, `${S}!K4`] }),
    },
  ],
};

/* ── 5. Sending the answer in an email ─────────────────────────────── */

const SIG = "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400";
const NOW = Date.now();
export const DANIEL_ASKS = msg({
  id: "m7-daniel-sales",
  from: MAIL_PEOPLE.daniel,
  subject: "Last week's sales",
  time: NOW - 9 * 60_000,
  body: `Hi Jordan,\n\nKent Bakery have just rung: their Friday order, 4511, was £521.00, not £512.00. They added a box at the last minute.\n\nCould you put that right in the weekly sales sheet, then let me know what we took last week and which was the best day? One line is fine. Please attach the sheet.\n\nThanks,\nDaniel\n\n${SIG}`,
});
export const DANIEL_THANKS: ReplyRule = {
  id: "r-m7-daniel-sales",
  when: { to: ADDR.daniel, attachment: "Weekly sales" },
  delayMs: 6000,
  once: false,
  reply: { id: "r-m7-daniel-sales-reply", from: MAIL_PEOPLE.daniel, body: "Thanks Jordan, that's exactly what I needed. Good to see Friday so strong.\n\nDaniel\n\n" + SIG },
};

const FIX_4511: Want = { sheet: S, addr: "E12", kind: "number", value: LATE_FIX, where: "E12 (the Value of order 4511)" };
const NEW_ANSWER = `Last week we took £1,829.75, and Friday was the best day with £${BEST_DAY_FIXED.toFixed(2)}.`;
const NEW_TOTAL = /1,?829\.75/;
const OLD_TOTAL = /1,?820\.75/;

/** Why the sheet on disk is not the corrected, answered one, or null. */
export function salesDiskWrong(disk: { sheets: { name: string; cells: Record<string, { value: unknown }> }[] } | null): string | null {
  if (!disk) return "the sheet is not in Documents > Sales.";
  const sh = disk.sheets.find((x) => x.name === S);
  const v = Number(sh?.cells.E12?.value ?? 0);
  if (v !== LATE_FIX) return `order 4511, in E12, still says £${v.toFixed(2)}, not £521.00.`;
  const j7 = String(sh?.cells.J7?.value ?? "");
  if (!NEW_TOTAL.test(j7)) return "the answer in J7 still gives the old total.";
  return null;
}

/** The reply to Daniel: judged once it goes, and kept back at Send while it is wrong. */
const REPLY_DANIEL: AnswerMail = {
  path: SALES_PATH,
  spec: {
    mode: "reply",
    source: { id: "m7-daniel-sales", desc: "Daniel's email, Last week's sales", sender: ADDR.daniel },
    want: { to: [ADDR.daniel] },
    attach: { base: "Weekly sales 23-11-2026", where: "Documents > Sales" },
    body: {
      says: [
        { re: NEW_TOTAL, need: "give last week's total, £1,829.75" },
        { re: /\bfriday\b/i, need: "say Friday was the best day" },
      ],
      example: `Hi Daniel, ${NEW_ANSWER}`,
    },
  },
  diskWrong: (d) => salesDiskWrong(d as never),
  figure: NEW_TOTAL,
  figureSay: "the total, £1,829.75,",
  stale: {
    re: OLD_TOTAL,
    say: "That gives £1,820.75, last week's total before Kent Bakery's correction. With order 4511 at £521.00 it is £1,829.75: send the new figure.",
    heldSay: "That gives £1,820.75, last week's total before Kent Bakery's correction. With order 4511 at £521.00 it is £1,829.75: change the figure in your reply, then press Send.",
  },
  /* the week's total, the corrected order and its number may sit on Friday's line too */
  near: { word: /\bfriday\b/, value: BEST_DAY_FIXED, others: [WEEK_TOTAL_FIXED, LATE_FIX, 4511], say: `Check the figure next to Friday: with order 4511 at £521.00, Friday took £${BEST_DAY_FIXED.toFixed(2)}, as K3 now shows. Use that figure in your reply, or leave it out.` },
};

export const SEND_DO: DoIt = {
  format: "Send the answer",
  intro: "Daniel has emailed: one order has changed, and he wants the answer, and the sheet, by email. Put the number right, check your answer still is, then reply with the answer in the first line.",
  steps: [
    {
      kind: "sim",
      id: "m7-send-read",
      say: "Daniel has emailed you. In Outlook, open his email, Last week's sales, and read what he asks for.",
      hints: ["Outlook is already open. His email is at the top of the Inbox, in bold because it is unread.", "Click Daniel Okafor's email, Last week's sales, in the list. It opens on the right: read it for what he wants, and by when."],
      didIt: "I clicked Daniel's email, Last week's sales, and it opened in the reading pane.",
      done: "Two things to do: put order 4511 right, then reply with the answer and the sheet.",
      seed: inExcel(SALES_PATH, SALES_ANSWERED, { messages: [DANIEL_ASKS], rules: [DANIEL_THANKS] }, ["outlook"]),
      showMe: "outlook.msg.m7-daniel-sales",
      perform: [{ action: "openMail", arg: "m7-daniel-sales" }],
      commit: "auto",
      check: openMailStep("m7-daniel-sales", "Daniel's email, Last week's sales"),
    },
    {
      kind: "sim",
      id: "m7-send-fix",
      say: "Go to Excel (click it on the taskbar) and put Kent Bakery's Friday order right: E12, order 4511, is £521.00, not £512.00.",
      hints: ["Excel is the green icon on the taskbar at the bottom. Order 4511 is on row 12.", "Click E12, type 521 and press Enter. The totals in E15, H6 and K2 change by themselves."],
      didIt: "I clicked Excel on the taskbar, clicked E12, typed 521 and pressed Enter.",
      done: "Every formula followed: the week is now £1,829.75. But look at J7: typed words do not change by themselves.",
      showMe: "taskbar.excel",
      perform: [{ action: "typeCell", arg: { cell: "E12", text: "521" } }],
      commit: "auto",
      check: mathsStep({ path: SALES_PATH, start: ANSWERED_OUT, formulas: [], values: [FIX_4511], keep: [TOTAL_KEPT] }),
    },
    {
      kind: "sim",
      id: "m7-send-line",
      say: "Your answer in J7 still says the old total, because typed words never update. Change it to the new figures: £1,829.75, with Friday the best day at £732.68.",
      hints: ["Read K2 and K3: the formulas there have already changed. Your typed line in J7 has not.", `Click J7 and type ${NEW_ANSWER} Then press Enter.`],
      didIt: `I clicked J7 and typed: ${NEW_ANSWER}`,
      done: "Formulas update themselves; words you type do not. Always reread a typed answer after a change.",
      showMe: "excel.col.J",
      perform: [{ action: "typeCell", arg: { cell: "J7", text: NEW_ANSWER } }],
      commit: "auto",
      check: sentenceStep({
        path: SALES_PATH,
        sheet: S,
        addr: "J7",
        start: ANSWERED_OUT,
        allow: [`${S}!E12`],
        must: [
          { re: NEW_TOTAL, need: "give the new total, £1,829.75" },
          { re: /\bfriday\b/i, need: "name the best day, Friday" },
        ],
        wrong: [{ re: OLD_TOTAL, say: "That still has the old total, £1,820.75. With order 4511 at £521.00 the week is £1,829.75: change the number in your line." }],
        near: { word: /\bfriday\b/, value: BEST_DAY_FIXED, others: [WEEK_TOTAL_FIXED], say: `Check the figure next to Friday: with order 4511 at £521.00, Friday took £${BEST_DAY_FIXED.toFixed(2)}, as K3 now shows. Use that figure, or leave it out.` },
        example: NEW_ANSWER,
      }),
    },
    {
      kind: "sim",
      id: "m7-send-reply",
      say: "Save the sheet (Ctrl+S). Then in Outlook, Reply to Daniel's email: put the answer in the first line after Hi Daniel, attach Weekly sales 23-11-2026 from Documents > Sales, and Send.",
      hints: ["Save first: the email takes the copy on disk, not what is on your screen. Then Reply (not New mail), so your answer stays with his question.", "In the reply: Hi Daniel, then your one line with £1,829.75 and Friday. Attach file, Browse this computer, Documents, Sales, Weekly sales 23-11-2026, Open. Then Send."],
      didIt: `I pressed Ctrl+S in Excel, then in Outlook pressed Reply on Daniel's email, wrote the answer first, attached Weekly sales 23-11-2026 from Documents > Sales and pressed Send.`,
      done: "Answered, with the number first and the saved sheet attached. Watch the inbox: Daniel may write back.",
      showMe: "taskbar.outlook",
      perform: [
        { action: "excelSave" },
        { action: "openOutlook" },
        { action: "openMail", arg: "m7-daniel-sales" },
        { action: "reply", arg: "m7-daniel-sales" },
        { action: "typeBody", arg: `Hi Daniel,\n${NEW_ANSWER}\nThe updated sheet is attached, with order 4511 corrected.\nThanks,\nJordan` },
        { action: "attachFile", arg: SALES_PATH },
        { action: "sendMail" },
      ],
      commit: "auto",
      check: answerMailStep(REPLY_DANIEL),
      holdSend: answerMailHold(REPLY_DANIEL),
    },
  ],
};

/** Every Module 7 step, for the tests. */
export const M7_DO = [WRONG_DO, COLOUR_DO, CHART_DO, ANSWER_DO, SEND_DO];
export const M7_SIM_STEPS: SimStep[] = M7_DO.flatMap((d) => d.steps.filter((s): s is SimStep => s.kind === "sim"));
