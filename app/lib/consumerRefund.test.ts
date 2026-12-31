import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

/* Money back means the course closes: from the admin button and from a
 * refund made in the Stripe dashboard, once each, and only for the payment
 * that was refunded. */

const db = vi.hoisted(() => {
  const tx = {
    consumerPurchase: { findUnique: vi.fn(), update: vi.fn(), count: vi.fn() },
    entitlement: { deleteMany: vi.fn() },
  };
  return { ...tx, $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx) };
});
const r = vi.hoisted(() => ({ getPurchaseAmount: vi.fn(), refundPurchase: vi.fn() }));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/refund", () => r);

import { consumerChargeRefunded, refundConsumerPurchase } from "./consumerRefund";

const ROW = { id: "cp1", userId: "u1", slug: "desk-ready", refundedAt: null, amountPence: 2900, stripeSessionId: "cs_1" };
const charge = (over: Partial<Stripe.Charge> = {}) => ({ id: "ch_1", payment_intent: "pi_1", refunded: true, ...over }) as Stripe.Charge;

beforeEach(() => {
  vi.clearAllMocks();
  db.consumerPurchase.findUnique.mockResolvedValue(ROW);
  db.consumerPurchase.count.mockResolvedValue(0);
  db.entitlement.deleteMany.mockResolvedValue({ count: 1 });
  r.getPurchaseAmount.mockResolvedValue({ amountPence: 2900, currency: "gbp", refundedPence: 0 });
  r.refundPurchase.mockResolvedValue({ ok: true, refundId: "re_1" });
});

describe("the admin refund", () => {
  it("gives the whole payment back, marks it refunded and closes that one course", async () => {
    expect(await refundConsumerPurchase("cp1")).toEqual({ ok: true, closed: true });
    expect(r.refundPurchase).toHaveBeenCalledWith({ stripeCheckoutSessionId: "cs_1", amountPence: 2900 });
    expect(db.consumerPurchase.update.mock.calls[0][0].data.refundedAt).toBeInstanceOf(Date);
    expect(db.entitlement.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1", source: "PURCHASE", product: { slug: "desk-ready" } } });
  });

  it("only gives back what is left, and closes the course without a second refund when none is", async () => {
    r.getPurchaseAmount.mockResolvedValue({ amountPence: 2900, currency: "gbp", refundedPence: 900 });
    await refundConsumerPurchase("cp1");
    expect(r.refundPurchase).toHaveBeenCalledWith({ stripeCheckoutSessionId: "cs_1", amountPence: 2000 });
    r.refundPurchase.mockClear();
    r.getPurchaseAmount.mockResolvedValue({ amountPence: 2900, currency: "gbp", refundedPence: 2900 });
    expect(await refundConsumerPurchase("cp1")).toEqual({ ok: true, closed: true });
    expect(r.refundPurchase).not.toHaveBeenCalled();
  });

  it("leaves the course open when Stripe refuses, and never refunds twice", async () => {
    r.refundPurchase.mockResolvedValue({ ok: false, error: "no" });
    expect(await refundConsumerPurchase("cp1")).toMatchObject({ ok: false, status: 400 });
    db.consumerPurchase.findUnique.mockResolvedValue({ ...ROW, refundedAt: new Date() });
    r.refundPurchase.mockClear();
    expect(await refundConsumerPurchase("cp1")).toMatchObject({ ok: false, status: 409 });
    expect(r.refundPurchase).not.toHaveBeenCalled();
    expect(db.entitlement.deleteMany).not.toHaveBeenCalled();
  });
});

describe("a refund made in the Stripe dashboard", () => {
  it("closes the course", async () => {
    expect(await consumerChargeRefunded(charge())).toEqual({ slug: "desk-ready", closed: true });
    expect(db.consumerPurchase.findUnique.mock.calls[0][0].where).toEqual({ paymentIntentId: "pi_1" });
  });

  it("leaves it open for part of the money, or while a second payment for it stands", async () => {
    expect(await consumerChargeRefunded(charge({ refunded: false }))).toEqual({ partial: true });
    expect(db.consumerPurchase.update).not.toHaveBeenCalled();
    db.consumerPurchase.count.mockResolvedValue(1);
    expect(await consumerChargeRefunded(charge())).toEqual({ slug: "desk-ready", closed: false });
    expect(db.entitlement.deleteMany).not.toHaveBeenCalled();
  });

  it("only marks the payment when the account has been deleted", async () => {
    db.consumerPurchase.findUnique.mockResolvedValue({ ...ROW, userId: null });
    expect(await consumerChargeRefunded(charge())).toEqual({ slug: "desk-ready", closed: false });
    expect(db.consumerPurchase.update).toHaveBeenCalled();
    expect(db.entitlement.deleteMany).not.toHaveBeenCalled();
  });

  it("ignores a payment that is not one of these", async () => {
    db.consumerPurchase.findUnique.mockResolvedValue(null);
    expect(await consumerChargeRefunded(charge())).toBeNull();
    expect(await consumerChargeRefunded(charge({ payment_intent: null }))).toBeNull();
  });
});
