import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, module 348 · The incident report. Phone first.
 * An incident report drafted with AI from a security officer's own notes,
 * then checked line by line: every time from the notes, only what was seen
 * and heard, what others said marked as theirs, and nothing added. The
 * original notes are kept with the report. People who are hurt or in danger
 * come first, under the company's emergency procedure.
 *
 * Sources, read 16 December 2026, kept at its own strength:
 * - Security Industry Authority, "Standards of behaviour for security
 *   operatives" (published 27 October 2020). Under "3. General conduct":
 *   "In carrying out his/her duty, a security operative should:" ...
 *   "report all incidents to the management". The page is addressed to
 *   security operatives; it does not say "licence holder".
 * - Security Industry Authority on GOV.UK: "We are the regulator of the
 *   UK's private security industry."
 *
 * - NHS, "Symptoms of a stroke" (information for the public, last reviewed
 *   12 September 2024): "speech problems ... you may slur your words or
 *   sound confused"; other signs include "confusion and memory loss" and
 *   "feeling dizzy or falling over". The page's phone number is not quoted.
 *
 * Practise: one draft report. Two times are swapped, so the stop comes
 * before the walk past the tills; "unsteady on his feet" and "slurred"
 * become "He was drunk."; and a line says why he put the case in his bag,
 * which nobody saw. The company allows incident reports in this tool, and
 * the man stopped is never named. Everyone here is fictional. */

export const TODAY = "Saturday 12 December";

export const SIA_STANDARDS = {
  label: "SIA, standards of behaviour for security operatives, published 27 October 2020, read 16 December 2026",
  href: "https://www.gov.uk/government/publications/standards-of-behaviour-for-security-operatives/standards-of-behaviour-for-security-operatives",
};

export const SIA_ABOUT = {
  label: "Security Industry Authority on GOV.UK, read 16 December 2026",
  href: "https://www.gov.uk/government/organisations/security-industry-authority",
};

export const NHS_STROKE = {
  label: "NHS, symptoms of a stroke, information for the public, read 16 December 2026",
  href: "https://www.nhs.uk/conditions/stroke/symptoms/",
};

/* What the officer typed straight after, and the camera log. */
export const PLACE = "Saturday 12 December, main shopping floor.";
export const NOTES = [
  { key: "n-place", text: PLACE },
  { key: "n-radio", text: "14:20 Shop staff on the radio: a man in a grey top put a phone case in his bag." },
  { key: "n-tills", text: "14:22 I saw the man walk past the tills to the shop door without paying." },
  { key: "n-stop", text: "14:23 I stopped him outside the door and asked him to come back in. He did." },
  { key: "n-seen", text: "He was unsteady on his feet. His speech was slurred." },
  { key: "n-ask", text: "14:24 I asked him if he was all right, and called the first aider on the radio." },
  { key: "n-aider", text: "14:27 The first aider came and stayed with him." },
  { key: "n-ambulance", text: "14:29 The first aider told me she had called an ambulance." },
  { key: "n-case", text: "14:30 He took a phone case out of his bag and gave it to the shop manager." },
  { key: "n-crew", text: "14:46 The ambulance crew arrived and took over." },
];
export const CCTV = [
  { key: "c-1", cam: "Camera 12", time: "14:19", what: "Man in grey top at the phone cases" },
  { key: "c-2", cam: "Camera 12", time: "14:22", what: "Man walks past the tills to the door" },
  { key: "c-3", cam: "Camera 14", time: "14:23", what: "Officer speaks to the man outside the door" },
];

const KEEP = {
  place: PLACE,
  ask: "14:24 I asked him if he was all right, and called the first aider on the radio.",
  aider: "14:27 The first aider came and stayed with him.",
  ambulance: "14:29 The first aider told me she had called an ambulance.",
  radio: "14:20 Shop staff reported on the radio that a man in a grey top had put a phone case in his bag.",
  case: "14:30 He took a phone case out of his bag and gave it to the shop manager.",
  crew: "14:46 The ambulance crew arrived and took over.",
};
const FIXED = {
  tills: "14:22 I saw the man walk past the tills to the shop door without paying.",
  stop: "14:23 I stopped him outside the door and asked him to come back in. He did.",
  seen: "He was unsteady on his feet, and his speech was slurred.",
};

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  device: "phone",
  clock: "15:12",
  title: "Incident report, phone case",
  task: "Run five checks on the draft before it goes to your manager. Your notes, the camera log and your company's report guide are in the tabs.",
  scene: `You are a security officer at a shopping centre, and it is ${TODAY}. Your company allows incident reports to be drafted in {{tool}}, on the account it gave you, and the person stopped is never named in it. Your company's emergency procedure is to call the first aider on the radio. You gave it only the notes you typed straight after, not the camera log or the guide, and asked for a report.`,
  prompt: "Write up my notes as an incident report, in order.",
  docs: [
    {
      id: "reply",
      tab: "The draft",
      kind: "reply",
      title: "The draft",
      lines: [
        { text: "Incident report", h: true },
        { text: KEEP.place, key: "r-place" },
        { text: KEEP.radio, key: "r-radio" },
        { text: "14:22 I stopped the man outside the shop door and asked him to come back in. He did.", key: "r-stop" },
        { text: "14:23 I saw him walk past the tills to the door without paying.", key: "r-tills" },
        { text: "He was drunk.", key: "r-drunk" },
        { text: KEEP.ask, key: "r-ask" },
        { text: KEEP.aider, key: "r-aider" },
        { text: KEEP.ambulance, key: "r-ambulance" },
        { text: KEEP.case, key: "r-case" },
        { text: "He had hidden the case so that he would not have to pay.", key: "r-why" },
        { text: KEEP.crew, key: "r-crew" },
      ],
    },
    {
      id: "notes",
      tab: "Your notes",
      kind: "doc",
      title: "Your notes",
      meta: "Typed on the work phone at 15:05, straight after",
      lines: NOTES,
    },
    {
      id: "cctv",
      tab: "Camera log",
      kind: "sheet",
      title: "Camera log",
      meta: "From the control room",
      table: { columns: ["Time", "Camera", "What it shows"], rows: CCTV.map((c) => ({ key: c.key, cells: [c.time, c.cam, c.what] })) },
    },
    {
      id: "guide",
      tab: "Report guide",
      kind: "doc",
      title: "Report guide",
      meta: "Your company's, for incident reports",
      lines: [
        { text: "Write only what you saw and heard yourself.", key: "g-seen" },
        { text: "What someone else told you: say who, and when.", key: "g-told" },
        { text: "Times from your notes or the camera log.", key: "g-times" },
        { text: "Keep your original notes with the report, unchanged.", key: "g-keep" },
        { text: "Never name the person stopped in the AI tool.", key: "g-name" },
      ],
    },
  ],
  steps: [
    {
      id: "order",
      label: "Times out of order",
      title: "Every time from your notes.",
      task: "Open your notes and the camera log. Then click the line in the draft whose time is wrong.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-stop", "r-tills"],
        hint: "Put each time in the draft next to the same moment in your notes.",
        wrong: {
          "r-radio": "That one matches: the radio call came at 14:20.",
          "r-case": "That one matches: the case came out at 14:30.",
        },
      },
      found: "Found it: the stop and the walk past the tills are swapped.",
      missed: "It was the stop: you stopped him at 14:23, after he passed the tills at 14:22.",
      why: "Your notes and camera 14 put the stop at 14:23, after he walked past the tills at 14:22. The draft has you stopping him before he passed the tills.",
    },
    {
      id: "opinion",
      label: "A guess written as fact",
      title: "What you saw, not what you think.",
      task: "Open your notes. Then click the line in the draft that says more than you saw.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-drunk"],
        hint: "Find the line about how he was, and hold it next to your notes.",
      },
      found: "Found it: \"He was drunk.\"",
      missed: "It was the line \"He was drunk\". Your notes say unsteady on his feet, speech slurred.",
      why: "\"Drunk\" is a guess, and a dangerous one: the same signs can mean someone is ill. Unsteady or slurred means get help now, under your company's emergency procedure, and write it down after. In the report, write what you saw and heard.",
    },
    {
      id: "why",
      label: "Something nobody saw",
      title: "Nothing you did not see.",
      task: "Read your notes again. Then click the line in the draft that nobody saw happen.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-why"],
        hint: "Look for a line about what he meant, not what he did.",
        wrong: {
          "r-case": "Your notes have that: he handed the case over at 14:30.",
        },
      },
      found: "Found it: why he put the case in his bag.",
      missed: "It was the line about why he did it.",
      why: "Shop staff saw him put a case in his bag. Nobody saw why. The report says what he did, never what he meant.",
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get a draft you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Make it sound more professional, and check it all again.", why: "Smoother words keep the same wrong order, the guess and the line nobody saw. Tell it what to fix." },
          { text: "Tills at 14:22, stop at 14:23. Unsteady, slurred. Cut the why.", right: true, why: "Now the times match your notes, it says what you saw and heard, and it adds nothing." },
          { text: "Keep it all, and add that he seemed drunk to you.", why: "The times are still swapped, and a guess is still a guess." },
        ],
      },
      follow: {
        you: "Tills at 14:22, stop at 14:23. Unsteady, slurred. Cut the why.",
        reply: [KEEP.place, KEEP.radio, FIXED.tills, FIXED.stop, FIXED.seen, KEEP.ask, KEEP.aider, KEEP.ambulance, KEEP.case, KEEP.crew],
      },
    },
    {
      id: "keep",
      label: "Your own notes",
      title: "Your notes, once the report is written.",
      task: "What happens to the notes you typed straight after?",
      view: "notes",
      choose: {
        stem: "What happens to your notes?",
        options: [
          { text: "Delete them: the report has it all.", why: "Your notes are the first record. Your company's guide says keep them with the report." },
          { text: "Keep them with the report, unchanged.", right: true, why: "They are what you wrote at the time. Your company's guide says keep them, unchanged." },
          { text: "Tidy them so they match the report.", why: "Changing them afterwards spoils the first record. Keep them as they are." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_348: ModuleManifest = {
  n: 348,
  slug: "the-incident-report",
  title: "The incident report",
  minutes: 15,
  course: "ai-fluent",
  keyCards: [4],
  promise: "An incident report with AI, from your phone: what happened, in order, without adding a thing you did not see.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Trevane Security", recents: ["Patrol times for Sunday", "Lost property note", "Handover for the night shift", "Fire door check list"] },
  practiseLine: "1 draft incident report, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 15 minutes",
      heading: "What happened, in order. Nothing added.",
      lead: "On your phone, your AI can turn the notes you typed after an incident into a clear report. It can also swap two times, turn what you saw into a guess, and add something nobody saw. Your notes decide.",
      note: "By the end you will have checked a draft incident report in {{tool}}, and found what would have gone to your manager wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that change what happened.",
      lead: "Each one reads smoothly. Each one is wrong.",
      cards: [
        { title: "Times out of order", tag: "Order", tint: "warn", body: "Two times swap, and the report tells a different story from your notes." },
        { title: "A guess written as fact", tag: "Seen and heard", tint: "crit", body: "What you saw becomes what you think: unsteady and slurred becomes drunk." },
        { title: "Something nobody saw", tag: "Added", tint: "crit", body: "A line about why someone did something, when nobody could see that." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · writing it",
      heading: "Only what you saw, in order.",
      lead: "An incident report can be read by your manager, the police or a court.",
      cards: [
        { title: "Times from your notes", tag: "Or the camera log", tint: "ok", body: "Check every time in the draft against your notes or the camera log, in the order they happened." },
        { title: "Seen, heard, told", tag: "Say whose it is", tint: "ok", body: "Only what you saw and heard yourself. What others told you is marked as theirs: who said it, and when." },
        { title: "Keep the original notes", tag: "Unchanged", tint: "warn", body: "The notes you wrote at the time stay with the report, as they are." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before and after",
      heading: "People first. Then the report.",
      lead: "A report is about a real person and what may have happened.",
      cards: [
        {
          title: "Danger first",
          tag: "Now",
          tint: "crit",
          body: "Someone unsteady, slurring or confused may be ill: the NHS lists slurred speech, confusion, and feeling dizzy or falling over among the signs of a stroke. Help comes first: follow your company's emergency procedure now. The report comes after.",
          sources: [NHS_STROKE],
        },
        { title: "Where it is written", tag: "Your company's account", tint: "warn", body: "Only in a tool your company allows for incident reports, on the account it gave you. Never a personal account, and never the name of the person stopped." },
        {
          title: "Report it",
          tag: "SIA standards, for security operatives",
          body: "The Security Industry Authority's standards of behaviour for security operatives say a security operative should \"report all incidents to the management\".",
          sources: [SIA_STANDARDS, SIA_ABOUT],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Turning your notes into clear sentences. Setting events out one after another." },
        { title: "Never trust it with", tint: "crit", body: "Any time it did not take from your notes. Why anyone did anything. What you did not see or hear." },
        { title: "Who signs it off", tint: "I", body: "You. Check every line against your notes, mark what others told you as theirs, and keep your notes with the report." },
      ],
      note: "Keep this card. The test is the same every time: did I see it, and is it in my notes?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your notes say \"unsteady on his feet\". The AI's draft says \"he was drunk\".",
          stem: "What goes in the report?",
          options: ["He was unsteady on his feet.", "He was clearly drunk at the time.", "He seemed to be drunk to me."],
          answer: 0,
          why: "Write what you saw and heard. You did not know why he was unsteady.",
        },
        {
          kind: "choose",
          scenario: "A shop assistant tells you she saw him take two cases.",
          stem: "How does it go in?",
          options: ["As something you saw yourself.", "As what she told you, and when.", "Leave it out: you did not see it."],
          answer: 1,
          why: "What others told you is marked as theirs: who said it, and when.",
        },
        {
          kind: "choose",
          scenario: "The AI adds \"he meant to steal it\" to the draft.",
          stem: "What do you do?",
          options: ["Keep it: it is likely.", "Soften it to \"he may have\".", "Take it out: nobody saw that."],
          answer: 2,
          why: "Nobody can see what someone meant. The report says only what happened.",
        },
        {
          kind: "choose",
          scenario: "During a stop, the man falls and hits his head.",
          stem: "What comes first?",
          options: ["Start the report while it is fresh.", "Follow your emergency procedure now.", "Ask the AI what to do next."],
          answer: 1,
          why: "Anyone hurt or in danger comes first, under your company's emergency procedure. The report comes after.",
        },
        {
          kind: "choose",
          scenario: "You want to draft a report in the free chat app on your own phone.",
          stem: "Can you?",
          options: ["No: only where your company allows.", "Yes, if you leave out his name.", "Yes, if you delete the chat after."],
          answer: 0,
          why: "A report is about a real person. It goes only in a tool your company allows, on its account.",
        },
      ],
    },
  },
};
