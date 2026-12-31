import { beforeEach, describe, expect, it, vi } from "vitest";
import { memoryCourseFinish } from "./courseFinishTestDb";

/* A finished Cyber Ops module is kept on the ACCOUNT for every learner, with
 * its reputation and the finding it filed, so the portfolio shows it on any
 * device. A family / individual / tester account has no ChildProfile; a
 * school pupil has one and must keep getting Progress + OpsFinding as before. */

const m = vi.hoisted(() => ({
  auth: vi.fn(),
  upsertProgress: vi.fn(),
  resolveChild: vi.fn(),
  recordDay: vi.fn(),
  opsFindingUpsert: vi.fn(),
  opsResumeDelete: vi.fn(),
  db: null as unknown as ReturnType<typeof import("./courseFinishTestDb").memoryCourseFinish>,
  childFindings: [] as unknown[],
  childProgress: [] as { week: number; xp: number; completedAt: Date | null }[],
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
    opsFinding: { upsert: m.opsFindingUpsert, findMany: async () => m.childFindings },
    opsResume: { deleteMany: m.opsResumeDelete },
    progress: { findMany: async () => m.childProgress },
  },
}));

import { fileEngagement, getPortfolio, type FileEngagementInput } from "./opsPortfolio.actions";

const filing = (module: number, rep = 120): FileEngagementInput => ({
  module,
  callsign: "  nova ",
  rep,
  flag: `FLAG{m${module}}`,
  finding: {
    title: `Finding ${module}`,
    severity: "HIGH",
    cvss: "8.1",
    location: "web · login",
    impact: "Accounts can be taken over.",
    fix: "Rate-limit the login.",
  },
});

describe("Cyber Ops filing on the account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.db = memoryCourseFinish();
    m.childFindings = [];
    m.childProgress = [];
    m.auth.mockResolvedValue({ user: { id: "family-1" } });
    m.resolveChild.mockResolvedValue(null);
    m.upsertProgress.mockResolvedValue({ ok: true, row: {} });
  });

  it("files a finished module for a family account with no ChildProfile", async () => {
    const res = await fileEngagement(filing(1, 120));
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.totalRep).toBe(120);
    expect(m.db.rows).toMatchObject([
      { userId: "family-1", course: "ops", learner: "", unit: 1, xp: 120, detail: { callsign: "NOVA", title: "Finding 1", severity: "HIGH", flag: "FLAG{m1}" } },
    ]);
    expect(m.upsertProgress).not.toHaveBeenCalled();
    expect(m.opsFindingUpsert).not.toHaveBeenCalled();
    expect(m.recordDay).toHaveBeenCalledWith("family-1", "ops", "");
  });

  it("the portfolio reads it back: modules cleared, reputation, findings", async () => {
    await fileEngagement(filing(1, 120));
    await fileEngagement(filing(2, 150));
    const p = await getPortfolio();
    expect(p?.completedModules).toBe(2);
    expect(p?.totalRep).toBe(270);
    expect(p?.callsign).toBe("NOVA");
    expect(p?.findings.map((f) => [f.module, f.title, f.severity])).toEqual([
      [1, "Finding 1", "HIGH"],
      [2, "Finding 2", "HIGH"],
    ]);
  });

  it("refiling a module keeps one finding and the best reputation", async () => {
    await fileEngagement(filing(3, 200));
    await fileEngagement(filing(3, 50));
    const p = await getPortfolio();
    expect(p?.findings).toHaveLength(1);
    expect(p?.totalRep).toBe(200);
  });

  it("a school pupil still gets Progress + OpsFinding and the old resume row dropped, as before", async () => {
    m.auth.mockResolvedValue({ user: { id: "pupil-1" } });
    m.resolveChild.mockResolvedValue("child-1");
    const res = await fileEngagement(filing(4, 90));
    expect(res.ok).toBe(true);
    expect(m.upsertProgress).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "pupil-1", childProfileId: "child-1", productSlug: "cyberstart", week: 4, xp: 90, completed: true }),
    );
    expect(m.opsFindingUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { childProfileId_week: { childProfileId: "child-1", week: 4 } },
        create: expect.objectContaining({ childProfileId: "child-1", week: 4, callsign: "NOVA", title: "Finding 4", flag: "FLAG{m4}" }),
      }),
    );
    expect(m.opsResumeDelete).toHaveBeenCalledWith({ where: { childProfileId: "child-1", week: 4 } });
    // the pupil's own week, on their own account and child profile
    expect(m.recordDay).toHaveBeenCalledWith("pupil-1", "ops", "child-1");
    // The account copy is kept against the child, the learner the certificate counts.
    expect(m.db.rows).toMatchObject([{ userId: "pupil-1", course: "ops", learner: "child-1", unit: 4, xp: 90 }]);
  });

  it("a pupil's findings filed before the account copy existed still show, once each", async () => {
    m.resolveChild.mockResolvedValue("child-1");
    m.childFindings = [
      { week: 1, callsign: "OLD", title: "Old finding", severity: "LOW", cvss: "3.1", location: "x", impact: "y", fix: "z", flag: "F1", createdAt: new Date(0) },
    ];
    m.childProgress = [{ week: 1, xp: 80, completedAt: new Date(0) }];
    await fileEngagement(filing(2, 100));
    const p = await getPortfolio();
    expect(p?.findings.map((f) => f.module)).toEqual([1, 2]);
    expect(p?.findings[0].title).toBe("Old finding");
    expect(p?.completedModules).toBe(2);
    expect(p?.totalRep).toBe(180);
  });

  it("still saves to the account when a pupil's Progress cannot be written", async () => {
    m.resolveChild.mockResolvedValue("child-1");
    m.upsertProgress.mockResolvedValue({ ok: false, error: { kind: "course_content_not_found" } });
    const res = await fileEngagement(filing(9, 100));
    expect(res.ok).toBe(true);
    expect(m.opsFindingUpsert).not.toHaveBeenCalled();
    expect(m.db.rows).toHaveLength(1);
  });

  it("refuses signed out, a bad module or a bad severity, and reports a failure instead of throwing", async () => {
    expect(await fileEngagement({ ...filing(21) })).toEqual({ ok: false, reason: "invalid" });
    expect(await fileEngagement({ ...filing(2), finding: { ...filing(2).finding, severity: "SEVERE" as never } })).toEqual({ ok: false, reason: "invalid" });
    m.db.upsert = async () => {
      throw new Error("db down");
    };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await fileEngagement(filing(2))).toEqual({ ok: false, reason: "error" });
    m.auth.mockResolvedValue(null);
    expect(await fileEngagement(filing(2))).toEqual({ ok: false, reason: "unauthenticated" });
    expect(await getPortfolio()).toBeNull();
  });
});
