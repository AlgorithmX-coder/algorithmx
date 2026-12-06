import { beforeEach, describe, expect, it, vi } from "vitest";

/* Desk Ready progress on the account: "Start the whole course again"
 * (DELETE) and the rule that only the server ever writes a reset marker. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  deleteMany: vi.fn(),
  create: vi.fn(),
  upsert: vi.fn(),
  findMany: vi.fn(),
  transaction: vi.fn(),
}));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    deskProgress: { deleteMany: m.deleteMany, create: m.create, upsert: m.upsert, findMany: m.findMany },
    $transaction: m.transaction,
  },
}));

import { DELETE, GET, POST } from "./route";

const post = (ids: unknown) => POST(new Request("http://x/api/desk/progress", { method: "POST", body: JSON.stringify({ ids }) }) as never);

describe("/api/desk/progress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.session = { user: { id: "u1" } };
    m.deleteMany.mockImplementation((a: unknown) => ({ op: "deleteMany", a }));
    m.create.mockImplementation((a: unknown) => ({ op: "create", a }));
    m.upsert.mockImplementation((a: unknown) => ({ op: "upsert", a }));
    m.transaction.mockResolvedValue([]);
  });

  it("DELETE signed out: refused, nothing touched", async () => {
    m.session = null;
    const res = await DELETE();
    expect(res.status).toBe(401);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("DELETE: in one transaction forgets only this user's rows and leaves one reset marker", async () => {
    const res = await DELETE();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; reset: string };
    expect(body.ok).toBe(true);
    expect(body.reset).toMatch(/^reset:[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$/);
    expect(m.transaction).toHaveBeenCalledTimes(1);
    expect(m.transaction.mock.calls[0][0]).toEqual([
      { op: "deleteMany", a: { where: { userId: "u1" } } },
      { op: "create", a: { data: { userId: "u1", itemId: body.reset, moduleId: "reset" } } },
    ]);
  });

  it("DELETE when the database fails: says so, so the browser keeps its progress", async () => {
    m.transaction.mockRejectedValue(new Error("down"));
    const res = await DELETE();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false });
  });

  it("POST refuses a reset marker from a browser", async () => {
    const res = await post(["reset:2026-12-06T10:30:00.000Z"]);
    expect(res.status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("POST still stores finished lessons", async () => {
    const res = await post(["m2t1", "finalj1"]);
    expect(await res.json()).toEqual({ ok: true });
    expect(m.upsert).toHaveBeenCalledTimes(2);
  });

  it("GET hands the marker down with the finished ids, for the browser to read", async () => {
    m.findMany.mockResolvedValue([{ itemId: "reset:2026-12-06T10:30:00.000Z" }, { itemId: "m3t1" }]);
    expect(await (await GET()).json()).toEqual({ done: ["reset:2026-12-06T10:30:00.000Z", "m3t1"], signedIn: true });
  });
});
