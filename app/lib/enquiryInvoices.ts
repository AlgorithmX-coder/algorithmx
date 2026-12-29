import Stripe from "stripe";
import { prisma } from "@/app/lib/prisma";
import { stripe } from "@/app/lib/stripe";
import { enquiryKind } from "@/app/lib/schoolEnquiries";
import { INVOICE_FOOTER, PAY_WITHIN_DAYS, checkLines, defaultMemo, gbp, invoiceTotalPence, type InvoiceLine } from "@/app/lib/invoiceLines";

/**
 * Invoices sent to an enquirer from /admin/enquiries/<id> (owner,
 * 2026-12-28: "generate an invoice ... once they have paid it, we can
 * confirm it, and then we'll onboard them").
 *
 * Stripe does the invoice itself: it numbers it, emails it to the
 * enquirer, and hosts the page they pay on, by card or bank transfer,
 * whichever is switched on in the Stripe dashboard. Our row is a copy so
 * the enquiry page lists invoices without calling Stripe.
 *
 * All or nothing: if any Stripe step fails, the half-made invoice is
 * deleted (a draft) or voided (already finalised), nothing is stored, and
 * staff are told nothing was sent. No VAT (see invoiceLines.ts).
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
  const s = stripe();
  let made: Stripe.Invoice | null = null;
  let sent: Stripe.Invoice;
  try {
    const customer = await customerFor(s, n);
    made = await s.invoices.create({
      customer,
      currency: "gbp",
      collection_method: "send_invoice",
      days_until_due: n.payWithinDays,
      auto_advance: false,
      pending_invoice_items_behavior: "exclude",
      description: (n.memo?.trim() || defaultMemo(kind, n.billTo.trim(), n.units)).slice(0, 500),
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
    sent = await s.invoices.sendInvoice(made.id!);
  } catch (err) {
    console.error("[enquiry-invoice] Stripe failed", err);
    if (made?.id) {
      try {
        if (made.status === "draft") await s.invoices.del(made.id);
        else await s.invoices.voidInvoice(made.id);
      } catch (cleanup) {
        console.error("[enquiry-invoice] cleanup failed", made.id, cleanup);
      }
    }
    return { ok: false, error: "Stripe did not create the invoice, so nothing was sent. Try again in a moment.", status: 502 };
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
        sentTo: n.email.trim().toLowerCase(),
        hostedUrl: sent.hosted_invoice_url ?? null,
        pdfUrl: sent.invoice_pdf ?? null,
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
        body: `${invoiceName(r.number)} for ${gbp(total)}, sent to ${r.sentTo} by Stripe${due ? `, due ${due}` : ""}. ${lineSummary(n.lines)}`,
        staffId: n.staffId,
      },
    });
    await tx.schoolEnquiry.update({ where: { id: enquiry.id }, data: { stage: "invoiced" } });
    return r;
  });
  return { ok: true, invoice: toInvoiceRow(row) };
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
  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.enquiryInvoice.update({ where: { id: r.id }, data: { status: "void" } });
    await tx.enquiryMessage.create({
      data: { enquiryId: r.enquiryId, direction: "note", subject: `${invoiceName(r.number)} cancelled`, body: `${invoiceName(r.number)} for ${gbp(r.totalPence)} was cancelled. Stripe marks it void, so it can no longer be paid.`, staffId: args.staffId },
    });
    const stillOpen = await tx.enquiryInvoice.count({ where: { enquiryId: r.enquiryId, status: { in: ["open", "paid"] } } });
    if (!stillOpen) await tx.schoolEnquiry.update({ where: { id: r.enquiryId }, data: { stage: "talking" } });
    return u;
  });
  return { ok: true, invoice: toInvoiceRow(updated) };
}
