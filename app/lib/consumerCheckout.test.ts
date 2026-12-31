import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

/* One person buying one course. The money logic: the session charges the
 * catalogue price, with no VAT, for that one course and tags the account it
 * is for; the webhook grants exactly that course once, however many times
 * Stripe delivers, and only for a paid session. */

const db = vi.hoisted(() => ({
  product: { findUnique: vi.fn() },
  entitlement: { upsert: vi.fn() },
  enrolment: { findUnique: vi.fn(), findFirst: vi.fn(), createMany: vi.fn() },
  organisation: { upsert: vi.fn() },
  user: { findUnique: vi.fn() },
  consumerPurchase: { findUnique: vi.fn(), create: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
const vat = vi.hoisted(() => ({ mode: "fixed" as "fixed" | "automatic" | "none" }));
vi.mock("@/app/lib/stripe", () => ({ stripe: vi.fn(), vatMode: () => vat.mode, vatInclusiveTaxRateId: async () => "txr_incl" }));

const mail = vi.hoisted(() => ({ sendEmail: vi.fn() }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: mail.sendEmail }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { consumerSessionParams, fulfilConsumerSession, inclusiveTax } from "./consumerCheckout";
import { CONSUMER_CATALOGUE, consumerCourse } from "./consumerCatalogue";
import { VAT_REGISTERED } from "./vatRegistered";
import { OPS_ALERT_TO } from "./opsAlert";

const AT = new Date("2026-11-26T10:00:00.000Z");

function paid(over: Partial<Stripe.Checkout.Session> = {}, meta: Record<string, string> = {}): Stripe.Checkout.Session {
  return {
    id: "cs_1",
    payment_status: "paid",
    amount_total: 9900,
    currency: "gbp",
    livemode: true,
    payment_intent: "pi_1",
    customer_details: { email: "Buyer@Example.test" },
    metadata: { product: "consumer-course", slug: "cyber-heroes", userId: "u1", waiverConsentAt: AT.toISOString(), ...meta },
    ...over,
  } as unknown as Stripe.Checkout.Session;
}

describe("consumerSessionParams", () => {
  it("charges the catalogue price once, for that one course", async () => {
    const course = consumerCourse("ai-cleared")!;
    const p = consumerSessionParams(course, { slug: "ai-cleared", userId: "u1", email: " Me@Example.test ", waiverConsentAt: AT, origin: "https://x.test" }, await inclusiveTax());
    expect(p.mode).toBe("payment");
    expect(p.line_items).toHaveLength(1);
    const li = p.line_items![0];
    expect(li.quantity).toBe(1);
    expect(li.price_data?.unit_amount).toBe(2900);
    expect(li.price_data?.currency).toBe("gbp");
    expect(li).not.toHaveProperty("tax_rates");
    expect(li.price_data).not.toHaveProperty("tax_behavior");
    expect(p.automatic_tax).toEqual({ enabled: false });
    expect(p.customer_email).toBe("me@example.test");
    expect(p.metadata).toEqual({ product: "consumer-course", slug: "ai-cleared", userId: "u1", waiverConsentAt: AT.toISOString(), paidBy: "self" });
    expect(p.payment_intent_data?.metadata).toEqual(p.metadata);
    expect(p.payment_intent_data?.receipt_email).toBe("me@example.test");
    expect(p.success_url).toBe("https://x.test/purchase/ai-cleared?status=success&session_id={CHECKOUT_SESSION_ID}");
    expect(p.cancel_url).toBe("https://x.test/purchase/ai-cleared");
    expect(p).not.toHaveProperty("discounts");
    expect(p).not.toHaveProperty("allow_promotion_codes");
  });

  it("says nothing about VAT and adds none, for every course, whatever VAT_MODE is", async () => {
    expect(VAT_REGISTERED).toBe(false);
    try {
      for (const mode of ["fixed", "automatic", "none"] as const) {
        vat.mode = mode;
        for (const course of CONSUMER_CATALOGUE) {
          const p = consumerSessionParams(course, { slug: course.slug, userId: "u1", email: "a@b.test", waiverConsentAt: AT, origin: "https://x.test" }, await inclusiveTax());
          expect(p.line_items![0].price_data?.unit_amount).toBe(course.pence);
          expect(p.automatic_tax).toEqual({ enabled: false });
          expect(JSON.stringify(p)).not.toMatch(/\bVAT\b|tax_rates|tax_behavior|tax_id/i);
        }
      }
    } finally {
      vat.mode = "fixed";
    }
  });

  it("once registered, keeps the price and shows the VAT inside it", async () => {
    const course = consumerCourse("cyber-heroes")!;
    const p = consumerSessionParams(course, { slug: course.slug, userId: "u1", email: "a@b.test", waiverConsentAt: AT, origin: "https://x.test" }, await inclusiveTax(true));
    expect(p.line_items![0].price_data?.unit_amount).toBe(9900);
    expect(p.line_items![0].tax_rates).toEqual(["txr_incl"]);
    expect(p.line_items![0].price_data?.product_data?.description).toContain("One payment, VAT included.");
  });

  it("marks the price inclusive when Stripe works the VAT out", () => {
    const course = consumerCourse("desk-ready")!;
    const p = consumerSessionParams(course, { slug: "desk-ready", userId: "u1", email: "a@b.test", waiverConsentAt: AT, origin: "https://x.test" }, { taxBehavior: "inclusive", automaticTax: true });
    expect(p.line_items![0].price_data?.unit_amount).toBe(2900);
    expect(p.line_items![0].price_data?.tax_behavior).toBe("inclusive");
    expect(p.automatic_tax).toEqual({ enabled: true });
  });
});

describe("fulfilConsumerSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.consumerPurchase.findUnique.mockResolvedValue(null);
    db.user.findUnique.mockResolvedValue({ id: "u1", email: "account@example.test" });
    mail.sendEmail.mockReset().mockResolvedValue({ id: "m" });
    db.product.findUnique.mockImplementation(async ({ where }: { where: { slug: string } }) => ({ id: `p-${where.slug}` }));
    db.enrolment.findUnique.mockResolvedValue(null);
    db.enrolment.findFirst.mockResolvedValue(null);
    db.organisation.upsert.mockResolvedValue({ id: "org-house" });
    db.consumerPurchase.create.mockResolvedValue({});
  });

  it("grants that one course as a PURCHASE and records the payment and the consent time", async () => {
    const r = await fulfilConsumerSession(paid());
    expect(r).toEqual({ granted: true, slug: "cyber-heroes", userId: "u1" });
    expect(db.entitlement.upsert).toHaveBeenCalledTimes(1);
    expect(db.entitlement.upsert.mock.calls[0][0]).toMatchObject({
      where: { userId_productId: { userId: "u1", productId: "p-cyber-heroes" } },
      create: { source: "PURCHASE" },
      update: { source: "PURCHASE" },
    });
    expect(db.consumerPurchase.create.mock.calls[0][0].data).toMatchObject({
      userId: "u1",
      slug: "cyber-heroes",
      amountPence: 9900,
      stripeSessionId: "cs_1",
      paymentIntentId: "pi_1",
      buyerEmail: "buyer@example.test",
      waiverConsentAt: AT,
    });
    expect(db.enrolment.createMany).not.toHaveBeenCalled();
  });

  it("emails the buyer one confirmation and support one note, the first time it is recorded", async () => {
    await fulfilConsumerSession(paid());
    expect(mail.sendEmail).toHaveBeenCalledTimes(2);
    const [buyer] = mail.sendEmail.mock.calls.map(([a]) => a).filter((a) => a.to === "buyer@example.test");
    expect(buyer.subject).toBe("Thank you for buying Cyber Heroes");
    expect(buyer.text).toContain("Amount paid: £99");
    expect(buyer.text).toContain("26 November 2026 at 10:00, UK time");
    const [note] = mail.sendEmail.mock.calls.map(([a]) => a).filter((a) => a.to === OPS_ALERT_TO);
    expect(note.subject).toBe("[AlgorithmX] New sale: Cyber Heroes, £99");
  });

  it("writes to the account's own address when the checkout carries none", async () => {
    await fulfilConsumerSession(paid({ customer_details: null, customer_email: null }));
    expect(mail.sendEmail.mock.calls.map(([a]) => a.to)).toContain("account@example.test");
  });

  it("sends nothing on a repeated delivery, a lost race, an unpaid session or a purchase that was not recorded", async () => {
    db.consumerPurchase.findUnique.mockResolvedValue({ slug: "cyber-heroes" });
    await fulfilConsumerSession(paid());
    db.consumerPurchase.findUnique.mockResolvedValue(null);
    await fulfilConsumerSession(paid({ payment_status: "unpaid" }));
    db.consumerPurchase.create.mockRejectedValue(Object.assign(new Error("dupe"), { code: "P2002" }));
    await fulfilConsumerSession(paid());
    db.consumerPurchase.create.mockRejectedValue(new Error("db down"));
    await expect(fulfilConsumerSession(paid())).rejects.toThrow("db down");
    expect(mail.sendEmail).not.toHaveBeenCalled();
  });

  it("the purchase stands when no email can be sent", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mail.sendEmail.mockRejectedValue(new Error("mail down"));
    expect(await fulfilConsumerSession(paid())).toEqual({ granted: true, slug: "cyber-heroes", userId: "u1" });
    expect(db.consumerPurchase.create).toHaveBeenCalledTimes(1);
  });

  it("does nothing twice when Stripe delivers the same session again", async () => {
    db.consumerPurchase.findUnique.mockResolvedValue({ slug: "cyber-heroes" });
    expect(await fulfilConsumerSession(paid())).toEqual({ already: true, slug: "cyber-heroes" });
    expect(db.entitlement.upsert).not.toHaveBeenCalled();
    expect(db.consumerPurchase.create).not.toHaveBeenCalled();
  });

  it("treats a lost race on the session id as already done", async () => {
    db.consumerPurchase.create.mockRejectedValue(Object.assign(new Error("dupe"), { code: "P2002" }));
    expect(await fulfilConsumerSession(paid())).toEqual({ already: true, slug: "cyber-heroes" });
  });

  it("grants nothing for an unpaid session, another lane, or a course not on the list", async () => {
    expect(await fulfilConsumerSession(paid({ payment_status: "unpaid" }))).toHaveProperty("skipped");
    expect(await fulfilConsumerSession(paid({}, { product: "learner-places" }))).toHaveProperty("skipped");
    expect(await fulfilConsumerSession(paid({}, { slug: "cyber-secured" }))).toHaveProperty("skipped");
    expect(db.entitlement.upsert).not.toHaveBeenCalled();
  });

  it("gives an individual buyer of a workplace course their own enrolment", async () => {
    const r = await fulfilConsumerSession(paid({ amount_total: 2900 }, { slug: "ai-cleared" }));
    expect(r).toMatchObject({ granted: true, slug: "ai-cleared" });
    expect(db.enrolment.createMany).toHaveBeenCalledWith({
      data: [{ userId: "u1", productId: "p-ai-cleared", orgId: "org-house", track: "GENERAL" }],
      skipDuplicates: true,
    });
  });

  it("makes a new individual AI Fluent enrolment on edition 2 now the library switch is on", async () => {
    await fulfilConsumerSession(paid({ amount_total: 2900 }, { slug: "ai-fluent" }));
    const row = db.enrolment.createMany.mock.calls[0][0].data[0];
    expect(row).toEqual({ userId: "u1", productId: "p-ai-fluent", orgId: "org-house", track: "GENERAL", edition: 2 });
  });

  it("leaves a firm enrolment exactly as it is", async () => {
    db.enrolment.findUnique.mockResolvedValue({ id: "e-firm" });
    await fulfilConsumerSession(paid({}, { slug: "ai-fluent" }));
    expect(db.enrolment.createMany).not.toHaveBeenCalled();
    expect(db.organisation.upsert).not.toHaveBeenCalled();
  });
});
