"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { SheetFigure, SheetSpot, sheetParts, type SheetSetup } from "./xlFigures";
import { COUNTIF_DO, FILL_DO, FIRST_DO, SUMS_DO, VAT_DO } from "./m6Steps";

/* Module 6, v2: Making it do the maths. A first formula by clicking the
 * cells, SUM, AVERAGE and COUNT, VAT and a percentage, COUNTIF, and copying
 * a formula down with one cell fixed by $, all done for real in the
 * practice Excel on Northfield's own sheets: today's deliveries from Module
 * 5, November's orders, the delivery log and an invoice. Wording carries
 * over the good parts of v1 (lessons/m6.tsx). Welcome facts checked at
 * source on 3 December 2026: "Survey of Adult Skills 2023 (PIAAC): National
 * Report for England", Department for Education, GOV.UK, published 10
 * December 2024: "For numeracy, 21% of adults in England were classified as
 * low performers, compared with 25% across the OECD" (Level 1 or below);
 * "an estimate of 8.5 million working-age adults in England with low basic
 * skills in 2023 (that is low proficiency in literacy, low proficiency in
 * numeracy, or both)". */

/* ── the pictures ──────────────────────────────────────────────────── */

const BLUE = "#2A6FDB";
const ORANGE = "#D83B01";

/* Today's delivery sheet, scrolled to show Supplier to Number missing. */
const FIRST: SheetSetup = {
  file: "Deliveries 30-11-2026.xlsx",
  sheets: ["Deliveries"],
  col0: 2,
  grid: [
    ["Supplier", "Item", "Number expected", "Number received", "Number missing"],
    ["Kent Flour Mills", "Plain flour 25kg", 40, 40, null],
    ["Harlow Packaging", "Pallet wrap", 12, 10, 2],
    ["Brightwater Cups", "Paper cups 8oz", 30, 30, null],
    ["Ashby Foods", "Tinned tomatoes", 24, 24, null],
  ],
  widths: [124, 118, 112, 112, 110],
  sel: [2, 4],
  formula: "=E3-F3",
  refs: [
    { at: [2, 2, 2, 2], color: BLUE },
    { at: [2, 3, 2, 3], color: ORANGE },
  ],
};
const FIRST_PARTS = sheetParts(FIRST, [
  ["formulabar", { name: "The formula", what: "=E3-F3 is what is really in G3. The = at the start tells Excel to work it out." }],
  ["refs", { name: "The cells it uses", what: "E3 and F3, boxed in colour while you type or read the formula: 12 expected, 10 received." }],
  ["cell", { name: "The answer", what: "G3 shows 2, the answer, worked out by Excel. Change E3 or F3 and it changes too." }],
]);

/* November's orders, scrolled to show Customer to Total. */
const TIMES: SheetSetup = {
  file: "Orders November.xlsx",
  sheets: ["Orders"],
  col0: 2,
  grid: [
    ["Customer", "Item", "Qty", "Unit price", "Total"],
    ["Harlow Foods", "Pallet wrap 400mm", 12, "£4.50", "£54.00"],
    ["Bright Cafe", "Paper cups 8oz", 6, "£18.00", null],
    ["Kent Bakery", "Paper bags small", 20, "£14.20", null],
    ["Oak Street Deli", "Napkins", 9, "£3.33", null],
  ],
  widths: [130, 150, 56, 90, 92],
  sel: [1, 4],
  formula: "=E2*F2",
  refs: [
    { at: [1, 2, 1, 2], color: BLUE },
    { at: [1, 3, 1, 3], color: ORANGE },
  ],
};
const TIMES_PARTS = sheetParts(TIMES, [
  ["formulabar", { name: "A times formula", what: "=E2*F2: the quantity times the unit price. The star * means times." }],
  ["refs", { name: "Qty and Unit price", what: "12 and £4.50, the cells the formula points at." }],
  ["cell", { name: "The total", what: "£54.00, worked out by Excel." }],
]);

/* The delivery log, top row frozen, scrolled down to the totals. */
const LOG_ROWS: (string | number | null)[][] = [
  ["Number expected", "Number received", "Number missing", "Status", "Value"],
  [150, 150, 0, "Late", "£337.50"],
  [20, 17, 3, "On time", "£310.00"],
  [10, 10, 0, "On time", "£480.00"],
  [30, 26, 4, "Late", "£540.00"],
];
const sumsSheet = (sel: number, formula: string, rows: (string | number | null)[][]): SheetSetup => ({
  file: "Delivery log.xlsx",
  sheets: ["November"],
  col0: 4,
  rowNums: [1, 10, 11, 12, 13, 14, 15, 16],
  frozen: true,
  grid: [...LOG_ROWS, ...rows],
  widths: [118, 118, 112, 96, 96],
  sel: [sel, 4],
  formula,
  refs: [{ at: [1, 4, 4, 4], color: BLUE }],
});
const SUMS = sumsSheet(5, "=SUM(I2:I13)", [[null, null, null, "Total", "£5,550.50"]]);
const SUMS_PARTS = sheetParts(SUMS, [
  ["autosum", { name: "AutoSum", what: "On the Home tab. Click under a list of numbers and press it: Excel writes the SUM for you." }],
  ["formulabar", { name: "The SUM", what: "=SUM(I2:I13): add up every number from I2 down to I13. The colon means down to." }],
  ["refs", { name: "The range", what: "I2 to I13, the twelve deliveries' values. The list runs from row 2; this sheet is scrolled down." }],
  ["cell", { name: "The total", what: "I14 shows £5,550.50, the whole month." }],
]);
const AVG = sumsSheet(6, "=AVERAGE(I2:I13)", [
  [null, null, null, "Total", "£5,550.50"],
  [null, null, null, "Average", "£462.54"],
]);
const AVG_PARTS = sheetParts(AVG, [
  ["formulabar", { name: "AVERAGE", what: "=AVERAGE(I2:I13): adds them up and divides by how many there are." }],
  ["refs", { name: "The same range", what: "I2 to I13 again. Not I14: the total is not a delivery." }],
  ["cell", { name: "The average", what: "£462.54: an average delivery." }],
]);
const COUNT = sumsSheet(7, "=COUNT(I2:I13)", [
  [null, null, null, "Total", "£5,550.50"],
  [null, null, null, "Average", "£462.54"],
  [null, null, null, "Deliveries", 12],
]);
const COUNT_PARTS = sheetParts(COUNT, [
  ["formulabar", { name: "COUNT", what: "=COUNT(I2:I13): how many of these cells hold a number." }],
  ["cell", { name: "How many", what: "12 deliveries." }],
]);

/* Bright Cafe's invoice. */
const INV_GRID: (string | number | null)[][] = [
  ["Item", "Qty", "Unit price", "Net"],
  ["Paper cups 8oz (case of 500)", 6, "£18.00", "£108.00"],
  ["Lids 8oz (case of 500)", 6, "£11.40", "£68.40"],
  [],
  [null, null, "Net", "£176.40"],
  [null, null, "VAT at 20%", "£35.28"],
  [null, null, "Total with VAT", "£211.68"],
];
const VAT_SHEET: SheetSetup = { file: "Invoice 4473 Bright Cafe.xlsx", sheets: ["Invoice"], grid: INV_GRID, widths: [214, 56, 120, 104], sel: [5, 3], formula: "=D5*20%", refs: [{ at: [4, 3, 4, 3], color: BLUE }] };
const VAT_PARTS = sheetParts(VAT_SHEET, [
  ["formulabar", { name: "The VAT", what: "=D5*20%: the Net times 20%. (=D5*0.2 is the same.)" }],
  ["refs", { name: "The Net", what: "D5, the price before VAT: £176.40." }],
  ["cell", { name: "The answer", what: "D6 shows £35.28, the VAT." }],
]);
const TOTAL_SHEET: SheetSetup = { ...VAT_SHEET, sel: [6, 3], formula: "=D5+D6", refs: [{ at: [4, 3, 4, 3], color: BLUE }, { at: [5, 3, 5, 3], color: ORANGE }] };
const TOTAL_PARTS = sheetParts(TOTAL_SHEET, [
  ["formulabar", { name: "Net plus VAT", what: "=D5+D6: what the customer pays." }],
  ["cell", { name: "Total with VAT", what: "£211.68." }],
]);
const PCT: SheetSetup = { ...FIRST, grid: [["Supplier", "Item", "Number expected", "Number received", "Percent received"], ["Kent Flour Mills", "Plain flour 25kg", 40, 40, null], ["Harlow Packaging", "Pallet wrap", 12, 10, "83%"], ["Brightwater Cups", "Paper cups 8oz", 30, 30, null], ["Ashby Foods", "Tinned tomatoes", 24, 24, null]], formula: "=F3/E3", refs: [{ at: [2, 3, 2, 3], color: BLUE }, { at: [2, 2, 2, 2], color: ORANGE }] };
const PCT_PARTS = sheetParts(PCT, [
  ["formulabar", { name: "Part divided by whole", what: "=F3/E3: what arrived (10) divided by what was ordered (12)." }],
  ["percent", { name: "Percent Style", what: "The % button on the Home tab shows 0.83 as 83%." }],
  ["cell", { name: "The share", what: "83% of the order arrived." }],
]);

/* The delivery log with a COUNTIF under the Status column. */
const CIF: SheetSetup = {
  file: "Delivery log.xlsx",
  sheets: ["November"],
  col0: 4,
  rowNums: [1, 10, 11, 12, 13, 14, 15, 16],
  frozen: true,
  grid: [...LOG_ROWS, [], [null, null, "Late", 4, null]],
  widths: [118, 118, 112, 96, 96],
  sel: [6, 3],
  formula: '=COUNTIF(H2:H13,"Late")',
  refs: [{ at: [1, 3, 4, 3], color: BLUE }],
  tints: [
    [1, 3, "#FDE2E4"],
    [4, 3, "#FDE2E4"],
  ],
};
const CIF_PARTS = sheetParts(CIF, [
  ["formulabar", { name: "COUNTIF", what: "=COUNTIF(H2:H13,\"Late\"): look in H2 to H13, count the cells that say Late." }],
  ["refs", { name: "Where it looks", what: "The Status column, H2 to H13. The shaded cells say Late." }],
  ["cell", { name: "The count", what: "H15 shows 4: four late deliveries in November." }],
]);

/* November's orders, scrolled to show Qty to the VAT rate. */
const FILL_GRID: (string | number | null)[][] = [
  ["Qty", "Unit price", "Total", "VAT", "Total with VAT", null, "VAT rate", "20%"],
  [12, "£4.50", "£54.00", "£10.80", "£64.80"],
  [6, "£18.00", "£108.00", "£21.60", "£129.60"],
  [20, "£14.20", "£284.00", "£56.80", "£340.80"],
  [9, "£3.33", "£29.97", "£5.99", "£35.96"],
  [5, "£6.50", "£32.50", "£6.50", "£39.00"],
  [38, "£1.80", "£68.40", "£13.68", "£82.08"],
  [16, "£10.50", "£168.00", "£33.60", "£201.60"],
];
const FILL: SheetSetup = { file: "Orders November.xlsx", sheets: ["Orders"], col0: 4, grid: FILL_GRID, widths: [54, 84, 90, 84, 112, 20, 72, 56], sel: [2, 2], formula: "=E3*F3", refs: [{ at: [2, 0, 2, 0], color: BLUE }, { at: [2, 1, 2, 1], color: ORANGE }] };
const FILL_PARTS = sheetParts(FILL, [
  ["formulabar", { name: "Copied down", what: "G3 says =E3*F3. It was copied from G2 (=E2*F2) and the row numbers moved with it." }],
  ["column", { name: "One formula, every row", what: "Column G: each row works out its own total." }],
  ["cell", { name: "The fill handle", what: "The small square at the corner of the selected cell. Drag it down, or double-click it, to copy the formula." }],
]);
const DOLLAR: SheetSetup = { ...FILL, sel: [2, 3], formula: "=G3*$L$1", refs: [{ at: [2, 2, 2, 2], color: BLUE }, { at: [0, 7, 0, 7], color: ORANGE }] };
const DOLLAR_PARTS = sheetParts(DOLLAR, [
  ["formulabar", { name: "A fixed cell", what: "=G3*$L$1: G3 moved down with the copy; $L$1 did not, because of its $ signs." }],
  ["refs", { name: "The VAT rate", what: "L1, 20%, kept in one place. Every row's VAT uses it." }],
  ["cell", { name: "This row's VAT", what: "H3: £21.60." }],
]);

/* Spots for the quick checks. */
const HOME_SPOT: SheetSetup = { ...SUMS, refs: undefined };

const m6: ModuleDefV2 = {
  id: "m6",
  number: 6,
  part: 2,
  partLabel: "Part 2: Spreadsheets",
  title: "Making it do the maths",

  welcome: {
    tag: "Let Excel add up, average, count and work out VAT for you, with formulas that stay right when the numbers change.",
    hero: { open: ["excel:Documents/Timesheets/Overtime November.xlsx"], caption: "A practice copy of Excel on Windows 11, open on November's overtime sheet, where every pay figure is a formula. Everyone in it is pretend." },
    primer: {
      term: "A formula",
      what: "A formula is a sum you ask Excel to do. You type = in a cell, then point at the cells to work with, and Excel shows the answer. If one of those cells changes, the answer changes by itself, so it is always right.",
      key: "=",
      example: "In the Total cell you type =, click the quantity, type *, click the price and press Enter. The cell shows £54.00.",
      returns: "Next week the customer orders 14, not 12. You change the 12, and the total says £63.00 straight away, without anyone doing the sum again.",
    },
    outcomes: ["Write a formula by clicking the cells, never typing the answer", "Add up, average and count a list with SUM, AVERAGE and COUNT", "Add VAT and work out what share of an order arrived", "Count what matches with COUNTIF, and copy a formula down a whole list"],
    tools: [
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "Where Northfield keeps its orders, deliveries and invoices. Here it does the sums for you.", here: true },
      { name: "The keyboard", color: BRAND.keyboard, glyph: "keyboard", blurb: "= starts every formula. + - * / are add, take away, times and divide. F4 puts in the $ signs." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Documents, then Orders, Deliveries or Invoices: where each sheet lives." },
    ],
    why: "Office work is full of small sums: a total for an invoice, the VAT on it, how many deliveries were late, what share of an order arrived. Done on a calculator they are slow, and the answer goes wrong the moment a number changes. Done as a formula, Excel works them out in an instant and keeps them right for good. Being the person who sets that up, and checks it, is a real part of an office job.",
    whyPunch: "Point at the cells. Let Excel do the sum. It stays right.",
    clipping: {
      kicker: "From the research",
      fact: "About one in five adults in England have low numeracy skills.",
      detail: "For numeracy, 21% of adults in England were classed as low performers (Level 1 or below) in the international Survey of Adult Skills, compared with 25% across the OECD.",
      source: "Survey of Adult Skills 2023 (PIAAC): National Report for England, Department for Education, published 10 December 2024.",
    },
    now: {
      stat: "8.5 million",
      label: "working-age adults in England have low basic skills in reading, maths or both.",
      body: "Being comfortable with numbers at work is a skill people can learn, and Excel does the hard part. In this module you learn to set the sums up and check them, which is what employers want.",
      source: "Survey of Adult Skills 2023 (PIAAC): National Report for England, Department for Education, published 10 December 2024.",
    },
    jobs: ["Office administrator", "Accounts assistant", "Purchasing assistant", "Sales administrator", "Payroll assistant", "Warehouse office clerk", "Finance administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Priya Shah", role: "Accounts" },
    today: "Priya in Accounts is snowed under. Today you work out the missing rolls on today's deliveries, total November's delivery log, finish Bright Cafe's invoice with its VAT, count the late deliveries, and fill in every total on November's orders.",
    note: "Hi Jordan! I've been doing these sums on a calculator and typing the answers in. Then a number changes and they're all wrong. Could you set them up as formulas, so Excel keeps them right? I'll check them with you as you go.",
    where: "Your desk PC",
    using: "Excel on Windows 11",
  },

  glossary: [
    { term: "formula", definition: "A sum you ask Excel to do. It always starts with =.", example: "=E3-F3 works out Number expected take away Number received." },
    { term: "function", definition: "A ready-made sum with a name, used inside a formula.", example: "SUM, AVERAGE, COUNT and COUNTIF are functions." },
    { term: "range", definition: "A block of cells, written first cell, colon, last cell.", example: "I2:I13 means every cell from I2 down to I13." },
    { term: "AutoSum", definition: "The Σ button on the Home tab: it writes a SUM of the numbers above for you.", example: "Click I14, press AutoSum: =SUM(I2:I13)." },
    { term: "average", definition: "All the numbers added up, divided by how many there are.", example: "£5,550.50 over 12 deliveries is £462.54 each." },
    { term: "VAT", definition: "Value Added Tax: 20% added to the price of most things a business sells.", example: "VAT on £176.40 is £35.28." },
    { term: "net", definition: "A price before VAT.", example: "Net £176.40, VAT £35.28, total £211.68." },
    { term: "percentage", definition: "A share out of 100.", example: "10 rolls out of 12 is 83%." },
    { term: "COUNTIF", definition: "Counts the cells in a range that match what you ask for.", example: "=COUNTIF(H2:H13,\"Late\") counts the late deliveries." },
    { term: "fill handle", definition: "The small square at the bottom-right corner of the selected cell. Drag it to copy a formula down.", example: "Drag G2's fill handle down to G11." },
    { term: "$", definition: "In a formula, a $ before a column letter or row number stops it moving when the formula is copied.", example: "$L$1 always means L1, the VAT rate." },
    { term: "F4", definition: "While typing a formula, F4 puts $ signs round the cell you just clicked.", example: "Click L1, press F4: $L$1." },
  ],

  lessons: [
    {
      id: "m6l1",
      title: "Your first formula",
      short: "First formula",
      minutes: 10,
      learn: [
        {
          h: "Here is a formula at work",
          body: ["This is today's delivery sheet. The selected cell, G3, shows 2 (3). But the formula bar (1) shows what is really in it: =E3-F3, a formula.", "It tells Excel: take F3 away from E3 (2), and show the answer. Every part is numbered, with an arrow to it."],
          figure: <SheetFigure s={FIRST} parts={FIRST_PARTS} label="A formula and its answer" caption="This is today's delivery sheet, scrolled to the right." />,
        },
        {
          h: "Every formula starts with =",
          body: ["Type = in a cell first. That tells Excel what follows is a sum to work out, not words to keep.", "Without the =, E3-F3 is just text: Excel shows it as it is and works nothing out."],
          good: [{ text: "=E3-F3", note: "Shows 2." }],
          bad: [{ text: "E3-F3", note: "No =, so it stays as words." }],
        },
        {
          h: "Click the cells, never type the numbers",
          body: ["After the =, click the cells you want instead of typing their numbers. Each one goes into the formula by name, boxed in its own colour (2).", "Then if F3 changes, G3 changes too. A typed 2 would stay 2, and be wrong."],
          figure: <SheetFigure s={FIRST} parts={FIRST_PARTS} focus={["refs", "formulabar"]} label="The cells a formula uses" />,
          good: [{ text: "=E3-F3", note: "Points at the cells." }],
          bad: [{ text: "=12-10", note: "The numbers typed in: it will not follow a change." }, { text: "2", note: "The answer typed in: right today, wrong tomorrow." }],
        },
        {
          h: "Add, take away, times, divide",
          body: ["The keys for sums: + adds, - takes away, * times, / divides. The star * is Shift and 8; Excel does not understand an x.", "Here, =E2*F2 works out an order's total: the quantity times the unit price (1)."],
          figure: <SheetFigure s={TIMES} parts={TIMES_PARTS} label="A times formula" caption="This is November's orders, scrolled to the right." />,
          tip: "Excel does times and divide before plus and minus, as in school maths. Put brackets round a part to do it first: =(E3-F3)/E3.",
        },
      ],
      doIt: FIRST_DO,
      check: [
        {
          kind: "choice",
          q: "What does every formula start with?",
          options: [
            { text: "=", correct: true, why: "The equals sign tells Excel to work it out." },
            { text: "+", why: "A plus adds, inside a formula. It does not start one." },
            { text: "#", why: "A # shows an error, like #NAME?." },
          ],
        },
        {
          kind: "choice",
          q: "Why write =E3-F3 rather than typing the answer, 2?",
          options: [
            { text: "It changes by itself when E3 or F3 changes", correct: true, why: "A formula stays right; a typed answer goes out of date." },
            { text: "It looks more professional", why: "It is not about looks: typed answers go wrong." },
            { text: "Excel cannot show plain numbers", why: "It can. The trouble is a typed answer never updates." },
          ],
        },
        {
          kind: "spot",
          q: "Where can you see the formula behind the answer in G3?",
          picture: (p) => <SheetSpot {...p} s={FIRST} spots={["formulabar", "cell", "namebox"]} />,
          spots: [
            { id: "formulabar", label: "the formula bar", correct: true, why: "It shows what is really in the cell: =E3-F3." },
            { id: "cell", label: "the cell itself", why: "The cell shows the answer, 2. Try another." },
            { id: "namebox", label: "the Name Box", why: "That shows the cell's name, G3. Try another." },
          ],
        },
      ],
    },
    {
      id: "m6l2",
      title: "SUM, AVERAGE and COUNT",
      short: "SUM and friends",
      minutes: 12,
      learn: [
        {
          h: "A total at the bottom of a list",
          body: ["This is November's delivery log, scrolled down to the end. I14 shows the total value (4). The formula bar (2) shows how: =SUM(I2:I13).", "AutoSum (1), on the Home tab, wrote it. I2 to I13 (3) is the range it adds up."],
          figure: <SheetFigure s={SUMS} parts={SUMS_PARTS} label="A SUM" caption="This is November's delivery log, with the heading row frozen and the list scrolled down." />,
        },
        {
          h: "SUM adds up a range",
          body: ["=SUM(I2:I13) adds every number from I2 down to I13. The colon means down to, so you do not name every cell.", "AutoSum writes it for you: click under the numbers and press AutoSum. Always check the range it picked before you press Enter."],
          figure: <SheetFigure s={SUMS} parts={SUMS_PARTS} focus={["autosum", "refs"]} label="AutoSum and its range" />,
          good: [{ text: "=SUM(I2:I13)" }],
          bad: [{ text: "=I2+I3+I4+I5+I6+...", note: "It works, but it is slow, and easy to miss a cell." }, { text: "=SUM(I2:I12)", note: "One row short: the last delivery is left out." }],
        },
        {
          h: "AVERAGE finds the typical one",
          body: ["=AVERAGE(I2:I13) adds them up and divides by how many there are. Managers ask for it all the time: the average delivery, the average order.", "Keep the total out of the range (2): it is not a delivery. AutoSum's Average reaches up to the total, so change its range before you press Enter."],
          figure: <SheetFigure s={AVG} parts={AVG_PARTS} label="AVERAGE" />,
          bad: [{ text: "=AVERAGE(I2:I14)", note: "Takes in the total in I14: the answer is far too big." }],
        },
        {
          h: "COUNT counts the numbers",
          body: ["=COUNT(I2:I13) counts how many cells hold a number (2): here, how many deliveries.", "COUNT leaves out words and empty cells. To count cells with words in, use COUNTA."],
          figure: <SheetFigure s={COUNT} parts={COUNT_PARTS} label="COUNT" />,
          tip: "The status bar at the bottom of Excel shows the Sum, Average and Count of whatever you select. Handy for a quick check.",
        },
      ],
      doIt: SUMS_DO,
      check: [
        {
          kind: "choice",
          q: "What does I2:I13 mean in a formula?",
          options: [
            { text: "Every cell from I2 down to I13", correct: true, why: "The colon means down to: the whole range." },
            { text: "Just I2 and I13", why: "That would be I2,I13, with a comma." },
            { text: "I2 divided by I13", why: "Divide is a slash, /." },
          ],
        },
        {
          kind: "spot",
          q: "Which button writes a SUM for you?",
          picture: (p) => <SheetSpot {...p} s={HOME_SPOT} spots={["autosum", "condFmt", "formulabar"]} />,
          spots: [
            { id: "autosum", label: "AutoSum", correct: true, why: "AutoSum writes =SUM( ) round the numbers above." },
            { id: "condFmt", label: "Conditional Formatting", why: "That colours cells. Try another." },
            { id: "formulabar", label: "the formula bar", why: "You can type a SUM there, but it does not write one for you. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Daniel asks for the average delivery. Which formula?",
          options: [
            { text: "=AVERAGE(I2:I13)", correct: true, why: "AVERAGE adds and divides for you, over just the deliveries." },
            { text: "=SUM(I2:I13)", why: "That is the total, not the average." },
            { text: "=AVERAGE(I2:I14)", why: "I14 is the total: it would be averaged in as if it were a delivery." },
          ],
        },
      ],
    },
    {
      id: "m6l3",
      title: "Adding VAT and working out a percentage",
      short: "VAT and %",
      minutes: 11,
      learn: [
        {
          h: "VAT, worked out by a formula",
          body: ["This is an invoice for Bright Cafe. The Net (2), in D5, is the price before VAT. D6 shows the VAT (3), and the formula bar (1) shows how: =D5*20%.", "Below it, the Total with VAT is another formula: the Net plus the VAT."],
          figure: <SheetFigure s={VAT_SHEET} parts={VAT_PARTS} label="VAT at 20%" caption="This is an invoice for Bright Cafe." />,
        },
        {
          h: "VAT is 20% of the net",
          body: ["20% of a price is the price times 20%. Type the % sign: =D5*20%. Or times 0.2, which is the same: =D5*0.2.", "The total the customer pays is the net plus the VAT: =D5+D6."],
          figure: <SheetFigure s={TOTAL_SHEET} parts={TOTAL_PARTS} label="Total with VAT" />,
          good: [{ text: "=D5*20%", note: "The VAT." }, { text: "=D5+D6", note: "Net plus VAT." }],
          bad: [{ text: "=D5*20", note: "20 times the price, not 20% of it." }, { text: "=D5+20", note: "Adds £20, whatever the price." }],
        },
        {
          h: "What share arrived: a percentage",
          body: ["A share is the part divided by the whole. Harlow sent 10 rolls of the 12 ordered: =F3/E3 (1), what arrived divided by what was ordered.", "Excel shows 0.833333. Press the % button (2) on the Home tab and it shows 83% (3)."],
          figure: <SheetFigure s={PCT} parts={PCT_PARTS} label="A percentage" caption="This is today's delivery sheet, scrolled to the right." />,
          bad: [{ text: "=E3/F3", note: "Upside down: 120%, as if more arrived than was ordered." }, { text: "=F3/E3*100", note: "No need for *100: the % button does it." }],
        },
        {
          h: "Show it the way people read it",
          body: ["The % button shows a number as a percentage. The £ button (Accounting) shows it as money, with two decimal places.", "Only the look changes. The number underneath is the same, so every sum that uses it stays right."],
          tip: "Quick check: 20% of £100 is £20. If your VAT on £100 is not £20, look at the formula again.",
        },
      ],
      doIt: VAT_DO,
      check: [
        {
          kind: "choice",
          q: "The net price is £100. What is the total with VAT?",
          options: [
            { text: "£120", correct: true, why: "VAT is £20, so £100 plus £20." },
            { text: "£100.20", why: "VAT is 20%, not 20p." },
            { text: "£80", why: "VAT is added, not taken off." },
          ],
        },
        {
          kind: "choice",
          q: "Which formula works out the VAT on the net in D5?",
          options: [
            { text: "=D5*20%", correct: true, why: "20% of D5." },
            { text: "=D5+20", why: "That adds £20, whatever the price." },
            { text: "=D5*20", why: "That is 20 times the price." },
          ],
        },
        {
          kind: "choice",
          q: "12 rolls were ordered and 10 arrived. Which formula gives the share that arrived?",
          options: [
            { text: "=F3/E3, received divided by expected", correct: true, why: "The part divided by the whole: 83%." },
            { text: "=E3/F3, expected divided by received", why: "Upside down: that gives 120%." },
            { text: "=E3-F3", why: "That is how many are missing, 2, not a share." },
          ],
        },
      ],
    },
    {
      id: "m6l4",
      title: "Counting what matches: COUNTIF",
      short: "COUNTIF",
      minutes: 10,
      learn: [
        {
          h: "Counting what matches",
          body: ["This is the delivery log again, scrolled down. H15 shows 4 (3). The formula bar (1) shows how: =COUNTIF(H2:H13,\"Late\").", "COUNTIF looks down the Status column (2) and counts every cell that says Late."],
          figure: <SheetFigure s={CIF} parts={CIF_PARTS} label="A COUNTIF" caption="This is November's delivery log, with the heading row frozen and the list scrolled down." />,
        },
        {
          h: "Where to look, then what to count",
          body: ["COUNTIF needs two things in its brackets: where to look, a comma, then what to count, in quote marks.", "The words in the quote marks must match the cells: \"Late\", not \"late \" with a space after it. Capitals do not matter to COUNTIF; spaces and spelling do."],
          figure: <SheetFigure s={CIF} parts={CIF_PARTS} focus={["formulabar", "refs"]} label="Where to look, what to count" />,
          good: [{ text: "=COUNTIF(H2:H13,\"Late\")" }],
          bad: [{ text: "=COUNTIF(H2:H13,Late)", note: "No quote marks: Excel does not know Late is a word to look for." }, { text: "=COUNTIF(H2:H13,\"Lte\")", note: "A spelling slip: it finds nothing." }],
        },
        {
          h: "Count by a number, too",
          body: ["Put a comparison in the quote marks to count numbers over or under something.", "\">500\" means more than 500. \"<10\" means fewer than 10."],
          good: [{ text: "=COUNTIF(I2:I13,\">500\")", note: "Deliveries worth more than £500." }],
        },
        {
          h: "It keeps up by itself",
          body: ["Change a delivery from On time to Late, and the count goes up straight away. That is why it beats counting by eye.", "Never type a count over the formula: it would stop counting."],
          tip: "Keep the words in a list the same every time (On time, not ontime or On-time), so COUNTIF and filters find them all.",
        },
      ],
      doIt: COUNTIF_DO,
      check: [
        {
          kind: "choice",
          q: "What does =COUNTIF(H2:H13,\"Late\") work out?",
          options: [
            { text: "How many cells in H2 to H13 say Late", correct: true, why: "It counts the matches." },
            { text: "The value of the late deliveries", why: "That would need SUMIF. COUNTIF counts." },
            { text: "Which row is late first", why: "COUNTIF counts; it does not find rows." },
          ],
        },
        {
          kind: "choice",
          q: "How do you count deliveries worth more than £500?",
          options: [
            { text: "=COUNTIF(I2:I13,\">500\")", correct: true, why: "The comparison goes in quote marks." },
            { text: "=COUNT(I2:I13)>500", why: "That does not count anything over 500." },
            { text: "=SUM(I2:I13,500)", why: "That adds 500 to the total." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to count the late deliveries.",
          items: ["Click the cell for the answer", "Type =COUNTIF(", "Select where to look, H2 to H13", "Type a comma, then \"Late\" and a closing bracket", "Press Enter"],
          why: "Where the answer goes, the function, where to look, what to count, then Enter.",
        },
      ],
    },
    {
      id: "m6l5",
      title: "Copying a formula down",
      short: "Copy it down",
      minutes: 11,
      learn: [
        {
          h: "One formula, on every row",
          body: ["This is November's orders, scrolled right. Every Total in column G (2) is a formula. Select G3 and the formula bar (1) shows =E3*F3: the same sum as G2, using row 3's numbers.", "It was written once, in G2, then copied down with the fill handle (3)."],
          figure: <SheetFigure s={FILL} parts={FILL_PARTS} label="A formula copied down" caption="This is November's orders, scrolled to the right." />,
        },
        {
          h: "Write it once, copy it down",
          body: ["Write the formula in the first row. Then drag the small square at the cell's corner (3), the fill handle, down to the last row. Or double-click it: Excel fills down as far as the list goes.", "Stop at the last row of the list. Past it, the formula has nothing to work with and shows 0."],
          figure: <SheetFigure s={FILL} parts={FILL_PARTS} focus={["cell", "column"]} label="The fill handle" />,
        },
        {
          h: "The row numbers move for you",
          body: ["=E2*F2 in row 2 becomes =E3*F3 in row 3, =E4*F4 in row 4, and so on. That is what you want, nearly always.", "After copying, click the last cell and read the formula bar. It should use that row's numbers."],
          good: [{ text: "G2: =E2*F2   G3: =E3*F3   G11: =E11*F11" }],
        },
        {
          h: "A $ keeps one cell still",
          body: ["Sometimes one cell must NOT move: a rate kept in one place, like the VAT rate in L1 (2). Copied down, L1 would become L2, which is empty, and every answer after the first would be £0.00.", "Put a $ before its letter and its number: $L$1 (1). While typing the formula, click L1 and press F4 to add them."],
          figure: <SheetFigure s={DOLLAR} parts={DOLLAR_PARTS} label="A fixed cell" />,
          good: [{ text: "=G2*$L$1", note: "Copied down: =G3*$L$1, =G4*$L$1." }],
          bad: [{ text: "=G2*L1", note: "Copied down: =G3*L2, =G4*L3. The answers drift." }],
        },
      ],
      doIt: FILL_DO,
      check: [
        {
          kind: "choice",
          q: "You copy =E2*F2 from row 2 down to row 5. What does row 5 say?",
          options: [
            { text: "=E5*F5", correct: true, why: "The row numbers move with it." },
            { text: "=E2*F2", why: "Then every row would show row 2's total." },
            { text: "=E2*F5", why: "Both cells move, not one." },
          ],
        },
        {
          kind: "spot",
          q: "Which part do you drag to copy a formula down?",
          picture: (p) => <SheetSpot {...p} s={FILL} spots={["fillHandle", "formulabar", "numbers"]} />,
          spots: [
            { id: "fillHandle", label: "the fill handle", correct: true, why: "The small square at the corner of the selected cell." },
            { id: "formulabar", label: "the formula bar", why: "That shows the formula; it does not copy it. Try another." },
            { id: "numbers", label: "the row numbers", why: "Those select whole rows. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Every row's VAT uses the rate in L1. How should L1 be written in the formula?",
          options: [
            { text: "$L$1", correct: true, why: "The $ signs keep it on L1 when the formula is copied down." },
            { text: "L1", why: "Copied down, it moves to L2, L3: the answers drift." },
            { text: "20%", why: "Then changing the rate means changing every formula." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Making it do the maths: the quick guide",
    blurb: "Every formula from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "A formula and its answer",
      caption: "The formula bar shows what is really in the cell; the cell shows the answer. Tap a row under the picture to light that part up.",
      picture: <SheetFigure s={FIRST} parts={FIRST_PARTS} label="A formula and its answer" />,
    },
    groups: [
      {
        heading: "Writing a formula",
        entries: [
          { code: "=", what: "Starts every formula.", example: "=E3-F3" },
          { code: "+ - * /", what: "Add, take away, times, divide. * is Shift and 8.", example: "=E2*F2: quantity times price." },
          { code: "Click the cells", what: "After the =, click each cell instead of typing its number.", example: "=, click E3, -, click F3, Enter." },
          { code: "( )", what: "Brackets are worked out first.", example: "=(E3-F3)/E3" },
        ],
      },
      {
        heading: "Ready-made sums",
        entries: [
          { code: "AutoSum", what: "Home tab, Σ: a SUM of the numbers above. Check its range.", example: "=SUM(I2:I13)" },
          { code: "=SUM(I2:I13)", what: "Adds up a range.", example: "The month's total." },
          { code: "=AVERAGE(I2:I13)", what: "The typical one. Keep the total out of the range.", example: "The average delivery." },
          { code: "=COUNT(I2:I13)", what: "How many cells hold a number.", example: "12 deliveries." },
          { code: "=COUNTIF(H2:H13,\"Late\")", what: "How many cells match. Words in quote marks.", example: "\">500\" for more than 500." },
        ],
      },
      {
        heading: "Money, percentages and copying",
        entries: [
          { code: "=D5*20%", what: "VAT at 20% on the net in D5.", example: "Then =D5+D6 for the total." },
          { code: "=F3/E3", what: "A share: part divided by whole. Then press %.", example: "10 of 12 is 83%." },
          { code: "Fill handle", what: "Drag the corner square down, or double-click it.", example: "G2 down to G11." },
          { code: "F4", what: "Adds $ signs: the cell stays put when copied.", example: "=G2*$L$1" },
        ],
      },
    ],
  },

  takeaway: "Point a formula at the cells and let Excel do the sum: it stays right when the numbers change, and you never type an answer again.",
  outcomes: ["Write a formula by clicking the cells, and watch it follow a change", "Total, average and count a list with SUM, AVERAGE and COUNT", "Add VAT to an invoice and work out what share of an order arrived", "Count matches with COUNTIF, and copy a formula down a list with $ where it matters"],
  next: { id: "m7", title: "What the numbers mean", blurb: "Spot numbers that cannot be right, make the important ones stand out, draw one clear chart, and send the answer to the person who asked." },
};

export default m6;
