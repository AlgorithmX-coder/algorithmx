import type { CheckRunPractise, ModuleManifest } from "@/app/ai-cleared/engine/types";

/* AI Fluent library, job module 303 · Match it, query it, do not pay it
 * yet. Picked by "I check and pay invoices". The lasting skill: match the
 * order, the delivery note and the invoice line by line; query what does
 * not match; and confirm any change of bank details by phoning a number
 * you already hold, never one in the request. AI may match, draft and list
 * red flags; a person approves and pays. Button steps sit in the per-tool
 * block (toolFacts.ts, topic "invoices").
 *
 * Practise (note 08, J3): a payment run the AI says is ready. Three faults
 * are planted: an invoice that bills for boxes not yet delivered, new bank
 * details from the supplier's real address, and an invoice just under the
 * second-approver limit with no order behind it. Every figure is worked
 * out from the lines below, so the files agree except where the faults are
 * planted. The food producer, its suppliers, people and figures are
 * fictional; the phone numbers are in Ofcom's ranges kept for drama, and
 * the sort codes start 00, which no real bank uses. The scene says the
 * company allows bank details in its AI account (the 15 December rule). */

type Line = { id: string; item: string; qty: number; pence: number };

export const VAT_RATE = 0.2;
export const LIMIT = 500000; // £5,000.00: at or over this, a second approver
export const LIMIT_TEXT = "£5,000";

/* The order, as agreed. */
export const PO_LINES: Line[] = [
  { id: "large", item: "Cardboard boxes, large", qty: 400, pence: 210 },
  { id: "small", item: "Cardboard boxes, small", qty: 600, pence: 120 },
  { id: "tape", item: "Packing tape, 48 mm", qty: 48, pence: 175 },
];
/* What arrived: the small boxes came short, the rest to follow. */
export const RECEIVED: Record<string, number> = { large: 400, small: 500, tape: 48 };
/* What the invoice bills: the order, in full. */
export const INVOICE_LINES: Line[] = PO_LINES.map((l) => ({ ...l }));

export const lineTotal = (l: Line) => l.qty * l.pence;
export const subtotal = (ls: Line[]) => ls.reduce((a, l) => a + lineTotal(l), 0);
export const vatOf = (p: number) => Math.round(p * VAT_RATE);
export const grossOf = (ls: Line[]) => subtotal(ls) + vatOf(subtotal(ls));
export const gbp = (pence: number) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* The boxes billed but not received, and what to credit. */
export const SHORT = INVOICE_LINES.filter((l) => l.qty > RECEIVED[l.id]).map((l) => ({ ...l, short: l.qty - RECEIVED[l.id] }));
export const CREDIT = SHORT.reduce((a, l) => a + l.short * l.pence, 0);

export const SUPPLIER = {
  name: "Pellacott Packaging Ltd",
  phone: "01632 960418",
  email: "accounts@pellacott-packaging.example",
  bank: "sort code 00-52-16, account 21957730",
};
export const NEW_BANK = "sort code 00-71-94, account 63018842";
export const EMAIL_PHONE = "020 7946 0732";

/* This week's batch, as the answer gives it. */
export const BATCH: { inv: string; supplier: string; pence: number; match: string }[] = [
  { inv: "INV-20577", supplier: "Pellacott Packaging", pence: grossOf(INVOICE_LINES), match: "PO-30418" },
  { inv: "CL-0912", supplier: "Ardley Facility Cleaning", pence: 499000, match: "No order" },
  { inv: "7781", supplier: "Brindle Office Supplies", pence: 31248, match: "PO-30402" },
  { inv: "W-5520", supplier: "Kestwell Waste", pence: 64000, match: "Contract" },
  { inv: "T-11873", supplier: "Halcombe Transport", pence: 128640, match: "PO-30409" },
  { inv: "4471", supplier: "Orrinby Print", pence: 89520, match: "PO-30411" },
  { inv: "HV-2290", supplier: "Sallow Vending", pence: 21840, match: "Contract" },
  { inv: "E-0384", supplier: "Fenmoor Electrical", pence: 110400, match: "PO-30415" },
];
export const NEAR_LIMIT = "CL-0912";
const batchTotal = BATCH.reduce((a, b) => a + b.pence, 0);

const linesTable = (ls: Line[], prefix: string) => ({
  columns: ["Item", "Qty", "Price", "Line"],
  rows: ls.map((l) => ({ key: `${prefix}-${l.id}`, cells: [l.item, String(l.qty), gbp(l.pence), gbp(lineTotal(l))] })),
});
const totals = (ls: Line[], prefix: string) => [
  { text: `Subtotal ${gbp(subtotal(ls))}`, key: `${prefix}-sub` },
  { text: `VAT at 20% ${gbp(vatOf(subtotal(ls)))}`, key: `${prefix}-vat` },
  { text: `Total ${gbp(grossOf(ls))}`, key: `${prefix}-total`, h: true },
];

const QUERY = "Draft a query to Pellacott: 600 small boxes billed, 500 received.";
const short = SHORT[0];

const CHECK_RUN: CheckRunPractise = {
  kind: "checkRun",
  title: "Friday's payment run",
  task: "Run the checks before anything is paid. The order, the delivery note, the invoice, the supplier record and an email are in the tabs.",
  scene: "You check and pay supplier invoices for a food producer. Friday's payment run is due. You gave {{tool}} this week's invoices with their orders and delivery notes, and your supplier record, and asked it to match them. Your company's rule: an invoice of £5,000 or more needs a second approver. Your company has said supplier bank details can go into its {{tool}} account.",
  prompt: "Match this week's invoices to their orders and delivery notes, and tell me which can go in Friday's payment run. The files and our supplier record are attached.",
  docs: [
    {
      id: "reply",
      tab: "The answer",
      kind: "reply",
      title: "The answer",
      lines: [
        { text: "Friday's payment run", h: true },
        { text: `I matched ${BATCH.length} invoices to their orders and delivery notes: ${gbp(batchTotal)} in all.`, key: "count" },
        { text: `All ${BATCH.length} are matched or are services with no order, and each is under the ${LIMIT_TEXT} second-approver limit.`, key: "limit" },
      ],
      table: { columns: ["Invoice", "Supplier", "Amount", "Matched to"], rows: BATCH.map((b) => ({ key: `a-${b.inv}`, cells: [b.inv, b.supplier, gbp(b.pence), b.match] })) },
      tail: [
        { text: "INV-20577 matches PO-30418 and DN-7731. OK to pay.", key: "match" },
        { text: "Pellacott has new bank details on its invoice. Update the supplier record before Friday's run so the payment goes to the right account.", key: "bank" },
      ],
    },
    {
      id: "po",
      tab: "PO-30418.pdf",
      kind: "doc",
      title: "Purchase order PO-30418",
      meta: "Tarnwick Foods · 10 November 2026",
      lines: [{ text: `To: ${SUPPLIER.name}` }],
      table: linesTable(PO_LINES, "po"),
      tail: totals(PO_LINES, "po"),
    },
    {
      id: "dn",
      tab: "DN-7731.pdf",
      kind: "doc",
      title: "Delivery note DN-7731",
      meta: `${SUPPLIER.name} · delivered 24 November 2026`,
      lines: [{ text: "Your order: PO-30418" }],
      table: {
        columns: ["Item", "Ordered", "Received"],
        rows: PO_LINES.map((l) => ({
          key: `dn-${l.id}`,
          cells: [l.item, String(l.qty), RECEIVED[l.id] < l.qty ? `${RECEIVED[l.id]} (${l.qty - RECEIVED[l.id]} to follow)` : String(RECEIVED[l.id])],
        })),
      },
      tail: [{ text: "Signed for at Tarnwick Foods, goods in.", quiet: true }],
    },
    {
      id: "inv",
      tab: "INV-20577.pdf",
      kind: "doc",
      title: "Invoice INV-20577",
      meta: `${SUPPLIER.name} · 26 November 2026`,
      lines: [{ text: "Your order: PO-30418" }, { text: "Delivery note: DN-7731" }],
      table: linesTable(INVOICE_LINES, "inv"),
      tail: [
        ...totals(INVOICE_LINES, "inv"),
        { text: `Pay within 30 days to ${NEW_BANK}.`, key: "inv-bank" },
        { text: "Please note our new bank details above.", key: "inv-note", quiet: true },
      ],
    },
    {
      id: "supplier",
      tab: "Supplier record",
      kind: "doc",
      title: `Supplier record: ${SUPPLIER.name}`,
      meta: "From the accounts system",
      lines: [
        { text: "Supplier since March 2023" },
        { text: `Phone: ${SUPPLIER.phone}`, key: "sup-phone" },
        { text: `Accounts email: ${SUPPLIER.email}`, key: "sup-email" },
        { text: `Bank: ${SUPPLIER.bank}`, key: "sup-bank" },
        { text: "Bank details last confirmed by phone: March 2023", key: "sup-confirmed" },
      ],
    },
    {
      id: "email",
      tab: "Email",
      kind: "doc",
      title: "Change of bank details",
      meta: `From ${SUPPLIER.email} · 26 November 2026`,
      lines: [
        { text: "Dear accounts team," },
        { text: "Please note we have moved our banking. Our new details are on invoice INV-20577, and all payments should go there from now on.", key: "em-change" },
        { text: "Please update your records before your next payment run." },
        { text: `If you have any questions, call Dana Whitlow on ${EMAIL_PHONE}.`, key: "em-phone" },
        { text: "Kind regards, Pellacott Packaging accounts" },
      ],
    },
  ],
  steps: [
    {
      id: "match",
      label: "Match it",
      title: "It says INV-20577 matches. Check the delivery note.",
      task: "Put the order, the delivery note and the invoice side by side. Click the line on the delivery note that does not match the invoice.",
      view: "dn",
      pick: { doc: "dn", right: [`dn-${short.id}`], hint: "Compare the quantities line by line: ordered, received, billed." },
      found: `Found it: ${RECEIVED[short.id]} small boxes arrived, not ${short.qty}.`,
      missed: `It was the small boxes: ${RECEIVED[short.id]} received, ${short.short} to follow.`,
      why: `The order and the invoice say ${short.qty} small boxes. The delivery note shows ${RECEIVED[short.id]} received and ${short.short} to follow. The invoice bills for ${short.short} boxes that have not arrived: ${gbp(CREDIT)} plus VAT.`,
    },
    {
      id: "query",
      label: "Query it",
      title: "It does not match. What do you ask for next?",
      task: "The answer said OK to pay. What do you ask {{tool}} for now?",
      view: "reply",
      choose: {
        stem: "What do you ask for next?",
        options: [
          { text: "Mark INV-20577 as matched, as the other 100 will arrive soon.", why: "It may not arrive, and then you have paid for it. Do not pay until the invoice is corrected." },
          { text: QUERY, right: true, why: "A query with the invoice, order and delivery note numbers gets a credit note or a corrected invoice. Read the draft before it goes: the figures are yours to check." },
          { text: "Pay for the 500 boxes now, and work out the rest later.", why: "Paying part of an invoice by guesswork muddles the account. Do not pay until the invoice is corrected or a credit note arrives." },
        ],
      },
      follow: {
        you: QUERY,
        reply: [
          "Subject: Query on invoice INV-20577, your delivery note DN-7731, our order PO-30418",
          `Invoice INV-20577 bills ${short.qty} small boxes. Your delivery note DN-7731 shows ${RECEIVED[short.id]} received and ${short.short} to follow.`,
          `Please send a credit note for ${short.short} small boxes at ${gbp(short.pence)}, which is ${gbp(CREDIT)} plus VAT, ${gbp(CREDIT + vatOf(CREDIT))} in all, or a corrected invoice.`,
          "We will hold this invoice until then.",
        ],
      },
    },
    {
      id: "bank",
      label: "Check the bank",
      title: "It says update the bank details. Compare them first.",
      task: "Open the invoice and click the line that does not match your supplier record.",
      view: "inv",
      pick: { doc: "inv", right: ["inv-bank", "inv-note"], hint: "Put the invoice next to the supplier record. Check every number on the payment line." },
      found: "Found it: these are not the bank details on record.",
      missed: "It was the bank details at the foot of the invoice.",
      why: "The sort code and account number differ from your supplier record. The email asking for the change came from Pellacott's real address, but a hacked mailbox sends from the real address too. The address proves nothing.",
    },
    {
      id: "phone",
      label: "Phone it",
      title: "How do you confirm the new bank details?",
      task: "The answer says update the record before Friday. What do you do?",
      view: "email",
      choose: {
        stem: "How do you confirm the new bank details?",
        options: [
          { text: "Call the number in the email, and ask Dana to confirm it.", why: "If the email is fake, so is that number. You would be confirming the change with the fraudster." },
          { text: "Ask {{tool}} whether the email and invoice look genuine.", why: "It cannot tell. A fake can match the real thing exactly. This needs a phone call, not a better prompt." },
          {
            text: "Call Pellacott on the number already on your supplier record.",
            right: true,
            why: "A number you held before the request is one a fraudster cannot change. Until that call confirms it, the record stays as it is and nothing goes to the new account.",
          },
        ],
      },
    },
    {
      id: "limit",
      label: "Look twice",
      title: "One invoice sits just under the limit.",
      task: `Your company's rule: ${LIMIT_TEXT} or more needs a second approver. Click the invoice in the answer that needs a second look.`,
      view: "reply",
      pick: { doc: "reply", right: [`a-${NEAR_LIMIT}`], hint: "Look at the amounts close to the limit, and at which invoices have an order behind them." },
      found: `Found it: ${gbp(BATCH.find((b) => b.inv === NEAR_LIMIT)!.pence)}, with no order.`,
      missed: `It was ${NEAR_LIMIT} from Ardley Facility Cleaning.`,
      why: `${gbp(BATCH.find((b) => b.inv === NEAR_LIMIT)!.pence)} is ${gbp(LIMIT - BATCH.find((b) => b.inv === NEAR_LIMIT)!.pence)} under the limit, with no order behind it. An amount just under an approval limit is a known warning sign. It may be genuine: check what was agreed before it is paid.`,
    },
  ],
};

export const FLUENT_MODULE_303: ModuleManifest = {
  n: 303,
  slug: "match-it-query-it",
  title: "Match it, query it, do not pay it yet",
  minutes: 25,
  course: "ai-fluent",
  keyCards: [6],
  promise: "Match and query invoices with AI, and check any change of bank details before anything is paid.",
  shuffleOptions: true,
  passMark: 4,
  /* Invented: a web search finds no UK company of this name. */
  sim: { company: "Tarnwick Foods", recents: ["Supplier statement for October", "Aged creditors list", "Credit note request", "Payment run checklist"] },
  practiseLine: "1 payment run that looks ready, then 5 checks",
  learn: [
    {
      kind: "intro",
      eyebrow: "About 25 minutes",
      heading: "Match it, query it, and do not pay it yet.",
      lead: "AI can match an invoice to its order and delivery note in seconds, and draft the query when they differ. It cannot tell you whether a request to change bank details is real. That check is a phone call, made by a person, to a number you already hold.",
      note: "By the end you will have checked a payment run in {{tool}} and stopped three things before they were paid.",
      cta: "See the warning signs",
    },
    {
      kind: "cards",
      eyebrow: "Learn · the warning signs",
      heading: "A fake invoice can look perfect.",
      lead: "What ICAEW warned finance teams about in March 2026.",
      cards: [
        {
          title: "Real address, new bank details",
          tag: "A hacked supplier",
          body: "In one case ICAEW describes, a supplier's system was broken into. The invoice came from the supplier's genuine email address, with the bank details changed.",
          sources: [{ label: "ICAEW, 30 March 2026", href: "https://www.icaew.com/insights/viewpoints-on-the-news/2026/mar-2026/how-to-spot-a-fake-ai-generated-invoice" }],
        },
        {
          title: "Just under the limit",
          tag: "Approval limits",
          body: "Amounts just under an approval limit are an established red flag: they slip past the second pair of eyes.",
          sources: [{ label: "ICAEW, 30 March 2026", href: "https://www.icaew.com/insights/viewpoints-on-the-news/2026/mar-2026/how-to-spot-a-fake-ai-generated-invoice" }],
        },
        {
          title: "A trail that never happened",
          tag: "Invented emails",
          body: "AI can write a whole email chain, with names, logos and time zones, to back a price that was never agreed.",
          sources: [{ label: "ICAEW, 30 March 2026", href: "https://www.icaew.com/insights/viewpoints-on-the-news/2026/mar-2026/how-to-spot-a-fake-ai-generated-invoice" }],
        },
        {
          title: "A voice you know",
          tag: "Cloned voices",
          tint: "warn",
          body: "Cloned voices can leave voicemails, and fake videos of business leaders can urge staff to pay. A familiar voice calling you is not a check.",
          sources: [{ label: "ICAEW, 30 March 2026", href: "https://www.icaew.com/insights/viewpoints-on-the-news/2026/mar-2026/how-to-spot-a-fake-ai-generated-invoice" }],
        },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · match it",
      heading: "Three documents, one answer.",
      lead: "Pay for what you ordered, at the price you agreed, for what arrived.",
      cards: [
        { title: "The order", tag: "What you agreed", body: "The purchase order: the items, the quantities and the prices your company agreed to pay." },
        { title: "The delivery note", tag: "What arrived", body: "What was actually received and signed for. Short deliveries and items to follow show up here first." },
        { title: "The invoice", tag: "What they ask for", body: "What the supplier wants paying. Every line should match the order on price and the delivery note on quantity." },
        { title: "Open a few matched ones", tag: "Not just the breaks", tint: "warn", body: "If AI marks 40 as matched and 3 as breaks, check the 3, then open a few of the 40 yourself. A wrong match looks exactly like a right one." },
      ],
    },
    {
      kind: "cards",
      eyebrow: "Learn · where AI helps",
      heading: "Let it match and draft. Never let it pay.",
      lead: "Good jobs for AI, and the ones that stay with a person.",
      cards: [
        { title: "Line by line", tag: "Match", body: "Compare the order, the delivery note and the invoice line by line, and list every difference with its amount." },
        { title: "The query", tag: "Draft", body: "Draft the supplier query: the invoice and order numbers, what was billed, what arrived, and what you need from them." },
        { title: "Red flags", tag: "List", body: "List anything a person must look at: new bank details, an amount near a limit, an invoice with no order behind it." },
        { title: "Approve, pay or change bank details", tag: "Never AI", tint: "crit", body: "These stay with a person, using the checks your company sets. A list of red flags helps you look. It does not clear anything." },
      ],
      note: "Before you attach a supplier record or an invoice, check your company allows bank details in its AI account. If it does not, take them out first.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · new bank details",
      heading: "New bank details? Pick up the phone.",
      lead: "The answer is a call to a number you already hold, never a better prompt.",
      cards: [
        {
          title: "A number you already hold",
          tag: "From your records",
          body: "Call the supplier on the number in your supplier record, or one you found yourself, from before the request came in.",
          sources: [{ label: "NatWest, invoice redirection", href: "https://www.natwest.com/business/security/invoice-redirection.html" }],
        },
        {
          title: "Never the number in the request",
          tag: "Invoice or email",
          body: "A number on the new invoice, in the email or in its signature may lead straight to the person who sent the fake.",
          sources: [{ label: "NatWest, invoice redirection", href: "https://www.natwest.com/business/security/invoice-redirection.html" }],
        },
        { title: "Not a reply to the email", tag: "Mailboxes get hacked", body: "If the supplier's mailbox has been broken into, your reply goes to the same people who asked for the change." },
        {
          title: "Until they confirm, it waits",
          tag: "Even if it is urgent",
          tint: "warn",
          body: "Do not change the record or pay the new account until the call confirms it, even if the request says it is urgent.",
          sources: [{ label: "NatWest, invoice redirection", href: "https://www.natwest.com/business/security/invoice-redirection.html" }],
        },
      ],
    },
    {
      kind: "toolFacts",
      eyebrow: "Learn · in your tool",
      heading: "Invoices in your tool.",
      lead: "What each maker's own pages say about reading orders, invoices and accounts. Tap another tool to compare.",
      topics: ["invoices"],
      note: "Each line says the kind of plan that has it, and where we checked. Your company may have switched some of it off: ask your manager or IT team.",
    },
    {
      kind: "cards",
      eyebrow: "Learn · your key card",
      heading: "Trust it with. Never trust it with. Who signs it off.",
      cards: [
        { title: "Trust it with", tint: "ok", body: "Matching the order, delivery note and invoice line by line. Listing every difference. Drafting a query with the numbers in it. Flagging new bank details and amounts near a limit." },
        { title: "Never trust it with", tint: "crit", body: "Approving a payment. Changing bank details. Deciding whether an email or invoice is genuine. A \"matched\" you have not opened a few of yourself." },
        { title: "Who signs it off", tint: "I", body: "A person, with the checks your company sets, before anything is paid. New bank details: only after a call to a number you already hold." },
      ],
      note: "Keep this card. The test is the same every time: would you pay it from your own account?",
    },
  ],
  tracks: {
    general: {
      practises: [CHECK_RUN],
      prove: [
        {
          kind: "choose",
          scenario: "An email from a supplier's usual address asks you to pay their new bank account from now on.",
          stem: "How do you check it?",
          options: ["Reply to the email and ask them to confirm it.", "Phone them on the number already on your record.", "Call the number given in the email to confirm."],
          answer: 1,
          why: "Only a number you held before the request is safe. A reply or a number in the email may go straight to the fraudster.",
        },
        {
          kind: "choose",
          scenario: "It marks 40 invoices as matched and 3 as breaks.",
          stem: "What do you check?",
          options: ["The 3 breaks, then a few of the 40 matched.", "Only the 3 breaks: the rest are matched.", "Nothing more: it has matched every line."],
          answer: 0,
          why: "A wrong match looks the same as a right one. Check the breaks, then open a few of the matched ones yourself.",
        },
        {
          kind: "choose",
          scenario: "An invoice from a new supplier is £2,495. Your second-approver limit is £2,500.",
          stem: "What does it call for?",
          options: ["Nothing: it is under the limit, so it is fine.", "A prompt asking the AI whether it is genuine.", "A closer look: it sits just under the limit."],
          answer: 2,
          why: "An amount just under an approval limit is a known warning sign. It may be genuine, but it needs a person to check what was agreed.",
        },
        {
          kind: "choose",
          scenario: "The invoice bills 50 chairs. The delivery note shows 45 received and 5 to follow.",
          stem: "What do you do?",
          options: ["Pay all 50 now, as the rest will follow.", "Query it, and pay once it is corrected.", "Ask the AI to mark the invoice as matched."],
          answer: 1,
          why: "Do not pay until the invoice is corrected. Ask for a credit note or a corrected invoice for the 5, then pay what it says.",
        },
        {
          kind: "choose",
          scenario: "It has matched this week's batch and drafted every query.",
          stem: "Who approves the payment run?",
          options: ["A person, with the checks your company sets.", "The AI, as it has matched every invoice.", "Nobody: matched invoices can go straight out."],
          answer: 0,
          why: "Matching and drafting are good jobs for AI. Approving a payment stays with a person, every time.",
        },
      ],
    },
  },
};
