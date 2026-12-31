import { beforeEach, describe, expect, it, vi } from "vitest";

/* Saving to the playbook from the learner's own work (401): a real detail
 * left in is not saved, and the line says to write the placeholder
 * instead, matched to the kind. Prisma and the enrolment are mocked. */

const m = vi.hoisted(() => ({ count: vi.fn(async () => 0), create: vi.fn(async () => ({ id: "p1" })) }));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => ({ user: { id: "u1" } })) }));
vi.mock("@/app/lib/prisma", () => ({ prisma: { playbookEntry: { count: m.count, create: m.create, deleteMany: vi.fn() } } }));
vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  getEnrolment: vi.fn(async () => ({ id: "e2", edition: 2 })),
}));

import { POST } from "./route";

const save = (module: number, prompt: string) =>
  POST(new Request("http://x/api/ai-fluent/playbook", { method: "POST", body: JSON.stringify({ module, workflow: "My own job", tool: "copilot", prompt }) }) as never);

beforeEach(() => vi.clearAllMocks());

describe("POST /api/ai-fluent/playbook on the learner's own work", () => {
  it("a real detail is not saved, and the line names the placeholder to write instead", async () => {
    const res = await save(401, "Ring the client on 01632 960123 first.");
    expect(res.status).toBe(422);
    const j = (await res.json()) as { error: string };
    expect(j.error).toBe("Not saved: that looks like a phone number. Write [phone number] instead, then save.");
    expect(JSON.stringify(j)).not.toContain("01632");
    expect(m.create).not.toHaveBeenCalled();
  });

  it("the placeholder in its place is saved", async () => {
    const res = await save(401, "Ring the client on [phone number] first.");
    expect(res.status).toBe(200);
    expect(m.create).toHaveBeenCalledTimes(1);
  });
});
