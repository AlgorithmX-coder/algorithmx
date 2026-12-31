import { beforeEach, describe, expect, it, vi } from "vitest";

/* A finished Cyber Ops Extension is kept under its OWN course key, so it can
 * never be read as a module finish (rank, reputation, the certificate), and
 * a staff view only ever sees rows where the pupil's account and profile
 * belong together. */

const m = vi.hoisted(() => ({
  upserts: [] as { where: { userId_course_learner_unit: { course: string; unit: number; learner: string } }; create: { course: string } }[],
  rows: [] as { userId: string; learner: string; unit: number; completedAt: Date; course: string }[],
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
    },
  },
}));
vi.mock("@/app/lib/courseCompletion", () => ({ learnerOn: vi.fn(async () => m.child ?? "") }));
vi.mock("@/app/lib/progressService", () => ({ resolveActiveChildProfileId: vi.fn(async () => m.child) }));
vi.mock("@/app/lib/learningDays", () => ({ recordLearningDay: vi.fn(async (...a: unknown[]) => (m.days.push(a), true)) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));

import { OPS_EXT_COURSE, extensionsDoneByPupil, extensionsDoneFor, recordExtensionDone } from "./opsExtensions";
import { finishOpsExtension } from "./opsExtension.actions";
import { UNIT_COURSES } from "./unitCourses";

beforeEach(() => {
  m.upserts = [];
  m.rows = [];
  m.findArgs = [];
  m.session = null;
  m.child = null;
  m.days = [];
  m.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the extension's own key", () => {
  it("is not any course the certificate or the portfolio counts", () => {
    expect(OPS_EXT_COURSE).toBe("ops-ext");
    expect(Object.keys(UNIT_COURSES)).not.toContain(OPS_EXT_COURSE);
  });

  it("records under ops-ext with the learner, never under ops", async () => {
    await recordExtensionDone("u1", 1, "kid1");
    expect(m.upserts).toHaveLength(1);
    expect(m.upserts[0].where.userId_course_learner_unit).toEqual({ userId: "u1", course: "ops-ext", learner: "kid1", unit: 1 });
    expect(m.upserts[0].create.course).toBe("ops-ext");
  });

  it("refuses a module with no extension", async () => {
    await expect(recordExtensionDone("u1", 99, "")).rejects.toThrow();
    expect(m.upserts).toHaveLength(0);
  });

  it("reads back only this learner's extension rows", async () => {
    m.child = "kid1";
    m.rows = [{ userId: "u1", learner: "kid1", unit: 1, completedAt: new Date(), course: "ops-ext" }];
    expect([...(await extensionsDoneFor("u1"))]).toEqual([1]);
    expect(m.findArgs[0]).toMatchObject({ where: { userId: "u1", course: "ops-ext", learner: "kid1" } });
  });
});

describe("staff view", () => {
  it("keeps a row only where the account and the profile belong together", async () => {
    const at = new Date("2026-12-20T10:00:00Z");
    m.rows = [
      { userId: "uA", learner: "pA", unit: 1, completedAt: at, course: "ops-ext" },
      { userId: "uB", learner: "pA", unit: 1, completedAt: at, course: "ops-ext" }, // someone else's account, same profile id
    ];
    const got = await extensionsDoneByPupil([
      { childProfileId: "pA", userId: "uA" },
      { childProfileId: "pB", userId: "uB" },
    ]);
    expect(got.get("pA")).toEqual([{ unit: 1, completedAt: at }]);
    expect(got.has("pB")).toBe(false);
  });

  it("asks nothing for an empty class", async () => {
    expect((await extensionsDoneByPupil([])).size).toBe(0);
    expect(m.findArgs).toHaveLength(0);
  });
});

describe("finishOpsExtension", () => {
  it("needs a signed-in account", async () => {
    expect(await finishOpsExtension(1)).toEqual({ ok: false, reason: "unauthenticated" });
  });
  it("refuses a module with no extension", async () => {
    m.session = { user: { id: "u1" } };
    expect(await finishOpsExtension(99)).toEqual({ ok: false, reason: "invalid" });
  });
  it("records the extension for the session's learner and counts the week", async () => {
    m.session = { user: { id: "u1" } };
    m.child = "kid1";
    expect(await finishOpsExtension(1)).toEqual({ ok: true });
    expect(m.upserts[0].where.userId_course_learner_unit.learner).toBe("kid1");
    expect(m.days).toEqual([["u1", "ops", "kid1"]]);
  });
  it("says so when it could not be saved", async () => {
    m.session = { user: { id: "u1" } };
    m.fail = true;
    expect(await finishOpsExtension(1)).toEqual({ ok: false, reason: "error" });
  });
});
