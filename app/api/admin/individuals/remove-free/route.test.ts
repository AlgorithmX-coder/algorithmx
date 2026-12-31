import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email?: string } },
  staff: false,
  runs: [] as unknown[][],
  alerts: [] as unknown[],
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => h.staff }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: async (a: unknown) => void h.alerts.push(a) }));
vi.mock("@/app/lib/aiCleared", () => ({ firstNameOf: () => "Staff" }));
vi.mock("@/app/lib/freeAccessSweep", () => ({
  runFreeAccessSweep: async (...args: unknown[]) => {
    h.runs.push(args);
    return { ok: true, deleted: ["a@example.com"], coursesRemoved: [], failed: [] };
  },
}));

const { POST } = await import("./route");
const call = (body: unknown) => POST(new Request("http://x/api/admin/individuals/remove-free", { method: "POST", body: JSON.stringify(body) }) as never);

beforeEach(() => {
  h.session = { user: { id: "staff1", email: "owner@example.com" } };
  h.staff = true;
  h.runs = [];
  h.alerts = [];
});

describe("POST /api/admin/individuals/remove-free", () => {
  it("needs a signed-in staff member", async () => {
    h.session = null;
    expect((await call({ ids: [], confirm: "DELETE" })).status).toBe(401);
    h.session = { user: { id: "u" } };
    h.staff = false;
    expect((await call({ ids: [], confirm: "DELETE" })).status).toBe(403);
    expect(h.runs).toEqual([]);
  });

  it("needs DELETE typed", async () => {
    expect((await call({ ids: ["a"], confirm: "delete it" })).status).toBe(400);
    expect(h.runs).toEqual([]);
  });

  it("runs the sweep for the listed people and leaves an audit alert", async () => {
    const res = await call({ ids: ["a"], confirm: "DELETE" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deleted: 1, coursesRemoved: 0, failed: [] });
    expect(h.runs).toEqual([["staff1", ["a"]]]);
    expect(h.alerts).toHaveLength(1);
  });
});
