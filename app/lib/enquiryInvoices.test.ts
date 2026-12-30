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
  msgCreate: vi.fn(async () => ({})),
  enqUpdate: vi.fn(async () => ({})),
  sendEmail: vi.fn(async (_o: { to: string; subject: string; html: string; replyTo?: string; attachments?: { filename: string; content: Buffer }[] }) => ({ id: "em_1" })),
  s: {
    customers: { list: vi.fn(), create: vi.fn(), update: vi.fn() },
    invoices: { create: vi.fn(), finalizeInvoice: vi.fn(), sendInvoice: vi.fn(), del: vi.fn(), voidInvoice: vi.fn() },
    invoiceItems: { create: vi.fn() },
  },
}));

vi.mock("@/app/lib/stripe", () => ({ stripe: () => m.s }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
vi.mock("@/app/lib/prisma", () => {
  const tx = {
    enquiryInvoice: { create: m.invCreate, update: m.invUpdate, count: m.invCount },
    enquiryMessage: { create: m.msgCreate },
    schoolEnquiry: { update: m.enqUpdate },
  };
  return {
    prisma: {
      schoolEnquiry: { findUnique: m.findUnique },
      enquiryInvoice: { findUnique: m.invFindUnique },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    },
  };
});

import { cancelInvoice, checkNewInvoice, createAndSendInvoice, invoicePdfFor, previewInvoicePdf } from "./enquiryInvoices";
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
    const r = await cancelInvoice({ invoiceId: "i1", staffId: "s" });
    expect(r.ok).toBe(true);
    expect(m.s.invoices.voidInvoice).toHaveBeenCalledWith("in_1");
    expect(m.invUpdate).toHaveBeenCalledWith({ where: { id: "i1" }, data: { status: "void" } });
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
