import { beforeEach, describe, expect, it, vi } from "vitest";

/* Saving the learner's AI tool on their AI Fluent enrolment: only the four
 * tools, only for the signed-in learner, only on AI Fluent. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  updateMany: vi.fn(),
}));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/prisma", () => ({ prisma: { enrolment: { updateMany: m.updateMany } } }));
vi.mock("@/app/lib/aiCleared", () => ({ AI_FLUENT_SLUG: "ai-fluent" }));

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://x/api/ai-fluent/tool", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }) as never);

describe("/api/ai-fluent/tool", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.session = { user: { id: "u1" } };
    m.updateMany.mockResolvedValue({ count: 1 });
  });

  it("signed out: refused, nothing saved", async () => {
    m.session = null;
    const res = await post({ tool: "chatgpt" });
    expect(res.status).toBe(401);
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it.each([["notatool"], ["ChatGPT"], [""], [null], [3], [["gemini"]], [{ tool: "gemini" }]])("rejects a bad value: %j", async (tool) => {
    const res = await post({ tool });
    expect(res.status).toBe(400);
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("rejects a body that is not JSON", async () => {
    const res = await post("not json");
    expect(res.status).toBe(400);
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it.each(["copilot", "chatgpt", "claude", "gemini"])("saves %s on the learner's own AI Fluent enrolment", async (tool) => {
    const res = await post({ tool });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, tool });
    expect(m.updateMany).toHaveBeenCalledWith({ where: { userId: "u1", product: { slug: "ai-fluent" } }, data: { tool } });
  });

  it("never touches another learner's enrolment, whatever the body names", async () => {
    await post({ tool: "gemini", userId: "u2", enrolmentId: "e-of-u2", course: "ai-cleared" });
    expect(m.updateMany).toHaveBeenCalledTimes(1);
    const arg = m.updateMany.mock.calls[0][0] as { where: unknown; data: unknown };
    expect(arg.where).toEqual({ userId: "u1", product: { slug: "ai-fluent" } });
    expect(arg.data).toEqual({ tool: "gemini" });
  });

  it("no AI Fluent enrolment: says so, so the picker carries on without it", async () => {
    m.updateMany.mockResolvedValue({ count: 0 });
    const res = await post({ tool: "claude" });
    expect(res.status).toBe(404);
  });
});
