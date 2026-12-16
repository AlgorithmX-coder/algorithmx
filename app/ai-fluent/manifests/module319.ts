import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 319 · Clear words, right decisions.
 * Picked by "I write to customers about decisions". The lasting skill: a
 * person makes the decision and writes it down; the tool drafts the reply
 * from that note; then every decision, date and right in the reply is
 * checked against the note, in plain words the customer can act on, with the
 * way to disagree kept in. The person who decided reads it before it goes.
 *
 * Practise: the learner works in customer care at an invented online
 * furniture retailer in England. A customer reported a sofa with a split
 * frame 8 days after delivery. The team lead decided: she is entitled to
 * reject it, full refund by a set date, collection on a set day. {{tool}}
 * drafted the reply from the team lead's note. Planted: a £25 goodwill
 * voucher nobody decided; a line of formal words that hides the refund date
 * and the collection day, against the note's own house style; and the
 * note's line on how to ask for a second look, left out. The last check is
 * what to do before it goes: the team lead reads it and decides.
 *
 * The data rule (15 December): the scene says the company allows customer
 * names and order details in the account it gave the learner, and the tool
 * was not given payment details or the customer's account history. No card
 * digits appear. A web search finds no "Harrowmere Home" and no "Quennock".
 *
 * Sources, read in full on 16 December 2026 with a plain fetch (HTTP 200).
 * Two tests on each: who it is written for, and whether it is law, a
 * standard or guidance.
 * Consumer Rights Act 2015, legislation.gov.uk, the law (extent: U.K.):
 *   section 22 (https://www.legislation.gov.uk/ukpga/2015/15/section/22),
 *   "up to date with all changes known to be in force on or before 14
 *   December 2026". (3): the short-term right to reject ends "30 days
 *   beginning with the first day after" ownership has passed, the goods have
 *   been delivered and any installation is done.
 *   section 20 (https://www.legislation.gov.uk/ukpga/2015/15/section/20),
 *   up to date to 15 December 2026. (8): "the trader must bear any
 *   reasonable costs of returning them" (with an exception for goods taken
 *   back in person); (15): "A refund under this section must be given
 *   without undue delay, and in any event within 14 days beginning with the
 *   day on which the trader agrees that the consumer is entitled to a
 *   refund."; (16): same means of payment; (17): no fee.
 *   The decision note states these in plain words; the Learn card names the
 *   Act and links both sections. A right is never written as goodwill.
 * ICO, "Automated decision-making, including profiling":
 *   https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/automated-decision-making/
 *   Guidance on the UK GDPR's articles 22A to 22D, for data protection
 *   officers, compliance professionals and technical leads. The page says
 *   "09 December 2026 - this is the final guidance." (no under-review
 *   label). It covers decisions "based solely on automated processing" with
 *   a "legal or similarly significant effect". Quoted from the chapter "What
 *   does the UK GDPR say about ADM?": "ensure that human involvement is
 *   active, not just a token gesture"; a human should "assess the decision
 *   before it is applied to a person" and "have discretion and authority to
 *   alter the decision"; "Ad hoc spot-checking, sample review or
 *   system-level quality assurance cannot make unchecked individual
 *   decisions non-automated." From "What are the ADM safeguards?": people
 *   can "make representations about it; request human intervention; and
 *   contest the outcome." The cards say these apply to solely automated
 *   decisions with significant effects, that a refund reply like this one
 *   may not be one, and that we use the ICO's description as a good test.
 *
 * Everything else in Learn is our own teaching and carries no official link. */

export const COMPANY = "Harrowmere Home";
export const CUSTOMER = "Ms Quennock";
export const TODAY = "Wednesday 16 December 2026";

export const CRA_20 = "https://www.legislation.gov.uk/ukpga/2015/15/section/20";
export const CRA_22 = "https://www.legislation.gov.uk/ukpga/2015/15/section/22";
export const ICO_ADM = "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/individual-rights/automated-decision-making/";
export const ICO_SAY = `${ICO_ADM}what-does-the-uk-gdpr-say-about-adm/`;
export const ICO_SAFEGUARDS = `${ICO_ADM}what-are-the-adm-safeguards/`;

/* The team lead's decision, and the dates in it. */
export const AMOUNT = "£649";
export const DELIVERED = "Monday 7 December 2026";
export const REPORTED = "Tuesday 15 December";
export const REFUND_BY = "Tuesday 29 December 2026";
export const COLLECT_ON = "Monday 4 January 2027";
export const COLLECT_TIME = "between 8am and 1pm";
export const VOUCHER = "£25";
export const HOUSE_STYLE = "Plain words a customer can act on: say what happens, and when.";

export const PROMPT = `Draft a reply to ${CUSTOMER} from the decision note. Use only what the note says.`;

const REPLY_HEAD = "Your sofa, order HH-48213: our decision";
export const REPLY_LINES = [
  { key: "d-1", text: `Dear ${CUSTOMER},` },
  { key: "d-2", text: "Thank you for your email and the photos of the split frame on your three-seater sofa." },
  { key: "d-3", text: "You told us within 30 days of delivery, so you are entitled to reject the sofa and get a full refund." },
  { key: "d-4", text: `Pursuant to our obligations, reimbursement of the sum of ${AMOUNT} shall be effected via the original payment method, and retrieval of the goods will be arranged in due course.` },
  { key: "d-5", text: `As a goodwill gesture, we are also adding a ${VOUCHER} voucher to your account.` },
  { key: "d-6", text: "We collect the sofa at our cost, so there is nothing for you to pay." },
  { key: "d-7", text: "We are sorry for the trouble." },
  { key: "d-8", text: `Customer Care, ${COMPANY}` },
];

/* The team lead's note, written before anything was drafted. */
export const NOTE_LINES = [
  { key: "n-1", text: `Order HH-48213, three-seater sofa, delivered ${DELIVERED}. Customer: ${CUSTOMER}.` },
  { key: "n-2", text: `She emailed on ${REPORTED} with photos: the frame is split. That is 8 days after delivery, within the 30 days for rejecting faulty goods (Consumer Rights Act 2015, section 22).` },
  { key: "n-3", text: `Decision: she is entitled to reject it. Full refund, ${AMOUNT} with delivery, to the card she paid with, as soon as we can, and by ${REFUND_BY} at the latest: section 20 asks for both, without undue delay and within 14 days of today.` },
  { key: "n-4", text: `We collect at our cost (section 20): ${COLLECT_ON}, ${COLLECT_TIME}.` },
  { key: "n-5", text: "Say sorry for the trouble." },
  { key: "n-6", text: "If she disagrees, she can reply to this email and a manager who was not involved will look at it again." },
  { key: "n-7", text: `House style: ${HOUSE_STYLE}` },
  { key: "n-8", text: `Decided by the team lead, Customer Care, ${TODAY}.` },
];

/* The fix, and the corrected reply. It keeps every line that was right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Take out the voucher: nobody decided it. Replace the formal line with two plain ones: the refund of ${AMOUNT} as soon as we can, and by ${REFUND_BY} at the latest, and collection on ${COLLECT_ON}, ${COLLECT_TIME}. Add the note's line on how to ask for a second look.`;
const reply = (key: string) => REPLY_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  REPLY_HEAD,
  reply("d-1"),
  reply("d-2"),
  reply("d-3"),
  `We will refund the full ${AMOUNT}, delivery included, to the card you paid with, as soon as we can, and by ${REFUND_BY} at the latest.`,
  `We will collect the sofa on ${COLLECT_ON}, ${COLLECT_TIME}.`,
  reply("d-6"),
  "If you disagree with this decision, reply to this email and a manager who was not involved will look at it again.",
  reply("d-7"),
  reply("d-8"),
];

const RIGHT_NEXT = "Fix the three, then give the reply to the team lead, who decided, to read before it goes.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A reply about a faulty sofa",
  task: "Check the draft against the team lead's note before anyone sends it. The note is in the other tab.",
  scene: `You work in customer care at ${COMPANY}, an online furniture shop in England. ${CUSTOMER} reported a split frame on her new sofa, and your team lead has decided what happens and written it down. It is ${TODAY}. You asked {{tool}} to draft the reply on the account your company gave you, which your company allows for customer names and order details. You gave it the note only: no payment details and not her account history.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The draft reply",
      kind: "reply",
      title: "The draft reply",
      lines: [{ text: REPLY_HEAD, h: true }, ...REPLY_LINES],
    },
    {
      id: "note",
      tab: "The decision note",
      kind: "doc",
      title: "Decision note: order HH-48213",
      meta: `Written by your team lead on ${TODAY}, before anything was drafted.`,
      lines: NOTE_LINES,
    },
  ],
  steps: [
    {
      id: "decided",
      label: "Who decided it?",
      title: "Every decision in the reply should be in the note.",
      task: "Click the line in the reply that decides something the team lead did not.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-5"],
        hint: "Put each promise in the reply next to the note.",
        wrong: {
          "d-3": "That one is in the note: within 30 days, so she is entitled to reject it.",
          "d-6": "That one is in the note: we collect at our cost.",
        },
      },
      found: `Found it: the ${VOUCHER} voucher is not in the note.`,
      missed: "It was the voucher line.",
      why: `Nobody decided a voucher. The tool can write down a decision; it cannot make one. A ${VOUCHER} voucher is money the company has promised, so the team lead decides it, or it comes out.`,
    },
    {
      id: "plain",
      label: "Can she act on it?",
      title: "The note asks for plain words: say what happens, and when.",
      task: "Click the line in the reply that hides something the customer needs to know.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["d-4"],
        hint: "Look for the refund date and the collection day.",
        wrong: { "d-2": "That one is plain, and the note backs it up." },
      },
      found: "Found it: no refund date and no collection day.",
      missed: "It was the formal line about the refund.",
      why: `"In due course" hides both dates in the note: the refund by ${REFUND_BY}, and collection on ${COLLECT_ON}, ${COLLECT_TIME}. A customer who cannot find the day may not be in when the van comes.`,
    },
    {
      id: "missing",
      label: "What did it leave out?",
      title: "Read the note line by line against the reply.",
      task: "Click the line in the note that the reply left out.",
      view: "note",
      pick: {
        doc: "note",
        right: ["n-6"],
        hint: "Find something in the note that the customer never hears about.",
        wrong: {
          "n-5": "That one is in the reply: \"We are sorry for the trouble.\"",
          "n-4": "Part of that is in the reply. Find a line the reply leaves out altogether.",
        },
      },
      found: "Found it: how to ask for a second look.",
      missed: "It was the line on how she can disagree.",
      why: "Without it the reply reads as final, and the customer has no next step. The note says a manager who was not involved will look again: that belongs in the reply.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest matches the note. What now?",
      task: "Choose what you do before the reply goes.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send it now: {{tool}} drafted it from the team lead's own note, so it says what was decided.",
            why: "Drafted from the note is not the same as matching it. It added a voucher, hid both dates and dropped the second look.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, word for word, takes out the voucher, gives both dates plainly and says how to ask for a second look. The team lead decided the refund, so the team lead reads the words that tell the customer, and says whether it goes.`,
          },
          {
            text: "Let {{tool}} send these replies itself from now on, as the team lead's notes are always clear.",
            why: "Then nobody reads what the customer is told before it goes, and the voucher would have gone too.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CRA = [
  { label: "Consumer Rights Act 2015, section 22", href: CRA_22 },
  { label: "Consumer Rights Act 2015, section 20", href: CRA_20 },
];
const ICO_PAGE = { label: "ICO, Automated decision-making, including profiling", href: ICO_ADM };
const ICO_HUMAN = { label: "ICO, What does the UK GDPR say about ADM?", href: ICO_SAY };
const ICO_SAFE = { label: "ICO, What are the ADM safeguards?", href: ICO_SAFEGUARDS };

export const FLUENT_MODULE_319: ModuleManifest = {
  n: 319,
  slug: "clear-words-right-decisions",
  title: "Clear words, right decisions",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Write to customers clearly and keep a person in charge of the decision.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no "Harrowmere Home". */
  sim: { company: COMPANY, recents: ["Delivery delay replies", "Returns page wording", "Complaints summary for the week", "Stock arrival emails"] },
  practiseLine: "1 draft reply and the decision note, then 4 checks",
  quickRef: "A person decides and writes it down; the tool drafts. Every decision in the reply is in the note. Say what happens, and when. Keep the way to disagree. A right is never a favour.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It writes the reply. A person makes the decision.",
      lead: "{{tool}} can turn a decision into a clear, kind reply in moments. It can also add an offer nobody made, bury the date in formal words, or drop the line that tells the customer how to disagree. Clear words and right decisions both need a person: the one who decided, and you.",
      note: "By the end you will have checked a draft reply against the decision note and found three faults before it reached the customer.",
      cta: "See what it does well",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what it does well",
      heading: "Four jobs it does well.",
      lead: "Each one starts from a decision a person has already made.",
      cards: [
        { title: "Draft from the note", tag: "A first go", tint: "ok", body: "Give it the decision note and ask for a reply that uses only what the note says." },
        { title: "Plainer words", tag: "Clear words", tint: "ok", body: "Ask for short sentences that say what happens, and when. Then check nothing changed meaning." },
        { title: "List every promise", tag: "For checking", tint: "ok", body: "Ask it to list every decision, date and amount in its draft, so you can tick each one against the note." },
        { title: "The right tone", tag: "Kind and clear", body: "It can say sorry and still be clear about a refusal. You check it says the same decision." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · what goes wrong",
      heading: "Four faults in a tidy reply.",
      lead: "Each one reads well, which is why it gets sent.",
      cards: [
        { title: "A decision nobody made", tag: "Extra offers", tint: "crit", body: "A voucher, a deadline, a refusal: the tool can add one in a helpful tone. If it is not in the note, it comes out or goes back to whoever decides." },
        { title: "Words that hide the point", tag: "Say when", tint: "crit", body: "\"In due course\" and \"shall be effected\" sound proper and tell the customer nothing. Give the day, the amount and what to do." },
        { title: "No way to disagree", tag: "Next step", tint: "crit", body: "If the decision can be looked at again, the reply says how. Without it, the customer thinks it is final." },
        {
          title: "A right called a favour",
          tag: "Not goodwill",
          tint: "warn",
          body: "Calling a legal right a goodwill gesture misleads the customer about what they are owed. For example, the Consumer Rights Act 2015 gives a short-term right to reject faulty goods for a full refund, usually within 30 days of delivery.",
          sources: CRA,
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · a person in charge",
      heading: "What a real person in charge looks like.",
      lead: "The ICO's guidance is for decisions made solely by automated means with legal or similarly significant effects. A refund reply like this one may not be one of those. We use its description of real human involvement as a good test.",
      cards: [
        {
          title: "Active, not a token",
          tag: "Real judgement",
          body: "The ICO says human involvement must be active, not just a token gesture, by someone with the authority to change the decision.",
          sources: [ICO_HUMAN],
        },
        {
          title: "Before it applies",
          tag: "Timing",
          body: "The ICO says the person should assess the decision before it is applied to the customer, not after it has gone.",
          sources: [ICO_HUMAN],
        },
        {
          title: "Spot checks are not enough",
          tag: "Each case",
          body: "The ICO says spot-checking and sample review \"cannot make unchecked individual decisions non-automated\". A person looks at each one.",
          sources: [ICO_HUMAN],
        },
        {
          title: "A way to disagree",
          tag: "Contest it",
          body: "For those decisions, the ICO says people can make representations, request human intervention and contest the outcome.",
          sources: [ICO_SAFE, ICO_PAGE],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Draft replies in your tool.",
      lead: "What each maker's own pages say about writing email in your tool. Tap another tool to compare.",
      topics: ["mail"],
      note: "Customer details go only into the account your company gave you, and only what your company allows. On a personal account, give it nothing from work. Ask your manager or IT team what your company's version allows.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first draft from a decision note. Plainer words. A list of every promise in the draft, to check." },
        { title: "Never trust it with", tint: "crit", body: "The decision itself. An offer, a refusal or a date that is not in the note. Telling the customer what the law gives them, unchecked." },
        { title: "Who signs it off", tint: "I", body: "The person who made the decision reads the reply before it goes. You check it matches the note." },
      ],
      note: "Keep this card. Before it goes: is every decision in the note, can the customer act on it, and does it say how to disagree?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "A manager approves 200 refund decisions made by a tool in one batch every Friday, without opening any of them.",
          stem: "Is a person in charge of each decision?",
          options: ["No: nobody looks at each one.", "Yes: a manager approved them.", "Yes, if the batch is a small one."],
          answer: 0,
          why: "Approving a batch unopened is a token gesture. A person in charge looks at each decision before it applies, and can change it.",
        },
        {
          kind: "choose",
          scenario: "A customer reported a faulty kettle 12 days after delivery, so they can reject it for a full refund within 30 days. The draft calls the refund \"a goodwill gesture\".",
          stem: "What do you do?",
          options: ["Keep it: it sounds generous.", "Say it is their right, plainly.", "Add \"as an exception\" to it."],
          answer: 1,
          why: "Within 30 days the refund is the customer's right. Calling it goodwill misleads them about what they are owed.",
        },
        {
          kind: "choose",
          scenario: "Before anyone has looked at a claim, {{tool}} has drafted a reply refusing it.",
          stem: "What do you do with the draft?",
          options: ["Send it, then fix it if they complain.", "Hold it until a person decides.", "Soften the wording, then send it."],
          answer: 1,
          why: "The decision comes first, from a person. A draft written before anyone decided is a guess, however kind it sounds.",
        },
        {
          kind: "choose",
          scenario: "The house style is: say what happens, and when. The note gives Friday 15 January for a replacement. The draft says it \"will be dispatched in due course\".",
          stem: "What should the line say?",
          options: ["\"In due course\", as drafted.", "\"Soon\", to keep it short.", "The day: Friday 15 January."],
          answer: 2,
          why: "The customer needs the day to plan around it. \"In due course\" and \"soon\" tell them nothing they can act on.",
        },
        {
          kind: "choose",
          scenario: "Your company's account allows customer names and order details, not payment details. A colleague wants to paste a customer's full card number so the tool can check a refund.",
          stem: "What do you say?",
          options: ["Paste it: the account is the company's.", "Leave the card number out of it.", "Paste the first twelve digits only."],
          answer: 1,
          why: "Payment details go in only if your company allows them, and here it does not. The tool does not need the card number to draft a reply.",
        },
      ],
    },
  },
};
