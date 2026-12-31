import { beforeEach, describe, expect, it, vi } from "vitest";

/* /api/pro/progress: a repeated "topic done" is harmless, a failure is
 * reported as one (so the client tries again), and a failed read is never
 * passed off as "nothing finished". */

const m = vi.hoisted(() => ({
  userId: "user-1" as string | null,
  rows: [] as { userId: string; moduleId: string; topicId: string; completedAt: Date }[],
  broken: false,
}));

/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({
  auth: async () => (m.userId ? { user: { id: m.userId } } : null),
}));

vi.mock("@/app/lib/prisma", () => {
  const proProgress = {
    findMany: async ({ where }: { where: { userId: string } }) => {
      if (m.broken) throw new Error("db down");
      return m.rows.filter((r) => r.userId === where.userId).map((r) => ({ topicId: r.topicId }));
    },
    upsert: ({ where, create }: { where: { userId_topicId: { userId: string; topicId: string } }; create: { userId: string; moduleId: string; topicId: string } }) => async () => {
      const k = where.userId_topicId;
      if (!m.rows.some((r) => r.userId === k.userId && r.topicId === k.topicId)) m.rows.push({ ...create, completedAt: new Date(m.rows.length) });
    },
    deleteMany: async () => ({ count: 0 }),
  };
  return {
    prisma: {
      proProgress,
      $transaction: async (ops: (() => Promise<void>)[]) => {
        if (m.broken) throw new Error("db down");
        for (const op of ops) await op();
      },
    },
  };
});

import { GET, POST } from "./route";
import { NextRequest } from "next/server";

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/pro/progress", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }));

describe("/api/pro/progress", () => {
  beforeEach(() => {
    m.userId = "user-1";
    m.rows = [];
    m.broken = false;
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("records a finished topic once, however many times it is sent", async () => {
    const a = await post({ moduleId: "module-04", topicIds: ["m4t1"] });
    const b = await post({ moduleId: "module-04", topicIds: ["m4t1"] });
    const c = await post({ moduleId: "module-04", topicIds: ["m4t1", "m4t1"] });
    for (const r of [a, b, c]) expect(r.status).toBe(200);
    expect(m.rows.map((r) => r.topicId)).toEqual(["m4t1"]);
    expect(m.rows[0].completedAt.getTime()).toBe(0); // the first finish date is kept
    const read = await (await GET()).json();
    expect(read.done).toEqual(["m4t1"]);
  });

  it("answers 500 when the topic could not be saved, so the client tries again", async () => {
    m.broken = true;
    const r = await post({ moduleId: "module-04", topicIds: ["m4t2"] });
    expect(r.status).toBe(500);
    expect((await r.json()).ok).toBe(false);
  });

  it("answers 500 when finished topics could not be read, never an empty list", async () => {
    m.rows.push({ userId: "user-1", moduleId: "module-04", topicId: "m4t1", completedAt: new Date() });
    m.broken = true;
    const r = await GET();
    expect(r.status).toBe(500);
    expect((await r.json()).done).toBeNull();
  });

  it("names the account with the same opaque tag on every call, different per account", async () => {
    const one = (await (await GET()).json()).account;
    const two = (await (await post({ moduleId: "module-04", topicIds: ["m4t1"] })).json()).account;
    expect(one).toMatch(/^[0-9a-f]{16}$/);
    expect(two).toBe(one);
    expect(one).not.toContain("user-1");
    m.userId = "user-2";
    expect((await (await GET()).json()).account).not.toBe(one);
  });

  it("refuses a signed-out save and bad input without retrying codes", async () => {
    expect((await post({ moduleId: "", topicIds: [] })).status).toBe(400);
    m.userId = null;
    expect((await post({ moduleId: "module-04", topicIds: ["m4t1"] })).status).toBe(401);
  });
});
