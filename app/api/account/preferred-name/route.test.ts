import { beforeEach, describe, expect, it, vi } from "vitest";

/* Saving the name a learner is greeted by: only for the signed-in learner,
 * cleaned of markup, length-checked, and empty clears it. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  update: vi.fn(),
}));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/prisma", () => ({ prisma: { user: { update: m.update } } }));

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://x/api/account/preferred-name", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }) as never);

describe("/api/account/preferred-name", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.session = { user: { id: "u1" } };
    m.update.mockImplementation(async ({ data }: { data: { preferredName: string | null } }) => ({ name: "Mrs Jane Smith", email: "jane@example.com", preferredName: data.preferredName }));
  });

  it("signed out: refused, nothing saved", async () => {
    m.session = null;
    const res = await post({ preferredName: "Jane" });
    expect(res.status).toBe(401);
    expect(m.update).not.toHaveBeenCalled();
  });

  it.each([[{}], [{ preferredName: 3 }], [{ preferredName: ["Jane"] }], ["not json"]])("rejects a bad body: %j", async (body) => {
    const res = await post(body);
    expect(res.status).toBe(400);
    expect(m.update).not.toHaveBeenCalled();
  });

  it("rejects a name over 40 characters", async () => {
    const res = await post({ preferredName: "x".repeat(41) });
    expect(res.status).toBe(400);
    expect(m.update).not.toHaveBeenCalled();
  });

  it("saves a cleaned name on the session's own account only", async () => {
    const res = await post({ preferredName: "  <b>Jane</b> ", userId: "u2" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, preferredName: "Jane", calledBy: "Jane" });
    expect(m.update).toHaveBeenCalledTimes(1);
    const arg = m.update.mock.calls[0][0] as { where: unknown; data: unknown };
    expect(arg.where).toEqual({ id: "u1" });
    expect(arg.data).toEqual({ preferredName: "Jane" });
  });

  it("an empty name clears it, and the greeting falls back past the title", async () => {
    const res = await post({ preferredName: "   " });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, preferredName: null, calledBy: "Jane" });
    expect((m.update.mock.calls[0][0] as { data: unknown }).data).toEqual({ preferredName: null });
  });
});
