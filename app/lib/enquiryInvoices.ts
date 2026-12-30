import Stripe from "stripe";
import { prisma } from "@/app/lib/prisma";
import { stripe } from "@/app/lib/stripe";
import { enquiryKind } from "@/app/lib/schoolEnquiries";
import { teamInbox } from "@/app/lib/enquiryThread";
import { sendEmail } from "@/app/lib/resend";
import { invoiceEmail } from "@/app/lib/invoiceMail";
import { renderInvoicePdf, type InvoiceSheet } from "@/app/lib/invoicePdf";
import { INVOICE_FOOTER, PAID_WAYS, PAY_WITHIN_DAYS, checkLines, defaultMemo, gbp, invoiceTotalPence, type InvoiceLine, type PaidWay } from "@/app/lib/invoiceLines";

/**
 * Invoices sent to an enquirer from /admin/enquiries/<id> (owner,
 * 2026-12-28: "generate an invoice ... once they have paid it, we can
 * confirm it, and then we'll onboard them").
 *
 * Stripe keeps the books: it numbers the invoice (set its prefix to "AX"
 * in the Stripe dashboard for AX-0001, AX-0002...) and hosts the page it is
 * paid on, by card or bank transfer, whichever is switched on there. The
 * invoice itself is ours (owner, 2026-12-29: "Invoices need to look far
 * better than that"): invoicePdf.ts draws it in the "Holo" design and we
 * email it from AlgorithmX (invoiceMail.ts) with the PDF attached, so
 * Stripe's own email is never sent. Our row is a copy, so the enquiry page
 * lists invoices without calling Stripe, and holds what the PDF shows so
 * it can be drawn again.
 *
 * All or nothing: if any Stripe step or the email fails, the half-made
 * invoice is deleted (a draft) or voided (already finalised), nothing is
 * stored, and staff are told nothing was sent. No VAT (see invoiceLines.ts).
 *
 * Server only.
 */

export function invoicesReady(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

export interface InvoiceRow {
  id: string;
  number: string;
  status: "open" | "paid" | "void";
  totalPence: number;
  units: number;
  billTo: string;
  sentTo: string;
  hostedUrl: string;
  pdfUrl: string;
  dueAt: Date | null;
  paidAt: Date | null;
  /** "stripe", "bank transfer", "cash", "cheque", or "" while unpaid. */
  paidVia: string;
  /** The company it set up, once onboarded. */
  orgId: string;
  onboardedAt: Date | null;
  createdAt: Date;
}

type Row = Awaited<ReturnType<typeof prisma.enquiryInvoice.findFirstOrThrow>>;

export function toInvoiceRow(r: Row): InvoiceRow {
  const status = r.status === "paid" || r.status === "void" ? r.status : "open";
  return {
    id: r.id,
    number: r.number ?? "",
    status,
    totalPence: r.totalPence,
    units: r.units,
    billTo: r.billTo,
    sentTo: r.sentTo,
    hostedUrl: r.hostedUrl ?? "",
    pdfUrl: r.pdfUrl ?? "",
    dueAt: r.dueAt,
    paidAt: r.paidAt,
    paidVia: r.paidVia ?? "",
    orgId: r.orgId ?? "",
    onboardedAt: r.onboardedAt,
    createdAt: r.createdAt,
  };
}

export interface NewInvoice {
  enquiryId: string;
  billTo: string;
  email: string;
  address?: { line1?: string; city?: string; postcode?: string };
  lines: InvoiceLine[];
  units: number;
  payWithinDays: number;
  poNumber?: string;
  memo?: string;
  staffId: string;
}

export type InvoiceResult = { ok: true; invoice: InvoiceRow } | { ok: false; error: string; status: number };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const asLines = (v: unknown): InvoiceLine[] =>
  Array.isArray(v) ? v.map((l) => ({ description: String(l?.description ?? ""), quantity: Number(l?.quantity ?? 0), unitPence: Number(l?.unitPence ?? 0) })) : [];

function addressLines(a: NewInvoice["address"]): string[] {
  return [a?.line1, a?.city, a?.postcode].map((x) => x?.trim() ?? "").filter(Boolean);
}

function memoFor(n: Pick<NewInvoice, "memo" | "billTo" | "units">, kind: "school" | "company"): string {
  return (n.memo?.trim() || defaultMemo(kind, n.billTo.trim(), n.units)).slice(0, 500);
}

/** The PDF of an invoice staff are about to send, marked Preview, with no
    pay code. Nothing goes to Stripe. */
export async function previewInvoicePdf(n: Omit<NewInvoice, "staffId">): Promise<{ ok: true; pdf: ArrayBuffer } | { ok: false; error: string; status: number }> {
  const bad = checkNewInvoice(n);
  if (bad) return { ok: false, error: bad, status: 400 };
  const enquiry = await prisma.schoolEnquiry.findUnique({ where: { id: n.enquiryId } });
  if (!enquiry) return { ok: false, error: "That enquiry does not exist.", status: 404 };
  const kind = enquiryKind(enquiry.kind);
  const pdf = renderInvoicePdf({
    number: "",
    status: "preview",
    issuedAt: new Date(),
    dueAt: null,
    payWithinDays: n.payWithinDays,
    poNumber: n.poNumber?.trim() || undefined,
    kind,
    units: n.units,
    billTo: n.billTo.trim(),
    address: addressLines(n.address),
    email: n.email.trim().toLowerCase(),
    memo: memoFor(n, kind),
    lines: n.lines,
    payUrl: "",
    fromEmail: teamInbox(kind),
  });
  return { ok: true, pdf };
}

/** A sent invoice's PDF, drawn again from our copy, for /admin. */
export async function invoicePdfFor(invoiceId: string): Promise<{ number: string; pdf: ArrayBuffer } | null> {
  const r = await prisma.enquiryInvoice.findUnique({ where: { id: invoiceId }, include: { enquiry: { select: { kind: true } } } });
  if (!r) return null;
  const kind = enquiryKind(r.enquiry.kind);
  const status: InvoiceSheet["status"] = r.status === "paid" || r.status === "void" ? r.status : "open";
  const pdf = renderInvoicePdf({
    number: r.number ?? "",
    status,
    issuedAt: r.createdAt,
    dueAt: r.dueAt,
    payWithinDays: 30,
    poNumber: r.poNumber ?? undefined,
    kind,
    units: r.units,
    billTo: r.billTo,
    address: r.billAddress,
    email: r.sentTo,
    memo: r.memo ?? defaultMemo(kind, r.billTo, r.units),
    lines: asLines(r.lines),
    payUrl: r.hostedUrl ?? "",
    paidAt: r.paidAt,
    fromEmail: teamInbox(kind),
  });
  return { number: r.number ?? r.id, pdf };
}

function invoiceName(number: string | null): string {
  return number ? `Invoice ${number}` : "The invoice";
}

/** "25 x Cyber Secured seat, one year (...) at £69." one line each. */
export function lineSummary(lines: InvoiceLine[]): string {
  return lines.map((l) => `${l.quantity} x ${l.description.trim()} at ${gbp(l.unitPence)}.`).join(" ");
}

/** What is wrong with a new invoice before Stripe is called, or null. */
export function checkNewInvoice(n: Omit<NewInvoice, "enquiryId" | "staffId">): string | null {
  if (!n.billTo.trim()) return "Who is the invoice to? Fill in Bill to.";
  if (n.billTo.length > 120) return "Keep Bill to under 120 characters.";
  if (!EMAIL.test(n.email.trim())) return "Check the email address the invoice goes to.";
  const bad = checkLines(n.lines);
  if (bad) return bad;
  if (!Number.isInteger(n.units) || n.units < 1 || n.units > 100_000) return "Say how many seats or places this invoice pays for.";
  if (!(PAY_WITHIN_DAYS as readonly number[]).includes(n.payWithinDays)) return "Choose when it must be paid by.";
  if (n.poNumber && n.poNumber.length > 60) return "Keep the PO number under 60 characters.";
  if (n.memo && n.memo.length > 500) return "Keep the note under 500 characters.";
  return null;
}

/** Reuse the Stripe customer for this email, so one organisation's invoices
    sit together in the Stripe dashboard; keep its name and address current. */
async function customerFor(s: Stripe, n: NewInvoice): Promise<string> {
  const email = n.email.trim().toLowerCase();
  const address = n.address && (n.address.line1 || n.address.city || n.address.postcode)
    ? { line1: n.address.line1?.trim() || undefined, city: n.address.city?.trim() || undefined, postal_code: n.address.postcode?.trim() || undefined, country: "GB" }
    : undefined;
  const found = await s.customers.list({ email, limit: 1 });
  const existing = found.data[0];
  if (existing) {
    await s.customers.update(existing.id, { name: n.billTo.trim(), ...(address ? { address } : {}) });
    return existing.id;
  }
  const c = await s.customers.create({ email, name: n.billTo.trim(), ...(address ? { address } : {}), metadata: { enquiryId: n.enquiryId } });
  return c.id;
}

export async function createAndSendInvoice(n: NewInvoice): Promise<InvoiceResult> {
  if (!invoicesReady()) return { ok: false, error: "Stripe is not connected here, so invoices cannot be sent.", status: 503 };
  const bad = checkNewInvoice(n);
  if (bad) return { ok: false, error: bad, status: 400 };
  const enquiry = await prisma.schoolEnquiry.findUnique({ where: { id: n.enquiryId } });
  if (!enquiry) return { ok: false, error: "That enquiry does not exist.", status: 404 };

  const kind = enquiryKind(enquiry.kind);
  const total = invoiceTotalPence(n.lines);
  const memo = memoFor(n, kind);
  const address = addressLines(n.address);
  const sentTo = n.email.trim().toLowerCase();
  const contact = teamInbox(kind);
  const s = stripe();
  let made: Stripe.Invoice | null = null;
  let sent: Stripe.Invoice;
  let emailId: string | null;
  try {
    const customer = await customerFor(s, n);
    made = await s.invoices.create({
      customer,
      currency: "gbp",
      collection_method: "send_invoice",
      days_until_due: n.payWithinDays,
      auto_advance: false,
      pending_invoice_items_behavior: "exclude",
      description: memo,
      footer: INVOICE_FOOTER,
      ...(n.poNumber?.trim() ? { custom_fields: [{ name: "PO number", value: n.poNumber.trim() }] } : {}),
      metadata: { enquiryId: enquiry.id, kind, units: String(n.units) },
    });
    for (const l of n.lines) {
      await s.invoiceItems.create({
        customer,
        invoice: made.id,
        currency: "gbp",
        description: l.description.trim(),
        quantity: l.quantity,
        unit_amount_decimal: Stripe.Decimal.from(l.unitPence),
      });
    }
    made = await s.invoices.finalizeInvoice(made.id!);
    if (made.total !== total) throw new Error(`Stripe total ${made.total} does not match ${total}`);
    if (!made.hosted_invoice_url || !made.number) throw new Error("Stripe gave no pay page or number");
    sent = made;

    /* Our invoice, by our email. Stripe's sendInvoice is never called, so
       the customer gets this one only. */
    const dueAt = sent.due_date ? new Date(sent.due_date * 1000) : new Date(Date.now() + n.payWithinDays * 86_400_000);
    const pdf = renderInvoicePdf({
      number: sent.number!,
      status: "open",
      issuedAt: new Date(),
      dueAt,
      payWithinDays: n.payWithinDays,
      poNumber: n.poNumber?.trim() || undefined,
      kind,
      units: n.units,
      billTo: n.billTo.trim(),
      address,
      email: sentTo,
      memo,
      lines: n.lines,
      payUrl: sent.hosted_invoice_url!,
      fromEmail: contact,
    });
    const mail = invoiceEmail({ number: sent.number!, billTo: n.billTo.trim(), memo, lines: n.lines, totalPence: total, dueAt, payUrl: sent.hosted_invoice_url!, poNumber: n.poNumber, contactEmail: contact });
    ({ id: emailId } = await sendEmail({
      to: sentTo,
      subject: mail.subject,
      html: mail.html,
      text: mail.text,
      replyTo: contact,
      attachments: [{ filename: `AlgorithmX invoice ${sent.number}.pdf`, content: Buffer.from(pdf) }],
    }));
  } catch (err) {
    console.error("[enquiry-invoice] send failed", err);
    if (made?.id) {
      try {
        if (made.status === "draft") await s.invoices.del(made.id);
        else await s.invoices.voidInvoice(made.id);
      } catch (cleanup) {
        console.error("[enquiry-invoice] cleanup failed", made.id, cleanup);
      }
    }
    return { ok: false, error: "The invoice did not go out, so nothing was sent and nothing was saved. Try again in a moment.", status: 502 };
  }

  const dueAt = sent.due_date ? new Date(sent.due_date * 1000) : null;
  const row = await prisma.$transaction(async (tx) => {
    const r = await tx.enquiryInvoice.create({
      data: {
        enquiryId: enquiry.id,
        stripeInvoiceId: sent.id!,
        number: sent.number ?? null,
        status: "open",
        totalPence: total,
        units: n.units,
        lines: n.lines.map((l) => ({ description: l.description.trim(), quantity: l.quantity, unitPence: l.unitPence })),
        billTo: n.billTo.trim(),
        sentTo,
        memo,
        poNumber: n.poNumber?.trim() || null,
        billAddress: address,
        hostedUrl: sent.hosted_invoice_url ?? null,
        pdfUrl: null,
        dueAt,
        staffId: n.staffId,
      },
    });
    const due = dueAt ? dueAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" }) : "";
    await tx.enquiryMessage.create({
      data: {
        enquiryId: enquiry.id,
        direction: "out",
        subject: invoiceName(r.number),
        body: `${invoiceName(r.number)} for ${gbp(total)}, emailed to ${r.sentTo} with the PDF attached${due ? `, due ${due}` : ""}. ${lineSummary(n.lines)}`,
        staffId: n.staffId,
        emailId,
      },
    });
    await tx.schoolEnquiry.update({ where: { id: enquiry.id }, data: { stage: "invoiced" } });
    return r;
  });
  return { ok: true, invoice: toInvoiceRow(row) };
}

/* ── Paid and cancelled ───────────────────────────────────────────────
 * An invoice turns Paid in one of two ways (owner, 2026-12-29: "What if
 * they pay cash?"):
 *  - online: Stripe tells the webhook (invoice.paid), and the enquiry page
 *    also asks Stripe about open invoices each time it opens, so a missed
 *    webhook cannot leave one stuck on "Awaiting payment";
 *  - another way (bank transfer straight to us, cash, cheque): staff tick
 *    it in /admin, and Stripe is told it was paid outside Stripe, so its
 *    books agree and the pay page stops taking money.
 * Both end in recordPaid, which only moves an OPEN row, so whichever
 * arrives second changes nothing and writes no second note. */

const isPaidWay = (v: unknown): v is PaidWay => typeof v === "string" && (PAID_WAYS as readonly string[]).includes(v);

/** "Paid online through Stripe", "Paid by cash". */
export function paidViaLabel(v: string | null | undefined): string {
  if (!v) return "";
  return v === "stripe" ? "Paid online through Stripe" : `Paid by ${v}`;
}

const longDate = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

/** A "2026-12-30" from the date box, as midday that day (so no time zone
    can move it onto the day before). */
function dayFrom(s: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s ? null : d;
}

/** Today in London, as "2026-12-30". */
export function londonToday(now = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

/** What is wrong with a "paid another way" tick, or null. */
export function checkPaidTick(way: unknown, receivedOn: string, now = new Date()): string | null {
  if (!isPaidWay(way)) return "Say how they paid.";
  const d = dayFrom(receivedOn);
  if (!d) return "Say which day the money arrived.";
  if (receivedOn > londonToday(now)) return "The day the money arrived cannot be in the future.";
  if (now.getTime() - d.getTime() > 400 * 86_400_000) return "Check the day the money arrived; that is over a year ago.";
  return null;
}

/** Move an open invoice to Paid, note it on the conversation and move the
    enquiry on. Returns the row, and whether this call was the one that
    changed it. Null if the Stripe invoice is not one of ours. */
async function recordPaid(a: { stripeInvoiceId: string; paidAt: Date; paidVia: string; staffId: string | null }): Promise<{ row: Row; changed: boolean } | null> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.enquiryInvoice.updateMany({ where: { stripeInvoiceId: a.stripeInvoiceId, status: "open" }, data: { status: "paid", paidAt: a.paidAt, paidVia: a.paidVia } });
    const row = await tx.enquiryInvoice.findUnique({ where: { stripeInvoiceId: a.stripeInvoiceId } });
    if (!row) return null;
    if (!count) return { row, changed: false };
    const what = `${invoiceName(row.number)} for ${gbp(row.totalPence)}`;
    const body =
      a.paidVia === "stripe"
        ? `${what} was paid online through Stripe on ${longDate(a.paidAt)}.`
        : `${what} was marked paid by ${a.paidVia}, received ${longDate(a.paidAt)}. Stripe records it as paid outside Stripe, so it can no longer be paid online.`;
    await tx.enquiryMessage.create({ data: { enquiryId: row.enquiryId, direction: "note", subject: `${invoiceName(row.number)} paid`, body, staffId: a.staffId } });
    await tx.schoolEnquiry.update({ where: { id: row.enquiryId }, data: { stage: "paid" } });
    return { row, changed: true };
  });
}

/** Move an open invoice to Cancelled and step the enquiry back to where
    its other invoices leave it. */
async function recordVoid(a: { stripeInvoiceId: string; staffId: string | null }): Promise<{ row: Row; changed: boolean } | null> {
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.enquiryInvoice.updateMany({ where: { stripeInvoiceId: a.stripeInvoiceId, status: "open" }, data: { status: "void" } });
    const row = await tx.enquiryInvoice.findUnique({ where: { stripeInvoiceId: a.stripeInvoiceId } });
    if (!row) return null;
    if (!count) return { row, changed: false };
    await tx.enquiryMessage.create({
      data: { enquiryId: row.enquiryId, direction: "note", subject: `${invoiceName(row.number)} cancelled`, body: `${invoiceName(row.number)} for ${gbp(row.totalPence)} was cancelled. Stripe marks it void, so it can no longer be paid.`, staffId: a.staffId },
    });
    const paid = await tx.enquiryInvoice.count({ where: { enquiryId: row.enquiryId, status: "paid" } });
    const open = paid ? 0 : await tx.enquiryInvoice.count({ where: { enquiryId: row.enquiryId, status: "open" } });
    await tx.schoolEnquiry.update({ where: { id: row.enquiryId }, data: { stage: paid ? "paid" : open ? "invoiced" : "talking" } });
    return { row, changed: true };
  });
}

/** Stripe says an invoice is paid (webhook, or the check when the enquiry
    page opens). A tick from staff wrote how they paid onto the Stripe
    invoice first, so that is kept; anything else was paid online. */
export async function invoicePaidInStripe(inv: Stripe.Invoice): Promise<{ recorded: boolean } | { skipped: string }> {
  if (!inv.id) return { skipped: "no invoice id" };
  const way = inv.metadata?.paid_via;
  const ticked = isPaidWay(way) ? dayFrom(inv.metadata?.paid_on ?? "") : null;
  const paidAt = ticked ?? (inv.status_transitions?.paid_at ? new Date(inv.status_transitions.paid_at * 1000) : new Date());
  const r = await recordPaid({ stripeInvoiceId: inv.id, paidAt, paidVia: ticked && isPaidWay(way) ? way : "stripe", staffId: null });
  return r ? { recorded: r.changed } : { skipped: "not an enquiry invoice" };
}

/** Stripe says an invoice was voided (perhaps from the Stripe dashboard). */
export async function invoiceVoidedInStripe(inv: Stripe.Invoice): Promise<{ recorded: boolean } | { skipped: string }> {
  if (!inv.id) return { skipped: "no invoice id" };
  const r = await recordVoid({ stripeInvoiceId: inv.id, staffId: null });
  return r ? { recorded: r.changed } : { skipped: "not an enquiry invoice" };
}

/** Ask Stripe about this enquiry's open invoices and catch up on any paid
    or voided since. Runs when the enquiry page opens; never throws, and
    gives up quickly so a slow Stripe cannot hold the page. */
export async function syncOpenInvoices(enquiryId: string): Promise<void> {
  if (!invoicesReady()) return;
  try {
    const open = await prisma.enquiryInvoice.findMany({ where: { enquiryId, status: "open" }, select: { stripeInvoiceId: true } });
    const s = stripe();
    for (const { stripeInvoiceId } of open) {
      const inv = await s.invoices.retrieve(stripeInvoiceId, {}, { timeout: 4000, maxNetworkRetries: 0 });
      if (inv.status === "paid") await invoicePaidInStripe(inv);
      else if (inv.status === "void") await invoiceVoidedInStripe(inv);
    }
  } catch (err) {
    console.error("[enquiry-invoice] sync failed", enquiryId, err instanceof Error ? err.message : err);
  }
}

/** Staff tick an invoice paid because the money came another way. Stripe
    is told first (paid outside Stripe), so its pay page stops taking money;
    if Stripe says it was paid online meanwhile, that is what is recorded. */
export async function markInvoicePaid(args: { invoiceId: string; way: string; receivedOn: string; staffId: string }): Promise<InvoiceResult> {
  if (!invoicesReady()) return { ok: false, error: "Stripe is not connected here.", status: 503 };
  const bad = checkPaidTick(args.way, args.receivedOn);
  if (bad) return { ok: false, error: bad, status: 400 };
  const way = args.way as PaidWay;
  const r = await prisma.enquiryInvoice.findUnique({ where: { id: args.invoiceId } });
  if (!r) return { ok: false, error: "That invoice does not exist.", status: 404 };
  if (r.status !== "open") return { ok: false, error: r.status === "paid" ? "That invoice is already marked paid." : "That invoice is cancelled, so it cannot be marked paid.", status: 409 };

  const s = stripe();
  let inv: Stripe.Invoice;
  try {
    inv = await s.invoices.retrieve(r.stripeInvoiceId);
  } catch (err) {
    console.error("[enquiry-invoice] retrieve failed", err);
    return { ok: false, error: "Stripe did not answer, so nothing was changed. Try again in a moment.", status: 502 };
  }
  if (inv.status === "paid") {
    const done = await invoicePaidInStripe(inv);
    const now = "recorded" in done ? await prisma.enquiryInvoice.findUnique({ where: { id: r.id } }) : null;
    return now ? { ok: true, invoice: toInvoiceRow(now) } : { ok: false, error: "Stripe says it is paid already. Open the page again.", status: 409 };
  }
  if (inv.status === "void") {
    await invoiceVoidedInStripe(inv);
    return { ok: false, error: "That invoice was cancelled in Stripe, so it cannot be marked paid.", status: 409 };
  }
  if (inv.status !== "open") return { ok: false, error: "Stripe cannot mark that invoice paid. Check it in Stripe.", status: 409 };

  try {
    await s.invoices.update(r.stripeInvoiceId, { metadata: { paid_via: way, paid_on: args.receivedOn } });
    await s.invoices.pay(r.stripeInvoiceId, { paid_out_of_band: true });
  } catch (err) {
    console.error("[enquiry-invoice] pay out of band failed", err);
    /* Take the note off again, so a later payment online is not
       mistaken for this tick. Empty values delete the keys. */
    await s.invoices.update(r.stripeInvoiceId, { metadata: { paid_via: "", paid_on: "" } }).catch(() => {});
    return { ok: false, error: "Stripe did not mark it paid, so nothing was changed. It may have just been paid online; check Stripe before trying again.", status: 502 };
  }

  const done = await recordPaid({ stripeInvoiceId: r.stripeInvoiceId, paidAt: dayFrom(args.receivedOn)!, paidVia: way, staffId: args.staffId });
  return done ? { ok: true, invoice: toInvoiceRow(done.row) } : { ok: false, error: "That invoice does not exist.", status: 404 };
}

/** Cancel an invoice that went out by mistake. Only an unpaid one. */
export async function cancelInvoice(args: { invoiceId: string; staffId: string }): Promise<InvoiceResult> {
  if (!invoicesReady()) return { ok: false, error: "Stripe is not connected here.", status: 503 };
  const r = await prisma.enquiryInvoice.findUnique({ where: { id: args.invoiceId } });
  if (!r) return { ok: false, error: "That invoice does not exist.", status: 404 };
  if (r.status !== "open") return { ok: false, error: r.status === "paid" ? "That invoice is paid, so it cannot be cancelled." : "That invoice is already cancelled.", status: 409 };
  try {
    await stripe().invoices.voidInvoice(r.stripeInvoiceId);
  } catch (err) {
    console.error("[enquiry-invoice] void failed", err);
    return { ok: false, error: "Stripe did not cancel it. It may have just been paid; check Stripe before trying again.", status: 502 };
  }
  const done = await recordVoid({ stripeInvoiceId: r.stripeInvoiceId, staffId: args.staffId });
  return done ? { ok: true, invoice: toInvoiceRow(done.row) } : { ok: false, error: "That invoice does not exist.", status: 404 };
}
