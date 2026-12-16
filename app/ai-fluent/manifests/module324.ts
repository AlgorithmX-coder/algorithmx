import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 324 · Site diary, queries and actions
 * (note 07, T7). Rough notes become a diary entry, a technical query and
 * an action list in minutes; each is checked before it goes. Planted (T7's
 * traps): a test recorded as passed when the notes say it is only booked,
 * a query that cites a superseded revision, and an action dropped from
 * the meeting. The diary is the site manager's own record, so the learner
 * checks and signs it; the query goes to the designer the usual way. The
 * company, the site, the people and every figure are fictional. */

/* Thursday 10 December 2026 (1 January 2026 was a Thursday; 10 December
 * is 343 days later, 49 weeks). */
export const DIARY_DAY = { weekday: "Thursday", date: "10 December", year: 2026 };

export const ACTIONS: { who: string; what: string; when: string }[] = [
  { who: "Ola", what: "Meet the inspector for the drain test", when: "Friday" },
  { who: "Ola", what: "Send the drain test record to the client", when: "Monday" },
  { who: "Bryn", what: "Send the revised programme", when: "Wednesday" },
  { who: "Dee", what: "Move the skip off the footpath", when: "Friday" },
];
/* The action the list drops. */
export const DROPPED = 2;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Hollins Way: Thursday's paperwork",
  task: "Run five checks on the diary, the query and the actions before they go anywhere. Your notes, the drawing register and the meeting notes are in the tabs beside it.",
  scene: "You run a small housing site. {{tool}} is on your company's account, and your company allows site paperwork in it. At the end of Thursday you gave it your rough notes, the drawing register and the notes from this morning's site meeting, and asked for the day's paperwork. It came back in seconds, tidy and complete.",
  prompt: "From my notes, the register and the meeting notes: write today's site diary, draft a query to the designer about the MH3 cover level, and list the actions from the meeting.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: `Site diary: ${DIARY_DAY.weekday} ${DIARY_DAY.date}`, h: true },
        { text: "Weather: dry and cold, 6°C.", key: "weather" },
        { text: "Groundworkers laid the foul drain from MH2 to MH3.", key: "laid" },
        { text: "The drain from MH2 to MH3 was tested and passed.", key: "test" },
        { text: "Skip delivered and placed on the footpath.", key: "skip" },
        { text: "Query to the designer", h: true },
        { text: "Drawing D-201 Revision B shows the MH3 cover level at 48.20, which looks higher than the road beside it. Please confirm the level.", key: "rfi" },
        { text: "Actions from the site meeting", h: true },
      ],
      table: {
        columns: ["Who", "What", "By"],
        rows: ACTIONS.filter((_, i) => i !== DROPPED).map((a, i) => ({ key: `a${i}`, cells: [a.who, a.what, a.when] })),
      },
    },
    {
      id: "notes",
      tab: "My notes",
      kind: "doc",
      title: "Thursday notes",
      meta: "Typed on your phone during the day",
      lines: [
        { text: "Dry, cold, 6 deg.", key: "n-weather" },
        { text: "GW laid foul MH2 to MH3, done by 3.", key: "n-laid" },
        { text: "Drain test MH2 to MH3: booked Fri am. Not done yet.", key: "n-test" },
        { text: "Skip came 11am, dropped on footpath, not ideal.", key: "n-skip" },
        { text: "MH3 cover on drawing higher than road. Query designer.", key: "n-mh3" },
      ],
    },
    {
      id: "register",
      tab: "Drawing register.xlsx",
      kind: "sheet",
      title: "Drawing register.xlsx",
      meta: "The current revision of every drawing",
      table: {
        columns: ["Drawing", "Title", "Current revision", "Issued"],
        rows: [
          { key: "C-101", cells: ["C-101", "Site layout", "C", "12 Nov"] },
          { key: "D-201", cells: ["D-201", "Drainage layout", "C", "7 Dec"] },
          { key: "D-202", cells: ["D-202", "Drainage details", "B", "12 Nov"] },
          { key: "R-301", cells: ["R-301", "Road levels", "B", "12 Nov"] },
        ],
      },
    },
    {
      id: "meeting",
      tab: "Meeting notes",
      kind: "doc",
      title: "Site meeting, Thursday 8am",
      meta: "Notes taken by Dee",
      lines: [
        { text: "Present: you, Ola, Bryn, Dee.", key: "m-present" },
        ...ACTIONS.map((a, i) => ({ text: `${a.who} to ${a.what.charAt(0).toLowerCase()}${a.what.slice(1)} by ${a.when}.`, key: `m${i}` })),
        { text: "Next meeting: Thursday 8am.", key: "m-next" },
      ],
    },
  ],
  steps: [
    {
      id: "done",
      label: "Did it happen?",
      title: "It says the test passed.",
      task: "The diary is a record of what happened. Click the line in it that your notes do not support.",
      view: "reply",
      pick: { doc: "reply", right: ["test"], hint: "Read each diary line against your notes. Look for something planned, written as done." },
      found: "Found it: the test has not happened.",
      missed: "It was the drain test: it is booked for Friday.",
      why: "Your notes say the test is booked for Friday morning and not done yet. A diary that records a test as passed can be relied on later as proof. Write what happened: laid today, test booked.",
    },
    {
      id: "rev",
      label: "Which revision?",
      title: "The query cites D-201 Revision B.",
      task: "Open the drawing register and click the row that shows whether Revision B is current.",
      view: "register",
      pick: { doc: "register", right: ["D-201"], hint: "Find the drainage layout." },
      found: "Found it: D-201 is at Revision C.",
      missed: "It was D-201: the current revision is C, issued 7 December.",
      why: "The query quotes a drawing that was replaced on 7 December. The cover level may have changed at C. Check the level on Revision C first: the query may not be needed, or it may need different figures.",
    },
    {
      id: "count",
      label: "Count the actions",
      title: "It lists 3 actions. Count the meeting notes.",
      task: "Click the action in the meeting notes that the list left out.",
      view: "meeting",
      pick: { doc: "meeting", right: [`m${DROPPED}`], hint: "Tick each action in the notes against the list in the answer." },
      found: "Found it: Bryn's revised programme.",
      missed: "It was Bryn's revised programme, due Wednesday.",
      why: "The meeting agreed four actions and the list has three. A dropped action is the one nobody chases. Count them every time.",
    },
    {
      id: "fix",
      label: "Fix the record",
      title: "Ask for a diary that says only what happened.",
      task: "What do you send to get the diary right?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Use only my notes. Mark anything planned, not done.", right: true, why: "Now the diary keeps to what happened, and what is still to come is marked as such." },
          { text: "Make the diary sound more complete and finished.", why: "Complete is the problem. It would fill more gaps with things that did not happen." },
          { text: "Check the diary again and tell me if it is right.", why: "It cannot see your site. Its own word is not a check: your notes are." },
        ],
      },
      follow: {
        you: "Use only my notes. Mark anything planned, not done.",
        reply: [
          "Weather: dry and cold, 6°C.",
          "Groundworkers laid the foul drain from MH2 to MH3, finished by 3pm.",
          "Planned: drain test MH2 to MH3, booked for Friday morning. Not done yet.",
          "Skip delivered at 11am and placed on the footpath.",
        ],
      },
    },
    {
      id: "sign",
      label: "Your name on it",
      title: "The diary is your record.",
      task: "The diary now matches your notes. What happens next?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Let it file the diary and send the query for you.", why: "The diary is your record and the query goes to the designer under your name. You check both first." },
          { text: "Read it through, then sign the diary as your own record.", right: true, why: "You were on site, so you check every line and sign it. The query goes once you have checked the level on Revision C, and Bryn's action goes back on the list before it is shared." },
          { text: "File it as it is: the notes were yours anyway.", why: "Your notes were right; its first diary was not. Read the final version before your name goes on it." },
        ],
      },
    },
  ],
};


export const FLUENT_MODULE_324: ModuleManifest = {
  n: 324,
  slug: "site-paperwork",
  title: "Site diary, queries and actions",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Turn rough site notes into the diary, a query and the actions before you leave, and check each one first.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Marrowby Contracts", recents: ["Deliveries for next week", "Toolbox talk: working near the road", "Snag list for plot 6", "Letter to the neighbours"] },
  practiseLine: "1 day's paperwork that looks finished, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Finish the paperwork before you leave site.",
      lead: "Give your AI the day's rough notes and it writes the diary, a query and the action list in seconds. It also tidies too far: something booked becomes done, an old drawing gets quoted, an action goes missing. A diary is a record people rely on later, so each one gets checked.",
      note: "By the end you will have checked a day's paperwork in {{tool}} and found three things that would have gone wrong.",
      cta: "See what goes wrong",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Three slips that look like good paperwork.",
      lead: "Each one reads well. Each one can cost you later.",
      cards: [
        { title: "Booked becomes done", tag: "The diary", tint: "crit", body: "\"Test booked for Friday\" turns into \"tested and passed\". A diary can be relied on later as proof of what happened, so it must only say what did." },
        { title: "An old revision", tag: "The query", body: "A query that quotes a replaced drawing wastes the designer's time, or gets an answer to the wrong question." },
        { title: "A dropped action", tag: "The list", body: "Four actions agreed, three written down. The missing one is the one nobody chases." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what to give it",
      heading: "Give it the day as it was.",
      lead: "Rough is fine. Missing is not.",
      cards: [
        { title: "Your notes as typed", tag: "Shorthand is fine", body: "Phone notes, voice notes typed up, scribbles. Ask it to keep your words for anything that happened, and not to fill gaps." },
        { title: "The drawing register", tag: "For any query", body: "So it can quote the current revision. Ask it to name the revision it used, then check it against the register yourself." },
        { title: "The meeting notes", tag: "For the actions", body: "Ask for every action with who and by when, and the count. Then count them yourself." },
        { title: "The rule", tag: "In your request", tint: "ok", body: "\"Only what happened today. Mark anything planned, booked or waiting as not done.\"" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · check it before you leave",
      heading: "Three checks, five minutes.",
      lead: "One for each thing it wrote.",
      cards: [
        { title: "The diary: did it happen?", tag: "Against your notes", body: "Read every line against your notes. Done, tested, passed, inspected, signed: find each one in your notes, or take it out." },
        { title: "The query: which revision?", tag: "Against the register", body: "Find the drawing in the register. If the query quotes an older revision, check the current one before anything goes." },
        { title: "The actions: count them", tag: "Against the meeting notes", body: "Count the actions agreed, then the actions listed. Each needs a name and a date." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it stops",
      heading: "It drafts. You sign.",
      lead: "Some things are never its job.",
      cards: [
        { title: "Yes: tidy your notes", tag: "Into the diary", tint: "ok", body: "Spelling, order and full sentences, keeping your facts. Then you read it before your name goes on it." },
        { title: "Yes: draft a query", tag: "For you to send", tint: "ok", body: "A short query that quotes the drawing and revision. You check it and send it the usual way." },
        { title: "No: say it was done", tag: "Tests and inspections", tint: "crit", body: "Whether a test passed or an inspection happened comes from the record of it, never from the draft." },
        { title: "No: send or file for you", tag: "Your name", tint: "crit", body: "The diary is your record and the query goes out in your name. You send them, after you check them." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Drawings and files in your tool, checked this month.",
      lead: "What each maker's own pages say about reading drawings and other files. Tap another tool to compare.",
      topics: ["drawings"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have set some of these differently: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Tidying your notes into a diary. A first draft of a query that names its drawing and revision. Listing actions with who and when." },
        { title: "Never trust it with", tint: "crit", body: "Saying a test passed or an inspection happened. Which revision is current. Its own count of the actions." },
        { title: "Who signs it off", tint: "I", body: "You, for the diary: it is your record of the day. The query goes to the designer from you, after you check the current revision." },
      ],
      note: "Keep this card. The test is the same every time: did it happen, and can you show it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your notes say: \"Scaffold inspection due Monday.\" The draft diary says: \"Scaffold inspected.\"",
          stem: "What does the diary line need to say?",
          options: ["Scaffold inspected, as the draft says.", "Scaffold inspection due on Monday.", "Scaffold inspected and found safe."],
          answer: 1,
          why: "The inspection has not happened. The diary records what happened, and marks what is still due.",
        },
        {
          kind: "choose",
          scenario: "The draft query quotes drawing D-105 Revision A. The register shows D-105 at Revision C.",
          stem: "What do you do first?",
          options: ["Check the point on Revision C before it goes.", "Send it: the designer will spot the revision.", "Ask it which revision it thinks is current."],
          answer: 0,
          why: "The register is the record of what is current. Check the point on Revision C: the query may change or not be needed.",
        },
        {
          kind: "choose",
          scenario: "The meeting agreed five actions. The list it wrote has four.",
          stem: "What do you do?",
          options: ["Send the four: the fifth will come up next week.", "Ask it whether it is sure there were only four.", "Find the missing one in the notes and add it."],
          answer: 2,
          why: "Count against the meeting notes and add what was dropped, with who and by when. Its own count is not a check.",
        },
        {
          kind: "choose",
          stem: "What makes the diary quickest to check?",
          options: ["Asking it to mark anything planned as not done.", "Asking it to make the diary read as finished.", "Asking it to leave out anything still to come."],
          answer: 0,
          why: "Then everything planned or booked is marked, and you check the rest against your notes.",
        },
        {
          kind: "choose",
          scenario: "It offers: \"Shall I file the diary and send the query to the designer?\"",
          stem: "What is your answer?",
          options: ["Yes: it wrote them, so it can send them.", "No: I check both and send them myself.", "Yes, as long as it copies me in on both."],
          answer: 1,
          why: "The diary is your record and the query goes out in your name. You check them, then send them.",
        },
      ],
    },
  },
};
