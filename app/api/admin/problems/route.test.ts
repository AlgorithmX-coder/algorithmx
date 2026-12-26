import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  staff: false,
  calls: [] as unknown[],
  exists: true,
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => h.staff }));
vi.mock("@/app/lib/problemReport.server", () => ({
  updateReport: async (...a: unknown[]) => {
    h.calls.push(a);
    return h.exists;
  },
}));

import { PATCH } from "./route";

const req = (body: unknown) =>
  new Request("http://localhost/api/admin/problems", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) as unknown as Parameters<typeof PATCH>[0];

beforeEach(() => {
  h.session = { user: { id: "staff-1" } };
  h.staff = true;
  h.calls = [];
  h.exists = true;
});

describe("PATCH /api/admin/problems", () => {
  it("is for staff only", async () => {
    h.session = null;
    expect((await PATCH(req({ id: "r", status: "FIXED" }))).status).toBe(401);
    h.session = { user: { id: "learner-1" } };
    h.staff = false;
    expect((await PATCH(req({ id: "r", status: "FIXED" }))).status).toBe(403);
    expect(h.calls).toHaveLength(0);
  });
  it("sets a status and a trimmed note", async () => {
    const res = await PATCH(req({ id: "r", status: "LOOKING", staffNote: "  on it  " }));
    expect(res.status).toBe(200);
    expect(h.calls[0]).toEqual(["r", { status: "LOOKING", staffNote: "on it" }]);
  });
  it("refuses an unknown status or an empty change", async () => {
    expect((await PATCH(req({ id: "r", status: "DONE" }))).status).toBe(400);
    expect((await PATCH(req({ id: "r" }))).status).toBe(400);
  });
  it("says when the report does not exist", async () => {
    h.exists = false;
    expect((await PATCH(req({ id: "nope", status: "FIXED" }))).status).toBe(404);
  });
});
