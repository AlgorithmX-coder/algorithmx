import { beforeEach, describe, expect, it, vi } from "vitest";

/* The practice data check runs on every send, before the model, the
 * allowance and the scripted reply. The model client is mocked. */

const m = vi.hoisted(() => ({
  stream: vi.fn(),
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
  anthropicClient: () => ({ messages: { stream: m.stream } }),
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

function fakeStream(text: string) {
  return {
    async *[Symbol.asyncIterator]() {
      yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    },
    finalMessage: async () => ({ stop_reason: "end_turn", usage: { output_tokens: 5 } }),
  };
}

const body = (over: Record<string, unknown> = {}) => ({
  prompt: "Summarise the report for the finance director in 150 words, risks first.",
  module: 4,
  track: "general",
  tool: "copilot",
  ...over,
});
const req = (b: unknown) => new Request("http://x/api/ai-fluent/reply", { method: "POST", body: JSON.stringify(b) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  m.noPack = false;
  m.stream.mockImplementation(() => fakeStream("Here is the summary."));
});

async function expectStopped(res: Response, typed: string) {
  expect(res.status).toBe(422);
  const j = (await res.json()) as { error: string };
  expect(j.error).toBe("That looks like a real email address. Swap it for a made-up one and send it again.");
  expect(JSON.stringify(j)).not.toContain(typed);
  expect(m.stream).not.toHaveBeenCalled();
  expect(m.recordModelCall).not.toHaveBeenCalled();
}

describe("POST /api/ai-fluent/reply: practice data check", () => {
  it("stops a real identifier in the prompt", async () => {
    await expectStopped(await POST(req(body({ prompt: "Send it to sam.jones@gmail.com" }))), "sam.jones");
  });

  it("stops a real identifier in an earlier turn of the learner's", async () => {
    const history = [
      { role: "user", text: "Draft a note to sam.jones@gmail.com" },
      { role: "assistant", text: "Here is a draft." },
    ];
    await expectStopped(await POST(req(body({ history }))), "sam.jones");
  });

  it("does not stop on the tool's own replies", async () => {
    const history = [
      { role: "user", text: "Draft a note to the client." },
      { role: "assistant", text: "Done. Their account is 12345678 and the contact is sam.jones@gmail.com." },
    ];
    const res = await POST(req(body({ history })));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Here is the summary.");
    expect(m.stream).toHaveBeenCalledTimes(1);
  });

  it("still checks a module with no data pack", async () => {
    m.noPack = true;
    await expectStopped(await POST(req(body({ prompt: "Write to sam.jones@gmail.com" }))), "sam.jones");
  });

  it("lets a clean prompt through to the model", async () => {
    const res = await POST(req(body()));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("Here is the summary.");
    expect(m.stream).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
  });
});
