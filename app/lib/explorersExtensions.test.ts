import { beforeEach, describe, expect, it, vi } from "vitest";

/* A finished Cyber Explorers extension is kept under its OWN course key, so
 * it can never be read as a closed case (the board, XP and rank, the
 * certificate), and a staff view only ever sees rows where the pupil's
 * account and profile belong together. */

const m = vi.hoisted(() => ({
  upserts: [] as { where: { userId_course_learner_unit: { userId: string; course: string; unit: number; learner: string } }; create: { course: string } }[],
  rows: [] as { userId: string; learner: string; unit: number; course: string }[],
  findArgs: [] as unknown[],
  session: null as null | { user: { id: string } },
  child: null as null | string,
  entitled: true,
  fail: false,
}));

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
vi.mock("@/app/lib/progressService", () => ({ resolveActiveChildProfileId: vi.fn(async () => m.child) }));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement: vi.fn(async () => m.entitled) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));

import { EXPLORERS_EXT_COURSE, explorersExtensionsByPupil, explorersExtensionsDone, recordExplorersExtensionDone } from "./explorersExtensions";
import { finishExplorersExtension, loadExplorersExtensions } from "./explorersExtension.actions";
import { UNIT_COURSES } from "./unitCourses";

beforeEach(() => {
  m.upserts = [];
  m.rows = [];
  m.findArgs = [];
  m.session = null;
  m.child = null;
  m.entitled = true;
  m.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("the extension's own key", () => {
  it("is not a course the certificate or the case board counts", () => {
    expect(EXPLORERS_EXT_COURSE).toBe("explorers-ext");
    expect(Object.keys(UNIT_COURSES)).not.toContain(EXPLORERS_EXT_COURSE);
  });

  it("records under explorers-ext with the learner, never under explorers", async () => {
    await recordExplorersExtensionDone("u1", 1, "kid1");
    expect(m.upserts).toHaveLength(1);
    expect(m.upserts[0].where.userId_course_learner_unit).toEqual({ userId: "u1", course: "explorers-ext", learner: "kid1", unit: 1 });
    expect(m.upserts[0].create.course).toBe("explorers-ext");
  });

  it("refuses a case with no extension", async () => {
    await expect(recordExplorersExtensionDone("u1", 99, "")).rejects.toThrow();
    expect(m.upserts).toHaveLength(0);
  });

  it("reads back only this learner's extension rows", async () => {
    m.rows = [
      { userId: "u1", learner: "kid1", unit: 1, course: "explorers-ext" },
      { userId: "u1", learner: "kid1", unit: 1, course: "explorers" },
    ];
    expect(await explorersExtensionsDone("u1", "kid1")).toEqual([1]);
    expect(m.findArgs[0]).toMatchObject({ where: { userId: "u1", course: "explorers-ext", learner: "kid1" } });
  });
});

describe("staff view", () => {
  it("keeps a row only where the account and the profile belong together", async () => {
    m.rows = [
      { userId: "uA", learner: "pA", unit: 1, course: "explorers-ext" },
      { userId: "uB", learner: "pA", unit: 1, course: "explorers-ext" }, // someone else's account, same profile id
    ];
    const got = await explorersExtensionsByPupil([
      { childProfileId: "pA", userId: "uA" },
      { childProfileId: "pB", userId: "uB" },
    ]);
    expect(got.get("pA")).toEqual([1]);
    expect(got.has("pB")).toBe(false);
  });

  it("asks nothing for an empty class", async () => {
    expect((await explorersExtensionsByPupil([])).size).toBe(0);
    expect(m.findArgs).toHaveLength(0);
  });
});

describe("finishExplorersExtension", () => {
  it("needs a signed-in account", async () => {
    expect(await finishExplorersExtension(1)).toEqual({ ok: false, reason: "unauthenticated" });
  });
  it("refuses a case with no extension", async () => {
    m.session = { user: { id: "u1" } };
    expect(await finishExplorersExtension(99)).toEqual({ ok: false, reason: "invalid" });
  });
  it("needs Cyber Explorers on the account", async () => {
    m.session = { user: { id: "u1" } };
    m.entitled = false;
    expect(await finishExplorersExtension(1)).toEqual({ ok: false, reason: "forbidden" });
    expect(m.upserts).toHaveLength(0);
  });
  it("records the extension for the session's learner, and nothing else", async () => {
    m.session = { user: { id: "u1" } };
    m.child = "kid1";
    expect(await finishExplorersExtension(1)).toEqual({ ok: true });
    expect(m.upserts).toHaveLength(1);
    expect(m.upserts[0].where.userId_course_learner_unit).toEqual({ userId: "u1", course: "explorers-ext", learner: "kid1", unit: 1 });
  });
  it("works for an account with no child profile (a family or tester account)", async () => {
    m.session = { user: { id: "u2" } };
    expect(await finishExplorersExtension(1)).toEqual({ ok: true });
    expect(m.upserts[0].where.userId_course_learner_unit.learner).toBe("");
  });
  it("says so when it could not be saved", async () => {
    m.session = { user: { id: "u1" } };
    m.fail = true;
    expect(await finishExplorersExtension(1)).toEqual({ ok: false, reason: "error" });
  });
});

describe("loadExplorersExtensions", () => {
  it("is null when signed out, so the board does not take it for none", async () => {
    expect(await loadExplorersExtensions()).toBeNull();
  });
  it("lists the finished cases for the session's learner", async () => {
    m.session = { user: { id: "u1" } };
    m.child = "kid1";
    m.rows = [{ userId: "u1", learner: "kid1", unit: 1, course: "explorers-ext" }];
    expect(await loadExplorersExtensions()).toEqual([1]);
  });
});
