import { beforeEach, describe, expect, it, vi } from "vitest";

/* An AI Fluent edition 1 row that was never begun moves to the library,
 * once, in one guarded update. Every "has something" case keeps the row on
 * the nine modules, in the page's rule and in the database guard. */

const db = vi.hoisted(() => ({ enrolment: { updateMany: vi.fn() } }));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));

import { untouchedEditionOne, upgradeGuard, upgradeUntouchedFluent, type FluentStartState } from "./fluentUpgrade";

const fresh: FluentStartState = { edition: 1, completedAt: null, finalScore: null, modules: 0, attempts: 0, certificate: false, playbook: 0, notes: 0, resumePoints: 0 };

/* each thing a learner can have, how it shows on the row, and the guard clause that refuses it */
const HAS: { what: string; state: Partial<FluentStartState>; guard: [string, unknown] }[] = [
  { what: "module progress", state: { modules: 1 }, guard: ["modules", { none: {} }] },
  { what: "a sandbox attempt", state: { attempts: 1 }, guard: ["attempts", { none: {} }] },
  { what: "a certificate", state: { certificate: true }, guard: ["certificate", { is: null }] },
  { what: "a completion", state: { completedAt: new Date() }, guard: ["completedAt", null] },
  { what: "a final score", state: { finalScore: 80 }, guard: ["finalScore", null] },
  { what: "a playbook entry", state: { playbook: 1 }, guard: ["playbook", { none: {} }] },
  { what: "a note", state: { notes: 1 }, guard: ["notes", { none: {} }] },
  { what: "a saved resume point", state: { resumePoints: 1 }, guard: ["user", { resumePoints: { none: { course: "ai-fluent" } } }] },
  { what: "edition 2 already", state: { edition: 2 }, guard: ["edition", 1] },
];

describe("untouchedEditionOne (the page's rule)", () => {
  it("a row never begun moves, edition null reads as 1", () => {
    expect(untouchedEditionOne(fresh, true)).toBe(true);
    expect(untouchedEditionOne({ ...fresh, edition: null }, true)).toBe(true);
  });
  it("nothing moves with the switch off", () => {
    expect(untouchedEditionOne(fresh, false)).toBe(false);
  });
  for (const h of HAS) {
    it(`stays on the nine modules with ${h.what}`, () => {
      expect(untouchedEditionOne({ ...fresh, ...h.state }, true)).toBe(false);
    });
  }
});

describe("upgradeGuard (the database's rule)", () => {
  const g = upgradeGuard("e1") as Record<string, unknown>;
  it("is this one row, on AI Fluent", () => {
    expect(g.id).toBe("e1");
    expect(g.product).toEqual({ slug: "ai-fluent" });
  });
  for (const h of HAS) {
    it(`refuses a row with ${h.what}`, () => {
      expect(g[h.guard[0]]).toEqual(h.guard[1]);
    });
  }
  it("checks nothing else, so the page's rule and the guard cannot drift apart", () => {
    expect(Object.keys(g).sort()).toEqual(["id", "product", ...new Set(HAS.map((h) => h.guard[0]))].sort());
  });
});

describe("upgradeUntouchedFluent", () => {
  beforeEach(() => db.enrolment.updateMany.mockReset());

  it("one guarded update to edition 2; true only when the row moved", async () => {
    db.enrolment.updateMany.mockResolvedValueOnce({ count: 1 });
    expect(await upgradeUntouchedFluent("e1", { completedAt: null, modules: [] }, true)).toBe(true);
    expect(db.enrolment.updateMany).toHaveBeenCalledTimes(1);
    expect(db.enrolment.updateMany).toHaveBeenCalledWith({ where: upgradeGuard("e1"), data: { edition: 2 } });
  });

  it("false when the guard matches nothing (begun, or already moved)", async () => {
    db.enrolment.updateMany.mockResolvedValueOnce({ count: 0 });
    expect(await upgradeUntouchedFluent("e1", undefined, true)).toBe(false);
  });

  it("does not even ask the database for a learner plainly under way", async () => {
    expect(await upgradeUntouchedFluent("e1", { completedAt: null, modules: [{ module: 1 }] }, true)).toBe(false);
    expect(await upgradeUntouchedFluent("e1", { completedAt: new Date(), modules: [] }, true)).toBe(false);
    expect(db.enrolment.updateMany).not.toHaveBeenCalled();
  });

  it("never runs with the switch off", async () => {
    expect(await upgradeUntouchedFluent("e1", { completedAt: null, modules: [] }, false)).toBe(false);
    expect(db.enrolment.updateMany).not.toHaveBeenCalled();
  });
});
