import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 355 · Ask your data a question (note 09,
 * section 4.4, task split by the build spec). Turn a question into a query,
 * and prove the answer before you share it. The checks: reconcile the total
 * with the source, work one figure out by hand, and read the filter against
 * the question.
 *
 * The one source is the AQuA Book (Government Analysis Function and
 * partners, 30 July 2025), which calls itself government guidance and says
 * it is for all analysts, analytical managers and commissioners.
 * It is paraphrased, not quoted, and using it outside government is our
 * reading, and the module says so.
 *
 * Practise: "How many orders in March, and what were they worth?" The
 * answer joins orders to a contacts list where one customer has two
 * contacts, so their orders count twice; its date filter stops before
 * 31 March; and it claims a weekly rise the numbers do not show. Every
 * total, wrong and right, is worked out from the rows on screen. The
 * company and its customers are fictional. */

export const ORDERS: { id: string; date: string; customer: string; value: number }[] = [
  { id: "O-101", date: "2026-02-27", customer: "C-01", value: 120 },
  { id: "O-102", date: "2026-03-02", customer: "C-02", value: 240 },
  { id: "O-103", date: "2026-03-05", customer: "C-07", value: 310 },
  { id: "O-104", date: "2026-03-08", customer: "C-03", value: 180 },
  { id: "O-105", date: "2026-03-11", customer: "C-04", value: 95 },
  { id: "O-106", date: "2026-03-14", customer: "C-07", value: 260 },
  { id: "O-107", date: "2026-03-17", customer: "C-05", value: 410 },
  { id: "O-108", date: "2026-03-20", customer: "C-02", value: 150 },
  { id: "O-109", date: "2026-03-23", customer: "C-06", value: 220 },
  { id: "O-110", date: "2026-03-26", customer: "C-03", value: 175 },
  { id: "O-111", date: "2026-03-29", customer: "C-01", value: 330 },
  { id: "O-112", date: "2026-03-31", customer: "C-04", value: 290 },
  { id: "O-113", date: "2026-04-01", customer: "C-05", value: 140 },
];
/* One row per contact. C-07 has two. */
export const CONTACTS: { ref: string; customer: string; role: string }[] = [
  { ref: "K-1", customer: "C-01", role: "Accounts" },
  { ref: "K-2", customer: "C-02", role: "Buyer" },
  { ref: "K-3", customer: "C-03", role: "Accounts" },
  { ref: "K-4", customer: "C-04", role: "Buyer" },
  { ref: "K-5", customer: "C-05", role: "Owner" },
  { ref: "K-6", customer: "C-06", role: "Buyer" },
  { ref: "K-7", customer: "C-07", role: "Buyer" },
  { ref: "K-8", customer: "C-07", role: "Accounts" },
];

const fmt = (n: number) => `£${n.toLocaleString("en-GB")}`;
const date = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/* What the answer did: join each order to every contact, dated from
 * 1 March up to but not including 31 March. */
export const AI_ROWS = ORDERS.filter((o) => o.date >= "2026-03-01" && o.date < "2026-03-31").flatMap((o) => CONTACTS.filter((c) => c.customer === o.customer).map(() => o));
export const AI_COUNT = AI_ROWS.length;
export const AI_TOTAL = AI_ROWS.reduce((n, o) => n + o.value, 0);
/* What the question asked: every order in March, once each. */
export const MARCH = ORDERS.filter((o) => o.date.startsWith("2026-03"));
export const COUNT = MARCH.length;
export const TOTAL = MARCH.reduce((n, o) => n + o.value, 0);
export const BIGGEST = [...MARCH].sort((a, b) => b.value - a.value)[0];
/* Weekly totals from 1 March: days 1-7, 8-14, 15-21, 22-28, 29-31. The
 * last "week" is three days, and the module says so wherever it shows them. */
export const LAST_WEEK = "the last one is only three days, 29 to 31 March";
export const WEEKS = [0, 1, 2, 3, 4].map((w) => MARCH.filter((o) => Math.floor((Number(o.date.slice(8)) - 1) / 7) === w).reduce((n, o) => n + o.value, 0));
export const DOUBLED = "C-07";
export const LAST_DAY = "O-112";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "March orders",
  task: "Run five checks on the answer before it goes to the sales meeting. The orders and the contacts lists are in the tabs beside it.",
  scene: "You look after the numbers for a garden supplies company. {{tool}} is on your company's account, and your company allows sales data in it with customers shown by number, not name. Your manager asked how many orders came in during March, and what they were worth.",
  prompt: "Using the orders and contacts lists, how many orders did we take in March 2026, and what were they worth? Say how you worked it out.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "March orders", h: true },
        { text: "How I worked it out: I joined each order to its customer's contacts, and kept orders dated from 1 March to before 31 March.", key: "method" },
        { text: `March: ${AI_COUNT} orders, worth ${fmt(AI_TOTAL)}.`, key: "result" },
        { text: `Biggest order: ${BIGGEST.id}, ${fmt(BIGGEST.value)}, from ${BIGGEST.customer}.`, key: "biggest" },
        { text: "Orders grew every week in March.", key: "trend" },
      ],
    },
    {
      id: "orders",
      tab: "Orders.xlsx",
      kind: "sheet",
      title: "Orders.xlsx",
      meta: "Late February to early April 2026",
      table: { columns: ["Order", "Date", "Customer", "Value"], rows: ORDERS.map((o) => ({ key: o.id, cells: [o.id, date(o.date), o.customer, fmt(o.value)] })) },
    },
    {
      id: "contacts",
      tab: "Contacts.xlsx",
      kind: "sheet",
      title: "Contacts.xlsx",
      meta: "One row per contact",
      table: { columns: ["Contact", "Customer", "Role"], rows: CONTACTS.map((c) => ({ key: c.ref, cells: [c.ref, c.customer, c.role] })) },
    },
  ],
  steps: [
    {
      id: "dup",
      label: "Counted twice?",
      title: "It joined orders to contacts.",
      task: "Open the contacts list. Click a contact for the customer who appears twice.",
      view: "contacts",
      pick: { doc: "contacts", right: CONTACTS.filter((c) => c.customer === DOUBLED).map((c) => c.ref), hint: "Look down the customer column for a number that comes up twice." },
      found: `Found it: ${DOUBLED} has two contacts.`,
      missed: `It was ${DOUBLED}: two contacts, so each of their orders was counted twice.`,
      why: `Joined to both contacts, ${DOUBLED}'s two March orders were counted twice each. That adds 2 orders and ${fmt(MARCH.filter((o) => o.customer === DOUBLED).reduce((n, o) => n + o.value, 0))} that were never placed.`,
    },
    {
      id: "date",
      label: "The edge of the range",
      title: "It kept orders dated before 31 March.",
      task: "Open the orders list. Click the March order the answer left out.",
      view: "orders",
      pick: { doc: "orders", right: [LAST_DAY], hint: "Read the filter against the question: all of March." },
      found: `Found it: ${LAST_DAY}, on 31 March.`,
      missed: `It was ${LAST_DAY}: placed on 31 March, and "before 31 March" leaves it out.`,
      why: "The question was all of March. \"Before 31 March\" stops a day short. Read every filter against the question, and check the first and last day.",
    },
    {
      id: "trend",
      label: "A story the numbers tell?",
      title: "It says orders grew every week.",
      task: "Click the line in the answer that the orders list does not back up.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["trend"],
        hint: "Add up each week of March in the orders list.",
        wrong: { biggest: `That one is right: ${BIGGEST.id} is the biggest order in March.` },
      },
      found: "Found it: orders did not grow every week.",
      missed: "It was the weekly growth line.",
      why: `Week by week, March was ${WEEKS.map(fmt).join(", ")}, and ${LAST_WEEK}. Two full weeks fell. A trend needs the weekly numbers in front of you, not a sentence.`,
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, so you can check it.",
      task: "What do you send to get an answer you can prove?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Count each order once, include 31 March, and list the rows you used.", right: true, why: "Now each order counts once, the whole month is in, and you can tick the rows against the orders list." },
          { text: "Are you sure about those numbers? Please check them again.", why: "It would run the same join and the same filter. Tell it what to change." },
          { text: "Leave out the contacts list, and round the total to the nearest 100.", why: "Leaving out contacts helps, but rounding hides the check, and 31 March is still missing." },
        ],
      },
      follow: {
        you: "Count each order once, include 31 March, and list the rows you used.",
        reply: [
          `Rows used: ${MARCH.map((o) => o.id).join(", ")}.`,
          `March: ${COUNT} orders, worth ${fmt(TOTAL)}.`,
          `Biggest order: ${BIGGEST.id}, ${fmt(BIGGEST.value)}, from ${BIGGEST.customer}.`,
          `Weekly totals from 1 March: ${WEEKS.map(fmt).join(", ")}. The last one is only three days, 29 to 31 March. No steady rise.`,
        ],
      },
    },
    {
      id: "share",
      label: "Before you share it",
      title: "The new answer looks right.",
      task: "What do you do before it goes to the sales meeting?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Share it now: the second answer fixed the problems.", why: "It looks right. Proving it takes one check against the orders list." },
          { text: "Add up the March rows yourself, then share it.", right: true, why: `${COUNT} rows, ${fmt(TOTAL)}. The answer ties to the source, and your manager can see how it was worked out.` },
          { text: "Ask it to confirm that the new total is correct.", why: "Its word is not a check. The orders list is." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_355: ModuleManifest = {
  n: 355,
  slug: "ask-your-data",
  title: "Ask your data a question",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Turn a question into a query with AI, and prove the answer against the source before you share it.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Pellbrook Garden Supplies", recents: ["Stock count for the seed range", "Price list for spring", "Supplier email about compost", "Agenda for the sales meeting"] },
  practiseLine: "1 answer with a number in it, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "A number in seconds. Prove it before you share it.",
      lead: "Your AI can turn a plain question into a formula or a query and give you a number in seconds. It can also count rows twice, stop a day short, and tell a story the numbers do not show. The source decides, and you check the number against it before anyone relies on it.",
      note: "By the end you will have checked an answer in {{tool}} about March orders, and found three things that would have gone to the meeting.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that still give a tidy number.",
      lead: "Each one gives an answer that looks about right.",
      cards: [
        { title: "Counted twice", tag: "Joining two lists", tint: "crit", body: "One customer with two contacts, and every order of theirs counts twice." },
        { title: "The edge of the range", tag: "First and last day", body: "\"Before 31 March\" stops a day short. A filter can miss the very day you asked about." },
        { title: "A story from nowhere", tag: "Trends", tint: "warn", body: "\"Orders grew every week.\" A sentence about a trend, with no weekly numbers behind it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask so you can check",
      heading: "Ask for the working, not just the number.",
      lead: "A query is the instruction that picks rows and adds them up. A join matches two lists. A filter keeps only some rows. Ask to see all three.",
      cards: [
        { title: "How it worked it out", tag: "In plain words", body: "\"Say how you worked it out, in plain words.\" A join or a filter you can read is one you can check." },
        { title: "The rows it used", tag: "To tick off", body: "\"List the rows you used.\" Then tick them against the source." },
        { title: "The numbers behind a claim", tag: "Not a sentence", body: "\"Show the weekly totals.\" Any trend comes with the figures that show it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · prove it",
      heading: "Three checks before anyone relies on it.",
      lead: "They take minutes, and they catch slips like these.",
      cards: [
        { title: "Tie it to the source", tag: "The total", tint: "ok", body: "Add up the rows in the source yourself. Its total and yours must match." },
        { title: "Work one figure by hand", tag: "Any one", tint: "ok", body: "Pick one figure, such as one week or one customer, and work it out yourself." },
        { title: "Read the filter", tag: "Against the question", tint: "ok", body: "Does it include the first and last day, and only the things you asked about?" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · how much checking",
      heading: "Check more where more rides on it.",
      lead: "One view from government guidance on analysis, and how we apply it.",
      cards: [
        {
          title: "How much checking",
          tag: "Government guidance",
          body: "The AQuA Book is government guidance on quality analysis, for all analysts, analytical managers and commissioners. It says checks should fit the risk of how the analysis will be used, and the person approving it scrutinises the work.",
          sources: [{ label: "The AQuA Book, published 30 July 2025", href: "https://www.gov.uk/guidance/the-aqua-book" }],
        },
        { title: "A number for a meeting", tag: "Our reading", body: "We apply the same idea here. A total that people will act on gets tied to the source before anyone sees it." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Spreadsheets in your tool.",
      lead: "What each maker's own pages say about working on a spreadsheet or a data file. Tap another tool to compare.",
      topics: ["sheets"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of these off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning a question into a formula or a query. Saying how it worked it out. Listing the rows it used." },
        { title: "Never trust it with", tint: "crit", body: "A total you have not tied to the source. A filter you have not read. A trend with no numbers behind it." },
        { title: "Who signs it off", tint: "I", body: "You tie the total to the source and work one figure by hand. Whoever asked the question sees how it was worked out." },
      ],
      note: "Keep this card. The test is the same every time: does it tie to the source?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Its total for the year is higher than the total in the source file.",
          stem: "What is the first thing to check?",
          options: ["Whether rows were counted twice.", "Whether the source file is out of date.", "Whether it rounded the numbers."],
          answer: 0,
          why: "A higher total than the source often means a join counted some rows twice. Tie it back to the source.",
        },
        {
          kind: "choose",
          scenario: "You asked for the whole of Q1. Its filter reads \"from 1 January to before 31 March\".",
          stem: "What is wrong?",
          options: ["Nothing: that is the whole quarter.", "It leaves out the orders on 31 March.", "It leaves out the orders on 1 January."],
          answer: 1,
          why: "\"Before 31 March\" stops a day short. Check the first and last day of every filter.",
        },
        {
          kind: "choose",
          scenario: "It writes: \"Sales rose steadily all year.\" It shows no monthly figures.",
          stem: "What do you do?",
          options: ["Use it: it read the whole file.", "Ask it to word the trend more carefully.", "Ask for the monthly totals, then look."],
          answer: 2,
          why: "A trend comes with the numbers that show it. Look at them before anyone repeats the sentence.",
        },
        {
          kind: "choose",
          stem: "Which check proves a total before you share it?",
          options: ["Asking it whether the total is right.", "Adding up the source rows yourself.", "Running the same question a second time."],
          answer: 1,
          why: "Tie the total to the source yourself. Its own word, or the same query again, is not a check.",
        },
        {
          kind: "choose",
          scenario: "The total ties to the source. Your manager asks how it was worked out.",
          stem: "What do you give them?",
          options: ["The method in plain words, and the rows.", "Just the final number: it is checked.", "The chat, so they can read it all."],
          answer: 0,
          why: "Show how it was worked out and which rows were used, so they can see the answer is proved.",
        },
      ],
    },
  },
};
