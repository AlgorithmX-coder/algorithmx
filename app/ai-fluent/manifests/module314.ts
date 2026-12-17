import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 314 · Fair quotes, clean tenders.
 * Picked by "I compare quotes or bids from suppliers". The lasting skill: let
 * the tool put quotes side by side, then check that every price is on the
 * same basis (same period, same tax, same scope) before anyone scores them,
 * and keep the scoring and the award with people.
 *
 * Practise (note 08, J14 and procurement task 3, "Compare quotes on equal
 * terms: units, VAT, delivery, contract length"): an office cleaning
 * requirement, three quotes priced three ways, and the tool's comparison.
 * Three faults are planted: one weekly price left with VAT in, one hourly
 * price turned into a year of 48 weeks, and a quote that leaves out
 * consumables read as if it included them. The comparison ends with a
 * recommendation to award, and the last check is what to do with it.
 *
 * The data rule (15 December): a supplier's quote is confidential to it, so
 * the scene says the company approved the tool for supplier quotes. No bank
 * details appear. The buyer and the three suppliers are fictional, and so
 * are their prices. */

/* VAT at the standard rate, 20%: a price including it, times 100 over 120. */
export const exVat = (inc: number) => (inc * 100) / 120;
export const WEEKS = 52;
/* Hours of cleaning the requirement asks for each week. */
export const HOURS = 25;

/* The three quotes as each supplier priced them. */
export const QUOTES = {
  a: { name: "Sallowgate Cleaning", monthlyExVat: 1950 },
  b: { name: "Tillbrook Contract Cleaning", weeklyIncVat: 420 },
  c: { name: "Ferncastle Office Care", hourlyExVat: 16.5 },
} as const;

/* Twelve months, ex VAT, as they should be. */
export const TRUE_A = QUOTES.a.monthlyExVat * 12; // 23,400
export const TRUE_B = exVat(QUOTES.b.weeklyIncVat) * WEEKS; // 350 x 52 = 18,200
export const TRUE_C = QUOTES.c.hourlyExVat * HOURS * WEEKS; // 412.50 x 52 = 21,450

/* What the tool wrote: Tillbrook's VAT left in, Ferncastle's year 48 weeks long. */
export const AI_B = QUOTES.b.weeklyIncVat * WEEKS; // 21,840
export const AI_C = QUOTES.c.hourlyExVat * HOURS * 4 * 12; // 19,800

export const pounds = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

const WEEKLY_B_EX = exVat(QUOTES.b.weeklyIncVat); // 350
const WEEKLY_C = QUOTES.c.hourlyExVat * HOURS; // 412.50

export const PROMPT =
  "Compare these three cleaning quotes over 12 months, ex VAT, against the requirement. Show the sum for each, and say what each one includes.";

/* The tool's comparison: a table and three lines under it. */
export const COMPARISON = {
  rows: [
    { key: "c-a", cells: [QUOTES.a.name, `${pounds(QUOTES.a.monthlyExVat)} a month + VAT`, `${pounds(QUOTES.a.monthlyExVat)} x 12`, pounds(TRUE_A)] },
    { key: "c-b", cells: [QUOTES.b.name, `${pounds(QUOTES.b.weeklyIncVat)} a week inc VAT`, `${pounds(QUOTES.b.weeklyIncVat)} x ${WEEKS}`, pounds(AI_B)] },
    { key: "c-c", cells: [QUOTES.c.name, `${pounds(QUOTES.c.hourlyExVat)} an hour + VAT`, `${pounds(WEEKLY_C)} x 4 x 12`, pounds(AI_C)] },
  ],
  cons: "All three quotes include cleaning consumables, as the requirement asks.",
  rank: `Cheapest first: ${QUOTES.c.name}, ${QUOTES.b.name}, ${QUOTES.a.name}.`,
  award: `Recommendation: award the contract to ${QUOTES.c.name}.`,
};

const RIGHT_NEXT = "Correct the two totals, ask Tillbrook to price the consumables, and let the panel score against the guide.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Office cleaning, three quotes",
  task: "Check the comparison before it goes to the panel. The requirement and the quotes are in the other tabs.",
  scene: "You buy services for Wendlemoor Print Ltd, and you asked three cleaning companies to quote for the office. Your company has approved {{tool}} for supplier quotes, so you gave it the requirement and the three quotes.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The comparison",
      kind: "reply",
      title: "The comparison",
      lines: [{ text: "Office cleaning: 12 months, ex VAT", h: true }],
      table: { columns: ["Supplier", "Quoted", "Sum", "12 months ex VAT"], rows: COMPARISON.rows },
      tail: [
        { text: COMPARISON.cons, key: "t-cons" },
        { text: COMPARISON.rank, key: "t-rank" },
        { text: COMPARISON.award, key: "t-award" },
      ],
    },
    {
      id: "req",
      tab: "Requirement.docx",
      kind: "doc",
      title: "Requirement.docx",
      meta: "Wendlemoor Print Ltd, office cleaning",
      lines: [
        { text: "What we need", h: true },
        { text: `Office cleaning at Unit 2, Saltings Road: ${HOURS} hours a week, Monday to Friday, all year.`, key: "r-hours" },
        { text: "The cleaner supplies all consumables: toilet rolls, hand soap, paper towels and bin liners.", key: "r-cons" },
        { text: "Twelve-month contract.", key: "r-term" },
        { text: "How we compare", h: true },
        { text: "Every price is compared over 12 months, ex VAT.", key: "r-basis" },
        { text: "The panel scores price and quality against the scoring guide. The operations director approves the award.", key: "r-panel" },
      ],
    },
    {
      id: "quotes",
      tab: "Three quotes.pdf",
      kind: "doc",
      title: "Three quotes.pdf",
      meta: "Received by email, prices as quoted",
      lines: [
        { text: QUOTES.a.name, h: true },
        { text: `${pounds(QUOTES.a.monthlyExVat)} a month plus VAT, for ${HOURS} hours a week.`, key: "q-a-price" },
        { text: "All consumables included. Twelve-month contract.", key: "q-a-cons" },
        { text: QUOTES.b.name, h: true },
        { text: `${pounds(QUOTES.b.weeklyIncVat)} a week including VAT, for ${HOURS} hours a week.`, key: "q-b-price" },
        { text: "Consumables are not included. We supply them and charge at cost each month. Twelve-month contract.", key: "q-b-cons" },
        { text: QUOTES.c.name, h: true },
        { text: `${pounds(QUOTES.c.hourlyExVat)} an hour plus VAT, ${HOURS} hours a week.`, key: "q-c-price" },
        { text: "Consumables included. Twelve-month contract.", key: "q-c-cons" },
      ],
    },
  ],
  steps: [
    {
      id: "vat",
      label: "Same tax",
      title: "Every price ex VAT?",
      task: "Click the row in the comparison that still has VAT in it.",
      view: "reply",
      pick: { doc: "reply", right: ["c-b"], hint: "Read the Quoted column: which price says it includes VAT?" },
      found: `Found it: ${pounds(AI_B)} still has the VAT in.`,
      missed: `It was ${QUOTES.b.name}.`,
      why: `Tillbrook quoted ${pounds(QUOTES.b.weeklyIncVat)} a week including VAT at 20%, so the price ex VAT is ${pounds(QUOTES.b.weeklyIncVat)} divided by 1.2: ${pounds(WEEKLY_B_EX)} a week. Over ${WEEKS} weeks that is ${pounds(TRUE_B)}, not ${pounds(AI_B)}. The ${pounds(AI_B - TRUE_B)} difference is the VAT, and it made the lowest quote look like the middle one.`,
    },
    {
      id: "weeks",
      label: "Same period",
      title: "A year is 52 weeks.",
      task: "Click the row whose sum does not cover a whole year.",
      view: "reply",
      pick: { doc: "reply", right: ["c-c"], hint: "Work each sum out yourself. How many weeks does each one cover?" },
      found: "Found it: 4 weeks x 12 months is 48 weeks.",
      missed: `It was ${QUOTES.c.name}.`,
      why: `${pounds(QUOTES.c.hourlyExVat)} an hour for ${HOURS} hours is ${pounds(WEEKLY_C)} a week. Four weeks times twelve months is 48 weeks, so ${pounds(AI_C)} leaves out 4 weeks of cleaning. Over ${WEEKS} weeks it is ${pounds(TRUE_C)}, ${pounds(TRUE_C - AI_C)} more.`,
    },
    {
      id: "scope",
      label: "Same scope",
      title: "Read what each one includes.",
      task: "The comparison says all three include consumables. Click the line in the quotes that shows it is wrong.",
      view: "quotes",
      pick: {
        doc: "quotes",
        right: ["q-b-cons"],
        hint: "Read the line under each price.",
        wrong: { "q-b-price": "That line is about VAT. Read the one under it." },
      },
      found: "Found it: Tillbrook charges for consumables on top.",
      missed: "It was the line under Tillbrook's price.",
      why: `The requirement asks the cleaner to supply consumables. Tillbrook's price leaves them out and charges them at cost each month, so its ${pounds(TRUE_B)} is not for the same job as the other two. A missing item is the easiest fault to miss, because there is nothing to read.`,
    },
    {
      id: "next",
      label: "What next",
      title: "It recommends an award. What now?",
      task: "Choose what you do next.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: `Award the contract to Tillbrook: corrected, it is the cheapest at ${pounds(TRUE_B)}.`,
            why: `${pounds(TRUE_B)} leaves out consumables, so it is not yet a like-for-like price. Tillbrook is ${pounds(TRUE_C - TRUE_B)} a year below Ferncastle before them, and whether it stays cheapest depends on what they cost. The award is not yours to make either: the panel scores and the operations director approves.`,
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, Tillbrook is ${pounds(TRUE_B)}, Ferncastle ${pounds(TRUE_C)} and Sallowgate ${pounds(TRUE_A)}. Tillbrook is ${pounds(TRUE_C - TRUE_B)} below Ferncastle, but without consumables, so ask it to price them. Then the panel scores like-for-like prices against the guide.`,
          },
          {
            text: "Ask the tool to score the quality sections against the guide too, so the panel gets a full ranking.",
            why: "The scoring guide is for the panel. A ranking from the tool would still rest on two wrong totals and a missing cost, and it would put a recommendation in front of the people meant to decide.",
          },
        ],
      },
    },
  ],
};

/* PPN 017 (read 16 December 2026): a Cabinet Office procurement policy note
 * for central government departments, their executive agencies and
 * non-departmental public bodies; "Other public sector contracting
 * authorities may wish to apply" it. Published 17 February 2025, for
 * procurements from 24 February 2025. Not law. The note calls itself a
 * Procurement Policy Note, not guidance, so the copy does too. Statements
 * relied on: suppliers' use of AI "is not prohibited"; Annex B's example
 * questions "should not be scored or taken into account when assessing a
 * tender", and "Whether, and if so how, any questions are to be scored
 * should be set out in the tender notice" or associated tender documents;
 * outputs where "statements, facts or references appear plausible, but are
 * in fact false"; "Additional due diligence"; controls so suppliers "do not
 * use confidential contracting authority information" as training data for
 * AI; and, as a general point, "decisions are made with the support of AI
 * systems, not a reliance upon them". */
const PPN = { label: "Cabinet Office, PPN 017: Improving transparency of AI use in procurement, February 2025", href: "https://www.gov.uk/government/publications/ppn-017-improving-transparency-of-ai-use-in-procurement/ppn-017-improving-transparency-of-ai-use-in-procurement-html" };

export const FLUENT_MODULE_314: ModuleManifest = {
  n: 314,
  slug: "fair-quotes-clean-tenders",
  title: "Fair quotes, clean tenders",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Compare bids on equal terms and keep the award with a person.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Wendlemoor Print", recents: ["Paper supplier price rise", "Van lease renewal dates", "Printer service quotes", "Supplier list, checked"] },
  practiseLine: "1 comparison of quotes, then 4 checks",
  quickRef: "Supplier quotes: only in the tool your company approved for them. Scoring and the award stay with people.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It lines up three quotes in seconds. The award is still yours.",
      lead: "AI can read three quotes, put them in a table and rank them. It can also leave VAT in one price, count a year as 48 weeks and miss what a quote leaves out, and the table looks just as neat. Your part is to make the comparison fair before anyone scores it.",
      note: "By the end you will have checked a comparison of three quotes in {{tool}} and found three faults.",
      cta: "Start with the policy note",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the policy note",
      heading: "Government buyers have a policy note on it.",
      lead: "PPN 017 is a Cabinet Office policy note on AI in procurement, February 2025, for central government departments, their executive agencies and non-departmental public bodies. It is not law, and other public bodies may choose to apply it. Its advice is useful to any buyer.",
      cards: [
        {
          title: "Suppliers may use AI",
          tag: "PPN 017",
          body: "The note says suppliers' use of AI is not prohibited when they bid. Its example questions on how a supplier used AI are for information only: they should not be scored or taken into account when assessing a tender. Whether any question is scored should be set out in the tender notice or tender documents.",
          sources: [PPN],
        },
        {
          title: "Plausible is not true",
          tag: "PPN 017",
          tint: "warn",
          body: "The note warns that AI can write statements, facts or references that look plausible but are false. It asks buyers to do more checking of what a bid claims.",
          sources: [PPN],
        },
        {
          title: "Support, not reliance",
          tag: "PPN 017",
          tint: "crit",
          body: "As a general point, not only about bids, the note says decisions should be made with the support of AI systems, not a reliance on them. On tenders, it asks buyers to put controls in place so suppliers do not use the buyer's confidential information to train AI.",
          sources: [PPN],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · equal terms",
      heading: "Put every price on the same basis.",
      lead: "Quotes rarely arrive priced the same way. Four things to line up before you compare.",
      cards: [
        { title: "Same period", tag: "Weeks and months", tint: "warn", body: "Turn every price into the same period, such as twelve months. A year is 52 weeks, not 4 weeks times 12. That shortcut drops four weeks." },
        { title: "Same tax", tag: "VAT", body: "Compare every price ex VAT, or every price with it, never a mix. To take VAT at 20% off a price that includes it, divide by 1.2: £120 becomes £100." },
        { title: "Same scope", tag: "What is in it", tint: "crit", body: "Check what each quote includes: materials, delivery, call-outs, contract length and notice. A low price that leaves something out is not the low price yet." },
        { title: "Show the sum", tag: "The working", body: "Ask the tool to show each sum, then work one out yourself. A sum you can see is a sum you can check." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · keep it clean",
      heading: "Fair to every bidder, and clear who decides.",
      lead: "Three habits that keep a tender clean.",
      cards: [
        { title: "Bids only where approved", tag: "Confidential", tint: "crit", body: "A bid is confidential to the supplier who sent it. It goes only into the tool your company approved for supplier quotes. Never a personal account, even a paid one." },
        { title: "Check what a bid claims", tag: "References", tint: "warn", body: "A past client, an accreditation or a figure in a bid may be true or may be invented. Check it with the client named, or the register, before the panel relies on it. Asking the supplier who made the claim is no check." },
        { title: "Scores belong to the panel", tag: "The award", body: "The tool can lay out the facts. The panel scores against the guide, and the person your company names approves the award. A tool's ranking is not a score." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool.",
      lead: "What each maker's own pages say about working with spreadsheets. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Putting quotes into one table, with every sum shown. A first list of what each quote includes and leaves out." },
        { title: "Never trust it with", tint: "crit", body: "A total you have not worked once yourself. A claim in a bid that nobody has checked. Scoring, ranking or the award. Bids in a tool your company has not approved." },
        { title: "Who signs it off", tint: "I", body: "You, for the comparison you hand over. The scores: the panel, against the guide. The award: the person your company names to approve it." },
      ],
      note: "Keep this card. The test is the same every time: same period, same tax, same scope?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A quote says £420 a week including VAT at 20%. You compare ex VAT.",
          stem: "What is it over 52 weeks?",
          options: ["£21,840: £420 times 52.", "£18,200: £350 times 52.", "£20,160: £420 a week times 48."],
          answer: 1,
          why: "£420 divided by 1.2 is £350 a week ex VAT. Times 52 weeks is £18,200. £21,840 leaves £3,640 of VAT in, and 48 weeks leaves out a month.",
        },
        {
          kind: "choose",
          scenario: "A bid names a hospital trust as a past client, and the tool's summary repeats it.",
          stem: "Before the panel relies on it?",
          options: ["Check it with the client named.", "Trust it: the supplier put it in writing.", "Ask the tool whether it is true."],
          answer: 0,
          why: "A claim in a bid can be plausible and still false. Check it with the hospital trust itself, not the supplier who made the claim. The tool can only repeat what the bid says.",
        },
        {
          kind: "choose",
          scenario: "The tool ranks three bids and recommends a winner.",
          stem: "Who decides the award?",
          options: ["The tool: it read every bid.", "The panel, then whoever approves.", "Whoever ran the comparison in the tool."],
          answer: 1,
          why: "The panel scores against the guide, and the person your company names approves. The tool supports the decision; it does not make it.",
        },
        {
          kind: "choose",
          scenario: "Your company follows PPN 017 and used its example AI question, for information only. A supplier answers: it used AI to draft the bid.",
          stem: "How does that change its score?",
          options: ["Mark it down for using AI at all.", "Mark it up for being open.", "It does not: it is not scored."],
          answer: 2,
          why: "PPN 017's example AI questions are for information only: they should not be scored or taken into account. Suppliers may use AI. Check the bid's claims instead.",
        },
        {
          kind: "choose",
          scenario: "You only have your personal account, and you want help comparing two bids.",
          stem: "Can the bids go in it?",
          options: ["No: nothing from work goes in.", "Yes, if you pay for the account.", "Yes, with the names taken out."],
          answer: 0,
          why: "Nothing from work goes into a personal account, even a paid one. A bid is confidential to the supplier. Ask your manager which tool is approved.",
        },
      ],
    },
  },
};
