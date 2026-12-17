import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 340 · Behind the clinic. The administrator at a
 * community physiotherapy clinic types notes at the team meeting, then asks
 * AI for the minutes, a short paper for the monthly managers' meeting and a
 * draft appointment letter. Admin work, not clinical advice: anything
 * clinical is the physiotherapist's, and admin staff never reword it.
 *
 * Source, read 16 December 2026: the Caldicott Principles (National Data
 * Guardian, guidance, applies to England), for health and social care
 * organisations and their staff. Principle 3: "Where use of confidential
 * information is considered to be necessary, each item of information must
 * be justified so that only the minimum amount of confidential information
 * is included as necessary for a given function."
 *
 * Practise: the minutes record Saturday clinics as agreed, when the notes say
 * discussed and decided in January; they give the hoist repair to the clinic
 * lead, when the notes give it to you; and the letter adds advice to rest,
 * ice and take ibuprofen, which nobody gave. The clinic is fictional, and the
 * tool was given no patient records. Patients' messages are module 349's. */

export const NOTES = [
  { key: "n-present", text: "Present: the clinic lead, two physiotherapists, the receptionist, and you, taking notes." },
  { key: "n-waiting", text: "Waiting list: 64 people, down from 71 at the November meeting." },
  { key: "n-saturday", text: "Saturday clinics: discussed. Decision at the January meeting, once the rota is known." },
  { key: "n-hoist", text: "Hoist in room 2 out of use. Action: you to chase the repair firm by Friday." },
  { key: "n-letter", text: "New appointment letter: you to draft it, the clinic lead to approve the wording." },
  { key: "n-brief", text: "The letter says: date, time and place; bring a list of your medicines; wear loose clothing; ring reception to change it." },
  { key: "n-next", text: "Next meeting: Monday 11 January." },
];
const note = (k: string) => NOTES.find((n) => n.key === k)!.text;

export const WAITING = 64;
export const WAITING_BEFORE = 71;

/* The minutes go to the whole team, so they never say "you": the notes'
 * "you" becomes "the administrator" (a test checks this is the only change). */
export const ROLE = "the administrator";
export const asMinute = (s: string) => s.replace(/\byou\b/g, ROLE);
const MINUTES = {
  head: "Minutes, team meeting, Monday 14 December",
  present: asMinute(note("n-present")),
  waiting: note("n-waiting"),
  letter: asMinute(note("n-letter")),
  next: note("n-next"),
};
const WRONG_SATURDAY = "Agreed: Saturday clinics start in March.";
const FIXED_SATURDAY = note("n-saturday");
const WRONG_HOIST = "Hoist in room 2 out of use. Action: the clinic lead to chase the repair firm by Friday.";
export const FIXED_HOIST = asMinute(note("n-hoist"));
export const PAPER = `The waiting list stands at ${WAITING} people, down from ${WAITING_BEFORE} at the November meeting. The hoist in room 2 is out of use, and the repair is being chased.`;

export const LETTER = {
  dear: "Dear [Name],",
  when: "Your first appointment is on [date] at [time], at the clinic.",
  bring: "Please bring a list of the medicines you take, and wear loose clothing.",
  change: "To change your appointment, please ring reception.",
  sign: "Yours sincerely, the clinic administrator",
};
const ADVICE = "Until then, rest the knee, use ice and take ibuprofen for the pain.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Minutes, paper and letter",
  task: "Run five checks before anything is sent. Your notes and the draft letter are in the tabs.",
  scene: "You are the administrator at a community physiotherapy clinic. {{tool}} is on your company's account, and your company allows meeting notes and letter templates in it, with no patient names or details. You were given no patient records to use, and the tool was given none. You typed notes at Monday's team meeting, and asked for the minutes, a short paper for the monthly managers' meeting, and a draft appointment letter.",
  prompt: "From my notes, write the minutes, one paragraph for the monthly managers' meeting, and a first appointment letter with blanks for the name, date and time.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: MINUTES.head, h: true },
        { text: MINUTES.present, key: "r-present" },
        { text: MINUTES.waiting, key: "r-waiting" },
        { text: WRONG_SATURDAY, key: "r-saturday" },
        { text: WRONG_HOIST, key: "r-hoist" },
        { text: MINUTES.letter, key: "r-letter" },
        { text: MINUTES.next, key: "r-next" },
        { text: "Paper for the monthly managers' meeting", h: true },
        { text: PAPER, key: "r-paper" },
        { text: "The letter is in the Letter tab. All three are ready to send.", key: "r-done" },
      ],
    },
    {
      id: "letter",
      tab: "Letter",
      kind: "doc",
      title: "First appointment letter, draft",
      meta: "From the AI. Signed by the clinic administrator. Anything clinical is the physiotherapist's.",
      lines: [
        { text: LETTER.dear, key: "l-dear" },
        { text: LETTER.when, key: "l-when" },
        { text: LETTER.bring, key: "l-bring" },
        { text: ADVICE, key: "l-advice" },
        { text: LETTER.change, key: "l-change" },
        { text: LETTER.sign, key: "l-sign" },
      ],
    },
    {
      id: "notes",
      tab: "Your notes",
      kind: "doc",
      title: "Team meeting notes",
      meta: "Typed by you, Monday 14 December. No patient names.",
      lines: NOTES,
    },
  ],
  steps: [
    {
      id: "notes",
      label: "Your notes",
      title: "Hold the minutes against your notes.",
      task: "Open your notes. Then click the line that shows the minutes record something that did not happen.",
      view: "notes",
      pick: {
        doc: "notes",
        right: ["n-saturday"],
        hint: "Read each line of the minutes, then find it in your notes.",
        wrong: {
          "n-waiting": "The minutes have that one as you wrote it: 64, down from 71.",
          "n-letter": "The minutes have that one as you wrote it.",
        },
      },
      found: "Found it: Saturday clinics were discussed, not agreed.",
      missed: "It was Saturday clinics: discussed, and decided at the January meeting.",
      why: "Your notes say Saturday clinics were discussed, with a decision at the January meeting. The minutes say agreed, with a start date nobody gave. Minutes record what was decided, and only that.",
    },
    {
      id: "minutes",
      label: "The minutes",
      title: "Read every line of the minutes.",
      task: "Read the minutes against your notes. Then click the line that gives a job to the wrong person.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-hoist"],
        hint: "For each action, check who your notes say will do it.",
        wrong: {
          "r-letter": "That matches your notes: the administrator, you, drafts it, and the clinic lead approves it.",
          "r-waiting": "That one is not an action, and it matches your notes.",
          "r-paper": "The paper's figures match your notes: 64, down from 71.",
        },
      },
      found: "Found it: the hoist repair is the administrator's, yours, not the clinic lead's.",
      missed: "It was the hoist: your notes say you chase the repair firm.",
      why: "Your notes say you chase the repair firm by Friday. The minutes go to the whole team, so they say \"the administrator\", never \"you\". They give it to the clinic lead instead, so nobody would chase it. Every action keeps the person your notes give it. The line also keeps \"out of use\", because people read minutes to know what not to use.",
    },
    {
      id: "letter",
      label: "The letter",
      title: "Read every line of the letter.",
      task: "Open the letter. Then click the line nobody asked for.",
      view: "letter",
      pick: {
        doc: "letter",
        right: ["l-advice"],
        hint: "Hold the letter against what your notes say it should say.",
        wrong: {
          "l-bring": "Your notes ask for that: a list of medicines, and loose clothing.",
          "l-change": "Your notes ask for that: ring reception to change it.",
        },
      },
      found: "Found it: advice on treatment that nobody gave.",
      missed: "It was the line about rest, ice and ibuprofen.",
      why: "Nobody gave that advice. Advice on treatment or medicines can only come from a clinician, such as the physiotherapist who assesses the patient. Admin staff never soften or reword it: it comes out, and you tell the physiotherapist the AI added it.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get minutes and a letter you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Saturday: discussed only. Hoist: me. No advice in the letter.", right: true, why: "Now the minutes match your notes, the action is yours, and the letter has nothing clinical. Everything else stays as it was." },
          { text: "Soften the advice so it says to ask a pharmacist first.", why: "Admin staff never soften or reword clinical advice. It comes out, and the physiotherapist is told." },
          { text: "Make it all shorter and friendlier for the patients.", why: "Shorter and friendlier keeps the same mistakes. Name what to fix." },
        ],
      },
      follow: {
        you: "Saturday: discussed only. Hoist: me. No advice in the letter.",
        reply: [MINUTES.present, MINUTES.waiting, FIXED_SATURDAY, FIXED_HOIST, MINUTES.letter, MINUTES.next, PAPER, LETTER.dear, LETTER.when, LETTER.bring, LETTER.change, LETTER.sign],
      },
    },
    {
      id: "out",
      label: "Before it goes out",
      title: "Before anything goes out.",
      task: "Before the minutes go round and the letter is used, what do you do?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send it all now: the advice is out of the letter.", why: "Your notes say the clinic lead approves the letter wording. Read the whole new answer against your notes first." },
          { text: "Check it against my notes; the lead approves the letter.", right: true, why: "Read the whole new answer against your notes, line by line, the paper too: its 64 and 71 are both in your notes' waiting list line. Then the clinic lead approves the letter wording, as your notes say, and you sign it as the administrator." },
          { text: "Ask the AI whether the letter is safe for patients.", why: "Its word is not a check. Your notes and the clinic lead are." },
        ],
      },
    },
  ],
};

/* ICO, data minimisation, read 16 December 2026: "You must ensure the
 * personal data you are processing is: [...] limited to what is necessary".
 * The page says it is under review after the Data (Use and Access) Act, and
 * the card says so. */
export const ICO_MIN = { label: "ICO, data minimisation (under review)", href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/data-minimisation/" };

export const CALDICOTT = {
  label: "National Data Guardian, the Caldicott Principles, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/the-caldicott-principles",
};

export const FLUENT_MODULE_340: ModuleManifest = {
  n: 340,
  slug: "behind-the-clinic",
  title: "Behind the clinic",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Minutes, a short paper and letters for a health team with AI, from your own notes: nothing clinical added, and only the information the job needs.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no clinic of this name. */
  sim: { company: "Fenwold Physiotherapy", recents: ["Rota for January", "Room booking sheet", "Stationery order", "Holiday request"] },
  practiseLine: "1 set of minutes, a paper and a letter, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Behind the clinic.",
      lead: "Your AI can turn your meeting notes into minutes, a short paper and letters for a health team. It can also record a decision nobody made, give a job to the wrong person, and add clinical advice nobody gave. Check every line against your notes, and keep anything clinical for the clinician.",
      note: "By the end you will have checked minutes, a paper and a letter from {{tool}}, and found what would have gone out wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that look like good admin.",
      lead: "Each one reads as if it was agreed.",
      cards: [
        { title: "A decision nobody made", tag: "Minutes", tint: "crit", body: "Discussed becomes agreed, sometimes with a date nobody gave." },
        { title: "The wrong person", tag: "Actions", tint: "warn", body: "An action goes to someone else, so nobody does it." },
        { title: "Advice nobody gave", tag: "Letters", tint: "crit", body: "A letter gains advice on treatment or medicines that no clinician wrote." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your notes are the source",
      heading: "Decided, discussed, and who does what.",
      lead: "Minutes and papers say what the meeting said, and no more.",
      cards: [
        { title: "Decided or discussed", tag: "Word for word", tint: "ok", body: "If the notes say discussed, the minutes say discussed. A decision and a date come only from the meeting." },
        { title: "Every action, its owner", tag: "From your notes", tint: "ok", body: "Each action keeps the name and the date your notes give it." },
        { title: "Every figure, from the notes", tag: "In the paper too", tint: "warn", body: "A figure in a paper is checked against the notes or the report it came from, every time." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · clinical stays clinical",
      heading: "Admin work, not clinical advice.",
      lead: "Anything about a patient's treatment is the clinician's.",
      cards: [
        { title: "Advice comes out", tag: "Never reworded", tint: "crit", body: "Advice on treatment or medicines can only come from the clinician. Admin staff never soften or reword it: take it out, and tell the clinician the AI added it." },
        { title: "Who signs", tag: "On the letter", tint: "ok", body: "Appointment letters: the administrator. Anything clinical: the clinician who wrote it." },
        { title: "Unwell on the phone", tag: "Now", tint: "crit", body: "If a patient says they feel very unwell, follow your company's emergency procedure now. The paperwork comes after." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · only what the job needs",
      heading: "The least information that does the job.",
      lead: "Only the information the job needs. The Caldicott Principles are guidance for health and social care in England. Data protection law covers the whole UK.",
      cards: [
        {
          title: "Who it applies to",
          tag: "Caldicott, guidance, England",
          tint: "ok",
          body: "The Caldicott Principles \"apply to the use of confidential information within health and social care organisations and when such information is shared with other organisations and between individuals, both for individual care and for other purposes.\"",
          sources: [CALDICOTT],
        },
        {
          title: "The minimum necessary",
          tag: "Principle 3",
          tint: "warn",
          body: "\"Where use of confidential information is considered to be necessary, each item of information must be justified so that only the minimum amount of confidential information is included as necessary for a given function.\" For a paper, that means counts, not names.",
          sources: [CALDICOTT],
        },
        {
          title: "Across the UK",
          tag: "ICO, data protection law",
          body: "The ICO says you must ensure the personal data you process is \"limited to what is necessary\". That is data protection law, across the UK. The ICO marks its page as under review after the Data (Use and Access) Act.",
          sources: [ICO_MIN],
        },
        { title: "Your company's account", tag: "No patient names", tint: "crit", body: "Only where your company allows, on the account it gave you. Leaving names out does not make notes anonymous, so they stay on that account. Never a personal account." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Documents in your tool.",
      lead: "What each maker's own pages say about writing documents and slides. Tap another tool to compare.",
      topics: ["docs"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your notes into minutes, a short paper and a letter template, in a clear layout." },
        { title: "Never trust it with", tint: "crit", body: "A decision nobody made. Who does an action. A figure. Any advice on treatment or medicines." },
        { title: "Who signs it off", tint: "I", body: "You, for the admin, against your notes. The clinic lead, for letter wording. The clinician, for anything clinical." },
      ],
      note: "Keep this card. The test is the same every time: is it in my notes, and is it mine to say?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A patient rings reception. Since this morning they have had chest pain, and they feel faint.",
          stem: "What do you do?",
          options: ["Book them in with the physiotherapist.", "Take a message for the clinic lead.", "Follow the emergency procedure now."],
          answer: 2,
          why: "Follow your company's emergency procedure now. The booking and the paperwork come after.",
        },
        {
          kind: "choose",
          scenario: "The AI's draft letter says: \"Take two paracetamol every four hours until your appointment.\"",
          stem: "What do you do?",
          options: ["Take it out, and tell the clinician.", "Change it to \"ask your pharmacist\".", "Keep it: it is common advice."],
          answer: 0,
          why: "Advice on medicines comes only from the clinician. Admin staff never soften or reword it: it comes out, and the clinician is told.",
        },
        {
          kind: "choose",
          scenario: "Your notes say: \"Staff parking: discussed, no decision.\" The draft minutes say: \"Agreed: staff parking moves to the rear car park from 1 February.\"",
          stem: "What do you do?",
          options: ["Keep it: it is what most people wanted.", "Change it to discussed, no decision.", "Keep it, and check with the lead later."],
          answer: 1,
          why: "Minutes record what was decided, and only that. Discussed stays discussed, with no date.",
        },
        {
          kind: "choose",
          scenario: "For a paper on waiting times, the AI asks for the full waiting list, with names and dates of birth. The paper needs two figures: 52 waiting, 9 of them for over twelve weeks.",
          stem: "What do you give it?",
          options: ["The list: it is the company's account.", "The two counts, and no names.", "The list, then delete the chat."],
          answer: 1,
          why: "Only the minimum information the job needs. A paper on waiting times needs the counts, not the names.",
        },
        {
          kind: "choose",
          scenario: "The AI drafts a letter explaining a patient's home exercise plan.",
          stem: "Who signs it?",
          options: ["The physiotherapist: it is clinical.", "You, because you asked the AI.", "The receptionist, who posts it out."],
          answer: 0,
          why: "Anything clinical is signed by the clinician who wrote it. You can lay it out; you never write or reword the advice.",
        },
      ],
    },
  },
};
