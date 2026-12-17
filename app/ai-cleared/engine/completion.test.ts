import { beforeEach, describe, expect, it, vi } from "vitest";

/* AI Cleared grew from five modules to seven. A learner who finished the
 * five keeps their completion, its date and score, and their certificate;
 * nobody who finished the five is blocked; a learner part way now finishes
 * at the full list. The database is stubbed: these check what
 * completeIfFinished does with the rows it reads and what it writes. */

const db = vi.hoisted(() => ({
  enrolment: { findUnique: vi.fn(), update: vi.fn() },
  moduleProgress: { findMany: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));

import { completeIfFinished } from "@/app/lib/aiCleared";
import { CERT_COPY } from "@/app/lib/aiClearedCertificate";
import { MODULE_LIST } from "../manifests";
import { courseDone, isComplete } from "./completion";

const done = (n: number, score = 9, total = 10) => ({ module: n, completedAt: new Date("2026-11-09T10:00:00Z"), proveScore: score, proveTotal: total });
const FIVE = [1, 2, 3, 4, 5];
const ALL = MODULE_LIST.map((m) => m.n);

describe("AI Cleared completion with the new modules", () => {
  beforeEach(() => {
    db.enrolment.findUnique.mockReset().mockResolvedValue({ completedAt: null, product: { slug: "ai-cleared" } });
    db.enrolment.update.mockReset().mockResolvedValue({});
    db.moduleProgress.findMany.mockReset();
  });

  it("lists more than the original five modules, all released", () => {
    expect(ALL.length).toBeGreaterThan(5);
    expect([...ALL].sort((a, b) => a - b).slice(0, 5)).toEqual(FIVE);
    expect(MODULE_LIST.every((m) => m.available)).toBe(true);
  });

  it("keeps a course finished on the five complete: no new stamp, date or score", async () => {
    db.enrolment.findUnique.mockResolvedValue({ completedAt: new Date("2026-11-20T09:00:00Z"), product: { slug: "ai-cleared" } });
    db.moduleProgress.findMany.mockResolvedValue(FIVE.map((n) => done(n)));
    expect(await completeIfFinished("e1")).toBe(true);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("keeps the first date when a finished learner later takes the new modules", async () => {
    db.enrolment.findUnique.mockResolvedValue({ completedAt: new Date("2026-11-20T09:00:00Z"), product: { slug: "ai-cleared" } });
    db.moduleProgress.findMany.mockResolvedValue(ALL.map((n) => done(n)));
    expect(await completeIfFinished("e1")).toBe(true);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("a learner part way finishes at the full list, not at five", async () => {
    db.moduleProgress.findMany.mockResolvedValue(FIVE.map((n) => done(n)));
    expect(await completeIfFinished("e1")).toBe(false);
    expect(db.enrolment.update).not.toHaveBeenCalled();
    db.moduleProgress.findMany.mockResolvedValue(ALL.map((n) => done(n)));
    expect(await completeIfFinished("e1")).toBe(true);
    const arg = db.enrolment.update.mock.calls[0][0];
    expect(arg.data.completedAt).toBeInstanceOf(Date);
    /* Module 5 keeps the final assessment: its score is the one recorded. */
    expect(arg.data.finalScore).toBe(90);
  });

  it("courseDone and isComplete agree with the rules", () => {
    expect(courseDone(MODULE_LIST, new Set(FIVE))).toBe(false);
    expect(courseDone(MODULE_LIST, new Set(ALL))).toBe(true);
    expect(isComplete(new Date(), MODULE_LIST, new Set(FIVE))).toBe(true);
    expect(isComplete(null, MODULE_LIST, new Set(FIVE))).toBe(false);
    /* a course still releasing modules is never complete */
    expect(courseDone([{ n: 1, title: "a", minutes: 1, available: true }, { n: 2, title: "b", minutes: 1, available: false }], new Set([1]))).toBe(false);
  });

  it("the certificate names no count of modules, so it stays true for five and for more", () => {
    const copy = CERT_COPY["ai-cleared"];
    for (const s of [copy.completed, copy.pdfBody, copy.summary]) expect(s).not.toMatch(/\b(five|six|seven|\d+) modules\b/i);
  });
});
