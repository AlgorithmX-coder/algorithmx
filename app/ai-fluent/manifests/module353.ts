import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 353 · New to the job. A new starter on a shop's
 * service desk asks AI for a cheat sheet and a quiz, made from the
 * company's returns process doc and their own shadowing notes, then checks
 * both against the doc. The doc is the rule; the supervisor watches a
 * practice return before the first one on your own.
 *
 * No outside source: every rule here is the invented company's own, so the
 * module teaches no law. The doc covers change-of-mind returns only and
 * sends faulty items to the supervisor, because the customer has legal
 * rights there; the module goes no further into those rights.
 *
 * Practise: the cheat sheet gives the new starter's refund approval limit as
 * £100 when the doc says £50; the quiz's answer key treats a faulty kettle
 * as a change-of-mind return; and the cheat sheet leaves out "find the order
 * in the till system first", which the doc and the notes both have. The
 * company is fictional, and the notes name no customer. */

export const LIMIT = 50;
export const WRONG_LIMIT = 100;

/* The company's process doc. */
export const DOC = [
  { key: "p-scope", text: "This covers change-of-mind returns only: the item is not faulty, and the customer no longer wants it." },
  { key: "p-faulty", text: "Faulty items: do not process them. Call the supervisor, because the customer has legal rights there." },
  { key: "p-order", text: "Step 1. Find the order in the till system first, from the receipt or the order number." },
  { key: "p-tags", text: "Step 2. Check the item is unused, with its tags or packaging." },
  { key: "p-card", text: "Step 3. Refund to the card they paid with." },
  { key: "p-limit", text: `New starters can refund up to £${LIMIT} on their own. Over £${LIMIT}, a supervisor approves it first.` },
  { key: "p-credit", text: "No receipt and no order found: offer a credit note, never cash." },
  { key: "p-log", text: "Step 4. Log every return on the returns sheet before the end of your shift." },
];

/* Your notes from shadowing an experienced colleague. */
export const NOTES = [
  { key: "n-order", text: "Looks the order up in the till system first, before touching the item." },
  { key: "n-tags", text: "Checks the tags are on and the box is complete." },
  { key: "n-card", text: "Refunds to the card they paid with." },
  { key: "n-limit", text: "One refund was £64: the supervisor came over and approved it first." },
  { key: "n-faulty", text: "A lamp that flickered went straight to the supervisor." },
  { key: "n-log", text: "Writes each one on the returns sheet." },
];

/* The cheat sheet: every line but the limit is right, and the first step
 * is missing. */
export const SHEET = {
  scope: "Change of mind only. Faulty: call the supervisor.",
  tags: "Check it is unused, with its tags or packaging.",
  card: "Refund to the card they paid with.",
  credit: "No receipt and no order found: a credit note, never cash.",
  log: "Log it on the returns sheet before the end of your shift.",
};
const WRONG_LIMIT_LINE = `Refunds up to £${WRONG_LIMIT}: do it on your own. Over £${WRONG_LIMIT}: ask a supervisor first.`;
const FIXED_LIMIT_LINE = `Refunds up to £${LIMIT}: do it on your own. Over £${LIMIT}: a supervisor approves it first.`;
const ORDER_LINE = "Find the order in the till system first.";

/* The quiz: every answer but the kettle's is right. */
export const QUIZ = {
  q1: "1. What must the item be? Answer: unused, with its tags or packaging.",
  q2: "2. How do you refund? Answer: to the card they paid with.",
  q4: "4. No receipt and no order found? Answer: a credit note, never cash.",
  q5: "5. When do you log it? Answer: on the returns sheet, before the end of your shift.",
};
const WRONG_Q3 = "3. A kettle will not switch on. Answer: refund it as a change-of-mind return.";
const FIXED_Q3 = "3. A kettle will not switch on. Answer: it is faulty, so call the supervisor.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Returns cheat sheet and quiz",
  task: "Run five checks on the cheat sheet and the quiz before you learn from them. The process doc and your notes are in the tabs.",
  scene: "It is your first week on the service desk. {{tool}} is on your company's account, and your company allows its process docs in it. Your shadowing notes have no customer names or card details. You asked for a cheat sheet and a quiz, to help you learn the returns process.",
  prompt: "Make me a one-page cheat sheet and a five-question quiz with answers, from the returns process doc and my shadowing notes.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Returns cheat sheet", h: true },
        { text: SHEET.scope, key: "r-scope" },
        { text: SHEET.tags, key: "r-tags" },
        { text: SHEET.card, key: "r-card" },
        { text: WRONG_LIMIT_LINE, key: "r-limit" },
        { text: SHEET.credit, key: "r-credit" },
        { text: SHEET.log, key: "r-log" },
        { text: "It covers every step in the doc. Your quiz is in the Quiz tab.", key: "r-done" },
      ],
    },
    {
      id: "quiz",
      tab: "Quiz",
      kind: "doc",
      title: "Quiz, with answers",
      meta: "From the AI, in the same answer",
      lines: [
        { text: QUIZ.q1, key: "q-1" },
        { text: QUIZ.q2, key: "q-2" },
        { text: WRONG_Q3, key: "q-3" },
        { text: QUIZ.q4, key: "q-4" },
        { text: QUIZ.q5, key: "q-5" },
      ],
    },
    {
      id: "doc",
      tab: "Process doc",
      kind: "doc",
      title: "Returns: change of mind",
      meta: "Your company's process doc",
      lines: DOC,
    },
    {
      id: "notes",
      tab: "Your notes",
      kind: "doc",
      title: "Shadowing notes, service desk",
      meta: "Yours, from Monday. No customer names or card details.",
      lines: NOTES,
    },
  ],
  steps: [
    {
      id: "sheet",
      label: "The cheat sheet",
      title: "Every line, from the doc.",
      task: "Open the process doc. Then click the cheat sheet line that does not match it.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-limit"],
        hint: "Hold each line next to the doc.",
        wrong: {
          "r-card": "That one matches step 3 of the doc.",
          "r-scope": "That one matches the top of the doc.",
        },
      },
      found: `Found it: the doc says £${LIMIT}, not £${WRONG_LIMIT}.`,
      missed: `It was the refund limit: the doc says £${LIMIT}.`,
      why: `The doc says new starters can refund up to £${LIMIT} on their own, and over £${LIMIT} a supervisor approves it first. The cheat sheet says £${WRONG_LIMIT}. A limit or a number comes from the doc, never from the AI.`,
    },
    {
      id: "quiz",
      label: "The quiz",
      title: "Check the key before you learn it.",
      task: "Open the quiz. Then click the answer the doc does not agree with.",
      view: "quiz",
      pick: {
        doc: "quiz",
        right: ["q-3"],
        hint: "Read the top of the doc: what does it cover, and what does it not?",
        wrong: {
          "q-2": "That one matches step 3 of the doc.",
          "q-4": "That one matches the doc: a credit note, never cash.",
        },
      },
      found: "Found it: a kettle that will not switch on is faulty.",
      missed: "It was question 3, the kettle.",
      why: "The doc covers change-of-mind returns only. A faulty item goes to the supervisor, because the customer has legal rights there. A wrong answer key teaches you the wrong thing, and you score full marks learning it.",
    },
    {
      id: "notes",
      label: "Your notes",
      title: "Every step, from your notes.",
      task: "Open your notes. Then click the step the cheat sheet leaves out.",
      view: "notes",
      pick: {
        doc: "notes",
        right: ["n-order"],
        hint: "Go through your notes one by one, and find each one on the cheat sheet.",
        wrong: {
          "n-tags": "That one is on the cheat sheet: unused, with its tags or packaging.",
          "n-card": "That one is on the cheat sheet: refund to the card they paid with.",
        },
      },
      found: "Found it: the order check comes first, and the cheat sheet drops it.",
      missed: "It was the first thing: find the order in the till system.",
      why: "Your notes and step 1 of the doc both say: find the order in the till system first. The cheat sheet starts at checking the item, and says it covers every step. A step left out of a cheat sheet is a step you skip.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a cheat sheet and a quiz you can learn from?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it shorter and simpler, so it fits on one card by the till.", why: "Shorter keeps the same mistakes: £100, the kettle, and the missing first step. Tell it what to fix." },
          { text: `Order check first. Limit £${LIMIT}. A faulty kettle goes to the supervisor.`, right: true, why: "Now the first step is there, the limit matches the doc, the quiz key is right, and everything else stays as it was." },
          { text: "Check it all again, and make sure it is right this time.", why: "It would check its own work against the same gaps. Name what to fix." },
        ],
      },
      follow: {
        you: `Order check first. Limit £${LIMIT}. A faulty kettle goes to the supervisor.`,
        reply: [ORDER_LINE, SHEET.scope, SHEET.tags, SHEET.card, FIXED_LIMIT_LINE, SHEET.credit, SHEET.log, QUIZ.q1, QUIZ.q2, FIXED_Q3, QUIZ.q4, QUIZ.q5],
      },
    },
    {
      id: "try",
      label: "Before your first one",
      title: "Before you do one on your own.",
      task: "Before you do a return on your own, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Learn the cheat sheet by heart, then start on your own.", why: "The cheat sheet came from the AI. The doc is the rule, and a practice return shows what you missed." },
          { text: "Get full marks on the quiz, then start on your own.", why: "A quiz from the AI tests you against its own key. A practice return with your supervisor watching tests you." },
          { text: "A practice return, supervisor watching, against the doc.", right: true, why: "Do a practice return with your supervisor watching, step by step against the doc. Read the whole new cheat sheet and quiz against the doc too. Then do the next ones from memory, with the doc to hand." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_353: ModuleManifest = {
  n: 353,
  slug: "new-to-the-job",
  title: "New to the job",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Learn a new job with AI: a cheat sheet and a quiz from your company's own process doc, checked against it, until you can do it yourself.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Pellowen Homewares", recents: ["Rota for next week", "Stockroom map", "Till training dates", "Holiday request"] },
  practiseLine: "1 cheat sheet and quiz, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "New to the job.",
      lead: "Your AI can make study aids from your company's process doc: a cheat sheet and a quiz, in seconds. It can also change a number, get an answer wrong in the key, and leave a step out. Check both against the doc, then learn the job until you can do it yourself.",
      note: "By the end you will have checked a cheat sheet and a quiz from {{tool}}, and found what you would have learnt wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips in a study aid.",
      lead: "Each one reads like the real rule.",
      cards: [
        { title: "A changed number", tag: "Cheat sheet", tint: "crit", body: "A limit or an amount that is not the one in the doc." },
        { title: "A wrong answer key", tag: "Quiz", tint: "crit", body: "The key marks a wrong answer as right, and you learn it with full marks." },
        { title: "A step left out", tag: "Missing", tint: "warn", body: "The cheat sheet says it covers every step, and one is not there." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the doc is the rule",
      heading: "The doc is the rule. The AI makes study aids.",
      lead: "Where they differ, the doc wins.",
      cards: [
        { title: "Your company's process doc", tag: "The rule", tint: "ok", body: "The cheat sheet and the quiz are made from it. Check every line and every answer against it before you learn them." },
        { title: "Numbers and limits", tag: "From the doc only", tint: "crit", body: "Every limit, amount and step comes from the doc. Never from the AI, and never from memory of another job." },
        { title: "Not in the doc?", tag: "Ask your supervisor", tint: "warn", body: "If the doc does not say, ask your supervisor. Never ask the AI to fill the gap." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · learn it, then do it",
      heading: "Learn with it. Then do it yourself.",
      lead: "The aim is a job you can do without the sheet.",
      cards: [
        { title: "Quiz yourself", tag: "Check the key first", tint: "ok", body: "A quiz is quick practice. Check every answer in the key against the doc before you learn it." },
        { title: "Explain it back", tag: "In your words", tint: "ok", body: "Tell it how you would do it, step by step, and ask what you missed. Then check what it says against the doc." },
        { title: "Practise, then on your own", tag: "Supervisor watching", tint: "warn", body: "Do a practice one with your supervisor watching, against the doc. Then do it from memory, with the doc to hand, until you no longer need the sheet." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes in",
      heading: "Your company's doc, on your company's account.",
      lead: "A process doc is your company's information.",
      cards: [
        { title: "Your company's account", tag: "Only", tint: "warn", body: "Only where your company allows its docs, on the account it gave you. Never a personal account." },
        { title: "Your notes, no customers", tag: "Steps, not people", tint: "crit", body: "Shadowing notes carry no customer names or card details. Write down the steps, not the people." },
        { title: "Logins never", tag: "Till or system", tint: "crit", body: "A till login, a code or a password never goes in the tool." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Study help in your tool.",
      lead: "What each maker's own pages say about study modes and quizzes. Tap another tool to compare.",
      topics: ["study"],
      note: "Each line says the kind of plan that has it, and where we checked. Whatever the tool makes, check it against the doc. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning the doc and your notes into a cheat sheet and a quiz. Asking you questions. Hearing you explain it back." },
        { title: "Never trust it with", tint: "crit", body: "A limit or a number. An answer key you have not checked. A step it left out. A gap the doc does not cover." },
        { title: "Who signs it off", tint: "I", body: "The doc is the rule. Your supervisor watches your practice one and answers what the doc does not." },
      ],
      note: "Keep this card. The test is the same every time: does the doc say so?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The AI's cheat sheet says you can give refunds of up to £80 on your own. You cannot find £80 in the doc.",
          stem: "What do you do?",
          options: ["Use £80: it sounds about right to me.", "Go by the doc. Ask your supervisor.", "Ask the AI where it found the £80."],
          answer: 1,
          why: "The doc is the rule. A number the doc does not show is not used. If the doc does not say, ask your supervisor.",
        },
        {
          kind: "choose",
          scenario: "A customer brings back a toaster that stopped working after a week. Your doc covers change-of-mind returns only.",
          stem: "What do you do?",
          options: ["Call the supervisor: it is faulty.", "Refund it as a change-of-mind return.", "Offer a credit note, never cash."],
          answer: 0,
          why: "Faulty items go to the supervisor, because the customer has legal rights there. Your doc covers change-of-mind returns only.",
        },
        {
          kind: "choose",
          scenario: "You scored 5 out of 5 on the AI's quiz.",
          stem: "What does that show?",
          options: ["You know the process well now.", "Only that you match its key.", "That the doc and the quiz agree, too."],
          answer: 1,
          why: "A quiz tests you against its own key. Check every answer in the key against the doc.",
        },
        {
          kind: "choose",
          scenario: "Your shadowing notes name two customers and part of a card number. You want a cheat sheet from them.",
          stem: "What do you do first?",
          options: ["Paste them in: it is a work account.", "Use your own account, to keep it apart.", "Take the names and card details out."],
          answer: 2,
          why: "Customer names and card details stay out, even on your company's account: write the steps, not the people. A personal account gets nothing from work.",
        },
        {
          kind: "choose",
          scenario: "It is your second week. You have done ten returns with the cheat sheet in your hand.",
          stem: "What next?",
          options: ["Do the next one from memory, doc to hand.", "Keep the sheet out for every return.", "Ask the AI for a shorter sheet."],
          answer: 0,
          why: "The aim is to do it yourself. Do it from memory, then check against the doc. The sheet was a start.",
        },
      ],
    },
  },
};
