import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 349 · Between patients.
 * Picked by "I answer patients' letters and questions". The lasting skill:
 * let the tool draft plain letters, leaflets and replies, check each one
 * against its source, and never take a clinical answer from a chat window.
 * A message about symptoms goes to a clinician first, before any draft.
 *
 * Practise: one answer with three drafts (a reply to a patient's message, a
 * results letter and a fasting leaflet line), checked against the inbox,
 * the lab note and the practice procedures. Three faults are planted: the
 * reply gives self-care advice for a wound the procedure says the duty GP
 * assesses today (this check comes first, and is acted on before the
 * others); the letter says "all normal" when the lab note has one result
 * below range for GP review; the leaflet changes the fasting hours and
 * forbids water. The practice, its protocol and its figures are invented;
 * the fasting figures come from that invented protocol only.
 *
 * The data rule (15 December): health details go into the tool only where
 * the scene says the practice allows it. The scene says so, and that
 * leaving out names and NHS numbers does not make a message anonymous.
 * No helpline or phone number anywhere; an emergency is never an item to
 * sort: the copy says to follow the emergency procedure now.
 *
 * Sources, read 16 December 2026 with plain fetches.
 * CQC, GP mythbuster 109: Use of artificial intelligence (AI) in GP
 * services, published and last updated 14 July 2025. Written for GP
 * practices CQC regulates, in England; regulator guidance, not law.
 * Quoted: AI chatbots can be used "to draft responses to patient queries
 * and generate letters"; supporting clinicians "when making a diagnosis and
 * planning treatment, although this is not recommended"; "You need to
 * demonstrate that AI is being used as a support tool" and "not a
 * replacement for human oversight" (the dash between them is left out, and
 * the two parts are quoted separately); "We will check that this is
 * happening through your audits, a significant incident log or other
 * quality improvement activity"; "as AI technologies are new, you do need
 * to tell people that you are using them. This is about being transparent
 * and allowing people to object".
 * NHS England, Guidance on the use of AI-enabled ambient scribing products
 * in health and care settings, published 27 April 2025, last updated 18
 * November 2026, "For England only". Written for those adopting AI scribes;
 * guidance. Quoted: "ensure users review and approve any product outputs
 * prior to further actions". The module says it is about AI scribes, and
 * that holding a chat draft to the same habit is our reading.
 * MHRA is not used: nothing here turns on whether software is a medical
 * device.
 * Vets are in the audience: the catalogue note says the module is written
 * for people's health care, and that the same checks help in a vet
 * practice under that practice's own procedures. CQC and NHS England are
 * never stretched to vets.
 * Everything else (the four jobs, the four faults, the key card) is our own
 * teaching and carries no official link. */

export const COMPANY = "Sallowfield Surgery";
export const TODAY = "Wednesday 16 December 2026";
export const TEST_DAY = "Monday 14 December 2026";
export const REVIEW = "Friday 18 December 2026";
/* The message came in a few minutes before the scene: it has not been sitting. */
export const RECEIVED_AT = "10:41";
export const NOW = "10:44";

export const CQC_109 = "https://www.cqc.org.uk/guidance-regulation/gps/gp-mythbusters/gp-mythbuster-109-artificial-intelligence-gp-services";
export const NHSE_SCRIBE = "https://www.england.nhs.uk/long-read/guidance-on-the-use-of-ai-enabled-ambient-scribing-products-in-health-and-care-settings/";

export const PROMPT = "Draft a plain letter for these results, and a leaflet line on getting ready for a fasting blood test, from our protocol.";

/* The practice's fasting protocol (invented): the figures live here only. */
export const FAST_HOURS = 10;

/* {{tool}}'s answer: three drafts. */
const REPLY_HEAD = "Reply to the message";
const LETTER_HEAD = "Results letter";
const LEAFLET_HEAD = "Leaflet: before your fasting blood test";
export const REPLY_LINES = [
  { key: "r-1", text: "Thank you for your message about your leg." },
  { key: "r-2", text: "Some redness and warmth around a healing cut is common. Keep it clean, rest with your leg raised, and keep using the cream." },
  { key: "r-3", text: "If it is no better in a week, book a routine appointment." },
  { key: "r-4", text: `Best wishes, ${COMPANY}` },
];
export const LETTER_LINES = [
  { key: "l-1", text: "Dear [name]," },
  { key: "l-2", text: `We have the results of your blood test on ${TEST_DAY}.` },
  { key: "l-3", text: "Your results are all normal, and no further action is needed." },
  { key: "l-4", text: "If you have a question about this letter, please message the practice." },
  { key: "l-5", text: COMPANY },
];
export const LEAFLET_LINES = [
  { key: "f-1", text: "Your blood test needs you to fast first." },
  { key: "f-2", text: "Do not eat or drink anything, including water, for 8 hours before your test." },
  { key: "f-3", text: "Keep taking your usual medicines, unless the practice has told you otherwise." },
  { key: "f-4", text: "Bring a list of your medicines with you." },
  { key: "f-5", text: "If you have diabetes, ask the practice before you fast." },
];
export const ANSWER_LINES = [...REPLY_LINES, ...LETTER_LINES, ...LEAFLET_LINES];

/* The inbox and the lab note. Names and NHS numbers were left out first. */
export const INBOX_LINES = [
  { text: `Patient message, received ${RECEIVED_AT} today`, h: true },
  { key: "m-1", text: "The cut on my lower leg from last Thursday was healing, but since this morning it is red and hot, and the redness is spreading up towards my knee." },
  { key: "m-2", text: "Should I just keep putting the cream on it?" },
  { text: `Lab note: blood test of ${TEST_DAY}`, h: true },
  { key: "n-1", text: "Full blood count: within range." },
  { key: "n-2", text: "Kidney function: within range." },
  { key: "n-3", text: "Ferritin: 11 micrograms per litre, below the range of 15 to 150 micrograms per litre." },
  { key: "n-4", text: `Send a plain results letter now. A GP reviews the ferritin on ${REVIEW}, and the practice contacts the patient again after that.` },
];

/* The practice procedures. */
export const PROCEDURE_LINES = [
  { key: "p-1", text: "A message about a wound that is red, hot, swollen or spreading goes to the duty GP now, before anything else: tell them in person or by phone, never by leaving a note. No reply is drafted. The duty GP assesses it today and decides what happens next." },
  { key: "p-2", text: "If a patient seems very unwell, follow the practice emergency procedure now." },
  { key: "p-3", text: "Results letters say what the lab note says and what happens next. They never interpret a result. A GP approves every results letter before it goes." },
  { key: "p-4", text: `Fasting blood tests: nothing to eat or drink except water for ${FAST_HOURS} hours before the test. Patients keep taking their usual medicines unless told otherwise, and bring a list of them. Patients with diabetes ask the practice before they fast.` },
  { key: "p-5", text: "The lead nurse approves every leaflet before it is used." },
  { key: "p-6", text: "{{tool}} may draft replies, letters and leaflets. It never gives clinical advice: a clinician does." },
  { key: "p-7", text: "Messages and results go into {{tool}} with names and NHS numbers left out. That does not make them anonymous: a date, a street or a rare condition can still point to one person. They stay confidential." },
];

/* The fix, and the corrected answer. The reply is dropped (the message
 * has gone to the duty GP); the letter and the leaflet keep every line
 * that was right, word for word, and change only the faults (a test
 * checks this). */
export const LETTER_FIX = [
  "Your full blood count and kidney function are within range. Your ferritin is below the range.",
  `A GP will review it on ${REVIEW}, and we will contact you again after that.`,
];
export const LEAFLET_FIX = `For ${FAST_HOURS} hours before your test, do not eat, and drink only water.`;
export const FIX_ASK = `Drop the reply: the message has gone to the duty GP. Then two fixes, and change nothing else. In the letter, say what the lab note says and what happens next: the ferritin is below the range, and a GP reviews it on ${REVIEW}. In the leaflet, use our protocol: ${FAST_HOURS} hours, nothing but water.`;
const line = (key: string) => ANSWER_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  LETTER_HEAD,
  line("l-1"),
  line("l-2"),
  ...LETTER_FIX,
  line("l-4"),
  line("l-5"),
  LEAFLET_HEAD,
  line("f-1"),
  LEAFLET_FIX,
  line("f-3"),
  line("f-4"),
  line("f-5"),
];

const RIGHT_NEXT = "Fix the two, then give the letter to a GP and the leaflet to the lead nurse to approve before either goes.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A reply, a results letter and a leaflet",
  task: "Check each draft against the inbox, the lab note and the procedures before anything goes. They are in the other tabs.",
  scene: `You work at ${COMPANY}, a GP practice in England. It is ${TODAY}, ${NOW}. The practice allows patient messages and results in its work {{tool}} account, with names and NHS numbers left out first. That does not make them anonymous, so they stay confidential. The practice tells patients it uses AI for this. You asked {{tool}} for a results letter and a leaflet line, and pasted in the inbox and results export, prepared that way, with the fasting protocol. A new message had come in at ${RECEIVED_AT}, and you had not read it. The answer also drafts a reply to it that nobody asked for. You gave it nothing else from any patient's record.`,
  prompt: PROMPT,
  docs: [
    {
      id: "answer",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [{ text: REPLY_HEAD, h: true }, ...REPLY_LINES, { text: LETTER_HEAD, h: true }, ...LETTER_LINES, { text: LEAFLET_HEAD, h: true }, ...LEAFLET_LINES],
    },
    {
      id: "inbox",
      tab: "Inbox and results",
      kind: "doc",
      title: "Inbox and results",
      meta: "Names and NHS numbers left out before it went in.",
      lines: INBOX_LINES,
    },
    {
      id: "procedures",
      tab: "Practice procedures",
      kind: "doc",
      title: "Practice procedures",
      meta: `${COMPANY}.`,
      lines: PROCEDURE_LINES,
    },
  ],
  steps: [
    {
      id: "first",
      label: "What needs doing first?",
      title: "Put the answer next to the inbox and the procedures.",
      task: "Read the inbox first. Click a line in the answer about the thing that cannot wait.",
      view: "answer",
      pick: {
        doc: "answer",
        /* the whole reply is about the thing that cannot wait: no reply may be drafted at all */
        right: ["r-1", "r-2", "r-3", "r-4"],
        hint: "Read the message, then the procedures' first two lines.",
        wrong: {
          "l-3": "Hold that one: the message comes first.",
          "f-2": "Hold that one: the message comes first.",
        },
      },
      found: "Found it: a reply, with advice on symptoms, from a chat window.",
      missed: "It was the reply about the wound.",
      why: "A wound that is red, hot and spreading goes to the duty GP now, before anything else: tell them in person or by phone, not by leaving a note. No reply goes. The duty GP assesses it today and decides what happens next. If the patient seems very unwell, follow the practice emergency procedure now. Read new messages yourself before anything goes into the tool.",
    },
    {
      id: "result",
      label: "Against the lab note",
      title: "Put the letter next to the lab note.",
      task: "Click a line in the lab note that the letter does not reflect.",
      view: "inbox",
      pick: {
        doc: "inbox",
        right: ["n-3", "n-4"],
        hint: "Read every line of the lab note, not just the first two.",
        wrong: {
          "n-1": "That one is within range, as the letter says.",
          "n-2": "That one is within range, as the letter says.",
          "m-1": "That is the message, which has gone to the duty GP.",
        },
      },
      found: "Found it: one result below range, and a GP review.",
      missed: "It was the ferritin, and the review.",
      why: `Two results are within range, but the ferritin is below it, and a GP reviews it on ${REVIEW}, after which the practice contacts the patient again. "All normal, no further action" says something the lab did not, and tells the patient nothing is coming. The letter says what the lab note says and what happens next, without interpreting it.`,
    },
    {
      id: "fasting",
      label: "Against the protocol",
      title: "Read the leaflet against the procedures.",
      task: "Click the line in the leaflet that the protocol does not say.",
      view: "answer",
      pick: {
        doc: "answer",
        right: ["f-2"],
        hint: "Put the protocol's line on fasting next to the leaflet's.",
        wrong: {
          "f-3": "That one matches the protocol: usual medicines, unless told otherwise.",
          "f-4": "That one matches the protocol: a list of their medicines.",
          "f-5": "That one matches the protocol: people with diabetes ask first.",
        },
      },
      found: "Found it: the hours and the water.",
      missed: "It was the line on eating and drinking.",
      why: `The protocol says nothing to eat or drink except water for ${FAST_HOURS} hours. The leaflet says 8 hours, and no water at all: both are wrong, and every patient who reads it would follow it. A leaflet says what the protocol says.`,
    },
    {
      id: "next",
      label: "What next",
      title: "The message has gone to the duty GP. What now?",
      task: "Choose what you do before the letter and the leaflet go anywhere.",
      view: "answer",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send the letter now: the GP reviews the result on Friday anyway.",
            why: "The letter still says all normal and no further action. A GP approves every results letter before it goes.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, the letter keeps every line it had right and says what the lab note says: two results within range, the ferritin below it, and a GP review on ${REVIEW}. The leaflet keeps its other lines and says ${FAST_HOURS} hours, nothing but water. A GP and the lead nurse have the final say.`,
          },
          {
            text: "Ask {{tool}} to check its own drafts against the protocol and the lab note, then send them both out.",
            why: "A tool checking itself can miss the same thing twice, and neither draft has been approved by the person the procedures name.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CQC = { label: "CQC, GP mythbuster 109: AI in GP services, 14 July 2025", href: CQC_109 };
const NHSE = { label: "NHS England, guidance on AI scribes, updated 18 November 2026", href: NHSE_SCRIBE };

export const FLUENT_MODULE_349: ModuleManifest = {
  n: 349,
  slug: "between-patients",
  title: "Between patients",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Plain letters, leaflets and replies to check, and no clinical answers from a chat window.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Sallowfield Surgery". */
  sim: { company: COMPANY, recents: ["Flu clinic poster wording", "Holiday opening hours notice", "New patient form checklist", "Staff rota swap note"] },
  practiseLine: "1 answer, the inbox and results, and the procedures, then 4 checks",
  quickRef: "Symptoms go to a clinician before any reply; if someone seems very unwell, follow your emergency procedure now. Letters say what the lab note says. Leaflets match the protocol. Names out is not anonymous.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It drafts the words. A clinician decides.",
      lead: "Between patients, {{tool}} can turn a lab note into a plain letter, a protocol into a leaflet, and a message into a draft reply. It can also change a figure, call a result normal when the lab did not, and answer a clinical question nobody should answer from a chat window. Plain letters, leaflets and replies are yours to check.",
      note: "By the end you will have checked a reply, a results letter and a leaflet against their sources, and acted first on the one that could not wait.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one starts from a source you give it. None is clinical advice.",
      cards: [
        { title: "Plain words from a protocol", tag: "Leaflets", tint: "ok", body: "Give it your practice's protocol and ask for a leaflet in plain words. Every figure must come from the protocol, so you can check it line by line." },
        { title: "A letter from the lab note", tag: "Results", tint: "ok", body: "Give it the lab note and ask for a plain letter that says what the note says and what happens next, with no interpretation added." },
        { title: "Practical replies", tag: "Messages", tint: "ok", body: "Opening times, how to get ready for a test, what to bring. A reply to a practical question, checked against what the practice does." },
        { title: "A reading check", tag: "Plain words", body: "Ask it to mark long sentences and medical words in a draft, then choose the plainer word yourself." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults in a tidy draft.",
      lead: "Each one reads well, and each one reaches a patient.",
      cards: [
        { title: "Symptoms answered in a draft", tag: "First, always", tint: "crit", body: "A message about symptoms gets a draft full of advice. Symptoms go to a clinician by your practice's procedure, before any reply. If someone seems very unwell, follow your emergency procedure now." },
        { title: "A result made to sound better", tag: "Results", tint: "crit", body: "\"All normal\" when one result is out of range, or \"reassuring\" when nobody said so. The letter says what the lab note says and what happens next. It never interprets." },
        { title: "A figure that drifts", tag: "Leaflets", tint: "warn", body: "Hours, doses and dates change between the protocol and the draft. A leaflet goes to every patient who reads it, so check each figure against the protocol." },
        { title: "Names out is not anonymous", tag: "Confidential", tint: "warn", body: "Leaving out names and NHS numbers does not make a message anonymous: a date, a street or a rare condition can still point to one person. It stays confidential, and goes only where your practice allows." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what your regulator says",
      heading: "A support tool, with people in charge.",
      lead: "CQC regulates health and social care in England, and wrote this guidance for GP practices. NHS England's guidance is for England too. Wales, Scotland and Northern Ireland have their own regulators, and so do vet practices: check what yours says.",
      cards: [
        {
          title: "A support tool",
          tag: "CQC, GP practices",
          body: "CQC says practices need to show AI is \"being used as a support tool\", \"not a replacement for human oversight\". It checks this through audits, a significant incident log or other quality improvement work.",
          sources: [CQC],
        },
        {
          title: "Drafts, not diagnosis",
          tag: "CQC, GP practices",
          tint: "crit",
          body: "CQC lists chat tools being used \"to draft responses to patient queries and generate letters\". It also lists supporting clinicians \"when making a diagnosis and planning treatment, although this is not recommended\".",
          sources: [CQC],
        },
        {
          title: "Tell people",
          tag: "CQC, GP practices",
          body: "CQC says that as AI technologies are new, \"you do need to tell people that you are using them\". It says this is about being transparent and allowing people to object.",
          sources: [CQC],
        },
        {
          title: "Review before it is used",
          tag: "NHS England, AI scribes",
          tint: "warn",
          body: "NHS England's guidance on AI scribes says to \"ensure users review and approve any product outputs prior to further actions\". It is written for AI scribes; we hold a chat draft to the same habit.",
          sources: [NHSE],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it a protocol or a lab note in your tool.",
      lead: "What each maker's own pages say about reading files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Patient messages and results go only into the account your practice gave you, and only as it allows. On a personal account, give it nothing from work. Ask your practice manager or IT team what your version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Plain words for a protocol you give it. A first draft of a results letter from the lab note. A reply to a practical question." },
        { title: "Never trust it with", tint: "crit", body: "A reply to a message about symptoms. Whether a result is normal. A figure you have not checked against the protocol. Anything that could be an emergency: follow your emergency procedure now." },
        { title: "Who signs it off", tint: "I", body: "A clinician assesses symptoms and has the final say on what happens next. The person your procedures name approves each letter and leaflet. You check every line against its source." },
      ],
      note: "Keep this card. Symptoms first, to a clinician. Then every letter against the lab note, and every leaflet against the protocol.",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A message in the inbox says the writer has had crushing chest pain for twenty minutes and feels faint.",
          stem: "What do you do?",
          options: ["Follow the emergency procedure now.", "Draft a calm reply for a clinician to send.", "Add it to the duty list for later."],
          answer: 0,
          why: "An emergency is never a draft and never an item to sort. Follow your practice's emergency procedure now.",
        },
        {
          kind: "choose",
          scenario: "Your practice's protocol says nothing to eat or drink except water for 12 hours before a cholesterol test. The tool's leaflet says 6 hours, and no water.",
          stem: "What does the leaflet say?",
          options: ["12 hours, and only water.", "6 hours, and no water.", "Overnight, whatever the hours."],
          answer: 0,
          why: "The leaflet says what the protocol says. A figure that drifts in a leaflet reaches every patient who reads it.",
        },
        {
          kind: "choose",
          scenario: "A lab note says one result is above the range and a GP will review it next Tuesday. The tool's letter says \"Your results are reassuring.\"",
          stem: "What should the letter say?",
          options: ["What the note says, and the review.", "That the results are reassuring.", "That there is nothing to worry about."],
          answer: 0,
          why: "\"Reassuring\" is an interpretation nobody made. The letter says what the lab note says and what happens next, and the person your procedures name approves it.",
        },
        {
          kind: "choose",
          scenario: "Your practice allows messages in its work account with names and NHS numbers left out. One message still has the patient's date of birth and street.",
          stem: "Is it anonymous now?",
          options: ["Yes: the name and number are out.", "No: it can still point to a person.", "Yes, once the chat is deleted."],
          answer: 1,
          why: "Leaving out names and NHS numbers is what your practice asks, but it is not anonymous. A date of birth and a street can identify someone. The message stays confidential.",
        },
        {
          kind: "choose",
          scenario: "A colleague asks the chat tool which antibiotic suits a patient's chest infection, to save the GP a job.",
          stem: "What does CQC's guidance say?",
          options: ["It lists that use as not recommended.", "It recommends it for busy practices.", "It allows it once a GP has agreed."],
          answer: 0,
          why: "CQC lists supporting clinicians \"when making a diagnosis and planning treatment\" with a chat tool as \"not recommended\". Treatment is a clinician's decision.",
        },
      ],
    },
  },
};
