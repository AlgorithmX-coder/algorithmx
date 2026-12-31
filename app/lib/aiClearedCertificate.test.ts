import { beforeEach, describe, expect, it, vi } from "vitest";

/* Every firm course issues a certificate once the server has recorded the
 * enrolment complete (owner, 2026-12-08), and a certificate already issued
 * keeps working for its holder. The database is stubbed: these check what
 * issueCertificate does with what it returns. */

const db = vi.hoisted(() => ({
  enrolment: { findUnique: vi.fn() },
  certificate: { create: vi.fn() },
}));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn() }));

import { certCopyFor, enrolmentCertificateSheet, fluentLibraryCertCopy, issueCertificate } from "./aiClearedCertificate";
import { renderCertificatePdf } from "./certificateSheet";
import { LIBRARY as LIBRARY_ROWS } from "@/app/ai-fluent/library/catalogue";

const issuedAt = new Date("2026-10-01T09:00:00Z");
const expiresAt = new Date("2099-10-01T09:00:00Z");

function enrolment(slug: string, extra: Record<string, unknown> = {}) {
  return { id: "e1", orgId: "o1", completedAt: new Date("2026-11-01T09:00:00Z"), finalScore: 90, certificate: null, product: { slug }, ...extra };
}

describe("firm-course certificates", () => {
  beforeEach(() => {
    db.enrolment.findUnique.mockReset();
    db.certificate.create.mockReset();
    db.certificate.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ ...data }));
  });

  for (const [slug, prefix] of [["ai-cleared", "AXC"], ["ai-fluent", "AXF"], ["cyber-awareness", "AXW"]] as const) {
    it(`issues a ${slug} certificate, ${prefix}, on a completed enrolment`, async () => {
      db.enrolment.findUnique.mockResolvedValue(enrolment(slug));
      const r = await issueCertificate("e1");
      expect(r.ok).toBe(true);
      expect(db.certificate.create).toHaveBeenCalledTimes(1);
      const data = (db.certificate.create.mock.calls[0][0] as { data: { serial: string; score: number } }).data;
      expect(data.serial).toMatch(new RegExp(`^${prefix}-`));
      expect(data.score).toBe(90);
    });

    it(`issues no ${slug} certificate before the server has the course complete`, async () => {
      db.enrolment.findUnique.mockResolvedValue(enrolment(slug, { completedAt: null }));
      expect(await issueCertificate("e1")).toEqual({ ok: false, reason: "not-complete" });
      expect(db.certificate.create).not.toHaveBeenCalled();
    });
  }

  it("returns a certificate already issued, never a second one", async () => {
    db.enrolment.findUnique.mockResolvedValue(enrolment("ai-fluent", { certificate: { serial: "AXF-B7KD-3NQ2", issuedAt, expiresAt, score: 88 } }));
    const r = await issueCertificate("e1");
    expect(r).toEqual({ ok: true, serial: "AXF-B7KD-3NQ2", issuedAt, expiresAt, score: 88, alreadyIssued: true });
    expect(db.certificate.create).not.toHaveBeenCalled();
  });

  it("refuses an enrolment that does not exist", async () => {
    db.enrolment.findUnique.mockResolvedValue(null);
    expect(await issueCertificate("e1")).toEqual({ ok: false, reason: "not-found" });
  });
});

describe("AI Fluent library certificate with many modules", { timeout: 120_000 }, () => {
  const CORE = [101, 102, 103, 104, 105];
  const CHOSEN = LIBRARY_ROWS.filter((m) => m.group === "skill" || m.group === "job").map((m) => m.n);
  const passed = (chosen: number) => [...CORE, 401, ...CHOSEN.slice(0, chosen)];

  it("names every module on the paper up to what fits, with no list beside it", () => {
    const c = fluentLibraryCertCopy(passed(4));
    expect(c.listed).toBeUndefined();
    expect(c.completed).toContain("passed 10 modules:");
    expect(c.completed).toContain("Your own job");
    /* inside a sentence the finish's title is lower case: the PDF, the certificate page and the email use this copy */
    expect(c.summary).toMatch(/^The five core modules, your own job, the final assessment, and 4 chosen for their work: /);
    expect(c.summary).not.toContain("Your own job");
  });

  it("past what fits, gives the count and lists the full set beside it and on the PDF's second page", () => {
    for (const n of [20, 40]) {
      const c = fluentLibraryCertCopy(passed(n - 6));
      expect(c.listed).toHaveLength(n);
      expect(c.completed).toBe(`has completed AI Fluent and passed ${n} modules: the five core modules, your own job, and ${n - 6} chosen for their work. Every module is listed with this certificate.`);
      expect(c.summary).toContain("listed on the next page");
      expect(c.summary).toBe(`The five core modules, your own job, and ${n - 6} chosen for their work, with the final assessment. Every module is listed on the next page.`);
      expect(c.pdfBody).toContain("the five core modules, your own job, and");
      const sheet = enrolmentCertificateSheet({ course: "ai-fluent", holder: "Sam Rowe", firm: null, track: null, completedAt: new Date("2026-12-16T09:00:00Z"), issuedAt: new Date("2026-12-16T09:00:00Z"), expiresAt: new Date("2027-12-16T09:00:00Z"), serial: "AXF-TEST-0001", copy: c });
      expect(sheet.listed?.items).toHaveLength(n);
      const pdf = renderCertificatePdf(sheet);
      expect(new TextDecoder("latin1").decode(pdf).match(/\/Type \/Page\b/g)).toHaveLength(2);
    }
  });

  it("lists what was passed when the course was completed, and nothing passed afterwards", () => {
    const at = new Date("2026-12-16T09:00:00Z");
    const before = new Date("2026-12-15T09:00:00Z");
    const after = new Date("2026-12-20T09:00:00Z");
    const modules = [...passed(4).map((n) => ({ module: n, completedAt: before })), { module: CHOSEN[10], completedAt: after }, { module: CHOSEN[11], completedAt: null }];
    const c = certCopyFor("ai-fluent", { edition: 2, completedAt: at, modules });
    expect(c.completed).toContain("passed 10 modules:");
    expect(c.chips).toEqual(certCopyFor("ai-fluent", { edition: 2, completedAt: at, modules: modules.slice(0, 10) }).chips);
  });
});
