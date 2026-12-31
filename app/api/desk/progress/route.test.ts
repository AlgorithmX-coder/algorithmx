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
  rpFindMany: vi.fn(),
  rpDeleteMany: vi.fn(),
  executeRaw: vi.fn(),
}));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    deskProgress: { deleteMany: m.deleteMany, create: m.create, upsert: m.upsert, findMany: m.findMany },
    resumePoint: { findMany: m.rpFindMany, deleteMany: m.rpDeleteMany },
    $transaction: m.transaction,
    $executeRaw: m.executeRaw,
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
    m.rpDeleteMany.mockImplementation((a: unknown) => ({ op: "rpDeleteMany", a }));
    m.executeRaw.mockImplementation((strings: TemplateStringsArray, ...values: unknown[]) => ({ op: "sql", sql: strings.join("?"), values }));
    m.rpFindMany.mockResolvedValue([]);
    m.findMany.mockResolvedValue([]);
    m.transaction.mockResolvedValue([]);
  });

  it("DELETE signed out: refused, nothing touched", async () => {
    m.session = null;
    const res = await DELETE();
    expect(res.status).toBe(401);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("DELETE: in one transaction forgets only this user's rows and places, and leaves one reset marker", async () => {
    const res = await DELETE();
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; reset: string };
    expect(body.ok).toBe(true);
    expect(body.reset).toMatch(/^reset:[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3}Z$/);
    expect(m.transaction).toHaveBeenCalledTimes(1);
    expect(m.transaction.mock.calls[0][0]).toEqual([
      { op: "deleteMany", a: { where: { userId: "u1" } } },
      { op: "rpDeleteMany", a: { where: { userId: "u1", course: "desk-ready" } } },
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
    expect(await (await GET()).json()).toEqual({ done: ["reset:2026-12-06T10:30:00.000Z", "m3t1"], positions: {}, last: null, signedIn: true });
  });

  it("GET hands down the place in each module and the module last in", async () => {
    m.rpFindMany.mockResolvedValue([
      { unit: "m3", state: { __rp: 1, at: 1000, s: { beat: 7, reached: 9 } } },
      { unit: "last", state: { __rp: 1, at: 2000, s: { id: "m3" } } },
      { unit: "m99", state: { __rp: 1, at: 1, s: { beat: 1, reached: 1 } } },
      { unit: "m4", state: { __rp: 1, at: 1, s: { beat: "x" } } },
    ]);
    const body = await (await GET()).json();
    expect(body.positions).toEqual({ m3: { beat: 7, reached: 9, at: 1000 } });
    expect(body.last).toEqual({ id: "m3", at: 2000 });
    expect(m.rpFindMany.mock.calls[0][0]).toMatchObject({ where: { userId: "u1", course: "desk-ready" } });
  });

  it("GET when the places cannot be read: leaves them out, so the browser keeps its own", async () => {
    m.rpFindMany.mockRejectedValue(new Error("down"));
    const body = await (await GET()).json();
    expect(body).toEqual({ done: [], signedIn: true });
  });

  it("GET signed out: nothing, so the browser uses its own copy", async () => {
    m.session = null;
    expect(await (await GET()).json()).toEqual({ done: [], positions: {}, last: null, signedIn: false });
  });

  const postBody = (body: unknown) => POST(new Request("http://x/api/desk/progress", { method: "POST", body: JSON.stringify(body) }) as never);

  it("POST saves places and the module last in, for this user only, in one transaction", async () => {
    const res = await postBody({ positions: [{ mod: "m2", beat: 5, reached: 8, at: 1000 }], last: { id: "m2", at: 1000 } });
    expect(res.status).toBe(200);
    expect(m.transaction).toHaveBeenCalledTimes(1);
    const writes = m.transaction.mock.calls[0][0] as { sql: string; values: unknown[] }[];
    expect(writes).toHaveLength(2);
    expect(writes[0].values).toContain("u1");
    expect(writes[0].values).toContain("m2");
    expect(writes[0].sql).toContain("GREATEST");
    expect(writes[1].values).toContain("last");
  });

  it("POST refuses a place that is not a module or not a beat", async () => {
    expect((await postBody({ positions: [{ mod: "m14", beat: 1, reached: 1, at: 1 }] })).status).toBe(400);
    expect((await postBody({ positions: [{ mod: "m1", beat: -1, reached: 1, at: 1 }] })).status).toBe(400);
    expect((await postBody({ positions: [{ mod: "m1", beat: 1.5, reached: 1, at: 1 }] })).status).toBe(400);
    expect((await postBody({ last: { id: "final", at: 1 } })).status).toBe(400);
    expect((await postBody({})).status).toBe(400);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("POST signed out: refused, nothing stored", async () => {
    m.session = null;
    expect((await postBody({ last: { id: "m1", at: 1 } })).status).toBe(401);
    expect(m.transaction).not.toHaveBeenCalled();
  });

  it("POST when the database fails: 503, so the browser tries again", async () => {
    m.transaction.mockRejectedValue(new Error("down"));
    const res = await postBody({ ids: ["m1done"], positions: [{ mod: "m1", beat: 3, reached: 3, at: 1 }] });
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false });
  });
});
