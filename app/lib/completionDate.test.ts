import { beforeEach, describe, expect, it, vi } from "vitest";

/* A finished course keeps the day it was finished and its final score.
 * Redoing a module, the final included, writes the module's own row but
 * never stamps the enrolment again. The database is stubbed: these check
 * what saveScreen and completeIfFinished read and write. */

const db = vi.hoisted(() => ({
  enrolment: { findUnique: vi.fn(), update: vi.fn() },
  moduleProgress: { findUnique: vi.fn(), upsert: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));

import { completeIfFinished, saveScreen } from "./aiCleared";
import { COURSES } from "@/app/ai-cleared/engine/courses";

const FIRST = new Date("2026-11-20T09:00:00Z");
const COURSE_SLUGS = ["ai-cleared", "ai-fluent", "cyber-awareness"] as const;

describe("the completion date is kept", () => {
  beforeEach(() => {
    db.enrolment.findUnique.mockReset();
    db.enrolment.update.mockReset().mockResolvedValue({});
    db.moduleProgress.findUnique.mockReset().mockResolvedValue({ completedAt: new Date("2026-11-19T09:00:00Z"), proveScore: 8, proveTotal: 10, bestVerdict: null, bestFluent: null });
    db.moduleProgress.upsert.mockReset().mockResolvedValue({});
    db.moduleProgress.findMany.mockReset().mockResolvedValue([]);
  });

  for (const slug of COURSE_SLUGS) {
    it(`${slug}: a retake of the final leaves the date and the score as they were`, async () => {
      db.enrolment.findUnique.mockResolvedValue({ completedAt: FIRST, product: { slug } });
      await saveScreen({ enrolmentId: "e1", module: COURSES[slug].finalModule, phase: "done", screen: 0, proveScore: 10, proveTotal: 10, completed: true });
      expect(db.moduleProgress.upsert).toHaveBeenCalledTimes(1);
      expect(db.enrolment.update).not.toHaveBeenCalled();
    });

    it(`${slug}: asked again once complete, it reports complete and writes nothing`, async () => {
      db.enrolment.findUnique.mockResolvedValue({ completedAt: FIRST, product: { slug } });
      expect(await completeIfFinished("e1")).toBe(true);
      expect(db.moduleProgress.findMany).not.toHaveBeenCalled();
      expect(db.enrolment.update).not.toHaveBeenCalled();
    });
  }

  /* The AI Fluent library (edition 2) has its own completion rule; a
   * finished learner still keeps the date and the score. */
  it("ai-fluent edition 2: a completed learner who retakes the final with a lower score keeps both", async () => {
    db.enrolment.findUnique.mockResolvedValue({ completedAt: FIRST, edition: 2, finalScore: 100, product: { slug: "ai-fluent" } });
    await saveScreen({ enrolmentId: "e2", module: 401, phase: "done", screen: 0, proveScore: 3, proveTotal: 10, completed: true });
    expect(db.moduleProgress.upsert).toHaveBeenCalledTimes(1);
    expect(db.enrolment.update).not.toHaveBeenCalled();
    expect(await completeIfFinished("e2")).toBe(true);
    expect(db.moduleProgress.findMany).not.toHaveBeenCalled();
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("still stamps a course finished for the first time", async () => {
    db.enrolment.findUnique.mockResolvedValue({ completedAt: null, product: { slug: "ai-cleared" } });
    const n = COURSES["ai-cleared"].finalModule;
    db.moduleProgress.findMany.mockResolvedValue(
      Array.from({ length: 40 }, (_, i) => ({ module: i + 1, completedAt: new Date("2026-11-09T10:00:00Z"), proveScore: i + 1 === n ? 9 : null, proveTotal: i + 1 === n ? 10 : null })),
    );
    expect(await completeIfFinished("e1")).toBe(true);
    expect(db.enrolment.update).toHaveBeenCalledTimes(1);
    const arg = db.enrolment.update.mock.calls[0][0];
    expect(arg.data.completedAt).toBeInstanceOf(Date);
    expect(arg.data.finalScore).toBe(90);
  });
});
