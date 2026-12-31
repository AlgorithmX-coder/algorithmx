import { beforeEach, describe, expect, it, vi } from "vitest";

/* The learner's AI Fluent notes: signed in only, every query names the
 * signed-in learner, plain text, capped in size and number. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  enrolment: vi.fn(),
  findMany: vi.fn(),
  findFirst: vi.fn(),
  count: vi.fn(),
  create: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    enrolment: { findFirst: m.enrolment },
    fluentNote: { findMany: m.findMany, findFirst: m.findFirst, count: m.count, create: m.create, updateMany: m.updateMany, deleteMany: m.deleteMany },
  },
}));

import { DELETE, GET, PATCH, POST } from "./route";
import { MAX_NOTE_BODY, MAX_NOTES } from "@/app/ai-fluent/notes/notes";

const at = new Date("2026-12-14T10:00:00Z");
const row = (over: Record<string, unknown> = {}) => ({ id: "n1", module: 4, title: null, body: "Lead with the decisions.", source: "typed", createdAt: at, updatedAt: at, ...over });
const req = (method: string, body?: unknown) =>
  new Request("http://x/api/ai-fluent/notes", { method, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) }) as never;

const writes = () => [m.create, m.updateMany, m.deleteMany];

beforeEach(() => {
  vi.clearAllMocks();
  m.session = { user: { id: "u1" } };
  m.enrolment.mockResolvedValue({ id: "e1" });
  m.findMany.mockResolvedValue([row()]);
  m.findFirst.mockResolvedValue(row());
  m.count.mockResolvedValue(0);
  m.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => row({ ...data, id: "n2" }));
  m.updateMany.mockResolvedValue({ count: 1 });
  m.deleteMany.mockResolvedValue({ count: 1 });
});

describe("signed out", () => {
  it.each([
    ["GET", () => GET(req("GET"))],
    ["POST", () => POST(req("POST", { body: "x" }))],
    ["PATCH", () => PATCH(req("PATCH", { id: "n1", body: "x" }))],
    ["DELETE", () => DELETE(req("DELETE", { id: "n1" }))],
  ])("%s is refused and touches nothing", async (_, call) => {
    m.session = null;
    const res = await call();
    expect(res.status).toBe(401);
    expect(m.findMany).not.toHaveBeenCalled();
    for (const w of writes()) expect(w).not.toHaveBeenCalled();
  });
});

describe("reading", () => {
  it("lists only the signed-in learner's notes on their own AI Fluent enrolment, newest first", async () => {
    const res = await GET(req("GET"));
    expect(res.status).toBe(200);
    expect(m.enrolment).toHaveBeenCalledWith({ where: { userId: "u1", product: { slug: "ai-fluent" } }, select: { id: true } });
    expect(m.findMany.mock.calls[0][0]).toMatchObject({ where: { userId: "u1", enrolmentId: "e1" }, orderBy: { createdAt: "desc" }, take: MAX_NOTES });
    const { notes } = await res.json();
    expect(notes).toEqual([{ id: "n1", module: 4, title: null, body: "Lead with the decisions.", source: "typed", createdAt: at.toISOString(), updatedAt: at.toISOString() }]);
  });

  it("no AI Fluent enrolment: refused", async () => {
    m.enrolment.mockResolvedValue(null);
    expect((await GET(req("GET"))).status).toBe(403);
    expect(m.findMany).not.toHaveBeenCalled();
  });
});

describe("saving", () => {
  it("saves on the learner's own account and enrolment, whatever the body names", async () => {
    m.findFirst.mockResolvedValue(null);
    const res = await POST(req("POST", { body: "  Decisions first.  ", title: "Module 4 After", module: 4, source: "card", userId: "u2", enrolmentId: "e-of-u2" }));
    expect(res.status).toBe(200);
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.create.mock.calls[0][0].data).toEqual({ userId: "u1", enrolmentId: "e1", module: 4, title: "Module 4 After", body: "Decisions first.", source: "card" });
  });

  it("a typed note by default", async () => {
    await POST(req("POST", { body: "My own words" }));
    expect(m.create.mock.calls[0][0].data).toMatchObject({ source: "typed", module: null, title: null });
  });

  it("keeps the words and drops control characters", async () => {
    await POST(req("POST", { body: "<b>bold</b>\u0000 line one\r\nline two" }));
    expect(m.create.mock.calls[0][0].data.body).toBe("<b>bold</b> line one\nline two");
  });

  it.each([
    ["empty", { body: "" }],
    ["only spaces", { body: "   \n " }],
    ["too long", { body: "x".repeat(MAX_NOTE_BODY + 1) }],
    ["title too long", { body: "ok", title: "t".repeat(201) }],
    ["not text", { body: 42 }],
    ["bad module", { body: "ok", module: 12 }],
    ["bad source", { body: "ok", source: "html" }],
  ])("rejects %s", async (_, body) => {
    const res = await POST(req("POST", body));
    expect(res.status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });

  it("accepts a note of exactly the most characters", async () => {
    expect((await POST(req("POST", { body: "x".repeat(MAX_NOTE_BODY) }))).status).toBe(200);
  });

  it("rejects a body that is not JSON", async () => {
    expect((await POST(req("POST", "not json"))).status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });

  it(`stops at ${MAX_NOTES} notes per learner, counted on the learner`, async () => {
    m.count.mockResolvedValue(MAX_NOTES);
    const res = await POST(req("POST", { body: "one more" }));
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/Delete one to save another/);
    expect(m.count).toHaveBeenCalledWith({ where: { userId: "u1" } });
    expect(m.create).not.toHaveBeenCalled();
  });

  it("a key card already saved is not saved twice: the note there comes back", async () => {
    m.findFirst.mockResolvedValue(row({ id: "n1", title: "Four ways to iterate", module: 3, source: "card" }));
    const res = await POST(req("POST", { body: "The card", title: "Four ways to iterate", module: 3, source: "card" }));
    expect(res.status).toBe(200);
    const out = await res.json();
    expect(out.existing).toBe(true);
    expect(out.note.id).toBe("n1");
    expect(m.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1", enrolmentId: "e1", source: "card", module: 3, title: "Four ways to iterate" } }));
    expect(m.create).not.toHaveBeenCalled();
  });

  it("a key card already saved comes back even at the cap", async () => {
    m.findFirst.mockResolvedValue(row({ source: "card", title: "Four ways to iterate", module: 3 }));
    m.count.mockResolvedValue(MAX_NOTES);
    expect((await POST(req("POST", { body: "The card", title: "Four ways to iterate", module: 3, source: "card" }))).status).toBe(200);
  });

  it("typed notes are never matched: the same words can be written twice", async () => {
    await POST(req("POST", { body: "Same words", title: "Same title", module: 3 }));
    expect(m.findFirst).not.toHaveBeenCalled();
    expect(m.create).toHaveBeenCalledTimes(1);
  });

  it("no AI Fluent enrolment: refused", async () => {
    m.enrolment.mockResolvedValue(null);
    expect((await POST(req("POST", { body: "x" }))).status).toBe(403);
    expect(m.create).not.toHaveBeenCalled();
  });
});

describe("editing and deleting", () => {
  it("edits only a note the learner owns", async () => {
    m.findFirst.mockResolvedValue({ ...row(), enrolment: { product: { slug: "ai-fluent" } } });
    const res = await PATCH(req("PATCH", { id: "n1", body: "Changed", userId: "u2" }));
    expect(res.status).toBe(200);
    expect(m.updateMany).toHaveBeenCalledWith({ where: { id: "n1", userId: "u1" }, data: { body: "Changed" } });
    expect(m.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "n1", userId: "u1" } }));
  });

  it("another learner's note: not found, and nothing written", async () => {
    m.findFirst.mockResolvedValue(null);
    const res = await PATCH(req("PATCH", { id: "note-of-u2", body: "Hijack" }));
    expect(res.status).toBe(404);
    expect(m.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "note-of-u2", userId: "u1" } }));
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("an edit is held to the same rules", async () => {
    expect((await PATCH(req("PATCH", { id: "n1", body: "x".repeat(MAX_NOTE_BODY + 1) }))).status).toBe(400);
    expect((await PATCH(req("PATCH", { id: "n1", body: " " }))).status).toBe(400);
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("deletes only a note the learner owns", async () => {
    const res = await DELETE(req("DELETE", { id: "n1" }));
    expect(res.status).toBe(200);
    expect(m.deleteMany).toHaveBeenCalledWith({ where: { id: "n1", userId: "u1" } });
  });

  it("another learner's note: not found, nothing deleted", async () => {
    m.deleteMany.mockResolvedValue({ count: 0 });
    const res = await DELETE(req("DELETE", { id: "note-of-u2" }));
    expect(res.status).toBe(404);
    expect(m.deleteMany).toHaveBeenCalledWith({ where: { id: "note-of-u2", userId: "u1" } });
  });

  it("rejects a delete without an id", async () => {
    expect((await DELETE(req("DELETE", {}))).status).toBe(400);
    expect(m.deleteMany).not.toHaveBeenCalled();
  });
});

/* UAT 12-22: Cyber Awareness has notes too, on its own enrolment. */
describe("Cyber Awareness notes (?course=cyber-awareness)", () => {
  const caReq = (method: string, body?: unknown, course = "cyber-awareness") =>
    new Request(`http://x/api/ai-fluent/notes?course=${course}`, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }) as never;

  it("lists the learner's notes on their Cyber Awareness enrolment only", async () => {
    m.enrolment.mockResolvedValue({ id: "e-ca" });
    const res = await GET(caReq("GET"));
    expect(res.status).toBe(200);
    expect(m.enrolment).toHaveBeenCalledWith({ where: { userId: "u1", product: { slug: "cyber-awareness" } }, select: { id: true } });
    expect(m.findMany.mock.calls[0][0]).toMatchObject({ where: { userId: "u1", enrolmentId: "e-ca" } });
  });

  it("saves a Learn screen on the Cyber Awareness enrolment, for one of its eight modules", async () => {
    m.enrolment.mockResolvedValue({ id: "e-ca" });
    m.findFirst.mockResolvedValue(null);
    const res = await POST(caReq("POST", { body: "Read the whole name and address.", title: "Sending and sharing safely", module: 5, source: "card" }));
    expect(res.status).toBe(200);
    expect(m.enrolment).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1", product: { slug: "cyber-awareness" } } }));
    expect(m.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1", enrolmentId: "e-ca", source: "card", module: 5, title: "Sending and sharing safely" } }));
    expect(m.create.mock.calls[0][0].data).toEqual({ userId: "u1", enrolmentId: "e-ca", module: 5, title: "Sending and sharing safely", body: "Read the whole name and address.", source: "card" });
  });

  it("a module the course does not have is refused", async () => {
    m.enrolment.mockResolvedValue({ id: "e-ca" });
    expect((await POST(caReq("POST", { body: "ok", module: 9 }))).status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });

  it("no Cyber Awareness enrolment: refused", async () => {
    m.enrolment.mockResolvedValue(null);
    expect((await GET(caReq("GET"))).status).toBe(403);
    expect((await POST(caReq("POST", { body: "x" }))).status).toBe(403);
    expect(m.findMany).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });

  it("a course without notes is refused, and nothing is read or written", async () => {
    expect((await GET(caReq("GET", undefined, "ai-cleared"))).status).toBe(400);
    expect((await POST(caReq("POST", { body: "x" }, "ai-cleared"))).status).toBe(400);
    expect(m.enrolment).not.toHaveBeenCalled();
    expect(m.findMany).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });

  it("AI Fluent is unchanged: no course named reads AI Fluent's", async () => {
    await GET(req("GET"));
    expect(m.enrolment).toHaveBeenCalledWith({ where: { userId: "u1", product: { slug: "ai-fluent" } }, select: { id: true } });
  });
});
