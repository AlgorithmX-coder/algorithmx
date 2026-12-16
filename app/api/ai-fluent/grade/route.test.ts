import { beforeEach, describe, expect, it, vi } from "vitest";

/* The practice data check runs over every turn the learner typed, before
 * any grading, model call or allowance. The model client is mocked. */

const m = vi.hoisted(() => ({
  create: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
  noPack: false,
}));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => ({ user: { id: "u1" } })) }));
vi.mock("@/app/lib/modelAllowance", () => ({
  ALLOWANCE_MESSAGE: "Allowance used.",
  modelAllowance: vi.fn(async () => ({ over: false })),
  recordModelCall: m.recordModelCall,
}));
vi.mock("@/app/lib/anthropicClient", () => ({
  anthropicClient: () => ({ messages: { create: m.create } }),
  apiKeyStatus: () => "ok",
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

import { POST } from "./route";

const CLEAN = "You are writing for the finance director. Summarise the report in 150 words, risks first.";
const REAL = "Send the summary to sam.jones@gmail.com";

const body = (turns: string[], over: Record<string, unknown> = {}) => ({ module: 4, track: "general", tool: "copilot", turns, ...over });
const req = (b: unknown) => new Request("http://x/api/ai-fluent/grade", { method: "POST", body: JSON.stringify(b) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  m.noPack = false;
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
