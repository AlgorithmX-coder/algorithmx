"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { DELIVERY_GRID, DELIVERY_WIDTHS, SheetFigure, SheetSpot, sheetParts, type SheetSetup } from "./xlFigures";
import { CHECK_DO, HEADINGS_DO, ROWS_DO, SORT_DO, TIDY_DO } from "./m5Steps";

/* Module 5, v2: Putting business data in. One row for one thing, headings
 * that make sense, dates and numbers done the same way, sort and filter,
 * and checking your own work against the paperwork, all done for real in
 * the practice Excel from delivery notes on the learner's desk. Wording
 * carries over the good parts of v1 (lessons/m5.tsx). The tester's finding
 * on the delivery sheet (a date and a name typed under "Expected" and
 * "Received"; "Short by" read as a typo) is taught in lesson 2 and fixed in
 * every sheet the learner fills in. Welcome facts checked at source on
 * 2 December 2026: "Quantifying the UK Data Skills Gap", DCMS, GOV.UK,
 * 18 May 2021: 81% of employers said data skills were very or somewhat
 * important to their company; 46% of businesses struggled to recruit for
 * roles requiring data skills over the previous two years. */

/* ── the pictures ──────────────────────────────────────────────────── */

const DELIV: SheetSetup = { file: "Deliveries 30-11-2026.xlsx", sheets: ["Deliveries"], grid: DELIVERY_GRID, widths: DELIVERY_WIDTHS, sel: [2, 2], rowLit: 2 };
const ROW_PARTS = sheetParts(DELIV, [
  ["headings", { name: "Headings", what: "Row 1: one heading for each column, saying what goes under it." }],
  ["row", { name: "One delivery", what: "Row 3: everything about one delivery, DN-77902, and nothing else." }],
  ["column", { name: "One kind of detail", what: "Column C: only suppliers, all the way down. Never a date or a number." }],
  ["cell", { name: "One thing per cell", what: "C3 holds just the supplier, Harlow Packaging." }],
]);

const BAD_HEADS: SheetSetup = {
  ...DELIV,
  file: "Delivery log.xlsx",
  sheets: ["November"],
  rowLit: undefined,
  grid: [
    ["Date", "Delivery note", "Supplier", "Item", "Expected", "Received", "Short by"],
    ["09/11/2026", "DN-40877", "Kent Flour Mills", "Plain flour 25kg", 40, 40, 0],
    ["09/11/2026", "DN-77790", "Harlow Packaging", "Pallet wrap", 8, 8, 0],
    ["10/11/2026", "DN-77812", "Harlow Packaging", "Pallet wrap", "10/11/2026", "Sam", "#VALUE!"],
  ],
  widths: [74, 84, 112, 112, 80, 80, 74],
  sel: [3, 4],
};
const BAD_PARTS = sheetParts(BAD_HEADS, [
  ["headings", { name: "Unclear headings", what: "Expected what? Received when, or by whom? And Short by reads like a typo." }],
  ["cell", { name: "What went wrong", what: "A date went under Expected, and a name under Received. Nothing said they hold numbers." }],
]);
const GOOD_HEADS: SheetSetup = { ...DELIV, rowLit: undefined, sel: [0, 4], ribbon: "view", frozen: true };
const HEAD_PARTS = sheetParts(GOOD_HEADS, [
  ["headings", { name: "Clear headings", what: "Number expected and Number received: what goes under them, and that it is a number." }],
  ["cell", { name: "Number expected", what: "One to three plain words. Nobody types a date under a heading that starts with Number." }],
  ["freeze", { name: "Freeze Panes", what: "On the View tab. Freeze Top Row keeps row 1 on screen however far you scroll." }],
]);

const TIDY: SheetSetup = {
  file: "Stock orders.xlsx",
  sheets: ["Sheet1"],
  grid: [
    ["Date", "Item", "Qty (boxes)"],
    ["03/11/2026", "Paper cups 8oz", 12],
    ["04/11/2026", "Lids 8oz", 8],
    ["05/11/2026", "Napkins", 20],
    ["06/11/2026", "Pallet wrap", 15],
    ["09/11/2026", "Labels", 9],
  ],
  widths: [92, 150, 100],
  sel: [1, 0],
  colLit: 0,
};
const TIDY_PARTS = sheetParts(TIDY, [
  ["column", { name: "Dates, one way", what: "Every date day first, with slashes: 03/11/2026. Real dates sit on the right of the cell." }],
  ["formulabar", { name: "Formula bar", what: "Shows exactly what is in the cell: 03/11/2026." }],
  ["headings", { name: "The unit in the heading", what: "Qty (boxes): the heading says what is counted, so the cells hold just the number." }],
]);
const MESSY: SheetSetup = { ...TIDY, colLit: undefined, grid: [["Date", "Item", "Qty (boxes)"], ["3/11/2026", "Paper cups 8oz", "12 boxes"], ["4th Nov 2026", "Lids 8oz", 8], ["05/11/2026", "Napkins", "twenty"], ["Nov 6 2026", "Pallet wrap", 15]], sel: [2, 0] };
const MESSY_PARTS = sheetParts(MESSY, [
  ["cell", { name: "Text, not a date", what: "4th Nov 2026 sits on the left: Excel kept it as words, so it will not sort with the real dates." }],
  ["headings", { name: "The headings", what: "Qty (boxes) already says boxes. 12 boxes and twenty in the cells stop the column adding up." }],
]);
const HASH: SheetSetup = { file: "Delivery log.xlsx", sheets: ["November"], grid: [["Date", "Delivery note", "Supplier"], ["#####", "DN-40877", "Kent Flour Mills"], ["#####", "DN-77790", "Harlow Packaging"], ["#####", "DN-11618", "Brightwater Cups"]], widths: [44, 104, 150], sel: [1, 0], formula: "09/11/2026" };
const HASH_PARTS = sheetParts(HASH, [
  ["cell", { name: "#####", what: "The date is there, but the column is too narrow to show it." }],
  ["formulabar", { name: "The real value", what: "The formula bar shows it: 09/11/2026. Nothing is wrong with the date." }],
  ["colEdge", { name: "The column edge", what: "Double-click the line on the right of the A, and the column fits itself." }],
]);

const LIST_GRID: (string | number)[][] = [
  ["Date", "Supplier", "Order no", "Pallets", "Delivery note", "Checked by"],
  ["04/11/2026", "Kent Flour Mills", 4404, 12, "DN-40861", "DO"],
  ["09/11/2026", "Kent Flour Mills", 4412, 10, "DN-40877", "DO"],
  ["19/11/2026", "Kent Flour Mills", 4445, 14, "DN-40944", "SP"],
  ["25/11/2026", "Kent Flour Mills", 4456, 11, "DN-40958", "DO"],
];
const SORTF: SheetSetup = { file: "Deliveries.xlsx", sheets: ["Deliveries"], grid: LIST_GRID, widths: [86, 134, 76, 66, 104, 92], sel: [1, 1], ribbon: "data", filter: true };
const SORT_PARTS = sheetParts(SORTF, [
  ["sortAZ", { name: "Sort A to Z", what: "Puts the rows in order by the column you clicked in: A to Z, smallest first, oldest first." }],
  ["sortZA", { name: "Sort Z to A", what: "The other way: Z to A, largest first, newest first." }],
  ["filter", { name: "Filter", what: "Puts a small arrow on every heading: click one to choose which rows to show. Turn it on and off here." }],
  ["cell", { name: "Click one cell", what: "Click one cell in the column to sort by, not the whole column, so every row moves together." }],
]);

const CHECKS: SheetSetup = {
  file: "Deliveries 10 to 11 November.xlsx",
  sheets: ["Sheet1"],
  grid: [["Date", "Supplier", "Order no", "Pallets"], ["10/11/2026", "Brightline Suplies", 4417, 10], ["10/11/2026", "Fenwick Packaging", 4420, 40], [null, "Ashby Foods", 4425, 7], ["11/11/2026", "Ashby Foods", 4431, 6], ["11/11/2026", "Ashby Foods", 4431, 6]],
  widths: [92, 160, 80, 70],
  sel: [2, 3],
  rowLit: 2,
};
const CHECK_PARTS = sheetParts(CHECKS, [
  ["row", { name: "One row, one note", what: "Row 3: Fenwick Packaging, order 4420. Read across the whole row against its delivery note." }],
  ["cell", { name: "An extra 0", what: "40 pallets here; the note says 4." }],
  ["numbers", { name: "Count the rows", what: "Five rows of deliveries, but only four delivery notes: one is in twice." }],
]);

const m5: ModuleDefV2 = {
  id: "m5",
  number: 5,
  part: 2,
  partLabel: "Part 2: Spreadsheets",
  title: "Putting business data in",

  welcome: {
    tag: "Type real business data in so other people can trust it, sort it and find what they need: from the delivery notes on your desk to a checked sheet in your manager's inbox.",
    hero: { open: ["excel:Documents/Deliveries/Delivery log.xlsx"], caption: "A practice copy of Excel on Windows 11, open on Northfield's delivery log. Every delivery in it is pretend." },
    primer: {
      term: "Business data",
      what: "Business data is the everyday record of what happened: what was delivered, what was ordered, who worked which shift. It arrives on paper or by email, and someone types it into a spreadsheet so the whole team can use it. That someone is often the office administrator.",
      key: "Tab",
      example: "A lorry brings 10 rolls of pallet wrap, not the 12 ordered. You type the delivery note into the delivery sheet: one row, each detail under its heading, the numbers as numbers.",
      returns: "Daniel sorts the sheet, sees what came short, and chases the supplier the same morning. In this module you will type, tidy, sort and check real deliveries like that one.",
    },
    outcomes: ["Put one thing on each row and each detail under its own heading", "Write headings nobody can misread, and keep them in view", "Type dates and numbers so Excel can sort and add them up", "Sort, filter and check your work, then send it on"],
    tools: [
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "Where Northfield keeps its delivery log, rotas and orders. You type into it, tidy it and sort it.", here: true },
      { name: "Paperwork", color: BRAND.keyboard, glyph: "doc", blurb: "Delivery notes from the suppliers, sitting on your desk beside the computer. The sheet must match them." },
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "For sending the finished sheet to your manager, with the file attached." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Documents, then Deliveries: where the team keeps every delivery sheet." },
    ],
    why: "A spreadsheet is only as good as what is typed into it. A date typed the American way sorts into the wrong month; a number with a word in it never adds up; two deliveries squashed onto one row cannot be counted. Data typed the same careful way every time is what lets your manager sort it, filter it and trust it, and it is the first thing an employer checks in an admin test.",
    whyPunch: "One row, one thing. Clear headings. The same way every time.",
    clipping: {
      kicker: "From the research",
      fact: "Four in five UK employers say data skills matter to their company.",
      detail: "81% of employers said data skills were very or somewhat important to their company, and 46% of businesses had struggled to recruit for roles needing data skills in the previous two years.",
      source: "Quantifying the UK Data Skills Gap, Department for Digital, Culture, Media and Sport, published 18 May 2021.",
    },
    now: {
      stat: "46%",
      label: "of UK businesses struggled to recruit for roles that need data skills.",
      body: "Data skills start with the basics in this module: typing data in cleanly, giving it clear headings, and checking it against the paperwork. Done well, they make you the person the team trusts with its numbers.",
      source: "Quantifying the UK Data Skills Gap, Department for Digital, Culture, Media and Sport, published 18 May 2021.",
    },
    jobs: ["Office administrator", "Data entry clerk", "Warehouse office clerk", "Goods-in administrator", "Purchasing assistant", "Accounts assistant", "Logistics administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "It is Monday, and this morning's delivery notes are on your desk. Today you type them in, mend the headings a new starter misread, tidy a sheet typed four different ways, answer Daniel's questions with sort and filter, and check last week's deliveries before they go to him.",
    note: "Morning! Last week a new starter typed a date under Expected on the delivery log, because the heading did not say it was a number. Not their fault: the headings were poor. Let's put that right, and make every sheet one that anyone can fill in.",
    where: "Your desk PC",
    using: "Excel and Outlook on Windows 11",
  },

  glossary: [
    { term: "record", definition: "Everything about one thing, kept together on one row.", example: "Row 3 is the record for delivery DN-77902." },
    { term: "heading", definition: "The word at the top of a column, in row 1, saying what goes under it.", example: "Number received tells you a number goes under it, not a name." },
    { term: "delivery note", definition: "The paper that comes with a delivery, saying what was ordered and what was delivered.", example: "DN-77902 says 12 ordered, 10 delivered." },
    { term: "data", definition: "Facts typed into a list: dates, names, numbers.", example: "This morning's deliveries are data, once they are in the sheet." },
    { term: "text", definition: "Words, or anything Excel cannot read as a number or a date. It sits on the left of a cell.", example: "12 boxes is text, so it cannot be added up." },
    { term: "real date", definition: "A date Excel understands, so it can sort it. It sits on the right of a cell.", example: "03/11/2026 is a real date; 3rd Nov is text." },
    { term: "Freeze Panes", definition: "On the View tab: keeps the heading row on screen while you scroll down.", example: "Freeze Top Row keeps row 1 in view on a 22-row list." },
    { term: "#####", definition: "What Excel shows when a column is too narrow for a number or a date. The value is still there.", example: "Widen column A and the dates come back." },
    { term: "sort", definition: "Put the rows in order by one column. The whole row moves together.", example: "Sort by Supplier, A to Z." },
    { term: "filter", definition: "Show only the rows you choose. The others are hidden, not deleted.", example: "Filter Supplier to Kent Flour Mills: 4 of 22 rows show." },
    { term: "duplicate", definition: "The same record typed in twice.", example: "Order 4431 on rows 5 and 6." },
    { term: "attachment", definition: "A file sent along with an email.", example: "The checked sheet, attached to your email to Daniel." },
  ],

  lessons: [
    {
      id: "m5l1",
      title: "One row for one thing",
      short: "One row each",
      minutes: 12,
      learn: [
        {
          h: "Here is a delivery sheet",
          body: ["This is today's delivery sheet, in Excel. Headings along the top (1), then one delivery on each row (2). Every part is numbered, with an arrow to it.", "Look at how it is laid out: one kind of detail in each column (3), and one thing in each cell (4). The rest of this lesson is about why."],
          figure: <SheetFigure s={DELIV} parts={ROW_PARTS} label="A delivery sheet, with its parts numbered" caption="This is today's delivery sheet, from the practice computer." />,
        },
        {
          h: "One row for one thing",
          body: ["Each row holds one thing: one delivery, one person, one order. Everything about it goes on its row, from left to right.", "Then the sheet can count the deliveries, sort them and find any one of them."],
          figure: <SheetFigure s={DELIV} parts={ROW_PARTS} focus={["row"]} label="One delivery, one row" />,
          good: [{ text: "30/11/2026 | DN-77902 | Harlow Packaging | Pallet wrap | 12 | 10" }],
          bad: [{ text: "30/11/2026 | DN-77902 and DN-11705 | Harlow and Brightwater | ...", note: "Two deliveries squashed into one row: it cannot be sorted or counted." }],
        },
        {
          h: "One column for one kind of detail",
          body: ["Each column holds one kind of detail, the same all the way down: all the dates in one column, all the suppliers in the next.", "Put each detail under the heading that says so. A delivery note says Qty ordered and Qty delivered: they go under Number expected and Number received."],
          figure: <SheetFigure s={DELIV} parts={ROW_PARTS} focus={["column", "cell"]} label="One detail, one column" />,
          bad: [{ text: "Harlow Packaging, 10 delivered, 2 short", note: "Three details in one cell. Give each its own column." }],
        },
        {
          h: "Start at the top, no gaps",
          body: ["The list starts at the top left, with its headings in row 1, and runs down without empty rows. A new delivery goes on the next empty row, straight under the last one.", "Notes do not go in random cells. If you need them, add a column called Notes."],
          tip: "Imagine handing the sheet to someone who has never seen it. Could they read every row without asking you?",
        },
      ],
      doIt: ROWS_DO,
      check: [
        {
          kind: "choice",
          q: "Two deliveries arrive from different suppliers. How many rows do they take?",
          options: [
            { text: "One row, with both in it", why: "Then the sheet cannot sort or count them." },
            { text: "Two rows, one for each", correct: true, why: "One thing on each row, so each delivery has its own." },
            { text: "None: put them in a note", why: "A note cannot be sorted, filtered or added up." },
          ],
        },
        {
          kind: "spot",
          q: "A delivery note says Qty delivered: 10. Which column does the 10 go in?",
          picture: (p) => <SheetSpot {...p} s={{ ...DELIV, rowLit: undefined, sel: [4, 0], spotAt: [4, 5] }} spots={["cell", "headings", "numbers"]} />,
          spots: [
            { id: "cell", label: "under Number received", correct: true, why: "Delivered is what was received: the heading says Number received." },
            { id: "headings", label: "anywhere in row 1", why: "Row 1 holds the headings, not the deliveries. Try another." },
            { id: "numbers", label: "the row numbers", why: "Those number the rows. Try another." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to type a delivery note into the next empty row.",
          items: ["Click the first cell of the next empty row", "Type the date, then press Tab", "Type each detail under its heading, pressing Tab", "Press Enter at the end of the row"],
          why: "Start on the left of the next empty row, then across, one detail under each heading.",
        },
      ],
    },
    {
      id: "m5l2",
      title: "Headings that make sense",
      short: "Headings",
      minutes: 10,
      learn: [
        {
          h: "Headings tell people what goes under them",
          body: ["This is last month's delivery log. The headings (1) say Expected, Received and Short by. A new starter typed a date under Expected and a name under Received (2): nothing told them those columns hold numbers.", "That was not their mistake. It was the headings'. A heading's job is to make the right thing obvious."],
          figure: <SheetFigure s={BAD_HEADS} parts={BAD_PARTS} label="Headings that were misread" caption="This is the delivery log before its headings were mended." />,
        },
        {
          h: "Say what it is, and that it is a number",
          body: ["Good headings say exactly what goes under them, in plain words: Number expected, Number received, Number missing.", "Short by reads like a typo to someone new. Number missing cannot be misread."],
          figure: <SheetFigure s={GOOD_HEADS} parts={HEAD_PARTS} focus={["headings", "cell"]} label="Clear headings" />,
          good: [{ text: "Number expected | Number received | Number missing" }],
          bad: [{ text: "Exp | Rec | Short by", note: "Each one can be read two ways." }],
        },
        {
          h: "Short, the same words the team uses, and the unit",
          body: ["One to three words is plenty. Use the words your workplace uses, so everyone knows what they mean.", "If a column holds amounts, say what they are counted in: Qty (boxes), Cost (£), Hours worked. Then the cells only need the number."],
          good: [{ text: "Staff name" }, { text: "Hours worked" }, { text: "Qty (boxes)" }],
          bad: [{ text: "The number of hours that the person worked on the day" }, { text: "H" }],
        },
        {
          h: "Make them stand out, and keep them in view",
          body: ["Make the heading row bold (Home, then B, or Ctrl+B), so nobody mistakes it for a row of data.", "On a long list, the headings scroll off the top. On the View tab, Freeze Panes (3), then Freeze Top Row, keeps row 1 on screen as you scroll."],
          figure: <SheetFigure s={GOOD_HEADS} parts={HEAD_PARTS} focus={["freeze", "headings"]} label="Freeze Panes" />,
        },
      ],
      doIt: HEADINGS_DO,
      check: [
        {
          kind: "choice",
          q: "Which heading is best for a column holding how many rolls were delivered?",
          options: [
            { text: "Number received", correct: true, why: "Says what it is, and that it is a number." },
            { text: "Received", why: "Received when? By whom? A date or a name could go under it." },
            { text: "Rec", why: "Too short: nobody new will know what it means." },
          ],
        },
        {
          kind: "spot",
          q: "Which button keeps the heading row on screen as you scroll down?",
          picture: (p) => <SheetSpot {...p} s={GOOD_HEADS} spots={["freeze", "headings", "file"]} />,
          spots: [
            { id: "freeze", label: "Freeze Panes", correct: true, why: "Freeze Panes, then Freeze Top Row." },
            { id: "headings", label: "the headings themselves", why: "Clicking them selects them; it does not freeze them. Try another." },
            { id: "file", label: "the title bar", why: "That shows the file's name. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Someone keeps typing words into a number column. What is the best fix?",
          options: [
            { text: "Tell them off", why: "If a heading can be misread, someone else will misread it too." },
            { text: "Make the heading say it is a number", correct: true, why: "Clear headings stop the mistake happening at all." },
            { text: "Hide the column", why: "Then nobody can fill it in." },
          ],
        },
      ],
    },
    {
      id: "m5l3",
      title: "Dates and numbers done the same way",
      short: "Dates and numbers",
      minutes: 11,
      learn: [
        {
          h: "Every cell in a column, written the same way",
          body: ["Look down the Date column (1): every date is written the same way, day first, with slashes. Excel reads each one as a real date, and lines it up on the right.", "That is what makes a list sort into the right order and add up. This lesson is about keeping dates and numbers the same all the way down."],
          figure: <SheetFigure s={TIDY} parts={TIDY_PARTS} label="Dates and numbers typed the same way" caption="This is the stock orders sheet, tidied." />,
        },
        {
          h: "Text sits on the left: that is the clue",
          body: ["When Excel cannot read something as a date or a number, it keeps it as text and lines it up on the left (1). 4th Nov 2026, Nov 6 2026 and 12 boxes are all text.", "Text cannot be sorted with the dates or added up with the numbers, so the sheet quietly gives wrong answers."],
          figure: <SheetFigure s={MESSY} parts={MESSY_PARTS} label="Text that looks like dates and numbers" caption="This is the stock orders sheet as it was typed." />,
        },
        {
          h: "Dates: day, month, year",
          body: ["In the UK we write the day first, then the month, then the year: 03/11/2026 is the 3rd of November.", "Month first is the American way. 11/03/2026 reads here as the 11th of March, and 11/30/2026 is not a date at all, because there is no 30th month."],
          good: [{ text: "03/11/2026" }, { text: "3/11/2026", note: "Also fine: Excel shows it as 03/11/2026." }],
          bad: [{ text: "11/03/2026", note: "Reads as 11 March." }, { text: "3rd Nov" }, { text: "'03/11/2026", note: "The apostrophe makes it text." }],
        },
        {
          h: "Numbers: just the figures",
          body: ["Type numbers as figures with nothing else in the cell: no words, no spaces in the middle, no full stop at the end.", "Watch for look-alikes: a small l is not a 1, and a capital O is not a 0."],
          good: [{ text: "12" }, { text: "20" }],
          bad: [{ text: "12 boxes" }, { text: "twenty" }, { text: "1 2" }],
        },
        {
          h: "##### means: make me wider",
          body: ["When a column is too narrow for a date or a number, Excel shows ##### (1). The value is still there: the formula bar (2) shows it.", "Double-click the line on the right of the column's letter (3), and the column fits itself. Never retype the dates."],
          figure: <SheetFigure s={HASH} parts={HASH_PARTS} label="A column showing #####" />,
        },
      ],
      doIt: TIDY_DO,
      check: [
        {
          kind: "choice",
          q: "How should 5 November 2026 be typed in a UK sheet?",
          options: [
            { text: "11/05/2026", why: "That is the American order, and it reads as 11 May here." },
            { text: "5th of Nov", why: "Words make it text, so it will not sort with the other dates." },
            { text: "05/11/2026", correct: true, why: "Day, month, year, the same way on every row." },
          ],
        },
        {
          kind: "choice",
          q: "A column shows ##### where the dates should be. What do you do?",
          options: [
            { text: "Type the dates again", why: "Nothing is wrong with them. Retyping risks new mistakes." },
            { text: "Make the column wider", correct: true, why: "The dates are there; the column is just too narrow to show them." },
            { text: "Delete the column", why: "That throws the dates away." },
          ],
        },
        {
          kind: "spot",
          q: "Which cell is text, not a real date?",
          picture: (p) => <SheetSpot {...p} s={MESSY} spots={["cell", "formulabar", "headings"]} />,
          spots: [
            { id: "cell", label: "4th Nov 2026", correct: true, why: "It sits on the left: Excel kept it as words." },
            { id: "formulabar", label: "the formula bar", why: "That shows what is in the selected cell. Try another." },
            { id: "headings", label: "the headings", why: "Those are meant to be words. Try another." },
          ],
        },
      ],
    },
    {
      id: "m5l4",
      title: "Sort and filter",
      short: "Sort and filter",
      minutes: 10,
      learn: [
        {
          h: "Sort and Filter, on the Data tab",
          body: ["Two kinds of button on the Data tab change what you see without changing the data: Sort (1, 2) puts the rows in order, and Filter (3) shows only the rows you pick.", "Both work on the list round the cell you click (4). Click ONE cell, not a whole column."],
          figure: <SheetFigure s={SORTF} parts={SORT_PARTS} label="Sort and Filter on the Data tab" caption="This is November's deliveries, filtered to Kent Flour Mills." />,
        },
        {
          h: "Sort puts the whole list in order",
          body: ["Click one cell in the column to sort by, then Sort A to Z (1) or Z to A (2). For words that is A to Z; for numbers, smallest or largest first; for dates, oldest or newest first.", "The whole row moves together, so every detail stays with its delivery. Select just one column and Excel asks: choose Expand the selection."],
          figure: <SheetFigure s={SORTF} parts={SORT_PARTS} focus={["sortAZ", "sortZA", "cell"]} label="Sorting" />,
          bad: [{ text: "Sorting one column on its own", note: "The suppliers move, the orders do not: every row is now wrong." }],
        },
        {
          h: "Filter shows only what you need",
          body: ["Filter (3) puts a small arrow on every heading. Click the arrow on the heading you want, untick Select All, tick what you want, and press OK.", "The other rows are hidden, not deleted. The bar at the bottom says how many are showing: 4 of 22 records found."],
          figure: <SheetFigure s={SORTF} parts={SORT_PARTS} focus={["filter"]} label="Filtering" />,
          tip: "If a list looks shorter than it should, look for a funnel on a heading: a filter is on. Clear it when you have finished.",
        },
        {
          h: "Tidy data first",
          body: ["Sort and filter only work on tidy data. A date typed a different way sorts into the wrong place, and a misspelt supplier is left out of the filter.", "That is why the last three lessons matter."],
        },
      ],
      doIt: SORT_DO,
      check: [
        {
          kind: "choice",
          q: "You sort a delivery list by Supplier. What happens to each row?",
          options: [
            { text: "Only the supplier names move", why: "Then every supplier would sit beside the wrong order. Excel moves whole rows." },
            { text: "The rows are deleted and typed again", why: "Nothing is deleted. The rows are just put in order." },
            { text: "The whole row moves together", correct: true, why: "Every detail stays with its delivery." },
          ],
        },
        {
          kind: "spot",
          q: "Daniel wants the deliveries with the most pallets at the top. Which button?",
          picture: (p) => <SheetSpot {...p} s={SORTF} spots={["sortAZ", "sortZA", "filter"]} />,
          spots: [
            { id: "sortZA", label: "Sort Z to A", correct: true, why: "For numbers, Z to A means largest first." },
            { id: "sortAZ", label: "Sort A to Z", why: "For numbers that is smallest first. Try another." },
            { id: "filter", label: "Filter", why: "Filter hides rows; it does not put them in order. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "You filter to show one supplier. What happens to the other rows?",
          options: [
            { text: "They are hidden, not deleted", correct: true, why: "They come back when you clear the filter." },
            { text: "They are deleted", why: "A filter never deletes anything." },
            { text: "They move to a new sheet", why: "They stay where they are, just out of sight." },
          ],
        },
      ],
    },
    {
      id: "m5l5",
      title: "Checking your own work",
      short: "Checking",
      minutes: 13,
      learn: [
        {
          h: "Check each row against the paperwork",
          body: ["Before anyone else uses your sheet, check it one row (1) at a time against the paper it came from: here, the delivery notes.", "This sheet was typed in a hurry. It has the four usual mistakes in it. The extra 0 (2) is one; counting the rows (3) finds another."],
          figure: <SheetFigure s={CHECKS} parts={CHECK_PARTS} label="Checking a sheet against delivery notes" caption="This is a delivery sheet typed in a hurry." />,
        },
        {
          h: "The four usual mistakes",
          body: ["Most typing mistakes are one of four kinds. Once you know them, you spot them fast."],
          bad: [
            { text: "Brightline Suplies", note: "A spelling slip: a filter on the right name misses it." },
            { text: "40 instead of 4", note: "An extra 0, or a missing one." },
            { text: "An empty cell", note: "Something left out." },
            { text: "The same delivery twice", note: "Typed in twice." },
          ],
        },
        {
          h: "Read across the whole row, and count",
          body: ["Go down the paperwork one note at a time, find its row, and read across the whole row, not just the first cell.", "Then count: four delivery notes should be four rows. One extra usually means something was typed twice. To take a whole row out, right-click its row number (3) and choose Delete: clearing the cells leaves a gap."],
          figure: <SheetFigure s={CHECKS} parts={CHECK_PARTS} focus={["row", "numbers"]} label="Reading across a row" />,
          tip: "Put a ruler, or the edge of a sheet of paper, under the line you are checking, so you never skip one.",
        },
        {
          h: "Save, then send",
          body: ["Save before you attach the file to an email: the email takes the copy on disk, not what is on your screen.", "If you find a mistake after you have sent it, fix it and tell the people who use it. A quick \"I have corrected row 3\" saves a lot of trouble later."],
          good: [{ text: "Hi Daniel, I've checked last week's deliveries against the notes. The corrected sheet is attached." }],
        },
      ],
      doIt: CHECK_DO,
      check: [
        {
          kind: "choice",
          q: "There are 4 delivery notes but 5 rows in the sheet. What is most likely?",
          options: [
            { text: "The paperwork is wrong", why: "Possible, but check the sheet first: duplicates are far more common." },
            { text: "One delivery was typed in twice", correct: true, why: "An extra row usually means a duplicate." },
            { text: "Excel added a row by itself", why: "Excel does not add rows on its own." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to send your manager a checked sheet.",
          items: ["Check each row against its delivery note", "Count the rows against the notes", "Save the sheet (Ctrl+S)", "Attach it to an email and send it"],
          free: [[0, 1]],
          why: "Check the rows and count them, either way round. Then save, then send: the email takes the saved copy.",
        },
        {
          kind: "choice",
          q: "You spot a mistake after sending the sheet to your manager. What now?",
          options: [
            { text: "Say nothing and hope", why: "He may order from the wrong number." },
            { text: "Delete the sheet", why: "That loses everyone's work and fixes nothing." },
            { text: "Fix it and tell him", correct: true, why: "Fixing it and saying so keeps everyone's trust." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Putting business data in: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "A delivery sheet, laid out right",
      caption: "Headings in row 1, one delivery on each row, one kind of detail in each column. Tap a row under the picture to light that part up.",
      picture: <SheetFigure s={DELIV} parts={ROW_PARTS} label="A delivery sheet laid out right" />,
    },
    groups: [
      {
        heading: "Laying it out",
        entries: [
          { code: "One row, one thing", what: "Each delivery, person or order on its own row.", example: "DN-77902 on row 3, DN-11705 on row 4." },
          { code: "Headings in row 1", what: "Plain words that say what goes under them, and that it is a number.", example: "Number expected, not Expected." },
          { code: "No gaps", what: "A new row goes straight under the last one.", example: "A late delivery on row 5, not row 7." },
          { code: "Ctrl + B", what: "Bold: make the heading row stand out.", example: "Select A1 to D1, Ctrl+B." },
          { code: "Freeze Top Row", what: "View, Freeze Panes, Freeze Top Row: headings stay in view.", example: "On a 22-row list." },
        ],
      },
      {
        heading: "Typing it the same way",
        entries: [
          { code: "03/11/2026", what: "Dates day first, with slashes. Real dates sit on the right.", example: "Not 11/03/2026, which reads as 11 March." },
          { code: "12", what: "Numbers as figures only. The heading says what is counted.", example: "Qty (boxes): 12, not 12 boxes." },
          { code: "#####", what: "The column is too narrow. Double-click the edge of its letter.", example: "Column A, between the A and the B." },
          { code: "Tab", what: "Next detail along the row.", example: "Date, Tab, note number, Tab..." },
          { code: "Enter", what: "At the end of a row: back to column A on the next row.", example: "Ready for the next delivery." },
        ],
      },
      {
        heading: "Finding answers, and checking",
        entries: [
          { code: "Sort A to Z", what: "Data tab. Click ONE cell in the column first, so whole rows move.", example: "Suppliers in order." },
          { code: "Sort Z to A", what: "Largest first, or newest first.", example: "Most pallets at the top." },
          { code: "Filter", what: "Data tab. Then a heading's arrow: untick Select All, tick what you want.", example: "Only Kent Flour Mills: 4 of 22." },
          { code: "Clear", what: "Data, Clear: every row on show again.", example: "Before you hand the sheet on." },
          { code: "Count the rows", what: "Rows should match the paperwork. Delete an extra row from its row number.", example: "4 notes, 4 rows." },
        ],
      },
    ],
  },

  takeaway: "One row, one thing; headings nobody can misread; dates and numbers the same way every time; then check it against the paper before it goes.",
  outcomes: ["Type delivery notes in, one delivery to a row, each detail under its heading", "Write headings nobody can misread, bold them and freeze them", "Type dates and numbers so Excel can sort and add them, and mend #####", "Sort and filter to answer a question, then check, save and send your work"],
  next: { id: "m6", title: "Making it do the maths", blurb: "Let Excel add up, average and count for you, with formulas that stay right when the numbers change." },
};

export default m5;
