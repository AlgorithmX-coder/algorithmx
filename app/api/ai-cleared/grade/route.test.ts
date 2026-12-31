import { beforeEach, describe, expect, it, vi } from "vitest";

/* A grade counts against the learner's allowance only when the model was
 * really asked. The model client is mocked. */

const m = vi.hoisted(() => ({
  parse: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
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
  anthropicClient: () => (m.noKey ? null : { messages: { parse: m.parse } }),
  apiKeyStatus: () => (m.noKey ? "missing" : "ok"),
  safeErrorMessage: () => "error",
}));

import { POST } from "./route";

const CLEAN = "Summarise the attached policy for the team in five bullet points.";
const body = (prompt: string, over: Record<string, unknown> = {}) => ({ prompt, module: 2, track: "general", tool: "copilot", ...over });
const req = (b: unknown) => new Request("http://x/api/ai-cleared/grade", { method: "POST", body: JSON.stringify(b) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  m.noKey = false;
  m.parse.mockResolvedValue({ stop_reason: "end_turn", parsed_output: { findings: [], rewrite: "", coach: "Good." } });
});

describe("POST /api/ai-cleared/grade: what counts against the allowance", () => {
  it("a stopped send is not counted and its answer is unchanged", async () => {
    const res = await POST(req(body("Send it to sam.jones@gmail.com")));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ halted: "an email address" });
    expect(m.parse).not.toHaveBeenCalled();
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a rules-only grade with no model key is not counted", async () => {
    m.noKey = true;
    const res = await POST(req(body(CLEAN)));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("rules");
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a request it cannot grade is not counted", async () => {
    const res = await POST(req(body(CLEAN, { module: 99 })));
    expect(res.status).toBe(400);
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("a model grade is counted once", async () => {
    const res = await POST(req(body(CLEAN)));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("model");
    expect(m.parse).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledWith("u1", "AI_CLEARED", "grade");
  });

  it("a model call that fails is still counted, and the rules grade is served", async () => {
    m.parse.mockRejectedValue(new Error("timeout"));
    const res = await POST(req(body(CLEAN)));
    expect(res.status).toBe(200);
    expect(((await res.json()) as { source: string }).source).toBe("rules");
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
  });
});
