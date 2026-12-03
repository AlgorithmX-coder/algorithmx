"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { SheetFigure, SheetSpot, STOCK_AISLE_A, STOCK_WIDTHS, sheetParts, type SheetSetup } from "./xlFigures";
import { ADDRESS_DO, FIX_DO, ROWS_DO, SAVE_DO, TABS_DO } from "./m4Steps";

/* Module 4, v2: What a spreadsheet is. Rows, columns and cells, cell
 * addresses, typing in and fixing slips, sheets and tabs, and saving, all
 * done for real in the practice Excel on Sarah's November stock list.
 * Wording carries over the good parts of v1 (lessons/m4.tsx). House rules:
 * UK English, plain words, no em-dashes. Welcome facts checked at source on
 * 2 December 2026: Lloyds Essential Digital Skills 2025 (Ipsos for Lloyds
 * Banking Group, ipsos.com, launched September 2025): 83% of UK labour force
 * adults have the Essential Digital Skills for Work; "No Longer Optional:
 * Employer Demand for Digital Skills" (Burning Glass Technologies for DCMS,
 * GOV.UK, 13 June 2019): at least 82% of advertised openings require some
 * level of digital skills. */

/* ── the pictures ──────────────────────────────────────────────────── */

const STOCK: SheetSetup = { file: "Stock November.xlsx", sheets: ["Aisle A", "Aisle B", "Aisle C"], grid: STOCK_AISLE_A, widths: STOCK_WIDTHS, sel: [5, 1] };

const WHOLE = sheetParts(STOCK, [
  ["file", { name: "File name", what: "The workbook's name, and whether your latest changes are saved." }],
  ["ribbon", { name: "Ribbon", what: "The buttons, grouped on tabs: Home, Insert, Data, View and more." }],
  ["namebox", { name: "Name Box", what: "The name of the cell you are on. Type a cell's name here to jump to it." }],
  ["formulabar", { name: "Formula bar", what: "Shows exactly what is in the cell you are on, however long." }],
  ["letters", { name: "Column letters", what: "A, B, C along the top. Each letter is one column, running down." }],
  ["numbers", { name: "Row numbers", what: "1, 2, 3 down the left. Each number is one row, running across." }],
  ["cell", { name: "Selected cell", what: "The cell you are on, with a green border. Typing goes in here." }],
  ["row", { name: "A row", what: "Row 6, across: everything about one item, Salt 25kg." }],
  ["column", { name: "A column", what: "Column B, down: one detail, the number of boxes, for every item." }],
  ["tabs", { name: "Sheet tabs", what: "Each tab is a separate sheet in the same workbook. The underlined one is on show." }],
  ["newsheet", { name: "New sheet", what: "The + adds another sheet." }],
]);

const ADDR_SETUP: SheetSetup = { ...STOCK, sel: [6, 2] };
const ADDR_PARTS = sheetParts(ADDR_SETUP, [
  ["namebox", { name: "Name Box", what: "Says C7: the name of the cell you are on. Click it, type a name, press Enter, and Excel jumps there." }],
  ["letters", { name: "Column letter", what: "C, at the top of the column: the first half of the name." }],
  ["numbers", { name: "Row number", what: "7, at the left of the row: the second half of the name." }],
  ["cell", { name: "Cell C7", what: "Where column C meets row 7: Pasta 5kg's location, A-06." }],
  ["formulabar", { name: "Formula bar", what: "What is in C7: A-06." }],
]);

const RECOUNT: SheetSetup = {
  file: "Bay C recount.xlsx",
  sheets: ["Sheet1"],
  grid: [
    ["Item", "Boxes", "Location", null],
    ["Pallet wrapp", 24, "C-01"],
    ["Labels (1000)", 1888, "C-02"],
    ["Paper cups 8oz", 40, "C-3"],
    ["Lids 8oz", 35, "C-04"],
    ["Napkins", 95, "C-08"],
    ["Glass cloths", 15, "C-06", "ask Sarah"],
  ],
  widths: [150, 80, 90, 90],
  sel: [1, 0],
  saved: false,
};
const FIX_PARTS = sheetParts(RECOUNT, [
  ["cell", { name: "The cell", what: "A2, Pallet wrapp. Click once and type, and what you type replaces it. Press F2 (or double-click) to change just part of it." }],
  ["formulabar", { name: "Formula bar", what: "Shows all of A2. You can click in here and change it too." }],
  ["namebox", { name: "Name Box", what: "A2: check it before you type, so you change the right cell." }],
  ["undo", { name: "Undo", what: "Takes back your last change. Ctrl+Z does the same." }],
  ["saved", { name: "Not saved", what: "There are changes the file does not have yet." }],
]);

const TABS_SETUP: SheetSetup = {
  file: "Stock November.xlsx",
  sheets: ["Aisle A", "Aisle B", "Aisle C"],
  active: 2,
  grid: [
    ["Item", "Boxes", "Location", "Counted by"],
    ["Pallet wrap", 24, "C-01", "SP"],
    ["Labels (1000)", 18, "C-02", "SP"],
    ["Paper cups 8oz", 40, "C-03", "SP"],
    ["Lids 8oz", 35, "C-04", "SP"],
    ["Paper bags small", 22, "C-05", "SP"],
    ["Glass cloths", 15, "C-06", "SP"],
    ["Bin liners", 30, "C-07", "SP"],
  ],
  widths: STOCK_WIDTHS,
  sel: [3, 1],
};
const TABS_PARTS = sheetParts(TABS_SETUP, [
  ["tabs", { name: "Sheet tabs", what: "Aisle A, Aisle B, Aisle C: three sheets in one workbook. Aisle C is white and underlined, so it is the one on show." }],
  ["newsheet", { name: "New sheet (+)", what: "Adds a sheet after the one on show. Double-click its tab to name it." }],
  ["cell", { name: "B4 on Aisle C", what: "Paper cups 8oz, 40 boxes. B4 on Aisle A is something else: rice." }],
  ["file", { name: "The workbook", what: "One file, Stock November, holding all three sheets." }],
]);

const SAVE_SETUP: SheetSetup = { ...TABS_SETUP, saved: false, grid: TABS_SETUP.grid.map((r, i) => (i === 3 ? ["Paper cups 8oz", 44, "C-03", "SP"] : r)) };
const SAVE_PARTS = sheetParts(SAVE_SETUP, [
  ["saved", { name: "Saved or not", what: "After the name: Saved, or Not saved when there are changes the file does not have yet." }],
  ["save", { name: "Save", what: "Saves the file where it is. Ctrl+S does the same." }],
  ["fileTab", { name: "File tab", what: "Save As lives here, for a new name or a new place. F12 opens it too." }],
  ["cell", { name: "Your change", what: "44, not saved yet. Until you save, only this window has it." }],
]);

/* ── the quick-check pictures ──────────────────────────────────────── */

const SPOT_A: SheetSetup = { ...STOCK, sel: [3, 1] };

const m4: ModuleDefV2 = {
  id: "m4",
  number: 4,
  part: 2,
  partLabel: "Part 2: Spreadsheets",
  title: "What a spreadsheet is",

  welcome: {
    tag: "Find any cell by its name, type in and fix numbers, work across sheets and save without losing a thing. Done for real, in a practice copy of Excel, on Northfield's own stock list.",
    hero: { open: ["excel:Documents/Stock/Stock November.xlsx"], caption: "A practice copy of Excel on Windows 11, open on Northfield's stock list. Every number in it is pretend." },
    primer: {
      term: "A spreadsheet",
      what: "A spreadsheet is a list kept in a grid of boxes, like a paper stock sheet on a clipboard, but on the computer. Each line across is one thing, each column down is one detail about it, and the computer can sort it, search it and add it up. Most offices use Excel for them.",
      key: "Ctrl + S",
      example: "Sarah counts the salt again: 12 boxes, not 9. You click the salt's Boxes cell, type 12, press Enter, then Ctrl+S.",
      returns: "The stock list is right, and saved where the whole team opens it. In this module you will do exactly that, and the rest of a morning's stock work, in the practice Excel.",
    },
    outcomes: ["Find any row, column or cell, and say its name, like B6", "Jump straight to a cell when someone says \"have a look at B9\"", "Type in numbers and fix slips the right way: retype, F2 or Undo", "Work across sheets, and save without losing anything"],
    tools: [
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "The spreadsheet program on most work computers. Excel for Microsoft 365 is what you will practise on.", here: true },
      { name: "Windows 11", color: BRAND.windows, glyph: "windows", blurb: "The same practice computer as every module. Whatever you save on it stays there." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Where workbooks live: open them from Documents, and find your copies again." },
      { name: "The keyboard", color: BRAND.keyboard, glyph: "keyboard", blurb: "Tab, Enter, F2, Ctrl+Z and Ctrl+S do most of the work in a spreadsheet." },
    ],
    why: "Nearly every office keeps its lists in spreadsheets: stock, orders, rotas, timesheets. A number typed in the wrong cell, or a change that never got saved, means the wrong order goes out or a shift is missed. Knowing your way round a sheet, and fixing your own slips cleanly, is what makes people trust the numbers you type.",
    whyPunch: "Right cell, right sheet, saved. Every time.",
    clipping: {
      kicker: "From the research",
      fact: "About one in six adults in the UK workforce do not yet have all the essential digital skills for work.",
      detail: "83% of UK labour force adults (18 or over and not retired) have all five Essential Digital Skills for Work, which include handling information and using the software a job needs day to day. That leaves around 17% who do not.",
      source: "Lloyds Essential Digital Skills 2025, research by Ipsos for Lloyds Banking Group, launched September 2025.",
    },
    now: {
      stat: "82%",
      label: "of job adverts in the UK ask for some digital skills.",
      body: "That was the finding from over nine million online job adverts, at every level, from entry jobs up. Being at home in a spreadsheet is one of the skills that comes up again and again in office work.",
      source: "No Longer Optional: Employer Demand for Digital Skills, Burning Glass Technologies for the Department for Digital, Culture, Media and Sport, published 13 June 2019.",
    },
    jobs: ["Office administrator", "Stock controller", "Warehouse office clerk", "Admin assistant", "Purchasing assistant", "Data entry clerk", "Team administrator"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Sarah Patel", role: "Warehouse Supervisor" },
    today: "It is Monday, the morning after the November stock count. Sarah's team counted every aisle, and some numbers need putting right in the stock list before the orders go out. Today you work through them in Excel, properly.",
    note: "Morning! The stock list is in Documents, then Stock. I've a few changes for you, and one recount of bay C that was typed in a hurry. Please save as you go: the buyers order from this list at twelve.",
    where: "Your desk PC",
    using: "Excel on Windows 11",
  },

  glossary: [
    { term: "spreadsheet", definition: "A list kept in a grid of boxes on the computer, which can sort, search and add up for you.", example: "Northfield's stock list is a spreadsheet: one row for each item." },
    { term: "workbook", definition: "An Excel file. It holds one or more sheets.", example: "Stock November.xlsx is a workbook with three sheets." },
    { term: "sheet", definition: "One grid inside a workbook, with its own tab at the bottom.", example: "The Aisle C sheet holds just aisle C's stock." },
    { term: "tab", definition: "The name of a sheet, at the bottom of the workbook. Click it to open that sheet.", example: "Click the Aisle B tab to see aisle B's counts." },
    { term: "row", definition: "A line of cells running across the screen, numbered down the left: 1, 2, 3.", example: "Row 6 holds everything about Salt 25kg." },
    { term: "column", definition: "A line of cells running down the screen, lettered along the top: A, B, C.", example: "Column B holds the number of boxes of every item." },
    { term: "cell", definition: "One box in the grid, where a row and a column meet. It holds one thing.", example: "B6 holds the salt's number of boxes: 12." },
    { term: "cell address", definition: "A cell's name: its column letter, then its row number.", example: "B6 is column B, row 6." },
    { term: "Name Box", definition: "The small box above the letter A that shows the name of the cell you are on.", example: "Type B9 in the Name Box and press Enter to jump to B9." },
    { term: "formula bar", definition: "The long box above the grid that shows exactly what is in the cell you are on.", example: "Click A2 and the formula bar shows Pallet wrapp, extra p and all." },
    { term: "heading", definition: "The word at the top of a column, in row 1, saying what goes under it.", example: "Boxes is the heading of column B." },
    { term: "ribbon", definition: "The strip of buttons along the top of Excel, grouped on tabs such as Home and Data.", example: "Bold is on the Home tab of the ribbon." },
    { term: "F2", definition: "The key that lets you change part of a cell instead of typing all of it again.", example: "Click A2, press F2, take out one letter, press Enter." },
    { term: "Undo", definition: "Takes back your last change. Ctrl+Z, or the curved arrow at the top left.", example: "Typed 999 by mistake? Ctrl+Z puts the 35 back." },
    { term: "Save As", definition: "Saves a copy with a new name or in a new place. F12, or File then Save As.", example: "Save As Stock count 30-11-2026 keeps a dated copy." },
  ],

  lessons: [
    {
      id: "m4l1",
      title: "Rows, columns and cells",
      short: "Rows and columns",
      minutes: 9,
      learn: [
        {
          h: "Here is a whole spreadsheet",
          body: ["This is Excel, open on Northfield's stock list for aisle A. Every part is numbered, with an arrow to it, and the list under the picture says what each one is for.", "Take a minute to find each number. The sections below go through the ones that matter most: rows, columns and cells."],
          figure: <SheetFigure s={STOCK} parts={WHOLE} label="Excel open on the stock list, with its parts numbered" caption="This is Sarah's stock list, from the practice computer." />,
        },
        {
          h: "Rows go across, columns go down",
          body: ["A row runs across the screen. Rows are numbered down the left (6): 1, 2, 3. Row 6 (8) is everything about one item, Salt 25kg.", "A column runs down the screen. Columns are lettered along the top (5): A, B, C. Column B (9) is one detail, the number of boxes, for every item."],
          figure: <SheetFigure s={STOCK} parts={WHOLE} focus={["numbers", "letters", "row", "column"]} label="Rows and columns" />,
          tip: "Think of a row as one line in a list, and a column as one question asked about every line.",
        },
        {
          h: "A cell is where they meet",
          body: ["Each box in the grid is a cell. Click a cell to select it: a green border goes round it (7), and its row number and column letter light up.", "A cell holds one thing: a word, a number or a date. Typing goes into the selected cell."],
          figure: <SheetFigure s={STOCK} parts={WHOLE} focus={["cell", "numbers", "letters"]} label="A cell" />,
          good: [{ text: "Salt 25kg | 9 | A-05", note: "One thing in each cell." }],
          bad: [{ text: "Salt 25kg 9 boxes A-05", note: "Three things squashed into one cell: Excel cannot sort or add them." }],
        },
        {
          h: "One row for each thing, one column for each detail",
          body: ["In a stock list, each item gets its own row, and each detail about it gets its own column. Row 1 holds the headings, so everyone knows what each column means.", "To find one number, go down column A to the item, then across its row to the column you need."],
          figure: <SheetFigure s={STOCK} parts={WHOLE} focus={["row", "cell"]} label="Finding one number" />,
          tip: "Find the row, then the column. Where they cross is your cell.",
        },
      ],
      doIt: ROWS_DO,
      check: [
        {
          kind: "choice",
          q: "Which way does a row go?",
          options: [
            { text: "Across the screen", correct: true, why: "Rows run across, and are numbered down the left." },
            { text: "Down the screen", why: "That is a column. Columns are lettered along the top." },
            { text: "From the top-left corner", why: "A row is a line across, numbered on the left." },
          ],
        },
        {
          kind: "spot",
          q: "Click the part that tells you the number of the row the selected cell is on.",
          picture: (p) => <SheetSpot {...p} s={SPOT_A} spots={["numbers", "letters", "tabs"]} />,
          spots: [
            { id: "numbers", label: "the row numbers", correct: true, why: "Row numbers run down the left: the selected one is lit." },
            { id: "letters", label: "the column letters", why: "Those are the column letters, along the top. Try another." },
            { id: "tabs", label: "the sheet tabs", why: "Those are the sheets, at the bottom. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "In a stock list, what should one row hold?",
          options: [
            { text: "Everything about one item", correct: true, why: "One row is one thing: its name, its count and where it is." },
            { text: "One detail about every item", why: "That is a column." },
            { text: "As many items as fit", why: "Squashed rows cannot be sorted or counted." },
          ],
        },
      ],
    },
    {
      id: "m4l2",
      title: "Cell addresses like B4",
      short: "Cell addresses",
      minutes: 8,
      learn: [
        {
          h: "Every cell has a name",
          body: ["Here is the same stock list with one cell selected (4). Its name is in the Name Box (1): C7.", "The name comes from the column letter (2) and the row number (3). The rest of this lesson shows how to read it, and how to use it to jump anywhere."],
          figure: <SheetFigure s={ADDR_SETUP} parts={ADDR_PARTS} label="A cell and its name" />,
        },
        {
          h: "Letter first, then number",
          body: ["A cell's name is its column letter, then its row number. C7 is column C, row 7. B4 is column B, row 4.", "It works like a seat in a theatre, or a square on a map: find the letter, then the number."],
          figure: <SheetFigure s={ADDR_SETUP} parts={ADDR_PARTS} focus={["letters", "numbers", "cell"]} label="Column letter, then row number" />,
          good: [{ text: "C7", note: "Column C, row 7." }, { text: "B10", note: "Column B, row 10." }],
          bad: [{ text: "7C", note: "Back to front: the letter always comes first." }],
        },
        {
          h: "The Name Box: see it, and jump to it",
          body: ["The Name Box (1) always shows the name of the cell you are on, so you can check before you type.", "It also takes you places: click in it, type a name such as B9, and press Enter. Excel jumps straight there, however long the list."],
          figure: <SheetFigure s={ADDR_SETUP} parts={ADDR_PARTS} focus={["namebox", "formulabar"]} label="The Name Box" />,
          tip: "Lost? Ctrl+Home takes you back to A1, the top-left cell, from anywhere.",
        },
        {
          h: "Why people use addresses",
          body: ["At work, people send each other cell names all the time: \"B9 needs updating\", \"the total in G13 looks high\". It is the quickest way to point at one number among hundreds.", "Formulas use them too. You will meet those in Module 6."],
          good: [{ text: "\"Can you check C7? I think the pasta has moved.\"" }],
        },
      ],
      doIt: ADDRESS_DO,
      check: [
        {
          kind: "choice",
          q: "What does the cell name D7 mean?",
          options: [
            { text: "Column D, row 7", correct: true, why: "The letter is the column, the number is the row." },
            { text: "Row D, column 7", why: "Rows have numbers and columns have letters." },
            { text: "The 7th cell you typed in", why: "A cell's name is a grid reference, not a count." },
          ],
        },
        {
          kind: "spot",
          q: "Where do you type a cell's name to jump straight to it?",
          picture: (p) => <SheetSpot {...p} s={ADDR_SETUP} spots={["namebox", "formulabar", "file"]} />,
          spots: [
            { id: "namebox", label: "the Name Box", correct: true, why: "Type B9 there and press Enter: Excel jumps to B9." },
            { id: "formulabar", label: "the formula bar", why: "That shows what is in the cell you are on. Typing there changes it. Try another." },
            { id: "file", label: "the title bar", why: "That shows the file's name. Try another." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to change the number in B9.",
          items: ["Click in the Name Box", "Type B9 and press Enter", "Type the new number", "Press Enter"],
          why: "Go to the cell, check you are there, then type over it.",
        },
      ],
    },
    {
      id: "m4l3",
      title: "Typing in and fixing mistakes",
      short: "Typing and fixing",
      minutes: 10,
      learn: [
        {
          h: "Where you type, and where you check",
          body: ["You type into the selected cell (1). Whatever is in it also shows in the formula bar (2), where you can see all of it, however long. The Name Box (3) tells you which cell you are in.", "Before you type, glance at the Name Box. After you type, glance at the cell."],
          figure: <SheetFigure s={RECOUNT} parts={FIX_PARTS} label="Typing into a cell" caption="This is a quick recount of bay C, with a slip in A2." />,
        },
        {
          h: "Type over it: Enter goes down, Tab goes across",
          body: ["Click a cell and start typing. What you type replaces what was there. No need to delete it first.", "Press Enter to finish and move down, or Tab to finish and move right. A whole row can be typed without touching the mouse."],
          figure: <SheetFigure s={RECOUNT} parts={FIX_PARTS} focus={["cell", "namebox"]} label="Typing over a cell" />,
          tip: "Enter down, Tab across. After a row of Tabs, Enter takes you back to the start of the next row.",
        },
        {
          h: "Change part of a cell with F2",
          body: ["To change only part of a cell, like one wrong letter, click it and press F2, or double-click it. Now you are editing, not replacing: a flashing line sits at the end.", "Move along with the arrow keys, fix the letter, and press Enter. You can also click in the formula bar (2) and fix it there."],
          figure: <SheetFigure s={RECOUNT} parts={FIX_PARTS} focus={["cell", "formulabar"]} label="Changing part of a cell" />,
          good: [{ text: "Pallet wrapp: F2, Backspace, Enter", note: "One key fixes it. Retyping the whole name risks a new slip." }],
        },
        {
          h: "Undo, Esc and Delete",
          body: ["Typed over the wrong cell? Ctrl+Z, or Undo (4), takes back your last change. Press it again to go further back.", "Still typing and changed your mind? Esc stops it before it goes in. To empty a cell, click it and press Delete."],
          figure: <SheetFigure s={RECOUNT} parts={FIX_PARTS} focus={["undo"]} label="Undo" />,
          bad: [{ text: "Pressing the space bar to empty a cell", note: "It leaves a space you cannot see. Excel counts it as something, and it can upset filters and totals." }],
        },
        {
          h: "Numbers as numbers, codes the same way every time",
          body: ["Type just the number: 18, not 18 boxes. The heading says what it counts, and Excel can only add up what it reads as a number.", "Watch for look-alikes: a small l is not a 1, and a capital O is not a 0. Keep codes the same way every time: C-03, not C-3."],
          good: [{ text: "18" }, { text: "C-03" }],
          bad: [{ text: "18 boxes" }, { text: "l8", note: "A letter l, not the number one." }, { text: "C-3" }],
        },
      ],
      doIt: FIX_DO,
      check: [
        {
          kind: "choice",
          q: "You click a cell that says 95 and type 120. What happens?",
          options: [
            { text: "It now says 120", correct: true, why: "Typing replaces what was in the cell." },
            { text: "It says 95120", why: "That only happens if you press F2 first, to edit it." },
            { text: "Nothing, until you delete the 95", why: "No need to delete first: just type." },
          ],
        },
        {
          kind: "choice",
          q: "A2 says Labels (1000s). Only the s is wrong. What is the best way to fix it?",
          options: [
            { text: "Click A2, press F2, delete the s", correct: true, why: "F2 changes just part of the cell, so nothing else can slip." },
            { text: "Delete the row and type it again", why: "That throws away the whole row's details." },
            { text: "Press the space bar over the s", why: "That leaves a space in the cell, which Excel still counts." },
          ],
        },
        {
          kind: "spot",
          q: "You typed over the wrong cell. Which button takes it back?",
          picture: (p) => <SheetSpot {...p} s={RECOUNT} spots={["undo", "save", "namebox"]} />,
          spots: [
            { id: "undo", label: "Undo", correct: true, why: "Undo (or Ctrl+Z) puts the cell back as it was." },
            { id: "save", label: "Save", why: "That would save the mistake into the file. Try another." },
            { id: "namebox", label: "the Name Box", why: "That shows which cell you are on. Try another." },
          ],
        },
      ],
    },
    {
      id: "m4l4",
      title: "Sheets and tabs",
      short: "Sheets and tabs",
      minutes: 8,
      learn: [
        {
          h: "One workbook, several sheets",
          body: ["Along the bottom of the workbook are its sheet tabs (1): Aisle A, Aisle B and Aisle C. Each tab is a separate sheet, with its own rows and columns, inside the one file (4).", "The white, underlined tab is the sheet on show. Here it is Aisle C."],
          figure: <SheetFigure s={TABS_SETUP} parts={TABS_PARTS} label="Sheet tabs" caption="This is the Aisle C sheet of the stock list." />,
        },
        {
          h: "Same cell, different sheet, different thing",
          body: ["B4 on Aisle C (3) is the paper cups: 40 boxes. B4 on Aisle A is rice, and on Aisle B it is blue roll.", "So when someone names a cell, check which tab they mean before you change anything. A number on the wrong tab is a wrong number in someone's order."],
          figure: <SheetFigure s={TABS_SETUP} parts={TABS_PARTS} focus={["tabs", "cell"]} label="The same cell on different sheets" />,
          tip: "Look at the tabs before you type. The one on show is white and underlined.",
        },
        {
          h: "Add a sheet and give it a name",
          body: ["The + (2) adds a new, empty sheet. Excel calls it something like Sheet4.", "Double-click its tab, type a name that says what is on it, and press Enter. To delete a sheet nobody uses, right-click its tab and choose Delete."],
          figure: <SheetFigure s={TABS_SETUP} parts={TABS_PARTS} focus={["newsheet", "tabs"]} label="Adding a sheet" />,
          good: [{ text: "Aisle D", note: "Says what is on it." }],
          bad: [{ text: "Sheet4", note: "Nobody knows what is on it without opening it." }],
        },
      ],
      doIt: TABS_DO,
      check: [
        {
          kind: "spot",
          q: "Sarah asks you to fix a number on the Aisle A sheet. Where do you click first?",
          picture: (p) => <SheetSpot {...p} s={TABS_SETUP} spots={["tabs", "fileTab", "namebox"]} />,
          spots: [
            { id: "tabs", label: "the sheet tabs", correct: true, why: "Click the Aisle A tab at the bottom to open that sheet." },
            { id: "fileTab", label: "the File tab", why: "File is for saving and opening. Sheets are on the tabs at the bottom. Try another." },
            { id: "namebox", label: "the Name Box", why: "That finds a cell on the sheet you are already on. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "How do you rename a sheet from Sheet4 to Aisle D?",
          options: [
            { text: "Double-click its tab and type the name", correct: true, why: "Double-click, type Aisle D, press Enter." },
            { text: "Save the workbook as Aisle D", why: "That renames the whole file, not the sheet in it." },
            { text: "Type Aisle D in cell A1", why: "That only puts words in a cell. The tab keeps its name." },
          ],
        },
        {
          kind: "choice",
          q: "You changed a number, then noticed you were on the wrong tab. What do you do?",
          options: [
            { text: "Press Ctrl+Z, then change it on the right tab", correct: true, why: "Undo puts the wrong sheet back. Then make the change where it belongs." },
            { text: "Leave it: the right tab is close enough", why: "That sheet now has a wrong number, and someone will order from it." },
            { text: "Delete the wrong tab", why: "That deletes a whole aisle's counts." },
          ],
        },
      ],
    },
    {
      id: "m4l5",
      title: "Saving your work",
      short: "Saving",
      minutes: 9,
      learn: [
        {
          h: "How to tell if it is saved",
          body: ["The top of the window shows the file's name and whether it is saved (1). Not saved means there are changes (4) that the file does not have yet: only this window has them.", "Save (2) sits at the top left. Ctrl+S does the same."],
          figure: <SheetFigure s={SAVE_SETUP} parts={SAVE_PARTS} label="Saved or not saved" caption="This is the stock list with one change not saved yet." />,
        },
        {
          h: "Save: update the file where it lives",
          body: ["Save (or Ctrl+S) writes your changes into the same file, in the same place. Use it when you have changed a file that already exists, like the team's stock list.", "Then everyone who opens it sees the new numbers."],
          figure: <SheetFigure s={SAVE_SETUP} parts={SAVE_PARTS} focus={["save", "file"]} label="Save" />,
          tip: "Press Ctrl+S every few minutes. It costs nothing.",
        },
        {
          h: "Save As: a copy, with a new name or a new place",
          body: ["Save As, on the File tab (3) or F12, asks where to put the file and what to call it. Use it for a brand-new workbook, or when you mean to keep a separate copy.", "Give it a name that says what it is and when: a file name cannot have a / in it, so write dates with dashes."],
          figure: <SheetFigure s={SAVE_SETUP} parts={SAVE_PARTS} focus={["fileTab"]} label="Save As" />,
          good: [{ text: "Documents > Stock > Stock count 30-11-2026" }],
          bad: [{ text: "Book1, in Downloads", note: "Nobody will know what it is, or think to look there." }],
        },
        {
          h: "Closing: read the box",
          body: ["Close a workbook with changes in it, and Excel asks whether to save them. Save keeps your changes. Don't Save throws them away. Cancel keeps Excel open.", "Read it before you click: Don't Save cannot be undone."],
          bad: [{ text: "Clicking Don't Save without reading", note: "Everything since you last saved is gone." }],
        },
      ],
      doIt: SAVE_DO,
      check: [
        {
          kind: "choice",
          q: "You have updated the team's existing stock list. What do you press?",
          options: [
            { text: "Save (Ctrl+S)", correct: true, why: "Save updates the file where it already lives." },
            { text: "Save As, with a new name", why: "That makes a second copy, and the team's file keeps the old numbers." },
            { text: "Close: Excel saves by itself", why: "Not always. Closing asks, and Don't Save loses your changes." },
          ],
        },
        {
          kind: "spot",
          q: "Which part tells you there are changes the file does not have yet?",
          picture: (p) => <SheetSpot {...p} s={SAVE_SETUP} spots={["file", "tabs", "formulabar"]} />,
          spots: [
            { id: "file", label: "the title bar", correct: true, why: "It says Not saved after the file's name." },
            { id: "tabs", label: "the sheet tabs", why: "Those are the sheets. Try another." },
            { id: "formulabar", label: "the formula bar", why: "That shows what is in one cell. Try another." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to keep a dated copy of the stock list.",
          items: ["Press F12 (Save As)", "Open Documents, then Stock", "Type Stock count 30-11-2026 as the name", "Press Save"],
          why: "The place first, then the name, then Save.",
        },
      ],
    },
  ],

  cheatsheet: {
    title: "What a spreadsheet is: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "The Excel window, with its parts named",
      caption: "The numbers here are the ones the cards below point to. Tap a row under the picture to light that part up.",
      picture: <SheetFigure s={STOCK} parts={WHOLE} label="Excel with its parts numbered" />,
    },
    groups: [
      {
        heading: "Finding your way",
        entries: [
          { code: "B6", what: "A cell's name: column letter, then row number.", example: "B6 is column B, row 6: the salt's boxes." },
          { code: "Name Box", what: "Shows the cell you are on (3 in the picture). Type a name there and press Enter to jump to it.", example: "Type B9, press Enter." },
          { code: "Ctrl + Home", what: "Back to A1, the top-left cell.", example: "Lost at row 400? Ctrl+Home." },
          { code: "Sheet tabs", what: "The sheets in a workbook, at the bottom (10 in the picture). Click one to open it.", example: "Aisle C, for aisle C's counts." },
          { code: "+", what: "Adds a new sheet. Double-click its tab to name it.", example: "+, then name it Aisle D." },
        ],
      },
      {
        heading: "Typing and fixing",
        entries: [
          { code: "Enter", what: "Finishes typing and moves down.", example: "Type 12, press Enter." },
          { code: "Tab", what: "Finishes typing and moves right.", example: "Date, Tab, supplier, Tab..." },
          { code: "F2", what: "Change part of a cell instead of typing it all again. Double-click does the same.", example: "Pallet wrapp: F2, Backspace, Enter." },
          { code: "Delete", what: "Empties the selected cell. Never the space bar.", example: "A stray note in D7: click it, Delete." },
          { code: "Esc", what: "Stops typing before it goes in. The cell stays as it was.", example: "Started typing in the wrong cell? Esc." },
        ],
      },
      {
        heading: "When something goes wrong",
        entries: [
          { code: "Ctrl + Z", what: "Undo: takes back your last change. Press again to go further back.", example: "Typed 999 by mistake? Ctrl+Z." },
          { code: "Ctrl + S", what: "Saves the file where it lives.", example: "After every few changes." },
          { code: "F12", what: "Save As: a copy with a new name or in a new place.", example: "Stock count 30-11-2026, in Documents > Stock." },
          { code: "Wrong tab?", what: "Ctrl+Z, then click the right tab and make the change there.", example: "26 went on Aisle A: undo, then Aisle B." },
          { code: "Lost a file?", what: "File Explorer, Documents, then the folder you saved it in.", example: "Documents > Stock > Stock count 30-11-2026." },
        ],
      },
    ],
  },

  takeaway: "Find the row, then the column; fix slips the right way; check the tab; and save where the team will look.",
  outcomes: ["Find any cell by its row and column, and say its name", "Jump straight to a cell with the Name Box", "Fix slips the right way: retype, F2, Undo or Delete", "Work across sheets, save in place, keep a dated copy, and close without losing anything"],
  next: { id: "m5", title: "Putting business data in", blurb: "Type real business data in so people can trust it, sort it and find what they need." },
};

export default m4;
