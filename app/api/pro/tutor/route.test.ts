import { beforeEach, describe, expect, it, vi } from "vitest";

/* /api/pro/tutor, from both places that ask it (the Check screen and "Ask the
 * tutor" on a topic): the same sign-in, Cyber Pro and daily allowance checks
 * come first, every model call is counted, the answers to the checks are off
 * limits, and a missing model gives the right fallback. The model is mocked:
 * no real call is made. */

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
  modelAllowance: vi.fn(async () => ({ used: m.over ? 150 : 3, allowance: 150, over: m.over })),
  recordModelCall: m.recordModelCall,
}));
vi.mock("@/app/lib/anthropicClient", () => ({
  anthropicClient: () => (m.noModel ? null : { messages: { stream: m.stream } }),
  safeErrorMessage: () => "error",
}));

import { POST } from "./route";
import { NextRequest } from "next/server";

function fakeStream(text: string) {
  return {
    async *[Symbol.asyncIterator]() {
      yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    },
    finalMessage: async () => ({ stop_reason: "end_turn" }),
  };
}

const body = (over: Record<string, unknown> = {}) => ({
  lesson: { title: "Why we encrypt", teaching: "Encryption turns readable data into scrambled data. ".repeat(10) },
  messages: [{ role: "user", content: "Can you explain that another way?" }],
  ...over,
});
const post = (b: unknown) =>
  POST(new NextRequest("http://localhost/api/pro/tutor", { method: "POST", body: JSON.stringify(b), headers: { "content-type": "application/json" } }));

describe("/api/pro/tutor", () => {
  beforeEach(() => {
    m.userId = "u1";
    m.hasPro = true;
    m.over = false;
    m.noModel = false;
    m.stream.mockReset();
    m.stream.mockImplementation(() => fakeStream("Think of it as a locked box."));
    m.recordModelCall.mockClear();
  });

  for (const from of [undefined, "check", "topic"] as const) {
    describe(`asked from ${from ?? "the Check screen (no from)"}`, () => {
      it("needs a signed-in Cyber Pro account", async () => {
        m.userId = null;
        expect((await post(body({ from }))).status).toBe(401);
        m.userId = "u1";
        m.hasPro = false;
        expect((await post(body({ from }))).status).toBe(403);
        expect(m.stream).not.toHaveBeenCalled();
      });

      it("stops at the daily allowance, before the model, with a plain message", async () => {
        m.over = true;
        const r = await post(body({ from }));
        expect(r.status).toBe(429);
        expect((await r.json()).error).toBe("You have used today's tutor allowance. It is back tomorrow, and your progress is saved.");
        expect(m.stream).not.toHaveBeenCalled();
        expect(m.recordModelCall).not.toHaveBeenCalled();
      });

      it("counts every model call against the same allowance", async () => {
        const r = await post(body({ from, stage: "Learn, idea 1 of 3: Why we encrypt" }));
        expect(r.status).toBe(200);
        expect(await r.text()).toBe("Think of it as a locked box.");
        expect(m.recordModelCall).toHaveBeenCalledTimes(1);
        expect(m.recordModelCall).toHaveBeenCalledWith("u1", "CYBER_PRO", "tutor");
        expect(m.stream).toHaveBeenCalledTimes(1);
      });

      it("tells the tutor never to give the answers to the checks", async () => {
        await post(body({ from }));
        const system = m.stream.mock.calls[0][0].system[0].text as string;
        expect(system).toMatch(/Never say which option of a multiple-choice question is right/);
        expect(system).toMatch(/"Test me" question/);
      });
    });
  }

  it("tells the tutor where on the topic the learner asked from", async () => {
    await post(body({ from: "topic", stage: "Try, the hands-on lab: The scope checker" }));
    const system = m.stream.mock.calls[0][0].system[0].text as string;
    expect(system).toContain('WHERE THEY ASKED FROM: "Try, the hands-on lab: The scope checker"');
    expect(system).toMatch(/"Stuck\?" hints/);
  });

  it("leaves the Check screen's prompt as it was, without a stage", async () => {
    await post(body());
    const system = m.stream.mock.calls[0][0].system[0].text as string;
    expect(system).not.toContain("WHERE THEY ASKED FROM");
  });

  it("gives the fallback that fits the screen when there is no model, and counts nothing", async () => {
    m.noModel = true;
    expect(await (await post(body({ from: "topic" }))).text()).toBe("Sorry, the tutor is having a moment. Please try again shortly.");
    expect(await (await post(body())).text()).toMatch(/Reveal the model answer below/);
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("refuses a request it does not understand", async () => {
    expect((await post(body({ from: "anywhere" }))).status).toBe(400);
    expect((await post(body({ stage: "x".repeat(301) }))).status).toBe(400);
    expect((await post({ lesson: { title: "t", teaching: "x" }, messages: [] })).status).toBe(400);
    expect(m.stream).not.toHaveBeenCalled();
  });
});
