import { beforeEach, describe, expect, it, vi } from "vitest";

/* /api/pro/saved: only a signed-in Cyber Pro learner can read or change their
 * saved topics, only real topic ids are taken, the cap holds, a repeat is
 * harmless, and a failed read is never passed off as "none saved". */

const m = vi.hoisted(() => ({
  userId: "user-1" as string | null,
  hasPro: true,
  rows: [] as { userId: string; topicId: string; createdAt: Date }[],
  broken: false,
  tick: 0,
}));

vi.mock("@/app/lib/auth", () => ({
  auth: async () => (m.userId ? { user: { id: m.userId } } : null),
}));
vi.mock("@/app/lib/entitlements", () => ({
  hasEntitlement: async (_u: string, slug: string) => m.hasPro && slug === "cyberstart-pro",
}));

vi.mock("@/app/lib/prisma", () => {
  const proSavedTopic = {
    findMany: async ({ where }: { where: { userId: string } }) => {
      if (m.broken) throw new Error("db down");
      return m.rows
        .filter((r) => r.userId === where.userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map((r) => ({ topicId: r.topicId }));
    },
    createMany: async ({ data }: { data: { userId: string; topicId: string }[] }) => {
      for (const d of data) {
        if (!m.rows.some((r) => r.userId === d.userId && r.topicId === d.topicId)) m.rows.push({ ...d, createdAt: new Date(++m.tick) });
      }
      return { count: data.length };
    },
    deleteMany: async ({ where }: { where: { userId: string; topicId: string } }) => {
      m.rows = m.rows.filter((r) => !(r.userId === where.userId && r.topicId === where.topicId));
      return { count: 1 };
    },
  };
  const prisma = {
    proSavedTopic,
    $transaction: async <T,>(fn: (tx: { proSavedTopic: typeof proSavedTopic }) => Promise<T>) => {
      if (m.broken) throw new Error("db down");
      return fn({ proSavedTopic });
    },
  };
  return { prisma };
});

import { GET, POST } from "./route";
import { NextRequest } from "next/server";
import { SAVEABLE_TOPIC_IDS, SAVED_TOPIC_CAP } from "@/app/pro/learn/savedTopics";

const post = (body: unknown) =>
  POST(new NextRequest("http://localhost/api/pro/saved", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }));

describe("/api/pro/saved", () => {
  beforeEach(() => {
    m.userId = "user-1";
    m.hasPro = true;
    m.rows = [];
    m.broken = false;
    m.tick = 0;
  });

  it("needs a signed-in account holding Cyber Pro", async () => {
    m.userId = null;
    expect((await GET()).status).toBe(401);
    expect((await post({ topicId: "m1t1", saved: true })).status).toBe(401);
    m.userId = "user-1";
    m.hasPro = false;
    expect((await GET()).status).toBe(403);
    expect((await post({ topicId: "m1t1", saved: true })).status).toBe(403);
    expect(m.rows).toHaveLength(0);
  });

  it("saves a topic to the signed-in account, newest first, and a repeat changes nothing", async () => {
    expect(await (await post({ topicId: "m1t1", saved: true })).json()).toEqual({ ok: true, saved: ["m1t1"] });
    expect(await (await post({ topicId: "w1t2", saved: true })).json()).toEqual({ ok: true, saved: ["w1t2", "m1t1"] });
    expect((await post({ topicId: "w1t2", saved: true })).status).toBe(200);
    expect(m.rows).toHaveLength(2);
    expect(m.rows.every((r) => r.userId === "user-1")).toBe(true);
    expect(await (await GET()).json()).toEqual({ saved: ["w1t2", "m1t1"] });
  });

  it("removes a topic, and removing one not saved is fine", async () => {
    await post({ topicId: "m1t1", saved: true });
    expect(await (await post({ topicId: "m1t1", saved: false })).json()).toEqual({ ok: true, saved: [] });
    expect((await post({ topicId: "m1t1", saved: false })).status).toBe(200);
  });

  it("takes only real Cyber Pro topic ids", async () => {
    for (const topicId of ["m18t1", "m1t9", "hello", "", "m1t1".repeat(10)]) {
      expect((await post({ topicId, saved: true })).status).toBe(400);
    }
    expect((await post({ topicId: "m1t1" })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
    expect(m.rows).toHaveLength(0);
  });

  it(`holds the cap of ${SAVED_TOPIC_CAP}`, async () => {
    for (const id of SAVEABLE_TOPIC_IDS.slice(0, SAVED_TOPIC_CAP)) await post({ topicId: id, saved: true });
    const over = await post({ topicId: SAVEABLE_TOPIC_IDS[SAVED_TOPIC_CAP], saved: true });
    expect(over.status).toBe(409);
    expect((await over.json()).error).toMatch(/most you can keep/);
    expect(m.rows).toHaveLength(SAVED_TOPIC_CAP);
    expect((await post({ topicId: SAVEABLE_TOPIC_IDS[0], saved: false })).status).toBe(200);
  });

  it("says so when it could not read or save, rather than claiming none", async () => {
    m.broken = true;
    const r = await GET();
    expect(r.status).toBe(500);
    expect(await r.json()).toEqual({ saved: null });
    expect((await post({ topicId: "m1t1", saved: true })).status).toBe(500);
  });
});
