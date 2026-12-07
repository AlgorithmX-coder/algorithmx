import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/* Who sees what at /ai-cleared, /ai-fluent and /cyber-awareness (owner,
 * 2026-12-07): signed out, the course landing; signed in without a seat, the
 * landing with the buy button; with a seat, the course home. Staff, firm
 * admins and firm members are sent on exactly as before. */

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email?: string } },
  entitled: false,
  cleared: null as unknown,
  fluent: null as unknown,
  awareness: null as unknown,
  adminRow: null as null | { id: string },
  staff: false,
  tester: false,
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement: async () => h.entitled }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => h.staff }));
vi.mock("@/app/lib/consumerCheckout", () => ({ testerEnrolWorkplace: async () => h.tester }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    orgMember: { findFirst: async () => h.adminRow },
    playbookEntry: { count: async () => 0 },
  },
}));
vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  getEnrolments: async () => ({ cleared: h.cleared, fluent: h.fluent }),
  getEnrolment: async () => h.awareness,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("@/app/components/course-landing/CourseLanding", () => ({ default: function CourseLanding() { return null; } }));
vi.mock("@/app/ai-cleared/ConsoleHome", () => ({ default: function ConsoleHome() { return null; } }));

import AiClearedHome from "@/app/ai-cleared/page";
import AiFluentHome from "@/app/ai-fluent/page";
import CyberAwarenessHome from "@/app/cyber-awareness/page";

const HOUSE = { slug: "algorithmx-individual-learners", name: "your workplace", contactName: null, contactRole: null, profile: null };
const FIRM = { slug: "marlow-fenwick", name: "Marlow Fenwick LLP", contactName: null, contactRole: null, profile: null };
const enrolment = (org = HOUSE) => ({ id: "e1", track: "GENERAL", trackChangedAt: null, completedAt: null, modules: [], org, user: { name: "Sam Lee", email: "sam@example.test" } });

const PAGES = [
  ["ai-cleared", AiClearedHome, (e: unknown) => (h.cleared = e)],
  ["ai-fluent", AiFluentHome, (e: unknown) => (h.fluent = e)],
  ["cyber-awareness", CyberAwarenessHome, (e: unknown) => (h.awareness = e)],
] as const;

type El = ReactElement<{ slug?: string; signedIn?: boolean; modules?: unknown[]; course?: string }>;
const typeName = (el: El) => (el.type as { name?: string }).name;

beforeEach(() => {
  Object.assign(h, { session: null, entitled: false, cleared: null, fluent: null, awareness: null, adminRow: null, staff: false, tester: false });
});

describe.each(PAGES)("%s", (slug, Page, seat) => {
  it("shows the landing to someone signed out, with no redirect", async () => {
    const el = (await Page()) as El;
    expect(typeName(el)).toBe("CourseLanding");
    expect(el.props.slug).toBe(slug);
    expect(el.props.signedIn).toBeUndefined();
    expect(el.props.modules?.length).toBeGreaterThan(0);
  });

  it("shows the landing, as a buyer, to someone signed in with no seat", async () => {
    h.session = { user: { id: "u1", email: "sam@example.test" } };
    const el = (await Page()) as El;
    expect(typeName(el)).toBe("CourseLanding");
    expect(el.props.signedIn).toBe(true);
  });

  it("still gives the tester grant first while it is on", async () => {
    h.session = { user: { id: "u1" } };
    h.tester = true;
    await expect(Page()).rejects.toThrow(`redirect /${slug}`);
  });

  it("opens the course home for someone with a seat", async () => {
    h.session = { user: { id: "u1" } };
    h.entitled = true;
    seat(enrolment());
    const el = (await Page()) as El;
    expect(typeName(el)).toBe("ConsoleHome");
    expect(el.props.course ?? "ai-cleared").toBe(slug);
  });
});

describe("the firm routes keep their order", () => {
  beforeEach(() => {
    h.session = { user: { id: "u1" } };
  });

  it("AI Cleared sends staff, then firm admins, then firm members on", async () => {
    h.staff = true;
    h.adminRow = { id: "m1" };
    await expect(AiClearedHome()).rejects.toThrow("redirect /ai-cleared/ops");
    h.staff = false;
    await expect(AiClearedHome()).rejects.toThrow("redirect /cyber-secured/admin");
    h.adminRow = null;
    h.fluent = enrolment(FIRM);
    await expect(AiClearedHome()).rejects.toThrow("redirect /cyber-secured");
  });

  it("AI Fluent sends firm members, then firm admins, then staff on", async () => {
    h.cleared = enrolment(FIRM);
    h.adminRow = { id: "m1" };
    h.staff = true;
    await expect(AiFluentHome()).rejects.toThrow("redirect /cyber-secured");
    h.cleared = null;
    await expect(AiFluentHome()).rejects.toThrow("redirect /cyber-secured/admin");
    h.adminRow = null;
    await expect(AiFluentHome()).rejects.toThrow("redirect /admin/firms");
  });

  it("someone who bought one course for themselves sees the landing for another", async () => {
    h.cleared = enrolment(HOUSE);
    const el = (await AiFluentHome()) as El;
    expect(typeName(el)).toBe("CourseLanding");
    expect(el.props.signedIn).toBe(true);
  });
});
