import { beforeEach, describe, expect, it, vi } from "vitest";

/* Saving who to ask about AI from the Cyber Secured team page. Only an
 * ADMIN or MANAGER of the firm may save them, and only for their own firm:
 * the firm comes from who is signed in, never from what the page sends. */

type Member = { userId: string; orgId: string; role: "ADMIN" | "MANAGER" | "LEARNER" };
const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  members: [] as Member[],
  staff: new Set<string>(),
  upsert: vi.fn(),
  updateMany: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn() }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: vi.fn() }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: vi.fn(async (id: string) => m.staff.has(id)) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    orgMember: {
      findFirst: vi.fn(async ({ where }: { where: { userId: string; role: { in: string[] } } }) => {
        const row = m.members.find((x) => x.userId === where.userId && where.role.in.includes(x.role));
        return row ? { ...row, org: { id: row.orgId, name: row.orgId, profile: null }, user: { name: null, email: `${row.userId}@example.test` } } : null;
      }),
    },
    organisation: {
      findFirst: vi.fn(async ({ where }: { where: { OR: { id?: string; slug?: string }[] } }) => {
        const ref = where.OR[0].id;
        return ref === "org-a" || ref === "org-b" ? { id: ref, name: ref, profile: null } : null;
      }),
    },
    user: { findUnique: vi.fn(async ({ where }: { where: { id: string } }) => ({ name: null, email: `${where.id}@example.test` })) },
    firmAiRules: { upsert: m.upsert, updateMany: m.updateMany, deleteMany: m.deleteMany },
  },
}));

import { PUT } from "./route";

const put = (body: unknown, query = "") =>
  PUT(new Request(`http://x/api/org/ai-rules${query}`, { method: "PUT", body: typeof body === "string" ? body : JSON.stringify(body) }) as never);

const RULES = { askWho: "Priya Nair" };

describe("PUT /api/org/ai-rules", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.members = [
      { userId: "admin-a", orgId: "org-a", role: "ADMIN" },
      { userId: "manager-a", orgId: "org-a", role: "MANAGER" },
      { userId: "member-a", orgId: "org-a", role: "LEARNER" },
      { userId: "admin-b", orgId: "org-b", role: "ADMIN" },
    ];
    m.staff = new Set(["staff-1"]);
    m.session = { user: { id: "admin-a" } };
  });

  it("signed out: refused, nothing saved", async () => {
    m.session = null;
    const res = await put(RULES);
    expect(res.status).toBe(401);
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("the firm's admin saves them for their own firm", async () => {
    const res = await put(RULES);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, rules: RULES });
    expect(m.upsert).toHaveBeenCalledTimes(1);
    const arg = m.upsert.mock.calls[0][0] as { where: { orgId: string }; create: { orgId: string; updatedById: string } };
    expect(arg.where).toEqual({ orgId: "org-a" });
    expect(arg.create.orgId).toBe("org-a");
    expect(arg.create.updatedById).toBe("admin-a");
  });

  it("a manager of the firm may save them too", async () => {
    m.session = { user: { id: "manager-a" } };
    const res = await put(RULES);
    expect(res.status).toBe(200);
    expect((m.upsert.mock.calls[0][0] as { where: { orgId: string } }).where.orgId).toBe("org-a");
  });

  it("a member who is not an admin is refused", async () => {
    m.session = { user: { id: "member-a" } };
    const res = await put(RULES);
    expect(res.status).toBe(403);
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.deleteMany).not.toHaveBeenCalled();
  });

  it("someone with no firm at all is refused", async () => {
    m.session = { user: { id: "stranger" } };
    expect((await put(RULES)).status).toBe(403);
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("another firm's admin can only ever write to their own firm, whatever the body says", async () => {
    m.session = { user: { id: "admin-b" } };
    const res = await put({ ...RULES, orgId: "org-a", org: "org-a" });
    expect(res.status).toBe(200);
    expect((m.upsert.mock.calls[0][0] as { where: { orgId: string } }).where.orgId).toBe("org-b");
  });

  it("another firm's admin cannot name a different firm on the address either", async () => {
    m.session = { user: { id: "admin-b" } };
    const res = await put(RULES, "?org=org-a");
    expect(res.status).toBe(403);
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("staff acting on a firm from the ops console save for that firm", async () => {
    m.session = { user: { id: "staff-1" } };
    const res = await put(RULES, "?org=org-a");
    expect(res.status).toBe(200);
    expect((m.upsert.mock.calls[0][0] as { where: { orgId: string } }).where.orgId).toBe("org-a");
  });

  it("refuses a body that is not JSON or is over the cap", async () => {
    expect((await put("not json")).status).toBe(400);
    expect((await put({ askWho: "a".repeat(121) })).status).toBe(400);
    expect((await put({ askWho: ["x"] })).status).toBe(400);
    expect(m.upsert).not.toHaveBeenCalled();
  });

  it("refuses tool lists: nothing is saved", async () => {
    const res = await put({ approved: "Microsoft 365 Copilot", notAllowed: "Personal ChatGPT", askWho: "Priya Nair" });
    expect(res.status).toBe(400);
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.updateMany).not.toHaveBeenCalled();
  });

  it("writes only who to ask, so lists saved before stay as they were", async () => {
    await put(RULES);
    const arg = m.upsert.mock.calls[0][0] as { update: Record<string, unknown>; create: Record<string, unknown> };
    expect(Object.keys(arg.update).sort()).toEqual(["askWho", "updatedById"]);
    expect(Object.keys(arg.create).sort()).toEqual(["askWho", "orgId", "updatedById"]);
  });

  it("an empty box clears the contact and keeps the row", async () => {
    const res = await put({ askWho: "" });
    expect(res.status).toBe(200);
    expect(m.upsert).not.toHaveBeenCalled();
    expect(m.deleteMany).not.toHaveBeenCalled();
    expect(m.updateMany).toHaveBeenCalledWith({ where: { orgId: "org-a" }, data: { askWho: "", updatedById: "admin-a" } });
  });
});
