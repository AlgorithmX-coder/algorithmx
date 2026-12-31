import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";

/* The buyer's confirmation and the note of a sale: what they say, and that
 * a mailer that fails is reported without stopping the purchase. */

const m = vi.hoisted(() => ({ sendEmail: vi.fn(), opsAlert: vi.fn() }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: m.opsAlert, OPS_ALERT_TO: "ops@example.test" }));

import { CONSUMER_CATALOGUE, consumerCourse } from "./consumerCatalogue";
import { WAIVER_TEXT } from "./cancelWaiver";
import { newSaleEmail, purchaseConfirmationEmail, sendPurchaseEmails, type SaleFacts } from "./purchaseEmail";

const sale = (over: Partial<SaleFacts> = {}): SaleFacts => ({
  course: consumerCourse("cyberstart-pro")!,
  amountPence: 9900,
  paidAt: new Date("2027-01-01T09:31:00Z"),
  waiverConsentAt: new Date("2027-01-01T09:29:00Z"),
  buyerEmail: "buyer@example.test",
  userId: "u1",
  stripeSessionId: "cs_1",
  live: true,
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.sendEmail.mockResolvedValue({ id: "m" });
  m.opsAlert.mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("the buyer's confirmation", () => {
  it("names the course, the amount, the date, the kind of payment and where to start", () => {
    const { subject, html, text } = purchaseConfirmationEmail(sale());
    expect(subject).toBe("Thank you for buying Cyber Pro");
    for (const words of ["Cyber Pro", "£99", "1 January 2027", "One-off payment", "Lifetime access", "https://algorithmx.io/pro/course", "from Stripe", "support@algorithmx.co.uk"]) {
      expect(html, words).toContain(words);
      expect(text, words).toContain(words);
    }
  });

  it("quotes the tick-box word for word with the time it was ticked, in UK time all year", () => {
    const winter = purchaseConfirmationEmail(sale());
    expect(winter.text).toContain(`"${WAIVER_TEXT}"`);
    expect(winter.html).toContain(WAIVER_TEXT);
    for (const body of [winter.html, winter.text]) expect(body).toContain("1 January 2027 at 09:29, UK time");
    const summer = purchaseConfirmationEmail(sale({ waiverConsentAt: new Date("2027-07-01T23:15:00Z") }));
    expect(summer.text).toContain("2 July 2027 at 00:15, UK time");
  });

  it("the buy page shows the same words the email quotes", () => {
    const form = readFileSync("app/purchase/[slug]/BuyForm.tsx", "utf8");
    expect(form).toContain('import { WAIVER_TEXT } from "@/app/lib/cancelWaiver"');
    expect(form).toContain("<span>{WAIVER_TEXT}</span>");
  });

  it("claims no tick when the checkout carried no time for one", () => {
    const { html, text } = purchaseConfirmationEmail(sale({ waiverConsentAt: null }));
    for (const body of [html, text]) {
      expect(body).not.toContain("ticked");
      expect(body).not.toContain("cancel");
    }
  });

  it.each(CONSUMER_CATALOGUE)("$name: opens its own course home, shows only what was paid, in house wording", (course) => {
    const { subject, html, text } = purchaseConfirmationEmail(sale({ course, amountPence: 1234 }));
    expect(html).toContain(`href="https://algorithmx.io${course.home}"`);
    expect(text).toContain(course.name);
    for (const body of [subject, html, text]) expect(body).not.toMatch(/\u2014|\bVAT\b|\bfirm\b|\bfree\b|refund/i);
    expect([...new Set(text.match(/£[\d.]+/g))]).toEqual(["£12.34"]);
  });
});

describe("sending", () => {
  it("sends one confirmation and one note of the sale", async () => {
    await sendPurchaseEmails(sale());
    expect(m.sendEmail.mock.calls.map(([a]) => a.to).sort()).toEqual(["buyer@example.test", "ops@example.test"]);
    expect(m.opsAlert).not.toHaveBeenCalled();
  });

  it("a confirmation that does not go is reported to support, and nothing is thrown", async () => {
    m.sendEmail.mockImplementation(async ({ to }: { to: string }) => {
      if (to === "buyer@example.test") throw new Error("mail down");
      return { id: "m" };
    });
    await expect(sendPurchaseEmails(sale())).resolves.toBeUndefined();
    expect(m.opsAlert).toHaveBeenCalledTimes(1);
    expect(m.opsAlert.mock.calls[0][0]).toMatchObject({ what: "A purchase confirmation email did not send", detail: { to: "buyer@example.test", stripeSessionId: "cs_1" } });
  });

  it("nothing is thrown even when the alert cannot be raised either", async () => {
    m.sendEmail.mockRejectedValue(new Error("mail down"));
    m.opsAlert.mockRejectedValue(new Error("alert down"));
    await expect(sendPurchaseEmails(sale())).resolves.toBeUndefined();
  });

  it("the note says who bought what, and marks a payment on test keys", () => {
    const { subject, text } = newSaleEmail(sale());
    expect(subject).toBe("[AlgorithmX] New sale: Cyber Pro, £99");
    expect(text).toContain("buyer@example.test");
    expect(text).toContain("https://algorithmx.io/admin/individuals/u1");
    expect(newSaleEmail(sale({ live: false })).subject).toContain("Test sale");
  });
});
