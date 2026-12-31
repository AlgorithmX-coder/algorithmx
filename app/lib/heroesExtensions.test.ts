import { beforeEach, describe, expect, it, vi } from "vitest";

/* A finished Cyber Heroes week extension is kept under its OWN course key,
 * so it can never be read as week progress (stars, badges, stickers, unlocks,
 * progress numbers), and a staff view only ever sees rows where the pupil's
 * account and profile belong together.
 *
 * The mocked database has ONLY courseUnitCompletion: if finishing an
 * extension ever touched Progress, XP or any reward table, these tests would
 * throw. */

const m = vi.hoisted(() => ({
  upserts: [] as {
    where: { userId_course_learner_unit: { userId: string; course: string; unit: number; learner: string } };
    create: { course: string };
  }[],
  rows: [] as { userId: string; learner: string; unit: number; completedAt: Date; course: string }[],
  saves: [] as { userId: string; course: string; unit: string; updatedAt: Date }[],
  findArgs: [] as unknown[],
  session: null as null | { user: { id: string } },
  child: null as null | string,
  days: [] as unknown[],
  fail: false,
}));

/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    courseUnitCompletion: {
      upsert: vi.fn(async (args: (typeof m.upserts)[number]) => {
        if (m.fail) throw new Error("db down");
        m.upserts.push(args);
        return {};
      }),
      findMany: vi.fn(async (args: { where: { course: string } }) => {
        m.findArgs.push(args);
        return m.rows.filter((r) => r.course === args.where.course);
      }),
      findUnique: vi.fn(
        async (args: { where: { userId_course_learner_unit: { userId: string; course: string; learner: string; unit: number } } }) => {
          const k = args.where.userId_course_learner_unit;
          m.findArgs.push(args);
          return m.rows.find((r) => r.userId === k.userId && r.course === k.course && r.learner === k.learner && r.unit === k.unit) ?? null;
        },
      ),
    },
    // Read only: the saved place in a Power-Up (never a reward table).
    resumePoint: {
      findUnique: vi.fn(async (args: { where: { userId_course_unit: { userId: string; course: string; unit: string } } }) => {
        const k = args.where.userId_course_unit;
        return m.saves.find((r) => r.userId === k.userId && r.course === k.course && r.unit === k.unit) ?? null;
      }),
    },
  },
}));
vi.mock("@/app/lib/courseCompletion", () => ({ learnerOn: vi.fn(async () => m.child ?? "") }));
vi.mock("@/app/lib/progressService", () => ({ resolveActiveChildProfileId: vi.fn(async () => m.child) }));
vi.mock("@/app/lib/learningDays", () => ({
  recordLearningDay: vi.fn(async (...a: unknown[]) => (m.days.push(a), true)),
}));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));

import {
  HEROES_EXT_COURSE,
  heroesExtensionFinishAndSave,
  heroesExtensionsDoneByPupil,
  heroesExtensionsDoneFor,
  recordHeroesExtensionDone,
} from "./heroesExtensions";
import { finishHeroesExtension } from "./heroesExtension.actions";
import { UNIT_COURSES } from "./unitCourses";

beforeEach(() => {
  m.upserts = [];
  m.rows = [];
  m.saves = [];
  m.findArgs = [];
  m.session = null;
  m.child = null;
  m.days = [];
  m.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the extension's own key", () => {
  it("is not a course anything counts", () => {
    expect(HEROES_EXT_COURSE).toBe("heroes-ext");
    expect(Object.keys(UNIT_COURSES)).not.toContain(HEROES_EXT_COURSE);
  });

  it("records under heroes-ext with the week and the learner", async () => {
    await recordHeroesExtensionDone("u1", 1, "kid1");
    expect(m.upserts).toHaveLength(1);
    expect(m.upserts[0].where.userId_course_learner_unit).toEqual({
      userId: "u1",
      course: "heroes-ext",
      learner: "kid1",
      unit: 1,
    });
    expect(m.upserts[0].create.course).toBe("heroes-ext");
  });

  it("refuses a week with no extension", async () => {
    await expect(recordHeroesExtensionDone("u1", 99, "")).rejects.toThrow();
    await expect(recordHeroesExtensionDone("u1", 1.5, "")).rejects.toThrow();
    expect(m.upserts).toHaveLength(0);
  });

  it("reads back only the active child's rows", async () => {
    m.child = "kid1";
    m.rows = [{ userId: "u1", learner: "kid1", unit: 1, completedAt: new Date(), course: "heroes-ext" }];
    expect([...(await heroesExtensionsDoneFor("u1"))]).toEqual([1]);
    expect(m.findArgs[0]).toMatchObject({ where: { userId: "u1", course: "heroes-ext", learner: "kid1" } });
  });

  it("reads nothing for no account", async () => {
    expect((await heroesExtensionsDoneFor("")).size).toBe(0);
    expect(m.findArgs).toHaveLength(0);
  });
});

describe("finish and save times (a finished Power-Up beats a left-over save)", () => {
  it("reads the active child's first finish and the account's saved place for that week", async () => {
    m.child = "kid1";
    const finishedAt = new Date("2026-12-29T10:00:02Z");
    const savedAt = new Date("2026-12-29T10:00:00Z");
    m.rows = [
      { userId: "u1", learner: "kid1", unit: 2, completedAt: finishedAt, course: "heroes-ext" },
      { userId: "u1", learner: "kid2", unit: 2, completedAt: new Date("2027-01-01T00:00:00Z"), course: "heroes-ext" },
    ];
    m.saves = [
      { userId: "u1", course: "heroes-ext", unit: "ext-2", updatedAt: savedAt },
      { userId: "u1", course: "heroes-ext", unit: "ext-3", updatedAt: new Date("2027-01-01T00:00:00Z") },
    ];
    expect(await heroesExtensionFinishAndSave("u1", 2)).toEqual({ finishedAt, savedAt });
  });

  it("gives nulls when never finished or never saved, and reads nothing for no account", async () => {
    m.child = "kid1";
    expect(await heroesExtensionFinishAndSave("u1", 2)).toEqual({ finishedAt: null, savedAt: null });
    m.findArgs = [];
    expect(await heroesExtensionFinishAndSave("", 2)).toEqual({ finishedAt: null, savedAt: null });
    expect(m.findArgs).toHaveLength(0);
  });
});

describe("staff view", () => {
  it("keeps a row only where the account and the profile belong together", async () => {
    const at = new Date("2026-12-26T10:00:00Z");
    m.rows = [
      { userId: "uA", learner: "pA", unit: 1, completedAt: at, course: "heroes-ext" },
      { userId: "uB", learner: "pA", unit: 1, completedAt: at, course: "heroes-ext" },
      { userId: "uB", learner: "pB", unit: 1, completedAt: at, course: "ops-ext" },
    ];
    const got = await heroesExtensionsDoneByPupil([
      { childProfileId: "pA", userId: "uA" },
      { childProfileId: "pB", userId: "uB" },
    ]);
    expect(got.get("pA")).toEqual([{ unit: 1, completedAt: at }]);
    expect(got.has("pB")).toBe(false);
  });

  it("asks nothing for an empty class", async () => {
    expect((await heroesExtensionsDoneByPupil([])).size).toBe(0);
    expect(m.findArgs).toHaveLength(0);
  });
});

describe("finishHeroesExtension", () => {
  it("needs a signed-in account", async () => {
    expect(await finishHeroesExtension(1)).toEqual({ ok: false, reason: "unauthenticated" });
  });

  it("refuses a week with no extension", async () => {
    m.session = { user: { id: "u1" } };
    expect(await finishHeroesExtension(99)).toEqual({ ok: false, reason: "invalid" });
    expect(m.upserts).toHaveLength(0);
  });

  it("records the extension for the session's child and counts the streak week, nothing else", async () => {
    m.session = { user: { id: "u1" } };
    m.child = "kid1";
    expect(await finishHeroesExtension(1)).toEqual({ ok: true });
    expect(m.upserts).toHaveLength(1);
    expect(m.upserts[0].where.userId_course_learner_unit).toMatchObject({ course: "heroes-ext", learner: "kid1", unit: 1 });
    expect(m.days).toEqual([["u1", "heroes", "kid1"]]);
  });

  it("is safe to finish twice (the first finish date stays)", async () => {
    m.session = { user: { id: "u1" } };
    m.child = "kid1";
    await finishHeroesExtension(1);
    await finishHeroesExtension(1);
    for (const u of m.upserts) expect(u).toMatchObject({ update: {} });
  });

  it("says so when it could not be saved", async () => {
    m.session = { user: { id: "u1" } };
    m.fail = true;
    expect(await finishHeroesExtension(1)).toEqual({ ok: false, reason: "error" });
  });
});
