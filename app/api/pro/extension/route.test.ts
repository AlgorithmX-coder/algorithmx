import { beforeEach, describe, expect, it, vi } from "vitest";

/* POST /api/pro/extension records a finished module Extension under its own
 * key (CourseUnitCompletion, course "pro-ext") and never touches ProProgress,
 * so readiness and the certificate cannot move. */

const { auth, hasEntitlement, recordLearningDay, prisma } = vi.hoisted(() => ({
  auth: vi.fn(),
  hasEntitlement: vi.fn(),
  recordLearningDay: vi.fn(),
  prisma: {
    courseUnitCompletion: { upsert: vi.fn(), findMany: vi.fn() },
    proProgress: { upsert: vi.fn(), findMany: vi.fn(), create: vi.fn(), createMany: vi.fn() },
  },
}));
vi.mock("@/app/lib/auth", () => ({ auth }));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement }));
vi.mock("@/app/lib/learningDays", () => ({ recordLearningDay }));
vi.mock("@/app/lib/prisma", () => ({ prisma }));

import { GET, POST } from "./route";

const post = (body: unknown) => POST(new Request("http://x/api/pro/extension", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } }) as never);

beforeEach(() => {
  vi.clearAllMocks();
  auth.mockResolvedValue({ user: { id: "u1" } });
  hasEntitlement.mockResolvedValue(true);
  prisma.courseUnitCompletion.upsert.mockResolvedValue({});
  prisma.courseUnitCompletion.findMany.mockResolvedValue([]);
});

describe("POST /api/pro/extension", () => {
  it("records Module 1's extension as pro-ext, unit 1, on the account holder", async () => {
    const res = await post({ module: 1 });
    expect(res.status).toBe(200);
    expect(prisma.courseUnitCompletion.upsert).toHaveBeenCalledWith({
      where: { userId_course_learner_unit: { userId: "u1", course: "pro-ext", learner: "", unit: 1 } },
      update: {},
      create: { userId: "u1", course: "pro-ext", learner: "", unit: 1 },
    });
    expect(recordLearningDay).toHaveBeenCalledWith("u1", "pro");
  });
  it("never writes a Pro topic, so readiness does not move", async () => {
    await post({ module: 1 });
    expect(prisma.proProgress.upsert).not.toHaveBeenCalled();
    expect(prisma.proProgress.create).not.toHaveBeenCalled();
    expect(prisma.proProgress.createMany).not.toHaveBeenCalled();
  });
  it("refuses a module with no extension, and a bad body", async () => {
    expect((await post({ module: 99 })).status).toBe(400);
    expect((await post({ module: "1" })).status).toBe(400);
    expect((await post(null)).status).toBe(400);
    expect(prisma.courseUnitCompletion.upsert).not.toHaveBeenCalled();
  });
  it("needs a signed-in learner with Cyber Pro", async () => {
    auth.mockResolvedValueOnce(null);
    expect((await post({ module: 1 })).status).toBe(401);
    hasEntitlement.mockResolvedValueOnce(false);
    expect((await post({ module: 1 })).status).toBe(403);
    expect(prisma.courseUnitCompletion.upsert).not.toHaveBeenCalled();
  });
  it("says so when it could not be saved", async () => {
    prisma.courseUnitCompletion.upsert.mockRejectedValueOnce(new Error("down"));
    const res = await post({ module: 1 });
    expect(res.status).toBe(500);
    expect(recordLearningDay).not.toHaveBeenCalled();
  });
});

describe("GET /api/pro/extension", () => {
  it("lists the finished extensions, reading only pro-ext rows", async () => {
    prisma.courseUnitCompletion.findMany.mockResolvedValueOnce([{ unit: 1 }, { unit: 1 }]);
    const res = await GET();
    expect(await res.json()).toEqual({ done: [1] });
    expect(prisma.courseUnitCompletion.findMany).toHaveBeenCalledWith({ where: { userId: "u1", course: "pro-ext" }, select: { unit: true } });
  });
  it("is empty when signed out", async () => {
    auth.mockResolvedValueOnce(null);
    expect(await (await GET()).json()).toEqual({ done: [] });
  });
});
