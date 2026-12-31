import { beforeEach, describe, expect, it, vi } from "vitest";
import { memoryCourseFinish } from "./courseFinishTestDb";

/* Finished Explorers cases are kept on the ACCOUNT for every learner. A
 * family / individual / tester account has no ChildProfile (only Heroes
 * onboarding and school rosters make one) and must save all the same; a
 * school pupil, who has one, must keep getting the Progress row as before. */

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  upsertProgress: vi.fn(),
  resolveChild: vi.fn(),
  recordDay: vi.fn(),
  db: null as unknown as ReturnType<typeof import("./courseFinishTestDb").memoryCourseFinish>,
  progressRows: [] as { week: number; screen: number; xp: number; completedAt: Date | null }[],
}));

/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: m.auth }));
vi.mock("@/app/lib/progressService", () => ({
  upsertProgress: m.upsertProgress,
  resolveActiveChildProfileId: m.resolveChild,
}));
vi.mock("@/app/lib/learningDays", () => ({ recordLearningDay: m.recordDay }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    get courseUnitCompletion() {
      return m.db;
    },
    product: { findUnique: async () => ({ id: "p-explorers" }) },
    progress: { findMany: async () => m.progressRows },
  },
}));

import { importExplorersFinishes, loadExplorersProgress, saveExplorersProgress } from "./explorersProgress.actions";
import { recordExplorersExtensionDone } from "./explorersExtensions";

describe("Explorers progress on the account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.db = memoryCourseFinish();
    m.progressRows = [];
    m.auth.mockResolvedValue({ user: { id: "family-1" } });
    m.resolveChild.mockResolvedValue(null);
    m.upsertProgress.mockResolvedValue({ ok: true, row: {} });
  });

  it("saves a finished case for a family account with no ChildProfile", async () => {
    const res = await saveExplorersProgress(3, { completed: true, xp: 420, screen: 99 });
    expect(res).toEqual({ ok: true });
    expect(m.db.rows).toMatchObject([{ userId: "family-1", course: "explorers", learner: "", unit: 3, xp: 420 }]);
    expect(m.upsertProgress).not.toHaveBeenCalled();
    // and this week counts for the account holder's weekly streak
    expect(m.recordDay).toHaveBeenCalledWith("family-1", "explorers", "");
  });

  it("reads it back on any device: the case is finished, with its XP", async () => {
    await saveExplorersProgress(1, { completed: true, xp: 300 });
    await saveExplorersProgress(2, { completed: true, xp: 350 });
    const p = await loadExplorersProgress();
    expect(p.ok).toBe(true);
    expect(p.account).toMatch(/^[0-9a-f]{16}$/);
    expect(p.account).not.toContain("family-1");
    expect(p.byCase[1]?.completed).toBe(true);
    expect(p.byCase[2]?.completed).toBe(true);
    expect(p.byCase[3]).toBeUndefined();
    expect(p.totalXp).toBe(650);
  });

  it("a replay never lowers the XP kept for a case", async () => {
    await saveExplorersProgress(4, { completed: true, xp: 400 });
    await saveExplorersProgress(4, { completed: true, xp: 120 });
    expect(m.db.rows).toHaveLength(1);
    expect(m.db.rows[0].xp).toBe(400);
  });

  it("a school pupil (has a ChildProfile) still gets the Progress row, and the account copy", async () => {
    m.auth.mockResolvedValue({ user: { id: "pupil-1" } });
    m.resolveChild.mockResolvedValue("child-1");
    const res = await saveExplorersProgress(6, { completed: true, xp: 100, screen: 99 });
    expect(res).toEqual({ ok: true });
    expect(m.upsertProgress).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "pupil-1", childProfileId: "child-1", productSlug: "cyberexplorers", week: 6, completed: true, xp: 100 }),
    );
    expect(m.db.rows).toMatchObject([{ userId: "pupil-1", learner: "child-1", unit: 6 }]);
    // the pupil's own week, on their own account and child profile
    expect(m.recordDay).toHaveBeenCalledWith("pupil-1", "explorers", "child-1");
  });

  it("a pupil's older Progress rows still count when read", async () => {
    m.resolveChild.mockResolvedValue("child-1");
    m.progressRows = [{ week: 1, screen: 99, xp: 250, completedAt: new Date() }];
    await saveExplorersProgress(2, { completed: true, xp: 300 });
    const p = await loadExplorersProgress();
    expect(p.byCase[1]?.completed).toBe(true);
    expect(p.byCase[2]?.completed).toBe(true);
    expect(p.totalXp).toBe(550);
  });

  it("does nothing signed out, and refuses a case outside 1-20", async () => {
    expect(await saveExplorersProgress(0, { completed: true })).toEqual({ ok: false, skipped: "bad-case" });
    m.auth.mockResolvedValue(null);
    expect(await saveExplorersProgress(2, { completed: true })).toEqual({ ok: false, skipped: "no-user" });
    expect((await loadExplorersProgress()).ok).toBe(false);
    expect(m.db.rows).toHaveLength(0);
  });

  it("uploads this browser's older finished cases once, ignoring junk, and returns the account view", async () => {
    const p = await importExplorersFinishes([
      { caseNumber: 1, xp: 310 },
      { caseNumber: 2, xp: 999999 },
      { caseNumber: 2, xp: 5 },
      { caseNumber: 21, xp: 50 },
      { caseNumber: 1.5, xp: 50 },
    ]);
    expect(p.ok).toBe(true);
    expect(m.db.rows.map((r) => [r.unit, r.xp])).toEqual([
      [1, 310],
      [2, 1000],
    ]);
    expect(Object.keys(p.byCase).sort()).toEqual(["1", "2"]);
    // carrying older finishes over is not learning done now
    expect(m.recordDay).not.toHaveBeenCalled();
  });

  it("a finished extension is never a closed case: no case, no XP, no rank", async () => {
    await saveExplorersProgress(1, { completed: true, xp: 300 });
    await recordExplorersExtensionDone("family-1", 1, "");
    const p = await loadExplorersProgress();
    expect(Object.keys(p.byCase)).toEqual(["1"]);
    expect(p.totalXp).toBe(300);
    // and an account that closed Case 001 before extensions existed still
    // reads it as closed, so the board and case close offer the extension
    expect(p.byCase[1]?.completed).toBe(true);
  });

  it("never throws: a database failure reports not saved", async () => {
    m.db.upsert = async () => {
      throw new Error("db down");
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await saveExplorersProgress(2, { completed: true })).toEqual({ ok: false, skipped: "error" });
  });
});
