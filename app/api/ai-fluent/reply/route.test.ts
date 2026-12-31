import { beforeEach, describe, expect, it, vi } from "vitest";

/* The practice data check runs on every send, before the model, the
 * allowance and the scripted reply. The model client is mocked. */

const m = vi.hoisted(() => ({
  stream: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
  noPack: false,
  noModel: false,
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
  anthropicClient: () => (m.noModel ? null : { messages: { stream: m.stream } }),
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
import { fluentEdition } from "@/app/lib/aiCleared";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { practisesOf, type LoopPractise } from "@/app/ai-cleared/engine/types";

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
  m.noModel = false;
  vi.mocked(fluentEdition).mockResolvedValue({ id: "e1", edition: 1 } as never);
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

/* With no model, a refusal or an outage, the learner gets the reply
 * written for the turn they are on, found on the server from the
 * practice's own turns. */
describe("POST /api/ai-fluent/reply: the reply with no model", () => {
  const loopOf = (n: number, practise: number) => practisesOf(getFluentModule(n)!.tracks.general!)[practise] as LoopPractise;
  const flat = (n: number, practise: number, turn: number) => loopOf(n, practise).turns[turn].scripted!.flat!;
  const BARE = "Do this one.";
  const library = () => vi.mocked(fluentEdition).mockResolvedValue({ id: "e1", edition: 2 } as never);
  const send = async (over: Record<string, unknown>) => {
    const res = await POST(req(body({ prompt: BARE, ...over })));
    expect(res.status).toBe(200);
    return res.text();
  };

  it("serves each library loop turn its own reply", async () => {
    library();
    m.noModel = true;
    expect(await send({ module: 101, practise: 1, turn: 0 })).toBe(flat(101, 1, 0));
    expect(await send({ module: 102, practise: 0, turn: 0 })).toBe(flat(102, 0, 0));
    expect(await send({ module: 102, practise: 0, turn: 1, history: [{ role: "user", text: "Tidy the notes." }, { role: "assistant", text: "Done." }] })).toBe(flat(102, 0, 1));
    expect(await send({ module: 102, practise: 2, turn: 0 })).toBe(flat(102, 2, 0));
    expect(await send({ module: 401, practise: 1, turn: 0 })).toBe(flat(401, 1, 0));
    expect(await send({ module: 401, practise: 1, turn: 1, history: [{ role: "user", text: "Draft it." }, { role: "assistant", text: "Done." }] })).toBe(flat(401, 1, 1));
    expect(m.stream).not.toHaveBeenCalled();
  });

  it("uses the turn the player sent when there is no history to count", async () => {
    library();
    m.noModel = true;
    /* 102's first practice after a new chat: no history, second turn */
    expect(await send({ module: 102, practise: 0, turn: 1 })).toBe(flat(102, 0, 1));
    /* no index sent: the learner's turns in the history */
    expect(await send({ module: 102, practise: 0, history: [{ role: "user", text: "Tidy the notes." }, { role: "assistant", text: "Done." }] })).toBe(flat(102, 0, 1));
    /* an index past the last turn stays on the last turn */
    expect(await send({ module: 102, practise: 0, turn: 9 })).toBe(flat(102, 0, 1));
  });

  it("serves the turn's reply on a refusal and on an outage", async () => {
    library();
    m.stream.mockImplementation(() => ({
      async *[Symbol.asyncIterator]() {},
      finalMessage: async () => ({ stop_reason: "refusal", usage: { output_tokens: 0 } }),
    }));
    expect(await send({ module: 102, practise: 2, turn: 0 })).toBe(flat(102, 2, 0));
    m.stream.mockImplementation(() => {
      throw new Error("down");
    });
    expect(await send({ module: 101, practise: 1, turn: 0 })).toBe(flat(101, 1, 0));
  });

  it("gives an edition 1 turn a reply that names nothing", async () => {
    m.noModel = true;
    for (const n of [1, 2, 7, 8]) {
      const text = await send({ module: n, practise: 0, turn: 1 });
      expect(text).not.toMatch(/overdue|disputed|escalate|balance/i);
      expect(text.replace(/^\d+\. /gm, "")).not.toMatch(/\d/);
    }
  });
});
