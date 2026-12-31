import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

/* What the buy page says about money. The price is the whole price, and
 * while AlgorithmX is not VAT registered (app/lib/vatRegistered.ts) nobody
 * buying for themselves is told anything about VAT, here or on the landing
 * page that sent them. */

const m = vi.hoisted(() => ({ owned: false, staff: true }));
vi.mock("@/app/lib/auth", () => ({ auth: async () => ({ user: { id: "u1", email: "buyer@example.test" } }) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: { product: { findUnique: async ({ where }: { where: { slug: string } }) => ({ slug: where.slug, name: where.slug, emoji: "*", ageRange: "18+", duration: "22 modules" }) } },
}));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement: async () => m.owned }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => m.staff }));
vi.mock("@/app/lib/consumerCheckout", () => ({ consumerPurchaseRecorded: async () => false, fulfilIfWebhookIsLate: async () => false }));
/* The course frames load their fonts through next/font, which only runs inside Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "f", className: "f" });
  return { Chakra_Petch: font, Fredoka: font, Inter: font, JetBrains_Mono: font, Geist_Mono: font, Space_Grotesk: font };
});
vi.mock("./actions", () => ({ startCheckoutAction: async () => {}, staffRetestAction: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
  useRouter: () => ({ refresh: () => {}, push: () => {} }),
}));

import PurchasePage from "./page";
import { CONSUMER_CATALOGUE, formatPence } from "@/app/lib/consumerCatalogue";
import { VAT_REGISTERED } from "@/app/lib/vatRegistered";

const show = async (slug: string, search: { status?: string; error?: string; session_id?: string } = {}) =>
  renderToStaticMarkup(await PurchasePage({ params: Promise.resolve({ slug }), searchParams: Promise.resolve(search) }));

beforeEach(() => {
  m.owned = false;
  m.staff = true;
});

describe.each(CONSUMER_CATALOGUE.map((c) => c.slug))("the buy page for %s", (slug) => {
  const price = formatPence(CONSUMER_CATALOGUE.find((c) => c.slug === slug)!.pence);

  it("shows the whole price and says nothing about VAT, in every state", async () => {
    expect(VAT_REGISTERED).toBe(false);
    const buy = await show(slug);
    expect(buy).toContain('data-purchase-state="buy"');
    expect(buy).toContain(`Pay ${price} securely`);
    const waiting = await show(slug, { status: "success", session_id: "cs_1" });
    expect(waiting).toContain('data-purchase-state="processing"');
    m.owned = true;
    const done = await show(slug, { status: "success", session_id: "cs_1" });
    expect(done).toContain('data-purchase-state="success"');
    for (const html of [buy, waiting, done]) expect(html).not.toMatch(/\bVAT\b/i);
  });
});

describe("the landing pages' price lines", () => {
  /* The files that hold the price on each of the eight landings and on the
     sign-in and sign-up doors. The Desk Ready syllabus is not one of them:
     working out VAT is a lesson it teaches. */
  it.each([
    "app/components/heroes-sat/content.ts",
    "app/components/explorers-field/content.ts",
    "app/ops/console/content.ts",
    "app/cyberstart-pro/ember/content.ts",
    "app/cyberstart-pro/ember/ProEmber.tsx",
    "app/desk-ready/DeskReadyLanding.tsx",
    "app/components/course-landing/landingContent.ts",
    "app/components/course-landing/CourseLanding.tsx",
    "app/components/course-auth/DoorShell.tsx",
    "app/components/course-auth/doorContent.ts",
    "app/components/home-holo/content.ts",
  ])("%s says nothing about VAT", (file) => {
    expect(readFileSync(file, "utf8")).not.toMatch(/\bVAT\b/i);
  });
});
