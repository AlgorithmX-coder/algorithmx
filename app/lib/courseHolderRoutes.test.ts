import { beforeEach, describe, expect, it, vi } from "vitest";

/* Every save, finish and AI practice reply, asked three ways: by someone who
 * holds the course (it happens), by someone signed in without it (refused
 * cleanly, nothing written, no model asked), and signed out (refused). The
 * writes are stubbed; courseHolder.test.ts checks who counts as a holder. */

type Case = { name: string; slug: string; call: () => Promise<unknown> };

const m = vi.hoisted(() => ({
  userId: "u1" as string | null,
  held: new Set<string>(),
  asked: [] as string[],
  writes: [] as string[],
}));
const wrote = vi.hoisted(() => (name: string, value?: unknown) => async () => {
  m.writes.push(name);
  return value;
});

vi.mock("@/app/lib/auth", () => ({ auth: async () => (m.userId ? { user: { id: m.userId } } : null) }));
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()),
  holdsCourse: async (_userId: string, slug: string) => (m.asked.push(slug), m.held.has(slug)),
}));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    enrolment: { findFirst: async () => ({ id: "e1", edition: 2 }), update: wrote("enrolment"), updateMany: wrote("enrolment", { count: 1 }) },
    fluentNote: {
      findFirst: async () => ({ id: "n1", module: null, title: null, body: "b", source: "typed", createdAt: new Date(), updatedAt: new Date(), enrolment: { product: { slug: "cyber-awareness" } } }),
      count: async () => 0,
      create: wrote("note", { id: "n1", module: null, title: null, body: "b", source: "typed", createdAt: new Date(), updatedAt: new Date() }),
      updateMany: wrote("note", { count: 1 }),
    },
    playbookEntry: { count: async () => 0, create: wrote("playbook", { id: "p1" }) },
    progress: { findUnique: async () => ({ week: 1, childProfileId: "kid" }), findMany: async () => [] },
    product: { findUnique: async () => ({ id: "p" }) },
    opsFinding: { upsert: wrote("finding"), findMany: async () => [] },
    opsResume: { deleteMany: async () => ({}) },
  },
}));
vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  getEnrolment: async () => ({ id: "e1", edition: 1, track: "GENERAL", trackChangedAt: null, modules: [], user: {}, org: {} }),
  fluentEdition: async () => ({ id: "e1", edition: 1 }),
  saveScreen: wrote("screen"),
  recordAttempt: wrote("attempt"),
}));
vi.mock("@/app/lib/modelAllowance", () => ({ ALLOWANCE_MESSAGE: "x", modelAllowance: async () => ({ over: false }), recordModelCall: wrote("model") }));
vi.mock("@/app/lib/anthropicClient", () => {
  const stream = () => ({
    async *[Symbol.asyncIterator]() {
      yield { type: "content_block_delta", delta: { type: "text_delta", text: "Here it is." } };
    },
    finalMessage: async () => ({ stop_reason: "end_turn", usage: { output_tokens: 3 } }),
  });
  const fail = async () => {
    throw new Error("rules grade");
  };
  return { anthropicClient: () => ({ messages: { stream, create: fail, parse: fail } }), apiKeyStatus: () => "ok", safeErrorMessage: () => "x" };
});
vi.mock("@/app/lib/proProgress", () => ({ getDoneTopics: async () => [], markTopicsDone: wrote("topics", true), resetModuleProgress: wrote("reset", true), proAccountTag: () => "tag" }));
vi.mock("@/app/lib/deskProgress", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/deskProgress")>()),
  markDeskDone: wrote("desk", true),
  resetDeskDone: wrote("desk", "reset:x"),
  saveDeskOffice: wrote("office", true),
  clearDeskOffice: wrote("office", true),
}));
vi.mock("@/app/lib/progressService", () => {
  const row = { id: "row", week: 1, screen: 1, stars: 1, xp: 1, completedAt: null };
  return { resolveActiveChildProfileId: async () => "kid", upsertProgress: wrote("progress", { ok: true, row }), resetWeekProgress: wrote("progress", { ok: true }) };
});
vi.mock("@/app/lib/learningDays", () => ({ recordLearningDay: wrote("day", true), recordResumeStep: wrote("day") }));
vi.mock("@/app/lib/resumePoint.server", () => ({ writeResumePoint: wrote("place", true) }));
vi.mock("@/app/lib/courseFinish", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/courseFinish")>()),
  recordFinish: wrote("finish"),
  listFinishes: async () => [],
}));
vi.mock("@/app/lib/heroesExtensions", () => ({ recordHeroesExtensionDone: wrote("extension") }));
vi.mock("@/app/lib/opsExtensions", () => ({ recordExtensionDone: wrote("extension") }));

import * as proProgress from "@/app/api/pro/progress/route";
import * as deskProgress from "@/app/api/desk/progress/route";
import * as deskOffice from "@/app/api/desk/office/[job]/route";
import * as heroes from "@/app/api/heroes-progress/route";
import * as progress from "@/app/api/progress/route";
import * as resume from "@/app/api/resume-point/route";
import * as clearedReply from "@/app/api/ai-cleared/reply/route";
import * as clearedGrade from "@/app/api/ai-cleared/grade/route";
import * as workplaceProgress from "@/app/api/ai-cleared/progress/route";
import * as track from "@/app/api/ai-cleared/track/route";
import * as fluentReply from "@/app/api/ai-fluent/reply/route";
import * as fluentGrade from "@/app/api/ai-fluent/grade/route";
import * as notes from "@/app/api/ai-fluent/notes/route";
import * as playbook from "@/app/api/ai-fluent/playbook/route";
import * as plan from "@/app/api/ai-fluent/plan/route";
import * as tool from "@/app/api/ai-fluent/tool/route";
import { importExplorersFinishes, saveExplorersProgress } from "./explorersProgress.actions";
import { finishHeroesExtension } from "./heroesExtension.actions";
import { finishOpsExtension } from "./opsExtension.actions";
import { fileEngagement } from "./opsPortfolio.actions";
import { saveResumePoint } from "./resumePoint.actions";
import { completeAttempt, restartAttempt, saveBossResult, saveScreenResult, startOrResumeAttempt } from "./lessonProgress.actions";

const send = (method: string, body?: unknown, url = "http://x/api") => new Request(url, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }) as never;
const job = { params: Promise.resolve({ job: "m4j1" }) };
const office = { state: { version: 1, files: [], emails: [] } };
const PROMPT = "Summarise the attached policy for the team in five bullet points.";
const heroesSave = { week: 1, screen: 2, stars: 1, xp: 10, completed: false };
const screen = (course: string) => ({ type: "screen", course, module: 1, phase: "learn", screen: 1 });

const ROUTES: Case[] = [
  { name: "POST /api/pro/progress", slug: "cyberstart-pro", call: () => proProgress.POST(send("POST", { moduleId: "module-04", topicIds: ["m4t1"] })) },
  { name: "DELETE /api/pro/progress", slug: "cyberstart-pro", call: () => proProgress.DELETE(send("DELETE", { moduleId: "module-04" })) },
  { name: "POST /api/desk/progress", slug: "desk-ready", call: () => deskProgress.POST(send("POST", { ids: ["m2t1"] })) },
  { name: "DELETE /api/desk/progress", slug: "desk-ready", call: () => deskProgress.DELETE() },
  { name: "PUT /api/desk/office", slug: "desk-ready", call: () => deskOffice.PUT(send("PUT", office), job) },
  { name: "DELETE /api/desk/office", slug: "desk-ready", call: () => deskOffice.DELETE(send("DELETE"), job) },
  { name: "POST /api/heroes-progress", slug: "cyber-heroes", call: () => heroes.POST(send("POST", heroesSave)) },
  { name: "DELETE /api/heroes-progress", slug: "cyber-heroes", call: () => heroes.DELETE(send("DELETE", undefined, "http://x/api/heroes-progress?week=1")) },
  { name: "POST /api/progress", slug: "cyberexplorers", call: () => progress.POST(send("POST", { childProfileId: "kid", productSlug: "cyberexplorers", week: 1, screen: 1, stars: 1 })) },
  ...(["explorers:cyberexplorers", "ops:cyberstart", "pro:cyberstart-pro", "heroes-ext:cyber-heroes", "ai-cleared:ai-cleared", "ai-fluent:ai-fluent", "cyber-awareness:cyber-awareness"] as const).map((pair) => {
    const [course, slug] = pair.split(":");
    return { name: `POST /api/resume-point (${course})`, slug, call: () => resume.POST(send("POST", { course, unit: "1", state: { a: 1 } })) };
  }),
  { name: "POST /api/ai-cleared/reply", slug: "ai-cleared", call: () => clearedReply.POST(send("POST", { prompt: PROMPT, module: 2, track: "general", tool: "copilot" })) },
  { name: "POST /api/ai-cleared/grade", slug: "ai-cleared", call: () => clearedGrade.POST(send("POST", { prompt: PROMPT, module: 2, track: "general", tool: "copilot" })) },
  ...["ai-cleared", "ai-fluent", "cyber-awareness"].map((c) => ({ name: `POST /api/ai-cleared/progress (${c})`, slug: c, call: () => workplaceProgress.POST(send("POST", screen(c))) })),
  { name: "POST /api/ai-cleared/track", slug: "ai-cleared", call: () => track.POST(send("POST", { track: "finance" })) },
  { name: "POST /api/ai-fluent/reply", slug: "ai-fluent", call: () => fluentReply.POST(send("POST", { prompt: PROMPT, module: 4, track: "general", tool: "copilot" })) },
  { name: "POST /api/ai-fluent/grade", slug: "ai-fluent", call: () => fluentGrade.POST(send("POST", { turns: [PROMPT], module: 4, track: "general", tool: "copilot" })) },
  { name: "POST /api/ai-fluent/notes", slug: "ai-fluent", call: () => notes.POST(send("POST", { body: "A note" })) },
  { name: "POST /api/ai-fluent/notes?course=cyber-awareness", slug: "cyber-awareness", call: () => notes.POST(send("POST", { body: "A note" }, "http://x/api?course=cyber-awareness")) },
  { name: "PATCH /api/ai-fluent/notes, by the note's own course", slug: "cyber-awareness", call: () => notes.PATCH(send("PATCH", { id: "n1", body: "Changed" })) },
  { name: "POST /api/ai-fluent/playbook", slug: "ai-fluent", call: () => playbook.POST(send("POST", { module: 4, workflow: "Report", tool: "copilot", prompt: PROMPT })) },
  { name: "POST /api/ai-fluent/plan", slug: "ai-fluent", call: () => plan.POST(send("POST", { tool: "copilot", toolPlan: "company:m365-premium", picks: [201, 202, 203, 204] })) },
  { name: "POST /api/ai-fluent/tool", slug: "ai-fluent", call: () => tool.POST(send("POST", { tool: "claude" })) },
];

const ACTIONS: (Case & { ok: unknown; without: unknown; out: unknown })[] = [
  { name: "saveExplorersProgress", slug: "cyberexplorers", call: () => saveExplorersProgress(1, { completed: true, xp: 10 }), ok: { ok: true }, without: { ok: false, skipped: "not-held" }, out: { ok: false, skipped: "no-user" } },
  { name: "importExplorersFinishes", slug: "cyberexplorers", call: () => importExplorersFinishes([{ caseNumber: 1, xp: 10 }]), ok: { ok: true }, without: { ok: false }, out: { ok: false } },
  { name: "finishHeroesExtension", slug: "cyber-heroes", call: () => finishHeroesExtension(1), ok: { ok: true }, without: { ok: false, reason: "forbidden" }, out: { ok: false, reason: "unauthenticated" } },
  { name: "finishOpsExtension", slug: "cyberstart", call: () => finishOpsExtension(1), ok: { ok: true }, without: { ok: false, reason: "forbidden" }, out: { ok: false, reason: "unauthenticated" } },
  {
    name: "fileEngagement",
    slug: "cyberstart",
    call: () => fileEngagement({ module: 1, callsign: "nova", rep: 10, flag: "f", finding: { title: "t", severity: "HIGH", cvss: "8", location: "l", impact: "i", fix: "f" } }),
    ok: { ok: true },
    without: { ok: false, reason: "forbidden" },
    out: { ok: false, reason: "unauthenticated" },
  },
  { name: "saveResumePoint", slug: "cyberstart-pro", call: () => saveResumePoint("pro", "m1t1", { a: 1 }), ok: { signedIn: true, ok: true }, without: { signedIn: true, ok: false }, out: { signedIn: false, ok: false } },
];

const HEROES_ACTIONS: Case[] = [
  { name: "startOrResumeAttempt", slug: "cyber-heroes", call: () => startOrResumeAttempt(1) },
  { name: "restartAttempt", slug: "cyber-heroes", call: () => restartAttempt(1) },
  { name: "saveScreenResult", slug: "cyber-heroes", call: () => saveScreenResult({ attemptId: "row", screenIndex: 1, screenType: "x", durationMs: 1, wrongCount: 0, hintTierReached: 0, xpEarned: 1, starsEarned: 1 }) },
  { name: "saveBossResult", slug: "cyber-heroes", call: () => saveBossResult({ attemptId: "row", won: true, accuracy: 1, totalQuestions: 1, correctCount: 1, wrongCount: 0, bestCombo: 1, durationMs: 1, badgeEarned: true }) },
  { name: "completeAttempt", slug: "cyber-heroes", call: () => completeAttempt({ attemptId: "row", totalXp: 1, finalScreenIndex: 1 }) },
];

beforeEach(() => {
  m.userId = "u1";
  m.held = new Set();
  m.asked = [];
  m.writes = [];
  /* every module of the library open, as on a developer's machine */
  vi.stubEnv("FLUENT_LIBRARY_PREVIEW", "1");
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("routes", () => {
  it.each(ROUTES)("$name: for a holder of the course only", async ({ slug, call }) => {
    m.held = new Set([slug]);
    const yes = (await call()) as Response;
    expect(yes.status).toBe(200);
    expect(m.writes.length).toBeGreaterThan(0);
    expect(m.asked).toEqual([slug]);

    /* holding every other course does not count */
    m.held = new Set(["cyber-heroes", "cyberexplorers", "cyberstart", "cyberstart-pro", "desk-ready", "ai-cleared", "ai-fluent", "cyber-awareness"].filter((s) => s !== slug));
    m.writes = [];
    const no = (await call()) as Response;
    expect(no.status).toBe(403);
    expect(await no.json()).toBeTypeOf("object");
    expect(m.writes).toEqual([]);

    m.userId = null;
    const out = (await call()) as Response;
    expect(out.status).toBe(401);
    expect(m.writes).toEqual([]);
  });
});

describe("server actions", () => {
  it.each(ACTIONS)("$name: for a holder of the course only", async ({ slug, call, ok, without, out }) => {
    m.held = new Set([slug]);
    expect(await call()).toMatchObject(ok as object);
    expect(m.writes.length).toBeGreaterThan(0);

    m.held = new Set();
    m.writes = [];
    expect(await call()).toMatchObject(without as object);
    expect(m.writes).toEqual([]);

    m.userId = null;
    expect(await call()).toMatchObject(out as object);
    expect(m.writes).toEqual([]);
  });

  it.each(HEROES_ACTIONS)("$name: writes for a holder of Cyber Heroes only", async ({ slug, call }) => {
    m.held = new Set([slug]);
    await call();
    expect(m.writes).toContain("progress");

    for (const who of ["u1", null]) {
      m.held = new Set();
      m.userId = who;
      m.writes = [];
      await call().catch(() => undefined);
      expect(m.writes).toEqual([]);
    }
  });
});
