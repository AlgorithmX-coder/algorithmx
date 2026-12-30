import { beforeEach, describe, expect, it, vi } from "vitest";

/* The buy button must never grant a course. It opens a Stripe checkout
 * for anyone once CONSUMER_CHECKOUT_OPEN is true (staff before then), only with the
 * 14-day cancellation tick, and only for a course on the owner's price
 * list. Everyone else goes back to the buy page ("Buying opens soon").
 * Session, database and Stripe are stubbed; redirect throws, as Next's
 * does, so the test sees where it went. */

const m = vi.hoisted(() => ({
  redirect: vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
  auth: vi.fn(),
  findUnique: vi.fn(),
  grantEntitlement: vi.fn(),
  hasEntitlement: vi.fn(),
  isStaffUser: vi.fn(),
  createConsumerCheckout: vi.fn(),
  deleteMany: vi.fn(),
  open: true,
  neverAskedToPay: vi.fn(),
}));
vi.mock("next/navigation", () => ({ redirect: m.redirect }));
vi.mock("next/headers", () => ({ headers: async () => new Map([["host", "example.test"], ["x-forwarded-proto", "https"]]) }));
vi.mock("@/app/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/app/lib/prisma", () => ({ prisma: { product: { findUnique: m.findUnique }, user: { findUnique: vi.fn() }, entitlement: { deleteMany: m.deleteMany } } }));
vi.mock("@/app/lib/entitlements", () => ({ grantEntitlement: m.grantEntitlement, hasEntitlement: m.hasEntitlement }));
vi.mock("@/app/lib/launchSwitch", () => ({
  get CONSUMER_CHECKOUT_OPEN() {
    return m.open;
  },
}));
vi.mock("@/app/lib/courseAccess", () => ({ neverAskedToPay: m.neverAskedToPay }));
vi.mock("@/app/lib/courseIntent", () => ({ CATALOGUE: "/" }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: m.isStaffUser }));
vi.mock("@/app/lib/consumerCheckout", () => ({ createConsumerCheckout: m.createConsumerCheckout }));

import { startCheckoutAction, staffRetestAction } from "./actions";

function ticked(): FormData {
  const f = new FormData();
  f.set("waiver", "on");
  return f;
}

const ALL = ["cyber-heroes", "cyberexplorers", "cyberstart", "cyberstart-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"];

describe("startCheckoutAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.open = true;
    m.neverAskedToPay.mockResolvedValue(null);
    m.auth.mockResolvedValue({ user: { id: "u1", email: "buyer@example.test" } });
    m.hasEntitlement.mockResolvedValue(false);
    m.isStaffUser.mockResolvedValue(false);
    m.findUnique.mockImplementation(async ({ where }: { where: { slug: string } }) => ({ id: `p-${where.slug}` }));
    m.createConsumerCheckout.mockResolvedValue({ url: "https://checkout.stripe.test/c/1" });
  });

  it("sends the firm licence itself to /corporate and grants nothing", async () => {
    await expect(startCheckoutAction("cyber-secured", ticked())).rejects.toThrow("REDIRECT /corporate");
    expect(m.grantEntitlement).not.toHaveBeenCalled();
    expect(m.createConsumerCheckout).not.toHaveBeenCalled();
  });

  for (const slug of ALL) {
    it(`opens a checkout for ${slug} once buying is open, and never grants it`, async () => {
      await expect(startCheckoutAction(slug, ticked())).rejects.toThrow("REDIRECT https://checkout.stripe.test/c/1");
      expect(m.createConsumerCheckout.mock.calls[0][0]).toMatchObject({ slug, userId: "u1" });
      expect(m.grantEntitlement).not.toHaveBeenCalled();
    });

    it(`keeps ${slug} shut to the public while buying is shut, and never grants it`, async () => {
      m.open = false;
      await expect(startCheckoutAction(slug, ticked())).rejects.toThrow(`REDIRECT /purchase/${slug}`);
      expect(m.grantEntitlement).not.toHaveBeenCalled();
      expect(m.createConsumerCheckout).not.toHaveBeenCalled();
    });
  }

  it("opens a real checkout for staff while buying is shut, for that one course, to the signed-in address", async () => {
    m.open = false;
    m.isStaffUser.mockResolvedValue(true);
    await expect(startCheckoutAction("desk-ready", ticked())).rejects.toThrow("REDIRECT https://checkout.stripe.test/c/1");
    expect(m.createConsumerCheckout).toHaveBeenCalledTimes(1);
    const arg = m.createConsumerCheckout.mock.calls[0][0];
    expect(arg).toMatchObject({ slug: "desk-ready", userId: "u1", email: "buyer@example.test", origin: "https://example.test" });
    expect(arg.waiverConsentAt).toBeInstanceOf(Date);
    expect(m.grantEntitlement).not.toHaveBeenCalled();
  });

  it("never charges a school pupil or someone whose company seat covers the course", async () => {
    m.neverAskedToPay.mockResolvedValue("/schools/no-course");
    await expect(startCheckoutAction("cyber-heroes", ticked())).rejects.toThrow("REDIRECT /schools/no-course");
    expect(m.createConsumerCheckout).not.toHaveBeenCalled();
  });

  it("refuses to open checkout without the 14-day tick", async () => {
    m.isStaffUser.mockResolvedValue(true);
    await expect(startCheckoutAction("cyber-heroes", new FormData())).rejects.toThrow("REDIRECT /purchase/cyber-heroes?error=consent");
    expect(m.createConsumerCheckout).not.toHaveBeenCalled();
  });

  it("says so calmly when Stripe will not open a checkout", async () => {
    m.isStaffUser.mockResolvedValue(true);
    m.createConsumerCheckout.mockResolvedValue({ error: "off", status: 503 });
    await expect(startCheckoutAction("cyber-heroes", ticked())).rejects.toThrow("REDIRECT /purchase/cyber-heroes?error=unavailable");
  });

  it("sends an owner to the success view without charging again", async () => {
    m.hasEntitlement.mockResolvedValue(true);
    m.isStaffUser.mockResolvedValue(true);
    await expect(startCheckoutAction("cyber-heroes", ticked())).rejects.toThrow("REDIRECT /purchase/cyber-heroes?status=success");
    expect(m.createConsumerCheckout).not.toHaveBeenCalled();
  });

  it("sends a signed-out visitor to that course's sign-up, coming back here", async () => {
    m.auth.mockResolvedValue(null);
    await expect(startCheckoutAction("cyberstart", ticked())).rejects.toThrow(`REDIRECT /ops/signup?callbackUrl=${encodeURIComponent("/purchase/cyberstart")}`);
    expect(m.createConsumerCheckout).not.toHaveBeenCalled();
  });
});

describe("staffRetestAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.auth.mockResolvedValue({ user: { id: "u1", email: "buyer@example.test" } });
    m.isStaffUser.mockResolvedValue(false);
  });

  it("changes nothing for someone who is not staff", async () => {
    await expect(staffRetestAction("desk-ready")).rejects.toThrow("REDIRECT /purchase/desk-ready");
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it("changes nothing when signed out", async () => {
    m.auth.mockResolvedValue(null);
    await expect(staffRetestAction("desk-ready")).rejects.toThrow("REDIRECT /desk-ready/login");
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it("takes off only the staff member's own tester access, never a paid course", async () => {
    m.isStaffUser.mockResolvedValue(true);
    await expect(staffRetestAction("desk-ready")).rejects.toThrow("REDIRECT /purchase/desk-ready");
    expect(m.deleteMany).toHaveBeenCalledWith({ where: { userId: "u1", product: { slug: "desk-ready" }, source: "MANUAL" } });
  });
});
