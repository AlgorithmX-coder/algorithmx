import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* The AI Fluent picker's server side and the edition 2 course home model:
 * the plan keys, the save route (edition 2 only, picks cleaned, progress
 * never touched) and the library's route on the course home. */

const db = vi.hoisted(() => ({
  enrolment: { findFirst: vi.fn(), update: vi.fn() },
  moduleProgress: { deleteMany: vi.fn(), updateMany: vi.fn() },
}));
const session = vi.hoisted(() => ({ value: { user: { id: "u1" } } as { user: { id: string } } | null }));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/auth", () => ({ auth: async () => session.value }));

import { POST } from "@/app/api/ai-fluent/plan/route";
import { PLANS, RULE_PERSONAL, UNSURE, isPlanKey, planKey, scopeOf } from "../library/plans";
import { CORE_MODULES, FINISH_MODULE, LIBRARY, MAX_CHOSEN } from "../library/catalogue";
import { courseList } from "../library/editions";
import { fluentHome, libraryStages } from "../home/model";

const req = (body: unknown) => new Request("http://localhost/api/ai-fluent/plan", { method: "POST", body: JSON.stringify(body) }) as never;
const good = { tool: "copilot", toolPlan: "company:m365-premium", picks: [320, 321, 202, 203] };

describe("plan keys", () => {
  it("accepts each tool's own plans, I do not know, and not sure", () => {
    for (const tool of Object.keys(PLANS) as (keyof typeof PLANS)[]) {
      for (const scope of ["personal", "company"] as const) {
        for (const p of PLANS[tool][scope]) expect(isPlanKey(tool, planKey(scope, p.id))).toBe(true);
        expect(isPlanKey(tool, planKey(scope, "unknown"))).toBe(true);
      }
      expect(isPlanKey(tool, UNSURE)).toBe(true);
    }
    expect(isPlanKey("chatgpt", "company:team")).toBe(false);
    expect(isPlanKey("claude", "personal:plus")).toBe(false);
    expect(isPlanKey("gemini", "work:free")).toBe(false);
    expect(isPlanKey("copilot", 3)).toBe(false);
  });
  it("offers Copilot's three work labels by Microsoft's names, plus I do not know", () => {
    expect(PLANS.copilot.company.map((p) => p.label)).toEqual(["Copilot Chat (Basic)", "M365 Copilot (Basic)", "M365 Copilot (Premium)"]);
    for (const id of ["chat-basic", "m365-basic", "m365-premium", "unknown"]) expect(isPlanKey("copilot", `company:${id}`), id).toBe(true);
    expect(isPlanKey("copilot", "company:paid")).toBe(false);
    expect(isPlanKey("copilot", "company:chat")).toBe(false);
  });
  it("treats not sure as no scope, and says the personal rule plainly", () => {
    expect(scopeOf(UNSURE)).toBeNull();
    expect(scopeOf("personal:plus")).toBe("personal");
    expect(scopeOf("company:unknown")).toBe("company");
    expect(RULE_PERSONAL).toMatch(/nothing from work goes in, ever/);
    expect(RULE_PERSONAL).not.toMatch(/\u2014|\bfirm\b/);
  });
});

describe("POST /api/ai-fluent/plan", () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    /* the developer preview opens every module, as on a dev machine */
    vi.stubEnv("FLUENT_LIBRARY_PREVIEW", "1");
    session.value = { user: { id: "u1" } };
    db.enrolment.findFirst.mockReset().mockResolvedValue({ id: "e2", edition: 2 });
    db.enrolment.update.mockReset().mockResolvedValue({});
    db.moduleProgress.deleteMany.mockReset();
    db.moduleProgress.updateMany.mockReset();
  });

  it("needs a signed-in learner", async () => {
    session.value = null;
    expect((await POST(req(good))).status).toBe(401);
  });

  it("refuses a tool or plan it does not offer", async () => {
    expect((await POST(req({ ...good, tool: "grok" }))).status).toBe(400);
    expect((await POST(req({ ...good, toolPlan: "company:plus" }))).status).toBe(400);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("refuses an edition 1 learner, whose nine modules are fixed", async () => {
    db.enrolment.findFirst.mockResolvedValue({ id: "e1", edition: 1 });
    expect((await POST(req(good))).status).toBe(409);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("saves the answers on the learner's own enrolment, keeping only picks it offers", async () => {
    const r = await POST(req({ ...good, picks: [101, 320, 320, 9, 999, 401, 203, 202, 321] }));
    expect(r.status).toBe(200);
    const call = db.enrolment.update.mock.calls[0][0];
    expect(call.where).toEqual({ id: "e2" });
    expect(db.enrolment.findFirst.mock.calls[0][0].where).toMatchObject({ userId: "u1" });
    expect(call.data).toEqual({ tool: "copilot", toolPlan: "company:m365-premium", picks: [202, 203, 320, 321] });
  });

  it("needs at least four of the modules it offers", async () => {
    /* six sent, but only three are skills or jobs it offers */
    expect((await POST(req({ ...good, picks: [320, 320, 101, 999, 203, 202] }))).status).toBe(400);
    expect((await POST(req({ ...good, picks: [] }))).status).toBe(400);
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("accepts only available modules: picks not built yet are dropped, and too few left is refused", async () => {
    vi.unstubAllEnvs();
    const open = new Set(LIBRARY.filter((m) => m.available).map((m) => m.n));
    /* Modules not built yet, worked out each time, so the test keeps its
     * meaning as more modules are built. */
    const notYet = LIBRARY.filter((m) => !m.available && (m.group === "skill" || m.group === "job")).map((m) => m.n);
    /* Once every module is built, numbers outside the catalogue stand in:
     * the server refuses them the same way. */
    for (const n of [998, 999]) if (notYet.length < 2) notYet.push(n);
    expect(notYet.every((n) => !open.has(n))).toBe(true);
    const mixed = { ...good, picks: [320, 321, ...notYet.slice(0, 2)] };
    expect(mixed.picks.filter((x) => open.has(x)).length).toBeLessThan(4);
    expect((await POST(req(mixed))).status).toBe(400);
    expect(db.enrolment.update).not.toHaveBeenCalled();
    const built = LIBRARY.filter((m) => m.available && (m.group === "skill" || m.group === "job")).map((m) => m.n).slice(0, 4);
    expect(built).toHaveLength(4);
    expect((await POST(req({ ...good, picks: [...built, notYet[0]] }))).status).toBe(200);
    expect(db.enrolment.update.mock.calls[0][0].data.picks).toEqual(built);
  });

  it("takes up to ten at one time and refuses more, in plain words", async () => {
    const offered = LIBRARY.filter((m) => m.available && (m.group === "skill" || m.group === "job")).map((m) => m.n);
    expect(MAX_CHOSEN).toBe(10);
    expect((await POST(req({ ...good, picks: offered.slice(0, 10) }))).status).toBe(200);
    expect(db.enrolment.update.mock.calls[0][0].data.picks).toHaveLength(10);
    db.enrolment.update.mockClear();
    const r = await POST(req({ ...good, picks: offered.slice(0, 12) }));
    expect(r.status).toBe(400);
    expect((await r.json()).error).toBe("You can have up to 10 at a time. Untick 2 to save.");
    expect(db.enrolment.update).not.toHaveBeenCalled();
  });

  it("counts the limit after cleaning: repeats and modules it does not offer do not use up a place", async () => {
    const offered = LIBRARY.filter((m) => m.available && (m.group === "skill" || m.group === "job")).map((m) => m.n).slice(0, 10);
    expect((await POST(req({ ...good, picks: [...offered, offered[0], offered[1], 101, 401, 999] }))).status).toBe(200);
  });

  it("collects no job and nothing about how they work", async () => {
    await POST(req({ ...good, jobTitle: "Nurse", onFeet: true }));
    expect(Object.keys(db.enrolment.update.mock.calls[0][0].data).sort()).toEqual(["picks", "tool", "toolPlan"]);
  });

  it("saves each Copilot work label as it was picked", async () => {
    for (const id of ["chat-basic", "m365-basic", "m365-premium", "unknown"]) {
      db.enrolment.update.mockClear();
      const res = await POST(req({ ...good, toolPlan: `company:${id}` }));
      expect(res.status, id).toBe(200);
      expect(db.enrolment.update.mock.calls[0][0].data.toolPlan).toBe(`company:${id}`);
    }
    expect((await POST(req({ ...good, toolPlan: "company:paid" }))).status).toBe(400);
  });

  it("never touches saved progress when picks change", async () => {
    await POST(req({ ...good, picks: [201, 202, 203, 204] }));
    expect(db.moduleProgress.deleteMany).not.toHaveBeenCalled();
    expect(db.moduleProgress.updateMany).not.toHaveBeenCalled();
    expect(Object.keys(db.enrolment.update.mock.calls[0][0].data).sort()).toEqual(["picks", "tool", "toolPlan"]);
  });
});

describe("the edition 2 course home", () => {
  const list = courseList(2, [320, 321, 202, 203, 326], [], true);
  const stages = libraryStages(list, CORE_MODULES, FINISH_MODULE);

  it("lays the route out as the core, your modules, then your own job", () => {
    expect(stages.map((s) => [s.title, s.range])).toEqual([
      ["The core", "5 modules"],
      ["Your modules", "5 modules"],
      ["Your own job", "The finish"],
    ]);
    expect(stages[1].modules).toEqual([202, 203, 320, 321, 326]);
  });

  it("starts a new learner on the first core module", () => {
    const m = fluentHome(list, [], false, stages);
    expect(m.resume?.n).toBe(101);
    expect(m.total).toBe(list.length);
    expect(m.stages.map((s) => s.rows.length)).toEqual([5, 5, 1]);
  });

  it("edition 1 keeps its three stages by default", () => {
    const m = fluentHome(courseList(1, [], [], true), [], false);
    expect(m.stages.map((s) => s.range)).toEqual(["Modules 1 to 3", "Modules 4 to 8", "Module 9"]);
  });
});
