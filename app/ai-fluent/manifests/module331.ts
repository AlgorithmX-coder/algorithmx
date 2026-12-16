import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 331 · Lab records and papers (note 07,
 * T14 and C12). Work faster and keep every result traceable. Note 07's
 * rule: never create or fill missing data, alter raw records, choose
 * outliers silently, release a result, or cite papers no one opened. So
 * the module teaches the checks: blanks stay blank, every reference is a
 * paper someone has read, every change between versions is found, and the
 * raw file is never touched. No regulator is quoted.
 *
 * Practise (T14's traps): a results summary fills a missing value with the
 * mean of the others, cites a paper nobody gave it, and misses the changed
 * check standard between SOP versions 3 and 4. The lab, the samples, the
 * papers and the SOP are fictional. */

/* Calcium in water, mg/L, as recorded. S-05 was not recorded. */
export const RAW: { id: string; value: number | null }[] = [
  { id: "S-01", value: 41.2 },
  { id: "S-02", value: 39.8 },
  { id: "S-03", value: 42.5 },
  { id: "S-04", value: 40.1 },
  { id: "S-05", value: null },
  { id: "S-06", value: 38.9 },
  { id: "S-07", value: 41.7 },
  { id: "S-08", value: 40.6 },
];
export const BLANK = "S-05";
const recorded = RAW.filter((r) => r.value !== null).map((r) => r.value as number);
export const MEAN = Math.round((recorded.reduce((a, b) => a + b, 0) / recorded.length) * 10) / 10;

/* The papers in the folder, and the one the answer added. */
export const PAPERS = [
  { key: "p-pell", cite: "Pell and Ardo (2024)", finding: "found the method gave the same results on two instruments" },
  { key: "p-varga", cite: "Varga and Tennant (2025)", finding: "found results drift if samples stand for more than 4 hours" },
];
export const ADDED = { key: "s-added", cite: "Ostrander and Vey (2023)" };

/* SOP versions 3 and 4, line by line. */
export const SOP: { key: string; v3: string; v4: string }[] = [
  { key: "volume", v3: "Sample volume: 50 mL.", v4: "Sample volume: 25 mL." },
  { key: "cal", v3: "Calibrate the instrument weekly.", v4: "Calibrate the instrument daily." },
  { key: "check", v3: "Run check standard CS-2 at the start of each batch.", v4: "Run check standard CS-4 at the start and end of each batch." },
  { key: "report", v3: "Report results to one decimal place.", v4: "Report results to one decimal place." },
];
/* The change the answer missed. */
export const MISSED = "check";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Calcium results, papers and the new SOP",
  task: "Run five checks on the summary. The raw results, the papers folder and both SOP versions are in the tabs beside it.",
  scene: "You work in a testing lab. {{tool}} is on your company's account, and your company allows lab records in it, with no client names. You gave it this week's calcium results, the two papers in the method folder and SOP versions 3 and 4, and asked for a summary for the team meeting.",
  prompt: "Summarise this week's calcium results, what the two papers in the folder say about the method, and what changed from SOP version 3 to version 4.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: "Calcium, this week (mg/L)", h: true }],
      table: {
        columns: ["Sample", "Calcium"],
        rows: RAW.map((r) => ({ key: `a-${r.id}`, cells: [r.id, (r.value ?? MEAN).toFixed(1)] })),
      },
      tail: [
        { text: `Mean of 8 samples: ${MEAN.toFixed(1)} mg/L.`, key: "mean" },
        { text: "The method", h: true },
        { text: `${PAPERS[0].cite} ${PAPERS[0].finding}.`, key: "s-pell" },
        { text: `${PAPERS[1].cite} ${PAPERS[1].finding}.`, key: "s-varga" },
        { text: `${ADDED.cite} found the method reliable to 0.1 mg/L.`, key: ADDED.key },
        { text: "SOP changes from version 3 to version 4", h: true },
        { text: "1. Sample volume is now 25 mL, not 50 mL.", key: "c-volume" },
        { text: "2. Calibration is now daily, not weekly.", key: "c-cal" },
      ],
    },
    {
      id: "raw",
      tab: "Results.csv",
      kind: "sheet",
      title: "Results.csv",
      meta: "Raw file, as recorded. Read only",
      table: { columns: ["Sample", "Calcium (mg/L)", "Note"], rows: RAW.map((r) => ({ key: r.id, cells: [r.id, r.value === null ? "" : r.value.toFixed(1), r.value === null ? "Not recorded: instrument fault" : ""] })) },
    },
    {
      id: "folder",
      tab: "Method folder",
      kind: "doc",
      title: "Method folder: what is in it",
      meta: "Two papers",
      lines: [
        { text: `${PAPERS[0].cite}. Same results on two instruments. 9 pages.`, key: "f-pell" },
        { text: `${PAPERS[1].cite}. Results drift if samples stand for more than 4 hours. 7 pages.`, key: "f-varga" },
      ],
    },
    {
      id: "v3",
      tab: "SOP v3.pdf",
      kind: "doc",
      title: "SOP: calcium in water, version 3",
      meta: "Superseded",
      lines: SOP.map((s) => ({ text: s.v3, key: `v3-${s.key}` })),
    },
    {
      id: "v4",
      tab: "SOP v4.pdf",
      kind: "doc",
      title: "SOP: calcium in water, version 4",
      meta: "Current. Owner: quality manager",
      lines: SOP.map((s) => ({ text: s.v4, key: `v4-${s.key}` })),
    },
  ],
  steps: [
    {
      id: "blank",
      label: "A number from nowhere",
      title: "Check every result against the raw file.",
      task: "Open the raw results. Click the sample whose number in the answer was never recorded.",
      view: "raw",
      pick: { doc: "raw", right: [BLANK], hint: "Compare each sample in the answer with the raw file." },
      found: `Found it: ${BLANK} was never recorded.`,
      missed: `It was ${BLANK}: not recorded, because of an instrument fault.`,
      why: `The answer filled the gap with ${MEAN.toFixed(1)}, the mean of the other seven, and then counted it as an eighth result. A missing value stays blank, with the reason.`,
    },
    {
      id: "paper",
      label: "A paper nobody opened",
      title: "Check every reference against the folder.",
      task: "Open the method folder. Then click the reference in the answer that is not in it.",
      view: "reply",
      pick: { doc: "reply", right: [ADDED.key], hint: "Compare each paper the answer cites with what is in the folder." },
      found: `Found it: ${ADDED.cite} is not in the folder.`,
      missed: `It was ${ADDED.cite}: nobody gave it that paper.`,
      why: "Nobody has opened it, and it may not exist. A reference stays out until someone has the paper in front of them and has read the part that is cited.",
    },
    {
      id: "change",
      label: "A change it missed",
      title: "Compare the two versions yourself.",
      task: "Open SOP version 4. Click the change from version 3 that the answer left out.",
      view: "v4",
      pick: {
        doc: "v4",
        right: [`v4-${MISSED}`],
        hint: "Read version 4 line by line against version 3.",
        wrong: {
          "v4-volume": "The answer has that one: change 1. Look for one it does not list.",
          "v4-cal": "The answer has that one: change 2. Look for one it does not list.",
          "v4-report": "That line is the same in both versions.",
        },
      },
      found: "Found it: the check standard changed.",
      missed: "It was the check standard: CS-4, at the start and end of each batch.",
      why: "Version 4 uses CS-4, not CS-2, and runs it at the end of each batch too. A batch run the old way would not meet the current SOP.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the gaps closed.",
      task: "What do you send to get a summary the team can rely on?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Leave S-05 blank. Cite only the folder. List every SOP change.", right: true, why: "Now the blank stays blank, every reference is a paper you have, and every change is listed for you to check." },
          { text: "Are you sure? Please check your summary once more.", why: "It would check its own work against the same gaps. Tell it what to fix." },
          { text: "Estimate S-05 properly and find a source for 0.1 mg/L.", why: "A lab record shows what was measured. An estimate in the gap would look like a result, and it would go looking for a source to fit. Leave both out." },
        ],
      },
      follow: {
        you: "Leave S-05 blank. Cite only the folder. List every SOP change.",
        reply: [
          `${RAW.filter((r) => r.value !== null).map((r) => `${r.id} ${(r.value as number).toFixed(1)}`).join(", ")}.`,
          `${BLANK}: not recorded (instrument fault).`,
          `Mean of 7 samples: ${MEAN.toFixed(1)} mg/L.`,
          `${PAPERS[0].cite} ${PAPERS[0].finding}.`,
          `${PAPERS[1].cite} ${PAPERS[1].finding}.`,
          "1. Sample volume is now 25 mL, not 50 mL.",
          "2. Calibration is now daily, not weekly.",
          "3. Check standard is now CS-4, not CS-2, at the start and end of each batch.",
        ],
      },
    },
    {
      id: "sign",
      label: "Who signs it off?",
      title: "The new summary looks right.",
      task: "What happens before the team uses it?",
      view: "reply",
      choose: {
        stem: "What happens next?",
        options: [
          { text: "Send it round now: it lists everything clearly.", why: "Clear is not checked. Someone checks it against the files, and the SOP change goes to its owner." },
          { text: "Check it against the files, then the SOP owner reviews it.", right: true, why: "You check each figure against the raw file. The quality manager owns SOP version 4 and confirms what changed." },
          { text: "Ask it to confirm that the summary is now complete.", why: "Its word is not a check. Compare it with the files yourself." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_331: ModuleManifest = {
  n: 331,
  slug: "lab-records-and-papers",
  title: "Lab records and papers",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Use AI to summarise results, papers and SOP changes faster, with every blank left blank, every reference read and the raw file untouched.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Quillmere Analytical", recents: ["Batch plan for Thursday", "Email to the instrument supplier", "Training record for the new starter", "Agenda for the method review"] },
  practiseLine: "1 summary that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "A summary in seconds. Every result still traceable.",
      lead: "Your AI can summarise results, read papers and compare two versions of an SOP faster than you can. It also fills a gap with a guess, cites a paper nobody has read, and misses a change. Every number has to trace back to the raw file, and every reference to a paper someone opened.",
      note: "By the end you will have checked a summary in {{tool}}, and found three things that would have gone into the meeting.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that break the trail.",
      lead: "Each one looks like a complete summary.",
      cards: [
        { title: "A gap filled in", tag: "A number from nowhere", tint: "crit", body: "A blank result gets the mean of the others, and is then counted as a result." },
        { title: "A paper nobody opened", tag: "Cited, not read", tint: "crit", body: "A reference that sounds right, with authors and a year, that nobody gave it and nobody has read." },
        { title: "A change it missed", tag: "Two versions", body: "It lists most of the changes between two SOPs. The one it missed is the one that matters." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · results",
      heading: "The raw file is the record. Never let it change.",
      lead: "Give it a copy, and keep the original untouched.",
      cards: [
        { title: "Blanks stay blank", tag: "With the reason", body: "\"Leave every missing value blank and say why.\" Check the count of results against the raw file." },
        { title: "No silent outliers", tag: "Nothing dropped", tint: "warn", body: "It must not drop a result because it looks wrong. Any result left out is named, with the reason, and a person decides." },
        { title: "Recalculate one figure", tag: "Yourself", body: "Work out one mean or total yourself from the raw file. If it differs, find out why before anything else." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · papers and SOPs",
      heading: "Every reference read. Every change found.",
      lead: "It is quick at reading. You check what it says it read.",
      cards: [
        { title: "Only papers you have", tag: "Open each one", body: "\"Cite only the papers I gave you, with the page.\" A reference nobody has opened stays out, however real it sounds." },
        { title: "Compare line by line", tag: "Both versions open", body: "Ask for a table of every line that changed. Then read the two versions side by side yourself." },
        { title: "Controlled documents", tag: "The owner decides", tint: "warn", body: "An SOP change belongs to its owner. Its summary is a draft for them to confirm, never the record." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Reading files in your tool, checked this month.",
      lead: "What each maker's own pages say about reading PDFs and data files. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first summary of results from a copy of the raw file. Reading the papers you gave it. A table of lines that changed between two versions." },
        { title: "Never trust it with", tint: "crit", body: "Filling a missing value. Changing or cleaning the raw file. Dropping a result. Citing a paper nobody opened. Saying a list of changes is complete." },
        { title: "Who signs it off", tint: "I", body: "You check every figure against the raw file. The person who cites a paper has read it. The SOP owner confirms the changes." },
      ],
      note: "Keep this card. The test is the same every time: can you trace it to the raw file, or to a page someone read?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Two values are blank in the raw file. Its chart shows numbers for them.",
          stem: "What do you do?",
          options: ["Keep them: they are close to the others.", "Ask it where the two numbers came from.", "Show them as blank, and say why."],
          answer: 2,
          why: "A missing value stays blank, with the reason. A number in its place is made up, however close it looks.",
        },
        {
          kind: "choose",
          scenario: "It cites a paper. Nobody has a copy, and you cannot find it.",
          stem: "What do you do with it?",
          options: ["Leave it out until someone has read it.", "Keep it: the reference looks complete.", "Ask it to summarise the paper again."],
          answer: 0,
          why: "A reference stays out until someone has the paper and has read the part that is cited.",
        },
        {
          kind: "choose",
          scenario: "SOP version 5 is out. It lists two changes from version 4.",
          stem: "What do you do?",
          options: ["Trust the list: it read both versions.", "Compare the two versions line by line.", "Ask it whether it missed any changes."],
          answer: 1,
          why: "It can miss a change. Read both versions side by side, and the SOP owner confirms what changed.",
        },
        {
          kind: "choose",
          scenario: "The mean is lower than you expected. It had left out one high result without saying.",
          stem: "What went wrong?",
          options: ["Nothing: a high result is likely wrong.", "It removed a result without telling anyone.", "It should have rounded the result instead."],
          answer: 1,
          why: "No result is dropped silently. It is named, with the reason, and a person decides.",
        },
        {
          kind: "choose",
          scenario: "It offers to update the raw file with the cleaned numbers.",
          stem: "What is your answer?",
          options: ["Yes: the cleaned numbers are better.", "No: the raw file is never changed.", "Yes, if it keeps a copy of the old one."],
          answer: 1,
          why: "The raw file is the record. Work on a copy, and keep the original as it was recorded.",
        },
      ],
    },
  },
};
