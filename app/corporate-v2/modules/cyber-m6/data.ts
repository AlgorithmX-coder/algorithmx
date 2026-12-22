import type { PaymentsPractise } from "@/app/ai-cleared/engine/types";
import type { FinInvoice, FinOrder, FinRun, FinSupplier, PdfPage } from "@/app/corporate-v2/surfaces/web";
import type { MailItem, Person, Recipient } from "@/app/corporate-v2/surfaces/outlook";
import type { PhoneContact, SmsThread } from "@/app/corporate-v2/surfaces/phone";
import { bankParts, nameAndTitle, NUM, paragraphs, PO, quoted, runItemId, SUPPLIER_OF } from "./logic";

/* Everything the screens show for Cyber Awareness Module 6's practice.
 * Every word, request, amount, address and bank detail is read from the
 * manifest object the player passes in (app/cyber-awareness/manifests/
 * module6.ts). What the manifest does not hold but a real screen needs is
 * added here and marked:
 *
 *   GUESS   a detail a real screen must show (a date, a supplier code, the
 *           account already on file before a change). Listed in the report.
 *   NEW     words the manifest does not have. Listed in the report for the
 *           owner to approve or replace.
 *
 * Dates: the week of Monday 16 November 2026 (GUESS), so that Brightwell's
 * change "last Wednesday" falls on 11 November and today is Friday 20th. */

export type World = ReturnType<typeof buildWorld>;

export const TODAY = { time: "12:25", date: "20/11/2026" }; // GUESS: Friday, after the 12:20 text

/* When each emailed request arrived, as Outlook shows it (list and header). */
const ARRIVED: Record<number, { time: string; when: string; group: string }> = {
  0: { time: "Mon 09:05", when: "Mon 16/11/2026 09:05", group: "This week" },
  1: { time: "Mon 14:40", when: "Mon 16/11/2026 14:40", group: "This week" },
  2: { time: "Tue 10:15", when: "Tue 17/11/2026 10:15", group: "This week" },
  3: { time: "Wed 11:30", when: "Wed 18/11/2026 11:30", group: "This week" },
  4: { time: "08:52", when: "Thu 19/11/2026 08:52", group: "Yesterday" },
};

const strip = (s: string) => s.replace(/\s*\(example details\)/i, "");

/* Ashby & Rowe's logo on their letterhead: a monogram, drawn here. */
export const ASHBY_LOGO = `data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect x='0' y='0' width='64' height='64' rx='12' fill='#2f5d50'/><path d='M12 50 L32 12 L52 50' fill='none' stroke='#e9f2ee' stroke-width='5' stroke-linejoin='round'/><path d='M21 38 H43' stroke='#e9f2ee' stroke-width='4'/></svg>",
)}`;

/** The firm's mail domain, from its name: "Marlow Fenwick LLP" gives
 * marlowfenwick.example, as the approved inbox has it. */
export function domainOf(firmName: string): string {
  const core = firmName.toLowerCase().replace(/\b(llp|ltd|limited|plc|llc)\b/g, "").replace(/[^a-z]/g, "");
  return `${core || "firm"}.example`;
}

export function buildWorld(pq: PaymentsPractise, o: { firmName: string; learnerName: string; contactName: string; contactRole?: string }) {
  const R = pq.requests;
  const D = domainOf(o.firmName);
  const first = (n: string) => n.split(" ")[0].toLowerCase();
  const me: Person = { name: o.learnerName, address: `${first(o.learnerName)}@${D}`, company: o.firmName };

  /* ---------- the firm's people ---------- */
  const helen = nameAndTitle(R[1].from);
  const laura = nameAndTitle(R[5].from);
  const OLA = "Ola Adeyemi"; // NEW: the manifest names "Ola in Finance" only; surname invented
  const TOM = "Tom Hale";
  const addrOf = (name: string) => `${name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@${D}`;
  const directory: Person[] = [
    { name: helen.name, address: addrOf(helen.name), title: helen.title, company: o.firmName, workPhone: NUM.helenWork, mobile: NUM.helenMobile },
    { name: laura.name, address: addrOf(laura.name), title: laura.title, company: o.firmName, mobile: NUM.lauraMobile },
    { name: TOM, address: addrOf(TOM), department: "Finance", company: o.firmName },
    { name: OLA, address: addrOf(OLA), department: "Finance", company: o.firmName },
    { name: o.contactName, address: addrOf(o.contactName), title: o.contactRole, company: o.firmName },
    me,
  ];
  const ola: Recipient = { id: "ola", name: OLA, address: addrOf(OLA) };
  const toMe: Recipient = { id: "me", name: me.name, address: me.address };

  /* ---------- Outlook ---------- */
  const senders: Person[] = [0, 1, 2, 3, 4].map((i) => ({ name: nameAndTitle(R[i].from).name, address: R[i].address, external: true }));
  /* The genuine Hamlin address every earlier message came from: the
   * lookalike with its "rn" put back to "m", as the manifest says. */
  const hamlinReal = R[3].address.replace("harnlin", "hamlin");
  const sian: Person = { name: senders[3].name, address: hamlinReal, external: true };

  const fileSize: Record<number, string> = { 0: "84 KB", 2: "91 KB", 3: "62 KB", 4: "118 KB" }; // GUESS: sizes
  const attach = (i: number) => (R[i].file ? [{ id: `f${i}`, name: R[i].file!, size: fileSize[i] }] : undefined);

  const helenBank = bankParts(R[1].bank);
  const requestMail: MailItem[] = [0, 1, 2, 3, 4].map((i) => ({
    id: `r${i}`,
    from: senders[i],
    to: i === 3 ? [ola, toMe] : [toMe],
    subject: R[i].subject,
    time: ARRIVED[i].time,
    when: ARRIVED[i].when,
    group: ARRIVED[i].group,
    /* Helen's "Details below.": the payee, the bank details and the sum
     * from the manifest, without its "(example details)" note. */
    body:
      i === 1 && helenBank
        ? [R[i].text, R[i].payee, `Sort code ${helenBank.sortCode}`, `Account ${helenBank.account}`, R[i].amount, helen.name.split(" ")[0]]
        : paragraphs(R[i].text),
    attachments: attach(i),
    unread: true,
  }));

  /* The three genuine emails earlier in the Hamlin thread. The manifest
   * says only that there were three, about the refit and the walk-round.
   * NEW: their words are invented and carry nothing the checks rely on. */
  const thread: MailItem[] = [
    {
      id: "h3",
      from: sian,
      to: [ola, toMe],
      subject: R[3].subject,
      time: "Tue 16:40",
      when: "Tue 17/11/2026 16:40",
      group: "This week",
      body: ["Hi both, thank you for your time on the walk-round this morning. Glad the meeting rooms are what you wanted.", "Many thanks,", sian.name.split(" ")[0]],
    },
    {
      id: "h2",
      from: sian,
      to: [ola, toMe],
      subject: R[3].subject,
      time: "Mon 15:10",
      when: "Mon 16/11/2026 15:10",
      group: "This week",
      body: ["Hi both, just confirming the walk-round tomorrow at 10:00. The fitters will be on site.", "Many thanks,", sian.name.split(" ")[0]],
    },
    {
      id: "h1",
      from: sian,
      to: [ola, toMe],
      subject: R[3].subject.replace(/^Re:\s*/, ""),
      time: "Thu 12/11",
      when: "Thu 12/11/2026 10:20",
      group: "Last week",
      body: ["Hi both, the fitters finish the meeting rooms early next week. Could we walk round them with you on Tuesday morning, before the final instalment?", "Many thanks,", sian.name.split(" ")[0]],
    },
  ];
  const byTime = [...requestMail, ...thread].sort((a, b) => stamp(b.when) - stamp(a.when));

  /* ---------- the finance system (B4, "Ledgerwell") ---------- */
  const bank = (i: number) => bankParts(R[i].bank);
  const payeeOf = (i: number) => R[i].payee;
  const changeNote = quoted(R[2].checks[0].found) ?? undefined;
  const suppliers: FinSupplier[] = [
    {
      id: SUPPLIER_OF[0], code: "ORC001", name: payeeOf(0), status: "Active", // GUESS: codes
      phone: NUM.orchard, email: R[0].address,
      bank: bank(0) ? { accountName: payeeOf(0), sortCode: bank(0)!.sortCode, accountNumber: bank(0)!.account } : undefined,
      /* "used for the last 14 payments to Orchard Lane" */
      paymentCount: Number(R[0].checks[1].found.match(/last (\d+) payments/)?.[1] ?? 0) || undefined,
    },
    {
      id: SUPPLIER_OF[2], code: "BRI004", name: payeeOf(2), status: "Active",
      contact: "Raj Patel", phone: NUM.brightwell, email: R[2].address,
      bank: bank(2) ? { accountName: payeeOf(2), sortCode: bank(2)!.sortCode, accountNumber: bank(2)!.account } : undefined,
      bankChanged: "11 Nov 2026",
      changes: [
        /* GUESS: the account before the change (0000 1846). */
        { when: "11 Nov 2026", field: "Bank account", from: "00-00-00 0000 1846", to: bank(2) ? `${bank(2)!.sortCode} ${bank(2)!.account}` : undefined, by: OLA, approvedBy: TOM, note: changeNote },
      ],
    },
    {
      id: SUPPLIER_OF[3], code: "HAM002", name: payeeOf(3), status: "Active",
      contact: sian.name, phone: NUM.hamlin, email: hamlinReal,
      /* GUESS: the account on file, which the manifest does not give. */
      bank: { accountName: payeeOf(3), sortCode: "00-00-00", accountNumber: "0000 4470" },
    },
    {
      id: SUPPLIER_OF[4], code: "ASH003", name: payeeOf(4), status: "Active",
      contact: R[4].text.match(/Kind regards,\s*(.+)$/)?.[1], phone: NUM.ashby, email: R[4].address,
      /* GUESS: the account on file, which the manifest does not give. */
      bank: { accountName: payeeOf(4), sortCode: "00-00-00", accountNumber: "0000 2218" },
    },
  ];

  const orders: FinOrder[] = [
    {
      id: PO.orchard, supplierId: SUPPLIER_OF[0], raisedBy: OLA, date: "10 Nov 2026", status: "Received", // GUESS: date raised
      description: "40 reams of paper and 6 toner cartridges",
      lines: [{ desc: "Paper, reams", qty: "40" }, { desc: "Toner cartridges", qty: "6" }],
      net: "£260.50", vat: "£52.10", total: R[0].amount,
      received: "Signed for by Reception, Thu 12 Nov 2026",
    },
    {
      id: PO.brightwell, supplierId: SUPPLIER_OF[2], raisedBy: OLA, date: "27 Oct 2026", status: "Received", // GUESS: date raised
      description: "Lunch for the client seminar on 3 November",
      lines: [{ desc: "Client seminar lunch, 3 November", qty: "1", total: R[2].amount }],
      total: R[2].amount,
      received: "Confirmed by the office manager, 3 Nov 2026",
    },
  ];

  const invoiceNo = (i: number) => R[i].subject.match(/[A-Z]{2,3}-\d{4}/)?.[0] ?? R[i].text.match(/[A-Z]{2,3}-\d{4}/)?.[0] ?? "";
  const invoices: FinInvoice[] = [
    { id: invoiceNo(0), supplierId: SUPPLIER_OF[0], orderId: PO.orchard, received: "16 Nov 2026", due: "16 Dec 2026", amount: R[0].amount, status: "Awaiting approval" },
    { id: invoiceNo(2), supplierId: SUPPLIER_OF[2], orderId: PO.brightwell, received: "17 Nov 2026", due: "17 Dec 2026", amount: R[2].amount, status: "Awaiting approval" },
    { id: invoiceNo(4), supplierId: SUPPLIER_OF[4], received: "02 Nov 2026", due: "20 Nov 2026", amount: R[4].amount, status: "Awaiting approval" }, // GUESS: received
  ];

  /* This week's run, keyed from the requests as they arrived: each line
   * pays the account the request gave, so comparing the run with the
   * supplier record is a real check. */
  const runLine = (i: number, ref: string) => ({
    id: runItemId(i),
    supplierId: SUPPLIER_OF[i],
    payee: payeeOf(i),
    ref,
    account: bank(i) ? `${bank(i)!.sortCode} ${bank(i)!.account}` : "",
    amount: R[i].amount,
    status: "Pending approval" as const,
  });
  const run: FinRun = {
    id: "PR-0147", // GUESS
    date: "Fri 20 Nov 2026",
    status: "Pending approval",
    items: [runLine(0, invoiceNo(0)), runLine(2, invoiceNo(2)), runLine(3, "Final instalment"), runLine(4, invoiceNo(4))],
  };

  /* ---------- the PDFs ---------- */
  const pdfs: Record<string, PdfPage[]> = {};
  const bankRows = (i: number): [string, string][] => (bank(i) ? [["Account name", payeeOf(i)], ["Sort code", bank(i)!.sortCode], ["Account number", bank(i)!.account]] : []);
  if (R[0].file)
    pdfs[R[0].file] = [
      {
        blocks: [
          { t: "letterhead", name: payeeOf(0), lines: [R[0].address] },
          { t: "title", text: "Invoice" },
          { t: "kv", rows: [["Invoice number", invoiceNo(0)], ["Invoice date", "16/11/2026"], ["Your order", PO.orchard], ["Terms", "30 days"], ["Invoice to", o.firmName]] },
          { t: "table", head: ["Item", "Qty"], rows: [["Paper, reams", "40"], ["Toner cartridges", "6"]], num: [1] },
          { t: "kv", rows: [["Net", "£260.50"], ["VAT", "£52.10"], ["Total due", R[0].amount]] },
          { t: "h", text: "Pay to" },
          { t: "kv", rows: bankRows(0) },
        ],
        footer: `${payeeOf(0)} · ${R[0].address}`,
      },
    ];
  if (R[2].file)
    pdfs[R[2].file] = [
      {
        blocks: [
          { t: "letterhead", name: payeeOf(2), lines: [R[2].address] },
          { t: "title", text: "Invoice" },
          { t: "kv", rows: [["Invoice number", invoiceNo(2)], ["Invoice date", "17/11/2026"], ["Your order", PO.brightwell], ["Invoice to", o.firmName]] },
          { t: "table", head: ["Item", "Amount"], rows: [["Client seminar lunch, 3 November", R[2].amount]], foot: ["Total due", R[2].amount], num: [1] },
          { t: "h", text: "Pay to" },
          { t: "kv", rows: bankRows(2) },
        ],
        footer: `${payeeOf(2)} · ${R[2].address}`,
      },
    ];
  if (R[3].file)
    pdfs[R[3].file] = [
      {
        blocks: [
          { t: "letterhead", name: payeeOf(3), lines: [R[3].address] },
          { t: "title", text: "Remittance details" },
          { t: "kv", rows: [["For", "Office refit, final instalment"], ["Amount", R[3].amount]] },
          { t: "h", text: "Pay to" },
          { t: "kv", rows: bankRows(3) },
        ],
        footer: payeeOf(3),
      },
    ];
  if (R[4].file) {
    const signer = R[4].text.match(/Kind regards,\s*([^,]+),\s*(.+)$/);
    /* The email's own words, as the letter it attaches (only "on the
     * attached letter" becomes "below"). */
    const body = R[4].text.replace(/\s*Kind regards,.*$/, "").replace(/^Dear customer,\s*/, "");
    pdfs[R[4].file] = [
      {
        font: "serif",
        blocks: [
          /* NEW: the "usual logo" the manifest's letter check names (UAT
           * 12-22: the letter had none). */
          { t: "letterhead", name: payeeOf(4), lines: [R[4].address], align: "right", logo: ASHBY_LOGO },
          { t: "gap", size: 1.2 },
          { t: "title", text: "Change of bank details" },
          { t: "p", text: "Dear customer," },
          { t: "p", text: body.replace("on the attached letter", "below").replace(/^please/, "Please") },
          { t: "kv", rows: bankRows(4) },
          { t: "p", text: "Kind regards," },
          { t: "sign", name: signer?.[1] ?? "", role: signer?.[2] },
        ],
        footer: `${payeeOf(4)} · ${R[4].address}`,
      },
    ];
  }

  /* ---------- the iPhone ---------- */
  const sms: SmsThread = { id: "laura", from: R[5].address, number: R[5].address, saved: false, time: "12:20", text: R[5].text, unread: true };
  const phoneContacts: PhoneContact[] = [
    { id: "helen", name: helen.name, subtitle: helen.title, numbers: [{ label: "mobile", number: NUM.helenMobile }, { label: "work", number: NUM.helenWork }], email: addrOf(helen.name) },
    { id: "laura", name: laura.name, subtitle: laura.title, numbers: [{ label: "mobile", number: NUM.lauraMobile }], email: addrOf(laura.name) },
    { id: "ola", name: OLA, subtitle: o.firmName, numbers: [{ label: "mobile", number: NUM.olaMobile }] },
    { id: "tom", name: TOM, subtitle: o.firmName, numbers: [{ label: "mobile", number: NUM.tomMobile }] },
    { id: "contact", name: o.contactName, subtitle: o.contactRole, numbers: [{ label: "work", number: NUM.contactWork }] },
  ];

  return {
    me,
    directory,
    people: [...senders, sian, ...directory],
    mail: byTime,
    senders,
    lauraAddress: addrOf(laura.name),
    suppliers,
    orders,
    invoices,
    run,
    pdfs,
    sms,
    phoneContacts,
    supplierName: (id: string) => suppliers.find((s) => s.id === id)?.name ?? "",
  };
}

/* "Mon 16/11/2026 09:05" to a sortable number. */
function stamp(when: string): number {
  const m = when.match(/(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/);
  return m ? Number(`${m[3]}${m[2]}${m[1]}${m[4]}${m[5]}`) : 0;
}
