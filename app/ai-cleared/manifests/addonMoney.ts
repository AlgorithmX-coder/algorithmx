import { forCopilot, type ModuleManifest, type ProveItem, type SpotPractise } from "../engine/types";

/* Add-on · I handle money or payments. Optional, and it does not count
 * towards the certificate: the account rule for money, two real traps, one
 * short practice (an invoice summary with one wrong amount), then three
 * questions. The rule is ours; outside bodies are linked only where they are
 * quoted. Every company is invented, and the practice leaves bank details
 * out. Sources checked 16 December 2026:
 * https://www.ukfinance.org.uk/policy-and-guidance/reports/annual-fraud-report-2026
 *   (UK Finance, Annual Fraud Report 2026, figures for 2025, pages 41 and
 *   42: industry figures from the banks' trade body, not guidance or law)
 * https://www.ncsc.gov.uk/report/impact-of-ai-on-cyber-threat
 *   (National Cyber Security Centre, The near-term impact of AI on the
 *   cyber threat, 24 January 2024: an assessment for anyone, not guidance
 *   or law)
 * https://support.microsoft.com/en-gb/office/frequently-asked-questions-about-copilot-in-excel-7a13758f-d61e-4a56-8440-f2c9a07802ec
 *   (Microsoft's own help page for people using Copilot in Excel) */

const UKF = { label: "UK Finance: Annual Fraud Report 2026 (industry figures)", href: "https://www.ukfinance.org.uk/policy-and-guidance/reports/annual-fraud-report-2026" };
const NCSC = { label: "NCSC: the near-term impact of AI on the cyber threat (assessment)", href: "https://www.ncsc.gov.uk/report/impact-of-ai-on-cyber-threat" };
const MS_XL = { label: "Microsoft: Copilot in Excel, frequently asked questions", href: "https://support.microsoft.com/en-gb/office/frequently-asked-questions-about-copilot-in-excel-7a13758f-d61e-4a56-8440-f2c9a07802ec" };

const INVOICE_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows supplier invoices in it. You asked {{tool}} to summarise an invoice before it is paid. One sentence in the summary does not match the invoice. Click it.",
  prompt: "Summarise this invoice before we pay it: who it is from, what it is for, the amounts and when it is due.",
  sentences: [
    "The invoice is from Brackwell Office Supplies Ltd, number INV-2291.",
    "It is for 40 boxes of paper and 12 toner cartridges.",
    "The amount to pay is £2,504.40, including VAT.",
    "Before VAT it comes to £1,712.00, and VAT at 20% adds £342.40.",
    "Payment is due by 15 January 2027.",
  ],
  errorIndex: 2,
  why: "£1,712.00 plus £342.40 is £2,054.40. The summary swapped two digits, so paid as written your company would send £450 too much. A total that reads well is still a number to check.",
  material: {
    title: "Invoice INV-2291, Brackwell Office Supplies",
    kind: "Invoice",
    sections: [
      { heading: "From", paragraphs: [{ text: "Brackwell Office Supplies Ltd. Invoice INV-2291, dated 16 December 2026." }] },
      { heading: "Items", paragraphs: [{ text: "40 boxes of A4 paper at £24.50: £980.00." }, { text: "12 toner cartridges at £61.00: £732.00." }] },
      { heading: "Totals", paragraphs: [{ text: "Subtotal: £1,712.00." }, { text: "VAT at 20%: £342.40." }, { text: "Total to pay: £2,054.40." }] },
      { heading: "Payment", paragraphs: [{ text: "Due by 15 January 2027, to the account on your supplier record." }] },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "A supplier emails: “Our bank has changed. Please use the new details below for this month's invoice.”",
    stem: "What do you do?",
    options: ["Ring them on the number you already hold first.", "Reply to the email and ask them to confirm it.", "Ask an AI tool whether the email looks genuine."],
    answer: 0,
    why: "A reply goes to whoever controls that email, and a well-written fake gives an AI tool nothing to catch. Only a call on the number you already hold reaches the real supplier.",
  },
  {
    kind: "choose",
    scenario: "You want an AI tool to sort this month's payroll queries, with names and pay in them.",
    stem: "Which account can they go in?",
    options: ["The company one, if your company allows pay details.", "Your personal one, with the surnames taken out.", "Either one, as long as you delete the chat after."],
    answer: 0,
    why: "Pay details need your company's yes even in the company account, and a personal account gets nothing from work. Deleting the chat afterwards does not undo sending it.",
  },
  {
    kind: "choose",
    scenario: "An AI summary of a supplier's statement says you owe £3,120.",
    stem: "Before you pay, what do you check?",
    options: ["Each amount against the statement itself.", "That the summary's total looks about right.", "A second summary from another AI tool."],
    answer: 0,
    why: "A swapped digit still looks about right: £3,120 and £3,210 are only £90 apart. Only the statement itself settles each amount.",
  },
];

export const ADDON_MONEY: ModuleManifest = {
  n: 23,
  slug: "money-and-payments",
  title: "Money and payments",
  minutes: 7,
  promise: "Keep pay and bank details in the right account, never change bank details from an email, and check every amount an AI tool gives you.",
  addon: { task: "I handle money or payments" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Invoices, payments, payroll and expenses.",
      lead: "If your work touches money, an AI tool can help with the paperwork. It also helps criminals write a fake invoice email that reads like the real thing. The account rule for money, two traps, then an invoice summary to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account money details can go in",
      lead: "The same rule as the course, with money in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not an invoice, a payslip, a bank statement or a customer's card." },
        { title: "The account your company gave you", tint: "warn", body: "Pay and bank details only if your company says so. Passwords and PINs never, in any account." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
      note: "Whatever a tool writes, the payment is still yours to check, and your company's payment checks still apply.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "Bank details that change by email",
      lead: "A supplier's email says their bank details have changed. The email is from a criminal who has broken into, or copied, the supplier's email.",
      cards: [
        { title: "What it costs", tint: "R", body: "In 2025, invoice and mandate scams, where a payment is redirected to a criminal's account, cost UK bank customers £41.3 million. £28 million of it, about two thirds, went from business accounts.", sources: [UKF] },
        { title: "Why it is harder to spot", tint: "warn", body: "AI can write the email for them. The NCSC's 2024 assessment says it can already be used to write convincing messages without the spelling and grammar mistakes that often give phishing away.", sources: [NCSC] },
        { title: "The habit", tint: "ok", body: "Never change bank details from an email or a message. Ring the supplier on the number you already hold, not one in the email." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "A total that reads right",
      lead: "An AI summary of an invoice or a statement reads well. A wrong number in it does not stand out.",
      cards: [
        { title: "Where it slips", tint: "warn", body: "A total, a VAT figure, a date, a decimal point, or two digits swapped round." },
        { title: "What the maker says", tint: "I", body: "{{copilot|Microsoft's help for Copilot in Excel says it “can sometimes make mistakes, misinterpret information, or produce inaccurate results.”|{{tool}} says so under the box where you type: it can make mistakes, so check every figure it gives you.}}", sources: [forCopilot(MS_XL)] },
        { title: "The habit", tint: "ok", body: "Check every amount, account number and date against the invoice or the sheet before anything is paid." },
      ],
    },
  ],
  tracks: {
    general: { practise: INVOICE_CHECK, prove: PROVE },
  },
};
