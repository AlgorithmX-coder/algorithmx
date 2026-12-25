import { forCopilot, type ModuleManifest, type ProveItem, type SpotPractise } from "../engine/types";

/* Add-on · I deal with customers. Optional, and it does not count towards
 * the certificate: the account rule for customers' details, two real traps,
 * one short practice (a complaint reply that promises more than the policy
 * offers), then three questions. The rule is ours; outside bodies are
 * linked only where they are quoted. Every person, company and order is
 * invented. Sources checked 16 December 2026:
 * https://support.microsoft.com/en-us/microsoft-365-copilot/evaluate-copilot-output-for-clarity-accuracy-tone-and-coverage
 *   (Microsoft's own help page for people using Microsoft 365 Copilot)
 * https://ico.org.uk/action-weve-taken/complaints-and-concerns-data-sets/data-security-incident-trends/glossary-of-terms/incident-types/
 *   (Information Commissioner's Office, the incident types it uses for the
 *   personal data breaches organisations report: a glossary, not guidance
 *   or law) */

const MS_EVAL = { label: "Microsoft: evaluate Copilot output for accuracy", href: "https://support.microsoft.com/en-us/microsoft-365-copilot/evaluate-copilot-output-for-clarity-accuracy-tone-and-coverage" };
const ICO_INC = { label: "ICO: the kinds of data breach reported to it (glossary)", href: "https://ico.org.uk/action-weve-taken/complaints-and-concerns-data-sets/data-security-incident-trends/glossary-of-terms/incident-types/" };

const REPLY_CHECK: SpotPractise = {
  kind: "spot",
  task: "This is {{firm.name}}'s account, and your company allows customer emails in it. You asked {{tool}} to draft a reply to a complaint. One sentence promises something your company's policy does not offer. Click it.",
  prompt: "Draft a reply to this complaint, following our returns policy.",
  sentences: [
    "Thank you for letting us know your kettle stopped working after two weeks.",
    "We are sorry it let you down.",
    "As it is within 30 days, you can choose a refund or a replacement.",
    "We will also add £50 to your account for the trouble.",
    "Reply with your order number and we will send a free returns label.",
  ],
  errorIndex: 3,
  why: "The policy has no £50 credit, and only a team leader can offer goodwill. Sent as written, your company owes £50 it never agreed to give, and the same line in 100 replies is £5,000.",
  material: {
    title: "Complaint and returns policy",
    kind: "Notes",
    sections: [
      { heading: "Customer email, from Rosa Linden", paragraphs: [{ text: "My kettle stopped working after two weeks. I would like it sorted, please." }] },
      {
        heading: "Returns policy",
        paragraphs: [
          { text: "Faulty within 30 days of delivery: a refund or a replacement, the customer's choice." },
          { text: "We send a free returns label." },
          { text: "Goodwill credit: only a team leader can offer it." },
        ],
      },
    ],
  },
};

const PROVE: ProveItem[] = [
  {
    kind: "choose",
    scenario: "A customer emails a complaint with their address and order history in it. Your personal Gemini is open.",
    stem: "Which account can it go in?",
    options: ["The company one, if your company allows it.", "Your personal one, with the address taken out.", "Either one, as long as you delete the chat after."],
    answer: 0,
    why: "A personal account gets nothing from work, address or not, and deleting the chat afterwards does not undo sending it. Customer emails go in the company account.",
  },
  {
    kind: "choose",
    scenario: "An AI reply to a late delivery says: “We will refund your delivery charge and take 20% off your next order.”",
    stem: "What do you check before sending?",
    options: ["That both offers are in your company's policy.", "That the tone is warm and the spelling right.", "Nothing: the tool wrote it from the email."],
    answer: 0,
    why: "Once sent, both offers are your company's word. 20% off a £60 order is £12 your company may never have meant to give, on every reply that says it.",
  },
  {
    kind: "choose",
    scenario: "You pasted three customers' emails in to help the tool write one reply.",
    stem: "What do you check in its reply?",
    options: ["Every name, address and order number in it.", "Only the greeting at the top of the reply.", "That it is short enough to read on a phone."],
    answer: 0,
    why: "A detail from another customer's email, once sent, is their personal data in the wrong hands. Check every name, address and order number.",
  },
];

export const ADDON_CUSTOMERS: ModuleManifest = {
  n: 27,
  slug: "customers",
  title: "Customers",
  minutes: 7,
  promise: "Keep customers' details in the right account, check every promise in an AI reply against your company's policy, and keep each customer's details to their own reply.",
  addon: { task: "I deal with customers" },
  shuffleOptions: true,
  passMark: 2,
  learn: [
    {
      kind: "intro",
      eyebrow: "Add-on · about 7 minutes · optional",
      heading: "Emails, complaints, orders and calls.",
      lead: "If you deal with customers, an AI tool can help you answer them. It can also promise what your company does not offer, or put one customer's details in another's reply. The account rule for customers, two traps, then a reply to check.",
      note: "This add-on is optional, and it does not count towards your certificate.",
      cta: "Start",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the account rule",
      heading: "Which account a customer's details can go in",
      lead: "The same rule as the course, with customers in it.",
      cards: [
        { title: "Your personal account", tint: "R", body: "Nothing from work, ever: not a customer's email, name, order or complaint." },
        { title: "The account your company gave you", tint: "warn", body: "Customer emails and orders can go in. Bank or card details only if your company says so. A card's security code or a password never." },
        { title: "Not sure which?", tint: "warn", body: "Treat it as personal, and ask {{firm.contact}}." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap one",
      heading: "A reply that promises too much",
      lead: "An AI reply to an unhappy customer reads kindly. Sometimes it offers more than your company does.",
      cards: [
        { title: "Where it slips", tint: "warn", body: "A refund, a discount, a delivery date or a goodwill payment your company does not offer." },
        { title: "What the maker says", tint: "I", body: "{{copilot|Microsoft's help for Copilot says it does not replace “your responsibility to review it for accuracy, clarity, and appropriateness before sharing.”|{{tool}} says so under the box where you type: it can make mistakes, so check what it writes before you use it.}}", sources: [forCopilot(MS_EVAL)] },
        { title: "The habit", tint: "ok", body: "Check every promise in a reply against your company's policy before it is sent. Once sent, it is your company's word." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · trap two",
      heading: "Another customer's details",
      lead: "You paste a thread or a few past emails in to help the tool. Its reply quotes an order, an address or a name from a different customer.",
      cards: [
        { title: "What the ICO counts", tint: "I", body: "Among the kinds of personal data breach organisations report to it, the ICO lists “data emailed to incorrect recipient”: an email with personal data sent to the wrong address.", sources: [ICO_INC] },
        { title: "How it happens with AI", tint: "R", body: "The email goes to the right customer, but a detail inside it belongs to someone else." },
        { title: "The habit", tint: "ok", body: "Give the tool one customer's details at a time, and check every name, address and order number before the reply goes." },
      ],
    },
  ],
  tracks: {
    general: { practise: REPLY_CHECK, prove: PROVE },
  },
};
