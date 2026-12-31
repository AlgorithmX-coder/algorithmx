import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

/* The two safety nets around a purchase: a buyer whose webhook is late, and
 * someone who holds a workplace course but was never enrolled on it. */

const db = vi.hoisted(() => ({
  product: { findUnique: vi.fn() },
  entitlement: { upsert: vi.fn(), findFirst: vi.fn() },
  enrolment: { findUnique: vi.fn(), findFirst: vi.fn(), createMany: vi.fn() },
  organisation: { upsert: vi.fn() },
  user: { findUnique: vi.fn() },
  consumerPurchase: { findUnique: vi.fn(), create: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
const s = vi.hoisted(() => ({ retrieve: vi.fn(), opsAlert: vi.fn() }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: s.opsAlert }));
vi.mock("@/app/lib/stripe", () => ({ stripe: () => ({ checkout: { sessions: { retrieve: s.retrieve } } }), vatMode: () => "fixed", vatInclusiveTaxRateId: vi.fn() }));

import { enrolHeldWorkplace, fulfilIfWebhookIsLate } from "./consumerCheckout";

const AT = new Date("2026-11-26T10:00:00.000Z");

function paid(over: Partial<Stripe.Checkout.Session> = {}, meta: Record<string, string> = {}): Stripe.Checkout.Session {
  return {
    id: "cs_1",
    payment_status: "paid",
    amount_total: 9900,
    currency: "gbp",
    payment_intent: "pi_1",
    customer_details: { email: "Buyer@Example.test" },
    metadata: { product: "consumer-course", slug: "cyber-heroes", userId: "u1", waiverConsentAt: AT.toISOString(), ...meta },
    ...over,
  } as unknown as Stripe.Checkout.Session;
}

describe("fulfilIfWebhookIsLate", () => {
  const NOW = new Date("2027-01-01T12:00:00Z");
  const charged = (agoSec: number, refunded = 0) => ({ id: "pi_1", latest_charge: { created: NOW.getTime() / 1000 - agoSec, amount_refunded: refunded } });
  const back = (over: Partial<Stripe.Checkout.Session> = {}, meta: Record<string, string> = {}) => s.retrieve.mockResolvedValue(paid({ payment_intent: charged(60) as never, ...over }, meta));

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    db.consumerPurchase.findUnique.mockResolvedValue(null);
    db.consumerPurchase.create.mockResolvedValue({});
    db.user.findUnique.mockResolvedValue({ id: "u1" });
    db.product.findUnique.mockResolvedValue({ id: "p-cyber-heroes" });
  });

  it("opens a paid course the webhook never told us about, and tells support", async () => {
    back();
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(true);
    expect(db.entitlement.upsert).toHaveBeenCalledTimes(1);
    expect(db.consumerPurchase.create.mock.calls[0][0].data).toMatchObject({ paymentIntentId: "pi_1", stripeSessionId: "cs_1" });
    expect(s.opsAlert).toHaveBeenCalledTimes(1);
  });

  it("does nothing for an unpaid, refunded or brand new payment, or somebody else's", async () => {
    back({ payment_status: "unpaid" });
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    back({ payment_intent: charged(60, 9900) as never });
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    back({ payment_intent: charged(3) as never });
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    back({}, { userId: "u2" });
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    back({}, { product: "learner-places" });
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    expect(db.entitlement.upsert).not.toHaveBeenCalled();
  });

  it("keeps the buyer waiting calmly when Stripe cannot be reached or the id is made up", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    s.retrieve.mockRejectedValue(new Error("down"));
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    s.retrieve.mockClear();
    expect(await fulfilIfWebhookIsLate("not a session", "u1", NOW)).toBe(false);
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    expect(await fulfilIfWebhookIsLate("cs_1", "u1", NOW)).toBe(false);
    expect(s.retrieve).not.toHaveBeenCalled();
  });
});

describe("enrolHeldWorkplace", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    db.enrolment.findUnique.mockResolvedValue(null);
    db.enrolment.findFirst.mockResolvedValue(null);
    db.organisation.upsert.mockResolvedValue({ id: "org-house" });
  });

  it("enrols someone who bought or was given the course, and nobody else", async () => {
    db.entitlement.findFirst.mockResolvedValue({ productId: "p-ai-cleared" });
    expect(await enrolHeldWorkplace("u1", "ai-cleared")).toBe(true);
    expect(db.entitlement.findFirst.mock.calls[0][0].where.source).toEqual({ in: ["PURCHASE", "MANUAL"] });
    expect(db.enrolment.createMany.mock.calls[0][0].data[0]).toMatchObject({ userId: "u1", productId: "p-ai-cleared", orgId: "org-house" });
    db.enrolment.createMany.mockClear();
    db.entitlement.findFirst.mockResolvedValue(null);
    expect(await enrolHeldWorkplace("u1", "ai-cleared")).toBe(false);
    expect(await enrolHeldWorkplace("u1", "cyber-heroes")).toBe(false);
    expect(db.enrolment.createMany).not.toHaveBeenCalled();
  });
});
