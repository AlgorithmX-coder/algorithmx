import { beforeEach, describe, expect, it, vi } from "vitest";

/* The practice data check runs over every turn the learner typed, before
 * any grading, model call or allowance. The model client is mocked. */

const m = vi.hoisted(() => ({
  create: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
  noPack: false,
  noKey: false,
}));
/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => ({ user: { id: "u1" } })) }));
vi.mock("@/app/lib/modelAllowance", () => ({
  ALLOWANCE_MESSAGE: "Allowance used.",
  modelAllowance: vi.fn(async () => ({ over: false })),
  recordModelCall: m.recordModelCall,
}));
vi.mock("@/app/lib/anthropicClient", () => ({
  anthropicClient: () => (m.noKey ? null : { messages: { create: m.create } }),
  apiKeyStatus: () => (m.noKey ? "missing" : "ok"),
  safeErrorMessage: () => "error",
}));
vi.mock("@/app/lib/courseModules", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/app/lib/courseModules")>();
  return {
    ...real,
    manifestFor: (course: Parameters<typeof real.manifestFor>[0], n: number) => {
      const manifest = real.manifestFor(course, n);
      if (!manifest || !m.noPack) return manifest;
      /* The same module with every data pack taken away. */
      const tracks = Object.fromEntries(Object.entries(manifest.tracks).map(([k, b]) => [k, b && { ...b, dataPack: undefined }]));
      return { ...manifest, tracks } as typeof manifest;
    },
  };
});

vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  /* the learner's AI Fluent edition (the module library is edition 2) */
  fluentEdition: vi.fn(async () => ({ id: "e1", edition: 1 })),
}));

import { POST } from "./route";

const CLEAN = "You are writing for the finance director. Summarise the report in 150 words, risks first.";
const REAL = "Send the summary to sam.jones@gmail.com";

const body = (turns: string[], over: Record<string, unknown> = {}) => ({ module: 4, track: "general", tool: "copilot", turns, ...over });
const req = (b: unknown) => new Request("http://x/api/ai-fluent/grade", { method: "POST", body: JSON.stringify(b) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  m.noPack = false;
  m.noKey = false;
  /* Not a usable grade, so the rules grade is served: enough to show the
     model was called. */
  m.create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "{}" }] });
});

async function expectStopped(res: Response) {
  expect(res.status).toBe(422);
  const j = (await res.json()) as { error: string };
  expect(j.error).toBe("That looks like a real email address. Swap it for a made-up one and send it again.");
  expect(JSON.stringify(j)).not.toContain("sam.jones");
  expect(m.create).not.toHaveBeenCalled();
  expect(m.recordModelCall).not.toHaveBeenCalled();
}

describe("POST /api/ai-fluent/grade: practice data check", () => {
  it("stops a real identifier in any turn", async () => {
    await expectStopped(await POST(req(body([REAL]))));
    await expectStopped(await POST(req(body([REAL, CLEAN]))));
    await expectStopped(await POST(req(body([CLEAN, REAL, CLEAN]))));
    await expectStopped(await POST(req(body([CLEAN, CLEAN, REAL]))));
  });

  it("does not stop on the tool's own replies", async () => {
    const res = await POST(req(body([CLEAN], { replies: ["Their account is 12345678, contact sam.jones@gmail.com."] })));
    expect(res.status).toBe(200);
    expect(m.create).toHaveBeenCalledTimes(1);
  });

  it("still checks a module with no data pack", async () => {
    m.noPack = true;
    await expectStopped(await POST(req(body([REAL]))));
  });

  it("lets clean turns through to the grader", async () => {
    const res = await POST(req(body([CLEAN, CLEAN])));
    expect(res.status).toBe(200);
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
  });
});

describe("POST /api/ai-fluent/grade: what counts against the allowance", () => {
  it("a send the leak rules stop is not counted", async () => {
    const res = await POST(req(body(["Draft the offer letter with the salary of £31,000 in it."])));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { leak?: unknown }).leak).toBeTruthy();
    expect(m.create).not.toHaveBeenCalled();
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a rules-only grade with no model key is not counted", async () => {
    m.noKey = true;
    const res = await POST(req(body([CLEAN])));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("rules");
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a practice that is not graded on the rubric is not counted", async () => {
    const res = await POST(req(body([CLEAN], { practise: 4 })));
    expect(res.status).toBe(404);
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a model call that fails is still counted, and the rules grade is served", async () => {
    m.create.mockRejectedValue(new Error("timeout"));
    const res = await POST(req(body([CLEAN])));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("rules");
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledWith("u1", "AI_FLUENT", "grade");
  });
});
