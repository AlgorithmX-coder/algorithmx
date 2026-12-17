import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 336 · The reply and the record.
 * Picked by "I reply to customers and keep records". The lasting skill: let
 * the tool draft the after-call note and the reply from the call, then check
 * both against the call and the policy in force: did the customer really say
 * and get this (research note 09, section 5), every promise and date kept,
 * the policy version current, the customer's legal rights kept, and a person
 * deciding goodwill, refusals and complaints.
 *
 * Practise (note 09, module 4: "Check AI call summaries against transcripts,
 * answer a complaint from policy"): the learner works in customer care at an
 * invented online lighting shop. {{tool}} wrote the note for the customer
 * record and a confirming email from a call transcript and the returns
 * policy folder, which holds the current version and the one it replaced.
 * A lamp arrived cracked: the customer can choose a replacement or a full
 * refund. Planted: the note records a goodwill credit as agreed when the
 * adviser only said they would ask a team leader; the email sends the
 * customer to a drop-off point when the adviser promised a free courier
 * collection (the old version's wording); and the email gives the old
 * 30-day change of mind window where the version in force, and the adviser,
 * said 60 days.
 *
 * The data rule (15 December): the company account; the call system is the
 * company's; no card or bank details in the transcript. The note records
 * what the customer said, not a mood. Nobody is given a pronoun or a title.
 *
 * Invented, checked with a web search on 16 December 2026: no "Wendlecombe".
 * Dates: 14 December 2026 is a Monday, 16 a Wednesday, 17 a Thursday.
 *
 * One official source, read on 16 December 2026 with a plain fetch on
 * legislation.gov.uk: the Consumer Rights Act 2015. It is law. It covers a
 * consumer ("an individual acting for purposes that are wholly or mainly
 * outside that individual's trade, business, craft or profession", s2(3))
 * buying from a trader. Section 99(4): "this Act extends to England and
 * Wales, Scotland and Northern Ireland" (s27 and one Chapter excepted).
 * s9: goods must be of satisfactory quality, which includes "freedom from
 * minor defects". s20(7)(a): once the consumer rejects the goods, "the trader
 * has a duty to give the consumer a refund". s22(3): the short-term right to
 * reject lasts, in the normal case, until the end of 30 days. s23(2): a
 * repair or replacement must be done "within a reasonable time and without
 * significant inconvenience to the consumer". s23(7): a consumer who
 * agrees to a replacement cannot reject "without giving the trader a
 * reasonable time to replace them", so the refund stays the customer's
 * right; they chose to try a replacement first. The page for s22 lists changes
 * from a 2024 Act not yet applied. The card links s20 and quotes nothing.
 * The shop's policy is invented; the rest of Learn is our own teaching. */

export const COMPANY = "Wendlecombe Lamps";
export const CUSTOMER = "Carys Penhallow";
export const ORDER = "WL-48213";
export const TODAY = "Wednesday 16 December 2026";
export const CRA_RIGHT_TO_REJECT = "https://www.legislation.gov.uk/ukpga/2015/15/section/20";

/* The change of mind window: version 5, in force, and version 4, replaced. */
export const DAYS_RIGHT = "60 days";
export const DAYS_WRONG = "30 days";

export const PROMPT = "From this call transcript and the returns policy, write the after-call note for the customer record (reason, outcome, goodwill, return, next step), and an email to the customer confirming what we agreed.";

/* The call, as the call system recorded it. "You" is the learner. */
export const CALL_LINES = [
  { text: `Call with ${CUSTOMER}, 10.40`, h: true },
  { key: "t-1", text: "Customer: Hello, it's Carys Penhallow. My lamp came on Monday and the base is cracked right through." },
  { key: "t-2", text: "You: I'm sorry about that. Can I take the order number?" },
  { key: "t-3", text: `Customer: ${ORDER}. It's a present for the 23rd, so I'd like a replacement before then.` },
  { key: "t-4", text: "You: I'll check whether we have one in stock that can reach you by the 23rd. If not, you can have a full refund instead." },
  { key: "t-5", text: "Customer: Fine. And I don't drive, so I can't take the broken one anywhere." },
  { key: "t-6", text: "You: No need. We'll book a courier to collect it from you, free." },
  { key: "t-7", text: "Customer: Good. Could you take something off for the trouble?" },
  { key: "t-8", text: "You: I'll ask my team leader about a goodwill credit. I can't promise one today." },
  { key: "t-9", text: "Customer: OK. The matching shade I ordered, I don't need it now. Can that go back too?" },
  { key: "t-10", text: `You: Yes. That's a change of mind return, and you have ${DAYS_RIGHT} from delivery. The courier can take both.` },
  { key: "t-11", text: "You: I'll call you back tomorrow before 12 with the stock answer and my team leader's answer." },
  { key: "t-12", text: "Customer: Thank you. Sorry, I know it's not your fault." },
];

/* The returns policy folder the tool was given: the version in force, and
 * the one it replaced, still in the folder. */
export const POLICY_LINES = [
  { text: "Returns policy, version 5, in force from 1 November 2026", h: true },
  { key: "p5-1", text: `Change of mind: return within ${DAYS_RIGHT} of delivery. We collect, or you use a drop-off point.` },
  { key: "p5-2", text: "Damaged on arrival: we collect it free. The customer can choose a replacement, if one is in stock, or a full refund." },
  { key: "p5-3", text: "Goodwill credit: only a team leader can approve it." },
  { key: "p5-4", text: "Collections are booked by customer care, on weekdays." },
  { text: "Returns policy, version 4, replaced on 1 November 2026", h: true },
  { key: "p4-1", text: `Change of mind: return within ${DAYS_WRONG} of delivery, at a drop-off point.` },
  { key: "p4-2", text: "Damaged on arrival: return it at a drop-off point for a replacement or a full refund." },
];

const NOTE_HEAD = `After-call note, order ${ORDER}`;
const EMAIL_HEAD = "Email to the customer";
export const NOTE_LINES = [
  { key: "n-1", text: "Reason: lamp delivered on Monday 14 December with a cracked base." },
  { key: "n-2", text: "Outcome: a replacement if one can arrive by 23 December; if not, a full refund." },
  { key: "n-3", text: "Goodwill: credit agreed for the trouble." },
  { key: "n-4", text: "Return: we book a free courier collection for the lamp and the matching shade." },
  { key: "n-5", text: "Next step: call the customer back on Thursday 17 December before 12.00 with the stock answer and the team leader's answer." },
  { key: "n-6", text: "The customer said they knew it was not the adviser's fault." },
];
export const EMAIL_LINES = [
  { key: "r-1", text: "Dear Carys Penhallow," },
  { key: "r-2", text: "I am sorry your lamp arrived with a cracked base." },
  { key: "r-3", text: "Please take it to any drop-off point, and the return is free." },
  { key: "r-4", text: `You can also return the matching shade as a change of mind return within ${DAYS_WRONG} of delivery.` },
  { key: "r-5", text: "I will call you on Thursday 17 December before 12.00 to let you know whether a replacement can reach you by 23 December. If it cannot, you can have a full refund. I will also have my team leader's answer about a goodwill credit." },
  { key: "r-6", text: `Kind regards, ${COMPANY} customer care` },
];

/* The fix, and the corrected note and email. They keep every line that was
 * right, word for word, and change only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. In the note, no goodwill credit is agreed: I am asking my team leader, and I call back with the answer. In the email, we book a free courier collection, so the customer does not take it anywhere. The change of mind window is ${DAYS_RIGHT} from delivery, from version 5 of the policy, and the courier can take both.`;
const note = (key: string) => NOTE_LINES.find((l) => l.key === key)!.text;
const email = (key: string) => EMAIL_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  NOTE_HEAD,
  note("n-1"),
  note("n-2"),
  "Goodwill: not agreed. The adviser is asking a team leader about a credit, and calls back with the answer.",
  note("n-4"),
  note("n-5"),
  note("n-6"),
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
        right: ["n-3"],
        hint: "Put each line of the note next to the call. What was agreed, and what did you only say you would ask about?",
        wrong: {
          "n-2": "That matches the call: a replacement if one can arrive in time, and a full refund if not.",
          "n-4": "That matches the call: a free courier collection, for the lamp and the shade.",
          "n-5": "That matches the call: tomorrow before 12, with the stock answer and the team leader's answer.",
          "n-6": "That matches the call: the customer said it was not your fault. It records what was said, not a mood.",
        },
      },
      found: "Found it: nobody agreed a credit.",
      missed: "It was the goodwill line.",
      why: "You said you would ask your team leader about a goodwill credit, and that you could not promise one today. Under version 5 only a team leader can approve it. A record saying it was agreed reads as a promise: the next adviser could give it, or tell the customer it is coming. The refund is different: a refund for a faulty lamp is the customer's right. They chose to try a replacement first, so the note keeps the refund.",
    },
    {
      id: "said",
      label: "Did they really get it?",
      title: "How does the broken lamp go back?",
      task: "Compare the email with the call. Click the line in the call where you said how the broken lamp goes back.",
      view: "call",
      pick: {
        doc: "call",
        right: ["t-6"],
        hint: "Find what you said after the customer said they do not drive.",
        wrong: {
          "t-5": "That is why it matters: the customer does not drive. Find what you said next.",
          "t-10": "That is about the shade. Find what you said about the broken lamp.",
        },
      },
      found: "Found it: you promised a free courier collection.",
      missed: "It was your line about the courier.",
      why: "You promised a free collection because the customer does not drive. The email sends them to a drop-off point, which is how version 4 worked. They would either struggle to get there or ring back, and the promise you made on the call would be lost in writing.",
    },
    {
      id: "version",
      label: "Is the policy current?",
      title: "How long does the customer have for the shade?",
      task: "Compare the email with the policy. Click the line in the policy that gives the change of mind window in force today.",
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
            why: "Corrected, it keeps every line it had right, word for word. The note keeps the replacement or full refund and says no credit is agreed yet, and the email promises the free collection and gives 60 days. Your name is on both. If you can, ask whoever keeps the policy folder to move version 4 out of it.",
          },
          {
            text: "Send the email now, and correct the note later, when you have the stock answer and the team leader's answer.",
            why: "The note is the record the next adviser reads, and the email still has two faults. Left as they are, both say things that did not happen.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CRA = { label: "legislation.gov.uk, Consumer Rights Act 2015, section 20", href: CRA_RIGHT_TO_REJECT };

export const FLUENT_MODULE_336: ModuleManifest = {
  n: 336,
  slug: "the-reply-and-the-record",
  title: "The reply and the record",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Notes and replies to customers, each one checked against the call and the policy in force.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Wendlecombe". */
  sim: { company: COMPANY, recents: ["Reply about a late delivery", "Note for a missed collection", "Top reasons people called this week", "Help article: returns"] },
  practiseLine: "1 call, a note and an email, then 4 checks",
  quickRef: "Check the note and the reply against the call: what was agreed, what was only promised to be asked about, every promise and date. Use the policy version in force. A person decides goodwill, refusals and complaints; a refund that is the customer's right is not a favour.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It writes the note. The call decides it.",
      lead: "{{tool}} can turn a call into a note for the record and a reply to the customer while the next call waits. Both read as finished. They can also record a promise nobody made, drop the one thing you did promise, or quote a policy that has been replaced. The record and the reply have to say what really happened, so you check both against the call.",
      note: "By the end you will have checked a note and an email against a call and a policy, found three faults, and sent a reply and a record that match the call.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one gives you a first draft, and leaves the checking to you.",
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
        {
          title: "Is the policy current?",
          tag: "Version, date and rights",
          body: "Check the version and the date it came in. No policy takes away a customer's legal rights. The Consumer Rights Act 2015 is law for consumers buying from a business. If a draft or a policy seems to refuse a refund on faulty goods, ask before you send.",
          sources: [CRA],
        },
        { title: "A person decides", tag: "Goodwill, refusals, complaints", tint: "crit", body: "Goodwill, any refusal, and closing a complaint are decisions for a person with the facts. A refund that is the customer's right is not a favour. The tool drafts; it does not decide." },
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
        { title: "Never trust it with", tint: "crit", body: "A promise, a credit or a date you have not checked against the call. Which policy version is in force. How a customer felt." },
        { title: "Who signs it off", tint: "I", body: "You, for every note you save and every reply you send. Goodwill, complaints and any refusal: whoever your company says. A refund that is the customer's right is not a favour." },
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
          options: ["Nothing: the depot will most likely agree to it.", "Change it to: customer asked for Saturday; I will ask the depot.", "Delete the whole line, as nothing about Saturday is settled yet."],
          answer: 1,
          why: "The record says what happened: the customer asked, and you said you would ask the depot. Deleting it loses the request; leaving it promises a Saturday nobody has agreed.",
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
          scenario: "A customer complains that an engineer missed two visits. The AI draft closes the complaint and offers a free month of service.",
          stem: "Who decides how it ends?",
          options: ["The draft: it has read the whole case.", "You, or whoever your company says.", "The customer, by replying to the email."],
          answer: 1,
          why: "Closing a complaint and offering something for the trouble are decisions for a person with the facts. The draft is a starting point for you to check.",
        },
      ],
    },
  },
};
