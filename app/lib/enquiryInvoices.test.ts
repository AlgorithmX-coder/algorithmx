import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Invoices from /admin: Stripe makes them and takes the money, we draw
 * the PDF and email it (Stripe's own email is never sent), no VAT is
 * added, the stored total is the one Stripe charges, and a failure
 * half-way, the email included, leaves nothing behind (no row, no open
 * invoice in Stripe). */

const m = vi.hoisted(() => ({
  findUnique: vi.fn(),
  invFindUnique: vi.fn(),
  invCreate: vi.fn(async (a: { data: Record<string, unknown> }) => ({ id: "i1", createdAt: new Date("2026-12-29T10:00:00Z"), paidAt: null, ...a.data })),
  invUpdate: vi.fn(async (a: { data: Record<string, unknown> }) => ({ id: "i1", number: "AX-0001", totalPence: 172500, units: 25, billTo: "Harbour", sentTo: "sam@harbour.example", hostedUrl: null, pdfUrl: null, dueAt: null, paidAt: null, createdAt: new Date(), ...a.data })),
  invCount: vi.fn(async () => 0),
  invUpdateMany: vi.fn(async () => ({ count: 1 })),
  txInvFindUnique: vi.fn(),
  invFindMany: vi.fn(async () => [] as { stripeInvoiceId: string }[]),
  msgCreate: vi.fn(async () => ({})),
  enqUpdate: vi.fn(async () => ({})),
  sendEmail: vi.fn(async (_o: { to: string; subject: string; html: string; replyTo?: string; attachments?: { filename: string; content: Buffer }[] }) => ({ id: "em_1" })),
  s: {
    customers: { list: vi.fn(), create: vi.fn(), update: vi.fn() },
    invoices: { create: vi.fn(), finalizeInvoice: vi.fn(), sendInvoice: vi.fn(), del: vi.fn(), voidInvoice: vi.fn(), retrieve: vi.fn(), update: vi.fn(async () => ({})), pay: vi.fn(async () => ({})) },
    invoiceItems: { create: vi.fn() },
  },
}));

vi.mock("@/app/lib/stripe", () => ({ stripe: () => m.s }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
vi.mock("@/app/lib/prisma", () => {
  const tx = {
    enquiryInvoice: { create: m.invCreate, update: m.invUpdate, count: m.invCount, updateMany: m.invUpdateMany, findUnique: m.txInvFindUnique },
    enquiryMessage: { create: m.msgCreate },
    schoolEnquiry: { update: m.enqUpdate },
  };
  return {
    prisma: {
      schoolEnquiry: { findUnique: m.findUnique },
      enquiryInvoice: { findUnique: m.invFindUnique, findMany: m.invFindMany },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    },
  };
});

import { cancelInvoice, checkNewInvoice, checkPaidTick, createAndSendInvoice, invoicePaidInStripe, invoicePdfFor, invoiceVoidedInStripe, markInvoicePaid, paidViaLabel, previewInvoicePdf, syncOpenInvoices } from "./enquiryInvoices";
import { INVOICE_FOOTER, checkLines, defaultMemo, invoiceTotalPence, poundsToPence, presetsFor } from "./invoiceLines";

const ENQ = { id: "e1", kind: "company", school: "Harbour Accountants", email: "sam@harbour.example", stage: "talking" };
const NEW = {
  enquiryId: "e1",
  billTo: "Harbour Accountants Ltd",
  email: "Accounts@Harbour.example",
  lines: [{ description: "Cyber Secured seat, one year", quantity: 25, unitPence: 6900 }],
  units: 25,
  payWithinDays: 30,
  staffId: "staff1",
};

describe("invoice lines", () => {
  it("adds up with no VAT", () => {
    expect(invoiceTotalPence([{ description: "a", quantity: 25, unitPence: 6900 }, { description: "b", quantity: 1, unitPence: 250000 }])).toBe(172500 + 250000);
  });
  it("reads pounds as typed", () => {
    expect(poundsToPence("69")).toBe(6900);
    expect(poundsToPence("£2,500")).toBe(250000);
    expect(poundsToPence("2250.5")).toBe(225050);
    expect(poundsToPence("12.345")).toBeNull();
    expect(poundsToPence("abc")).toBeNull();
  });
  it("uses the published prices for the ready-made lines", () => {
    expect(presetsFor("company")[0].line.unitPence).toBe(6900);
    expect(presetsFor("school").map((p) => p.line.unitPence)).toEqual([250000, 225000]);
  });
  it("names the first thing wrong", () => {
    expect(checkLines([])).toMatch(/at least one/);
    expect(checkLines([{ description: "", quantity: 1, unitPence: 100 }])).toMatch(/Line 1 needs a description/);
    expect(checkLines([{ description: "x", quantity: 0, unitPence: 100 }])).toMatch(/quantity/);
    expect(checkLines([{ description: "x", quantity: 1, unitPence: NaN }])).toMatch(/price/);
  });
  it("words the note for a company and a school", () => {
    expect(defaultMemo("company", "Harbour", 25)).toContain("25 seats");
    expect(defaultMemo("school", "Oakfield", 100)).toContain("100 pupil places");
  });
});

describe("sending an invoice", { timeout: 30_000 }, () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    m.findUnique.mockResolvedValue(ENQ);
    m.s.customers.list.mockResolvedValue({ data: [] });
    m.s.customers.create.mockResolvedValue({ id: "cus_1" });
    m.s.invoices.create.mockResolvedValue({ id: "in_1", status: "draft" });
    m.s.invoiceItems.create.mockResolvedValue({});
    m.s.invoices.finalizeInvoice.mockResolvedValue({ id: "in_1", status: "open", total: 172500, number: "AX-0001", hosted_invoice_url: "https://invoice.stripe.com/i/x", invoice_pdf: "https://pay.stripe.com/pdf", due_date: 1769904000 });
  });
  afterEach(() => {
    delete process.env.STRIPE_SECRET_KEY;
  });

  it("makes a Stripe invoice with no tax, emails our PDF of it, then stores it and logs it on the thread", async () => {
    const r = await createAndSendInvoice({ ...NEW, poNumber: "PO-77", address: { line1: "12 Quay Street", city: "Bristol", postcode: "BS1 4DJ" } });
    expect(r.ok).toBe(true);
    const inv = m.s.invoices.create.mock.calls[0][0];
    expect(inv).toMatchObject({ customer: "cus_1", currency: "gbp", collection_method: "send_invoice", days_until_due: 30, footer: INVOICE_FOOTER, custom_fields: [{ name: "PO number", value: "PO-77" }] });
    expect(inv.default_tax_rates).toBeUndefined();
    expect(inv.automatic_tax).toBeUndefined();
    const item = m.s.invoiceItems.create.mock.calls[0][0];
    expect(item).toMatchObject({ customer: "cus_1", invoice: "in_1", quantity: 25 });
    expect(String(item.unit_amount_decimal)).toBe("6900");
    expect(item.tax_rates).toBeUndefined();
    expect(m.s.invoices.sendInvoice).not.toHaveBeenCalled();
    const mail = m.sendEmail.mock.calls[0][0];
    expect(mail.to).toBe("accounts@harbour.example");
    expect(mail.subject).toContain("AX-0001");
    expect(mail.html).toContain("https://invoice.stripe.com/i/x");
    expect(mail.replyTo).toBe("admissions@algorithmx.co.uk");
    expect(mail.attachments?.[0].filename).toBe("AlgorithmX invoice AX-0001.pdf");
    expect(mail.attachments?.[0].content.subarray(0, 5).toString()).toBe("%PDF-");
    expect(m.invCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ stripeInvoiceId: "in_1", number: "AX-0001", totalPence: 172500, units: 25, sentTo: "accounts@harbour.example", poNumber: "PO-77", billAddress: ["12 Quay Street", "Bristol", "BS1 4DJ"], pdfUrl: null }) });
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ direction: "out", subject: "Invoice AX-0001", emailId: "em_1" }) });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "invoiced" } });
  });

  it("reuses the Stripe customer for the same email", async () => {
    m.s.customers.list.mockResolvedValue({ data: [{ id: "cus_old" }] });
    await createAndSendInvoice(NEW);
    expect(m.s.customers.create).not.toHaveBeenCalled();
    expect(m.s.customers.update).toHaveBeenCalledWith("cus_old", expect.objectContaining({ name: "Harbour Accountants Ltd" }));
    expect(m.s.invoices.create.mock.calls[0][0].customer).toBe("cus_old");
  });

  it("deletes the draft and stores nothing when a line fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.s.invoiceItems.create.mockRejectedValueOnce(new Error("down"));
    const r = await createAndSendInvoice(NEW);
    expect(r).toMatchObject({ ok: false, status: 502 });
    expect(m.s.invoices.del).toHaveBeenCalledWith("in_1");
    expect(m.s.invoices.sendInvoice).not.toHaveBeenCalled();
    expect(m.invCreate).not.toHaveBeenCalled();
  });

  it("voids it, sends nothing and stores nothing when Stripe's total differs from ours", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.s.invoices.finalizeInvoice.mockResolvedValueOnce({ id: "in_1", status: "open", total: 999 });
    const r = await createAndSendInvoice(NEW);
    expect(r.ok).toBe(false);
    expect(m.s.invoices.voidInvoice).toHaveBeenCalledWith("in_1");
    expect(m.s.invoices.sendInvoice).not.toHaveBeenCalled();
    expect(m.invCreate).not.toHaveBeenCalled();
  });

  it("voids the Stripe invoice and stores nothing when our email does not go", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.sendEmail.mockRejectedValueOnce(new Error("Email send failed"));
    const r = await createAndSendInvoice(NEW);
    expect(r).toMatchObject({ ok: false, status: 502 });
    expect(m.s.invoices.voidInvoice).toHaveBeenCalledWith("in_1");
    expect(m.invCreate).not.toHaveBeenCalled();
    expect(m.enqUpdate).not.toHaveBeenCalled();
  });

  it("previews the PDF without touching Stripe", async () => {
    const r = await previewInvoicePdf(NEW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(Buffer.from(r.pdf).subarray(0, 5).toString()).toBe("%PDF-");
    expect(m.s.invoices.create).not.toHaveBeenCalled();
    expect(m.sendEmail).not.toHaveBeenCalled();
    expect((await previewInvoicePdf({ ...NEW, lines: [] })).ok).toBe(false);
  });

  it("draws a sent invoice again from the stored copy", async () => {
    m.invFindUnique.mockResolvedValue({ id: "i1", number: "AX-0001", status: "paid", totalPence: 172500, units: 25, lines: NEW.lines, billTo: "Harbour", sentTo: "a@h.example", memo: null, poNumber: null, billAddress: [], hostedUrl: "https://invoice.stripe.com/i/x", dueAt: new Date("2027-01-28"), paidAt: new Date("2027-01-02"), createdAt: new Date("2026-12-29"), enquiry: { kind: "company" } });
    const r = await invoicePdfFor("i1");
    expect(r?.number).toBe("AX-0001");
    expect(Buffer.from(r!.pdf).subarray(0, 5).toString()).toBe("%PDF-");
    m.invFindUnique.mockResolvedValue(null);
    expect(await invoicePdfFor("nope")).toBeNull();
  });

  it("refuses before Stripe when the form is wrong, or Stripe is not connected", async () => {
    expect(checkNewInvoice({ ...NEW, email: "nope" })).toMatch(/email/);
    expect(checkNewInvoice({ ...NEW, units: 0 })).toMatch(/seats or places/);
    expect(checkNewInvoice({ ...NEW, payWithinDays: 7 })).toMatch(/paid by/);
    delete process.env.STRIPE_SECRET_KEY;
    const r = await createAndSendInvoice(NEW);
    expect(r).toMatchObject({ ok: false, status: 503 });
    expect(m.s.invoices.create).not.toHaveBeenCalled();
  });
});

describe("cancelling an invoice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
  });

  it("voids an unpaid one in Stripe, notes it, and steps the enquiry back when none is left", async () => {
    m.invFindUnique.mockResolvedValue({ id: "i1", enquiryId: "e1", stripeInvoiceId: "in_1", status: "open", number: "AX-0001", totalPence: 172500 });
    m.txInvFindUnique.mockResolvedValue({ ...ROW, status: "void" });
    const r = await cancelInvoice({ invoiceId: "i1", staffId: "s" });
    expect(r.ok).toBe(true);
    expect(m.s.invoices.voidInvoice).toHaveBeenCalledWith("in_1");
    expect(m.invUpdateMany).toHaveBeenCalledWith({ where: { stripeInvoiceId: "in_1", status: "open" }, data: { status: "void" } });
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ direction: "note" }) });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "talking" } });
  });

  it("never cancels a paid one", async () => {
    m.invFindUnique.mockResolvedValue({ id: "i1", enquiryId: "e1", stripeInvoiceId: "in_1", status: "paid" });
    const r = await cancelInvoice({ invoiceId: "i1", staffId: "s" });
    expect(r).toMatchObject({ ok: false, status: 409 });
    expect(m.s.invoices.voidInvoice).not.toHaveBeenCalled();
  });
});

/* A stored row as the transaction reads it back. */
const ROW = { id: "i1", enquiryId: "e1", stripeInvoiceId: "in_1", status: "paid", number: "AX-0001", totalPence: 172500, units: 25, billTo: "Harbour", sentTo: "sam@harbour.example", hostedUrl: null, pdfUrl: null, dueAt: null, paidAt: new Date("2026-12-30T12:00:00Z"), paidVia: "stripe", createdAt: new Date("2026-12-29T10:00:00Z") };
const NOW = new Date("2026-12-30T15:00:00Z");

describe("paid, and how", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    m.invUpdateMany.mockResolvedValue({ count: 1 });
  });

  it("checks the tick before anything is called", () => {
    expect(checkPaidTick("cash", "2026-12-30", NOW)).toBeNull();
    expect(checkPaidTick("bank transfer", "2026-12-01", NOW)).toBeNull();
    expect(checkPaidTick("card", "2026-12-30", NOW)).toMatch(/how they paid/);
    expect(checkPaidTick("cash", "30/12/2026", NOW)).toMatch(/which day/);
    expect(checkPaidTick("cash", "2026-02-30", NOW)).toMatch(/which day/);
    expect(checkPaidTick("cash", "2026-12-31", NOW)).toMatch(/future/);
    expect(checkPaidTick("cash", "2025-01-01", NOW)).toMatch(/over a year/);
  });

  it("words how it was paid", () => {
    expect(paidViaLabel("stripe")).toBe("Paid online through Stripe");
    expect(paidViaLabel("cash")).toBe("Paid by cash");
    expect(paidViaLabel(null)).toBe("");
  });

  it("ticks an invoice paid online from Stripe's webhook, once", async () => {
    m.txInvFindUnique.mockResolvedValue(ROW);
    const r = await invoicePaidInStripe({ id: "in_1", metadata: {}, status_transitions: { paid_at: Date.parse("2026-12-30T09:15:00Z") / 1000 } } as never);
    expect(r).toEqual({ recorded: true });
    expect(m.invUpdateMany).toHaveBeenCalledWith({ where: { stripeInvoiceId: "in_1", status: "open" }, data: { status: "paid", paidAt: new Date("2026-12-30T09:15:00Z"), paidVia: "stripe" } });
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ direction: "note", body: expect.stringContaining("paid online through Stripe on 30 December 2026") }) });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "paid" } });

    /* Stripe sends it again: nothing more is written. */
    vi.clearAllMocks();
    m.invUpdateMany.mockResolvedValue({ count: 0 });
    m.txInvFindUnique.mockResolvedValue(ROW);
    expect(await invoicePaidInStripe({ id: "in_1", metadata: {}, status_transitions: { paid_at: 1 } } as never)).toEqual({ recorded: false });
    expect(m.msgCreate).not.toHaveBeenCalled();
    expect(m.enqUpdate).not.toHaveBeenCalled();
  });

  it("keeps the way and day staff ticked when Stripe echoes it back", async () => {
    m.txInvFindUnique.mockResolvedValue(ROW);
    await invoicePaidInStripe({ id: "in_1", metadata: { paid_via: "cash", paid_on: "2026-12-28" }, status_transitions: { paid_at: 1 } } as never);
    expect(m.invUpdateMany).toHaveBeenCalledWith(expect.objectContaining({ data: { status: "paid", paidAt: new Date("2026-12-28T12:00:00Z"), paidVia: "cash" } }));
  });

  it("ignores invoices that are not ours", async () => {
    m.invUpdateMany.mockResolvedValue({ count: 0 });
    m.txInvFindUnique.mockResolvedValue(null);
    expect(await invoicePaidInStripe({ id: "in_other", metadata: {}, status_transitions: {} } as never)).toEqual({ skipped: "not an enquiry invoice" });
    expect(await invoiceVoidedInStripe({ id: "in_other" } as never)).toEqual({ skipped: "not an enquiry invoice" });
    expect(m.msgCreate).not.toHaveBeenCalled();
  });

  it("a cancel in Stripe keeps the enquiry Paid if another invoice is paid", async () => {
    m.txInvFindUnique.mockResolvedValue({ ...ROW, status: "void" });
    m.invCount.mockResolvedValueOnce(1);
    expect(await invoiceVoidedInStripe({ id: "in_1" } as never)).toEqual({ recorded: true });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "paid" } });
  });

  it("marks one paid another way: Stripe told first, outside Stripe, then noted", async () => {
    m.invFindUnique.mockResolvedValue({ ...ROW, status: "open", paidAt: null, paidVia: null });
    m.s.invoices.retrieve.mockResolvedValue({ id: "in_1", status: "open" });
    m.txInvFindUnique.mockResolvedValue({ ...ROW, paidVia: "cash" });
    const r = await markInvoicePaid({ invoiceId: "i1", way: "cash", receivedOn: "2026-12-29", staffId: "staff1" });
    expect(r).toMatchObject({ ok: true, invoice: { status: "paid", paidVia: "cash" } });
    expect(m.s.invoices.update).toHaveBeenCalledWith("in_1", { metadata: { paid_via: "cash", paid_on: "2026-12-29" } });
    expect(m.s.invoices.pay).toHaveBeenCalledWith("in_1", { paid_out_of_band: true });
    expect(m.invUpdateMany).toHaveBeenCalledWith({ where: { stripeInvoiceId: "in_1", status: "open" }, data: { status: "paid", paidAt: new Date("2026-12-29T12:00:00Z"), paidVia: "cash" } });
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ staffId: "staff1", body: expect.stringContaining("marked paid by cash, received 29 December 2026") }) });
  });

  it("records it as paid online if Stripe already took the money", async () => {
    m.invFindUnique.mockResolvedValueOnce({ ...ROW, status: "open", paidAt: null, paidVia: null }).mockResolvedValueOnce(ROW);
    m.s.invoices.retrieve.mockResolvedValue({ id: "in_1", status: "paid", metadata: {}, status_transitions: { paid_at: 1_767_000_000 } });
    m.txInvFindUnique.mockResolvedValue(ROW);
    const r = await markInvoicePaid({ invoiceId: "i1", way: "cash", receivedOn: "2026-12-29", staffId: "staff1" });
    expect(r).toMatchObject({ ok: true, invoice: { paidVia: "stripe" } });
    expect(m.s.invoices.pay).not.toHaveBeenCalled();
  });

  it("changes nothing if Stripe refuses, and takes its note off again", async () => {
    m.invFindUnique.mockResolvedValue({ ...ROW, status: "open", paidAt: null, paidVia: null });
    m.s.invoices.retrieve.mockResolvedValue({ id: "in_1", status: "open" });
    m.s.invoices.pay.mockRejectedValueOnce(new Error("nope"));
    const r = await markInvoicePaid({ invoiceId: "i1", way: "cheque", receivedOn: "2026-12-29", staffId: "staff1" });
    expect(r).toMatchObject({ ok: false, status: 502 });
    expect(m.s.invoices.update).toHaveBeenLastCalledWith("in_1", { metadata: { paid_via: "", paid_on: "" } });
    expect(m.invUpdateMany).not.toHaveBeenCalled();
  });

  it("never ticks a paid or cancelled one, or a bad tick", async () => {
    m.invFindUnique.mockResolvedValue({ ...ROW, status: "void" });
    expect(await markInvoicePaid({ invoiceId: "i1", way: "cash", receivedOn: "2026-12-29", staffId: "s" })).toMatchObject({ ok: false, status: 409 });
    expect(await markInvoicePaid({ invoiceId: "i1", way: "barter", receivedOn: "2026-12-29", staffId: "s" })).toMatchObject({ ok: false, status: 400 });
    expect(m.s.invoices.retrieve).not.toHaveBeenCalled();
  });

  it("catches up on open invoices when the enquiry page opens, and never throws", async () => {
    m.invFindMany.mockResolvedValue([{ stripeInvoiceId: "in_1" }, { stripeInvoiceId: "in_2" }]);
    m.s.invoices.retrieve.mockResolvedValueOnce({ id: "in_1", status: "paid", metadata: {}, status_transitions: { paid_at: 1_767_000_000 } }).mockResolvedValueOnce({ id: "in_2", status: "open" });
    m.txInvFindUnique.mockResolvedValue(ROW);
    await syncOpenInvoices("e1");
    expect(m.invUpdateMany).toHaveBeenCalledTimes(1);
    m.s.invoices.retrieve.mockRejectedValue(new Error("Stripe down"));
    await expect(syncOpenInvoices("e1")).resolves.toBeUndefined();
  });
});
