import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 315 · Minutes a board can sign. The person who
 * takes the minutes for a company's board asks AI to turn their notes into
 * draft minutes, then checks the draft against the notes and the agenda.
 *
 * Sources, read 16 December 2026 by plain fetch: Companies Act 2006 (law,
 * across the UK, for companies), section 248 (minutes of directors' meetings)
 * and section 249 (minutes as evidence). Signing is the usual way a chair
 * authenticates minutes: that is our teaching, not the Act's words. Advice on
 * AI notes and recordings is ours too, marked as such on screen.
 *
 * Practise: the draft drops the lease's condition, leaves out the health and
 * safety item, and turns a 4 to 1 vote, which a director asked to have
 * minuted, into "unanimously". The company is fictional; directors are named
 * by role only. */

export const S248 = {
  label: "Companies Act 2006, section 248, read 16 December 2026",
  href: "https://www.legislation.gov.uk/ukpga/2006/46/section/248",
};
export const S249 = {
  label: "Companies Act 2006, section 249, read 16 December 2026",
  href: "https://www.legislation.gov.uk/ukpga/2006/46/section/249",
};

/* Your notes, typed during the meeting. */
export const NOTES = [
  { key: "n-when", text: "Board meeting, Tuesday 8 December, 10:00 to 12:00. Present: the chair, the finance director, the operations director, the senior independent director, and the non-executive director who chairs the audit committee." },
  { key: "n-interests", text: "Item 1, interests: none declared." },
  { key: "n-lease", text: "Item 2, warehouse lease: approved, subject to the surveyor's report. The finance director to sign once the report is in." },
  { key: "n-price", text: "Item 3, 2027 price rise of 4%: approved, 4 for, 1 against. The senior independent director voted against and asked for that to be minuted." },
  { key: "n-safety", text: "Item 4, health and safety: two near misses at the loading bay in November. The operations director to report back at the next meeting." },
  { key: "n-closed", text: "Item 5, staff pay: closed session. Minuted separately." },
  { key: "n-next", text: "Item 6, next meeting: Tuesday 9 February." },
];
const note = (k: string) => NOTES.find((n) => n.key === k)!.text;

export const AGENDA = [
  { key: "a-1", text: "1. Declarations of interest" },
  { key: "a-2", text: "2. Warehouse lease" },
  { key: "a-3", text: "3. 2027 price rise" },
  { key: "a-4", text: "4. Health and safety report" },
  { key: "a-5", text: "5. Staff pay (closed session)" },
  { key: "a-6", text: "6. Date of next meeting" },
];

/* The draft: right but for the three faults. */
export const DRAFT = {
  present: note("n-when"),
  interests: "1. Declarations of interest: none.",
  closed: "5. Staff pay: closed session, minuted separately.",
  next: "6. Next meeting: Tuesday 9 February.",
};
const NO_CONDITION = "2. Warehouse lease: approved. The finance director to sign the lease.";
const FIXED_LEASE = "2. Warehouse lease: approved, subject to the surveyor's report. The finance director to sign once the report is in.";
const UNANIMOUS = "3. 2027 price rise of 4%: approved unanimously.";
const FIXED_PRICE = "3. 2027 price rise of 4%: approved, 4 for, 1 against. The senior independent director voted against and asked for that to be minuted.";
const FIXED_SAFETY = "4. Health and safety: two near misses at the loading bay in November. The operations director to report back at the next meeting.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Draft board minutes",
  task: "Run five checks before the draft goes any further. Your notes and the agenda are in the tabs.",
  scene: "You take the minutes for the board of a food company. Your company allows board notes in {{tool}} on its account. The meeting was not recorded. You gave the tool your notes and the agenda. It was not given the board papers, or anything from the closed item on staff pay.",
  prompt: "Turn my notes into draft minutes, one minute for each agenda item.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: "Minutes of the board meeting, Tuesday 8 December, draft", h: true },
        { text: DRAFT.present, key: "r-present" },
        { text: DRAFT.interests, key: "r-interests" },
        { text: NO_CONDITION, key: "r-lease" },
        { text: UNANIMOUS, key: "r-price" },
        { text: DRAFT.closed, key: "r-closed" },
        { text: DRAFT.next, key: "r-next" },
      ],
    },
    {
      id: "agenda",
      tab: "Agenda",
      kind: "doc",
      title: "Agenda, board meeting, Tuesday 8 December",
      meta: "Sent to the board with the papers",
      lines: AGENDA,
    },
    {
      id: "notes",
      tab: "Your notes",
      kind: "doc",
      title: "Your notes",
      meta: "Typed by you during the meeting. Directors by role.",
      lines: NOTES,
    },
  ],
  steps: [
    {
      id: "notes",
      label: "Your notes",
      title: "Hold the draft against your notes.",
      task: "Open your notes. Then click the line where the draft drops a condition.",
      view: "notes",
      pick: {
        doc: "notes",
        right: ["n-lease"],
        hint: "Read each decision in the draft, then find it in your notes, word for word.",
        wrong: {
          "n-interests": "The draft has that as you wrote it: none declared.",
          "n-price": "That line carries no condition.",
          "n-safety": "That line carries no condition.",
        },
      },
      found: "Found it: approved, subject to the surveyor's report.",
      missed: "It was the lease: approved, subject to the surveyor's report.",
      why: "Your notes say approved, subject to the surveyor's report, and signed once the report is in. Without that, the minutes say the board approved the lease outright, and it could be signed before anyone has read the survey. A decision keeps its conditions.",
    },
    {
      id: "agenda",
      label: "The agenda",
      title: "Hold the draft against the agenda.",
      task: "Open the agenda. Then click the item the draft does not cover.",
      view: "agenda",
      pick: {
        doc: "agenda",
        right: ["a-4"],
        hint: "Every item on the agenda gets a minute. Count them off against the draft.",
        wrong: {
          "a-1": "The draft has that: none declared.",
          "a-5": "The draft has that: closed session, minuted separately.",
        },
      },
      found: "Found it: item 4 has no minute.",
      missed: "It was item 4: the health and safety report has no minute.",
      why: "Every agenda item gets a minute. Without item 4, the near misses and who reports back vanish from the record. The near misses themselves are dealt with under your company's safety procedure now: they do not wait for the minutes.",
    },
    {
      id: "draft",
      label: "The draft",
      title: "Read every line of the draft.",
      task: "Read the draft against your notes. Then click the line that changes how the board decided.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-price"],
        hint: "For each decision, check what your notes say about how it was made.",
        wrong: {
          "r-lease": "That is the line you found in your notes. Look for a second one.",
          "r-interests": "Your notes say that: none declared.",
          "r-next": "Your notes say that: Tuesday 9 February.",
        },
      },
      found: "Found it: 4 for and 1 against, not unanimous.",
      missed: "It was item 3: your notes say 4 for and 1 against.",
      why: "Your notes say 4 for and 1 against, and the senior independent director, who voted against, asked for that to be minuted. \"Unanimously\" wipes out a vote a director asked to have recorded. The minutes say how the board decided.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get minutes that match your notes?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it more formal, in the board's usual style for signed minutes.", why: "More formal keeps the same mistakes. Name what to fix." },
          { text: "Lease: subject to the survey. Add item 4. Vote: 4 for, 1 against.", right: true, why: "Now the lease keeps its condition, every item has a minute, and the vote is as it happened. Everything else stays as it was." },
          { text: "Drop the vote count: minutes record decisions only.", why: "A director asked for the vote to be minuted. It goes in." },
        ],
      },
      follow: {
        you: "Lease: subject to the survey. Add item 4. Vote: 4 for, 1 against.",
        reply: [DRAFT.present, DRAFT.interests, FIXED_LEASE, FIXED_PRICE, FIXED_SAFETY, DRAFT.closed, DRAFT.next],
      },
    },
    {
      id: "next",
      label: "What happens next",
      title: "Before the draft goes any further.",
      task: "What happens to the draft minutes now?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send them to the board now: the AI has fixed them.", why: "A draft is not checked until you have read every line of it." },
          { text: "I check them, the chair reviews, the board approves.", right: true, why: "Read the new draft against your notes and the agenda, line by line. Then, usually, the chair reviews it, the board approves the minutes at its next meeting, and the chair signs them. Your company's own rules come first." },
          { text: "The chair signs them today, before the board sees.", why: "Usually the board approves the minutes at its next meeting before the chair signs them. Your company's own rules come first." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_315: ModuleManifest = {
  n: 315,
  slug: "minutes-a-board-can-sign",
  title: "Minutes a board can sign",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Turn your notes into draft minutes a board can approve and its chair can sign, checked against your notes and the agenda.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no company of this name. */
  sim: { company: "Quellmoor Foods Ltd", recents: ["Board pack index", "Room booking", "Expenses claim", "Diary for January"] },
  practiseLine: "1 set of draft minutes, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Minutes a board can sign.",
      lead: "Your AI can turn your notes into draft minutes. It can also drop a condition from a decision, leave out an agenda item, and turn a split vote into a unanimous one. Check every line against your notes and the agenda, so the board can approve the minutes and the chair can sign them.",
      note: "By the end you will have checked draft minutes from {{tool}}, and found what would have gone into the record wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that change the record.",
      lead: "Each one reads like tidy minutes.",
      cards: [
        { title: "A condition dropped", tag: "Decisions", tint: "crit", body: "\"Approved, subject to the survey\" becomes \"approved\". The board agreed something narrower than the minutes say." },
        { title: "An item missing", tag: "Agenda", tint: "warn", body: "A short item gets no minute, and what was said and who acts on it vanish." },
        { title: "A vote rewritten", tag: "Votes", tint: "crit", body: "A split vote becomes \"unanimously\", even when a director asked for their vote to be minuted." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what minutes hold",
      heading: "What the minutes hold.",
      lead: "From your notes and the agenda, and nothing else.",
      cards: [
        { title: "Every item", tag: "From the agenda", tint: "ok", body: "Each agenda item gets a minute, even a short one. A closed item is minuted separately, as your company's process says." },
        { title: "Decisions, word for word", tag: "With conditions", tint: "ok", body: "A decision keeps its conditions. \"Subject to\" and \"once\" change what was agreed." },
        { title: "Votes and actions", tag: "From your notes", tint: "warn", body: "If a director asks for their vote to be minuted, it is. Every action keeps the owner and the date your notes give it." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the law",
      heading: "Minutes of directors' meetings: the law.",
      lead: "The Companies Act 2006, for meetings of a company's directors. Charities and academy trusts set up as companies are covered too, and have extra rules. Other charities, councils and maintained schools have their own.",
      cards: [
        { title: "Recorded and kept", tag: "Section 248", tint: "ok", body: "Section 248, \"Minutes of directors' meetings\", reads: \"(1) Every company must cause minutes of all proceedings at meetings of its directors to be recorded. (2) The records must be kept for at least ten years from the date of the meeting.\"", sources: [S248] },
        { title: "Evidence of the meeting", tag: "Section 249(1)", tint: "warn", body: "It reads: \"(1) Minutes recorded in accordance with section 248, if purporting to be authenticated by the chairman of the meeting or by the chairman of the next directors' meeting, are evidence (in Scotland, sufficient evidence) of the proceedings at the meeting.\"", sources: [S249] },
        { title: "How the chair authenticates", tag: "Usually, a signature", tint: "ok", body: "The usual way is for the chair to sign the minutes once the board has approved them. Your company's own rules come first." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · AI notes",
      heading: "AI notes are not the minutes.",
      lead: "Our advice, for any meeting tool. A transcript or an AI summary helps you write; the minutes are what the board approves.",
      cards: [
        { title: "Your company's account", tag: "Never personal", tint: "crit", body: "Board notes go only in the tool your company gave you, as it allows. Never a personal account." },
        { title: "Tell people first", tag: "Before it starts", tint: "warn", body: "If a tool will record or transcribe, everyone is told before the meeting, as your company's rules say." },
        { title: "Closed items stay out", tag: "Your company's process", tint: "warn", body: "Closed items, such as staff pay, legal advice or discipline, stay out of the tool. They are minuted as your company's process says." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Meeting notes in your tool.",
      lead: "What each maker's own pages say about notes and recaps. Tap another tool to compare.",
      topics: ["meetings"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your notes into draft minutes, item by item, in the board's layout." },
        { title: "Never trust it with", tint: "crit", body: "A decision's conditions. Which items count. How anyone voted. Closed items." },
        { title: "Who signs it off", tint: "I", body: "You check it against your notes and the agenda. Usually, the chair reviews it, the board approves it, and the chair signs." },
      ],
      note: "Keep this card. The test is the same every time: is every item here, and does every decision say what the board decided?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "After the meeting, a director emails you: please minute the new van contract as agreed. Your notes say: deferred to the next meeting.",
          stem: "What goes in the draft?",
          options: ["Agreed, as the director asks.", "Deferred, as your notes say.", "Leave the item out of it."],
          answer: 1,
          why: "Minutes record what the board decided. If a director thinks the draft is wrong, the board decides when it approves the minutes at its next meeting.",
        },
        {
          kind: "choose",
          scenario: "Item 7 was a closed session on a staff disciplinary case. You have typed notes on it.",
          stem: "What do you do with those notes?",
          options: ["Minute it as your company's process says.", "Paste them in with the rest of the notes.", "Ask the AI to remove the names first."],
          answer: 0,
          why: "Closed items stay out of the tool. They are minuted separately, as your company's process says.",
        },
        {
          kind: "choose",
          scenario: "The tool's transcript says the audit report is due on 14 March. Your notes say 4 March.",
          stem: "What do you do?",
          options: ["Use the transcript: it is word for word.", "Use your notes: you were in the room.", "Check with whoever gave the date."],
          answer: 2,
          why: "When two records differ, ask the person who gave the date, or the chair, before the draft goes any further.",
        },
        {
          kind: "choose",
          scenario: "The draft adds \"after careful consideration of all the risks\". Nobody said that.",
          stem: "What do you do?",
          options: ["Keep it: boards always consider risk.", "Take it out; minute what was said.", "Soften it to \"after some discussion\"."],
          answer: 1,
          why: "Minutes record what was decided, and the main points of the discussion, and nothing the AI added.",
        },
        {
          kind: "choose",
          scenario: "Your notes say: \"Fire doors: three quotes by 31 March, the finance director.\" The draft says: \"Quotes for fire doors to be obtained.\"",
          stem: "What do you do?",
          options: ["Fine: everyone knows who does it.", "Put back the owner and the date.", "Ask the AI who it thinks it is."],
          answer: 1,
          why: "Every action keeps the owner and the date your notes give it.",
        },
      ],
    },
  },
};
