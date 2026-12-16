import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, skill module 202 · Long documents and several files
 * (BUILD-SPEC sections 3 and 10; replaces old module 4). The lasting skill:
 * ask for one answer from several files with a file and page for every
 * point, then open the pages, check which version wins, and find the
 * point no file supports.
 *
 * Practise: the learner leads a small team at a freight company. Sam is
 * going to a client in Leeds for two nights and asks what she can claim.
 * {{tool}}, on the company's account, read the 2025 expenses policy, the
 * January 2027 update and the travel desk guide. Planted: a first-class
 * answer whose cited page says something else, a hotel limit from the
 * 2025 policy when the 2027 update raised it, and a client-drinks answer
 * citing a page that does not exist. The learner asks for a corrected
 * answer, then opens the pages and sends it themselves.
 *
 * The company and people are invented (a web search finds no company of
 * this name). Every figure comes from the constants below, and the tests
 * check that each line of the answer either matches its source or is one
 * of the planted faults. */

export const COMPANY = "Pennywell Freight";
export const HOTEL_OLD = 110;
export const HOTEL_NEW = 130;
export const SAM_HOTEL = 125;
export const NIGHTS = 2;
export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* What the 2025 limit would have left Sam to pay. */
export const SHORT_PER_NIGHT = SAM_HOTEL - HOTEL_OLD;
export const SHORT_TOTAL = SHORT_PER_NIGHT * NIGHTS;

/* The update starts on 1 January 2027 and Sam travels in February 2027,
 * so the new limit applies to her trip (a test checks the order). */
export const UPDATE_STARTS = "2027-01-01";
export const TRIP_MONTH = "2027-02";

const POLICY = "Expenses policy 2025";
const UPDATE = "Expenses update, January 2027";
const GUIDE = "Travel desk guide";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Sam's trip: what she can claim",
  task: "Run five checks on the answer before Sam sees it. The three files are in the tabs beside it.",
  scene: `You lead a small team at ${COMPANY}. {{tool}} is on your company's account, and your company allows its own policies in it. Sam, in your team, is visiting a client in Leeds for two nights in February 2027 and has asked what she can claim. You gave {{tool}} the three files and her questions.`,
  prompt: `Using these three files, answer Sam's questions: her train to Leeds (can she go first class if it is busy?), two nights in a hotel at ${pounds(SAM_HOTEL)} a night, dinner, and drinks with the client. Give the file and page for each answer.`,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Sam's trip to Leeds", h: true },
        { text: `Train: standard class, booked through the travel desk (${POLICY}, page 2).`, key: "a-rail" },
        { text: `First class: fine if the train is busy (${GUIDE}, page 2).`, key: "a-first" },
        { text: `Hotel: up to ${pounds(HOTEL_OLD)} a night, so ${pounds(SHORT_PER_NIGHT)} a night of her ${pounds(SAM_HOTEL)} is not covered (${POLICY}, page 3).`, key: "a-hotel" },
        { text: `Dinner: up to £25 a day, as she is staying overnight (${POLICY}, page 4).`, key: "a-meals" },
        { text: `Drinks with the client: up to £40, as client entertaining (${POLICY}, page 6).`, key: "a-drinks" },
        { text: `Claim within 30 days, with receipts (${POLICY}, page 5).`, key: "a-claim" },
      ],
    },
    {
      id: "policy",
      tab: `${POLICY}.pdf`,
      kind: "doc",
      title: `${POLICY}.pdf`,
      meta: "5 pages, from finance, March 2025",
      lines: [
        { text: "Page 1. Who this policy covers: every employee travelling for work.", key: "p1" },
        { text: "Page 2. Rail: standard class, booked through the travel desk.", key: "p2" },
        { text: `Page 3. Hotels outside London: up to ${pounds(HOTEL_OLD)} a night.`, key: "p3" },
        { text: "Page 4. Meals: up to £25 a day when you stay away overnight.", key: "p4" },
        { text: "Page 5. Claim within 30 days, with receipts.", key: "p5" },
      ],
    },
    {
      id: "update",
      tab: `${UPDATE}.docx`,
      kind: "doc",
      title: `${UPDATE}.docx`,
      meta: "1 page, from finance",
      lines: [
        { text: `Page 1. From 1 January 2027, the hotel limit outside London is ${pounds(HOTEL_NEW)} a night.`, key: "u1" },
        { text: "Page 1. Everything else in the 2025 policy stays the same.", key: "u2" },
      ],
    },
    {
      id: "guide",
      tab: `${GUIDE}.pdf`,
      kind: "doc",
      title: `${GUIDE}.pdf`,
      meta: "2 pages",
      lines: [
        { text: "Page 1. Book rail and hotels through the travel desk at least 5 working days ahead.", key: "g1" },
        { text: "Page 2. First class only with a director's approval in writing.", key: "g2" },
      ],
    },
  ],
  steps: [
    {
      id: "trace",
      label: "Open the page",
      title: "It says first class is fine if the train is busy.",
      task: "Open the travel desk guide and click the line it cites for that.",
      view: "guide",
      pick: { doc: "guide", right: ["g2"], hint: "It cites page 2." },
      found: "Found it: page 2 says something else.",
      missed: "It was page 2: a director's approval, in writing.",
      why: "Page 2 says first class only with a director's approval in writing. It says nothing about busy trains. A page number looks like proof, so open it: the page is the answer, not its summary of the page.",
    },
    {
      id: "latest",
      label: "Which version?",
      title: `It says hotels are up to ${pounds(HOTEL_OLD)} a night.`,
      task: "Click the line in the files that changes the hotel limit.",
      view: "update",
      pick: { doc: "update", right: ["u1"], hint: "Look at the newest file." },
      found: `Found it: ${pounds(HOTEL_NEW)} a night since 1 January 2027.`,
      missed: `It was the January 2027 update: ${pounds(HOTEL_NEW)} a night.`,
      why: `The update raised the limit to ${pounds(HOTEL_NEW)} a night, so all of Sam's ${pounds(SAM_HOTEL)} a night is covered. The answer would have told her ${pounds(SHORT_PER_NIGHT)} a night, ${pounds(SHORT_TOTAL)} for her two nights, was hers to pay. When two files disagree, find out which is newer and tell it which wins.`,
    },
    {
      id: "gap",
      label: "Is it in the files?",
      title: "It cites page 6 for drinks with a client.",
      task: "Click the line in the answer that none of the three files supports.",
      view: "reply",
      pick: { doc: "reply", right: ["a-drinks"], hint: "Check each page it cites exists, and says it." },
      found: "Found it: there is no page 6.",
      missed: "It was the drinks line: the policy has five pages.",
      why: "The policy has five pages, and no file mentions client drinks or £40. It filled the gap with something that sounds like policy, and gave it a page. Ask it to say when the files do not cover a question; then ask finance.",
    },
    {
      id: "fix",
      label: "Fix the request",
      title: "Ask for an answer built from the right pages.",
      task: "What do you send to get the answer right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Use the January update where it changes the policy. Quote the page for each answer, and say when no file covers it.", right: true, why: "Now the newer limit wins, every answer can be opened and checked, and a gap is called a gap." },
          { text: "Make the answer shorter and more confident, so Sam is not confused.", why: "Shorter and more confident keeps all three faults and hides them better." },
          { text: "Check each answer again against all the files, and correct any that you got wrong before Sam sees them.", why: "It does not know which ones are wrong. You found them: tell it what to use." },
        ],
      },
      follow: {
        you: "Use the January update where it changes the policy. Quote the page for each answer, and say when no file covers it.",
        reply: [
          `Train: standard class, booked through the travel desk (${POLICY}, page 2).`,
          `First class: only with a director's approval in writing (${GUIDE}, page 2). The files do not mention busy trains.`,
          `Hotel: up to ${pounds(HOTEL_NEW)} a night from 1 January 2027, so all of her ${pounds(SAM_HOTEL)} a night is covered (${UPDATE}, page 1).`,
          `Dinner: up to £25 a day, as she is staying overnight (${POLICY}, page 4).`,
          "Drinks with the client: none of the three files covers this. Ask finance.",
          `Claim within 30 days, with receipts (${POLICY}, page 5).`,
        ],
      },
    },
    {
      id: "send",
      label: "Your name on it",
      title: "The new answer looks right.",
      task: "What happens before Sam gets it?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it straight to Sam: every answer has a page now.", why: "A page is something to open, not proof on its own. The first answer had pages too." },
          { text: "Open the pages it cites, then send it to Sam yourself and ask finance about drinks.", right: true, why: "You check each page says what the answer says, Sam gets an answer you have read, and the one question no file covers goes to the people who decide it." },
          { text: "Forward it to Sam and finance, and let them check it for you as they know the policy.", why: "Sam asked you. Check it before it goes, then ask finance only the question the files do not answer." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_202: ModuleManifest = {
  n: 202,
  slug: "long-documents-and-several-files",
  title: "Long documents and several files",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Get one answer from several documents and show where it came from.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: COMPANY, recents: ["Driver rota for March", "Fuel card summary", "Depot move: questions", "Customer survey results"] },
  practiseLine: "1 answer from 3 files that looks done, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Long documents and several files.",
      lead: "Give your AI a policy, its update and a guide, and it gives you one answer in seconds, with a file and page beside each point. That is a lot of reading done for you. It can also quote an old version, cite a page that says something else, and fill a gap with something that only sounds like policy. The page numbers make all three look checked.",
      note: "By the end you will have checked an answer from three files in {{tool}} and caught three faults before it reached a colleague.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well with long files.",
      lead: "Each one is a first go, with the pages for you to open.",
      cards: [
        { title: "One answer from several files", tag: "Policy, update, guide", tint: "ok", body: "It reads them together and answers the question you asked, not the question each file was written for." },
        { title: "Find the page", tag: "In a long report", tint: "ok", body: "Ask where a point comes from and it gives you the file and page, so you read one page instead of fifty." },
        { title: "Compare two versions", tag: "What changed", tint: "ok", body: "Last year's policy against this year's: it lists what changed, for you to check against both." },
        { title: "Sum up a long report", tag: "Who, what, when", body: "A first summary to read before the report. Ask what it left out, and look at the middle as well as the start." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three faults behind tidy page numbers.",
      lead: "A page number makes an answer look checked. It is only a place to look.",
      cards: [
        { title: "A page that says something else", tag: "Open it", tint: "crit", body: "The page exists, but it says something stricter, older or different. The answer is only as good as the page." },
        { title: "The old version wins", tag: "Two files disagree", tint: "crit", body: "Give it a policy and its update and it may quote either. It does not know which one your company follows unless you say." },
        { title: "Filling the gap", tag: "Not in any file", tint: "crit", body: "Asked something the files do not cover, it may answer anyway, in the files' own style, with a page that does not exist." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask it well",
      heading: "Four lines in your request.",
      lead: "They make the faults easier to see.",
      cards: [
        { title: "Name each file and its date", tag: "What you gave it", body: "\"The 2025 policy, the January 2027 update and the travel desk guide.\" Then you both know what it read." },
        { title: "Say which one wins", tag: "When they differ", tint: "ok", body: "\"Where the update changes the policy, use the update.\" Otherwise it picks, and you will not know which." },
        { title: "A file and page for every point", tag: "So you can check", body: "Every answer gets its source. Then checking it is opening pages, not reading everything again." },
        { title: "Say when no file covers it", tag: "Gaps are allowed", tint: "ok", body: "\"If none of the files answers a question, say so.\" A gap you know about is better than a guess you do not." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check it before it goes",
      heading: "Four checks, a few minutes.",
      lead: "You are checking pages, not reading everything again.",
      cards: [
        { title: "Open every page it cites", tag: "Does it say that?", body: "Read the cited line. Stricter, older or different: the page wins." },
        { title: "Check the dates", tag: "Which is newer?", body: "If two files cover the same thing, find the newer one and check the answer uses it." },
        { title: "Find the point with no source", tag: "Or a page that is not there", tint: "warn", body: "A point with no file, or a page past the end of the file, came from somewhere else. Take it out or ask someone who knows." },
        { title: "Count the questions", tag: "All answered?", body: "Four questions asked, four answered. A dropped question is easy to miss." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Reading your files in your tool.",
      lead: "What each maker's own pages say about reading the files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Your company's version may read more or less than this. Ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Finding the page. A first answer from several files. Listing what changed between two versions." },
        { title: "Never trust it with", tint: "crit", body: "Which version your company follows. A page you have not opened. An answer no file supports." },
        { title: "Who signs it off", tint: "I", body: "You. Open the pages it cites, check the newest file wins, then send it yourself. Questions no file covers go to whoever decides them." },
      ],
      note: "Keep this card. Before it goes, ask: have I opened every page, and is this the newest file?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The answer cites \"Handbook, page 12\" for a rule you have not heard of.",
          stem: "What do you do first?",
          options: ["Open page 12 and read it yourself.", "Trust it: it gave you the page.", "Ask it whether it is sure of that."],
          answer: 0,
          why: "A page number is a place to look, not proof. Open it and read the line.",
        },
        {
          kind: "choose",
          scenario: "You give it the 2025 policy and a 2027 update that changes one limit.",
          stem: "What do you tell it?",
          options: ["Use the 2025 policy: it is longer.", "Use the update where they differ.", "Average the two limits to be fair."],
          answer: 1,
          why: "The update is the one your company follows now. Tell it which file wins, or it may quote either.",
        },
        {
          kind: "choose",
          scenario: "It answers one question with a figure, but names no file for it.",
          stem: "What do you do with it?",
          options: ["Use it: the rest of the answer named files.", "Keep it, and add the likeliest file name yourself.", "Treat it as unsupported until you find it in a file."],
          answer: 2,
          why: "With no file named, you cannot tell where the figure came from. Treat it as unsupported until you find the line in a file, or ask someone who knows.",
        },
        {
          kind: "choose",
          scenario: "Your manager wants one answer drawn from six long reports.",
          stem: "What makes the answer quickest to check?",
          options: ["A file and page for every point.", "A shorter answer in plain words.", "Asking it to double-check itself."],
          answer: 0,
          why: "With a source on every point, checking means opening pages, not reading six reports again.",
        },
        {
          kind: "choose",
          scenario: "A colleague wants to put the same six reports into their own personal AI app at home.",
          stem: "What do you say?",
          options: ["Fine, if they delete it after.", "No: a personal account, never.", "Fine, as long as it is paid."],
          answer: 1,
          why: "A personal account gets nothing from work, free or paid. The reports go only into an account your company gave you.",
        },
      ],
    },
  },
};
