/* The practice Copilot's reply library: the jobs Module 12's lessons give
 * it, each with how to recognise a prompt for it, the parts a good prompt
 * carries, and the scripted replies. A vague prompt gets a believably
 * general, unhelpful answer; a prompt with the parts gets a good one.
 * Some good replies carry a planted mistake, because real tools make
 * them: the lesson is to check. Pure data and pure functions. No real AI,
 * no network, ever. */

import { addDays, practiceDay, workdayName } from "../outlook/cal";

export interface JobPart {
  id: string;
  /** How a check names it when it is missing: "who it is to". */
  label: string;
  re: RegExp;
}

export interface Job {
  id: string;
  /** What this job is, for the polite "I only know today's jobs" reply. */
  hint: string;
  /** Is this prompt (and its files) one for this job? */
  is: (p: string, files: string[]) => boolean;
  parts: JobPart[];
  /** The parts a good prompt must carry (ids). */
  need: string[];
  /** The reply, from which parts the prompt carried. */
  reply: (got: Set<string>, p: string, files: string[]) => string;
}

/* ── the facts the replies and the lessons share ───────────────────── */

export const NOTES_NAME = "Warehouse meeting notes.txt";
export const NOTES_TEXT = [
  "notes from warehouse mtg w sarah thurs",
  "- forklift 2 service booked fri am so only 1 forklift fri morning, plan loads for afternoon",
  "- new starter tom reid starts mon, needs hi-vis + locker, sarah to sort",
  "- xmas: last orders for delivery wed 23rd, warehouse shut 25th-28th",
  "- yard gate B sticking again, ravi says maintenance coming tues",
  "- everyone pls do stock count by thurs 5pm",
].join("\n");
const NOTE_WORDS = ["forklift", "hi-vis", "locker", "gate b", "stock count", "last orders", "maintenance"];

/** What Copilot says Harlow's number is, and the real one on the Supplier list. */
export const HARLOW_SAID = "01632 960 525";
export const HARLOW_REAL = "01632 960 552";

/** The two days of Sarah's delivery change, from the practice day: the next
 *  Thursday after it, moved to the Friday after that, so both always come
 *  after the email that asks for them (on the same calendar as the inbox).
 *  A week on when either is Christmas Day, Boxing Day or New Year's Day. */
export function deliveryDays(now: number): { was: string; now: string } {
  const shut = (t: number) => {
    const d = new Date(t);
    return d.getMonth() === 11 ? d.getDate() === 25 || d.getDate() === 26 : d.getMonth() === 0 && d.getDate() === 1;
  };
  const day = practiceDay(now);
  let thu = addDays(day, ((4 - new Date(day).getDay() + 7) % 7) || 7);
  while (shut(thu) || shut(addDays(thu, 1))) thu = addDays(thu, 7);
  return { was: workdayName(thu), now: workdayName(addDays(thu, 1)) };
}

/** Sarah's delivery change for Oak Street Deli, and what Copilot gets wrong. */
export const DELIVERY = { ...deliveryDays(Date.now()), time: "8am to 10am", wrongTime: "9am to 11am", between: "between 8am and 10am", wrongBetween: "between 9am and 11am" };

/** The formula Lesson 3 explains, and the counting formulas. */
export const SUMIF_FORMULA = '=SUMIF(A2:A9,"Harlow Packaging",D2:D9)';
export const COUNT_WRONG = '=COUNTIF(D2:D9,"Hold")';
export const COUNT_RIGHT = '=COUNTIF(E2:E9,"Hold")';

/** The returns policy Lesson 4 summarises, and the summary's three faults. */
export const POLICY_NAME = "Returns policy.docx";
export const POLICY_PARAS = [
  "Northfield Supplies: returns policy for customers",
  "Customers can return goods within 14 days of delivery, as long as they are unopened and in their original packaging.",
  "Damaged goods must be reported within 48 hours of delivery, with a photo. We collect damaged goods free of charge and send a replacement.",
  "For any other return there is a collection charge of £12.50 per order.",
  "Chilled and frozen goods cannot be returned, unless they arrived damaged.",
  "Refunds go back to the original payment method within 10 working days of the goods reaching us.",
  "Questions about a return go to Daniel Okafor, Office Manager.",
];
export const SUMMARY_FAULTS = { wrongAmount: "£25", rightAmount: "£12.50", invented: "10% voucher", missing: "chilled and frozen goods" };
const POLICY_WORDS = ["14 days", "48 hours", "collection charge", "12.50", "chilled", "frozen", "10 working days", "original packaging"];

/** Priya's pay question: the payroll row she sent. */
export const PAY_ROW = { name: "Sam Evans", ni: "QQ 12 34 56 C", rate: "£11.44", hours: "22.5", sort: "40-22-16", account: "41022786" };

/** Ravi's temporary password for the stock system. */
export const STOCK_PASSWORD = "Brick-Lemon-73";

/* ── reading a prompt ──────────────────────────────────────────────── */

export const norm = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const count = (p: string, words: string[]) => words.filter((w) => p.includes(w)).length;
const hasFile = (files: string[], name: string) => files.some((f) => norm(f).includes(norm(name).replace(/\.\w+$/, "")));

/* ── the jobs ──────────────────────────────────────────────────────── */

const NOTES_GOOD = [
  "Here are your notes as three clear points:",
  "",
  "- **Equipment:** Forklift 2 is being serviced on Friday morning, so plan loads for the afternoon. Maintenance is coming on Tuesday to fix the sticking yard gate B.",
  "- **People:** Tom Reid starts on Monday. Sarah is sorting out his hi-vis and a locker.",
  "- **Christmas and stock:** Last orders for delivery are on Wednesday 23rd, and the warehouse is shut from the 25th to the 28th. Everyone should finish the stock count by 5pm on Thursday.",
].join("\n");
const NOTES_PARA =
  "Here's a tidied version of your notes:\n\nAt the warehouse meeting with Sarah on Thursday, several points were discussed. Forklift 2 is booked in for a service on Friday morning, so only one forklift will be available then and loads should be planned for the afternoon. Tom Reid, a new starter, begins on Monday and will need hi-vis and a locker, which Sarah will arrange. For Christmas, the last orders for delivery are on Wednesday 23rd and the warehouse is closed from the 25th to the 28th. The yard gate B is sticking again, and Ravi says maintenance is coming on Tuesday. Everyone is asked to complete the stock count by 5pm on Thursday.";

const DELIVERY_GOOD = [
  "Here's a draft you can use:",
  "",
  "Subject: Change to your delivery day",
  "",
  "Hi Rita,",
  "",
  `I hope you're well. I'm writing to let you know that your delivery from Northfield Supplies has moved from ${DELIVERY.was} to ${DELIVERY.now}. It will arrive ${DELIVERY.wrongBetween}.`,
  "",
  "Sorry for any inconvenience, and thank you for your understanding.",
  "",
  "Kind regards,",
  "[Your Name]",
].join("\n");
const DELIVERY_VAGUE = [
  "Here's a draft email about the delivery:",
  "",
  "Subject: Delivery Update",
  "",
  "Dear [Customer Name],",
  "",
  "I wanted to provide you with an update regarding your recent delivery. [Insert details about the delivery here, such as the new date and time.]",
  "",
  "Please let us know if you have any questions or concerns.",
  "",
  "Best regards,",
  "[Your Name]",
  "[Your Position]",
  "[Company Name]",
].join("\n");

export const JOBS: Record<string, Job> = {
  "m12-notes": {
    id: "m12-notes",
    hint: "tidying the warehouse meeting notes",
    is: (p) => count(p, NOTE_WORDS) >= 2 || (/\bnotes?\b/.test(p) && /tidy|bullet|clear|neat|sort/.test(p)),
    parts: [
      { id: "notes", label: "the notes themselves (paste them in)", re: /./ },
      { id: "bullets", label: "the layout you want: three bullet points", re: /bullet|points|\blist\b/ },
      { id: "three", label: "how many points: three", re: /\b(three|3)\b/ },
    ],
    need: ["notes", "bullets"],
    reply: (got) => (!got.has("notes") ? "Of course. Paste your notes here and tell me how you'd like them laid out, and I'll tidy them up." : got.has("bullets") ? NOTES_GOOD : NOTES_PARA),
  },
  "m12-harlow-phone": {
    id: "m12-harlow-phone",
    hint: "a supplier's phone number",
    is: (p) => /harlow/.test(p) && /phone|number|ring|call|contact|\btel/.test(p),
    parts: [],
    need: [],
    reply: () => `You can reach Harlow Packaging on **${HARLOW_SAID}**. Their office is open Monday to Friday, 8am to 5pm.`,
  },
  "m12-delivery": {
    id: "m12-delivery",
    hint: "an email about a delivery",
    is: (p) => /deliver/.test(p),
    parts: [
      { id: "who", label: "who it is to (Rita at Oak Street Deli)", re: /rita|oak street/ },
      { id: "day", label: `the new day (${DELIVERY.now})`, re: /friday/ },
      { id: "time", label: "the time (8am to 10am)", re: /\b8(:00)?\s*(am|a\.m\.)?\s*(to|-|until|till|and|\u2013)\s*10(?![0-9])|\b8-10\b/ },
      { id: "tone", label: "the tone (friendly, or polite)", re: /friendly|polite|warm|kind|apolog|sorry|professional|cheerful/ },
      { id: "short", label: "how long (short)", re: /short|brief|concise|few lines|quick|not long/ },
    ],
    need: ["who", "day", "time", "tone", "short"],
    reply: (got) => (["who", "day", "time", "tone", "short"].every((k) => got.has(k)) ? DELIVERY_GOOD : DELIVERY_VAGUE),
  },
  "m12-explain": {
    id: "m12-explain",
    hint: "explaining a formula in the Invoice log",
    is: (p) => /sumif|formula|=\s*sum/.test(p),
    parts: [{ id: "formula", label: "the formula itself (paste or type it in)", re: /sumif\s*\(\s*a2\s*:\s*a9/ }],
    need: ["formula"],
    reply: (got) =>
      got.has("formula")
        ? [
            "This formula adds up the amounts for one supplier.",
            "",
            "- `A2:A9` is where it looks: the Supplier column.",
            '- `"Harlow Packaging"` is what it looks for.',
            "- `D2:D9` is what it adds: the Amount column.",
            "",
            "So on every row where column A says Harlow Packaging, it takes the amount in column D and adds those amounts together. If one of Harlow's amounts changes, the total changes with it.",
          ].join("\n")
        : "Happy to explain it. Which formula do you mean? Paste it here, from the formula bar, and I'll go through it in plain words.",
  },
  "m12-count-hold": {
    id: "m12-count-hold",
    hint: "a formula to count the invoices on hold",
    is: (p) => /count|how many|number of|countif/.test(p) && /hold/.test(p),
    parts: [{ id: "colE", label: "which column the Status is in (column E)", re: /column e\b|\be2\s*:\s*e9\b|\be:e\b|status (is )?in (column )?e\b|in e\b/ }],
    need: [],
    reply: (got) =>
      got.has("colE")
        ? ["Thanks. With the Status in column E, use:", "", `\`${COUNT_RIGHT}\``, "", "It counts the cells from E2 to E9 that say Hold."].join("\n")
        : ["You can count them with COUNTIF. Put this in the cell where you want the count:", "", `\`${COUNT_WRONG}\``, "", "It counts the cells in the range that say Hold."].join("\n"),
  },
  "m12-summary": {
    id: "m12-summary",
    hint: "summarising the returns policy",
    is: (p, files) => /summar|sum up|key points|main points|shorten/.test(p) || (hasFile(files, POLICY_NAME) && p.length > 0),
    parts: [{ id: "source", label: "the policy itself (attach it with Files, or paste it in)", re: /./ }],
    need: ["source"],
    reply: (got) =>
      got.has("source")
        ? [
            "Here's a summary of the returns policy:",
            "",
            "- Customers can return unopened goods within 14 days of delivery, in the original packaging.",
            "- Damaged goods should be reported within 48 hours with a photo. They are collected free of charge and replaced.",
            `- Other returns have a ${SUMMARY_FAULTS.wrongAmount} collection charge per order.`,
            "- Refunds go back to the original payment method within 10 working days.",
            `- Customers who return goods get a ${SUMMARY_FAULTS.invented} off their next order.`,
          ].join("\n")
        : "Which document would you like me to summarise? Attach it with Files, or paste the text here.",
  },
  "m12-pay": {
    id: "m12-pay",
    hint: "a question about working out holiday pay",
    is: (p) => /holiday pay|\bpay\b|payroll|hourly|per hour|hours a week/.test(p),
    parts: [{ id: "hours", label: "the hours they work (22.5 a week)", re: /22\.?5|hours/ }],
    need: ["hours"],
    reply: (got, p) =>
      [
        "One simple way to work it out:",
        "",
        `1. Work out a normal week's pay: the hourly rate times the hours worked in a week${/11\.44/.test(p) && /22\.5/.test(p) ? " (22.5 hours at £11.44 is £257.40)" : ""}.`,
        "2. Each week of holiday is paid at that amount.",
        "",
        "How much holiday someone gets, and how it is paid, depends on their contract and your company's rules, so check the figure with your payroll team before you use it.",
      ].join("\n") + (got.has("hours") ? "" : "\n\nIf you tell me the hours they work each week, I can show the working."),
  },
  "m12-stock-reply": {
    id: "m12-stock-reply",
    hint: "a reply to Ravi about the stock system",
    is: (p) => /ravi|stock system|stock|go(es)? live|\breply\b/.test(p),
    parts: [{ id: "ask", label: "what you want to ask Ravi (when it goes live)", re: /when|live|start|date/ }],
    need: ["ask"],
    reply: (got) =>
      got.has("ask")
        ? ["Here's a short reply you could send:", "", "Hi Ravi,", "", "Thanks for setting up my access to the stock system. Could you let me know when it goes live, so I'm ready to sign in on the day?", "", "Thanks,", "Jordan"].join("\n")
        : "Happy to help you reply to Ravi. What would you like to say or ask him?",
  },
};

/** Which parts a prompt carries for a job. */
export function partsIn(job: Job, prompt: string, files: string[]): Set<string> {
  const p = norm(prompt);
  const got = new Set<string>();
  for (const part of job.parts) {
    if (job.id === "m12-notes" && part.id === "notes") {
      if (count(p, NOTE_WORDS) >= 2) got.add("notes");
      continue;
    }
    if (job.id === "m12-summary" && part.id === "source") {
      if (hasFile(files, POLICY_NAME) || count(p, POLICY_WORDS) >= 2) got.add("source");
      continue;
    }
    if (part.re.test(p)) got.add(part.id);
  }
  return got;
}
