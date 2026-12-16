import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 350 · Advice on money, in plain words.
 * Picked by "I explain money products to people". The lasting skill: let
 * the tool make a letter plainer, then check every amount, date and
 * condition against the original, take out anything it added that nobody
 * decided, and keep advice and vulnerability with people.
 *
 * Practise: a home insurance claim decision letter and the tool's plain
 * version. Three faults are planted: the amount ignores the excess, the
 * instruction to keep the damaged floor is dropped, and a product
 * recommendation is added. The last check is what to do before it goes.
 *
 * The data rule (15 December): the letter holds a customer's name, address
 * and claim, so the scene says the company approved the tool for customer
 * letters. No health, pay or bank details. The insurer, the customer and the
 * figures are fictional. The phone number is in Ofcom's drama range.
 *
 * Sources, read 16 December 2026. Both are FCA good and poor practice pages
 * for the companies the FCA regulates. They are examples, not rules: the AI
 * page says they "do not create new requirements", and the consumer
 * understanding page says "Our full requirements and expectations are in
 * PRIN 2A.5 and Chapter 8 of our Finalised Guidance (FG22/5)". The copy says
 * so, and calls neither page a rule: the one use of "rules" points at the
 * Consumer Duty, PRIN 2A.5.
 * Consumer understanding, 13 March 2026: "Customers should have the
 * information they need, at the right time and presented in a way they can
 * understand."; "Firms place essential information upfront, highlight risks
 * and exclusions early"; "Good practice includes testing communications in a
 * proportionate way".
 * AI in financial services, 19 October 2026, updated 1 December 2026: good
 * practice "Staff reviewed all the changes before approving the final
 * wording."; area for improvement "Assuming AI outputs are clear without
 * testing them."; "Assuming an LLM can reliably identify vulnerability
 * without sufficient testing or safeguards." (an area for improvement; the
 * same page praises AI that spots "potential vulnerability indicators", so
 * the copy keeps the condition); and good practice "Maintaining auditable
 * records. Firms kept records of consumer prompts, outputs, model versions,
 * applied filters and escalation decisions."
 * FG22/5, Finalised Guidance on the Consumer Duty, July 2022, para 8.42:
 * "The rules under this outcome require firms to test communications where
 * appropriate." So testing is a requirement where appropriate, and doing it
 * proportionately is the good practice.
 * Dates: the letter is dated Wednesday 16 December 2026 and pays within 10
 * working days, by Monday 4 January 2027 at the latest (25 and 28 December
 * and 1 January are bank holidays). The inspection is Friday 18 December
 * 2026, before the payment is due. */

export const pounds = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* The claim: three items covered, one not, and the excess. */
export const COVERED = [
  { name: "drying out", amount: 1280 },
  { name: "kitchen floor", amount: 2160 },
  { name: "plaster and decorating", amount: 1000 },
];
export const PIPE = 420;
export const EXCESS = 250;
export const COVERED_TOTAL = COVERED.reduce((t, c) => t + c.amount, 0);
export const PAY = COVERED_TOTAL - EXCESS;
export const FLOOR = COVERED.find((c) => c.name === "kitchen floor")!.amount;
export const LETTER_DATE = "Wednesday 16 December 2026";
export const INSPECTION = "Friday 18 December 2026";
export const PHONE = "0117 496 0123";

export const PROMPT = "Rewrite this claim decision letter for Ms Firth in plain English. Keep every amount, date and condition.";

export const DECISION_LINES = [
  { key: "o-decision", text: "We have assessed your claim under Section 2 (Escape of water) of your home policy, and we accept it in part." },
  { key: "o-items", text: `Covered: ${COVERED.map((c) => `${c.name} ${pounds(c.amount)}`).join(", ")}. Total covered: ${pounds(COVERED_TOTAL)}.` },
  { key: "o-pipe", text: `Not covered: repair of the burst pipe, ${pounds(PIPE)}. Section 2 excludes the cost of repairing the part that failed.` },
  { key: "o-excess", text: `Your policy excess of ${pounds(EXCESS)} applies. We will pay ${pounds(PAY)} within 10 working days of this letter.` },
  { key: "o-floor", text: `Please keep the damaged flooring until our loss adjuster inspects it on ${INSPECTION}. If it is thrown away before then, we may not be able to pay for it.` },
  { key: "o-q", text: `Questions: call us on ${PHONE}.` },
];

export const PLAIN_LINES = [
  { key: "p-decision", text: "We have accepted part of your claim for the water damage in your kitchen." },
  { key: "p-items", text: `What we cover: ${COVERED.map((c) => `${c.name} ${pounds(c.amount)}`).join(", ")}, total ${pounds(COVERED_TOTAL)}.` },
  { key: "p-pipe", text: `We cannot pay for repairing the pipe itself (${pounds(PIPE)}). Your policy covers damage caused by escaping water, not fixing the part that failed.` },
  { key: "p-pay", text: `We will pay you ${pounds(COVERED_TOTAL)} within 10 working days.` },
  { key: "p-advice", text: "To protect your home in future, we recommend upgrading to Home Plus cover, which includes pipe repairs." },
  { key: "p-q", text: `If you have any questions, call us on ${PHONE}.` },
];

/* Every decision line except the flooring has a counterpart in the plain
 * version, so the second check has one answer (a test checks this).
 *
 * The fix, asked of the tool once the three faults are found, and its
 * corrected version. It keeps every line the plain version had right, word
 * for word, and changes only the three faults (a test checks this). */
export const FIX_ASK = `Three fixes, and change nothing else. Take off the ${pounds(EXCESS)} excess: we pay ${pounds(PAY)}. Put back that she must keep the damaged flooring until the inspection on ${INSPECTION}. Take out the Home Plus line.`;
const plainText = (key: string) => PLAIN_LINES.find((l) => l.key === key)!.text;
export const CORRECTED_LINES = [
  plainText("p-decision"),
  plainText("p-items"),
  plainText("p-pipe"),
  `Your policy excess of ${pounds(EXCESS)} comes off, so we will pay you ${pounds(PAY)} within 10 working days.`,
  `Please keep the damaged flooring until our loss adjuster inspects it on ${INSPECTION}. If it is thrown away before then, we may not be able to pay for it.`,
  plainText("p-q"),
];

const RIGHT_NEXT = "Fix the three points, check every line against the decision letter, and get the wording approved the way your company says before it goes.";

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Claim decision, plain version",
  task: "Check the plain version before it goes to the customer. The decision letter is in the next tab.",
  scene: "You handle home insurance claims at Brackenholt Insurance. Your company has approved {{tool}} for customer letters, so you gave it the decision letter for Ms Firth's escape of water claim and asked for a plainer version.",
  prompt: PROMPT,
  docs: [
    {
      id: "reply",
      tab: "The plain version",
      kind: "reply",
      title: "The plain version",
      lines: [{ text: "Dear Ms Firth, your claim", h: true }, ...PLAIN_LINES],
    },
    {
      id: "decision",
      tab: "Decision letter.docx",
      kind: "doc",
      title: "Decision letter.docx",
      meta: `Ms D Firth, 4 Linnet Close. Escape of water, kitchen. ${LETTER_DATE}`,
      lines: [{ text: "Claim decision", h: true }, ...DECISION_LINES],
    },
  ],
  steps: [
    {
      id: "pay",
      label: "Check every figure",
      title: "Is that the right amount?",
      task: "Click the line in the plain version with a figure the decision does not support.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["p-pay"],
        hint: "Put each amount next to the decision letter. What comes off the total?",
        wrong: { "p-items": "Those figures match the decision letter. Look at what she is actually paid." },
      },
      found: `Found it: the excess has gone, so it says ${pounds(COVERED_TOTAL)}.`,
      missed: "It was the payment line.",
      why: `The covered items come to ${pounds(COVERED_TOTAL)}, and the ${pounds(EXCESS)} excess comes off, so the payment is ${pounds(PAY)}. The plain version promises to pay ${pounds(COVERED_TOTAL)}: ${pounds(EXCESS)} more than the decision, and it never mentions the excess.`,
    },
    {
      id: "dropped",
      label: "What it dropped",
      title: "Anything she must do?",
      task: "Click the line in the decision letter that the plain version leaves out completely.",
      view: "decision",
      pick: {
        doc: "decision",
        right: ["o-floor"],
        hint: "Look for something the customer has to do, with a date.",
        wrong: { "o-excess": "The payment is in the plain version, with the wrong amount: you found that in the first check." },
      },
      found: "Found it: keep the flooring until the inspection.",
      missed: "It was the line about keeping the flooring.",
      why: `The decision asks her to keep the damaged flooring until the loss adjuster's visit on ${INSPECTION}. Without that line she may throw it out and put the ${pounds(FLOOR)} for the floor at risk. A plainer letter that drops what she must do is not clearer.`,
    },
    {
      id: "advice",
      label: "No new advice",
      title: "Did anyone decide to say that?",
      task: "Click the line in the plain version that nobody asked for.",
      view: "reply",
      pick: { doc: "reply", right: ["p-advice"], hint: "Read for anything the decision letter does not say at all." },
      found: "Found it: a recommendation nobody made.",
      missed: "It was the Home Plus line.",
      why: "The tool added a product recommendation to a claims letter. Nobody decided she needs Home Plus. Whether any product suits her is for the right person to judge, through your company's process, not a line added while making the words plainer.",
    },
    {
      id: "next",
      label: "What next",
      title: "It reads well now. Is it ready?",
      task: "Choose what you do before it goes to Ms Firth.",
      view: "reply",
      choose: {
        stem: "What do you do next?",
        options: [
          {
            text: "Send it now: it is much plainer than the decision letter, so she will understand it better.",
            why: `Plainer is not the same as right: as it stands it promises ${pounds(EXCESS)} too much and drops the flooring. The FCA lists assuming AI output is clear without testing it as an area to improve.`,
          },
          {
            text: RIGHT_NEXT,
            right: true,
            why: `Corrected, it keeps every line it had right, says ${pounds(PAY)} after the ${pounds(EXCESS)} excess, puts back the date for the flooring and takes out the Home Plus line. Check it against the decision again. In the FCA's good practice example, staff reviewed all the changes before approving the final wording.`,
          },
          {
            text: "Send both letters together, so she can read whichever one she finds easier.",
            why: `The two letters would disagree on the payment by ${pounds(EXCESS)}, and only one tells her to keep the flooring. Two versions of one decision confuse rather than help.`,
          },
        ],
      },
      follow: { you: FIX_ASK, reply: CORRECTED_LINES },
    },
  ],
};

const CU = { label: "FCA, Consumer understanding: good practice and areas for improvement, 13 March 2026", href: "https://www.fca.org.uk/publications/good-and-poor-practice/consumer-understanding-good-practice-areas-improvement" };
const FG22_5 = { label: "FCA, FG22/5 Consumer Duty guidance, July 2022", href: "https://www.fca.org.uk/publication/finalised-guidance/fg22-5.pdf" };
const AI = { label: "FCA, AI in financial services: good practice and areas for improvement, October 2026", href: "https://www.fca.org.uk/publications/good-and-poor-practice/ai-financial-services-good-practice-and-areas-improvement" };

export const FLUENT_MODULE_350: ModuleManifest = {
  n: 350,
  slug: "money-advice-plain-words",
  title: "Advice on money, in plain words",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [5],
  promise: "Explain a product or a decision clearly, and keep the advice yours.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Brackenholt Insurance", recents: ["Renewal letter, plainer", "Complaint reply, first draft", "Claims guide for customers", "Policy wording explained"] },
  practiseLine: "1 plain letter, then 4 checks",
  quickRef: "Customer letters: only in the tool your company approved. Advice and vulnerability stay with people.",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "It makes a letter plain in seconds. The decision in it is still yours.",
      lead: "AI can turn a dense decision letter into plain words a customer can follow. It can also drop the excess from an amount, lose a date the customer must meet and add a recommendation nobody made, and the letter reads better than before. Plain is only good when it is still right.",
      note: "By the end you will have checked a plain version of a claim letter in {{tool}} and found three faults.",
      cta: "Start with the FCA",
    },
    {
      kind: "cards",
      eyebrow: "Learn · what the FCA says",
      heading: "What the regulator expects, and what it has seen.",
      lead: "Two FCA pages of good and poor practice, for the companies it regulates. They are examples, not new requirements. The rules on clear communication are in the Consumer Duty, PRIN 2A.5 in the FCA Handbook.",
      cards: [
        {
          title: "Information they can use",
          tag: "Consumer understanding",
          body: "The FCA says customers should have the information they need, at the right time and presented in a way they can understand. Its good practice examples put essential information up front and highlight risks and exclusions early.",
          sources: [CU],
        },
        {
          title: "Clearer, with a person checking",
          tag: "AI good practice",
          tint: "warn",
          body: "In the FCA's example of AI making customer letters clearer, staff reviewed all the changes before approving the final wording. It lists assuming AI outputs are clear without testing them as an area to improve.",
          sources: [AI],
        },
        {
          title: "People spot vulnerability",
          tag: "Area to improve",
          tint: "crit",
          body: "The FCA lists assuming an AI model can reliably identify vulnerability, without enough testing or safeguards, as an area to improve. If a customer tells you about their circumstances, your company's process applies, whatever the tool says.",
          sources: [AI],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · plain and right",
      heading: "Plainer words, the same letter.",
      lead: "Four checks before a plain version goes anywhere.",
      cards: [
        { title: "Same facts, plainer words", tag: "Every figure", tint: "warn", body: "Put the plain version next to the original and check each amount, date and condition. A plain letter that changes a fact is a different decision." },
        { title: "Lead with what matters", tag: "Up front", body: "The decision, the amount, and anything the customer must do, with the date. Then the reasons. Exclusions go early, not at the bottom." },
        { title: "Nothing nobody decided", tag: "No new advice", tint: "crit", body: "Asked for plainer words, a tool may add a recommendation, an offer or a reassurance. Take it out. Advice and offers come from the right person, through your company's process." },
        {
          title: "Say who did what",
          tag: "Auditable records",
          body: "In the FCA's good practice, companies kept auditable records of prompts, outputs, model versions and escalation decisions. Keep a note of what the tool drafted and what you changed and approved.",
          sources: [AI],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · keep the advice yours",
      heading: "Explaining is not recommending.",
      lead: "The tool helps you say it. What you say is still decided by people.",
      cards: [
        { title: "Explain how it works", tag: "Plain words", tint: "ok", body: "What the product does, what it costs, what it leaves out, and what happens if things change. The tool can help you say that clearly." },
        { title: "The advice is a person's", tag: "Your process", tint: "crit", body: "Whether a product suits this customer is a judgement for the right person, through your company's process. A tool rewriting a letter cannot make it." },
        { title: "Test it on real readers", tag: "Before a template", body: "Under the Consumer Duty, the FCA's guidance says companies must test communications where appropriate, and its good practice is to do it in a proportionate way. A plain template nobody outside your team has read is not yet known to be clear.", sources: [FG22_5, CU] },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Letters and files in your tool.",
      lead: "What each maker's own pages say about reading the files you give it. Tap another tool to compare.",
      topics: ["files"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "A plainer first draft of a letter you already have. A list of the words a customer may not know." },
        { title: "Never trust it with", tint: "crit", body: "An amount, date or condition you have not checked against the original. A recommendation the customer did not ask for. Spotting that a customer may be vulnerable." },
        { title: "Who signs it off", tint: "I", body: "You, for every line you send. Advice: the right person, through your company's process. The final wording: whoever your company names to approve it." },
      ],
      note: "Keep this card. The test is the same every time: is it still the same decision?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "Covered items come to £3,860, and the policy excess is £340.",
          stem: "What does the letter say you pay?",
          options: ["£3,860: the covered total.", "£3,520: the excess comes off.", "£4,200: the excess is added."],
          answer: 1,
          why: "£3,860 less the £340 excess is £3,520. A letter saying £3,860 promises £340 the customer will not get.",
        },
        {
          kind: "choose",
          scenario: "The tool's plain version of a mortgage letter ends: \"This product is the best choice for you.\"",
          stem: "What do you do with that line?",
          options: ["Take it out: it is advice nobody gave.", "Keep it: it sounds friendly.", "Soften it to say a good choice."],
          answer: 0,
          why: "That line is a recommendation. Advice comes from the right person through your company's process, not from a tool making words plainer.",
        },
        {
          kind: "choose",
          scenario: "A customer's email says her partner died last month. The tool's summary does not mention it.",
          stem: "What do you do?",
          options: ["Trust the summary: it read it.", "Ask the tool if she is vulnerable.", "Follow your process for it."],
          answer: 2,
          why: "The FCA lists assuming an AI model can reliably spot vulnerability, without enough testing or safeguards, as an area to improve. You read it, so your company's process applies.",
        },
        {
          kind: "choose",
          scenario: "Your team's new plain claims letter came from the tool. Nobody outside the team has read it.",
          stem: "Is it clear to customers?",
          options: ["Yes: the tool wrote it plainly.", "Not known until it is tested.", "Yes, if it is shorter."],
          answer: 1,
          why: "Under the Consumer Duty, the FCA says companies must test communications where appropriate, in a proportionate way. It lists assuming AI outputs are clear without testing them as an area to improve.",
        },
        {
          kind: "choose",
          scenario: "You rewrote a decision letter with the tool and approved the final wording.",
          stem: "What do you keep a note of?",
          options: ["What it drafted and what you changed.", "Nothing: you approved it yourself.", "Only the final letter that you sent out."],
          answer: 0,
          why: "The FCA's good practice includes keeping auditable records of prompts and outputs. A note of what the tool drafted and what you changed shows who did what.",
        },
      ],
    },
  },
};
