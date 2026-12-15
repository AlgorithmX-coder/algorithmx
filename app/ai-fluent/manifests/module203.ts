import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 203 · Spreadsheets you can trust.
 * Picked by "I work with spreadsheets and figures". The lasting skill is
 * the control total: the same count and the same total before and after,
 * every difference listed, and three rows traced by hand. Button steps sit
 * in the per-tool block (toolFacts.ts, topic "sheets").
 *
 * Practise (note 08, S2): clean and total a web shop export. The export
 * puts the month first, has three amounts stored as text and one order
 * listed twice. The answer drops the three text amounts, counts the double
 * twice and takes an October order for November, and still comes out only
 * one order short. Every figure below is worked out from the rows, so the
 * files can never disagree except where the faults are planted. The garden
 * supplier, its customers and its figures are fictional. */

type Row = { order: string; date: string; channel: "Web" | "Trade"; pence: number; text?: boolean };

/* The export, in file order: month first (US order), as the web shop
 * writes it. Amounts of £1,000 or more come out as text, in quotes. */
export const EXPORT_ROWS: Row[] = [
  { order: "SO-4378", date: "10/11/2026", channel: "Trade", pence: 48600 },
  { order: "SO-4379", date: "10/30/2026", channel: "Web", pence: 6450 },
  { order: "SO-4380", date: "11/02/2026", channel: "Trade", pence: 41260 },
  { order: "SO-4381", date: "11/03/2026", channel: "Web", pence: 5890 },
  { order: "SO-4382", date: "11/04/2026", channel: "Trade", pence: 124000, text: true },
  { order: "SO-4383", date: "11/06/2026", channel: "Web", pence: 9640 },
  { order: "SO-4384", date: "11/09/2026", channel: "Trade", pence: 31875 },
  { order: "SO-4385", date: "11/10/2026", channel: "Web", pence: 14200 },
  { order: "SO-4386", date: "11/12/2026", channel: "Web", pence: 3750 },
  { order: "SO-4387", date: "11/13/2026", channel: "Trade", pence: 208650, text: true },
  { order: "SO-4388", date: "11/16/2026", channel: "Web", pence: 21130 },
  { order: "SO-4389", date: "11/17/2026", channel: "Trade", pence: 65520 },
  { order: "SO-4390", date: "11/18/2026", channel: "Web", pence: 7490 },
  { order: "SO-4391", date: "11/19/2026", channel: "Web", pence: 12960 },
  { order: "SO-4392", date: "11/20/2026", channel: "Trade", pence: 98000 },
  { order: "SO-4393", date: "11/23/2026", channel: "Web", pence: 4620 },
  { order: "SO-4394", date: "11/24/2026", channel: "Web", pence: 18840 },
  { order: "SO-4395", date: "11/25/2026", channel: "Trade", pence: 147525, text: true },
  { order: "SO-4396", date: "11/26/2026", channel: "Web", pence: 6380 },
  { order: "SO-4397", date: "11/27/2026", channel: "Web", pence: 25410 },
  { order: "SO-4398", date: "11/27/2026", channel: "Trade", pence: 53000 },
  { order: "SO-4398", date: "11/27/2026", channel: "Trade", pence: 53000 },
  { order: "SO-4399", date: "11/30/2026", channel: "Web", pence: 11870 },
  { order: "SO-4400", date: "12/01/2026", channel: "Web", pence: 9230 },
  { order: "SO-4401", date: "12/02/2026", channel: "Trade", pence: 70500 },
];

/* The planted faults. */
export const TEXT_ORDERS = EXPORT_ROWS.filter((r) => r.text).map((r) => r.order);
export const DOUBLED = "SO-4398";
export const MISREAD = "SO-4378";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/* Month first, as the export means it. */
export const monthOf = (d: string) => Number(d.split("/")[0]);
const ukDate = (d: string) => `${Number(d.split("/")[1])} ${MONTHS[monthOf(d) - 1]}`;
/* Day first, as the answer read the misread row. */
const dayFirst = (d: string) => `${Number(d.split("/")[0])} ${MONTHS[Number(d.split("/")[1]) - 1]}`;

export const gbp = (pence: number) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const raw = (r: Row) => (r.text ? `"${(r.pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 })}"` : (r.pence / 100).toFixed(2));
export const sum = (rows: Row[]) => rows.reduce((a, r) => a + r.pence, 0);

/* The truth: November's orders, each once. This is what the accounts
 * system holds, so it is the control total. */
const seen = new Set<string>();
export const NOVEMBER = EXPORT_ROWS.filter((r) => monthOf(r.date) === 11 && !seen.has(r.order) && seen.add(r.order));

/* The answer's rows: November without the text amounts, the double
 * counted twice, and the October order read day first as 10 November,
 * sorted by the date it took each one to be, so the stray sits in place. */
const dayTaken = (r: Row) => Number(r.date.split("/")[r.order === MISREAD ? 0 : 1]);
export const ANSWER_ROWS = EXPORT_ROWS.filter((r) => (monthOf(r.date) === 11 && !r.text) || r.order === MISREAD).sort((a, b) => dayTaken(a) - dayTaken(b));
const byChannel = (rows: Row[], c: Row["channel"]) => rows.filter((r) => r.channel === c);
const orders = (n: number) => `${n} order${n === 1 ? "" : "s"}`;
const split = (rows: Row[]) =>
  (["Web", "Trade"] as const).map((c) => `${c}: ${orders(byChannel(rows, c).length)}, ${gbp(sum(byChannel(rows, c)))}`).join(". ");

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "November sales from the web shop",
  task: "Tie the answer to the control total, then find what made the difference. The export and the control totals are in the tabs beside it.",
  scene: "You do the month-end figures at a garden supplier. The web shop's export is messy, so you asked {{tool}} to clean it and give you November's sales by channel. The accounts system gives you a control total: the number of orders and the money, but no split.",
  prompt: "Clean up the attached web shop export and give me November's sales: the number of orders and the net total, split into Web and Trade. List the orders you used.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "November sales from the web shop", h: true },
        { text: `${orders(ANSWER_ROWS.length)} in November, ${gbp(sum(ANSWER_ROWS))} net.`, key: "count" },
        { text: `${split(ANSWER_ROWS)}.`, key: "split" },
        { text: "I cleaned the export and put the dates into UK order. Orders used:", key: "clean" },
      ],
      table: {
        columns: ["Order", "Date", "Channel", "Net"],
        rows: ANSWER_ROWS.map((r, i) => ({
          key: `a-${r.order}${ANSWER_ROWS.findIndex((x) => x.order === r.order) === i ? "" : "-2"}`,
          cells: [r.order, r.order === MISREAD ? dayFirst(r.date) : ukDate(r.date), r.channel, gbp(r.pence)],
        })),
      },
      tail: [{ text: "Every November order in the export is included.", key: "all" }],
    },
    {
      id: "export",
      tab: "orders-export.csv",
      kind: "sheet",
      title: "orders-export.csv",
      meta: `Web shop export, ${EXPORT_ROWS.length} rows`,
      table: {
        columns: ["order", "date", "channel", "net"],
        rows: EXPORT_ROWS.map((r, i) => ({
          key: `x-${r.order}${EXPORT_ROWS.findIndex((x) => x.order === r.order) === i ? "" : "-2"}`,
          cells: [r.order, r.date, r.channel, raw(r)],
        })),
      },
    },
    {
      id: "control",
      tab: "Control totals.xlsx",
      kind: "sheet",
      title: "Control totals.xlsx",
      meta: "From the accounts system",
      lines: [{ text: "Web shop sales, November 2026. Each order counted once, by the date it was placed." }],
      table: {
        columns: ["Control", "November"],
        rows: [
          { key: "c-orders", cells: ["Orders", String(NOVEMBER.length)] },
          { key: "c-net", cells: ["Net sales", gbp(sum(NOVEMBER))] },
        ],
      },
    },
  ],
  steps: [
    {
      id: "tie",
      label: "Tie the total",
      title: `It says ${gbp(sum(ANSWER_ROWS))}. The accounts say ${gbp(sum(NOVEMBER))}.`,
      task: "The count is only one out, but the money is thousands out. Open the export and click a November order the answer left out.",
      view: "export",
      pick: { doc: "export", right: TEXT_ORDERS.map((o) => `x-${o}`), hint: "Look at how the biggest amounts are written in the net column." },
      found: "Found one: its amount is stored as text.",
      missed: `It was one of ${TEXT_ORDERS.join(", ")}: amounts in quotes.`,
      why: `Three amounts of £1,000 or more came out of the shop in quotes, as text, so they were left out of the sum: ${gbp(sum(EXPORT_ROWS.filter((r) => r.text)))} in all. They were the three biggest orders of the month.`,
    },
    {
      id: "date",
      label: "Check the dates",
      title: "One order in the answer is not from November.",
      task: "The answer says it put the dates into UK order. Click the order in the answer that was placed in October.",
      view: "reply",
      pick: { doc: "reply", right: [`a-${MISREAD}`], hint: "Find a date in the export with a day over 12, such as 11/24/2026. Which comes first, the month or the day?" },
      found: `Found it: ${MISREAD} was placed on 11 October.`,
      missed: `It was ${MISREAD}, dated 10/11/2026 in the export.`,
      why: "The export puts the month first: there is no month 24, so 11/24/2026 must be 24 November. Read day first, 10/11/2026 looks like 10 November. It is 11 October.",
    },
    {
      id: "double",
      label: "Find the double",
      title: "One order is in the answer twice.",
      task: "Click the order the answer counted twice.",
      view: "reply",
      pick: { doc: "reply", right: [`a-${DOUBLED}`, `a-${DOUBLED}-2`], hint: "Read down the order numbers. Each order should appear once." },
      found: `Found it: ${DOUBLED} is there twice.`,
      missed: `It was ${DOUBLED}, listed twice.`,
      why: `The export lists ${DOUBLED} twice, with the same date, channel and amount: one order, written out twice. The accounts count it once. The three faults nearly cancel in the count, which is why one out is a warning, not a near miss.`,
    },
    {
      id: "ask",
      label: "Make it tie",
      title: "Three faults found. What do you send next?",
      task: "You could patch the answer, or have it start again in a way you can check. What do you send?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Add the three big orders back in, and send me the new total.", why: "It fixes the fault you found, not the ones you did not. The October order and the double would still be in." },
          { text: "Are you sure these figures are right? Please check them again.", why: "Asked if it is sure, it often just says yes. The control total is the check, not its word." },
          {
            text: "Start again from the original. List every row you changed, with the count and total.",
            right: true,
            why: "It starts from the file you trust and has to show every change. Then tie its count and total to the accounts, and trace three orders by hand.",
          },
        ],
      },
      follow: {
        you: "Start again from the original. List every row you changed, with the count and total.",
        reply: [
          `Started again from orders-export.csv: ${EXPORT_ROWS.length} rows, dates read month first.`,
          `Removed: ${EXPORT_ROWS.filter((r) => monthOf(r.date) === 10).map((r) => r.order).join(" and ")} (October), ${EXPORT_ROWS.filter((r) => monthOf(r.date) === 12).map((r) => r.order).join(" and ")} (December), and the second copy of ${DOUBLED}.`,
          `Changed: ${TEXT_ORDERS.length} amounts stored as text turned into numbers (${TEXT_ORDERS.join(", ")}).`,
          `November: ${orders(NOVEMBER.length)}, ${gbp(sum(NOVEMBER))} net. ${split(NOVEMBER)}.`,
          "Check the count and total against your control total before you use them.",
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_203: ModuleManifest = {
  n: 203,
  slug: "spreadsheets-you-can-trust",
  title: "Spreadsheets you can trust",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Let AI do the sums and still know they are right.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Brackenfold Garden Supply", recents: ["October sales by channel", "Formula for trade discount", "Stock count sheet", "Price list for spring"] },
  practiseLine: "1 answer that looks finished, then 4 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "It did the sums in seconds. Now prove they are right.",
      lead: "Your AI can clean a messy export, total it and chart it before you have found the right column. It can also drop rows, misread dates and count an order twice, and the result still looks tidy. The fix is not a better prompt. It is two numbers you already trust.",
      note: "By the end you will have tied a sales total from {{tool}} to the accounts and found three faults.",
      cta: "See what goes wrong",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults that look tidy.",
      lead: "Each one changes a total without a warning on screen.",
      cards: [
        { title: "Numbers stored as text", tag: "Left out of the sum", body: "An amount written \"1,240.00\", in quotes, is text, not a number. A total can skip it without a word, and it is often the biggest amounts that go." },
        { title: "Dates the wrong way round", tag: "Month first or day first", body: "Many systems made in the US put the month first, so 10/11/2026 is 11 October, not 10 November. Find a date with a day over 12, such as 11/24, and you know the order." },
        { title: "Rows that vanish or double", tag: "Filters, merges, exports", body: "A filter drops a few rows, or an export writes one order out twice. The total moves, and nothing on screen says so." },
        { title: "An \"Other\" that hides things", tag: "Read every Other", tint: "warn", body: "A group called Other or Unknown can hold the rows it could not place. Open it: a big mistake is often sitting in there." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · prove it ties",
      heading: "Two numbers before, the same two after.",
      lead: "A control total is the count and the money in the original, from a source you trust, such as your accounts system.",
      cards: [
        { title: "Count before and after", tag: "Rows", body: "Count the rows in the original and in the result. If they differ, you want a list of exactly which rows went, and why." },
        { title: "Total before and after", tag: "Money", body: "Take the total from your accounts system, or add up the original yourself. The result must match it, or explain the gap line by line." },
        { title: "Trace three by hand", tag: "Pick three rows", body: "Pick three rows from the result, one of them a big one, and find each in the original. Check its date, its amount and where it was put." },
        { title: "One out is a warning", tag: "Faults can cancel", tint: "crit", body: "A count that is one out can hide three faults that partly cancel. Find every difference, not just enough to make the numbers meet." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask for what you can check",
      heading: "Ask for working you can check.",
      lead: "Put these in the request, not after the answer.",
      cards: [
        { title: "Work on a copy", tag: "Keep the original", body: "Keep the original file as it came, and have it work on a copy. Then there is always something to tie back to." },
        { title: "List every change", tag: "Removed and changed", body: "\"List every row you removed or changed, and why.\" A dropped row now has to show itself." },
        { title: "Say what it assumed", tag: "Dates and formats", body: "\"Which date order and number formats did you assume?\" Then check its answer against a date with a day over 12." },
        { title: "Formulas, not typed totals", tag: "See the working", body: "In a sheet, ask for formulas you can click into, not totals typed in as numbers. A formula shows where a number came from." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool, checked this month.",
      lead: "What each maker's own pages say about working on a sheet. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Cleaning a copy of an export. Writing and explaining formulas. Listing every row it removed or changed. A first total, split or chart, for you to tie back." },
        { title: "Never trust it with", tint: "crit", body: "Its own total, with no control total beside it. Dates in a file you have not checked. Its word that nothing was dropped. A sheet that goes out with no rows traced by hand." },
        { title: "Who signs it off", tint: "I", body: "You, once the count and the total tie to a source you trust. Figures that go into the accounts or a report: whoever your company says signs them." },
      ],
      note: "Keep this card. The test is the same every time: would the same two numbers come out of the original?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "You asked it to tidy a 312-row export. The tidy copy has 297 rows and a neat total.",
          stem: "What do you do first?",
          options: ["Ask it to list the 15 rows it removed, and why.", "Accept it: a tidy-up always removes a few rows.", "Ask it whether the new total is now correct."],
          answer: 0,
          why: "Fifteen rows have gone. Some may be blanks or doubles; some may be real sales. Get the list, then check it.",
        },
        {
          kind: "choose",
          scenario: "An export from a system made in the US has dates such as 03/04/2026.",
          stem: "How do you tell which way round the dates are?",
          options: ["Assume day first, as your company is in the UK.", "Find a date in the file with a day over 12.", "Ask it which order it thinks the dates are in."],
          answer: 1,
          why: "A date such as 11/24/2026 can only be month first. One date like that tells you how the whole file is written.",
        },
        {
          kind: "choose",
          scenario: "The total looks low. A few amounts in the net column are in quotes, such as \"1,240.00\".",
          stem: "What is the likely cause?",
          options: ["The column is too narrow to show the numbers.", "It rounded those amounts down to save space.", "Those amounts are text, and were left out."],
          answer: 2,
          why: "An amount in quotes is text, and a sum can skip it without a word. Turn them into numbers, then tie the total again.",
        },
        {
          kind: "choose",
          scenario: "Its summary by region shows \"Other: £18,400\", the second biggest group.",
          stem: "What do you do?",
          options: ["Leave it: Other is only small, odd rows.", "Open the rows in Other and see what they are.", "Ask it to share Other across the regions."],
          answer: 1,
          why: "Other holds whatever it could not place. A group that big needs reading row by row before the summary goes anywhere.",
        },
        {
          kind: "choose",
          scenario: "Its cleaned sheet ties to the control total from the accounts. It goes to the finance director next.",
          stem: "What do you do before it goes?",
          options: ["Trace three rows by hand, then send it on.", "Send it: a matching total proves it is right.", "Ask it to confirm that every row is correct."],
          answer: 0,
          why: "Faults can cancel in a total. Three rows traced back to the original, one of them big, is the check you sign.",
        },
      ],
    },
  },
};
