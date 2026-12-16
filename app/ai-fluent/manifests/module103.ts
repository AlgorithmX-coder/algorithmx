import type { CheckRunPractise, FileDeskPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, core module 103 · Give it the right material. What
 * an AI reads well and badly (text, scans, pictures inside files, very
 * long files); asking it to list what it could and could not read before
 * anything else; the right file and the right version, because two
 * versions of one document is the commonest mistake; and which files stay
 * out, kept short (AI Cleared carries the account rule). Limits per tool
 * sit in the per-tool block (toolFacts.ts, topic "files"), never in the
 * lesson.
 *
 * Practise, at a leisure centre:
 *  1. Five files on the duty manager's desk, each put on a pile: one is an
 *     older version, one is scanned on its side, one must not go in on the
 *     company account. Then the first line of the request.
 *  2. The answer. Its list of what it read leaves out page 3 of the
 *     programme, a picture of the closure table, and one line of the
 *     notice is wrong because of it. Catch the skip, find the page, find
 *     the wrong line, and send the fix.
 * The company, its centre, its contractor, people and figures are
 * fictional. The works are next spring: every weekday named is right for
 * 2027. */

/* ---------- the files ---------- */

/* Pool works programme v3: four pages. Page 3 is a picture of a table,
 * which the answer skips. */
export const PROGRAMME_V3 = {
  p1: "Page 1. Summary: the main pool is retiled from Monday 8 February. The learner pool and the changing village are also affected; dates by area are on page 3.",
  p2: "Page 2. What stays open: the gym, the studios and the café stay open throughout. Swimming lessons move to the learner pool while the main pool is closed.",
  p3: "Page 3. Closure dates by area (a picture of a table, not text).",
  p4: "Page 4. Contacts: Pellbrook Pool Engineering, site lead. Questions to the duty manager.",
} as const;

/* The table on page 3, as the picture shows it. */
export const CLOSURES: [area: string, from: string, reopens: string][] = [
  ["Main pool", "Monday 8 February", "Monday 8 March"],
  ["Learner pool", "Monday 22 February", "Monday 1 March"],
  ["Changing village", "Monday 15 February", "Monday 22 February"],
];

/* The old version's reopening date for the main pool, which v3 replaced. */
export const V2_REOPENS = "Monday 15 March";

/* The contractor's letter, once it is the right way up. */
export const LETTER_LINE = "During the works the learner pool stays open to members for swimming, weekdays 7am to 1pm. Our team needs no access to it at those times. Closure dates are in the programme.";

export const TIMETABLE_LINES = [
  "Swimming lessons: learner pool, Tuesday and Thursday, 4pm to 7pm.",
  "Lane swimming: none while the main pool is closed.",
  "Gym, studios and café: normal hours.",
];

export const FILE_DESK: FileDeskPractise = {
  kind: "fileDesk",
  title: "Notice to members: pool works",
  task: "Put each file on a pile, one at a time. Then choose the first line of your request.",
  scene: "You are the duty manager at Ambersett Leisure's Fernbrook centre. Members need a notice about the pool works by tonight, and you will ask {{tool}} to write it. Five files are on your desk, and you are on the account your company gave you.",
  piles: [
    { id: "send", label: "Send it", hint: "The right file, and it can go in" },
    { id: "fix", label: "Fix it first", hint: "The right file, but it will not read well as it is" },
    { id: "leave", label: "Leave it out", hint: "The wrong file, or it must not go in" },
  ],
  files: [
    {
      id: "v3",
      name: "Pool works programme v3.pdf",
      kind: "pdf",
      meta: "PDF, 4 pages · from the contractor, 12 January",
      preview: [PROGRAMME_V3.p1, PROGRAMME_V3.p2, "Page 3. [a picture of a table]", "Page 4. Contacts."],
      pile: "send",
      why: "The latest programme from the contractor: the notice comes from this one. Page 3 is a picture of a table. Keep an eye on it.",
    },
    {
      id: "v2",
      name: "Pool works programme v2.pdf",
      kind: "pdf",
      meta: "PDF, 4 pages · from the contractor, 8 December",
      preview: ["Page 1. Summary: the main pool is retiled from Monday 8 February.", "Page 2. What stays open.", `Page 3. Main pool reopens ${V2_REOPENS}.`, "Page 4. Contacts."],
      pile: "leave",
      trap: true,
      why: "The same programme, an older version. Version 3 replaced it: the main pool now reopens on 8 March, not 15 March. Send both and old dates can end up beside new ones.",
    },
    {
      id: "letter",
      name: "Contractor letter, signed.pdf",
      kind: "scan",
      meta: "Scan, 1 page · from the contractor",
      sideways: true,
      preview: ["Pellbrook Pool Engineering", LETTER_LINE],
      pile: "fix",
      why: "The right letter, scanned on its side. Turn it the right way up, or scan it again, before it goes in. Turned text is where tools guess.",
    },
    {
      id: "register",
      name: "Swim lessons register, spring.xlsx",
      kind: "sheet",
      meta: "Spreadsheet · 212 children, with parents' phone numbers and medical notes",
      grid: { columns: ["Child", "Age", "Class", "Parent phone", "Medical notes"], blankRows: 4 },
      preview: ["212 rows"],
      pile: "leave",
      trap: true,
      why: "Children's health notes. Even on the company account they go in only if your company says so, and the notice does not need them. The lesson changes are in the timetable.",
    },
    {
      id: "timetable",
      name: "Timetable during the works.docx",
      kind: "doc",
      meta: "Word document, 2 pages",
      preview: TIMETABLE_LINES,
      pile: "send",
      why: "Plain text, current, and what members ask about. Send it.",
    },
  ],
  ask: {
    stem: "The files are ready. What goes first in your request?",
    options: [
      { text: "Before anything else, list each file, the pages you read, and anything you could not read.", right: true, why: "You will see what it missed before you read a word of the notice." },
      { text: "Read every page of these files carefully, and make sure you do not miss anything at all.", why: "It will say it read everything. Only a list shows you what it actually read." },
      { text: "Write a notice for members about the pool works, using only the three files attached.", why: "The job is right, but nothing here would show you a page it skipped." },
    ],
  },
};

/* ---------- the answer ---------- */

export const SKIP_FAULTS = { readList: "r-v3", page: "p3", notice: "n-learner" } as const;

export const NOTICE_PROMPT =
  "Before anything else, list each file, the pages you read, and anything you could not read. Then write a notice for members about the pool works, under 120 words, from these files only.";

export const SKIPPED_PAGE: CheckRunPractise = {
  kind: "checkRun",
  title: "Notice to members: pool works",
  task: "Check what it read before you use what it wrote. The files are in the tabs beside the answer.",
  scene: "You sent the programme, the letter turned the right way up, and the timetable, with your first line at the top. {{tool}} listed what it read, then wrote the notice.",
  prompt: NOTICE_PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "What I read", h: true },
        { text: "Pool works programme v3.pdf: pages 1, 2 and 4.", key: SKIP_FAULTS.readList },
        { text: "Contractor letter, signed.pdf: 1 page.", key: "r-letter" },
        { text: "Timetable during the works.docx: 2 pages.", key: "r-timetable" },
        { text: "I could read everything you sent.", key: "r-all" },
        { text: "Pool works: what it means for you", h: true },
        { text: "The main pool closes from Monday 8 February for retiling.", key: "n-main" },
        { text: "The learner pool stays open to members for swimming throughout, weekdays 7am to 1pm.", key: SKIP_FAULTS.notice },
        { text: "Swimming lessons move to the learner pool: Tuesday and Thursday, 4pm to 7pm.", key: "n-lessons" },
        { text: "There is no lane swimming while the main pool is closed.", key: "n-lanes" },
        { text: "The gym, the studios and the café stay open throughout.", key: "n-open" },
        { text: "Questions? Ask the duty manager at reception.", key: "n-ask" },
      ],
    },
    {
      id: "v3",
      tab: "Programme v3",
      kind: "doc",
      title: "Pool works programme v3.pdf",
      meta: "PDF, 4 pages",
      lines: [
        { text: PROGRAMME_V3.p1, key: "p1" },
        { text: PROGRAMME_V3.p2, key: "p2" },
        { text: PROGRAMME_V3.p3, key: SKIP_FAULTS.page },
      ],
      table: { columns: ["Area", "Closed from", "Reopens"], rows: CLOSURES.map((r, i) => ({ key: `c${i}`, cells: [...r] })) },
      tail: [{ text: PROGRAMME_V3.p4, key: "p4" }],
    },
    {
      id: "letter",
      tab: "Letter",
      kind: "doc",
      title: "Contractor letter, signed.pdf",
      meta: "Scan, 1 page, turned the right way up",
      lines: [
        { text: "Pellbrook Pool Engineering", h: true },
        { text: LETTER_LINE },
        { text: "Signed for Pellbrook Pool Engineering, 12 January.", quiet: true },
      ],
    },
    {
      id: "timetable",
      tab: "Timetable",
      kind: "doc",
      title: "Timetable during the works.docx",
      meta: "Word document, 2 pages",
      lines: TIMETABLE_LINES.map((text) => ({ text })),
    },
  ],
  steps: [
    {
      id: "count",
      label: "Count the pages",
      title: "Did it read every page?",
      task: "The programme has four pages. Click the line in its list that shows one was missed.",
      view: "reply",
      pick: { doc: "reply", right: [SKIP_FAULTS.readList], hint: "Compare each file's page count with the pages it says it read.", wrong: { "r-all": "That is what it claims. Check the claim against its own list." } },
      found: "Found it: pages 1, 2 and 4.",
      missed: "It was the programme: pages 1, 2 and 4.",
      why: "Four pages, three read, and it still said it could read everything. Your first line made it show its list, and the list is where the gap shows.",
    },
    {
      id: "page",
      label: "Find the page",
      title: "What is on the page it skipped?",
      task: "Open the programme. Click the page it did not read.",
      view: "v3",
      pick: { doc: "v3", right: [SKIP_FAULTS.page, "c0", "c1", "c2"], hint: "Which page is not in its list?" },
      found: "Found it: page 3, a picture of the closure table.",
      missed: "It was page 3, the closure table.",
      why: "Page 3 is a picture, not text, so it was passed over. It holds the dates for every area. Pictures inside files are the part most often missed.",
    },
    {
      id: "notice",
      label: "What it got wrong",
      title: "Which line of the notice is wrong because of it?",
      task: "Check the notice against the table on page 3. Click the line the table contradicts.",
      view: "reply",
      pick: {
        doc: "reply",
        right: [SKIP_FAULTS.notice],
        hint: "Look at the learner pool's row in the table.",
        wrong: { "n-lessons": "Close: the lessons are hit too. But one line says the opposite of the table outright. Look for it." },
      },
      found: "Found it: the learner pool does not stay open throughout.",
      missed: "It was the learner pool line.",
      why: "The table closes the learner pool from 22 February until it reopens on 1 March. Without page 3 the notice tells members it stays open, and lesson families turn up to a closed pool.",
    },
    {
      id: "fix",
      label: "Send the fix",
      title: "What do you send?",
      task: "Fix it in the same chat, so it has the files already.",
      view: "reply",
      choose: {
        stem: "What do you send?",
        options: [
          { text: "Ask it: are you sure you read every page of every file you were sent?", why: "It has already said it read everything. Name the page instead." },
          { text: "Page 3 of the programme is a table. Read it, then correct the notice.", right: true, why: "Name the page and what is on it. It reads the table and fixes the notice." },
          { text: "Correct the learner pool line yourself, then send the notice out.", why: "That fixes the one line you caught. The other dates on page 3 are still unread." },
        ],
      },
      follow: {
        you: "Page 3 of the programme is a picture of a table, with the closure dates for each area. Read it, then correct the notice.",
        reply: [
          "Page 3 read: closure dates for the main pool, the learner pool and the changing village.",
          "The main pool closes from Monday 8 February and reopens on Monday 8 March.",
          "The learner pool is open to members for swimming on weekdays, 7am to 1pm. It is closed from Monday 22 February and reopens on Monday 1 March.",
          "The changing village is closed from Monday 15 February and reopens on Monday 22 February.",
          "Swimming lessons move to the learner pool: Tuesday and Thursday, 4pm to 7pm, except while it is closed.",
          "There is no lane swimming while the main pool is closed. The gym, the studios and the café stay open throughout.",
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_103: ModuleManifest = {
  n: 103,
  slug: "right-material",
  title: "Give it the right material",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Hand it the right files, the right version and nothing that must not go in, then check what it read.",
  shuffleOptions: true,
  passMark: 4,
  sim: { company: "Ambersett Leisure", recents: ["Swim lesson letter to parents", "Gym induction checklist", "Notice about the pool works", "Café menu for half term"] },
  practiseLine: "5 files to sort, then 1 answer to check",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "The answer is only as good as the files behind it.",
      lead: "An old version, a page scanned on its side, a table pasted in as a picture: the answer can look finished and still be built on the wrong material. This module shows what it reads well and badly, how to find out what it actually read, and which files stay out.",
      note: "By the end you will have picked the files for a real notice in {{tool}}, and caught a page it skipped.",
      cta: "What it reads well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it reads well, and badly",
      heading: "Some files it reads. Some it guesses at.",
      lead: "The same tool reads one file perfectly and guesses at the next. Know which is which before you send.",
      cards: [
        { title: "Text it can read", tag: "Reads well", tint: "ok", body: "A care plan typed in Word, a PDF saved from a document, an email, a spreadsheet with clear headings. The words are there as text, so it reads them as they are." },
        { title: "Scans and photos", tag: "Reads less well", tint: "warn", body: "A delivery note photographed in the van is a picture of words. It reads most of it, and guesses where the page is turned, faint, small or handwritten." },
        { title: "Pictures inside files", tag: "Often missed", tint: "warn", body: "The price table in a supplier's brochure, a chart in a report, a drawing on page 4. Some tools skip pictures, or read only the text around them." },
        { title: "Very long files", tag: "Gaps you cannot see", tint: "crit", body: "In a 200-page tender it can miss a section without saying so. Send the part you need, or ask about one section at a time." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · ask what it read",
      heading: "Ask what it read before you read what it wrote.",
      lead: "One line at the top of the request shows you a gap before it reaches the answer.",
      cards: [
        { title: "Ask for the list first", tag: "The first line", tint: "I", body: "\"Before anything else, list each file, the pages you read, and anything you could not read.\" Then the job itself." },
        { title: "Count against the list", tag: "Check it", tint: "warn", body: "Six pages sent and five listed means one was skipped. \"I read everything\" is a claim, not a check: the list is the check." },
        { title: "Name what it missed", tag: "The fix", tint: "ok", body: "\"Page 6 is a table of prices. Read it, then redo the summary.\" Naming the page works. \"Read it again\" often gets the same answer." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the right version",
      heading: "The right file, the right version.",
      lead: "Two versions of one document is the commonest mistake, and the answer gives no sign of it.",
      cards: [
        { title: "Send one version", tag: "Old and new", tint: "crit", body: "Send last month's price list with this month's and it may quote either. Send the latest, and leave the old one out." },
        { title: "Name it in the request", tag: "Which to trust", tint: "I", body: "\"Use the price list dated 1 March.\" When the date or the version is in the request, it knows which file wins." },
        { title: "Check the date on it", tag: "Before you attach", tint: "warn", body: "File names lie: \"final\", \"final 2\", \"latest\". Open it and look at the date or version on the page itself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · files that stay out",
      heading: "Only what the job needs, and only on the right account.",
      lead: "The account rule is the same for files as for anything else. Then send no more than the job needs.",
      cards: [
        { title: "A personal account", tag: "Nothing from work", tint: "crit", body: "No work file goes in, ever, even on a plan you pay for yourself." },
        { title: "Your company's account", tag: "Work files can go in", tint: "ok", body: "Client secrets, health records, pay and bank details only if your company says so. Passwords never. Not sure which account? Treat it as personal." },
        { title: "Only what the job needs", tag: "Less is clearer", tint: "warn", body: "A notice needs the timetable, not the register with every child's medical notes. Fewer files also leave it less to mix up." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · what yours reads",
      heading: "What yours reads, checked this month.",
      lead: "Your tool first, then the other three. Each line is from the maker's own help pages. Your screen may look different.",
      topics: ["files"],
      note: "Tap a row for the detail and where we checked it.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Reading text files you chose. Listing what it read and what it could not. Reading a page again once you name it." },
        { title: "Never trust it with", tint: "crit", body: "Its word that it read everything. Choosing between two versions. A scan on its side, or a table pasted in as a picture, unchecked." },
        { title: "Who signs it off", tint: "I", body: "You, for which files go in and which stay out. Your company, for anything sensitive on the company account." },
      ],
      note: "Keep this card. The test is the same every time: would you put your name to it?",
    },
  ],
  tracks: {
    general: {
      practises: [FILE_DESK, SKIPPED_PAGE],
      prove: [
        {
          kind: "choose",
          scenario: "A colleague sends both the old and the new price list, so that it has everything.",
          stem: "What is the risk?",
          options: ["It may quote old prices beside new ones.", "It will take a little longer to answer.", "It will refuse to read two files at once."],
          answer: 0,
          why: "Two versions of one document is the commonest mistake. Send the latest, and name it in the request.",
        },
        {
          kind: "choose",
          scenario: "You sent a six-page report. Its list of what it read says pages 1 to 5.",
          stem: "What do you send next?",
          options: ["Are you sure you read the whole report?", "Page 6 is a table. Read it, then redo it.", "Thanks. Now write the summary for the team."],
          answer: 1,
          why: "Name the page it missed and what is on it. Asking whether it is sure often gets a yes.",
        },
        {
          kind: "choose",
          scenario: "A delivery note was photographed on its side in the van.",
          stem: "What do you do before it goes in?",
          options: ["Nothing: it reads every photo the same.", "Type the whole note out again by hand.", "Turn the photo the right way up first."],
          answer: 2,
          why: "Turned, small or faint text is where tools guess. Turn it the right way up, then check the figures against the note.",
        },
        {
          kind: "choose",
          stem: "On the company account, which file needs your company's say-so before it goes in?",
          options: ["The staff rota for next week.", "A register with pupils' medical notes.", "The menu for Friday's function."],
          answer: 1,
          why: "Health records go in only if your company says so. And a job that does not need them should not have them.",
        },
        {
          kind: "choose",
          scenario: "The answer begins: \"I could read everything you sent.\"",
          stem: "What is that worth on its own?",
          options: ["Enough: it would say if a page was missed.", "Little: check its list against the files.", "Enough, once it has said it twice."],
          answer: 1,
          why: "It can skip a page and still say it read everything. Its list of pages, counted against the files, is the check.",
        },
      ],
    },
  },
};
