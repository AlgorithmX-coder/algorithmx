import { beforeEach, describe, expect, it, vi } from "vitest";

/* /api/pro/summarise after its note maker moved to app/lib/summariseRoute.ts
 * (shared with Cyber Awareness): the same checks, messages, model settings,
 * prompt and fallbacks as before. The model is mocked: no real call is made. */

const m = vi.hoisted(() => ({
  userId: "u1" as string | null,
  hasPro: true,
  over: false,
  noModel: false,
  stream: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => (m.userId ? { user: { id: m.userId } } : null) }));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement: async (_u: string, slug: string) => m.hasPro && slug === "cyberstart-pro" }));
vi.mock("@/app/lib/modelAllowance", () => ({
  ALLOWANCE_MESSAGE: "allowance used",
  modelAllowance: vi.fn(async () => ({ used: m.over ? 150 : 3, allowance: 150, over: m.over })),
  recordModelCall: m.recordModelCall,
}));
vi.mock("@/app/lib/anthropicClient", () => ({
  anthropicClient: () => (m.noModel ? null : { messages: { stream: m.stream } }),
  safeErrorMessage: () => "error",
}));

import { POST } from "./route";
import { NextRequest } from "next/server";

function fakeStream(parts: string[], stop_reason = "end_turn") {
  return {
    async *[Symbol.asyncIterator]() {
      for (const text of parts) yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    },
    finalMessage: async () => ({ stop_reason }),
  };
}

const post = (b: unknown) =>
  POST(new NextRequest("http://localhost/api/pro/summarise", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json" } }));

const SYSTEM = `You turn a passage a learner highlighted in a cyber security lesson into a short revision note.

How to write the note:
- Condense the passage to the key points only. Use 1 to 3 short bullet lines, each starting with "- ", or a single short sentence if that is enough.
- Plain English a non-technical adult can revise from later. Keep it tight.
- Keep ONLY facts that are in the passage. Do not add new facts, examples, figures or opinions, and do not pad it out.
- British spelling. Do not use em dashes.
- Output just the note. No preamble, no "Here is", no heading, no sign-off.`;

describe("/api/pro/summarise", () => {
  beforeEach(() => {
    m.userId = "u1";
    m.hasPro = true;
    m.over = false;
    m.noModel = false;
    m.stream.mockReset();
    m.stream.mockImplementation(() => fakeStream(["- Encryption scrambles data."]));
    m.recordModelCall.mockClear();
  });

  it("answers 401, 403 and 429 with the same messages as before", async () => {
    m.userId = null;
    let r = await post({ title: "Why we encrypt", text: "Encryption turns data into scrambled data." });
    expect([r.status, (await r.json()).error]).toEqual([401, "Sign in to make notes."]);
    m.userId = "u1";
    m.hasPro = false;
    r = await post({ title: "Why we encrypt", text: "Encryption turns data into scrambled data." });
    expect([r.status, (await r.json()).error]).toEqual([403, "Cyber Pro is not on your account."]);
    m.hasPro = true;
    m.over = true;
    r = await post({ title: "Why we encrypt", text: "Encryption turns data into scrambled data." });
    expect([r.status, (await r.json()).error]).toEqual([429, "allowance used"]);
    expect(m.stream).not.toHaveBeenCalled();
  });

  it("calls the model exactly as before and counts it as Cyber Pro", async () => {
    const r = await post({ title: "Why we encrypt", text: "Encryption turns data into scrambled data." });
    expect(await r.text()).toBe("- Encryption scrambles data.");
    expect(r.headers.get("x-accel-buffering")).toBe("no");
    expect(m.recordModelCall).toHaveBeenCalledWith("u1", "CYBER_PRO", "summarise");
    expect(m.stream).toHaveBeenCalledWith({
      model: "claude-sonnet-5-5",
      max_tokens: 320,
      output_config: { effort: "low" },
      system: [{ type: "text", text: SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: 'Passage to turn into a note (from the lesson "Why we encrypt"):\n\nEncryption turns data into scrambled data.' }],
    });
  });

  it("falls back to the tidied highlight as before", async () => {
    m.noModel = true;
    expect(await (await post({ title: "T", text: "  Encryption   turns data\n into scrambled data. " })).text()).toBe("Encryption turns data into scrambled data.");
    expect(m.recordModelCall).not.toHaveBeenCalled();
    m.noModel = false;
    m.stream.mockImplementation(() => fakeStream([], "refusal"));
    expect(await (await post({ title: "T", text: "Encryption turns data into scrambled data." })).text()).toBe("Encryption turns data into scrambled data.");
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    m.stream.mockImplementation(() => {
      throw new Error("boom");
    });
    expect(await (await post({ title: "T", text: "Encryption turns data into scrambled data." })).text()).toBe("Encryption turns data into scrambled data.");
    expect(err).toHaveBeenCalledWith("[pro/summarise] model call failed:", "error");
    err.mockRestore();
  });
});
