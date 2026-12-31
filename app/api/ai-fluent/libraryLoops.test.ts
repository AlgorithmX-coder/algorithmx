import { beforeEach, describe, expect, it, vi } from "vitest";

/* The AI Fluent library's loop practices (101, 102 and 401) on both model
 * routes: a real-looking item in anything the learner typed is a 422
 * before any model call, and nothing is counted against the allowance.
 * 401 (the learner's own work) also stops a real detail left outside
 * [square brackets]. The model client is mocked. */

const m = vi.hoisted(() => ({
  create: vi.fn(),
  stream: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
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
  anthropicClient: () => ({ messages: { create: m.create, stream: m.stream } }),
  apiKeyStatus: () => "ok",
  safeErrorMessage: () => "error",
}));
vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  /* an edition 2 learner: the module library */
  fluentEdition: vi.fn(async () => ({ id: "e2", edition: 2 })),
}));

import { POST as reply } from "./reply/route";
import { POST as grade } from "./grade/route";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { practisesOf, resolveTrack } from "@/app/ai-cleared/engine/types";
import { practiceStopLine } from "@/app/lib/practiceDataCheck";
import { ownWorkInsideLine, ownWorkStopLine } from "@/app/lib/ownWorkCheck";

function fakeStream(text: string) {
  return {
    async *[Symbol.asyncIterator]() {
      yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    },
    finalMessage: async () => ({ stop_reason: "end_turn", usage: { output_tokens: 5 } }),
  };
}

const loopIndex = (n: number) => practisesOf(resolveTrack(getFluentModule(n)!, "general").block).findIndex((p) => p.kind === "loop");
const CLEAN = "Summarise this for my manager in five short lines, most important first.";
const REAL = "Copy in sam.jones@gmail.com on it.";
const OWN = "Ring the client on 01632 960123 first.";

const replyReq = (n: number, prompt: string, earlier: string[] = []) =>
  new Request("http://x/api/ai-fluent/reply", {
    method: "POST",
    body: JSON.stringify({ prompt, history: earlier.flatMap((t) => [{ role: "user", text: t }, { role: "assistant", text: "Done." }]), module: n, track: "general", tool: "copilot", practise: loopIndex(n) }),
  }) as never;
const gradeReq = (n: number, turns: string[]) =>
  new Request("http://x/api/ai-fluent/grade", { method: "POST", body: JSON.stringify({ module: n, track: "general", tool: "copilot", practise: loopIndex(n), turns }) }) as never;

beforeEach(() => {
  vi.clearAllMocks();
  m.stream.mockImplementation(() => fakeStream("Here it is."));
  m.create.mockResolvedValue({ stop_reason: "end_turn", content: [{ type: "text", text: "{}" }] });
});

async function expectStopped(res: Response, line: string, typed: string) {
  expect(res.status).toBe(422);
  const j = (await res.json()) as { error: string; halted?: boolean };
  expect(j.error).toBe(line);
  expect(j.halted).toBe(true);
  expect(JSON.stringify(j)).not.toContain(typed);
  expect(m.stream).not.toHaveBeenCalled();
  expect(m.create).not.toHaveBeenCalled();
  expect(m.recordModelCall).not.toHaveBeenCalled();
}

for (const n of [101, 102, 401]) {
  /* 401 is the learner's own work: an email outside brackets gets the brackets line */
  const EMAIL_LINE = n === 401 ? ownWorkStopLine("an email address") : practiceStopLine("an email address");
  describe(`module ${n}, the loop practice`, () => {
    it("reply: a real-looking item in the prompt or an earlier turn is stopped", async () => {
      await expectStopped(await reply(replyReq(n, REAL)), EMAIL_LINE, "sam.jones");
      vi.clearAllMocks();
      await expectStopped(await reply(replyReq(n, CLEAN, [REAL])), EMAIL_LINE, "sam.jones");
      vi.clearAllMocks();
      await expectStopped(await reply(replyReq(n, CLEAN, [CLEAN, REAL])), EMAIL_LINE, "sam.jones");
    });

    it("grade: a real-looking item in any turn is stopped", async () => {
      for (const turns of [[REAL], [REAL, CLEAN, CLEAN], [CLEAN, REAL, CLEAN], [CLEAN, CLEAN, REAL]]) {
        vi.clearAllMocks();
        await expectStopped(await grade(gradeReq(n, turns)), EMAIL_LINE, "sam.jones");
      }
    });

    it("a clean send reaches the model", async () => {
      expect((await reply(replyReq(n, CLEAN, [CLEAN]))).status).toBe(200);
      expect(m.stream).toHaveBeenCalledTimes(1);
      expect((await grade(gradeReq(n, [CLEAN]))).status).toBe(200);
      expect(m.create).toHaveBeenCalled();
    });
  });
}

describe("module 401: a real detail outside [square brackets]", () => {
  const line = ownWorkStopLine("a phone number");

  it("reply: stopped in the prompt or an earlier turn", async () => {
    await expectStopped(await reply(replyReq(401, OWN)), line, "960123");
    vi.clearAllMocks();
    await expectStopped(await reply(replyReq(401, CLEAN, [OWN])), line, "960123");
  });

  it("grade: stopped in any turn", async () => {
    for (const turns of [[OWN], [OWN, CLEAN], [CLEAN, OWN, CLEAN], [CLEAN, CLEAN, OWN]]) {
      vi.clearAllMocks();
      await expectStopped(await grade(gradeReq(401, turns)), line, "960123");
    }
  });

  it("the same detail in brackets goes through", async () => {
    expect((await reply(replyReq(401, "Ring the client on [client phone] first."))).status).toBe(200);
    expect(m.stream).toHaveBeenCalledTimes(1);
  });

  it("matches the example to the kind of detail", () => {
    expect(line).toBe("That looks like a phone number. Write [phone number] instead, and send it again.");
  });

  it("a detail that is real-looking even inside brackets still stops, on both routes, with the same line", async () => {
    const inside = "Copy in [sam.jones@gmail.com] on it.";
    const want = ownWorkInsideLine("an email address");
    expect(want).toBe("That still looks like an email address. Write [client email], not the address itself, and send it again.");
    await expectStopped(await reply(replyReq(401, inside)), want, "sam.jones");
    vi.clearAllMocks();
    await expectStopped(await reply(replyReq(401, CLEAN, [inside])), want, "sam.jones");
    vi.clearAllMocks();
    await expectStopped(await grade(gradeReq(401, [CLEAN, inside])), want, "sam.jones");
  });

  it("checks brackets first: a detail outside them gets the brackets line, not the made-up one", async () => {
    await expectStopped(await reply(replyReq(401, REAL)), ownWorkStopLine("an email address"), "sam.jones");
  });

  it("the core loops do not ask for brackets", async () => {
    expect((await reply(replyReq(102, OWN))).status).toBe(200);
  });
});
