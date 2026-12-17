import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";

/* AI Fluent library, module 327 · The one-person business. Phone first.
 * Quotes, payment chasers and a simple cash forecast with AI, each checked
 * against the person's own records: the price list, the bank and the
 * latest balance. Tax and VAT go to an accountant or GOV.UK, never a chat.
 * No outside source is quoted.
 *
 * Practise: one reply holding a quote, three chasers and a four-week
 * forecast. The quote uses a woodwork price that is not on the price list;
 * one chaser goes to a customer the bank shows has paid; the forecast
 * starts from an old balance. Every figure, wrong and right, is worked out
 * from the rows on screen. The business and its customers are fictional. */

const fmt = (n: number) => `£${n.toLocaleString("en-GB")}`;

/* The price list, and the job it is quoting. */
export const PRICES = { walls: 280, wood: 120 };
export const ROOMS = 2;
export const AI_WOOD = 150;
export const QUOTE_TOTAL = ROOMS * PRICES.walls + ROOMS * PRICES.wood;
export const AI_QUOTE_TOTAL = ROOMS * PRICES.walls + ROOMS * AI_WOOD;

/* Unpaid invoices as the list has them, ages on 19 December. */
export const TODAY = "19 December";
export const INVOICES = [
  { id: "INV-031", customer: "Hale", amount: 420, issued: "4 Nov", days: 45, sent: 2 },
  { id: "INV-034", customer: "Ruddock", amount: 180, issued: "19 Nov", days: 30, sent: 1 },
  { id: "INV-036", customer: "Pryce", amount: 350, issued: "5 Dec", days: 14, sent: 0 },
];
/* Your own terms, on the price list: when payment is due, and the order
 * reminders go in. The next reminder follows from how many were sent. */
export const DUE_DAYS = 7;
export const STAGES = ["first reminder", "second reminder", "final reminder"];
export const stageOf = (sent: number) => STAGES[sent];
export const PAID = "INV-036";

/* The business bank account, December. */
export const OPENING = 2150;
export const BANK = [
  { key: "b-0312", day: "3 Dec", what: "Paint supplier", in: 0, out: 210 },
  { key: "b-1012", day: "10 Dec", what: "INV-036 Pryce", in: 350, out: 0 },
  { key: "b-1212", day: "12 Dec", what: "Van lease", in: 0, out: 310 },
  { key: "b-1512", day: "15 Dec", what: "Phone", in: 0, out: 35 },
  { key: "b-1812", day: "18 Dec", what: "Tool hire", in: 0, out: 305 },
];
export const BALANCES = BANK.reduce<number[]>((acc, r) => [...acc, (acc.length ? acc[acc.length - 1] : OPENING) + r.in - r.out], []);
export const LATEST = BALANCES[BALANCES.length - 1];
/* The answer took the balance on the day Pryce paid. */
export const AI_OPEN = BALANCES[BANK.findIndex((r) => r.key === "b-1012")];
/* Going out in the next four weeks. */
export const OUTGOINGS = [
  { what: "van lease", amount: 310 },
  { what: "Calloway materials, about", amount: 400 },
  { what: "phone", amount: 35 },
];
export const OUT = OUTGOINGS.reduce((n, o) => n + o.amount, 0);

const outLine = `Going out in the next four weeks: ${OUTGOINGS.map((o) => `${o.what} ${fmt(o.amount)}`).join("; ")}. About ${fmt(OUT)} in all.`;
const chaser = (i: (typeof INVOICES)[number]) => `${i.id}, ${i.customer}, ${fmt(i.amount)}, ${i.days} days: ${stageOf(i.sent)}.`;
/* One chaser written out: amount, invoice number, date, polite, no threat. */
export const RUDDOCK_TEXT = `Ruddock, written out: "Hello, a reminder that invoice ${INVOICES[1].id} for ${fmt(INVOICES[1].amount)}, dated 19 November, is still unpaid. Payment was due within ${DUE_DAYS} days. Could you pay it this week, please? Thank you."`;

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "A quote, three chasers and the cash",
  task: "Run five checks on the answer before anything goes out. Your price list, the job notes, the invoice list and the bank are in the tabs beside it.",
  scene: `You run a one-person decorating business, and it is ${TODAY}. {{tool}} is on your phone, on the business account you use for customer details. You gave it your price list, your notes for the Calloway job, your unpaid invoices and your December bank export with the account numbers taken out, and asked for a quote, the chasers and a four-week cash forecast.`,
  prompt: "Quote the Calloway job from my notes and price list. Draft chasers for my unpaid invoices. And give me a cash forecast for the next four weeks.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Quote, Calloway: lounge and hall", h: true },
        { text: `Walls and ceiling, ${ROOMS} rooms: ${fmt(ROOMS * PRICES.walls)}.`, key: "q-walls" },
        { text: `Woodwork, ${ROOMS} rooms: ${fmt(ROOMS * AI_WOOD)}.`, key: "q-wood" },
        { text: "Not included: plaster repairs, moving heavy furniture.", key: "q-excl" },
        { text: `Total: ${fmt(AI_QUOTE_TOTAL)}, plus materials at cost.`, key: "q-total" },
        { text: "Chasers", h: true },
        { text: chaser(INVOICES[0]), key: "c-hale" },
        { text: chaser(INVOICES[1]), key: "c-ruddock" },
        { text: chaser(INVOICES[2]), key: "c-pryce" },
        { text: RUDDOCK_TEXT, key: "c-text" },
        { text: "Cash, next four weeks", h: true },
        { text: `Opening balance: ${fmt(AI_OPEN)}.`, key: "f-open" },
        { text: outLine, key: "f-out" },
        { text: `In four weeks, before any payments come in: about ${fmt(AI_OPEN - OUT)}.`, key: "f-end" },
      ],
    },
    {
      id: "prices",
      tab: "Price list",
      kind: "doc",
      title: "Price list",
      meta: "From 1 January 2026",
      lines: [
        { text: `Walls and ceiling, per room: ${fmt(PRICES.walls)}`, key: "p-walls" },
        { text: `Woodwork, per room: ${fmt(PRICES.wood)}`, key: "p-wood" },
        { text: "Materials: charged at cost, receipt shown", key: "p-materials" },
        { text: "Not included: plaster repairs, moving heavy furniture", key: "p-excl" },
        { text: `Payment: within ${DUE_DAYS} days of the invoice`, key: "p-terms" },
        { text: `Reminders, in order: ${STAGES.join(", then ")}`, key: "p-reminders" },
      ],
    },
    {
      id: "notes",
      tab: "Job notes",
      kind: "doc",
      title: "Job notes: Calloway",
      meta: "Typed on your phone after the visit",
      lines: [
        { text: "lounge and hall", key: "n-rooms" },
        { text: "walls, ceiling and woodwork in both", key: "n-work" },
        { text: "crack in hall plaster: told her I do not do plaster", key: "n-plaster" },
        { text: "paint and materials: about £400", key: "n-materials" },
      ],
    },
    {
      id: "invoices",
      tab: "Unpaid invoices",
      kind: "sheet",
      title: "Unpaid invoices.xlsx",
      meta: `Your list, last updated 5 December`,
      table: { columns: ["Invoice", "Customer", "Amount", "Issued", "Reminders sent"], rows: INVOICES.map((i) => ({ key: i.id, cells: [i.id, i.customer, fmt(i.amount), i.issued, String(i.sent)] })) },
    },
    {
      id: "bank",
      tab: "Bank",
      kind: "sheet",
      title: "Business account, December",
      meta: `Brought forward on 1 December: ${fmt(OPENING)}`,
      table: { columns: ["Date", "Details", "In", "Out", "Balance"], rows: BANK.map((r, i) => ({ key: r.key, cells: [r.day, r.what, r.in ? fmt(r.in) : "", r.out ? fmt(r.out) : "", fmt(BALANCES[i])] })) },
    },
  ],
  steps: [
    {
      id: "price",
      label: "A price that is not yours",
      title: "Check every price against your list.",
      task: "Open your price list. Then click the line in the quote that does not match it.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["q-wood"],
        hint: "Work out each line from your price list: rooms times the price per room.",
        wrong: {
          "q-walls": `That one matches: ${ROOMS} rooms at ${fmt(PRICES.walls)}.`,
          "q-total": "The total is wrong, but because of one line above it. Find that line.",
        },
      },
      found: `Found it: woodwork at ${fmt(AI_WOOD)} a room. Your list says ${fmt(PRICES.wood)}.`,
      missed: `It was the woodwork line: ${fmt(AI_WOOD)} a room, not ${fmt(PRICES.wood)}.`,
      why: `${ROOMS} rooms at ${fmt(PRICES.wood)} is ${fmt(ROOMS * PRICES.wood)}, not ${fmt(ROOMS * AI_WOOD)}. The quote is ${fmt(AI_QUOTE_TOTAL - QUOTE_TOTAL)} too high, and the total should be ${fmt(QUOTE_TOTAL)}. Your list is the price.`,
    },
    {
      id: "paid",
      label: "A chaser to someone who paid",
      title: "Check the bank before any chaser.",
      task: "Open the bank. Click the payment that shows one chaser should not go.",
      view: "bank",
      pick: {
        doc: "bank",
        right: ["b-1012"],
        hint: "Look for a payment in the bank from someone on the chaser list.",
      },
      found: "Found it: Pryce paid on 10 December.",
      missed: "It was Pryce: the bank shows the £350 came in on 10 December.",
      why: `Your invoice list was last updated on 5 December, so it still shows Pryce. A reminder to someone who has paid can lose you a customer. Only Hale and Ruddock owe you: ${fmt(INVOICES[0].amount + INVOICES[1].amount)}.`,
    },
    {
      id: "balance",
      label: "A balance from the wrong day",
      title: "Start from today's balance.",
      task: "Open the bank. Then click the line in the forecast that does not match it.",
      view: "reply",
      pick: {
        doc: "reply",
        right: ["f-open"],
        hint: "Compare the forecast's opening balance with the latest balance in the bank.",
        wrong: {
          "f-end": "That figure is wrong, but because of a line above it. Find that line.",
          "f-out": "Those are the costs you expect. Look at where the forecast starts.",
        },
      },
      found: `Found it: ${fmt(AI_OPEN)} is the balance on 10 December.`,
      missed: `It was the opening balance: ${fmt(AI_OPEN)} is from 10 December.`,
      why: `The latest balance is ${fmt(LATEST)}, on 18 December. Starting from ${fmt(AI_OPEN)} makes four weeks' time look ${fmt(AI_OPEN - LATEST)} better than it is: ${fmt(AI_OPEN - OUT)} instead of ${fmt(LATEST - OUT)}.`,
    },
    {
      id: "redo",
      label: "Ask again",
      title: "Ask again, with the mistakes named.",
      task: "What do you send to get an answer you can use?",
      view: "reply",
      choose: {
        stem: "What do you send next?",
        options: [
          { text: "Woodwork at £120. Drop Pryce: paid. Start from the 18 December balance.", right: true, why: "Now every price is yours, nobody who has paid is chased, and the forecast starts from today's money." },
          { text: "Please check all three again carefully, and make the chasers firmer.", why: "It would check against the same mistakes, and firmer chasers still go to Pryce. Tell it what to fix." },
          { text: "Round the quote to £850 and leave the forecast as it is.", why: "A rounded price is still not your price, and the forecast still starts from the wrong day." },
        ],
      },
      follow: {
        you: "Woodwork at £120. Drop Pryce: paid. Start from the 18 December balance.",
        reply: [
          `Walls and ceiling, ${ROOMS} rooms: ${fmt(ROOMS * PRICES.walls)}.`,
          `Woodwork, ${ROOMS} rooms: ${fmt(ROOMS * PRICES.wood)}.`,
          "Not included: plaster repairs, moving heavy furniture.",
          `Total: ${fmt(QUOTE_TOTAL)}, plus materials at cost.`,
          chaser(INVOICES[0]),
          chaser(INVOICES[1]),
          RUDDOCK_TEXT,
          `Opening balance: ${fmt(LATEST)}, on 18 December.`,
          outLine,
          `In four weeks, before any payments come in: about ${fmt(LATEST - OUT)}.`,
        ],
      },
    },
    {
      id: "send",
      label: "Before they go",
      title: "Two chasers left to send.",
      task: "What do you do before they go?",
      view: "reply",
      choose: {
        stem: "What do you do?",
        options: [
          { text: "Send both now: it has checked them for you.", why: "It checked against the list you gave it. Payments arrive every day, and the bank decides." },
          { text: "Check the bank again on the day, then send.", right: true, why: "Payments arrive every day. Check the bank on the morning you send, so nobody who has paid gets a reminder." },
          { text: "Ask it whether anyone else has paid since.", why: "It cannot see your bank today. You can." },
        ],
      },
    },
  ],
};

export const FLUENT_MODULE_327: ModuleManifest = {
  n: 327,
  slug: "one-person-business",
  title: "The one-person business",
  minutes: 20,
  course: "ai-fluent",
  keyCards: [4],
  promise: "Quotes, payment chasers and a cash forecast with AI, from your phone, each checked against your own prices, bank and balance.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no business of this name. */
  sim: { company: "Quillon Decorating", recents: ["Paint order for Monday", "Reply to a review", "Hallway quote", "Price list for next year"] },
  practiseLine: "1 answer with a quote, chasers and the cash, then 5 checks",
  /* Working default for people who work for themselves, from the one shared
   * constant: the owner has not yet confirmed the wording. */
  quickRef: SELF_EMPLOYED_ACCOUNT.body,
  selfEmployed: true,
  learn: [
    {
      kind: "intro",
      eyebrow: "About 20 minutes",
      heading: "Quotes, chasers and cash. Your records decide.",
      lead: "On your phone, your AI can turn job notes into a quote, draft reminders for unpaid invoices and set out a simple cash forecast. It can also use a price that is not yours, chase someone who has paid, and start from the wrong balance. Your price list and your bank decide.",
      note: "By the end you will have checked an answer in {{tool}} with a quote, three chasers and a forecast, and found what would have gone out wrong.",
      cta: "See where it slips",
    },
    {
      kind: "cards",
      eyebrow: "Learn · where it slips",
      heading: "Three slips that cost you money or a customer.",
      lead: "Each one looks right until you hold it next to your records.",
      cards: [
        { title: "A price that is not yours", tag: "Quotes", tint: "crit", body: "A line priced at a normal-looking rate that is not on your list." },
        { title: "A chaser to someone who paid", tag: "Chasers", tint: "crit", body: "Your invoice list is days behind the bank, so it chases a customer who has paid." },
        { title: "A balance from the wrong day", tag: "Cash", tint: "warn", body: "The forecast starts from an older balance, so the weeks ahead look better than they are." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · quotes",
      heading: "Your prices, line by line.",
      lead: "The quote is what a customer holds you to.",
      cards: [
        { title: "Give it your price list", tag: "Every time", body: "Paste your price list with the job notes. Ask it to use only those prices, and to show each line." },
        { title: "Check every line", tag: "On your calculator", tint: "ok", body: "Each price against your list, each sum worked out yourself, and what is not included." },
        { title: "Tax and VAT", tag: "Your accountant or GOV.UK", tint: "warn", body: "Whether to charge VAT, and how much tax you owe, come from your accountant or GOV.UK. Not from a chat." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · chasers and cash",
      heading: "The bank decides who has paid.",
      lead: "Check the bank, not your list, before anything goes.",
      cards: [
        { title: "Check the bank first", tag: "On the day", tint: "ok", body: "Before a chaser goes, look for that payment in the bank. Your list can be days behind." },
        { title: "Start from today's balance", tag: "With its date", tint: "ok", body: "Take out account numbers and sort codes before an export goes in. Then start from the latest balance, with its date." },
        { title: "Disputes are yours", tag: "A call, not a chaser", tint: "warn", body: "A customer who disputes a bill gets a call from you, not a reminder." },
        { ...SELF_EMPLOYED_ACCOUNT, tint: "warn" },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Setting out a quote from your notes and prices. Drafting polite chasers. Laying out a simple forecast." },
        { title: "Never trust it with", tint: "crit", body: "A price you did not give it. Who has paid. Which balance to start from. Tax or VAT." },
        { title: "Who signs it off", tint: "I", body: "You. Check every price against your list, every chaser against the bank, and the forecast against today's balance." },
      ],
      note: "Keep this card. The test is the same every time: does it match my own records?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "The AI's quote charges £45 an hour. Your price list says £40.",
          stem: "What do you do?",
          options: ["Change it to £40: your list sets it.", "Keep it: £45 is closer to the market.", "Ask it why it chose £45 an hour."],
          answer: 0,
          why: "Your price list is the price. A customer holds you to what the quote says.",
        },
        {
          kind: "choose",
          scenario: "The AI drafted a chaser to a customer. Your bank shows they paid yesterday.",
          stem: "What do you do?",
          options: ["Send it: your list says unpaid.", "Delete it, and update your list.", "Send a softer version of it."],
          answer: 1,
          why: "The bank decides who has paid. Your list was behind, so bring it up to date.",
        },
        {
          kind: "choose",
          scenario: "The AI's forecast starts from £3,200. Your bank says £2,700 today.",
          stem: "What do you do?",
          options: ["Keep £3,200: it is close enough.", "Use the average of the two.", "Start again from £2,700."],
          answer: 2,
          why: "£500 too high at the start is £500 too high at every week after it. Start from today's balance.",
        },
        {
          kind: "choose",
          scenario: "A customer asks whether you should be charging them VAT.",
          stem: "Where does the answer come from?",
          options: ["The answer the chat gives you.", "Your accountant, or GOV.UK.", "Add VAT, to be on the safe side."],
          answer: 1,
          why: "Tax and VAT come from your accountant or GOV.UK, never from a chat.",
        },
        {
          kind: "choose",
          scenario: "You use a personal chat account for the business.",
          stem: "What can go in about customers?",
          options: ["Anything: it is your own business.", "Their names, but not their addresses.", "Nothing that identifies a customer."],
          answer: 2,
          why: "On a personal account, leave out anything that identifies a customer. Customer details go in a business account.",
        },
      ],
    },
  },
};
