import { beforeEach, describe, expect, it, vi } from "vitest";
import Stripe from "stripe";

/* The endpoint Stripe talks to, with real signatures made from a made-up
 * secret: a paid course is handed to the consumer lane, a refund closes it,
 * anything unsigned is refused, and a failure asks Stripe to try again. */

const m = vi.hoisted(() => ({ fulfil: vi.fn(), firm: vi.fn(), places: vi.fn(), refunded: vi.fn(), opsAlert: vi.fn() }));
vi.mock("@/app/lib/aiClearedCheckout", () => ({ fulfilCheckoutSession: m.firm }));
vi.mock("@/app/lib/learnerPlaces", () => ({ fulfilPlacesSession: m.places }));
vi.mock("@/app/lib/consumerCheckout", () => ({ CONSUMER_PRODUCT: "consumer-course", fulfilConsumerSession: m.fulfil }));
vi.mock("@/app/lib/consumerRefund", () => ({ consumerChargeRefunded: m.refunded }));
vi.mock("@/app/lib/enquiryInvoices", () => ({ invoicePaidInStripe: vi.fn(), invoiceVoidedInStripe: vi.fn() }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: m.opsAlert }));

import { POST } from "./route";

const SECRET = "whsec_unit_test";
const signer = new Stripe("sk_test_unit");
function deliver(type: string, object: unknown, secret = SECRET) {
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object } });
  const headers = { "stripe-signature": signer.webhooks.generateTestHeaderString({ payload, secret }) };
  return POST(new Request("https://x.test/api/stripe/webhook", { method: "POST", body: payload, headers }) as never);
}
const session = { id: "cs_1", payment_status: "paid", metadata: { product: "consumer-course", slug: "desk-ready", userId: "u1" } };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_unit");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", SECRET);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  m.fulfil.mockResolvedValue({ granted: true, slug: "desk-ready", userId: "u1" });
  m.refunded.mockResolvedValue({ slug: "desk-ready", closed: true });
});

describe("POST /api/stripe/webhook", () => {
  it("hands a paid course to the consumer lane, for both checkout events", async () => {
    for (const type of ["checkout.session.completed", "checkout.session.async_payment_succeeded"]) expect((await deliver(type, session)).status).toBe(200);
    expect(m.fulfil).toHaveBeenCalledTimes(2);
    expect(m.firm).not.toHaveBeenCalled();
    expect(m.places).not.toHaveBeenCalled();
    expect(m.opsAlert).not.toHaveBeenCalled();
  });

  it("refuses a bad signature and does nothing", async () => {
    expect((await deliver("checkout.session.completed", session, "whsec_other")).status).toBe(400);
    expect(m.fulfil).not.toHaveBeenCalled();
  });

  it("tells support when a paid course was not set up", async () => {
    m.fulfil.mockResolvedValue({ skipped: "the account this was bought for no longer exists" });
    expect((await deliver("checkout.session.completed", session)).status).toBe(200);
    expect(m.opsAlert).toHaveBeenCalledTimes(1);
  });

  it("asks Stripe to try again when the grant or the refund fails", async () => {
    m.fulfil.mockRejectedValue(new Error("db"));
    expect((await deliver("checkout.session.completed", session)).status).toBe(500);
    m.refunded.mockRejectedValue(new Error("db"));
    expect((await deliver("charge.refunded", { id: "ch_1", payment_intent: "pi_1", refunded: true })).status).toBe(500);
    expect(m.opsAlert).toHaveBeenCalledTimes(2);
  });

  it("closes a course refunded in the Stripe dashboard", async () => {
    expect((await deliver("charge.refunded", { id: "ch_1", payment_intent: "pi_1", refunded: true })).status).toBe(200);
    expect(m.refunded.mock.calls[0][0]).toMatchObject({ payment_intent: "pi_1", refunded: true });
  });
});
