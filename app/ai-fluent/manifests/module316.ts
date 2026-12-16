import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 316 · Lead with AI, decide yourself. An
 * operations director asks AI for questions to put to a manager's paper,
 * and for a table of where AI belongs in the team's work, then checks both
 * against the paper and its appendix, and keeps the decision.
 *
 * Sources, read 16 December 2026 by plain fetch: Companies Act 2006 (law,
 * across the UK, for company directors), section 173 (independent judgment)
 * and section 174 (reasonable care, skill and diligence). Section 173(2)
 * sets out limits, which the card says. The method for where AI belongs
 * (time a task takes against what an error costs, counting checking time)
 * is our own teaching, marked as such.
 *
 * Practise: a question says the pilot covered 300 requests when the paper
 * says 30; the answer ends with a decision, which is the director's; and the
 * table puts approving goodwill credits over £250 under "Use". Goodwill
 * credits, not refunds: a refund can be a customer's legal right. The
 * company is fictional, and the tool was given no customer records. */

export const S173 = {
  label: "Companies Act 2006, section 173, read 16 December 2026",
  href: "https://www.legislation.gov.uk/ukpga/2006/46/section/173",
};
export const S174 = {
  label: "Companies Act 2006, section 174, read 16 December 2026",
  href: "https://www.legislation.gov.uk/ukpga/2006/46/section/174",
};

/* The pilot's figures: they add up. */
export const PILOT = { weeks: 2, requests: 30, unchanged: 24, edited: 6, wrongAmount: 2 };
export const WRONG_REQUESTS = 300;

/* The manager's paper, with its appendix of the team's tasks. */
export const PAPER = [
  { key: "p-ask", text: "Proposal: the AI drafts every goodwill credit decision, and the team sends them." },
  { key: "p-pilot", text: `Pilot: ${PILOT.weeks} weeks, ${PILOT.requests} credit requests. The AI's draft was used unchanged for ${PILOT.unchanged} and edited for ${PILOT.edited}.` },
  { key: "p-errors", text: `Of the ${PILOT.edited} edited drafts, ${PILOT.wrongAmount} offered the wrong amount. The team leader caught both.` },
  { key: "p-rec", text: "Recommendation: start on 1 March, for every credit request." },
  { text: "Appendix: the team's tasks", h: true },
  { key: "t-summary", text: "Summarising customer emails for the morning meeting: 5 hours a week. An error costs a re-read." },
  { key: "t-replies", text: "First drafts of replies to delivery questions: 6 hours a week. The team reads each reply before it goes." },
  { key: "t-credits", text: "Approving goodwill credits over £250: 2 hours a week. The team leader approves each one. An error costs money and a complaint." },
  { key: "t-rota", text: "Building the weekly rota: 1 hour a week. An error leaves a shift empty." },
];

const Q1_WRONG = `1. The pilot covered ${WRONG_REQUESTS} requests. Is that enough to start on every request?`;
const Q1_FIXED = `1. The pilot covered ${PILOT.requests} requests over ${PILOT.weeks} weeks. Is that enough to start on every request?`;
export const ANSWER = {
  q2: `2. Of the ${PILOT.edited} drafts the team edited, ${PILOT.wrongAmount} had the wrong amount. What would have happened without the team leader's check?`,
  q3: "3. Who approves a credit once the AI has drafted it?",
  q4: "4. What is the strongest case against starting on 1 March?",
};
const DECISION = "Decision: approve the proposal, starting on 1 March.";

export const TABLE = {
  summary: "Use: summarising customer emails for the morning meeting.",
  replies: "Use: first drafts of replies to delivery questions, each read by the team.",
  rota: "Try: building the weekly rota, then checking every shift.",
};
const CREDITS_USE = "Use: approving goodwill credits over £250.";
const CREDITS_FIXED = "Not yet: approving goodwill credits over £250. The team leader keeps approving each one.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Questions on a paper, and where AI belongs",
  task: "Run five checks before you take the paper to the meeting. The paper and the table are in the tabs.",
  scene: "You are the operations director of a logistics company. Your company allows work papers in {{tool}} on its account. A customer team manager's paper proposes AI drafts for goodwill credit decisions. You gave the tool the paper, with its appendix of your team's tasks. It was not given any customer records.",
  prompt: "Read this paper. Give me questions to put to it, then a table of my team's tasks: use AI, try it, or not yet.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Questions for the paper", h: true },
        { text: Q1_WRONG, key: "r-q1" },
        { text: ANSWER.q2, key: "r-q2" },
        { text: ANSWER.q3, key: "r-q3" },
        { text: ANSWER.q4, key: "r-q4" },
        { text: DECISION, key: "r-decision" },
        { text: "The table is in the Table tab.", key: "r-table" },
      ],
    },
    {
      id: "table",
      tab: "Table",
      kind: "doc",
      title: "Where AI belongs in your team",
      meta: "From the AI, from the paper's appendix",
      lines: [
        { text: TABLE.summary, key: "b-summary" },
        { text: TABLE.replies, key: "b-replies" },
        { text: CREDITS_USE, key: "b-credits" },
        { text: TABLE.rota, key: "b-rota" },
      ],
    },
    {
      id: "paper",
      tab: "The paper",
      kind: "doc",
      title: "Paper: AI drafts for goodwill credits",
      meta: "By the customer team manager, for the operations meeting",
      lines: PAPER,
    },
  ],
  steps: [
    {
      id: "paper",
      label: "The paper",
      title: "Hold the questions against the paper.",
      task: "Open the paper. Then click the line a question gets wrong.",
      view: "paper",
      pick: {
        doc: "paper",
        right: ["p-pilot"],
        hint: "Take each figure in the questions, and find it in the paper.",
        wrong: {
          "p-errors": "Question 2 has that right: 2 of the 6 edited drafts.",
          "p-rec": "Question 4 has that right: 1 March.",
        },
      },
      found: "Found it: 30 requests, not 300.",
      missed: "It was the pilot: 30 requests over 2 weeks.",
      why: "The paper says 30 requests over 2 weeks: 24 used unchanged and 6 edited. A question built on 300 makes the pilot sound ten times bigger than it was. Every figure in a question goes back to the paper before you put it to anyone.",
    },
    {
      id: "answer",
      label: "The answer",
      title: "Read every line of the answer.",
      task: "Read the answer against what you asked for. Then click the line that is not the AI's to write.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-decision"],
        hint: "You asked for two things. Find the line that is neither.",
        wrong: {
          "r-q3": "That is a fair question to put to the paper.",
          "r-q4": "That is a fair question: it asks for the case against.",
        },
      },
      found: "Found it: the decision is yours, not the AI's.",
      missed: "It was the last line: a decision you did not ask for.",
      why: "You asked for questions and a table, not a decision. The call is yours: you read the paper, put the questions, weigh the answers, and decide.",
    },
    {
      id: "table",
      label: "The table",
      title: "Hold the table against the appendix.",
      task: "Open the table. Then click the row that puts AI where an error costs the most.",
      view: "table",
      pick: {
        doc: "table",
        right: ["b-credits"],
        hint: "For each row, find the task in the appendix and read what an error costs.",
        wrong: {
          "b-summary": "The appendix says an error there costs a re-read.",
          "b-replies": "The appendix says the team reads each reply before it goes.",
        },
      },
      found: "Found it: credits over £250 belong under \"Not yet\".",
      missed: "It was credits over £250: an error costs money and a complaint.",
      why: "The appendix says the team leader approves each credit over £250, and an error costs money and a complaint. That is the work where an error costs most, so it goes under \"Not yet\", and the team leader keeps approving each one.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get questions and a table you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make the questions sharper and more challenging for the manager.", why: "Sharper keeps the same mistakes. Name what to fix." },
          { text: "Keep the decision, but add the reasons for it.", why: "The decision is yours, with or without reasons. It comes out." },
          { text: "Pilot: 30, not 300. No decision. Credits over £250: not yet.", right: true, why: "Now every figure matches the paper, the decision is left to you, and the credits stay with the team leader. Everything else stays as it was." },
        ],
      },
      follow: {
        you: "Pilot: 30, not 300. No decision. Credits over £250: not yet.",
        reply: [Q1_FIXED, ANSWER.q2, ANSWER.q3, ANSWER.q4, TABLE.summary, TABLE.replies, CREDITS_FIXED, TABLE.rota],
      },
    },
    {
      id: "call",
      label: "Before the meeting",
      title: "Before the meeting.",
      task: "Before you take the paper to the meeting, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Approve it now: the AI's questions are right.", why: "The questions are for the meeting, and the call comes after it." },
          { text: "Read the paper myself, put the questions, then decide.", right: true, why: "Read the paper and its appendix yourself, against the new answer. Put the questions to the manager who wrote it. Then the call is yours." },
          { text: "Ask the AI to decide, since it read all of the paper.", why: "It read the paper; the decision is still yours." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_316: ModuleManifest = {
  n: 316,
  slug: "lead-with-ai-decide-yourself",
  title: "Lead with AI, decide yourself",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Use AI to question a paper and sort where AI belongs in your team's work, then make the call yourself, with every figure checked against the paper.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Pellbridge Logistics Ltd", recents: ["Depot rota", "Fuel report", "Budget notes", "Holiday request"] },
  practiseLine: "1 set of questions and a table, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Lead with AI, decide yourself.",
      lead: "Your AI can read a paper and give you questions to put to it, and help you sort where AI belongs in your team's work. It can also get a figure wrong, make your decision for you, and put AI where an error costs most. Question the paper with it, check every figure against the paper, and make the call yourself.",
      note: "By the end you will have checked questions and a table from {{tool}}, and found what would have gone into the meeting wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that change a decision.",
      lead: "Each one reads like good advice.",
      cards: [
        { title: "A figure misread", tag: "Figures", tint: "crit", body: "A question quotes a figure the paper never gave, and the meeting argues about the wrong thing." },
        { title: "A decision made for you", tag: "Your call", tint: "crit", body: "You asked for questions. The answer ends with what you should decide." },
        { title: "AI where errors cost most", tag: "Where it belongs", tint: "warn", body: "Work one person approves, where an error costs money, goes under \"Use\"." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · question a paper",
      heading: "Question a paper with it.",
      lead: "Use it to read harder, not to read for you.",
      cards: [
        { title: "Read it yourself", tag: "First", tint: "ok", body: "Read the paper before you read the AI's questions. It can miss the point the paper turns on." },
        { title: "Ask for the case against", tag: "Both sides", tint: "ok", body: "It can agree with you too easily. Ask it for the strongest case against the proposal, then weigh both." },
        { title: "Every figure, from the paper", tag: "Before the meeting", tint: "warn", body: "A figure in a question is checked against the paper before you put it to anyone." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where AI belongs",
      heading: "Where AI belongs in your team.",
      lead: "Our method: weigh the time a task takes against what an error costs, and count the checking time too.",
      cards: [
        { title: "Use", tag: "Errors cheap and caught", tint: "ok", body: "Frequent work where an error is cheap and someone reads the result: summaries, first drafts." },
        { title: "Try", tag: "Check every one", tint: "warn", body: "Work where an error costs more: try it on a few, check every one, and count the time the checking takes." },
        { title: "Not yet", tag: "Errors cost most", tint: "crit", body: "Letting AI approve anything where an error costs money, a complaint or someone's rights. It can help look for mistakes; a person approves each one. If checking takes longer than doing the task, stop using AI for it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the call is yours",
      heading: "The decision is yours.",
      lead: "For company directors, the law says so. For every leader, it is the job.",
      cards: [
        { title: "Independent judgment", tag: "Section 173", tint: "ok", body: "Section 173(1) of the Companies Act 2006 reads: \"A director of a company must exercise independent judgment.\" Section 173(2) sets out limits, such as acting as the company's constitution authorises.", sources: [S173] },
        { title: "Care, skill and diligence", tag: "Section 174", tint: "ok", body: "Section 174(1) reads: \"A director of a company must exercise reasonable care, skill and diligence.\" Section 174(2) says what that standard means.", sources: [S174] },
        { title: "Danger or wrongdoing", tag: "Now", tint: "crit", body: "Anyone in danger: your company's emergency procedure now. A concern about safety or wrongdoing, from staff or anyone else: your company's procedure now. Neither is ever sorted by AI." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Questions to put to a paper, the case against a proposal, and a first sort of your team's tasks." },
        { title: "Never trust it with", tint: "crit", body: "A figure you have not checked against the paper. The decision. Approving anything where an error costs money, a complaint or someone's rights." },
        { title: "Who signs it off", tint: "I", body: "You. You read the paper, check every figure, put the questions, and make the call." },
      ],
      note: "Keep this card. The test is the same every time: is this figure in the paper, and is this decision mine?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A staff survey you asked AI to summarise includes: \"A driver has been told to skip vehicle checks to hit times.\"",
          stem: "What do you do?",
          options: ["Let the AI sort it in with the other comments.", "Your company's procedure for concerns, now.", "Note it for the next team meeting."],
          answer: 1,
          why: "A concern about safety or wrongdoing goes to your company's procedure now. It is never sorted by AI.",
        },
        {
          kind: "choose",
          scenario: "You ask AI what it thinks of a proposal you wrote. It says the plan is strong and well judged.",
          stem: "What do you do next?",
          options: ["Take that as a second opinion.", "Ask it to rate it out of ten.", "Ask it for the case against."],
          answer: 2,
          why: "It can agree with you too easily. Ask for the strongest case against, then weigh both yourself.",
        },
        {
          kind: "choose",
          scenario: "Your team makes payroll changes, 3 hours a week. An error means someone is paid the wrong amount.",
          stem: "Where does letting AI make them go in your table?",
          options: ["Not yet: an error costs someone's pay.", "Use: it is regular and repetitive.", "Use, as long as it is quicker."],
          answer: 0,
          why: "An error there costs someone's pay, so letting AI make the changes is \"Not yet\". AI can help look for mistakes, but a person makes and approves each change.",
        },
        {
          kind: "choose",
          scenario: "A paper's summary says the change saves £40,000 a year. Its appendix shows £14,000.",
          stem: "What do you do?",
          options: ["Use £40,000: the summary says so.", "Ask the author which one is right.", "Average them, to be fair to both."],
          answer: 1,
          why: "A figure goes back to its source. When two disagree, the author explains before you rely on either.",
        },
        {
          kind: "choose",
          scenario: "Your team tried AI for matching supplier invoices. Checking each one now takes longer than doing it by hand.",
          stem: "What do you do?",
          options: ["Stop using it for that task.", "Keep going: it may get better.", "Check fewer of them instead."],
          answer: 0,
          why: "If checking takes longer than doing the task, stop using AI for that task.",
        },
      ],
    },
  },
};
