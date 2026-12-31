import { beforeEach, describe, expect, it, vi } from "vitest";

/* The firm-course certificate PDF, on the shared template. Every course:
 * earned only by an enrolment the server has recorded complete, with the
 * database's name. The database is stubbed. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  enrolment: null as null | Record<string, unknown>,
  created: [] as Record<string, unknown>[],
  holds: true,
}));

/* Who holds a course is courseHolder.test.ts; here the learner does unless a test says not. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => m.holds) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn(async () => ({ id: "e" })) }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: vi.fn() }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    enrolment: {
      findFirst: vi.fn(async () => m.enrolment),
      findUnique: vi.fn(async () => m.enrolment),
    },
    certificate: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        m.created.push(data);
        return data;
      }),
    },
  },
}));

import { GET } from "./route";
import { pdfText } from "@/app/lib/pdfText";

const get = (course: string) => GET(new Request(`http://x/api/ai-cleared/certificate?course=${course}`) as never);
const enrolment = (slug: string, extra: Record<string, unknown> = {}) => ({
  id: "e1",
  orgId: "o1",
  track: "GENERAL",
  completedAt: new Date("2026-12-02T09:00:00Z"),
  finalScore: 100,
  certificate: null,
  product: { slug },
  org: { name: "Northfield Supplies", slug: "northfield", profile: null },
  user: { name: "Priya Shah", email: "priya@example.com" },
  modules: [],
  ...extra,
});

describe("/api/ai-cleared/certificate GET", { timeout: 120_000 }, () => {
  beforeEach(() => {
    m.session = { user: { id: "u1" } };
    m.created = [];
    m.holds = true;
  });

  it("the first certificate is issued only to someone who holds the course", async () => {
    m.holds = false;
    m.enrolment = enrolment("ai-cleared");
    expect((await get("ai-cleared")).status).toBe(403);
    expect(m.created).toHaveLength(0);
  });

  it("a certificate already issued always opens", async () => {
    m.holds = false;
    m.enrolment = enrolment("ai-cleared", { certificate: { serial: "AXC-ABCD-1234", issuedAt: new Date("2026-12-02T09:00:00Z"), expiresAt: new Date("2027-12-02T09:00:00Z"), score: 90 } });
    const res = await get("ai-cleared");
    expect(res.status).toBe(200);
    expect(pdfText(await res.arrayBuffer())).toContain("AXC-ABCD-1234");
    expect(m.created).toHaveLength(0);
  });

  it("signed out: 401", async () => {
    m.session = null;
    expect((await get("ai-cleared")).status).toBe(401);
  });

  it("Cyber Awareness not complete: 404, nothing issued", async () => {
    m.enrolment = enrolment("cyber-awareness", { completedAt: null });
    expect((await get("cyber-awareness")).status).toBe(404);
    expect(m.created).toHaveLength(0);
  });

  it("Cyber Awareness complete: a PDF with the account's name, the firm and an AXW serial", async () => {
    m.enrolment = enrolment("cyber-awareness");
    const res = await get("cyber-awareness");
    expect(res.status).toBe(200);
    const text = pdfText(await res.arrayBuffer());
    expect(text).toContain("Priya Shah");
    expect(text).toContain("Northfield Supplies");
    expect(text).toContain("2 December 2026");
    expect(String(m.created[0].serial)).toMatch(/^AXW-/);
    expect(text).toContain(String(m.created[0].serial));
    expect(text).toContain("CPD26-803");
    expect(text).not.toContain("CPD26-126");
  });

  it("an individual learner's certificate names no firm", async () => {
    m.enrolment = enrolment("cyber-awareness", { org: { name: "your workplace", slug: "algorithmx-individual-learners", profile: null } });
    const text = pdfText(await (await get("cyber-awareness")).arrayBuffer());
    expect(text).not.toContain("your workplace");
  });

  for (const [slug, prefix, name] of [["ai-cleared", "AXC", "AI Cleared"], ["ai-fluent", "AXF", "AI Fluent"]] as const) {
    it(`${name} complete: a PDF with the account's name, the firm and an ${prefix} serial`, async () => {
      m.enrolment = enrolment(slug);
      const res = await get(slug);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Disposition")).toContain(`${name.replace(" ", "-")}-Priya_Shah-`);
      const text = pdfText(await res.arrayBuffer());
      expect(text).toContain("Priya Shah");
      expect(text).toContain("Northfield Supplies");
      expect(String(m.created[0].serial)).toMatch(new RegExp(`^${prefix}-`));
      expect(text).toContain(String(m.created[0].serial));
    });

    it(`${name} not complete on the server: 404, nothing issued`, async () => {
      m.enrolment = enrolment(slug, { completedAt: null });
      expect((await get(slug)).status).toBe(404);
      expect(m.created).toHaveLength(0);
    });
  }
});
