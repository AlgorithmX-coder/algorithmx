import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* Release checks for the picker while the library switch is off: in
 * production no learner can reach or use /ai-fluent/start or the plan
 * route, and an edition 1 learner is sent straight to their course. Every
 * enrolment is edition 1 while the switch is off (library/release.test.ts),
 * so these are the paths a live learner could take. */

const redirect = vi.hoisted(() =>
  vi.fn((to: string) => {
    throw new Error(`REDIRECT ${to}`);
  }),
);
const state = vi.hoisted(() => ({
  session: { user: { id: "u1" } } as { user: { id: string } } | null,
  enrolment: null as Record<string, unknown> | null,
  pickerProps: null as Record<string, unknown> | null,
}));
const db = vi.hoisted(() => ({ enrolment: { findFirst: vi.fn(), update: vi.fn(), updateMany: vi.fn(async () => ({ count: 0 })) }, moduleProgress: { deleteMany: vi.fn(), updateMany: vi.fn() } }));

/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
vi.mock("@/app/lib/auth", () => ({ auth: async () => state.session }));
vi.mock("@/app/lib/aiCleared", async (real) => ({ ...(await real<typeof import("@/app/lib/aiCleared")>()), getEnrolment: async () => state.enrolment }));
vi.mock("@/app/ai-cleared/Frame", () => ({ default: ({ children }: { children: unknown }) => children }));
vi.mock("./LibraryPicker", () => ({
  default: (props: Record<string, unknown>) => {
    state.pickerProps = props;
    return null;
  },
}));

import StartPage from "./page";
import { POST } from "@/app/api/ai-fluent/plan/route";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "@/app/ai-fluent/library/switch";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";

const open = (search: Record<string, string> = {}) => StartPage({ searchParams: Promise.resolve(search) });
const render = async (search: Record<string, string> = {}) => {
  const el = (await open(search)) as { props: { children: { type: (p: unknown) => unknown; props: unknown } } };
  /* Frame is mocked to pass its children through: call the picker */
  const child = el.props.children;
  child.type(child.props);
};
const plan = { tool: "chatgpt", toolPlan: "company:unknown", picks: [201, 202, 203, 204] };
const req = () => new Request("http://localhost/api/ai-fluent/plan", { method: "POST", body: JSON.stringify(plan) }) as never;

describe("the picker while the library switch is off", () => {
  beforeEach(() => {
    redirect.mockClear();
    state.session = { user: { id: "u1" } };
    state.pickerProps = null;
    db.enrolment.findFirst.mockReset();
    db.enrolment.update.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("ships with the switch on (new enrolments only; an edition 1 learner still never sees the picker)", () => {
    expect(FLUENT_LIBRARY_FOR_NEW_ENROLMENTS).toBe(true);
  });

  it("sends an edition 1 learner who has begun straight to their course, picker unseen, row untouched", async () => {
    state.enrolment = { id: "e1", edition: 1, tool: "copilot", toolPlan: null, picks: [], completedAt: null, modules: [{ module: 1 }] };
    await expect(open()).rejects.toThrow("REDIRECT /ai-fluent/course");
    await expect(open({ step: "work" })).rejects.toThrow("REDIRECT /ai-fluent/course");
    expect(state.pickerProps).toBeNull();
    expect(db.enrolment.updateMany).not.toHaveBeenCalled();
  });

  it("sends an edition 1 learner the guard refuses (something saved elsewhere) to their course", async () => {
    db.enrolment.updateMany.mockResolvedValueOnce({ count: 0 });
    state.enrolment = { id: "e1", edition: 1, tool: null, toolPlan: null, picks: [], completedAt: null, modules: [] };
    await expect(open()).rejects.toThrow("REDIRECT /ai-fluent/course");
    expect(state.pickerProps).toBeNull();
  });

  it("moves an edition 1 learner who never began to the library and shows the picker", async () => {
    db.enrolment.updateMany.mockResolvedValueOnce({ count: 1 });
    state.enrolment = { id: "e1", edition: 1, tool: null, toolPlan: null, picks: [], completedAt: null, modules: [] };
    await render();
    expect(state.pickerProps).not.toBeNull();
    expect(db.enrolment.updateMany).toHaveBeenLastCalledWith(expect.objectContaining({ where: expect.objectContaining({ id: "e1", edition: 1 }), data: { edition: 2 } }));
    state.pickerProps = null;
  });

  it("sends someone with no AI Fluent enrolment to the course, and a signed-out visitor to sign in", async () => {
    state.enrolment = null;
    await expect(open()).rejects.toThrow("REDIRECT /ai-fluent/course");
    state.session = null;
    await expect(open()).rejects.toThrow("REDIRECT /ai-fluent/login");
  });

  it("offers only the built modules in production, even with the preview flag set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FLUENT_LIBRARY_PREVIEW", "1");
    state.enrolment = { id: "e2", edition: 2, tool: null, toolPlan: null, picks: [], modules: [] };
    await render();
    const shown = (state.pickerProps?.modules ?? []) as { n: number }[];
    expect(shown.map((m) => m.n)).toEqual(LIBRARY.filter((m) => m.available).map((m) => m.n));
    /* Every module may be built by now; none that is not available is shown. */
    expect(shown.every((m) => LIBRARY.find((r) => r.n === m.n)?.available)).toBe(true);
  });

  it("refuses to save a plan for an edition 1 learner, and changes nothing", async () => {
    db.enrolment.findFirst.mockResolvedValue({ id: "e1", edition: 1 });
    expect((await POST(req())).status).toBe(409);
    expect(db.enrolment.update).not.toHaveBeenCalled();
    expect(db.moduleProgress.deleteMany).not.toHaveBeenCalled();
    expect(db.moduleProgress.updateMany).not.toHaveBeenCalled();
  });
});
