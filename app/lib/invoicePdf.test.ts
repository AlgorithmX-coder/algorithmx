import { describe, expect, it } from "vitest";
import { coversWord, renderInvoicePdf, splitDescription, type InvoiceSheet } from "./invoicePdf";
import { invoiceEmail } from "./invoiceMail";

/* The invoice drawn in the "Holo" design (owner picked design A,
 * 2026-12-29), and the email it goes out in. */

const SHEET: InvoiceSheet = {
  number: "AX-0001",
  status: "open",
  issuedAt: new Date("2026-12-29T10:00:00Z"),
  dueAt: new Date("2027-01-28T10:00:00Z"),
  payWithinDays: 30,
  kind: "company",
  units: 20,
  billTo: "Harbour Accountants Ltd",
  address: ["12 Quay Street", "Bristol", "BS1 4DJ"],
  email: "finance@harbour.example",
  memo: "Cyber Secured for Harbour Accountants Ltd: 20 seats for one year.",
  lines: [{ description: "Cyber Secured seat, one year (AI Cleared, AI Fluent and Cyber Awareness)", quantity: 20, unitPence: 6900 }],
  payUrl: "https://invoice.stripe.com/i/x",
  fromEmail: "admissions@algorithmx.co.uk",
};

const pages = (pdf: ArrayBuffer) => (Buffer.from(pdf).toString("latin1").match(/\/Type \/Page\b(?!s)/g) ?? []).length;

describe("the invoice PDF", { timeout: 30_000 }, () => {
  it("is a one-page PDF for an ordinary invoice", () => {
    const pdf = renderInvoicePdf(SHEET);
    expect(Buffer.from(pdf).subarray(0, 5).toString()).toBe("%PDF-");
    expect(pages(pdf)).toBe(1);
  });

  it("runs onto a second page when the lines will not fit", () => {
    const lines = Array.from({ length: 10 }, (_, i) => ({ description: `Line ${i + 1} with a description long enough to wrap onto a second line in the table (detail)`, quantity: 3, unitPence: 6900 }));
    expect(pages(renderInvoicePdf({ ...SHEET, lines }))).toBe(2);
  });

  it("draws a preview, a paid and a cancelled invoice", () => {
    for (const status of ["preview", "paid", "void"] as const) {
      const pdf = renderInvoicePdf({ ...SHEET, status, number: status === "preview" ? "" : "AX-0001", payUrl: status === "preview" ? "" : SHEET.payUrl, paidAt: new Date("2027-01-02") });
      expect(Buffer.from(pdf).subarray(0, 5).toString()).toBe("%PDF-");
    }
  });

  it("shows a bracket as a quieter second line", () => {
    expect(splitDescription("Cyber Secured seat, one year (AI Cleared, AI Fluent and Cyber Awareness)")).toEqual({ main: "Cyber Secured seat, one year", sub: "AI Cleared, AI Fluent and Cyber Awareness" });
    expect(splitDescription("Cyber School licence, one year: first 50 pupil places")).toEqual({ main: "Cyber School licence, one year: first 50 pupil places", sub: "" });
  });

  it("says seats for a company and pupil places for a school", () => {
    expect(coversWord("company", 20)).toBe("20 seats");
    expect(coversWord("company", 1)).toBe("1 seat");
    expect(coversWord("school", 150)).toBe("150 pupil places");
  });
});

describe("the invoice email", () => {
  const args = { number: "AX-0001", billTo: "Harbour <Ltd>", memo: "20 seats & more", lines: SHEET.lines, totalPence: 138000, dueAt: SHEET.dueAt!, payUrl: SHEET.payUrl, poNumber: "PO-9", contactEmail: "admissions@algorithmx.co.uk" };

  it("leads with the amount and due date and pays through Stripe", () => {
    const m = invoiceEmail(args);
    expect(m.subject).toBe("Invoice AX-0001 from AlgorithmX: £1,380.00 due 28 January 2027");
    expect(m.html).toContain('href="https://invoice.stripe.com/i/x"');
    expect(m.html).toContain("Pay £1,380 now");
    expect(m.html).toContain("PO number: PO-9");
    expect(m.text).toContain("https://invoice.stripe.com/i/x");
    expect(m.html).toContain("not VAT registered");
  });

  it("escapes what a person typed", () => {
    const m = invoiceEmail(args);
    expect(m.html).toContain("Harbour &lt;Ltd&gt;");
    expect(m.html).toContain("20 seats &amp; more");
    expect(m.html).not.toContain("<Ltd>");
  });

  it("uses no em dashes", () => {
    const m = invoiceEmail(args);
    expect(m.html + m.text).not.toContain("\u2014");
  });
});
