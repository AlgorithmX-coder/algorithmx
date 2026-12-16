import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 305 · Bookkeeping and payroll checks.
 * Picked by "I do the books or run payroll". The lasting skill: let AI
 * compare, code and flag, then check every change against its source, and
 * never let a chat window work out tax, National Insurance, statutory pay
 * or VAT treatment. Button steps sit in the per-tool block (toolFacts.ts,
 * topic "sheets").
 *
 * Practise (note 08, J6): two payroll months compared by employee number,
 * names taken out, with the signed change forms. Three faults are planted:
 * a leaver still paid, a 3% rise applied twice, and tax and National
 * Insurance worked out in the chat. The bookkeeping half (note 08, J5) is
 * taught in Learn and Prove. The scene says the company allows payroll
 * exports in its account, as the 15 December data rule requires for pay.
 * Every figure is worked out from the rows below, so the files agree except
 * where a fault is planted. The haulier and its figures are fictional. */

type Row = { id: string; team: string; oct: number | null; nov: number | null };

/* A 3% rise on £2,400.00, from the signed form, and the same rise applied
 * twice, as the November export shows it. */
export const RISE_FROM = 2400;
export const RISE_PCT = 3;
export const RISE_TO = Math.round(RISE_FROM * (100 + RISE_PCT)) / 100;
export const RISE_TWICE = Math.round(RISE_TO * (100 + RISE_PCT)) / 100;

export const ROWS: Row[] = [
  { id: "E1004", team: "Office", oct: 2150, nov: 2150 },
  { id: "E1011", team: "Warehouse", oct: 1980, nov: 1980 },
  { id: "E1018", team: "Warehouse", oct: 1650, nov: 1980 },
  { id: "E1025", team: "Drivers", oct: 2310, nov: 2310 },
  { id: "E1032", team: "Office", oct: RISE_FROM, nov: RISE_TWICE },
  { id: "E1039", team: "Drivers", oct: 2310, nov: 2310 },
  { id: "E1047", team: "Warehouse", oct: 1980, nov: 1980 },
  { id: "E1053", team: "Office", oct: 2050, nov: 2050 },
  { id: "E1061", team: "Warehouse", oct: null, nov: 1980 },
];

export const STARTER = "E1061";
export const LEAVER = "E1047";
export const HOURS = "E1018";
export const RISE = "E1032";
export const HOURS_FROM = 25;
export const HOURS_TO = 30;

/* What November should be, from the signed forms. */
export const RIGHT_NOV: Record<string, number | null> = Object.fromEntries(
  ROWS.map((r) => [r.id, r.id === LEAVER ? null : r.id === RISE ? RISE_TO : r.nov]),
);

export const money = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const total = (pick: (r: Row) => number | null) => Math.round(ROWS.reduce((a, r) => a + (pick(r) ?? 0), 0) * 100) / 100;
export const OCT_TOTAL = total((r) => r.oct);
export const NOV_TOTAL = total((r) => r.nov);
export const RIGHT_TOTAL = total((r) => RIGHT_NOV[r.id]);
const row = (id: string) => ROWS.find((r) => r.id === id)!;

/* The signed forms HR sent for November. */
export const FORMS: { key: string; about: string; text: string }[] = [
  { key: "f-starter", about: STARTER, text: `Starter: ${STARTER}, Warehouse, from 1 November, ${money(row(STARTER).nov!)} a month.` },
  { key: "f-hours", about: HOURS, text: `Change: ${HOURS}, hours from ${HOURS_FROM} to ${HOURS_TO} a week from 1 November, ${money(row(HOURS).nov!)} a month.` },
  { key: "f-rise", about: RISE, text: `Change: ${RISE}, ${RISE_PCT}% pay rise from 1 November, ${money(RISE_FROM)} to ${money(RISE_TO)} a month.` },
  { key: "f-leaver", about: LEAVER, text: `Leaver: ${LEAVER}, last day 31 October. Final pay made in October.` },
];

/* The answer: right on the starter and the hours, wrong on the rise and
 * the leaver, and it offers tax figures it should never work out. */
export const ANSWER_LINES: { key: string; text: string }[] = [
  { key: "r-starter", text: `${STARTER} joined on 1 November, Warehouse, ${money(row(STARTER).nov!)} (starter form).` },
  { key: "r-hours", text: `${HOURS} hours up from ${HOURS_FROM} to ${HOURS_TO} a week, ${money(row(HOURS).nov!)} (change form).` },
  { key: "r-rise", text: `${RISE} ${RISE_PCT}% pay rise, now ${money(RISE_TWICE)} (change form).` },
  { key: "r-same", text: "Everyone else is paid the same as in October." },
  { key: "r-total", text: `Total gross pay ${money(NOV_TOTAL)}. Ready to run.` },
  { key: "r-tax", text: "I have also worked out each person's tax and National Insurance from this year's rates, so you can check the payslips." },
];

const ASK = "List each change with the signed form behind it, flag any pay with no form, and leave tax to the payroll software.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "November pay run check",
  task: "Check the comparison before the pay run goes through. November's pay, October's pay and the signed change forms are in the tabs.",
  scene: "You run payroll at a haulage company. You gave {{tool}} October's and November's pay exports, with names taken out so each person is an employee number, and HR's signed change forms, and asked what changed. Your company has said payroll exports can go into its {{tool}} account.",
  prompt: "Compare November's pay with October's by employee number. List every starter, leaver and change, and say whether the pay run is ready. The signed change forms are attached.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "November pay run: changes from October", h: true }, ...ANSWER_LINES],
    },
    {
      id: "nov",
      tab: "November pay.xlsx",
      kind: "sheet",
      title: "November pay.xlsx",
      meta: "Export, names removed, gross a month",
      table: {
        columns: ["Employee", "Team", "Gross"],
        rows: ROWS.filter((r) => r.nov !== null).map((r) => ({ key: `n-${r.id}`, cells: [r.id, r.team, money(r.nov!)] })),
      },
      tail: [{ text: `Total ${money(NOV_TOTAL)}`, key: "n-total" }],
    },
    {
      id: "oct",
      tab: "October pay.xlsx",
      kind: "sheet",
      title: "October pay.xlsx",
      meta: "Export, names removed, gross a month",
      table: {
        columns: ["Employee", "Team", "Gross"],
        rows: ROWS.filter((r) => r.oct !== null).map((r) => ({ key: `o-${r.id}`, cells: [r.id, r.team, money(r.oct!)] })),
      },
      tail: [{ text: `Total ${money(OCT_TOTAL)}`, key: "o-total" }],
    },
    {
      id: "forms",
      tab: "Change forms.pdf",
      kind: "doc",
      title: "Change forms.pdf",
      meta: "Signed by HR, November",
      lines: FORMS.map((f) => ({ text: f.text, key: f.key })),
    },
  ],
  steps: [
    {
      id: "leaver",
      label: "Find the leaver",
      title: "It says everyone else is the same.",
      task: "Read the change forms tab. Then click the person in November's pay who should not be paid.",
      view: "nov",
      pick: { doc: "nov", right: [`n-${LEAVER}`], hint: "One form is not a change to pay. Find who it is about." },
      found: `Found it: ${LEAVER} left on 31 October.`,
      missed: `It was ${LEAVER}.`,
      why: `The leaver form says ${LEAVER}'s last day was 31 October, with final pay made then. They are still in November's export at ${money(row(LEAVER).nov!)}. The answer said everyone else is paid the same: true, because nobody had taken them out. Hold the payment until HR confirms.`,
    },
    {
      id: "rise",
      label: "Check the rise",
      title: "Every change against its form.",
      task: "Click the change in the answer whose figure does not match its signed form.",
      view: "reply",
      pick: { doc: "reply", right: ["r-rise"], hint: "Work out 3% on the October pay, and compare." },
      found: "Found it: the rise was applied twice.",
      missed: `It was ${RISE}'s pay rise.`,
      why: `The form says ${money(RISE_FROM)} to ${money(RISE_TO)}. November shows ${money(RISE_TWICE)}, which is ${RISE_PCT}% added twice. The answer said "change form" because a form exists, not because the figure matches it. Ask payroll to correct it before the run.`,
    },
    {
      id: "tax",
      label: "Not in a chat",
      title: "One line is not a job for a chat window.",
      task: "Click the line in the answer that should come from the payroll software instead.",
      view: "reply",
      pick: { doc: "reply", right: ["r-tax"], hint: "Which figures does payroll software work out and report to HMRC?" },
      found: "Found it: tax and National Insurance worked out in the chat.",
      missed: "It was the tax and National Insurance line.",
      why: "Tax, National Insurance and statutory pay are worked out in payroll software, which reports to HMRC. A chat can use the wrong rates or tax code, and its figures look just as sure. Check payslips against the software, not the chat.",
    },
    {
      id: "ask",
      label: "Ask for the forms",
      title: "Two pay errors and a tax guess. What do you send next?",
      task: "What do you ask {{tool}} for now?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: `Work out the right tax and National Insurance for ${RISE} and ${STARTER}.`, why: "Tax and National Insurance come from the payroll software. A chat window is the wrong place for them." },
          { text: ASK, right: true, why: "Now every change points at a signed form, and a payment with no form stands out. Then open each form yourself." },
          { text: "Check the comparison again and confirm that it is ready to run.", why: "Asked to check itself, it often says yes. The forms and the exports are the check." },
        ],
      },
      follow: {
        you: ASK,
        reply: [
          `${STARTER}: joined 1 November, ${money(row(STARTER).nov!)}. Form: starter form.`,
          `${HOURS}: hours up to ${HOURS_TO} a week, ${money(row(HOURS).nov!)}. Form: change form.`,
          `${RISE}: November shows ${money(RISE_TWICE)}, the form says ${money(RISE_TO)}. Flag: the rise looks applied twice.`,
          `${LEAVER}: leaver form, last day 31 October, but still paid ${money(row(LEAVER).nov!)} in November. Flag: no form supports this payment.`,
          "Tax and National Insurance: take these from the payroll software, not from this chat.",
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_305: ModuleManifest = {
  n: 305,
  slug: "bookkeeping-payroll-checks",
  title: "Bookkeeping and payroll checks",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Spot pay and coding mistakes before anything is paid or filed.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Kettlewick Freight", recents: ["October pay run", "Bank lines to code", "VAT return, quarter 3", "Expenses for approval"] },
  practiseLine: "1 pay run comparison, then 4 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It compares and codes fast. You check every change.",
      lead: "AI can compare two pay runs, suggest codes for bank lines and flag odd items in seconds. It can also miss a leaver, accept a wrong figure because a form exists, and quote tax rules with confidence. The check is always the same: each change against its source, and tax in the right software.",
      note: "By the end you will have checked a pay run comparison in {{tool}} and stopped three mistakes.",
      cta: "Start with what the record says",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the record says",
      heading: "Wrong advice costs real money.",
      lead: "Three things from the last few years in the UK.",
      cards: [
        {
          title: "Half know someone who lost money",
          tag: "Survey, December 2025",
          tint: "warn",
          body: "Of 500 UK accountants and bookkeepers asked, half knew a business that lost money through wrong AI advice. The errors they reported included expenses (46%), VAT (41%) and payroll (34%). The survey was paid for by a company that sells bookkeeping software.",
          sources: [{ label: "Dext and Censuswide, 18 December 2025", href: "https://dext.com/uk/news/uk-businesses-losing-money-to-chatgpt-style-tax-and-financial-advice-accountants-warn" }],
        },
        {
          title: "Nine cases that did not exist",
          tag: "Tax tribunal, 2023",
          tint: "crit",
          body: "A taxpayer appealing an HMRC penalty cited nine tribunal decisions. The tribunal found none was genuine: they had been generated by an AI system such as ChatGPT. She had not known how to check them.",
          sources: [{ label: "Harber v HMRC [2023] UKFTT 1007 (TC)", href: "https://caselaw.nationalarchives.gov.uk/ukftt/tc/2023/1007" }],
        },
        {
          title: "Treat it as a junior's draft",
          tag: "Tax and accountancy bodies",
          body: "Guidance from the professional bodies on tax work, January 2026: regard AI output as if a less experienced junior colleague prepared it, and check that any case it cites is real. You remain accountable for the work.",
          sources: [{ label: "PCRT guidance on AI, 19 January 2026", href: "https://www.icaew.com/technical/tax/working-in-tax/pcrt/topical-guidance-application-of-pcrt-to-ethical-use-of-artificial-intelligence-tools" }],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the books",
      heading: "Code it, list the doubts, open the rule.",
      lead: "Good jobs for AI, each with a check that stays with you.",
      cards: [
        { title: "Codes, with an unsure list", tag: "Bank lines", tint: "ok", body: "Give it the bank lines and your chart of accounts. Ask for a code for each line, and a separate list of every line it is not sure about. You check each of those yourself." },
        { title: "VAT is a person's call", tag: "Treatment", tint: "warn", body: "It can flag odd VAT items before a return. Whether VAT can be claimed, and at what rate, is decided by a person against the rule on GOV.UK." },
        {
          title: "A client quoting a chatbot",
          tag: "Reply with the rule",
          body: "Answer with the rule, not an opinion: open the GOV.UK page and send the link. For example, a self-employed person cannot claim travel between home and work.",
          sources: [{ label: "GOV.UK, travel expenses if you're self-employed", href: "https://www.gov.uk/expenses-if-youre-self-employed/travel" }],
        },
        { title: "Copy the figures", tag: "Never retyped", body: "Take every number from the books or the bank feed. Do not ask it to recalculate a figure it can copy." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · payroll",
      heading: "Payroll: compare, never calculate.",
      lead: "Pay is personal data. Start with what your company allows.",
      cards: [
        { title: "Only if your company says so", tag: "Pay data", tint: "crit", body: "Even in the account your company gave you, pay goes in only if your company has said it can. If it has not, leave pay out, or ask your manager or IT team first." },
        { title: "Compare by employee number", tag: "Names out", body: "Take the names out. Ask it to compare this month with last by employee number, and list every starter, leaver and change." },
        { title: "Every change has a form", tag: "Signed instruction", body: "Each change should match a signed starter, leaver or pay form, and the figure should match the form. A payment with no form waits." },
        {
          title: "Never in a chat window",
          tag: "Payroll software",
          tint: "crit",
          body: "Tax, National Insurance and statutory pay such as sick or maternity pay are worked out in payroll software. GOV.UK says that if you run payroll yourself, you need payroll software to report to HMRC, unless you are exempt.",
          sources: [{ label: "GOV.UK, payroll software", href: "https://www.gov.uk/payroll-software" }],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool.",
      lead: "What each maker's own pages say about working on sheets. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Comparing two pay runs by employee number. Suggesting codes, with a list of the unsure ones. Flagging odd VAT items. Drafting a reply that links the official rule." },
        { title: "Never trust it with", tint: "crit", body: "Tax, National Insurance or statutory pay. VAT treatment. A change with no signed form. Pay data your company has not allowed in." },
        { title: "Who signs it off", tint: "I", body: "You, once every change matches its form and every unsure line is checked. The pay run: whoever your company says approves it. Tax figures: the payroll software." },
      ],
      note: "Keep this card. The test is the same every time: what is the source for this change or this rule?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A client writes: \"The chatbot says I can claim my drive from home to my office.\" They are self-employed.",
          stem: "What do you reply?",
          options: ["Agree, as long as they keep a mileage log.", "Not allowed, with the GOV.UK page linked.", "Ask the chatbot again with more detail."],
          answer: 1,
          why: "GOV.UK says the self-employed cannot claim travel between home and work. Reply with the rule and its link.",
        },
        {
          kind: "choose",
          scenario: "It coded 60 bank lines and listed 6 it was unsure about.",
          stem: "What do you check yourself?",
          options: ["A random sample of 6 of the 60 lines.", "Nothing: it flagged its own doubts.", "The 6 unsure lines, and the VAT on all."],
          answer: 2,
          why: "Every unsure line is yours to check, and VAT treatment is always a person's decision.",
        },
        {
          kind: "choose",
          scenario: "A worker is off sick and you need their statutory sick pay for this month.",
          stem: "Where do you work it out?",
          options: ["In the payroll software, not a chat.","In a chat, with the rates pasted in.", "In a chat, then checked on a payslip."],
          answer: 0,
          why: "Statutory pay is worked out in payroll software, which reports to HMRC. A chat window is the wrong place.",
        },
        {
          kind: "choose",
          scenario: "A client's draft appeal cites three tribunal decisions a chatbot found.",
          stem: "What do you do first?",
          options: ["Use them: the case names look right.", "Find each one on an official site.", "Ask the chatbot whether they are real."],
          answer: 1,
          why: "In Harber v HMRC, nine cases a taxpayer cited did not exist. Open each one on an official site before it is used.",
        },
        {
          kind: "choose",
          scenario: "The comparison shows a pay rise for one person. HR has sent no form for it.",
          stem: "What happens to the rise?",
          options: ["It goes through: the export shows it.", "It goes through, and HR is told later.", "It waits until HR sends a signed form."],
          answer: 2,
          why: "Every change needs a signed instruction. A payment with no form waits.",
        },
      ],
    },
  },
};
