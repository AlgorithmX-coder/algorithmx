import { beforeEach, describe, expect, it, vi } from "vitest";

/* The staff lookup: one row per course a person has, each labelled by the
 * enrolment's own course. Prisma is mocked. */

const m = vi.hoisted(() => ({
  seats: [] as unknown[],
  enrolments: [] as unknown[],
  certificate: null as unknown,
  courseCertificate: null as unknown,
  fluentEnrolment: null as unknown,
}));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    seat: { findMany: vi.fn(async () => m.seats) },
    enrolment: { findMany: vi.fn(async () => m.enrolments), findFirst: vi.fn(async () => m.fluentEnrolment) },
    certificate: { findUnique: vi.fn(async () => m.certificate) },
    courseCertificate: { findUnique: vi.fn(async () => m.courseCertificate) },
  },
}));

import { lookup } from "./aiClearedOps";
import { lookupCourseLine } from "@/app/ai-cleared/ops/lookupLine";

const ORG = { id: "o1", name: "Example Ltd", slug: "example" };
const EMAIL = "sam@example.co.uk";
const day = new Date("2026-12-01T10:00:00Z");
const later = new Date("2027-12-01T10:00:00Z");

const seat = (course: "AI_CLEARED" | "AI_FLUENT", over: Record<string, unknown> = {}) => ({
  orgId: ORG.id,
  org: ORG,
  email: EMAIL,
  course,
  claimedAt: day,
  user: { name: "Sam Taylor" },
  ...over,
});
const enrolment = (slug: string, done: number, over: Record<string, unknown> = {}) => ({
  orgId: ORG.id,
  org: ORG,
  product: { slug },
  user: { name: "Sam Taylor" },
  completedAt: null,
  finalScore: null,
  certificate: null,
  modules: Array.from({ length: done }, (_, i) => ({ module: i + 1, completedAt: day })),
  ...over,
});

beforeEach(() => {
  m.seats = [];
  m.enrolments = [];
  m.certificate = null;
  m.courseCertificate = null;
  m.fluentEnrolment = null;
});

const lines = (hits: Awaited<ReturnType<typeof lookup>>) => hits.map((h) => lookupCourseLine(h));

describe("staff lookup by email", () => {
  it("shows all three courses for a person who has them", async () => {
    m.seats = [seat("AI_CLEARED"), seat("AI_FLUENT")];
    m.enrolments = [
      enrolment("ai-cleared", 5, { completedAt: day, certificate: { serial: "AXC-AAAA-BBBB", score: 90, issuedAt: day, expiresAt: later } }),
      enrolment("ai-fluent", 2),
      enrolment("cyber-awareness", 3),
    ];
    const hits = await lookup(EMAIL);
    expect(hits.map((h) => h.course)).toEqual(["ai-cleared", "ai-fluent", "cyber-awareness"]);
    expect(lines(hits)).toEqual(["AI Cleared · Cleared", "AI Fluent · 2 modules done", "Cyber Awareness · 3 modules done"]);
    expect(hits[0].serial).toBe("AXC-AAAA-BBBB");
    expect(hits[2].name).toBe("Sam Taylor");
  });

  it("shows AI Cleared alone", async () => {
    m.seats = [seat("AI_CLEARED")];
    m.enrolments = [enrolment("ai-cleared", 1)];
    expect(lines(await lookup(EMAIL))).toEqual(["AI Cleared · 1 modules done"]);
  });

  it("shows AI Fluent alone", async () => {
    m.seats = [seat("AI_FLUENT")];
    m.enrolments = [enrolment("ai-fluent", 4)];
    expect(lines(await lookup(EMAIL))).toEqual(["AI Fluent · 4 modules done"]);
  });

  it("shows Cyber Awareness alone, with its completion and certificate", async () => {
    m.enrolments = [
      enrolment("cyber-awareness", 8, { completedAt: day, finalScore: 85, certificate: { serial: "AXW-CCCC-DDDD", score: 85, issuedAt: day, expiresAt: later } }),
    ];
    const [hit] = await lookup(EMAIL);
    expect(lookupCourseLine(hit)).toBe("Cyber Awareness · Aware");
    expect(hit).toMatchObject({ course: "cyber-awareness", serial: "AXW-CCCC-DDDD", score: 85, status: "cleared", modulesDone: 8 });
  });

  it("shows a Cyber Awareness holder who has not started as 0 modules done", async () => {
    m.enrolments = [enrolment("cyber-awareness", 0)];
    expect(lines(await lookup(EMAIL))).toEqual(["Cyber Awareness · 0 modules done"]);
  });

  it("leaves an unclaimed invite as it is", async () => {
    m.seats = [seat("AI_CLEARED", { claimedAt: null, user: null })];
    expect(lines(await lookup(EMAIL))).toEqual(["AI Cleared · Invited, not yet claimed"]);
  });

  it("labels each course correctly when the seats were issued to another address", async () => {
    m.seats = [];
    m.enrolments = [enrolment("ai-cleared", 2), enrolment("ai-fluent", 1), enrolment("cyber-awareness", 5)];
    const hits = await lookup(EMAIL);
    expect(lines(hits)).toEqual(["AI Cleared · 2 modules done", "AI Fluent · 1 modules done", "Cyber Awareness · 5 modules done"]);
  });

  it("skips an enrolment on anything that is not one of the three courses", async () => {
    m.enrolments = [enrolment("cyber-pro", 3)];
    expect(await lookup(EMAIL)).toEqual([]);
  });
});

describe("staff lookup by certificate serial", () => {
  it("finds a Cyber Awareness certificate", async () => {
    m.certificate = {
      serial: "AXW-CCCC-DDDD",
      score: 88,
      issuedAt: day,
      expiresAt: later,
      org: ORG,
      /* the library's lookup reads the modules (modulesProgress) */
      enrolment: { user: { name: "Sam Taylor", email: EMAIL }, product: { slug: "cyber-awareness" }, modules: [] },
    };
    const [hit] = await lookup("axw-cccc-dddd");
    expect(hit).toMatchObject({ kind: "certificate", course: "cyber-awareness", serial: "AXW-CCCC-DDDD", status: "cleared" });
    expect(lookupCourseLine(hit)).toBe("Cyber Awareness · Aware");
  });

  it("counts an earlier-course AI Fluent certificate on edition 3 as the nine modules", async () => {
    const nine = Array.from({ length: 9 }, (_, i) => ({ module: i + 1, completedAt: day }));
    m.certificate = {
      serial: "AXF-EEEE-FFFF",
      score: 92,
      issuedAt: day,
      expiresAt: later,
      org: ORG,
      enrolment: { user: { name: "Sam Taylor", email: EMAIL }, product: { slug: "ai-fluent" }, edition: 3, completedAt: day, modules: nine },
    };
    const [hit] = await lookup("AXF-EEEE-FFFF");
    expect(hit).toMatchObject({ kind: "certificate", course: "ai-fluent", serial: "AXF-EEEE-FFFF", modulesDone: 9 });
  });

  it("finds an AI Fluent library certificate (the second one, for edition 3)", async () => {
    m.courseCertificate = { serial: "AXF-LLLL-MMMM", course: "ai-fluent-library", userId: "u1", completedAt: day, issuedAt: day };
    m.fluentEnrolment = { org: ORG, user: { name: "Sam Taylor", email: EMAIL }, modules: [{ module: 401, completedAt: day, proveScore: 4, proveTotal: 5 }] };
    const [hit] = await lookup("axf-llll-mmmm");
    expect(hit).toMatchObject({ kind: "certificate", course: "ai-fluent", serial: "AXF-LLLL-MMMM", firm: "Example Ltd", score: 80, status: "cleared", modulesDone: 10 });
    expect(hit.expiresAt).toBe(new Date("2027-12-01T10:00:00Z").toISOString());
  });

  it("an unknown serial, or another course's certificate under that serial, finds nothing", async () => {
    expect(await lookup("AXF-NONE-0000")).toEqual([]);
    m.courseCertificate = { serial: "AXF-PPPP-QQQQ", course: "pro", userId: "u1", completedAt: day, issuedAt: day };
    expect(await lookup("AXF-PPPP-QQQQ")).toEqual([]);
  });
});
