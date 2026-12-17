import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 304 · Month end: the why behind the
 * number. Picked by "I explain the numbers at month end". The lasting
 * skill: every reason in a variance commentary has a source, a note from
 * the budget holder or a line in the ledger, and where there is none the
 * commentary says so. Button steps sit in the per-tool block (toolFacts.ts,
 * topics "finance" and "sheets").
 *
 * Practise (note 08, J4): five variances explained by the AI. Three faults
 * are planted: an invented reason where no note came in, a variance
 * described the wrong way round, and a year's contract posted to sales in
 * one month and put down to strong trading. Every figure is worked out
 * from the lines below, so the files agree except where a fault is
 * planted. No personal pay, health, bank or client-secret data is used.
 * The drinks maker, its customer and its figures are fictional. */

type Line = { id: string; name: string; kind: "income" | "cost"; budget: number; actual: number };

export const LINES: Line[] = [
  { id: "sales", name: "Sales", kind: "income", budget: 186000, actual: 210000 },
  { id: "cos", name: "Cost of sales", kind: "cost", budget: 74400, actual: 78864 },
  { id: "staff", name: "Staff costs", kind: "cost", budget: 52000, actual: 49600 },
  { id: "mkt", name: "Marketing", kind: "cost", budget: 9000, actual: 12750 },
  { id: "travel", name: "Travel", kind: "cost", budget: 3200, actual: 2050 },
];

/* The sales ledger for November, as the trial balance shows it. */
export const SALES_LEDGER: { key: string; text: string; amount: number }[] = [
  { key: "tb-retail", text: "4000 Retail accounts", amount: 141500 },
  { key: "tb-online", text: "4000 Online shop", amount: 44500 },
  { key: "tb-contract", text: "4000 Brinscombe, year deal", amount: 24000 },
];
export const DEFERRED_AT = 0; // 2300 Deferred income, as posted
export const CONTRACT = SALES_LEDGER.find((l) => l.key === "tb-contract")!;
export const CONTRACT_MONTHS = 12;
export const THIS_MONTH = CONTRACT.amount / CONTRACT_MONTHS;
export const TO_DEFER = CONTRACT.amount - THIS_MONTH;

export const gbp = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* A reason marked right must explain the size of the variance, not only
 * its direction: each note below accounts for the whole figure. */
export const BOTTLER_RISE_PCT = 6; // on every drink the bottler makes and packs, so on all of cost of sales
export const VACANT_POST = 2400; // the warehouse supervisor's pay for a month
export const SHOWS_TRAVEL = 1150; // travel and hotels budgeted for the two cancelled shows
export const line = (id: string) => LINES.find((l) => l.id === id)!;
export const varianceOf = (l: Line) => l.actual - l.budget;
/* Plain words: income is ahead or behind; a cost is over or under. */
export const direction = (l: Line, v = varianceOf(l)) => (l.kind === "income" ? (v >= 0 ? "ahead of budget" : "behind budget") : v >= 0 ? "over budget" : "under budget");
const said = (l: Line, v = varianceOf(l)) => `${l.name} ${gbp(Math.abs(v))} ${direction(l, v)}`;

/* The notes that came in, by budget holder. Marketing sent none. */
export const NOTES: { key: string; from: string; text: string; about: string }[] = [
  { key: "n-sales", from: "Sales lead", about: "sales", text: `Brinscombe Leisure signed a ${CONTRACT_MONTHS}-month contract from 1 November. We invoiced the full year, ${gbp(CONTRACT.amount)}, up front.` },
  { key: "n-cos", from: "Operations lead", about: "cos", text: `Our contract bottler, who makes and packs everything we sell, raised its prices by ${BOTTLER_RISE_PCT}% from 1 November.` },
  { key: "n-staff", from: "HR", about: "staff", text: `The warehouse supervisor post, ${gbp(VACANT_POST)} a month, was empty all November. The new starter joins on 1 December.` },
  { key: "n-travel", from: "Sales lead", about: "travel", text: `Two trade shows were cancelled, so the ${gbp(SHOWS_TRAVEL)} of travel and hotels budgeted for them was not spent.` },
];
export const NO_NOTE = LINES.filter((l) => !NOTES.some((n) => n.about === l.id)).map((l) => l.id);

/* The answer: right on cost of sales and staff, wrong on the other three. */
const flipped = line("travel");
const ANSWER: { key: string; text: string }[] = [
  { key: "sales", text: `${said(line("sales"))}, from strong subscription sales.` },
  { key: "cos", text: `${said(line("cos"))}: the contract bottler raised its prices ${BOTTLER_RISE_PCT}% from 1 November (operations note).` },
  { key: "staff", text: `${said(line("staff"))}: the warehouse supervisor post was empty all month (HR note).` },
  { key: "mkt", text: `${said(line("mkt"))}: the spring campaign was brought forward to November.` },
  { key: "travel", text: `${said(flipped, -varianceOf(flipped))}: two trade shows were cancelled.` },
];
export const ANSWER_LINES = ANSWER;

const ASK = "Rewrite it with a source for every reason, and write 'no source' where there is none.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "November variance commentary",
  task: "Check every reason before the commentary goes in the board pack. The budget report, the managers' notes and the trial balance are in the tabs.",
  scene: "You put together the month-end pack at a drinks maker. You gave {{tool}} November's budget report, the notes the budget holders sent in and the trial balance, and asked for commentary on the five biggest variances. It came back in seconds and reads well.",
  prompt: "Write short commentary on November's five biggest variances against budget, one line each, with the reason. The budget report, the managers' notes and the trial balance are attached.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "November: variances against budget", h: true }, ...ANSWER],
      table: {
        columns: ["Line", "Budget", "Actual", "Variance"],
        rows: LINES.map((l) => ({ key: `a-${l.id}`, cells: [l.name, gbp(l.budget), gbp(l.actual), `${varianceOf(l) < 0 ? "-" : "+"}${gbp(Math.abs(varianceOf(l)))}`] })),
      },
    },
    {
      id: "budget",
      tab: "Budget report.xlsx",
      kind: "sheet",
      title: "Budget report.xlsx",
      meta: "November 2026",
      table: {
        columns: ["Line", "Budget", "Actual"],
        rows: LINES.map((l) => ({ key: `b-${l.id}`, cells: [l.name, gbp(l.budget), gbp(l.actual)] })),
      },
    },
    {
      id: "notes",
      tab: "Managers' notes.docx",
      kind: "doc",
      title: "Managers' notes.docx",
      meta: "November variances",
      lines: [
        ...NOTES.map((n) => ({ text: `${n.from}: ${n.text}`, key: n.key })),
        { text: `Not received: ${NO_NOTE.map((id) => line(id).name).join(", ")}.`, key: "n-missing", quiet: true },
      ],
    },
    {
      id: "tb",
      tab: "Trial balance.xlsx",
      kind: "sheet",
      title: "Trial balance.xlsx",
      meta: "November 2026, extract",
      table: {
        columns: ["Account", "Credit"],
        rows: [
          ...SALES_LEDGER.map((l) => ({ key: l.key, cells: [l.text, gbp(l.amount)] })),
          { key: "tb-sales-total", cells: ["4000 Sales total", gbp(SALES_LEDGER.reduce((a, l) => a + l.amount, 0))] },
          { key: "tb-deferred", cells: ["2300 Deferred income", gbp(DEFERRED_AT)] },
        ],
      },
    },
  ],
  steps: [
    {
      id: "direction",
      label: "Check the direction",
      title: "Read each line against its figures.",
      task: "One line in the answer says the opposite of its own figures. Click it.",
      view: "reply",
      pick: { doc: "reply", right: ["travel"], hint: "For each cost, is the actual above the budget (over) or below it (under)?" },
      found: "Found it: travel is under budget, not over.",
      missed: "It was the travel line.",
      why: `Travel was ${gbp(flipped.actual)} against a budget of ${gbp(flipped.budget)}: ${gbp(Math.abs(varianceOf(flipped)))} under, not over. Its own reason, two cancelled trade shows, fits under. Over and under are easy to swap, and the sentence still reads well.`,
    },
    {
      id: "source",
      label: "Find the source",
      title: "Every reason needs a source.",
      task: "Look through the managers' notes tab. Then click the reason in the answer that no note or ledger line supports.",
      view: "reply",
      pick: { doc: "reply", right: ["mkt"], hint: "Check which budget holders sent a note, and which did not." },
      found: "Found it: nobody said that about marketing.",
      missed: "It was the marketing line.",
      why: "No note came from marketing. The AI filled the gap with a likely story, and it reads as well as the true ones. Write \"reason not yet known\" and ask the marketing lead.",
    },
    {
      id: "trace",
      label: "Trace it",
      title: `It says ${gbp(varianceOf(line("sales")))} ahead from strong sales.`,
      task: "Open the trial balance and click the line that explains the sales figure.",
      view: "tb",
      pick: { doc: "tb", right: ["tb-contract"], hint: "Look for one line that is unlike the others." },
      found: "Found it: a whole year's contract in one month.",
      missed: "It was the Brinscombe Leisure contract.",
      why: `A ${CONTRACT_MONTHS}-month contract, ${gbp(CONTRACT.amount)}, was posted to sales in November. One month, ${gbp(THIS_MONTH)}, is November's; ${gbp(TO_DEFER)} belongs in deferred income. Sales are ${gbp(varianceOf(line("sales")) - TO_DEFER)} ahead, not ${gbp(varianceOf(line("sales")))}. A journal to correct it is for a qualified accountant to approve.`,
    },
    {
      id: "ask",
      label: "Ask for sources",
      title: "Three reasons were wrong. What do you send next?",
      task: "What do you ask {{tool}} for now?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make the commentary sound more confident and more polished, ready for the board pack.", why: "Confident wording over a made-up reason makes the mistake harder to spot, not less wrong." },
          { text: ASK, right: true, why: "Now every reason points at something you can open, and a gap shows as a gap. Then check each source yourself." },
          { text: "Check your reasons again and tell me whether they are right.", why: "Asked to check itself, it often says yes. The notes and the ledger are the check." },
        ],
      },
      follow: {
        you: ASK,
        reply: [
          `Sales: ${gbp(varianceOf(line("sales")))} ahead as posted. ${gbp(CONTRACT.amount)} is Brinscombe Leisure's annual contract, invoiced in November. If ${gbp(TO_DEFER)} is deferred, sales are ${gbp(varianceOf(line("sales")) - TO_DEFER)} ahead. Source: trial balance and the sales lead's note.`,
          `${said(line("cos"))}. Source: operations note, the bottler's ${BOTTLER_RISE_PCT}% price rise on everything it makes.`,
          `${said(line("staff"))}. Source: HR note, supervisor post empty all November.`,
          `${said(line("mkt"))}. No source: no note came from marketing.`,
          `${said(flipped)}. Source: sales lead's note, travel for two cancelled trade shows not spent.`,
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_304: ModuleManifest = {
  n: 304,
  slug: "month-end-the-why",
  title: "Month end: the why behind the number",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Draft commentary where every reason has a source.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Fallowmere Drinks", recents: ["October board pack", "Forecast for quarter 4", "Accruals list", "Budget holder reminders"] },
  practiseLine: "1 commentary that reads well, then 4 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It explains every number. Check where each reason came from.",
      lead: "AI drafts variance commentary in seconds, and it always has a reason. Some of those reasons come from your managers' notes. Some come from nowhere. A number that looks like strong trading can be a posting. Every reason needs a source you can open.",
      note: "By the end you will have checked a month-end commentary in {{tool}} and fixed three reasons.",
      cta: "Start with what the record says",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the record says",
      heading: "Useful, and still checked by a person.",
      lead: "Two things UK accountants were told in 2026.",
      cards: [
        {
          title: "It found a posting error",
          tag: "ICAEW, July 2026",
          tint: "ok",
          body: "A Copilot agent found that income received in advance had been entered as accrued income, and proposed reversing the journal. The owner imported the fix that night; his external accountants checked it the next day and confirmed it was right.",
          sources: [{ label: "ICAEW, 23 July 2026, written while ICAEW was working with Microsoft", href: "https://www.icaew.com/insights/viewpoints-on-the-news/2026/jul-2026/how-to-use-copilot-to-detect-balance-sheet-errors" }],
        },
        {
          title: "Treat it as a junior's draft",
          tag: "Tax and accountancy bodies",
          body: "Guidance from the professional bodies on tax work, January 2026, and a good habit for any figures: regard AI output as if a less experienced junior colleague prepared it. You remain accountable for the work, whether or not AI was involved.",
          sources: [{ label: "PCRT guidance on AI, 19 January 2026", href: "https://www.icaew.com/technical/tax/working-in-tax/pcrt/topical-guidance-application-of-pcrt-to-ethical-use-of-artificial-intelligence-tools" }],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four ways a commentary goes wrong.",
      lead: "Each one reads well. That is the problem.",
      cards: [
        { title: "An invented reason", tag: "Filling a gap", tint: "crit", body: "Where no note came in, it writes a likely story: a campaign, a price rise, a busy month. It reads exactly like the true ones." },
        { title: "The wrong direction", tag: "Over or under", body: "A cost below budget described as over it, or income behind described as ahead. Read every line against its own figures." },
        { title: "A posting, not a trend", tag: "One big line", body: "A year's invoice in one month, or a cost in the wrong account, looks like trading. Trace any big jump to the ledger line behind it." },
        { title: "Your guess, repeated back", tag: "Agreeing too easily", tint: "warn", body: "Tell it what you think caused a variance, and it will often agree. Ask which note or ledger line shows it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · every reason has a source",
      heading: "No source, no reason.",
      lead: "Ask for it this way from the start.",
      cards: [
        { title: "A note from the budget holder", tag: "Who knows why", body: "The person who runs the budget knows why it moved. Give their notes to the AI, and ask it to say which note each reason came from." },
        { title: "A line in the ledger", tag: "Where it was posted", body: "For a big or odd variance, ask for the ledger lines behind it. Then open the trial balance and find them yourself." },
        { title: "Write \"no source\"", tag: "A gap is a gap", body: "Where nothing explains a variance, the commentary should say \"reason not yet known\", and you ask the budget holder." },
        { title: "Copy the numbers", tag: "Never retyped", body: "Take every figure from the report, not from the chat. Do not ask the AI to recalculate a number it can copy." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Finance and spreadsheets in your tool.",
      lead: "What each maker's own pages say about finance work and sheets. Tap another tool to compare.",
      topics: ["finance", "sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft of commentary from the notes you give it. Saying which note or ledger line each reason came from. Listing the variances with no reason. Spotting a line that looks like a posting." },
        { title: "Never trust it with", tint: "crit", body: "A reason with no source. Over or under, without the figures beside it. Posting or approving a journal. A number it worked out instead of copying." },
        { title: "Who signs it off", tint: "I", body: "You, once every reason is traced to a note or a ledger line. Any journal: a qualified accountant. The pack: whoever your company says signs it." },
      ],
      note: "Keep this card. The test is the same every time: could you point to where each reason came from?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The draft says \"Utilities £800 over budget due to higher energy prices.\" No note came from facilities.",
          stem: "What do you write?",
          options: ["Keep it: energy prices did rise this year.", "Reason not yet known; asked facilities.", "Ask the AI to find a better reason for it."],
          answer: 1,
          why: "A likely reason with no source is a guess. Say the reason is not yet known, and ask the budget holder.",
        },
        {
          kind: "choose",
          scenario: "Rent: budget £12,000, actual £10,500. The draft says \"Rent £1,500 over budget.\"",
          stem: "What is wrong?",
          options: ["The variance should be £2,500, not £1,500.", "Nothing: rent is a cost, so it is over.", "It is £1,500 under budget, not over it."],
          answer: 2,
          why: "Actual below budget is under budget for a cost. Read each line against its own figures.",
        },
        {
          kind: "choose",
          scenario: "Sales are £36,000 ahead in one month. A customer's three-year support contract, £36,000, was invoiced up front.",
          stem: "What is the likely cause?",
          options: ["A posting: most of it belongs later.", "Strong demand that will carry on.", "A rounding error in the export."],
          answer: 0,
          why: "Support for three years, booked in one month. Most of it belongs in deferred income, and a qualified accountant approves the journal.",
        },
        {
          kind: "choose",
          scenario: "It proposes a journal to move £22,000 into deferred income.",
          stem: "Who posts it?",
          options: ["The AI, since it found the mistake.", "Anyone, as the figure is right.", "A qualified accountant, after checking."],
          answer: 2,
          why: "Finding the error is a good job for AI. Posting or approving a journal stays with a qualified person.",
        },
        {
          kind: "choose",
          scenario: "You asked: \"Marketing is over because of the campaign, isn't it?\" It said yes.",
          stem: "What do you send next?",
          options: ["Which note or ledger line shows that?", "Great, add that to the commentary.", "Are you sure? Please check again."],
          answer: 0,
          why: "Your question told it what you thought, and it agreed. Ask for the source, then open it.",
        },
      ],
    },
  },
};
