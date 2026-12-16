import { beforeEach, describe, expect, it, vi } from "vitest";

/* AI Fluent's completion and certificate on the two editions. Edition 1
 * keeps the old rule (all nine, the score from Module 9) and the old
 * certificate words; edition 2 completes on the core, the finish and four
 * chosen modules, scores on the finish, and its certificate names what was
 * passed. The database is stubbed. */

const db = vi.hoisted(() => ({
  enrolment: { findUnique: vi.fn(), update: vi.fn() },
  moduleProgress: { findMany: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn() }));

import { completeIfFinished } from "@/app/lib/aiCleared";
import { CERT_COPY, LIBRARY_SUMMARY_MAX, certCopyFor, enrolmentCertificateSheet, fluentLibraryCertCopy, studyTime } from "@/app/lib/aiClearedCertificate";
import { CHOOSABLE, CORE_MODULES, libraryModule } from "./catalogue";

const at = new Date("2026-12-15T10:00:00Z");
const done = (n: number, score = 5, total = 5) => ({ module: n, completedAt: at, proveScore: score, proveTotal: total });

describe("completion, edition 2", () => {
  beforeEach(() => {
    db.enrolment.findUnique.mockReset().mockResolvedValue({ edition: 2, product: { slug: "ai-fluent" } });
    db.enrolment.update.mockReset().mockResolvedValue({});
    db.moduleProgress.findMany.mockReset();
  });

  it("completes on the five core, the finish and four chosen, with the score from the finish", async () => {
    db.moduleProgress.findMany.mockResolvedValue([...CORE_MODULES.map((n) => done(n)), done(201), done(203), done(320), done(326), done(401, 9, 10)]);
    expect(await completeIfFinished("e2")).toBe(true);
    const arg = db.enrolment.update.mock.calls[0][0];
    expect(arg.data.finalScore).toBe(90);
  });

  it("does not complete with three chosen", async () => {
    db.moduleProgress.findMany.mockResolvedValue([...CORE_MODULES.map((n) => done(n)), done(201), done(203), done(320), done(401, 9, 10)]);
    expect(await completeIfFinished("e2")).toBe(false);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("does not count a module started but not passed", async () => {
    db.moduleProgress.findMany.mockResolvedValue([...CORE_MODULES.map((n) => done(n)), done(201), done(203), done(320), { module: 326, completedAt: null, proveScore: 2, proveTotal: 5 }, done(401)]);
    expect(await completeIfFinished("e2")).toBe(false);
  });
});

describe("completion, edition 1 is unaffected", () => {
  beforeEach(() => {
    db.enrolment.findUnique.mockReset().mockResolvedValue({ edition: 1, product: { slug: "ai-fluent" } });
    db.enrolment.update.mockReset().mockResolvedValue({});
  });

  it("still needs all nine and scores from Module 9", async () => {
    db.moduleProgress.findMany.mockResolvedValue([1, 2, 3, 4, 5, 6, 7, 8].map((n) => done(n)).concat(done(9, 8, 10)));
    expect(await completeIfFinished("e1")).toBe(true);
    expect(db.enrolment.update.mock.calls[0][0].data.finalScore).toBe(80);
  });

  it("is not completed by library modules", async () => {
    db.moduleProgress.findMany.mockResolvedValue([...CORE_MODULES.map((n) => done(n)), done(201), done(203), done(320), done(326), done(401)]);
    expect(await completeIfFinished("e1")).toBe(false);
  });

  it("treats an enrolment with no edition read as edition 1", async () => {
    db.enrolment.findUnique.mockResolvedValue({ product: { slug: "ai-fluent" } });
    db.moduleProgress.findMany.mockResolvedValue([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => done(n)));
    expect(await completeIfFinished("e1")).toBe(true);
  });
});

describe("the certificate words", () => {
  const passedRows = (ns: number[]) => ns.map((n) => ({ module: n, completedAt: at }));

  it("edition 1 keeps AI Fluent's words exactly", () => {
    expect(certCopyFor("ai-fluent", { edition: 1, modules: passedRows([1, 2, 3, 4, 5, 6, 7, 8, 9]) })).toBe(CERT_COPY["ai-fluent"]);
    expect(certCopyFor("ai-fluent", { modules: [] })).toBe(CERT_COPY["ai-fluent"]);
    /* edition 2 is AI Fluent's alone: AI Cleared keeps its own rule (certificateNoMix.test.ts) */
    expect(certCopyFor("ai-cleared", { edition: 2, completedAt: at, modules: passedRows([1, 2, 3, 4, 5, 6, 7]) })).toBe(CERT_COPY["ai-cleared"]);
  });

  it("edition 2 lists the modules passed and the study time", () => {
    const ns = [...CORE_MODULES, 401, 201, 320, 321, 326];
    const copy = certCopyFor("ai-fluent", { edition: 2, modules: passedRows(ns).concat({ module: 203, completedAt: null as unknown as Date }) });
    for (const x of ns) expect(copy.completed).toContain(libraryModule(x)!.title);
    expect(copy.completed).not.toContain(libraryModule(203)!.title);
    expect(copy.summary).toContain("Drawings and CAD files");
    const minutes = ns.reduce((a, x) => a + libraryModule(x)!.minutes, 0);
    expect(copy.length).toBe(studyTime(minutes));
    expect(copy.chips).toEqual(["5 CORE", "1 SKILL", "3 JOBS", "FINISH"]);
    expect(copy.chips.join(" · ")).toBe("5 CORE · 1 SKILL · 3 JOBS · FINISH");
    /* one of each: singular */
    expect(fluentLibraryCertCopy([...CORE_MODULES, 401, 201, 320]).chips).toEqual(["5 CORE", "1 SKILL", "1 JOB", "FINISH"]);
    expect(fluentLibraryCertCopy([...CORE_MODULES, 401, 201, 202, 320, 321]).chips).toEqual(["5 CORE", "2 SKILLS", "2 JOBS", "FINISH"]);
    expect(fluentLibraryCertCopy([...CORE_MODULES, 401, 201, 202, 320]).chipColours).toHaveLength(4);
    expect(copy.chipColours).toHaveLength(4);
  });

  it("keeps the paper's summary short enough to print, however many were passed", () => {
    const copy = fluentLibraryCertCopy([...CORE_MODULES, 401, ...CHOOSABLE]);
    expect(copy.summary.length).toBeLessThanOrEqual(LIBRARY_SUMMARY_MAX + 20);
    /* past what the paper holds: the count, and every module listed with it */
    expect(copy.summary).toMatch(/Every module is listed on the next page\.$/);
    expect(copy.listed).toHaveLength(CORE_MODULES.length + 1 + CHOOSABLE.length);
  });

  it("puts the words on the paper, and the length in the facts", () => {
    const copy = fluentLibraryCertCopy([...CORE_MODULES, 401, 201, 203, 320, 326]);
    const sheet = enrolmentCertificateSheet({ course: "ai-fluent", holder: "Sam Example", firm: null, track: null, completedAt: at, issuedAt: at, expiresAt: at, serial: "AXF-TEST-0000", copy });
    expect(sheet.summary).toBe(copy.summary);
    expect(sheet.facts.find((f) => f.label === "Course length")?.value).toBe(copy.length);
    const old = enrolmentCertificateSheet({ course: "ai-fluent", holder: "Sam Example", firm: null, track: "Finance", completedAt: at, issuedAt: at, expiresAt: at, serial: "AXF-TEST-0000" });
    expect(old.summary).toBe(CERT_COPY["ai-fluent"].summary);
    expect(old.facts.find((f) => f.label === "Course length")?.value).toBe("3 hours");
  });

  it("says study time in plain words", () => {
    expect(studyTime(180)).toBe("3 hours");
    expect(studyTime(155)).toBe("2 hours 35 minutes");
    expect(studyTime(61)).toBe("1 hour 1 minute");
    expect(studyTime(50)).toBe("50 minutes");
  });
});
