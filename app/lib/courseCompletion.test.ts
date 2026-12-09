import { beforeEach, describe, expect, it, vi } from "vitest";

/* Recording a finished Explorers case or Ops module on the server: only a
 * real unit of a real course, against the account and its learner, and
 * never an error that could break the lesson. */

const m = vi.hoisted(() => ({ upserts: [] as unknown[], fail: false, child: null as null | { id: string } }));

vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    courseUnitCompletion: {
      upsert: vi.fn(async (args: unknown) => {
        if (m.fail) throw new Error("db down");
        m.upserts.push(args);
        return {};
      }),
    },
    childProfile: { findFirst: vi.fn(async () => m.child) },
  },
}));

import { learnerOn, recordUnitDone } from "./courseCompletion";

describe("courseCompletion", () => {
  beforeEach(() => {
    m.upserts = [];
    m.fail = false;
    m.child = null;
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("records a unit against the account and its learner, keeping the first finish", async () => {
    expect(await recordUnitDone("u1", "ops", 7, "kid")).toBe(true);
    expect(m.upserts).toEqual([
      {
        where: { userId_course_learner_unit: { userId: "u1", course: "ops", learner: "kid", unit: 7 } },
        update: {},
        create: { userId: "u1", course: "ops", learner: "kid", unit: 7 },
      },
    ]);
  });

  it("refuses units that are not in the course", async () => {
    for (const unit of [0, 21, 2.5, -1, Number.NaN]) expect(await recordUnitDone("u1", "explorers", unit, "")).toBe(false);
    expect(await recordUnitDone("", "explorers", 3, "")).toBe(false);
    expect(m.upserts).toHaveLength(0);
  });

  it("a database fault is false, never a throw", async () => {
    m.fail = true;
    await expect(recordUnitDone("u1", "explorers", 3, "")).resolves.toBe(false);
  });

  it("the learner is the active child profile, or the account holder", async () => {
    expect(await learnerOn("u1")).toBe("");
    m.child = { id: "kid" };
    expect(await learnerOn("u1")).toBe("kid");
  });
});
