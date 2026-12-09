import { beforeEach, describe, expect, it, vi } from "vitest";

/* Every firm course issues a certificate once the server has recorded the
 * enrolment complete (owner, 2026-12-08), and a certificate already issued
 * keeps working for its holder. The database is stubbed: these check what
 * issueCertificate does with what it returns. */

const db = vi.hoisted(() => ({
  enrolment: { findUnique: vi.fn() },
  certificate: { create: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn() }));

import { issueCertificate } from "./aiClearedCertificate";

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
