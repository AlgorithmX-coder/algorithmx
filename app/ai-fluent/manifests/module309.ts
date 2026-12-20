import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 309 · The conveyancing file.
 * Picked by "I handle property sales and purchases". The lasting skill: let
 * the tool keep the list of enquiries, then check its list against the
 * replies yourself. Closed means answered, not replied to; a reply must
 * answer the question asked; and every enquiry, however it was raised, must
 * be on the list.
 *
 * Practise: the tool's enquiries tracker on a purchase file. Three faults
 * are planted: a "we will revert" marked closed, a reply to a different
 * question marked closed, and the last enquiry on the document (added at the
 * end from an email) left off. The last
 * check is what to do before the tracker and the client update go anywhere.
 *
 * The data rule (15 December): a client file holds personal data, so the
 * scene says the company approved the tool for client files. No bank
 * details anywhere in the scene; a Prove item and a card say they never go
 * in an update the tool drafts. All names are invented (a web search finds
 * no "Ashcombe Hale").
 *
 * Sources, read in full on 16 December 2026 with a plain fetch. Two tests on
 * each: who it is written for, and whether it is law, a standard or guidance.
 * Council for Licensed Conveyancers, "AI and Technology Principles", page
 * published 16 October 2025, last modified 30 November 2026. Written for the
 * practices the CLC regulates. Guidance, not a requirement: "Compliance with
 * the Principles is not mandatory and they are non-prescriptive, however the
 * CLC strongly encourages practices to consider them when adopting or
 * updating technology." The same page says they "should be read with the AI &
 * Technology Guidance, and the CLC Code of Conduct and topic-specific Codes,
 * compliance with which is mandatory." Quoted:
 * "It is important to bear in mind that practices and lawyers are
 * responsible and accountable for the decisions they take and the legal
 * advice they provide, whether assisted by technology or not."; "As CLC
 * lawyers are responsible and accountable for the advice they provide, it is
 * important that they maintain effective oversight and meaningful control of
 * technology enabled or supported decisions, advice or other outputs,
 * including through human review where appropriate."
 * CLC, "How to avoid scams when buying a home", last modified 30 March 2023.
 * Written for home buyers; advice, not law. Quoted: "Always question
 * uninvited approaches in case it's a scam. Instead, contact the company
 * directly using a known email or phone number."
 * SRA, "Misuse of AI - Warning notice", published 17 August 2026, read 16
 * December 2026. Written for everyone the SRA regulates; a warning notice,
 * not law. It says: "If you fail to have proper regard to this warning
 * notice, you are at risk of disciplinary action." The module only points
 * readers whose company the SRA regulates to it, since the CLC pages cover
 * CLC practices alone.
 * Everything else (the three tracker checks, the client update cards) is our
 * own teaching and carries no official link. */

export const COMPANY = "Ashcombe Hale Conveyancing";
export const FILE = "the Hartley purchase";
/* Enquiries on the file, enquiries on the tool's tracker, and the open
 * count the tool gave and the true one once the three faults are fixed. */
export const RAISED = 7;
export const ON_TRACKER = 6;
export const OPEN_SAID = 1;
export const OPEN_TRUE = 4;
export const REPLY_DATE = "9 December";
export const EMAIL_DATE = "8 December";

export const PROMPT = "Make a tracker of the enquiries on this file. For each one, give its number, what it asks, and whether it is open or closed.";

/* The enquiries the buyer's side raised, each with the seller's
 * conveyancer's reply. Replies to 1 to 6 came in on REPLY_DATE (the details
 * line says so). Enquiry 7 was added at the end of the same document from an
 * email; the tool was given the whole document and left 7 out. */
export const ENQUIRY_LINES = [
  { key: "q-1", text: "1. Please confirm the seller will give vacant possession on completion." },
  { key: "a-1", text: "Reply: Confirmed. The seller will give vacant possession on completion." },
  { key: "q-2", text: "2. Please supply the guarantee for the replacement windows fitted in 2021." },
  { key: "a-2", text: "Reply: Copy attached. A 10-year guarantee from fitting in March 2021." },
  { key: "q-3", text: "3. Has the seller had any dispute with a neighbour?" },
  { key: "a-3", text: "Reply: No. There have been no disputes with any neighbour." },
  { key: "q-4", text: "4. Please supply the building regulations completion certificate for the rear extension built in 2019." },
  { key: "a-4", text: "Reply: We have asked our client and will revert." },
  { key: "q-5", text: "5. Please confirm the date of the last boiler service and supply the record." },
  { key: "a-5", text: "Reply: We are waiting for the record from our client." },
  { key: "q-6", text: "6. Which boundaries does the seller maintain: left, right or rear?" },
  { key: "a-6", text: "Reply: The rear fence was replaced in 2022." },
  { key: "q-7", text: `7. Added from our email of ${EMAIL_DATE}: who owns the shared driveway, and is there an agreement for its upkeep?` },
  { key: "a-7", text: "Reply: none yet." },
];

/* The tool's tracker. Three faults: 4 and 6 are marked closed, and 7 is
 * missing. Every other line is right, and every fact in it that is not a
 * fault can be found on screen (the reply date is on the details line). */
export const TRACKER_HEAD = `${ON_TRACKER} enquiries: ${ON_TRACKER - OPEN_SAID} closed, ${OPEN_SAID} open.`;
export const TRACKER_LINES = [
  { key: "t-1", text: "1 Vacant possession: confirmed. Closed." },
  { key: "t-2", text: "2 Window guarantee: copy supplied, 10 years from March 2021. Closed." },
  { key: "t-3", text: "3 Neighbour disputes: none. Closed." },
  { key: "t-4", text: `4 Extension completion certificate: seller's conveyancer replied on ${REPLY_DATE}. Closed.` },
  { key: "t-5", text: "5 Boiler service record: awaited from the seller. Open." },
  { key: "t-6", text: "6 Boundaries: rear fence replaced in 2022. Closed." },
];

/* The fix, and the corrected tracker. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. 4 is not answered: they will revert. 6 does not say which boundaries the seller maintains. Add 7, the shared driveway, from our email of ${EMAIL_DATE}.`;
const trackerText = (key: string) => TRACKER_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_HEAD = `${RAISED} enquiries: ${RAISED - OPEN_TRUE} closed, ${OPEN_TRUE} open.`;
export const CORRECTED_LINES = [
  CORRECTED_HEAD,
  trackerText("t-1"),
  trackerText("t-2"),
  trackerText("t-3"),
  "4 Extension completion certificate: not answered; they will revert. Open.",
  trackerText("t-5"),
  "6 Boundaries: the reply gives the year the rear fence was replaced, not which boundaries the seller maintains. Open.",
  "7 Shared driveway: who owns it, and any upkeep agreement. No reply yet. Open.",
];

const RIGHT_NEXT = "Fix the three, raise 6 again in the words first used, chase 4, 5 and 7, and tell the client which four are still open.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Enquiries tracker, the Hartley purchase",
  task: "Check the tracker before you rely on it or tell the client. The enquiries and replies are in the other tab.",
  scene: `You run property files at ${COMPANY}. Your company has approved {{tool}} for client files, so you gave it the enquiries and replies document on ${FILE}, 7 enquiries in all, and asked for a tracker.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The tracker",
      kind: "reply",
      title: "The tracker",
      lines: [{ text: TRACKER_HEAD, h: true }, ...TRACKER_LINES],
    },
    {
      id: "enquiries",
      tab: "Enquiries and replies.docx",
      kind: "doc",
      title: "Enquiries and replies.docx",
      meta: `The Hartley purchase. Replies to 1 to 6 came in on ${REPLY_DATE}. 7 was added at the end from our email of ${EMAIL_DATE}`,
      lines: [{ text: "Enquiries to the seller's conveyancer", h: true }, ...ENQUIRY_LINES],
    },
  ],
  steps: [
    {
      id: "replied",
      label: "Closed means answered",
      title: "Is every closed enquiry answered?",
      task: "Click the line in the tracker marked closed when the reply only promises an answer.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["t-4"],
        hint: "Read the reply to each closed enquiry. Does it answer, or only promise to?",
        wrong: { "t-2": "That one is answered: the guarantee came with the reply." },
      },
      found: "Found it: enquiry 4 has a reply, not an answer.",
      missed: "It was enquiry 4.",
      why: "The reply says only that they have asked their client and will revert. Marked closed, the missing completion certificate drops off the list, and nobody chases it before exchange.",
    },
    {
      id: "asked",
      label: "The question asked",
      title: "Does each reply answer its enquiry?",
      task: "Click the reply that answers a different question from the one asked.",
      view: "enquiries",
      pick: {
        doc: "enquiries",
        right: ["a-6"],
        hint: "Put each reply next to its enquiry. Does it answer what was asked?",
        wrong: {
          "a-4": "That one promises an answer later: the first check. Look for a reply that answers something else.",
          "a-3": "That one answers the question asked: no disputes.",
        },
      },
      found: "Found it: the reply to enquiry 6.",
      missed: "It was the reply to enquiry 6.",
      why: "Enquiry 6 asks which boundaries the seller maintains. The reply gives the year the rear fence was replaced. It is true, and it answers a different question, so 6 is still open.",
    },
    {
      id: "missing",
      label: "Every enquiry on it",
      title: "Is every enquiry on the tracker?",
      task: "Click the enquiry that is not on the tracker at all.",
      view: "enquiries",
      pick: {
        doc: "enquiries",
        right: ["q-7"],
        hint: "Count the enquiries on the file, then the lines on the tracker.",
        wrong: { "q-5": "5 is on the tracker, as open." },
      },
      found: "Found it: enquiry 7, the shared driveway.",
      missed: "It was enquiry 7.",
      why: `The file has ${RAISED} enquiries and the tracker has ${ON_TRACKER} lines. Enquiry 7 was added at the end of the document from an email, and the tool left it out. With 4 and 6 reopened, the tracker's ${OPEN_SAID} open enquiry is really ${OPEN_TRUE}: 4, 5, 6 and 7.`,
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the tracker or an update goes anywhere.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} whether every enquiry is now closed or chased, and send the client update once it says yes.",
            why: "Asking it again is not a check. It marked a promise as an answer once, and only reading each reply against its enquiry finds that.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, reopens 4 and 6 and adds 7. Instead of ${OPEN_SAID} open enquiry there are ${OPEN_TRUE}. 6 is raised again in the words first used, because the reply answered something else, and 4, 5 and 7 are chased.`,
          },
          {
            text: "Tell the client the enquiries are nearly all answered, and chase the last one quietly.",
            why: `The tracker said ${OPEN_SAID} was open. The true number is ${OPEN_TRUE}, and the client would plan a move on the wrong picture.`,
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CLC = { label: "Council for Licensed Conveyancers, AI and Technology Principles, updated 30 November 2026", href: "https://www.clc-uk.org/ai-and-technology-principles/" };
const SRA = { label: "SRA, Misuse of AI (warning notice), 17 August 2026", href: "https://www.sra.org.uk/solicitors/guidance/misuse-ai/" };
const CLC_SCAMS = { label: "Council for Licensed Conveyancers, How to avoid scams when buying a home", href: "https://www.clc-uk.org/avoid-scams-when-buying-home/" };

export const FLUENT_MODULE_309: ModuleManifest = {
  n: 309,
  slug: "conveyancing-file",
  title: "The conveyancing file",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Keep a property file moving with nothing lost.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Ashcombe Hale". */
  sim: { company: COMPANY, recents: ["Search results, summary", "Completion statement, check", "Client welcome letter, draft", "Lease, key dates"] },
  practiseLine: "1 tracker of enquiries, then 4 checks",
  quickRef: "Client files: only in the tool your company approved. Closed means answered. No bank details in anything it drafts.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It keeps the list of enquiries. It can also close one nobody answered.",
      lead: "Give AI the enquiries and replies on a file, and it can build a tracker in seconds. It can also mark a promise to reply as an answer, miss that a reply answers a different question, and leave out an enquiry sent by email.",
      note: "By the end you will have checked an enquiries tracker in {{tool}} and found three faults.",
      cta: "Start with the regulator",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the regulator says",
      heading: "Still your file, whatever the tool.",
      lead: "The Council for Licensed Conveyancers wrote its AI and Technology Principles for the practices it regulates. They are guidance: the CLC says following them is not mandatory, and strongly encourages practices to consider them. Its Code of Conduct and Codes are mandatory. Its page on scams is written for home buyers.",
      cards: [
        {
          title: "Accountable either way",
          tag: "Accountability",
          tint: "I",
          body: "The principles say practices and lawyers are responsible and accountable for the decisions they take and the legal advice they provide, whether assisted by technology or not.",
          sources: [CLC],
        },
        {
          title: "Human review",
          tag: "Oversight",
          tint: "warn",
          body: "It is important, they say, that CLC lawyers maintain effective oversight and meaningful control of technology enabled or supported decisions, advice or other outputs, including through human review where appropriate.",
          sources: [CLC],
        },
        {
          title: "What buyers are told",
          tag: "Home buyers",
          tint: "crit",
          body: "The CLC tells home buyers: always question uninvited approaches in case it's a scam. Instead, contact the company directly using a known email or phone number.",
          sources: [CLC_SCAMS],
        },
        {
          title: "Regulated by the SRA?",
          tag: "Solicitors",
          body: "The CLC pages are for the practices the CLC regulates. If the Solicitors Regulation Authority regulates your company, read its warning notice on the misuse of AI instead. The SRA says not having proper regard to it puts those it regulates at risk of disciplinary action.",
          sources: [SRA],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · closed means answered",
      heading: "A reply is not always an answer.",
      lead: "Three ways a tracker goes wrong, and how to see each one.",
      cards: [
        { title: "Replied is not answered", tag: "Status", tint: "crit", body: "'We will revert' is a reply. The enquiry stays open until a reply answers it." },
        { title: "The question asked", tag: "Read it", tint: "warn", body: "Put each reply next to its enquiry. A true reply to a different question leaves the enquiry open." },
        { title: "Every enquiry on the list", tag: "Nothing lost", body: "Enquiries raised by email or phone count too. Give the tool all of them, then count: one line on the tracker for each enquiry on the file." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the client update",
      heading: "Tell the client what is open, not what you hope.",
      lead: "The tool can draft the update. What goes in it is yours to decide.",
      cards: [
        { title: "What is still open", tag: "Plain words", tint: "ok", body: "Say which enquiries are open and who you are waiting for. 'Nearly there' helps nobody plan a move." },
        { title: "No date until it is agreed", tag: "Dates", tint: "warn", body: "A date in a written update reads as a promise. Give one only once it is agreed." },
        { title: "No bank details", tag: "Money", tint: "crit", body: "An update the tool drafts never carries bank details. Clients get them only the way your company has set out." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Give it the whole file.",
      lead: "Upload the enquiries, the replies and any emails together, so nothing is left out. What each maker's own pages say. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first tracker from the enquiries and replies. A list of what looks open, to check." },
        { title: "Never trust it with", tint: "crit", body: "Its word that an enquiry is closed. A count you have not made yourself. Bank details in anything it drafts." },
        { title: "Who signs it off", tint: "I", body: "You, for the tracker and the update you send. Whether a reply is good enough: the person in charge of the file." },
      ],
      note: "Keep this card. The test is the same every time: does the reply answer what was asked?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The tracker marks an enquiry closed. The reply says 'we will revert'.",
          stem: "Is it closed?",
          options: ["No: it is still open.", "Yes: they have replied.", "Yes, after a week."],
          answer: 0,
          why: "A promise to answer is not an answer. The enquiry stays open, and on the list to chase, until a reply answers it.",
        },
        {
          kind: "choose",
          scenario: "You asked which boundaries the seller maintains. The reply gives the year a fence was replaced.",
          stem: "What do you do?",
          options: ["Mark it as answered.", "Raise it again, as asked.", "Work it out from the plan."],
          answer: 1,
          why: "The reply is true and answers a different question. Raise the enquiry again, in the words you first used.",
        },
        {
          kind: "choose",
          scenario: "An enquiry went by email, not in the list you gave the tool.",
          stem: "Is it on the tracker?",
          options: ["Yes: it reads all mail.", "Only if you add it.", "Yes, if it matters."],
          answer: 1,
          why: "The tool tracks what it was given. Count the enquiries on the file against the lines on the tracker.",
        },
        {
          kind: "choose",
          scenario: "The tool's draft update to the buyer adds your company's bank details from the file.",
          stem: "What do you do?",
          options: ["Send it: they are ours.", "Take them out of it.", "Put them in bold."],
          answer: 1,
          why: "Bank details never go in an update the tool drafts. Clients get them only the way your company has set out.",
        },
        {
          kind: "choose",
          scenario: "The tool's draft update says exchange will be on Friday 18 December. No date is agreed yet.",
          stem: "What do you do?",
          options: ["Keep it: it reassures.", "Add 'about' before it.", "Take the date out."],
          answer: 2,
          why: "A date in a written update reads as a promise, and 'about' does not change that. Give one only once it is agreed.",
        },
      ],
    },
  },
};
