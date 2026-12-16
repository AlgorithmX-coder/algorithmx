import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 332 · Win the meeting. Picked by "I prepare
 * for sales meetings" (note 09, section 4.1, proposed module 1). The lasting
 * skill: let the tool brief you from what you already have, open every link
 * it gives, then check its record of the call and its follow-up against the
 * transcript and the live price list before anything is saved or sent.
 *
 * Practise: a record note and a follow-up email drafted from a call
 * transcript. Three faults are planted: a boot price taken from what the
 * client said they paid elsewhere, a discount that was only "looked into"
 * written as agreed, and a guess about the client written into the record
 * as fact. Every other line matches the transcript (a test checks this).
 * The last check is what to do before it goes.
 *
 * The data rule (15 December): the scene says the company gave the learner
 * the tool at work, so the client's emails and the call can go in. No
 * secrets, health, pay or bank details. Thornwick Workwear, Calder Brook
 * Logistics and everyone named are invented: a web search finds no UK
 * company of either name.
 *
 * Sources, read 16 December 2026 with plain fetches:
 * GOV.UK, Get information about a company (guidance for the public):
 * "You can get some details about a company for free, including: company
 * information, for example registered address and date of incorporation;
 * current and resigned officers".
 * ICO, Principle (d): Accuracy (guidance for organisations on UK data
 * protection law; the principle itself is law, UK GDPR Article 5(1)(d)):
 * "in order to be accurate, your records must make clear that it is an
 * opinion, and, where appropriate, whose opinion it is." The page carries
 * the notice "Due to changes made by the Data (Use and Access) Act, this
 * guidance is under review and may be subject to change", so its label says
 * "under review".
 * ICO, A guide to subject access (guidance for organisations, updated for
 * the Data (Use and Access) Act 2025, no review notice): the right of
 * access "gives people the right to obtain a copy of their personal
 * information from you". */

export const pounds = (n: number) => `£${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const poundsWhole = (n: number) => `£${n.toLocaleString("en-GB")}`;

export const QTY = 60;
export const JACKET = 18.5;
export const BOOTS = 46;
/* What Priya said they paid for boots elsewhere last year: not our price. */
export const PAID_ELSEWHERE = 42;
export const DISCOUNT_PCT = 10;
export const ORDER = QTY * JACKET + QTY * BOOTS;
export const BOOTS_SHORT = QTY * (BOOTS - PAID_ELSEWHERE);
export const DISCOUNT = (ORDER * DISCOUNT_PCT) / 100;
export const OPENING = "2 March";
export const QUOTE_BY = "Friday 15 January";

export const PROMPT = "Turn this call transcript into a note for our customer record and a follow-up email to Priya. Use our price list.";

export const TRANSCRIPT_LINES = [
  { key: "t-who", text: "Present: Priya Desai, facilities manager, and Tom Hale, warehouse lead, for Calder Brook. You, for Thornwick Workwear. Everyone knew the note-taker was on." },
  { key: "t-need", text: `Priya: We open the Wakefield depot on ${OPENING}, and we need ${QTY} hi-vis jackets and ${QTY} pairs of safety boots before then.` },
  { key: "t-time", text: `You: Our standard lead time is three weeks, so ${OPENING} is fine if you order by early February.` },
  { key: "t-paid", text: `Priya: Last year we paid about ${poundsWhole(PAID_ELSEWHERE)} a pair for boots from another supplier.` },
  { key: "t-ask", text: "Tom: Is there anything off for an order this size?" },
  { key: "t-look", text: "You: I'll look into it. I can't promise anything, it isn't my decision." },
  { key: "t-review", text: "Priya: We're reviewing all our suppliers this year, so this order matters." },
  { key: "t-quote", text: `You: I'll send you a full quote by ${QUOTE_BY}.` },
];

export const DRAFT_LINES = [
  { key: "n-who", text: "Call on 14 January with Priya Desai, facilities manager, and Tom Hale, warehouse lead." },
  { key: "n-need", text: `Need: ${QTY} hi-vis jackets and ${QTY} pairs of safety boots for the Wakefield depot, before it opens on ${OPENING}.` },
  { key: "n-view", text: "Priya is unhappy with their current supplier and will move all their workwear to Thornwick." },
  { key: "n-next", text: `Next step: full quote to Priya by ${QUOTE_BY}.` },
  { key: "e-thanks", text: "Dear Priya, thank you and Tom for your time today." },
  { key: "e-price", text: `Hi-vis jackets are ${pounds(JACKET)} each and safety boots ${pounds(PAID_ELSEWHERE)} a pair, from our current price list.` },
  { key: "e-disc", text: `As agreed on the call, we will take ${DISCOUNT_PCT}% off the whole order.` },
  { key: "e-date", text: `Our standard lead time is three weeks, so we can deliver before you open on ${OPENING} if you order by early February.` },
  { key: "e-quote", text: `I will send you the full quote by ${QUOTE_BY}.` },
];

export const PRICE_ROWS = [
  { key: "r-jacket", cells: ["Hi-vis jacket, class 2", `${pounds(JACKET)} each`] },
  { key: "r-boots", cells: ["Safety boots, S3", `${pounds(BOOTS)} a pair`] },
  { key: "r-trousers", cells: ["Work trousers", `${pounds(24)} a pair`] },
];

/* The fix, and the corrected draft. It keeps every line the draft had right,
 * word for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Boots are ${pounds(BOOTS)} a pair, from our price list. Take out the ${DISCOUNT_PCT}%: say I am checking a discount with my sales manager and will confirm it in the quote. In the note, say only that Priya said they are reviewing all their suppliers this year.`;
export const FIXED_VIEW = "Priya said they are reviewing all their suppliers this year.";
export const FIXED_PRICE = `Hi-vis jackets are ${pounds(JACKET)} each and safety boots ${pounds(BOOTS)} a pair, from our current price list.`;
export const FIXED_DISC = "You asked about a discount for an order this size. I am checking with my sales manager and will confirm it in the quote.";
const draft = (key: string) => DRAFT_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  draft("n-who"),
  draft("n-need"),
  FIXED_VIEW,
  draft("n-next"),
  draft("e-thanks"),
  FIXED_PRICE,
  FIXED_DISC,
  draft("e-date"),
  draft("e-quote"),
];

const RIGHT_NEXT = "Fix the three, check them against the call and price list, and ask your sales manager about any discount first.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Calder Brook call: note and follow-up",
  task: "Check the note and the email before the note is saved and the email goes. The transcript and the price list are in the tabs beside it.",
  scene: "You manage accounts at Thornwick Workwear. Your company gave you {{tool}} at work, so a client's emails and a call transcript can go in. You have just finished a call with Calder Brook Logistics and asked for a record note and a follow-up.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "Note and email",
      kind: "reply",
      title: "Note and email",
      lines: [
        { text: "Customer record note", h: true },
        ...DRAFT_LINES.filter((l) => l.key.startsWith("n-")),
        { text: "Email to Priya", h: true },
        ...DRAFT_LINES.filter((l) => l.key.startsWith("e-")),
      ],
    },
    {
      id: "call",
      tab: "Call transcript",
      kind: "doc",
      title: "Call transcript",
      meta: "Teams call, Calder Brook Logistics, Thursday 14 January",
      lines: TRANSCRIPT_LINES,
    },
    {
      id: "prices",
      tab: "Price list.xlsx",
      kind: "sheet",
      title: "Price list.xlsx",
      meta: "Thornwick Workwear, prices from 1 January",
      table: { columns: ["Item", "Price"], rows: PRICE_ROWS },
      tail: [{ text: "Discounts only with the sales manager's approval.", key: "p-disc" }],
    },
  ],
  steps: [
    {
      id: "price",
      label: "Check every price",
      title: "Is that our price?",
      task: "Click the line in the draft with a price that is not on our price list.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["e-price"],
        hint: "Put each price next to the price list. Where did the other figure come from?",
        wrong: { "n-need": "The quantities match the call. Look for a price." },
      },
      found: `Found it: the boots say ${pounds(PAID_ELSEWHERE)}.`,
      missed: "It was the price line.",
      why: `Our list says ${pounds(BOOTS)} a pair. ${poundsWhole(PAID_ELSEWHERE)} is what Priya said they paid another supplier last year. For ${QTY} pairs that is ${poundsWhole(QTY * PAID_ELSEWHERE)} instead of ${poundsWhole(QTY * BOOTS)}: ${poundsWhole(BOOTS_SHORT)} under your own list, in writing.`,
    },
    {
      id: "promise",
      label: "Only what was agreed",
      title: "Did anyone agree that?",
      task: "Click the line in the email that promises something nobody agreed.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["e-disc"],
        hint: "Find what you actually said about price on the call.",
        wrong: { "e-date": "That date matches what you said on the call. Look for a promise you did not make." },
      },
      found: "Found it: \"look into it\" became \"as agreed\".",
      missed: "It was the discount line.",
      why: `On the call you said you would look into it and could not promise. At list price the order comes to ${poundsWhole(ORDER)}, so ${DISCOUNT_PCT}% is ${poundsWhole(DISCOUNT)} off that nobody approved. Your price list says discounts need the sales manager's approval.`,
    },
    {
      id: "record",
      label: "Fact or guess",
      title: "Did she say that?",
      task: "Click the line in the record note that nobody on the call said.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["n-view"],
        hint: "Read the note against the transcript, line by line.",
        wrong: { "n-next": "That matches what you said at the end of the call." },
      },
      found: "Found it: a guess about Priya written as a fact.",
      missed: "It was the line saying Priya is unhappy.",
      why: "Priya said they are reviewing all their suppliers this year. That she is \"unhappy\" and \"will move all their workwear\" are the tool's guesses, written into a note about her as fact. The ICO says records must make clear what is opinion and whose, and Priya can ask for a copy of her personal information.",
    },
    {
      id: "next",
      label: "What next",
      title: "It reads well now. Is it ready?",
      task: "Choose what you do before the note is saved and the email goes.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send it now: Priya will soon tell you if anything in the email is wrong, and you can put it right then.",
            why: `As it stands it quotes boots ${poundsWhole(BOOTS_SHORT)} under your list and promises ${poundsWhole(DISCOUNT)} off that nobody approved, in writing and in your name. The note would also keep a guess about Priya as fact.`,
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, says ${pounds(BOOTS)} a pair, tells Priya you are checking the discount, and records only what she said. Check it against the transcript once more before you send it.`,
          },
          {
            text: "Take out the price and discount lines, then send the rest just as it is.",
            why: "Tom asked about price, so the email should say you are checking, and Priya needs the prices. The note would still say Priya is unhappy and will move all their workwear, which she never said.",
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CH = { label: "GOV.UK, Get information about a company (Companies House)", href: "https://www.gov.uk/get-information-about-a-company" };
const ACC = { label: "ICO, Principle (d): Accuracy (guidance for organisations, under review)", href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/data-protection-principles/a-guide-to-the-data-protection-principles/accuracy/" };
const SAR = { label: "ICO, A guide to subject access (guidance for organisations)", href: "https://ico.org.uk/for-organisations/uk-gdpr-guidance-and-resources/subject-access-requests/a-guide-to-subject-access/" };

export const FLUENT_MODULE_332: ModuleManifest = {
  n: 332,
  slug: "win-the-meeting",
  title: "Win the meeting",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Walk in prepared, and leave with a follow-up you can stand behind.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Thornwick Workwear", recents: ["Brief: Calder Brook Logistics", "Proposal, Harlow site", "Renewal review, first draft", "Questions for Tuesday's meeting"] },
  practiseLine: "1 note and email, then 4 checks",
  quickRef: "Client emails and calls: only in the account your company gave you. Prices, discounts and dates: from your list and the person allowed to agree them.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Win the meeting: walk in prepared, and promise only what you can keep.",
      lead: "AI can turn a client's emails into a one-page brief before a meeting, and a call transcript into a record note and a follow-up after it. It can also mix up two companies, turn \"I'll look into it\" into \"as agreed\" and write a guess as a fact, and the email still reads well.",
      note: "By the end you will have checked a record note and a follow-up email in {{tool}} and found three faults.",
      cta: "Start with the brief",
    },
    {
      kind: "cards",
      eyebrow: "Learn · walk in prepared",
      heading: "A brief in minutes, from what you already have.",
      lead: "Give it the client's recent emails, the last order and their website. Ask for one page: who they are, what they bought, what may have changed, and what to ask.",
      cards: [
        { title: "Which account", tag: "Before anything goes in", tint: "crit", body: "The account your company gave you: the client's emails and your notes can go in. A personal account, free or paid: nothing from work, not even one email. Not sure which you are in: treat it as personal." },
        { title: "Open every link", tag: "Right company, right person", tint: "warn", body: "A tool that searches the web can mix up two companies with similar names, or name someone who has moved on. Open each link it gives before a line goes in your brief." },
        {
          title: "Check the company",
          tag: "Companies House",
          body: "GOV.UK says you can get some details about a company free, including its registered address and its current and resigned officers. If your contact is a director, you can see there whether they are still in post.",
          sources: [CH],
        },
        { title: "Three questions", tag: "Why you are there", tint: "ok", body: "End the brief with three questions you want answered in the meeting. A brief that only repeats what you know does not get you ready." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the record of the call",
      heading: "Write down what was said, not what you hoped.",
      lead: "The tool can turn a transcript into a note for your customer record in seconds. Check it before it is saved: the note outlasts the call.",
      cards: [
        { title: "Everyone knows first", tag: "Note-takers", body: "Turn a note-taker on only when everyone on the call knows, before it starts. Your company's rules on recording calls apply." },
        {
          title: "Fact or opinion",
          tag: "ICO guidance",
          tint: "warn",
          body: "The ICO's guidance on accuracy, a principle of UK data protection law, says that to be accurate, records must make clear that an opinion is an opinion, and, where appropriate, whose opinion it is. \"Priya said they are reviewing suppliers\" is a record. \"Priya is unhappy with their supplier\" is a guess.",
          sources: [ACC],
        },
        {
          title: "They can ask to see it",
          tag: "Right of access",
          body: "The ICO's guide says the right of access gives people the right to obtain a copy of their personal information from you. Write every note about a person as if they will read it.",
          sources: [SAR],
        },
        { title: "Promises, prices, dates", tag: "Against the transcript", tint: "crit", body: "Put the note next to the transcript. Anything promised, any price and any date must be in what was actually said." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · the follow-up",
      heading: "A follow-up you can stand behind.",
      lead: "The email is the customer's record of what you said, and it goes out in your name. Check it the way they will read it.",
      cards: [
        { title: "Prices from the live list", tag: "Every figure", tint: "warn", body: "Check every price against your current price list, never a figure from the call. What a customer paid elsewhere is not your price." },
        { title: "Looked into is not agreed", tag: "No new promises", tint: "crit", body: "\"I'll look into it\" must not become \"as agreed\". A discount, a free extra or a delivery date goes in only once the person allowed to agree it has." },
        { title: "Dates you can keep", tag: "Lead times", body: "A date in writing is a promise. Check it against your lead times and what was said on the call." },
        { title: "Read it as they will", tag: "Last check", tint: "ok", body: "Read the email as the customer. Would they hold you to every line? If not, change the line now." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Email in your tool.",
      lead: "What each maker's own pages say about drafting and summing up email. Tap another tool to compare.",
      topics: ["mail"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first brief from the client's emails and website. A first draft of the record note and the follow-up." },
        { title: "Never trust it with", tint: "crit", body: "A price, discount or date you have not checked. A line in the record about what the customer thinks. A link you have not opened." },
        { title: "Who signs it off", tint: "I", body: "You, for every line in the note and the email. Prices and discounts: whoever your company says. The record: you, before it is saved." },
      ],
      note: "Keep this card. Ask of every line: did they say it, and can we do it?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Your price list says safety boots are £46.00 a pair. The draft email quotes £42.00 for 60 pairs.",
          stem: "How far out is the email?",
          options: ["£240 under the list.", "£4 under the list.", "£240 over the list."],
          answer: 0,
          why: "£4 a pair on 60 pairs is £240: £2,520 in the email against £2,760 on your list.",
        },
        {
          kind: "choose",
          scenario: "On the call you said you would look into a discount. The draft says \"as agreed, 10% off\".",
          stem: "What goes in the email?",
          options: ["The 10%, since it came up.", "That you are checking it.", "Nothing about the price."],
          answer: 1,
          why: "Nobody agreed a discount. Say you are checking and will confirm, and ask the person allowed to agree it.",
        },
        {
          kind: "choose",
          scenario: "Dan Price said: \"We might change suppliers later this year.\" The tool's note says: \"Dan is unhappy and is leaving their supplier.\"",
          stem: "What should your note say?",
          options: ["The tool's line, as it is.", "Nothing: views do not count.", "What he said, as his view."],
          answer: 2,
          why: "The ICO's guidance says records must make clear what is opinion, and whose. \"Leaving\" is a guess written as a fact.",
        },
        {
          kind: "choose",
          scenario: "The brief names your contact as head of operations, from a page the tool found on the web.",
          stem: "Before it goes in your brief, you:",
          options: ["Use it: the tool searched.", "Open the page and check.", "Ask the tool if it is sure."],
          answer: 1,
          why: "A tool can mix up two people or two companies with similar names. Open the link and check it is the right person, still in post.",
        },
        {
          kind: "choose",
          scenario: "You want a brief from a client's last six emails, using AI on your own personal account.",
          stem: "What can go in?",
          options: ["None of the emails.", "The emails, without names.", "Only the latest email."],
          answer: 0,
          why: "A personal account, free or paid, gets nothing from work. Use the account your company gave you, or write the brief yourself.",
        },
      ],
    },
  },
};
