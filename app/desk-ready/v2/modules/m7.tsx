"use client";

import type { CSSProperties } from "react";
import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { Figure, type FigPart } from "../shell/Figure";
import { SheetFigure, SheetSpot, sheetParts, type SheetSetup } from "./xlFigures";
import { ANSWER_DO, CHART_DO, COLOUR_DO, SEND_DO, WRONG_DO } from "./m7Steps";

/* Module 7, v2: What the numbers mean. Spotting data that cannot be right
 * and fixing it at its source, colour rules that point things out, one
 * clear chart, answering the question actually asked, and sending the
 * answer by email with the saved sheet attached, all done for real in the
 * practice Excel and Outlook on Northfield's weekly sales and delivery log.
 * Wording carries over the good parts of v1 (lessons/m7.tsx). Welcome
 * facts checked at source on 3 December 2026: "Quantifying the UK Data
 * Skills Gap", DCMS, GOV.UK, 18 May 2021, executive summary: "Top 10 skills
 * businesses say their sector has insufficient skills in": data
 * visualisation, 23% of businesses; "Seven in ten (70%) workers interviewed
 * expressed interest in seeking out data skills training". */

/* ── the pictures ──────────────────────────────────────────────────── */

const RED_FILL = "#FFC7CE";
const RED_TEXT = "#9C0006";
const YEL_FILL = "#FFEB9C";
const YEL_TEXT = "#9C5700";
const WRONG_TINT = "#FDE2E4";

/* Last week's sales, as typed in a hurry. */
const WRONG: SheetSetup = {
  file: "Weekly sales 23-11-2026.xlsx",
  sheets: ["Week of 23 Nov", "Week of 16 Nov"],
  grid: [
    ["Date", "Day", "Customer", "Order no", "Value"],
    ["23/11/2026", "Monday", "Kent Bakery", 4501, "£284.00"],
    ["23/11/2026", "Monday", "Bright Cafe", 4502, "£1,080.00"],
    ["24/11/2026", "Tuesday", "Oak Street Deli", 4503, "£29.97"],
    ["24/11/2026", "Tuesday", "Harlow Foods", 4504, "£54.00"],
    ["25/11/2025", "Wednesday", "Bright Cafe", 4505, "£126.50"],
    ["25/11/2026", "Wednesday", "Corner Kitchen", 4506, "£68.40"],
    ["26/11/2026", "Thursday", "Kent Bakery", 4507, "168"],
  ],
  widths: [92, 90, 130, 72, 96],
  sel: [2, 4],
  tints: [
    [2, 4, WRONG_TINT],
    [7, 4, WRONG_TINT],
    [5, 0, WRONG_TINT],
  ],
};
/* The text number drawn on the left of its cell, as Excel shows it. */
const WRONG_DRAWN: SheetSetup = { ...WRONG, grid: WRONG.grid.map((r, i) => (i === 7 ? [...r.slice(0, 4), "168 "] : r)) };
const WRONG_PARTS = sheetParts(WRONG_DRAWN, [
  ["tint", { name: "Too big", what: "£1,080.00 when every other order is under £600. The order form says £108.00: an extra 0." }],
  ["tint3", { name: "Impossible", what: "25/11/2025: last year, in a sheet of last week's orders. The order form says 2026." }],
  ["tint2", { name: "Text, not a number", what: "168 sits on the left of its cell: Excel kept it as text, so the total leaves it out." }],
]);
const TOTAL_ROW: SheetSetup = {
  ...WRONG_DRAWN,
  rowNums: [1, 9, 10, 11, 12, 13, 14, 15],
  frozen: true,
  grid: [
    ["Date", "Day", "Customer", "Order no", "Value"],
    ["26/11/2026", "Thursday", "Oak Street Deli", 4508, "£215.00"],
    ["26/11/2026", "Thursday", "Harlow Foods", 4509, "£43.20"],
    ["27/11/2026", "Friday", "Bright Cafe", 4510, "£115.68"],
    ["27/11/2026", "Friday", "Kent Bakery", 4511, "£512.00"],
    ["27/11/2026", "Friday", "The Green Room", 4512, "£96.00"],
    [],
    ["Total", null, null, null, "£2,624.75"],
  ],
  sel: [7, 4],
  formula: "=SUM(E2:E13)",
  tints: undefined,
};
const TOTAL_PARTS = sheetParts(TOTAL_ROW, [
  ["formulabar", { name: "The total is a formula", what: "=SUM(E2:E13). It adds up correctly: what it adds up is wrong." }],
  ["cell", { name: "The total", what: "£2,624.75: too big by £804.00. Fix the numbers above it, and it puts itself right." }],
]);

/* November's delivery log with two colour rules. */
const CF: SheetSetup = {
  file: "Delivery log.xlsx",
  sheets: ["November"],
  col0: 4,
  grid: [
    ["Number expected", "Number received", "Number missing", "Status", "Value"],
    [40, 40, 0, "On time", "£620.00"],
    [8, 8, 0, "On time", "£384.00"],
    [25, 25, 0, "Late", "£450.00"],
    [12, 10, 2, "On time", "£576.00"],
    [40, 40, 0, "Late", "£620.00"],
    [30, 30, 0, "On time", "£540.00"],
    [20, 18, 2, "On time", "£228.00"],
  ],
  widths: [118, 118, 112, 96, 96],
  sel: [3, 3],
  tints: [
    [3, 3, RED_FILL, RED_TEXT],
    [4, 4, YEL_FILL, YEL_TEXT],
    [5, 3, RED_FILL, RED_TEXT],
    [1, 4, YEL_FILL, YEL_TEXT],
    [5, 4, YEL_FILL, YEL_TEXT],
    [6, 4, YEL_FILL, YEL_TEXT],
  ],
};
const CF_PARTS = sheetParts(CF, [
  ["condFmt", { name: "Conditional Formatting", what: "On the Home tab. Highlight Cells Rules colours the cells that match a rule." }],
  ["tint", { name: "Red: late", what: "A rule colours every Status that says Late. Change one to Late and it turns red by itself." }],
  ["tint2", { name: "Yellow: over £500", what: "A second rule, a second colour: values greater than 500." }],
]);

/* Sales by day, with its chart. */
const DAYS_GRID: (string | number | null)[][] = [
  ["Day", "Sales"],
  ["Monday", "£392.00"],
  ["Tuesday", "£83.97"],
  ["Wednesday", "£194.90"],
  ["Thursday", "£426.20"],
  ["Friday", "£723.68"],
  ["Total", "£1,820.75"],
];
const CHART_SHEET: SheetSetup = {
  file: "Weekly sales 23-11-2026.xlsx",
  sheets: ["Week of 23 Nov", "Week of 16 Nov"],
  ribbon: "insert",
  col0: 6,
  grid: DAYS_GRID,
  widths: [92, 96],
  sel: [0, 0],
  refs: [
    { at: [1, 0, 5, 0], color: "#8A3FB8" },
    { at: [1, 1, 5, 1], color: "#2A6FDB" },
  ],
  chart: { x: 244, y: 164, w: 388, h: 164, title: "Sales by day, week of 23 November 2026", cats: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], vals: [392, 83.97, 194.9, 426.2, 723.68], selected: true },
};
const CHART_PARTS = sheetParts(CHART_SHEET, [
  ["chartColumn", { name: "Column chart", what: "On the Insert tab: Insert Column or Bar Chart, then Clustered Column." }],
  ["refs", { name: "The cells it shows", what: "G1 to H6: the days and their sales. Not the Total row." }],
  ["chartTitle", { name: "The title", what: "Says what and when: Sales by day, week of 23 November 2026." }],
  ["bars", { name: "The bars", what: "One for each day. Friday stands out without reading a number." }],
]);

/* Daniel's questions, answered beside the table. */
const ANSWERS: SheetSetup = {
  file: "Weekly sales 23-11-2026.xlsx",
  sheets: ["Week of 23 Nov", "Week of 16 Nov"],
  col0: 6,
  grid: [
    ["Day", "Sales", null, "Daniel's questions"],
    ["Monday", "£392.00", null, "Total taken last week", "£1,820.75"],
    ["Tuesday", "£83.97", null, "Best day's takings", "£723.68"],
    ["Wednesday", "£194.90", null, "Orders over £250", 2],
    ["Thursday", "£426.20"],
    ["Friday", "£723.68"],
    ["Total", "£1,820.75"],
  ],
  widths: [92, 96, 20, 172, 100],
  sel: [2, 4],
  formula: "=MAX(H2:H6)",
  refs: [{ at: [1, 1, 5, 1], color: "#2A6FDB" }],
};
const ANSWER_PARTS = sheetParts(ANSWERS, [
  ["tabs", { name: "The right tab", what: "Week of 23 Nov is last week. Week of 16 Nov, beside it, is the week before: easy to answer from by mistake." }],
  ["refs", { name: "The right column", what: "H2 to H6, the day totals: the question was about days, not single orders." }],
  ["cell", { name: "The answer", what: "=MAX(H2:H6): £723.68, Friday. A formula, so it stays right." }],
]);

/* The reply to Daniel, answer first. */
const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const MW = 600;
const MH = 372;
const a = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: UI, ...extra });
function MailPicture() {
  const line = (y: number, t: string, extra?: CSSProperties) => (
    <span style={a(28, y, MW - 50, 20, { fontSize: 13, color: "#242424", whiteSpace: "nowrap", lineHeight: "20px", ...extra })}>{t}</span>
  );
  return (
    <>
      <div style={a(0, 0, MW, MH, { background: "#fff", border: "1px solid #d1d1d1", borderRadius: 8 })} />
      <div style={a(0, 0, MW, 44, { background: "#f5f5f5", borderBottom: "1px solid #e0e0e0", borderRadius: "8px 8px 0 0" })} />
      <span style={a(14, 8, 74, 28, { background: "#0f6cbd", color: "#fff", borderRadius: 4, fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 })}>
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden>
          <path d="M1.5 8 L14.5 2 L10.5 14 L8 9 Z" fill="#fff" />
        </svg>
        Send
      </span>
      <span style={a(100, 12, 120, 20, { fontSize: 12.5, color: "#424242", lineHeight: "20px" })}>Discard</span>
      <span style={a(170, 12, 140, 20, { fontSize: 12.5, color: "#424242", lineHeight: "20px" })}>Attach file</span>
      <span style={a(28, 56, 30, 22, { fontSize: 13, color: "#616161", lineHeight: "22px" })}>To</span>
      <span style={a(62, 56, 132, 22, { fontSize: 12.5, color: "#242424", background: "#ebf3fc", borderRadius: 11, display: "flex", alignItems: "center", padding: "0 10px" })}>Daniel Okafor</span>
      <span style={a(14, 84, MW - 28, 1, { background: "#e0e0e0" })} />
      <span style={a(28, 92, MW - 56, 22, { fontSize: 13, color: "#242424", lineHeight: "22px" })}>RE: Last week&apos;s sales</span>
      <span style={a(14, 120, MW - 28, 1, { background: "#e0e0e0" })} />
      <span style={a(28, 130, 248, 36, { border: "1px solid #d1d1d1", borderRadius: 4, display: "flex", alignItems: "center", gap: 8, padding: "0 10px", fontSize: 12.5, color: "#242424" })}>
        <span style={{ width: 18, height: 18, borderRadius: 3, background: "#107c41", color: "#fff", fontSize: 10, fontWeight: 700, display: "grid", placeItems: "center" }}>X</span>
        Weekly sales 23-11-2026.xlsx
      </span>
      {line(182, "Hi Daniel,")}
      {line(206, "Last week we took £1,829.75, and Friday was the best day with £732.68.", { fontWeight: 600 })}
      {line(230, "The updated sheet is attached, with order 4511 corrected.")}
      {line(258, "Thanks,")}
      {line(278, "Jordan")}
      <span style={a(28, 308, MW - 56, 1, { background: "#e0e0e0" })} />
      {line(316, "From: Daniel Okafor   Sent: Monday 30 November 2026", { color: "#616161", fontSize: 12 })}
      {line(336, "Could you let me know what we took last week, and which was the best day?", { color: "#616161", fontSize: 12 })}
    </>
  );
}
const MAIL_PARTS: FigPart[] = [
  { k: "to", n: 1, name: "To: Daniel", what: "Reply, not New mail: it goes to Daniel and stays joined to his question.", at: [23, 67], side: "left", box: [26, 54, 172, 26] },
  { k: "attach", n: 2, name: "The saved sheet", what: "Attached after you pressed Ctrl+S, so it has your correction in it.", at: [25, 148], side: "left", box: [26, 128, 252, 40] },
  { k: "answer", n: 3, name: "The answer, first", what: "Straight after Hi Daniel: the figure he asked for, and the best day. Busy people may read nothing else.", at: [23, 216], side: "left", box: [26, 204, 520, 24] },
  { k: "question", n: 4, name: "His question", what: "Underneath, as Reply keeps it: anyone reading can see what you were asked.", at: [23, 336], side: "left", box: [26, 312, 548, 46] },
];
function MailFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of the new Outlook for Windows, the email program on most work computers, with a reply being written." width={MW} height={MH} parts={MAIL_PARTS} focus={focus} label="A reply with the answer first" route="elbow">
      <MailPicture />
    </Figure>
  );
}

const m7: ModuleDefV2 = {
  id: "m7",
  number: 7,
  part: 2,
  partLabel: "Part 2: Spreadsheets",
  title: "What the numbers mean",

  welcome: {
    tag: "Turn a sheet of numbers into an answer someone can act on: catch what cannot be right, make the important numbers stand out, chart them, and send the answer.",
    hero: { open: ["excel:Documents/Deliveries/Delivery log.xlsx"], caption: "A practice copy of Excel on Windows 11, open on November's delivery log. Every delivery in it is pretend." },
    primer: {
      term: "Reading the numbers",
      what: "A spreadsheet only helps once someone can act on it. That means numbers you have checked, the important ones easy to see, and a short answer to the question that was asked, with the figure in it.",
      key: "Enter",
      example: "Daniel asks what the warehouse took last week. You check the sheet, find the total in the right column, and reply: Last week we took £1,829.75, and Friday was the best day.",
      returns: "Daniel reads one line, gets the number he needs, and the sheet is attached if he wants the detail. That is what this module teaches.",
    },
    outcomes: ["Spot a number that cannot be right, and fix it where it starts", "Make the numbers that matter stand out with colour that keeps up by itself", "Draw one clear chart with a title that says what and when", "Answer the question asked, and send it with the saved sheet"],
    tools: [
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "Where the numbers are checked, coloured, charted and read.", here: true },
      { name: "Outlook", color: BRAND.outlook, glyph: "mail", blurb: "Where the answer goes back to the person who asked, with the sheet attached." },
      { name: "Paperwork", color: BRAND.keyboard, glyph: "doc", blurb: "The order forms on your desk: the place to check a number that looks wrong." },
      { name: "File Explorer", color: BRAND.explorer, glyph: "folder", blurb: "Documents, then Sales: where the weekly sales sheet lives." },
    ],
    why: "Managers rarely want a spreadsheet. They want an answer: how much, how many, which one, with a number they can trust. The person who catches the extra 0 before it reaches the boss, makes the problem deliveries jump out in red, and replies with the figure in the first line is the person who gets asked again. Those are the everyday skills this module practises.",
    whyPunch: "Check it. Show it. Say the number first.",
    clipping: {
      kicker: "From the research",
      fact: "Almost a quarter of UK businesses say their sector is short of data visualisation skills.",
      detail: "In a survey of UK businesses, 23% said their sector had insufficient skills in data visualisation: showing numbers as charts and pictures.",
      source: "Quantifying the UK Data Skills Gap, Department for Digital, Culture, Media and Sport, published 18 May 2021.",
    },
    now: {
      stat: "70%",
      label: "of workers interviewed wanted training in data skills.",
      body: "Most people at work would like to be better with data. Checking numbers, charting them and answering clearly are the first steps, and you are taking them here.",
      source: "Quantifying the UK Data Skills Gap, Department for Digital, Culture, Media and Sport, published 18 May 2021.",
    },
    jobs: ["Office administrator", "Sales administrator", "Data entry clerk", "Purchasing assistant", "Operations assistant", "Reporting assistant", "Accounts assistant"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Last week's sales sheet was typed in a hurry and its total looks wrong. Today you find what cannot be right, colour the problems in the delivery log, chart last week's sales, answer Daniel's questions, and send him the answer with the sheet.",
    note: "Morning! I don't need spreadsheets, I need answers I can trust: how much, which day, how many. Check the numbers first, make the important ones easy to see, and when I ask a question, give me the figure in the first line.",
    where: "Your desk PC",
    using: "Excel and Outlook on Windows 11",
  },

  glossary: [
    { term: "source", definition: "The paperwork a number was typed from: an order form, an invoice, a delivery note.", example: "Order form 4502 says £108.00." },
    { term: "symptom", definition: "Where a problem shows, rather than where it starts.", example: "A total that is too big is a symptom; the extra 0 is the cause." },
    { term: "conditional formatting", definition: "A rule that colours cells by what is in them, and keeps colouring as the numbers change.", example: "Every Late in red." },
    { term: "Highlight Cells Rules", definition: "Ready-made colour rules under Conditional Formatting: Greater Than, Text that Contains and more.", example: "Greater Than 500." },
    { term: "key", definition: "A line on the sheet that says what each colour means.", example: "Key: red means late, yellow means over £500." },
    { term: "chart", definition: "A picture of numbers, drawn by Excel from the cells you select.", example: "A column chart of sales by day." },
    { term: "column chart", definition: "Upright bars, one for each thing, side by side: good for comparing.", example: "Five bars, Monday to Friday." },
    { term: "chart title", definition: "The words at the top of a chart, saying what it shows and when.", example: "Sales by day, week of 23 November 2026." },
    { term: "MAX", definition: "A function that finds the biggest number in a range.", example: "=MAX(H2:H6) finds the best day's takings." },
    { term: "Reply", definition: "Answers an email: it goes back to the sender, joined to their message.", example: "Reply to Daniel's email with the answer." },
  ],

  lessons: [
    {
      id: "m7l1",
      title: "Spotting data that looks wrong",
      short: "Looks wrong",
      minutes: 11,
      learn: [
        {
          h: "Three things in this sheet cannot be right",
          body: ["This is last week's sales sheet, typed in a hurry. It looks fine at a glance, but three things in it are wrong, shaded here.", "An order far bigger than the rest (1), a date in the wrong year (2), and a number Excel is keeping as text (3)."],
          figure: <SheetFigure s={WRONG_DRAWN} parts={WRONG_PARTS} label="Three things that cannot be right" caption="This is last week's sales sheet, with the three problems shaded." />,
        },
        {
          h: "Too big, too small, or impossible",
          body: ["Look for a number far bigger or smaller than the ones around it: £1,080 when every other order is under £600 usually means an extra 0.", "Look for things that cannot be: a date in the wrong year or month, 31 September, a minus number of boxes."],
          bad: [
            { text: "£1,080.00", note: "Ten times the order form: an extra 0." },
            { text: "25/11/2025", note: "Last year, in last week's sheet." },
          ],
        },
        {
          h: "A number kept as text is left out",
          body: ["Numbers sit on the right of a cell; text on the left (3). A number typed with an apostrophe, or a space in it, is kept as text, and SUM quietly leaves it out.", "Type it again as a plain number and the total counts it."],
          figure: <SheetFigure s={WRONG_DRAWN} parts={WRONG_PARTS} focus={["tint2"]} label="A number kept as text" />,
        },
        {
          h: "Fix the cause, not the total",
          body: ["When a total looks wrong (2), the total is rarely the problem: it is a formula (1), adding up what is above it. Find the number that is wrong and fix that.", "Never type a total over the formula. It hides the mistake today and is wrong again the next time a number changes. And check the order form before you change anything: do not guess."],
          figure: <SheetFigure s={TOTAL_ROW} parts={TOTAL_PARTS} label="The total" caption="This is the same sheet, with the heading row frozen and scrolled down to the total." />,
          tip: "If you cannot check a number against its paperwork, do not change it: flag it to the person who owns the sheet.",
        },
      ],
      doIt: WRONG_DO,
      check: [
        {
          kind: "choice",
          q: "Every order is under £600, but one says £1,080. What do you do?",
          options: [
            { text: "Check its order form, then fix the value", correct: true, why: "Check the source first; it is probably £108." },
            { text: "Change it to £108, it is obviously wrong", why: "Probably, but check the order form first: it might really be £1,080." },
            { text: "Type the right total over the total", why: "That hides the mistake, and the total stops working." },
          ],
        },
        {
          kind: "choice",
          q: "One value sits on the left of its cell. Why does that matter?",
          options: [
            { text: "It is text, so SUM leaves it out", correct: true, why: "Numbers sit on the right. Text is not added up." },
            { text: "It is in bold", why: "Left or right says what Excel thinks it is, not how it looks." },
            { text: "It does not matter", why: "The total is wrong without it." },
          ],
        },
        {
          kind: "spot",
          q: "Which of these cannot be right?",
          picture: (p) => <SheetSpot {...p} s={{ ...WRONG_DRAWN, tints: WRONG_DRAWN.tints?.map(([r, c]) => [r, c, "transparent"] as [number, number, string]) }} spots={["tint3", "headings", "namebox"]} />,
          spots: [
            { id: "tint3", label: "25/11/2025", correct: true, why: "Last year, in a sheet of last week's orders." },
            { id: "headings", label: "the headings", why: "Those are fine. Try another." },
            { id: "namebox", label: "the Name Box", why: "That shows the cell you are on. Try another." },
          ],
        },
      ],
    },
    {
      id: "m7l2",
      title: "Colour that points things out",
      short: "Colour",
      minutes: 10,
      learn: [
        {
          h: "Colour that does the looking for you",
          body: ["This is November's delivery log with two colour rules on it: Late in red (2), and values over £500 in yellow (3). Conditional Formatting (1), on the Home tab, made them.", "Change a delivery to Late and it turns red by itself. That is the difference from colouring cells by hand."],
          figure: <SheetFigure s={CF} parts={CF_PARTS} label="Two colour rules" caption="This is November's delivery log, scrolled to the right." />,
        },
        {
          h: "Select just the cells, then set the rule",
          body: ["Select exactly the cells the rule is for: H2 to H13, not the heading, and never a total (a total is always big, so it would light up too).", "Then Conditional Formatting, Highlight Cells Rules, and the rule: Text that Contains for words, Greater Than for numbers. Type what to look for, choose a colour, OK."],
          figure: <SheetFigure s={CF} parts={CF_PARTS} focus={["condFmt", "tint"]} label="Setting a rule" />,
          good: [{ text: "H2:H13, Text that Contains: Late" }],
          bad: [{ text: "The whole sheet, Greater Than 500", note: "Every big number anywhere lights up, including totals and counts." }],
        },
        {
          h: "One colour, one meaning",
          body: ["Use each colour for one thing only: red means late, yellow means over £500. If both were red, nobody could tell why a cell was red.", "And keep it to a few colours. A sheet in five colours tells nobody anything."],
          figure: <SheetFigure s={CF} parts={CF_PARTS} focus={["tint", "tint2"]} label="Two colours, two meanings" />,
        },
        {
          h: "Say what the colours mean",
          body: ["Put a key on the sheet: Key: red means late, yellow means over £500. And say it in the email when you send it.", "Some people cannot tell red from green, so colour should never be the only clue."],
          tip: "Odd values often jump out once they are coloured: that is how an extra 0 gets caught.",
        },
      ],
      doIt: COLOUR_DO,
      check: [
        {
          kind: "choice",
          q: "Why use a colour rule rather than colouring cells by hand?",
          options: [
            { text: "It keeps up when the numbers change", correct: true, why: "Change a value and the colour follows." },
            { text: "It looks nicer", why: "Looks are not the point: keeping right is." },
            { text: "You cannot colour by hand", why: "You can; it just goes out of date." },
          ],
        },
        {
          kind: "spot",
          q: "Which button makes a colour rule?",
          picture: (p) => <SheetSpot {...p} s={CF} spots={["condFmt", "autosum", "percent"]} />,
          spots: [
            { id: "condFmt", label: "Conditional Formatting", correct: true, why: "Then Highlight Cells Rules." },
            { id: "autosum", label: "AutoSum", why: "That adds up. Try another." },
            { id: "percent", label: "%", why: "That shows a number as a percentage. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Late deliveries are red. How should you show deliveries over £500?",
          options: [
            { text: "In a different colour, with a key", correct: true, why: "One colour, one meaning, written down." },
            { text: "Red as well", why: "Then nobody can tell late from big." },
            { text: "In five shades of red", why: "Nobody will remember what each shade means." },
          ],
        },
      ],
    },
    {
      id: "m7l3",
      title: "One simple chart",
      short: "A chart",
      minutes: 10,
      learn: [
        {
          h: "Here is a column chart",
          body: ["A column chart turns numbers into bars you can compare at a glance (4). This one shows last week's sales by day, from the cells boxed in colour (2).", "It was made with one button on the Insert tab (1), and its title (3) says what it shows and when. Without reading a number, you can see Friday was the best day."],
          figure: <SheetFigure s={CHART_SHEET} parts={CHART_PARTS} label="A column chart" caption="This is last week's sales sheet, scrolled to the sales by day, with its chart selected." />,
        },
        {
          h: "Select the right cells first",
          body: ["Select the labels and the numbers together: the days and their sales, G1 to H6, headings and all. Excel puts the days along the bottom and the numbers up the side.", "Leave out the total: as a bar it towers over the days and squashes them flat. And never select the whole sheet."],
          figure: <SheetFigure s={CHART_SHEET} parts={CHART_PARTS} focus={["refs", "chartColumn"]} label="The cells a chart shows" />,
          bad: [{ text: "G1:H7", note: "Takes in the Total row." }, { text: "A1:H15", note: "Everything: a muddle of bars." }],
        },
        {
          h: "The title says what and when",
          body: ["Chart Title, or just Sales, tells nobody which week it is. Click the chart, click its title, and type what it shows and when.", "Then move the chart somewhere it hides no numbers: drag it by its edge."],
          figure: <SheetFigure s={CHART_SHEET} parts={CHART_PARTS} focus={["chartTitle"]} label="The chart title" />,
          good: [{ text: "Sales by day, week of 23 November 2026" }],
          bad: [{ text: "Chart Title" }, { text: "Sales" }],
        },
        {
          h: "Keep it simple",
          body: ["One chart, one point. A column chart compares a few things side by side: days, customers, suppliers.", "Leave out 3D, shadows and extra colours: they make it harder to read, not easier."],
        },
      ],
      doIt: CHART_DO,
      check: [
        {
          kind: "choice",
          q: "What is a column chart good for?",
          options: [
            { text: "Comparing a few things side by side", correct: true, why: "The tallest and shortest are obvious at a glance." },
            { text: "Showing every number in a sheet", why: "A table does that better." },
            { text: "Making a sheet look busy", why: "Charts are for clarity, not decoration." },
          ],
        },
        {
          kind: "choice",
          q: "Which is the best chart title?",
          options: [
            { text: "Sales by day, week of 23 November 2026", correct: true, why: "What, and when." },
            { text: "Chart Title", why: "It says nothing." },
            { text: "Sales", why: "Which sales? Which week?" },
          ],
        },
        {
          kind: "spot",
          q: "Which button inserts a column chart?",
          picture: (p) => <SheetSpot {...p} s={CHART_SHEET} spots={["chartColumn", "recCharts", "chartTitle"]} />,
          spots: [
            { id: "chartColumn", label: "Insert Column or Bar Chart", correct: true, why: "Then Clustered Column." },
            { id: "recCharts", label: "Recommended Charts", why: "That lets Excel suggest one. It works, but here you know which you want. Try another." },
            { id: "chartTitle", label: "the chart title", why: "That is on the chart already. Try another." },
          ],
        },
      ],
    },
    {
      id: "m7l4",
      title: "Answering the question",
      short: "Answer it",
      minutes: 10,
      learn: [
        {
          h: "The right tab, the right column",
          body: ["Daniel asks: \"How much did our best day take?\" The answer is in the day totals (2), on the Week of 23 Nov tab (1). The tab beside it is the week before: easy to answer from by mistake.", "The answer goes in as a formula (3), =MAX(H2:H6), so it stays right if an order changes."],
          figure: <SheetFigure s={ANSWERS} parts={ANSWER_PARTS} label="Answering from the right place" caption="This is last week's sales sheet, scrolled to the right." />,
        },
        {
          h: "Read the question twice",
          body: ["\"Best day\" and \"biggest order\" sound alike, but have different answers: Friday took £723.68 altogether, while the biggest single order was £512.00.", "Underline the important word: day, order, last week, over £250."],
          bad: [{ text: "=MAX(E2:E13)", note: "The biggest single order, not the best day." }],
        },
        {
          h: "Check the heading and the tab",
          body: ["Before you answer, check the heading of the column your answer came from, and the tab at the bottom.", "Answering from the week before, or from the wrong column, gives a real-looking number that is simply wrong."],
          figure: <SheetFigure s={ANSWERS} parts={ANSWER_PARTS} focus={["tabs", "refs"]} label="Check the tab and the column" />,
        },
        {
          h: "Answer first, with the number",
          body: ["Say the answer first, with its number. Then one more line if it helps. Leave out how you worked it out unless you are asked.", "A number is what someone can act on: \"quite a lot\" is not an answer."],
          good: [{ text: "Last week we took £1,820.75, and Friday was the best day with £723.68." }],
          bad: [{ text: "Sales were pretty good last week, especially towards the end." }],
        },
      ],
      doIt: ANSWER_DO,
      check: [
        {
          kind: "choice",
          q: "Daniel asks for the best day. Friday's orders came to £723.68; the biggest single order was £512.00. What is the answer?",
          options: [
            { text: "Friday, £723.68", correct: true, why: "The best day is the biggest day total." },
            { text: "£512.00", why: "That is one order, not a day." },
            { text: "Monday, the first day", why: "First is not best." },
          ],
        },
        {
          kind: "spot",
          q: "Daniel asked about last week. What do you check before you answer?",
          picture: (p) => <SheetSpot {...p} s={ANSWERS} spots={["tabs", "file", "formulabar"]} />,
          spots: [
            { id: "tabs", label: "the sheet tab", correct: true, why: "Week of 23 Nov, not the week before." },
            { id: "file", label: "the file name", why: "That is the whole workbook; the weeks are on its tabs. Try another." },
            { id: "formulabar", label: "the formula bar", why: "That shows one cell's formula. Try another." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to answer a question from a sheet.",
          items: ["Read the question twice", "Find the right tab and column", "Work it out with a formula", "Say the answer first, with its number"],
          why: "Understand it, find it, work it out, then say it plainly.",
        },
      ],
    },
    {
      id: "m7l5",
      title: "Sending the answer in an email",
      short: "Send it",
      minutes: 11,
      learn: [
        {
          h: "The answer, in the first line",
          body: ["Here is the reply to Daniel. Reply (1) keeps it joined to his question (4). The answer is straight after Hi Daniel (3): the figure, and the best day.", "The saved sheet is attached (2), for when he wants the detail."],
          figure: <MailFigure />,
        },
        {
          h: "Reread a typed answer after a change",
          body: ["Formulas update by themselves. Words you typed do not. If a number changes after you wrote your answer, the answer is now wrong.", "So after any change, read your answer again, and put the new figure in it."],
          bad: [{ text: "Last week we took £1,820.75", note: "Before Kent Bakery's correction. Now it is £1,829.75." }],
        },
        {
          h: "Save, then attach",
          body: ["The email takes the copy on disk, not what is on your screen. Press Ctrl+S first, then attach the sheet.", "Attach it before saving, and Daniel gets yesterday's numbers, even though your screen is right."],
          figure: <MailFigure focus={["attach"]} />,
        },
        {
          h: "Short, with the number",
          body: ["\"One line is fine\" means one line: Hi Daniel, the answer with its figure, a line about the sheet, and Thanks.", "If something changed, say so in a few words: \"with order 4511 corrected\"."],
          tip: "Before you press Send, ask: would Daniel know the answer if he read only the first line?",
        },
      ],
      doIt: SEND_DO,
      check: [
        {
          kind: "choice",
          q: "Where does the answer go in your reply?",
          options: [
            { text: "In the first line, after the greeting", correct: true, why: "That is the line they are sure to read." },
            { text: "At the end, after the working", why: "They might never get that far." },
            { text: "Only in the attached sheet", why: "Then they have to dig for it." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to send Daniel the answer with the sheet.",
          items: ["Make the change in the sheet", "Update your typed answer", "Save the sheet (Ctrl+S)", "Reply, answer first, attach the sheet and send"],
          why: "Change, reread, save, then send: the email takes the saved copy.",
        },
        {
          kind: "choice",
          q: "You attached the sheet, then noticed a mistake, fixed it and saved. What now?",
          options: [
            { text: "Remove the attachment and attach it again", correct: true, why: "The attachment is the copy from before your fix." },
            { text: "Send it: the fix is saved", why: "The file on the email was taken before you saved." },
            { text: "Say nothing", why: "Daniel would have the old numbers." },
          ],
        },
      ],
    },
  ],

  cheatsheet: {
    title: "What the numbers mean: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "Colour that points things out",
      caption: "A rule for each meaning, one colour each, and a key on the sheet. Tap a row under the picture to light that part up.",
      picture: <SheetFigure s={CF} parts={CF_PARTS} label="Two colour rules" />,
    },
    groups: [
      {
        heading: "Checking the numbers",
        entries: [
          { code: "Too big or too small", what: "Compare with the numbers round it. An extra 0 is the usual slip.", example: "£1,080 among orders under £600." },
          { code: "On the left", what: "A number on the left of its cell is text: SUM leaves it out.", example: "Retype it as a plain number." },
          { code: "Check the source", what: "The order form, invoice or delivery note, before you change anything.", example: "Order form 4502: £108.00." },
          { code: "Not the total", what: "Fix the number that is wrong, never type over the total.", example: "=SUM(E2:E13) puts itself right." },
        ],
      },
      {
        heading: "Showing them",
        entries: [
          { code: "Conditional Formatting", what: "Home tab, Highlight Cells Rules: Text that Contains, Greater Than.", example: "Late in red; over 500 in yellow." },
          { code: "One colour, one meaning", what: "A different colour for each thing, and a key on the sheet.", example: "Key: red means late." },
          { code: "Insert, Column chart", what: "Select the labels and numbers first, not the total.", example: "G1 to H6." },
          { code: "Chart title", what: "Click the chart, click the title, type what and when.", example: "Sales by day, week of 23 November 2026." },
        ],
      },
      {
        heading: "Answering",
        entries: [
          { code: "Read it twice", what: "Best day or biggest order? Last week or the week before?", example: "Underline the key word." },
          { code: "=MAX(H2:H6)", what: "The biggest number in a range.", example: "The best day's takings." },
          { code: "Answer first", what: "The figure in the first line after the greeting.", example: "Last week we took £1,829.75." },
          { code: "Ctrl+S, then attach", what: "The email takes the saved copy.", example: "Save, Reply, attach, Send." },
        ],
      },
    ],
  },

  takeaway: "Check the numbers against their source, make the important ones easy to see, and answer the question asked with the figure in the first line.",
  outcomes: ["Find a number that cannot be right and fix it at its source", "Colour what matters with a rule, one colour for each meaning", "Make one clear column chart with a title that says what and when", "Answer the question asked, and reply with the figure first and the saved sheet attached"],
  next: { id: "m8", title: "Documents", blurb: "Give a document real headings, start a letter from the company template, check it, save it as a PDF and fill in a form." },
};

export default m7;
