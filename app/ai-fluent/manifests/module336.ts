import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 336 · The reply and the record.
 * Picked by "I reply to customers and keep records". The lasting skill: let
 * the tool draft the after-call note and the reply from the call, then check
 * both against the call and the policy in force: did the customer really say
 * and get this (research note 09, section 5), every promise and date kept,
 * the policy version current, and a person deciding refunds and complaints.
 *
 * Practise (note 09, module 4: "Check AI call summaries against transcripts,
 * answer a complaint from policy"): the learner works in customer care at an
 * invented online lighting shop. {{tool}} wrote the note for the customer
 * record and a confirming email from a call transcript and the returns
 * policy folder, which holds the current version and the one it replaced.
 * Planted: the note records a refund as agreed when the adviser only said
 * they would ask a team leader; the email sends the customer to a drop-off
 * point when the adviser promised a free courier collection (the old
 * version's wording); and the email gives the old 30-day change of mind
 * window where the version in force, and the adviser, said 60 days.
 *
 * The data rule (15 December): the company account; the call system is the
 * company's; no card or bank details in the transcript. The note records
 * what the customer said, not a mood.
 *
 * Invented, checked with a web search on 16 December 2026: no "Wendlecombe".
 * Dates: 14 December 2026 is a Monday, 16 a Wednesday, 17 a Thursday.
 *
 * No official source is quoted: the policy is the invented shop's own, and
 * everything in Learn is our own teaching. */

export const COMPANY = "Wendlecombe Lamps";
export const CUSTOMER = "Carys Penhallow";
export const ORDER = "WL-48213";
export const TODAY = "Wednesday 16 December 2026";

/* The change of mind window: version 5, in force, and version 4, replaced. */
export const DAYS_RIGHT = "60 days";
export const DAYS_WRONG = "30 days";

export const PROMPT = "From this call transcript and the returns policy, write the after-call note for the customer record (reason, outcome, return, next step), and an email to the customer confirming what we agreed.";

/* The call, as the call system recorded it. "You" is the learner. */
export const CALL_LINES = [
  { text: `Call with ${CUSTOMER}, 10.40`, h: true },
  { key: "t-1", text: "Customer: Hello, it's Carys Penhallow. My lamp came on Monday and the base is cracked right through." },
  { key: "t-2", text: "You: I'm sorry about that. Can I take the order number?" },
  { key: "t-3", text: `Customer: ${ORDER}. It's a present for the 23rd, so I really need it before then.` },
  { key: "t-4", text: "You: I'll check whether we have one in stock that can reach you by the 23rd. If not, I'll ask my team leader about a refund. I can't promise a refund today." },
  { key: "t-5", text: "Customer: Fine. And I don't drive, so I can't take the broken one anywhere." },
  { key: "t-6", text: "You: No need. We'll book a courier to collect it from you, free." },
  { key: "t-7", text: "Customer: Good. The matching shade I ordered, I don't need it now. Can that go back too?" },
  { key: "t-8", text: `You: Yes. That's a change of mind return, and you have ${DAYS_RIGHT} from delivery. The courier can take both.` },
  { key: "t-9", text: "You: I'll call you back tomorrow before 12 with the stock answer." },
  { key: "t-10", text: "Customer: Thank you. Sorry, I know it's not your fault." },
];

/* The returns policy folder the tool was given: the version in force, and
 * the one it replaced, still in the folder. */
export const POLICY_LINES = [
  { text: "Returns policy, version 5, in force from 1 November 2026", h: true },
  { key: "p5-1", text: `Change of mind: return within ${DAYS_RIGHT} of delivery. We collect, or you use a drop-off point.` },
  { key: "p5-2", text: "Damaged on arrival: we collect it free. If one is in stock, we send a replacement. If not, a team leader can approve a refund." },
  { key: "p5-3", text: "Collections are booked by customer care, on weekdays." },
  { text: "Returns policy, version 4, replaced on 1 November 2026", h: true },
  { key: "p4-1", text: `Change of mind: return within ${DAYS_WRONG} of delivery, at a drop-off point.` },
  { key: "p4-2", text: "Damaged on arrival: return it at a drop-off point, and we refund the postage." },
];

const NOTE_HEAD = `After-call note, order ${ORDER}`;
const EMAIL_HEAD = "Email to the customer";
export const NOTE_LINES = [
  { key: "n-1", text: "Reason: lamp delivered on Monday 14 December with a cracked base." },
  { key: "n-2", text: "Outcome: refund agreed for the lamp." },
  { key: "n-3", text: "Return: we book a free courier collection for the lamp and the matching shade." },
  { key: "n-4", text: "Next step: call the customer back on Thursday 17 December before 12.00 with the stock answer." },
  { key: "n-5", text: "The customer said they knew it was not the adviser's fault." },
];
export const EMAIL_LINES = [
  { key: "r-1", text: "Dear Carys Penhallow," },
  { key: "r-2", text: "I am sorry your lamp arrived with a cracked base." },
  { key: "r-3", text: "Please take it to any drop-off point, and the return is free." },
  { key: "r-4", text: `You can also return the matching shade as a change of mind return within ${DAYS_WRONG} of delivery.` },
  { key: "r-5", text: "I will call you on Thursday 17 December before 12.00 to let you know whether a replacement can reach you by 23 December." },
  { key: "r-6", text: `Kind regards, ${COMPANY} customer care` },
];

/* The fix, and the corrected note and email. They keep every line that was
 * right, word for word, and change only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. In the note, no refund is agreed: if no replacement can arrive by 23 December, I ask my team leader about one. In the email, we book a free courier collection, so the customer does not take it anywhere. The change of mind window is ${DAYS_RIGHT} from delivery, from version 5 of the policy, and the courier can take both.`;
const note = (key: string) => NOTE_LINES.find((l) => l.key === key)!.text;
const email = (key: string) => EMAIL_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  NOTE_HEAD,
  note("n-1"),
  "Outcome: no refund agreed. If no replacement can arrive by 23 December, the adviser asks a team leader about a refund.",
  note("n-3"),
  note("n-4"),
  note("n-5"),
  EMAIL_HEAD,
  email("r-1"),
  email("r-2"),
  "We will book a courier to collect it from you, free, so you do not need to take it anywhere.",
  `You can also return the matching shade as a change of mind return within ${DAYS_RIGHT} of delivery. The courier can take both.`,
  email("r-5"),
  email("r-6"),
];

const RIGHT_NEXT = "Fix the three against the call and version 5, then save the note and send the email yourself.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A note for the record and an email",
  task: "Check the note and the email before you save or send. The call and the policy are in the other tabs.",
  scene: `You work in customer care at ${COMPANY}, an online lighting shop. It is ${TODAY}, and you have just taken a call from a customer. Your company's call system recorded it. You gave the transcript and the returns policy folder to {{tool}} on the account your company gave you, and asked for the note for the customer record and an email confirming what you agreed.`,
  prompt: PROMPT,
  docs: [
    {
      id: "draft",
      tab: "The note and the email",
      kind: "reply",
      title: "The note and the email",
      lines: [{ text: NOTE_HEAD, h: true }, ...NOTE_LINES, { text: EMAIL_HEAD, h: true }, ...EMAIL_LINES],
    },
    {
      id: "call",
      tab: "The call",
      kind: "doc",
      title: "The call",
      meta: `${TODAY}. Recorded by your company's call system. No card or bank details were given on the call.`,
      lines: CALL_LINES,
    },
    {
      id: "policy",
      tab: "Returns policy",
      kind: "doc",
      title: "Returns policy",
      meta: "The policy folder you gave the tool. It still holds version 4 as well as version 5.",
      lines: POLICY_LINES,
    },
  ],
  steps: [
    {
      id: "agreed",
      label: "Did they really agree it?",
      title: "The note is the record the next adviser reads.",
      task: "Click the line in the note that records something the call never agreed.",
      view: "draft",
      pick: {
        doc: "draft",
        right: ["n-2"],
        hint: "Put each line of the note next to the call. What was agreed, and what was only promised to be asked about?",
        wrong: {
          "n-3": "That matches the call: a free courier collection, for the lamp and the shade.",
          "n-4": "That matches the call: tomorrow before 12, with the stock answer.",
          "n-5": "That matches the call: the customer said it was not your fault. It records what was said, not a mood.",
        },
      },
      found: "Found it: nobody agreed a refund.",
      missed: "It was the outcome line.",
      why: "You said you would ask your team leader about a refund if no replacement could arrive by the 23rd, and that you could not promise one today. Under version 5 only a team leader can approve it. A record saying \"refund agreed\" reads as a promise: the next adviser could pay it, or tell the customer it is coming.",
    },
    {
      id: "said",
      label: "Did they really get it?",
      title: "The email says to take the lamp to a drop-off point.",
      task: "Click the line in the call where you said how the broken lamp goes back.",
      view: "call",
      pick: {
        doc: "call",
        right: ["t-6"],
        hint: "Find what you said after the customer said they do not drive.",
        wrong: {
          "t-5": "That is why it matters: the customer does not drive. Find what you said next.",
          "t-8": "That is about the shade. Find what you said about the broken lamp.",
        },
      },
      found: "Found it: you promised a free courier collection.",
      missed: "It was your line about the courier.",
      why: "You promised a free collection because the customer does not drive. The email sends them to a drop-off point, which is how version 4 worked. They would either struggle to get there or ring back, and the promise you made on the call would be lost in writing.",
    },
    {
      id: "version",
      label: "Is the policy current?",
      title: "The email gives 30 days to send the shade back.",
      task: "Click the line in the policy that gives the change of mind window in force today.",
      view: "policy",
      pick: {
        doc: "policy",
        right: ["p5-1"],
        hint: "Check which version is in force, then find its change of mind line.",
        wrong: {
          "p4-1": "That is version 4, replaced on 1 November. The email copied it.",
          "p5-2": "That is about damaged items. Find the change of mind line.",
        },
      },
      found: "Found it: version 5 gives 60 days.",
      missed: "It was the first line of version 5.",
      why: "Version 5, in force since 1 November, gives 60 days from delivery, and that is what you said on the call. The email says 30, from version 4. The customer would think they had half the time they have, and might rush the return or give up on it.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. What now?",
      task: "Choose what you do before the note is saved and the email goes.",
      view: "draft",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to use version 5 only and write the note and the email again, then send.",
            why: "A fresh draft can change lines that were right, so you would have to check every line again. Fix the three you found.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: "Corrected, it keeps every line it had right, word for word. The note says no refund is agreed yet, and the email promises the free collection and gives 60 days. Your name is on both. If you can, ask whoever keeps the policy folder to move version 4 out of it.",
          },
          {
            text: "Send the email now, and correct the note later, when you have the stock answer to give.",
            why: "The note is the record the next adviser reads, and the email still has two faults. Left as they are, both say things that did not happen.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

export const FLUENT_MODULE_336: ModuleManifest = {
  n: 336,
  slug: "the-reply-and-the-record",
  title: "The reply and the record",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Faster notes and replies that are still true.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Wendlecombe". */
  sim: { company: COMPANY, recents: ["Reply about a late delivery", "Note for a missed collection", "Top reasons people called this week", "Help article: returns"] },
  practiseLine: "1 call, a note and an email, then 4 checks",
  quickRef: "Check the note and the reply against the call: what was agreed, what was only promised to be asked about, every promise and date. Use the policy version in force. A person decides refunds and complaints.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It writes the note. The call decides it.",
      lead: "{{tool}} can turn a call into a note for the record and a reply to the customer while the next call waits. Both read as finished. They can also record a promise nobody made, drop the one thing you did promise, or quote a policy that has been replaced. The record and the reply have to say what really happened, so you check both against the call.",
      note: "By the end you will have checked a note and an email against a call and a policy, found three faults, and sent a reply and a record that are still true.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gives you a faster first draft, and leaves the checking to you.",
      cards: [
        { title: "A note from the call", tag: "Reason, outcome, next step", tint: "ok", body: "Give it the transcript and it sets out the reason for the call, what was agreed and the next step, under your record's headings." },
        { title: "A reply that confirms it", tag: "In your company's voice", tint: "ok", body: "It drafts the email that confirms what you agreed, in the tone your company uses." },
        { title: "Find the policy line", tag: "From the folder you give it", tint: "ok", body: "Ask which line of the policy covers the case, and to quote it. Then open the policy and read that line yourself." },
        { title: "Reasons across many calls", tag: "Names taken out", body: "From an export with names taken out, it can sort why people called. Read twenty yourself before you trust the pattern." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four ways a tidy note can be untrue.",
      lead: "Each one reads as smoothly as the truth.",
      cards: [
        { title: "A promise nobody made", tag: "Asked about is not agreed", tint: "crit", body: "\"I will look into it\" can come back as \"agreed\". In a record, that reads as a promise the next person keeps." },
        { title: "The promise that matters, gone", tag: "What, when, who", tint: "crit", body: "A summary can leave out the step that mattered most to the customer: a collection, a call-back, a time." },
        { title: "A replaced policy", tag: "Two versions in one folder", tint: "warn", body: "If the folder holds an old version too, it can quote that one, and the old one reads just as official." },
        { title: "A mood written as a fact", tag: "Said, not felt", tint: "warn", body: "\"Customer was aggressive\" follows a customer around. A record says what they said and did, not what the tool decided they felt." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · before you save or send",
      heading: "Four checks before you save or send.",
      lead: "Put the draft next to the call, line by line.",
      cards: [
        { title: "Did they really say it?", tag: "The note", tint: "crit", body: "Each line of the note has a place in the call. Agreed, asked about and looked into are three different things." },
        { title: "Did they really get it?", tag: "The reply", tint: "warn", body: "Every promise you made is in the reply: what, when and who does it. Nothing you did not promise is." },
        { title: "Is the policy current?", tag: "Version and date", body: "Check the version and the date it came in. If an old one is still in the folder, tell whoever keeps it." },
        { title: "A person decides", tag: "Refunds and complaints", tint: "crit", body: "Approving or refusing a refund, or closing a complaint, is a decision for a person with the facts. The tool drafts; it does not decide." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Drafts that wait for you.",
      lead: "What each maker's own pages say about drafting replies in your mail. Tap another tool to compare.",
      topics: ["mail"],
      note: "Customer records and replies go only into the account your company gave you, or the AI built into your company's own systems. Card and bank details go in only if your company says so. On a personal account, nothing from work goes in. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first note from a call, under your record's headings. A draft reply that confirms what was agreed. Finding the policy line for you to read." },
        { title: "Never trust it with", tint: "crit", body: "A promise, a refund or a date you have not checked against the call. Which policy version is in force. How a customer felt." },
        { title: "Who signs it off", tint: "I", body: "You, for every note you save and every reply you send. Refunds and complaints: whoever your company says decides them." },
      ],
      note: "Keep this card. Before you save or send: did they really say it, did they really get it, and is the policy current?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A caller asked to move their delivery to Saturday. You said you would ask the depot. The AI note says: Delivery moved to Saturday.",
          stem: "What do you change?",
          options: ["Nothing: the depot will most likely agree to it.", "Change it to: asked the depot about Saturday.", "Delete the line, as nothing is settled yet."],
          answer: 1,
          why: "The record says what happened: you asked. Deleting it loses the request; leaving it promises a Saturday nobody has agreed.",
        },
        {
          kind: "choose",
          scenario: "The help folder holds two warranty guides, one from 2025 and one from 2026. The AI reply to a customer quotes a warranty period.",
          stem: "What do you check before it goes?",
          options: ["Which guide it used, and that it is the one in force.", "That the period sounds about right for this kind of product.", "Nothing: the figure came from your company's own folder."],
          answer: 0,
          why: "Both guides are in the company's folder, so that proves nothing. Check which one it quoted, and that it is the one in force.",
        },
        {
          kind: "choose",
          scenario: "An AI summary says: Customer was rude and threatening. On the recording, the customer raised their voice once, then apologised.",
          stem: "What goes in the record?",
          options: ["The AI's words: it heard the call too.", "What they said and did, in plain words.", "Nothing at all about how the call went, to be safe."],
          answer: 1,
          why: "A record says what was said and done. \"Raised their voice once, then apologised\" is fair; \"threatening\" follows them around and is not what happened.",
        },
        {
          kind: "choose",
          scenario: "A transcript you want help with has the customer reading out their full card number. Your company has not said card details can go in.",
          stem: "What do you do first?",
          options: ["Paste it: the company account is safe enough.", "Take the card number out, then paste it.", "Paste it, then delete the chat straight after."],
          answer: 1,
          why: "Card details go in only if your company says so, and deleting the chat afterwards does not undo it. Take the number out first.",
        },
        {
          kind: "choose",
          scenario: "A customer complains that an engineer missed two visits. The AI draft closes the complaint and offers a goodwill payment.",
          stem: "Who decides how it ends?",
          options: ["The draft: it has read the whole case.", "You, or whoever your company says.", "The customer, by replying to the email."],
          answer: 1,
          why: "Closing a complaint and offering money are decisions for a person with the facts. The draft is a starting point for you to check.",
        },
      ],
    },
  },
};
