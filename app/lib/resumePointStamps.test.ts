import { beforeEach, describe, expect, it, vi } from "vitest";

/* Explorers, Ops and Pro save the learner's place in ResumePoint. When the
 * unit's content changed after the place was saved (its content stamp,
 * app/lib/contentStamps), the save reads as none and the unit starts from
 * the top; hub "carry on" cards leave it out. Saves made after the change
 * resume exactly as before. */

const m = vi.hoisted(() => ({
  userId: "learner-1" as string | null,
  row: null as null | { unit?: string; state: unknown; label: string | null; updatedAt: Date },
  rows: [] as { unit: string; state?: unknown; label: string | null; updatedAt: Date }[],
  opsResume: null as null | { beat: string; callsign: string | null; updatedAt: Date },
  opsResumes: [] as { week: number; beat: string; updatedAt: Date }[],
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => (m.userId ? { user: { id: m.userId } } : null) }));
vi.mock("@/app/lib/progressService", () => ({ resolveActiveChildProfileId: async () => "child-1", upsertProgress: vi.fn() }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    resumePoint: {
      findUnique: async () => m.row,
      findMany: async () => m.rows,
    },
    opsResume: {
      findUnique: async () => m.opsResume,
      findMany: async () => m.opsResumes,
    },
  },
}));

import { getResumePoint, listResumePoints } from "./resumePoint.actions";
import { getOpsResume, getOpsResumes } from "./opsPortfolio.actions";
import { resumePlaceChangedSince } from "./resumePointStamps";
import { legacySnapshot } from "@/app/operators/range/opsResume";
import explorersStamps from "@/app/lib/contentStamps/cyber-explorers.json";
import opsStamps from "@/app/lib/contentStamps/cyber-ops.json";
import proStamps from "@/app/lib/contentStamps/cyber-pro.json";
import type { StampFile } from "@/app/lib/contentStamps/stamps";

const changedAt = (file: StampFile, unit: string) => new Date(file[unit].changedAt).getTime();
const before = (file: StampFile, unit: string) => new Date(changedAt(file, unit) - 60_000);
const after = (file: StampFile, unit: string) => new Date(changedAt(file, unit) + 60_000);
const EXP = explorersStamps as StampFile;
const OPS = opsStamps as StampFile;
const PRO = proStamps as StampFile;

beforeEach(() => {
  m.userId = "learner-1";
  m.row = null;
  m.rows = [];
  m.opsResume = null;
  m.opsResumes = [];
});

describe("resumePlaceChangedSince", () => {
  it("has a stamp for every Explorers case, Ops module and Pro module", () => {
    expect(Object.keys(EXP)).toHaveLength(20);
    expect(Object.keys(OPS)).toHaveLength(20);
    expect(PRO["week-01"]).toBeDefined();
    expect(PRO["module-04"]).toBeDefined();
  });

  it("is true before the unit changed, false after, false with no stamp", () => {
    expect(resumePlaceChangedSince("explorers", "explorers-m06", before(EXP, "explorers-m06"))).toBe(true);
    expect(resumePlaceChangedSince("explorers", "explorers-m06", after(EXP, "explorers-m06"))).toBe(false);
    expect(resumePlaceChangedSince("pro", "module-99", new Date("2020-01-01"))).toBe(false);
  });
});

describe("getResumePoint", () => {
  it("offers a place saved after the unit last changed, as before", async () => {
    m.row = { state: { __rp: 1, at: 5, s: { pos: 3 } }, label: "Case 6, skill 2", updatedAt: after(EXP, "explorers-m06") };
    const r = await getResumePoint("explorers", "explorers-m06");
    expect(r.point?.state).toEqual({ pos: 3 });
    expect(r.stale).toBeUndefined();
  });

  it("reads a place saved before the unit changed as none, and says so", async () => {
    m.row = { state: { __rp: 1, at: 5, s: { pos: 3 } }, label: "Case 6, skill 2", updatedAt: before(EXP, "explorers-m06") };
    const r = await getResumePoint("explorers", "explorers-m06");
    expect(r).toEqual({ signedIn: true, point: null, stale: true });
  });

  it("works the same for Pro's module saves", async () => {
    m.row = { state: { v: 1, at: 2, topics: {} }, label: null, updatedAt: before(PRO, "module-04") };
    expect((await getResumePoint("pro", "module-04")).point).toBeNull();
    m.row = { ...m.row, updatedAt: after(PRO, "module-04") };
    expect((await getResumePoint("pro", "module-04")).point).not.toBeNull();
  });
});

describe("listResumePoints: the hub's carry on cards", () => {
  it("leaves out a unit changed since its place was saved", async () => {
    m.rows = [
      { unit: "explorers-m07", label: "fresh", updatedAt: after(EXP, "explorers-m07") },
      { unit: "explorers-m08", label: "stale", updatedAt: before(EXP, "explorers-m08") },
    ];
    expect((await listResumePoints("explorers")).map((r) => r.unit)).toEqual(["explorers-m07"]);
  });
});

describe("Ops: the account save and the old beat-only save", () => {
  const snap = legacySnapshot("act", "nova")!.state;

  it("the portfolio's continue card leaves out a module changed since", async () => {
    m.rows = [
      { unit: "3", state: { __rp: 1, at: 1, s: snap }, label: "Module 3", updatedAt: after(OPS, "3") },
      { unit: "4", state: { __rp: 1, at: 1, s: snap }, label: "Module 4", updatedAt: before(OPS, "4") },
    ];
    m.opsResumes = [
      { week: 5, beat: "drills", updatedAt: after(OPS, "5") },
      { week: 6, beat: "drills", updatedAt: before(OPS, "6") },
    ];
    expect((await getOpsResumes()).map((r) => r.module)).toEqual([3, 5]);
  });

  it("the play route's old beat-only fallback is dropped when the module changed since", async () => {
    m.opsResume = { beat: "act", callsign: "nova", updatedAt: before(OPS, "2") };
    expect(await getOpsResume(2)).toBeNull();
    m.opsResume = { beat: "act", callsign: "nova", updatedAt: after(OPS, "2") };
    expect(await getOpsResume(2)).toEqual({ beat: "act", callsign: "nova" });
  });
});
