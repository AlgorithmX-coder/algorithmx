import { beforeEach, describe, expect, it, vi } from "vitest";

/* The printable pack is paid content: it goes only to signed-in staff of an
   open school whose stages run the pack's course. */

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email: string } },
  school: null as null | Record<string, unknown>,
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/schoolClasses", () => ({ getSchoolContext: async () => h.school }));

import { GET } from "./route";

const school = (stages: string[], extra: Record<string, unknown> = {}) => ({
  orgId: "org1",
  scope: { orgId: "org1" },
  isHead: true,
  orgName: "Lindon Primary school",
  kind: "SCHOOL",
  stages,
  seatsPurchased: 30,
  seatsUsed: 0,
  trialExpiresAt: null,
  revokedAt: null,
  schools: [],
  ...extra,
});

const get = (course: string, n: string, query = "") =>
  GET(new Request(`http://localhost/schools/packs/${course}/${n}/document${query}`), { params: Promise.resolve({ course, n }) });

beforeEach(() => {
  h.session = { user: { id: "u1", email: "teacher@lindon-test.sch.uk" } };
  h.school = school(["PRIMARY"]);
});

describe("GET /schools/packs/[course]/[n]/document", () => {
  it("sends a signed-out visitor to the school sign-in, with no pack", async () => {
    h.session = null;
    const res = await get("heroes", "1");
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/schools/login?callbackUrl=%2Fschools%2Fpacks%2Fheroes%2F1");
    expect(await res.text()).toBe("");
  });

  it("refuses an account that is not staff at a school", async () => {
    h.school = null;
    const res = await get("heroes", "1");
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain("<!DOCTYPE");
  });

  it("refuses a school whose stages do not run the course", async () => {
    h.school = school(["COLLEGE"]);
    expect((await get("heroes", "1")).status).toBe(404);
    h.school = school(["PRIMARY"]);
    expect((await get("explorers", "1")).status).toBe(404);
  });

  it("refuses a closed school", async () => {
    h.school = school(["PRIMARY"], { revokedAt: new Date("2026-12-01") });
    expect((await get("heroes", "1")).status).toBe(404);
    h.school = school(["PRIMARY"], { trialExpiresAt: new Date("2020-01-01") });
    expect((await get("heroes", "1")).status).toBe(404);
  });

  it("refuses a pack that does not exist", async () => {
    expect((await get("heroes", "21")).status).toBe(404);
    expect((await get("ops", "1")).status).toBe(404);
    expect((await get("heroes", "01")).status).toBe(404);
  });

  it("serves the whole pack to staff of a school with the course, never cached", async () => {
    const res = await get("heroes", "1");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const html = await res.text();
    expect(html).toMatch(/^<!DOCTYPE html>/i);
    expect(html).toContain("Cyber Heroes Week 1 teacher pack");

    h.school = school(["SECONDARY"]);
    const ex = await get("explorers", "1");
    expect(ex.status).toBe(200);
    expect(await ex.text()).toContain("Cyber Explorers Case 001 teacher pack");
  });

  it("serves the resource pack on ?doc=resources, behind the same check", async () => {
    const res = await get("heroes", "1", "?doc=resources");
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    const html = await res.text();
    expect(html).toContain("Cyber Heroes Week 1 resource pack");
    expect(html).not.toContain("Cyber Heroes Week 1 teacher pack");

    h.session = null;
    expect((await get("heroes", "1", "?doc=resources")).status).toBe(307);
    h.session = { user: { id: "u1", email: "teacher@lindon-test.sch.uk" } };
    h.school = school(["COLLEGE"]);
    expect((await get("heroes", "1", "?doc=resources")).status).toBe(404);
  });

  it("serves a resource pack when asked, and the teacher pack for any other ?doc=", async () => {
    h.school = school(["SECONDARY"]);
    expect(await (await get("explorers", "1", "?doc=resources")).text()).toContain("Cyber Explorers Case 001 resource pack");
    expect(await (await get("explorers", "1")).text()).toContain("Cyber Explorers Case 001 teacher pack");
    h.school = school(["PRIMARY"]);
    expect(await (await get("heroes", "1", "?doc=nonsense")).text()).toContain("Cyber Heroes Week 1 teacher pack");
  });
});
