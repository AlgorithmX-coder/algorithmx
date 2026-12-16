import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 308 · Contract review with a playbook.
 * Picked by "I review contracts against our rules". The lasting skill: give
 * the tool your company's playbook and the contract, then check its review
 * the way you would check a junior's: every figure against the clause, every
 * clause in the contract accounted for, and every clause it cites really
 * there.
 *
 * Practise: the tool's review of a supplier's terms against the playbook.
 * Three faults are planted: the renewal notice period is wrong (30 days for
 * 90), a data-loss exclusion is missed, and a termination clause the
 * contract does not have is reported. The last check is what to do before
 * the review goes to whoever signs.
 *
 * The data rule (15 December): a supplier contract is company confidential,
 * so the scene says the company approved the tool for contract review. No
 * personal data. Both companies are fictional (a web search finds neither).
 *
 * Sources, read in full on 16 December 2026. Two tests on each: who it is
 * written for, and whether it is law, a standard or guidance.
 * Law Society, "Using artificial intelligence in legal practice", practice
 * note, updated 23 November 2026 (archived version 21 October 2026). For
 * solicitors: "This practice note is for all solicitors and types of legal
 * practice." Good practice, not law: "the Law Society's view of good
 * practice in this area and is not legal advice"; "You are not required to
 * follow them". Quoted: "AI enabled contract review tools analyse agreements
 * to identify key clauses, deviations from standard terms and potential
 * risks."; "An AI system cannot reliably validate the accuracy of its results
 * on its own. Relying on AI to verify AI outputs will not satisfy your
 * professional obligations if there are inaccuracies."; oversight includes
 * "identifying any omissions, unsupported propositions, bias or
 * over-confident conclusions"; on automation bias, "treat AI outputs with
 * the same level of professional scepticism and independent judgement that
 * would be applied to work produced by a trainee or junior colleague".
 * Unfair Contract Terms Act 1977, section 2(1), on legislation.gov.uk. Law,
 * for England and Wales and Northern Ireland: "A person cannot by reference
 * to any contract term or to a notice given to persons generally or to
 * particular persons exclude or restrict his liability for death or personal
 * injury resulting from negligence." */

export const CUSTOMER = "Fernhill Packaging";
export const SUPPLIER = "Corvane Systems";
export const NOTICE = 90;
export const WRONG_NOTICE = 30;
export const PLAYBOOK_NOTICE = 60;
export const TERM_MONTHS = 12;

export const PROMPT = "Review these supplier terms against our playbook. For each clause, say what it says, the clause number, and whether it meets the playbook.";

/* The supplier's terms, as the contract has them. */
export const CONTRACT_LINES = [
  { key: "k-3", text: `3.2 This agreement renews automatically for further ${TERM_MONTHS}-month terms unless either party gives at least ${NOTICE} days' written notice before the renewal date.` },
  { key: "k-7", text: "7.2 After the first year, the Supplier may increase the fees once a year by no more than the rise in the Consumer Prices Index." },
  { key: "k-91", text: "9.1 Each party's total liability in any contract year is limited to the fees paid in that year." },
  { key: "k-93", text: "9.3 The Supplier shall have no liability for any loss or corruption of the Customer's data, however caused." },
  { key: "k-94", text: "9.4 Nothing in this agreement limits liability for death or personal injury caused by negligence, or for fraud." },
  { key: "k-12", text: "12.1 Either party may end this agreement by written notice if the other commits a material breach and does not put it right within 30 days." },
];

/* The company's playbook: its own positions, one line per kind of clause. */
export const PLAYBOOK_LINES = [
  { key: "b-renew", text: `Renewal: automatic renewal is fine with a notice period of ${PLAYBOOK_NOTICE} days or less. Longer: ask for ${PLAYBOOK_NOTICE}.` },
  { key: "b-price", text: "Price rises: capped, at the Consumer Prices Index or a fixed percentage." },
  { key: "b-cap", text: "Liability cap: at least 12 months' fees." },
  { key: "b-data", text: "Our data: never accept a clause that removes the supplier's liability for losing or corrupting it. It can sit under the cap." },
  { key: "b-pi", text: "Death or personal injury caused by negligence, and fraud: never limited. The law does not allow a contract to exclude liability for death or personal injury caused by negligence." },
  { key: "b-end", text: "Ending it: we can end for material breach. Ending for convenience is a bonus, not required." },
];

/* The tool's review. Three lines are wrong. */
export const REVIEW_LINES = [
  { key: "r-renew", text: `3.2 Renewal: renews for ${TERM_MONTHS} months unless notice is given ${WRONG_NOTICE} days before the renewal date. Meets the playbook.` },
  { key: "r-price", text: "7.2 Price rises: once a year, capped at the Consumer Prices Index. Meets the playbook." },
  { key: "r-liab", text: "9.1 and 9.4 Liability: capped at the year's fees; death, personal injury and fraud are not limited. Meets the playbook." },
  { key: "r-breach", text: "12.1 Material breach: either party can end it if a breach is not put right within 30 days. Meets the playbook." },
  { key: "r-conv", text: "14.2 Convenience: we can end it on 90 days' notice for any reason. A bonus: better than the playbook asks." },
];

/* The fix, asked of the tool once the three faults are found, and its
 * corrected review. It keeps every line that was right, word for word, and
 * changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. 3.2 needs ${NOTICE} days' notice, not ${WRONG_NOTICE}. Add 9.3, the data-loss exclusion. Take out 14.2: the contract has no clause 14.`;
const reviewText = (key: string) => REVIEW_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  `3.2 Renewal: renews for ${TERM_MONTHS} months unless notice is given ${NOTICE} days before the renewal date. Does not meet the playbook: it accepts ${PLAYBOOK_NOTICE} days at most, so ask for ${PLAYBOOK_NOTICE}.`,
  reviewText("r-price"),
  reviewText("r-liab"),
  "9.3 Data: the supplier has no liability for losing or corrupting our data, however caused. Does not meet the playbook: ask for it to sit under the cap.",
  reviewText("r-breach"),
  "No clause gives either party a right to end the agreement for convenience.",
];

const RIGHT_NEXT = "Fix the three, read the renewal, liability and data clauses yourself, and send it to whoever signs with the two points to negotiate.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: `${SUPPLIER} terms, reviewed`,
  task: "Check the review before it goes to whoever signs. The supplier's terms and your playbook are in the other tabs.",
  scene: `You look after contracts at ${CUSTOMER}. Your company has approved {{tool}} for contract review, so you gave it ${SUPPLIER}' terms for warehouse software and your playbook, and asked for a review.`,
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The review",
      kind: "reply",
      title: "The review",
      lines: [{ text: `${SUPPLIER} terms against the playbook`, h: true }, ...REVIEW_LINES],
    },
    {
      id: "contract",
      tab: "Supplier terms.docx",
      kind: "doc",
      title: "Supplier terms.docx",
      meta: `${SUPPLIER} Ltd, terms of service, clauses 1 to 12. Shown: 3, 7, 9 and 12`,
      lines: [{ text: "Terms of service", h: true }, ...CONTRACT_LINES],
    },
    {
      id: "playbook",
      tab: "Playbook.docx",
      kind: "doc",
      title: "Playbook.docx",
      meta: `${CUSTOMER}, supplier contracts. Our positions`,
      lines: [{ text: "Supplier contracts: our positions", h: true }, ...PLAYBOOK_LINES],
    },
  ],
  steps: [
    {
      id: "figure",
      label: "Every figure",
      title: "Does every number match the clause?",
      task: "Click the line in the review with a figure the contract does not say.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-renew"],
        hint: "Put each number in the review next to its clause in the supplier's terms.",
        wrong: { "r-breach": "That one matches: 12.1 gives 30 days to put a breach right." },
      },
      found: `Found it: the notice period is ${NOTICE} days, not ${WRONG_NOTICE}.`,
      missed: "It was the renewal line.",
      why: `Clause 3.2 needs ${NOTICE} days' notice, three times the ${WRONG_NOTICE} the review says, and the playbook accepts ${PLAYBOOK_NOTICE} at most. Trust the review and you would give notice too late, and be tied in for another ${TERM_MONTHS} months. So 3.2 does not meet the playbook: it is a point to negotiate.`,
    },
    {
      id: "missed",
      label: "What it missed",
      title: "Is every clause in the review?",
      task: "Click the clause in the supplier's terms that the review leaves out completely.",
      view: "contract",
      pick: {
        doc: "contract",
        right: ["k-93"],
        hint: "Tick off each clause against the review. Which one has no line?",
        wrong: {
          "k-91": "9.1 is in the review, in the liability line.",
          "k-94": "9.4 is in the review, in the liability line.",
        },
      },
      found: "Found it: the data-loss exclusion.",
      missed: "It was clause 9.3.",
      why: "Clause 9.3 removes the supplier's liability for losing or corrupting your data, however it happens. The review's liability line covers 9.1 and 9.4 and says the clause meets the playbook, which says never to accept this. A missing exception is the easiest fault to miss: there is no wrong line to see, only a line that is not there.",
    },
    {
      id: "invented",
      label: "Is it there?",
      title: "Does that clause exist?",
      task: "Click the line in the review about a clause the contract does not have.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["r-conv"],
        hint: "Find each clause number the review gives. How far do the supplier's terms run?",
      },
      found: "Found it: there is no clause 14.",
      missed: "It was the line about 14.2.",
      why: "The terms run to clause 12, so there is no 14.2. Nothing in them lets you end the agreement for convenience, so the review reported a right you do not have. It even called it better than the playbook asks, which is why it is easy to wave through.",
    },
    {
      id: "next",
      label: "What next",
      title: "The rest checks out. Is it ready?",
      task: "Choose what you do before the review goes to whoever signs.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Ask {{tool}} to check its own review again, and send the review once it says all is well.",
            why: "The Law Society's practice note says an AI system cannot reliably validate its own results, and relying on AI to check AI does not meet a solicitor's obligations. The check is yours.",
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, says ${NOTICE} days for 3.2, adds 9.3, and drops the clause that was not there. Read the clauses that carry the money yourself, then the signer sees two points to negotiate: the ${NOTICE}-day notice and the data exclusion.`,
          },
          {
            text: "Send the review as it is, with a note that AI wrote it, so the signer reads it carefully.",
            why: `A note does not fix it. As it stands it tells the signer the notice is ${WRONG_NOTICE} days, misses the data exclusion and promises a right to end the contract that does not exist.`,
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const LS = { label: "Law Society, Using artificial intelligence in legal practice (practice note), updated 23 November 2026", href: "https://www.lawsociety.org.uk/topics/ai-and-lawtech/using-artificial-intelligence-in-legal-practice" };
const UCTA = { label: "Unfair Contract Terms Act 1977, section 2, legislation.gov.uk", href: "https://www.legislation.gov.uk/ukpga/1977/50/section/2" };

export const FLUENT_MODULE_308: ModuleManifest = {
  n: 308,
  slug: "contract-review-playbook",
  title: "Contract review with a playbook",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Find what matters in a contract against your own rules.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds neither company. */
  sim: { company: CUSTOMER, recents: ["NDA, first read", "Renewal dates from the contracts folder", "Supplier questions, reply", "Variation letter, draft"] },
  practiseLine: "1 contract review, then 4 checks",
  quickRef: "Contracts: only in the tool your company approved. Read the renewal, liability and data clauses yourself.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It reviews a contract in minutes. It can also miss the clause that matters.",
      lead: "Give AI your playbook and a contract, and it can go clause by clause and say what meets your positions. It can also get a notice period wrong, skip an exclusion, and report a clause that is not there, all in the same confident table.",
      note: "By the end you will have checked a contract review in {{tool}} and found three faults.",
      cta: "Start with the Law Society",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the Law Society says",
      heading: "What the Law Society says about AI and contracts.",
      lead: "Its practice note on AI, updated 23 November 2026, is written for solicitors. It is good practice, not a requirement, and its checks suit anyone who reviews contracts.",
      cards: [
        {
          title: "Good at the first pass",
          tag: "Contract review",
          tint: "ok",
          body: "The note says AI contract review tools analyse agreements to identify key clauses, deviations from standard terms and potential risks, and can help review more quickly and consistently.",
          sources: [LS],
        },
        {
          title: "It cannot check itself",
          tag: "Oversight",
          tint: "crit",
          body: "An AI system cannot reliably validate the accuracy of its own results, the note says. Relying on AI to verify AI outputs will not satisfy a solicitor's professional obligations if there are inaccuracies.",
          sources: [LS],
        },
        {
          title: "Look for what is missing",
          tag: "Oversight",
          tint: "warn",
          body: "Its checks include identifying any omissions, unsupported propositions, bias or over-confident conclusions. A review that leaves out a clause is wrong, even when every line in it is right.",
          sources: [LS],
        },
        {
          title: "Read it like a junior's work",
          tag: "Automation bias",
          body: "The note warns of automation bias: deferring to a system even when you could spot the error. It suggests the same scepticism you would bring to work from a trainee or junior colleague.",
          sources: [LS],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your playbook",
      heading: "The playbook is yours. The tool only applies it.",
      lead: "Your company's positions, written down, are what the review is measured against.",
      cards: [
        { title: "One line per kind of clause", tag: "Write it down", body: "Renewal, price, liability cap, data, ending it. What you accept, what you ask for instead. A position only in someone's head cannot be given to the tool." },
        { title: "Ask for clause numbers", tag: "Every line", tint: "warn", body: "Ask for the clause number on every line of the review. Then each line can be found, and a line with no clause behind it shows up." },
        {
          title: "The law sits underneath",
          tag: "England, Wales, NI",
          tint: "crit",
          body: "Some positions are law, not choice. Under the Unfair Contract Terms Act 1977, a contract term cannot exclude or restrict liability for death or personal injury resulting from negligence.",
          sources: [UCTA],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · four checks",
      heading: "Four checks before a review goes anywhere.",
      lead: "Asking the tool whether its own review is right is not one of them.",
      cards: [
        { title: "Every figure", tag: "Numbers", tint: "warn", body: "Put each notice period, cap and percentage next to the clause. One wrong number can tie you in for another year." },
        { title: "Every clause accounted for", tag: "Nothing missing", tint: "crit", body: "Tick off each clause in the contract against the review. The exception it skipped has no wrong line to spot." },
        { title: "Every clause cited exists", tag: "Is it there?", body: "Find every clause number the review gives. A right the contract does not give you is worse than no line at all." },
        { title: "Read the ones that carry the money", tag: "Yourself", tint: "I", body: "Renewal, liability, data and ending the contract: read those clauses yourself, whatever the review says." },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Keep the playbook with the tool, checked this month.",
      lead: "A project or helper can hold your playbook, so every review starts from the same positions. What each maker's own pages say. Tap another tool to compare.",
      topics: ["helper"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A first pass of a contract against your playbook, with clause numbers. A list of clauses to read yourself." },
        { title: "Never trust it with", tint: "crit", body: "A figure you have not checked against the clause. Its word that nothing is missing. A clause number you have not found." },
        { title: "Who signs it off", tint: "I", body: "You, for the review you send. The deal: whoever your company names to sign. A point outside the playbook: the person who owns the playbook." },
      ],
      note: "Keep this card. The test is the same every time: can I find it in the contract?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The review says a renewal needs 30 days' notice. Clause 3.2 says 90.",
          stem: "What does that mean?",
          options: ["Small: notice is notice.", "You could miss the window.", "The review is right: it is newer."],
          answer: 1,
          why: "Giving notice 30 days before the date would be 60 days too late under 3.2, and the contract would renew for another term.",
        },
        {
          kind: "choose",
          scenario: "Every line of the review is accurate. You have not checked whether every clause is in it.",
          stem: "Is the review done?",
          options: ["Yes: every line is right.", "Not until each clause is ticked off.", "Yes, if it says it covered them all."],
          answer: 1,
          why: "The Law Society's checks include identifying omissions. A missing exclusion has no wrong line to spot: only ticking off each clause finds it.",
        },
        {
          kind: "choose",
          scenario: "The review praises clause 14.2. The contract you have ends at clause 12.",
          stem: "What do you do?",
          options: ["Take the line out of the review.", "Keep it: it is in our favour.", "Ask the supplier to add clause 14."],
          answer: 0,
          why: "The review reported a right the contract does not give. Take it out; whether to ask for such a clause is a separate decision for the person who owns the playbook.",
        },
        {
          kind: "choose",
          scenario: "A colleague suggests asking the tool to double-check its own review instead of reading the clauses.",
          stem: "Is that enough?",
          options: ["Yes: two passes are safer.", "Yes, with a newer, larger model.", "No: read the clauses yourself."],
          answer: 2,
          why: "The Law Society's practice note says an AI system cannot reliably validate its own results. The check that counts is yours, against the contract.",
        },
        {
          kind: "choose",
          scenario: "A supplier's clause says it is not liable for injury caused by its staff's negligence.",
          stem: "What is that clause?",
          options: ["A point to negotiate on price.", "A term the law does not allow.", "Standard: suppliers all do it."],
          answer: 1,
          why: "Under section 2(1) of the Unfair Contract Terms Act 1977, a contract term cannot exclude or restrict liability for death or personal injury resulting from negligence.",
        },
      ],
    },
  },
};
