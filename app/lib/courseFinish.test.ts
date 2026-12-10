import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));

import { mergeExplorers, mergeOps, readOpsDetail } from "./courseFinish";

describe("readOpsDetail", () => {
  it("accepts a stored finding and fills gaps", () => {
    expect(readOpsDetail({ title: "T", severity: "LOW" })).toEqual({
      callsign: "OPERATOR",
      title: "T",
      severity: "LOW",
      cvss: "",
      location: "",
      impact: "",
      fix: "",
      flag: "",
    });
  });
  it("rejects anything that is not a finding", () => {
    expect(readOpsDetail(null)).toBeNull();
    expect(readOpsDetail({ title: "T", severity: "HUGE" })).toBeNull();
    expect(readOpsDetail({ severity: "LOW" })).toBeNull();
  });
});

describe("mergeExplorers", () => {
  it("a case is finished if either record says so; XP is the better of the two", () => {
    const r = mergeExplorers(
      [
        { week: 1, screen: 99, xp: 300, completedAt: new Date() },
        { week: 2, screen: 4, xp: 40, completedAt: null },
      ],
      [
        { unit: 1, xp: 200 },
        { unit: 3, xp: 350 },
      ],
    );
    expect(r.byCase[1]).toEqual({ completed: true, screen: 99, xp: 300 });
    expect(r.byCase[2]).toEqual({ completed: false, screen: 4, xp: 40 });
    expect(r.byCase[3]).toEqual({ completed: true, screen: 99, xp: 350 });
    expect(r.totalXp).toBe(690);
  });
});

describe("mergeOps", () => {
  const detail = { callsign: "NOVA", title: "New", severity: "HIGH" as const, cvss: "8", location: "l", impact: "i", fix: "f", flag: "F" };
  it("keeps one finding per module and counts each module once", () => {
    const r = mergeOps(
      {
        findings: [{ ...detail, title: "Old", callsign: "OLD", severity: "LOW" as const, week: 1, createdAt: new Date(0) }],
        progress: [{ week: 1, xp: 100, completed: true }],
      },
      [
        { unit: 1, xp: 150, detail, finishedAt: new Date(1) },
        { unit: 2, xp: 90, detail, finishedAt: new Date(2) },
      ],
    );
    expect(r.findings.map((f) => [f.module, f.title])).toEqual([
      [1, "Old"],
      [2, "New"],
    ]);
    expect(r.completedModules).toBe(2);
    expect(r.totalRep).toBe(240);
    expect(r.callsign).toBe("NOVA");
  });
});
