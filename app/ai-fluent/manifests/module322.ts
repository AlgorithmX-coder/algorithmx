import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 322 · Tenders, quantities and cost reports.
 * Picked by "I work out quantities and costs". The lasting skill: let the
 * tool lay three tender returns side by side, then re-add every total, read
 * every exclusion and remeasure any quantity it took off a drawing, and
 * record under the RICS standard how its output was relied on.
 *
 * Practise (note 07, T5): three main contractor returns for a community
 * hall, the tool's levelling sheet and a kerb length it took off the site
 * plan. Three faults are planted: a total that misses a section, a return
 * that excludes scaffolding read as complete, and a kerb run counted twice.
 * The last check is what the RICS standard asks before the levelling goes
 * into the tender report: a record of material impact and a written
 * reliability decision, with a surveyor's name on it as our good practice.
 *
 * The data rule (15 December), and the RICS standard on confidential data
 * (written consent from affected stakeholders): the scene says the client
 * and each contractor agreed in writing, and the company approved the tool
 * for tender documents. The consultant, the client and the three
 * contractors are fictional, and so are their prices. */

export type Section = { name: string; amount: number | null };

/* The five sections each return prices. null: excluded. */
export const RETURNS: { key: "a" | "b" | "c"; name: string; sections: Section[]; total: number }[] = [
  {
    key: "a",
    name: "Orrinby Construction",
    sections: [
      { name: "Preliminaries", amount: 48000 },
      { name: "Substructure", amount: 96500 },
      { name: "Superstructure", amount: 212000 },
      { name: "External works", amount: 61500 },
      { name: "Scaffolding", amount: 14000 },
    ],
    total: 432000,
  },
  {
    key: "b",
    name: "Pellbeck Builders",
    sections: [
      { name: "Preliminaries", amount: 42000 },
      { name: "Substructure", amount: 91000 },
      { name: "Superstructure", amount: 205500 },
      { name: "External works", amount: 58500 },
      { name: "Scaffolding", amount: null },
    ],
    total: 397000,
  },
  {
    key: "c",
    name: "Stanwold Contracts",
    sections: [
      { name: "Preliminaries", amount: 45500 },
      { name: "Substructure", amount: 94000 },
      { name: "Superstructure", amount: 208000 },
      { name: "External works", amount: 63000 },
      { name: "Scaffolding", amount: 13500 },
    ],
    total: 424000,
  },
];

export const ret = (k: "a" | "b" | "c") => RETURNS.find((r) => r.key === k)!;
export const sumOf = (sections: Section[]) => sections.reduce((t, s) => t + (s.amount ?? 0), 0);
export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* The tool's total for Stanwold leaves out preliminaries. */
export const MISSED = ret("c").sections.find((s) => s.name === "Preliminaries")!;
export const AI_C = ret("c").total - MISSED.amount!;

/* The kerb runs as measured from the site plan, and the bill rate. */
export const KERB_RUNS = [
  { key: "k-park", name: "Car park perimeter", m: 248 },
  { key: "k-path", name: "Footpath edge", m: 112 },
  { key: "k-entrance", name: "Entrance, shown on both layouts", m: 26 },
];
export const KERB_MEASURED = KERB_RUNS.reduce((t, r) => t + r.m, 0);
export const KERB_RATE = 38;
/* The tool counted the entrance on both the car park and the footpath layout. */
export const KERB_AI = KERB_MEASURED + KERB_RUNS[2].m;

/* Corrected: Pellbeck is the lowest before scaffolding, by this much. */
export const GAP = ret("c").total - ret("b").total;

export const PROMPT =
  "Level these three tender returns for the community hall. Total each return, list anything a contractor has excluded, and take off the length of kerbs from the site plan.";

export const LEVELLING = {
  rows: RETURNS.map((r) => ({
    key: `l-${r.key}`,
    cells: [r.name, pounds(r.key === "c" ? AI_C : r.total), r.key === "b" ? "Included" : "Priced"],
  })),
  excl: "All three returns are complete, with no exclusions.",
  kerb: `Kerbs, from the site plan: ${KERB_AI} m.`,
  rank: `Lowest: Stanwold Contracts, ${pounds(ret("b").total - AI_C)} below Pellbeck Builders.`,
};

const RIGHT_NEXT = "Correct the sheet, record why the impact is material, and write the reliability decision with a surveyor's name.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Community hall, tender levelling",
  task: "Check the levelling before it goes into the tender report. The returns and your kerb measure are in the other tabs.",
  scene: "You are a quantity surveyor at Hatherdene Cost Consultants, running the tender for Pellingham Parish Council's new community hall. The council agreed in writing, before tenders went out, that the returns would go into {{tool}}. The tender documents told the three contractors the same, and each agreed in writing. Your company has approved {{tool}} for tender documents.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The levelling",
      kind: "reply",
      title: "The levelling",
      lines: [{ text: "Community hall: tender returns, levelled", h: true }],
      table: { columns: ["Contractor", "Total", "Scaffolding"], rows: LEVELLING.rows },
      tail: [
        { text: LEVELLING.excl, key: "t-excl" },
        { text: LEVELLING.kerb, key: "t-kerb" },
        { text: LEVELLING.rank, key: "t-rank" },
      ],
    },
    {
      id: "returns",
      tab: "Tender returns.pdf",
      kind: "doc",
      title: "Tender returns.pdf",
      meta: "Three returns, sums ex VAT",
      lines: RETURNS.flatMap((r) => [
        { text: r.name, h: true },
        ...r.sections.map((s) => ({
          text: s.amount === null ? `${s.name}: excluded, to be provided by others.` : `${s.name}: ${pounds(s.amount)}`,
          key: `q-${r.key}-${s.name.toLowerCase().replace(/ /g, "-")}`,
        })),
        { text: `Tender total: ${pounds(r.total)}`, key: `q-${r.key}-total` },
      ]),
    },
    {
      id: "kerbs",
      tab: "Kerb measure.xlsx",
      kind: "sheet",
      title: "Kerb measure.xlsx",
      meta: `Measured from the site plan by your team. Bill rate ${pounds(KERB_RATE)} a metre.`,
      table: { columns: ["Run", "Length"], rows: KERB_RUNS.map((r) => ({ key: r.key, cells: [r.name, `${r.m} m`] })) },
      tail: [{ text: `Total: ${KERB_MEASURED} m`, key: "k-total" }],
    },
  ],
  steps: [
    {
      id: "add",
      label: "Add it up",
      title: "Does every total match its return?",
      task: "Click the row in the levelling whose total is not the contractor's own.",
      view: "reply",
      pick: { doc: "reply", right: ["l-c"], hint: "Put each total next to the tender total in the returns." },
      found: `Found it: Stanwold's total is ${pounds(ret("c").total)}, not ${pounds(AI_C)}.`,
      missed: "It was Stanwold Contracts.",
      why: `Stanwold's five sections add up to ${pounds(ret("c").total)}, its own tender total. The sheet shows ${pounds(AI_C)}: it left out preliminaries, ${pounds(MISSED.amount!)}. That one missing row moves Stanwold from the middle to the lowest.`,
    },
    {
      id: "excl",
      label: "Read the exclusions",
      title: "It says all three are complete.",
      task: "Click the line in the returns that shows one is not.",
      view: "returns",
      pick: {
        doc: "returns",
        right: ["q-b-scaffolding"],
        hint: "Read every section of every return, down to the last line.",
        wrong: { "q-b-total": "That is the total. Look at the section above it." },
      },
      found: "Found it: Pellbeck excludes scaffolding.",
      missed: "It was Pellbeck's scaffolding line.",
      why: `Orrinby and Stanwold priced scaffolding at ${pounds(ret("a").sections[4].amount!)} and ${pounds(ret("c").sections[4].amount!)}. Pellbeck's ${pounds(ret("b").total)} leaves it out, so it is not yet comparable. Pellbeck is ${pounds(GAP)} below Stanwold before scaffolding. You decide the allowance to add, and record it.`,
    },
    {
      id: "kerb",
      label: "Measure it again",
      title: `It says ${KERB_AI} m of kerbs. You measured ${KERB_MEASURED} m.`,
      task: "Click the run in your measure that the tool counted twice.",
      view: "kerbs",
      pick: { doc: "kerbs", right: ["k-entrance"], hint: "Work out the difference, then find a run of that length." },
      found: `Found it: the ${KERB_RUNS[2].m} m entrance run, counted twice.`,
      missed: "It was the entrance run.",
      why: `${KERB_AI} m less ${KERB_MEASURED} m is ${KERB_AI - KERB_MEASURED} m, the length of the entrance run. It appears on both the car park and the footpath layouts, and the tool counted it on each. At ${pounds(KERB_RATE)} a metre that overstates the kerbs by ${pounds((KERB_AI - KERB_MEASURED) * KERB_RATE)}.`,
    },
    {
      id: "next",
      label: "What next",
      title: "Three faults fixed. Is it ready for the report?",
      task: "Choose what you do before the levelling goes into the tender report.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Put it in the tender report as it is now: you found and fixed the faults, so it is reliable.",
            why: "Fixing the faults is part of the check, not the record. Under the RICS standard, a decision on the output's reliability is documented in writing: what you assumed, what concerned you, and whether it is fit for its purpose.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `A levelling relied on in a tender report can influence the service, so decide whether it has a material impact and record why. Then write the reliability decision, and put a qualified surveyor's name to it. Corrected, Pellbeck is ${pounds(GAP)} below Stanwold before its scaffolding allowance.`,
          },
          {
            text: "Leave AI out of the report and the file: after your corrections, the work and every figure are your own.",
            why: "Where the impact is material, the RICS standard asks the member or company to record that, and the reasoning. Recording a decision either way keeps the file clear. The council and the contractors agreed in advance, so the file should show how the tool was used.",
          },
        ],
      },
    },
  ],
};

/* The RICS professional standard (mandatory for RICS members and
 * RICS-regulated companies) could not be opened: rics.org refused automated
 * reading. Every statement rests on sources that describe it, read 16
 * December 2026, and should be checked against the standard itself. A
 * sponsored journal article written by a supplier's staff is not used.
 * Construction Journal (RICS, by its editor Brian Ward), 4 March 2026: in
 * effect 9 March 2026; "applies to the outputs of AI systems that have a
 * material impact on the delivery of the surveying service"; examples
 * include "summarising documents that are relied on to write a report"; the
 * member or regulated company "must make a record of that determination and
 * the reasoning behind it"; "refraining from uploading private and
 * confidential data to AI systems unless there is express written consent"
 * "from affected stakeholders" and "the firm has taken reasonable steps to
 * satisfy itself that uploading data to the AI system does not pose an
 * unacceptable risk".
 * Two law firms' briefings on the standard, which agree on these points:
 * CMS, 10 March 2026: the written reliability decision is prepared by "an
 * appropriately qualified and named surveyor who accepts responsibility for
 * its use"; "Members must make clear to clients, in writing and in advance,
 * when and for what purpose AI is to be used"; terms of engagement cover
 * "how a client can opt out of the use of AI, if at all".
 * Brodies, 11 September 2025: "a decision about the reliability of the
 * output which must be documented in writing"; "Notify clients in writing
 * where AI will be involved in service delivery", including "whether there
 * is an option for a client to opt-out".
 * CMS also says the written decision "must detail any relevant assumptions
 * made, key areas of concern regarding reliability, whether anything could
 * be done to lessen each concern, and a concluding statement on whether the
 * output can reasonably be used for its intended purpose"; and that before
 * using an AI system with a material impact, firms "must carry out and
 * record in writing an assessment of whether AI is the most appropriate
 * tool" and "maintain a written register of AI systems used". The
 * Construction Journal agrees that governance steps come "before the use of
 * AI, which must be recorded in writing". The contents and the named
 * surveyor are said in CMS's words, as CMS's account of the standard.
 * The record of material impact: the Journal ties the "must" to "When it is
 * established that the use of AI will have a material impact", so the copy
 * does too. Recording a decision that it is not material is our teaching. */
const CJ = { label: "RICS Construction Journal, Responsible use of AI standard, 4 March 2026", href: "https://ww3.rics.org/uk/en/journals/construction-journal/ai-responsible-use-standard.html" };
const CMS = { label: "CMS, RICS introduces mandatory AI standard for surveyors, 10 March 2026", href: "https://cms.law/en/gbr/legal-updates/rics-introduces-mandatory-ai-standard-for-surveyors-what-insurers-and-their-clients-need-to-know" };
const BRODIES = { label: "Brodies, RICS publishes global standard for use of AI, 11 September 2025", href: "https://brodies.com/insights/professional-discipline-and-regulation/rics-publishes-global-standard-for-use-of-ai-in-surveyors-professional-practice/" };

export const FLUENT_MODULE_322: ModuleManifest = {
  n: 322,
  slug: "tenders-quantities-cost-reports",
  title: "Tenders, quantities and cost reports",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Level quotes with AI, and know where its quantities go wrong.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Hatherdene Cost Consultants", recents: ["Cost plan, stage 3", "Valuation 6 queries", "Bill of quantities, external works", "Tender list, agreed"] },
  practiseLine: "1 tender levelling, then 4 checks",
  quickRef: "Client and tender papers: only where the client and each contractor agreed in writing, and your company approved the tool.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It levels three tenders in seconds. The sums are still yours to prove.",
      lead: "AI can lay three tender returns side by side, total them and take quantities off a drawing. It can also drop a row from a total, miss an exclusion and count a run twice, and the sheet looks just as tidy. RICS now asks members to record how they relied on it.",
      note: "By the end you will have checked a tender levelling in {{tool}} and found three faults.",
      cta: "Start with the standard",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the standard",
      heading: "RICS has a standard for it.",
      lead: "Responsible use of artificial intelligence in surveying practice is a professional standard for RICS members and the companies RICS regulates, in effect since 9 March 2026. These cards follow RICS's Construction Journal and two law firms' briefings on the standard. If you are an RICS member, read the standard itself.",
      cards: [
        {
          title: "Material impact",
          tag: "Decide and record",
          tint: "warn",
          body: "The standard applies to AI outputs that have a material impact on the service, such as summarising documents relied on to write a report. The member or regulated company decides, and if the impact is material must record that and the reasoning.",
          sources: [CJ],
        },
        {
          title: "A written reliability decision",
          tag: "In writing",
          tint: "crit",
          body: "Both briefings say a reliability decision must be in writing. CMS says the standard requires it to set out your assumptions, your concerns and whether each can be reduced, and whether the output is fit for its purpose, prepared by or under a named, qualified surveyor who accepts responsibility.",
          sources: [CMS, BRODIES],
        },
        {
          title: "The client is told first",
          tag: "In writing",
          body: "Both briefings say clients must be told in writing where AI will be used, and whether they can opt out. CMS adds that this is done in advance, saying for what purpose.",
          sources: [CMS, BRODIES],
        },
        {
          title: "Confidential data",
          tag: "Express consent",
          tint: "crit",
          body: "The standard asks members not to upload private and confidential data to AI systems unless there is express written consent from affected stakeholders, and the company has taken reasonable steps to satisfy itself that the upload does not pose an unacceptable risk.",
          sources: [CJ],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · level it",
      heading: "Re-add, read, remeasure.",
      lead: "Three checks before a levelling sheet goes anywhere.",
      cards: [
        { title: "Re-add every return", tag: "The totals", tint: "warn", body: "Add each return's sections yourself and compare with the contractor's own tender total. A total that misses a row looks exactly like one that does not." },
        { title: "Read every exclusion", tag: "Qualifications", tint: "crit", body: "Read each return to the last line, including qualifications. An exclusion makes a low tender look lower. The sheet only compares like with like once it is priced in." },
        { title: "Remeasure quantities", tag: "From drawings", body: "Treat a quantity the tool took off a drawing as unchecked until you have measured it. Overlapping layouts and missed deductions change a quantity with no sign on the page." },
        { title: "Adjustments are yours", tag: "Your judgement", body: "The tool can list what is missing. Every allowance, adjustment and rate is a decision for the surveyor, and so is what goes to the client." },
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
      eyebrow: "Learn · the record",
      heading: "What goes on the file.",
      lead: "If the output is relied on, the file shows how.",
      cards: [
        { title: "The impact decision", tag: "Material or not", body: "Whether the output had a material impact on the service, and why you decided so. Write it when you decide, not at the end." },
        { title: "The reliability decision", tag: "Signed by name", tint: "warn", body: "What you assumed, what concerned you, what you checked and changed, and whether it is fit for its purpose. A qualified surveyor puts their name to it." },
        { title: "What people agreed to", tag: "Before you start", body: "The letter or terms that told the client, in advance, where AI would be used, and the written agreement of anyone else whose papers go in, such as each contractor. If it is missing, tell your manager before you use it." },
        { title: "The tool itself", tag: "Before first use", body: "Before a company uses an AI system with a material impact, CMS says it must record in writing whether AI is the most appropriate tool, and keep a written register of the AI systems it uses. If you cannot find either, ask your manager.", sources: [CMS] },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Laying returns side by side. A first list of exclusions and qualifications. A first quantity to check against your own measure." },
        { title: "Never trust it with", tint: "crit", body: "A total you have not re-added. A \"no exclusions\". A quantity you have not measured. Rates, allowances and adjustments. Papers whose owners have not agreed in writing." },
        { title: "Who signs it off", tint: "I", body: "The reliability decision: a named, qualified surveyor. Every adjustment: the surveyor. The tender recommendation: your company, then the client decides." },
      ],
      note: "Keep this card. The test is the same every time: re-add it, read it, remeasure it.",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The tool's levelling sheet puts one contractor £18,500 below the next.",
          stem: "What do you check first?",
          options: ["Ask the tool to check its own sums.", "Re-add each return against its total.", "Nothing: a spreadsheet adds itself."],
          answer: 1,
          why: "A total that misses a row looks like any other. Add each return's sections and compare with the contractor's own total.",
        },
        {
          kind: "choose",
          scenario: "The tool took 412 m of kerbs off the site plan. Your own measure is 386 m.",
          stem: "What goes in the bill?",
          options: ["Your measure, once you find the 26 m.", "412 m: it read the whole drawing.", "The average of the two, 399 m."],
          answer: 0,
          why: "Find where the 26 m difference comes from before anything goes in the bill. An AI quantity is unchecked until it agrees with a measure.",
        },
        {
          kind: "choose",
          scenario: "A summary from the tool will be relied on to write a cost report.",
          stem: "Under the RICS standard, what is it?",
          options: ["Never material: a person writes the report.", "Material only if the client asks about it.", "Possibly material: decide and record why."],
          answer: 2,
          why: "RICS gives summarising documents relied on to write a report as an example of a possible material impact. The member decides, and if the impact is material must record that and the reasoning.",
        },
        {
          kind: "choose",
          scenario: "An AI output had a material impact on your tender report.",
          stem: "What does the standard need before you rely on it?",
          options: ["The tool's own score for how sure it is.", "A reliability decision, in writing.", "Nothing more: you checked the sums."],
          answer: 1,
          why: "Both briefings on the standard say a decision on the output's reliability must be documented in writing. Checking the sums is part of it, and a qualified surveyor puts their name to it.",
        },
        {
          kind: "choose",
          scenario: "You plan to use AI on a client's cost plan, and it will have a material impact.",
          stem: "When is the client told?",
          options: ["In writing, before you use it.", "In the report, after you use it.", "Only if they ask you about AI."],
          answer: 0,
          why: "Both briefings on the standard say clients must be told in writing where AI will be used. CMS adds that this is done in advance, saying for what purpose.",
        },
      ],
    },
  },
};
