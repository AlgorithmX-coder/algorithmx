import { beforeEach, describe, expect, it, vi } from "vitest";

/* /api/cyber-awareness/summarise: "Summarise to notes" on a Cyber
 * Awareness Learn screen. Signed in, holding the course (entitlement and
 * enrolment, as the course home checks), within the daily allowance; every
 * model call counted as Cyber Awareness; the tidied highlight whenever the
 * model cannot answer. The model is mocked: no real call is made. */

const m = vi.hoisted(() => ({
  userId: "u1" as string | null,
  entitled: true,
  enrolled: true,
  over: false,
  noModel: false,
  stream: vi.fn(),
  recordModelCall: vi.fn(async () => {}),
  entitlementSlugs: [] as string[],
  enrolmentCourses: [] as string[],
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => (m.userId ? { user: { id: m.userId } } : null) }));
vi.mock("@/app/lib/entitlements", () => ({
  hasEntitlement: async (_u: string, slug: string) => {
    m.entitlementSlugs.push(slug);
    return m.entitled && slug === "cyber-awareness";
  },
}));
vi.mock("@/app/lib/aiCleared", () => ({
  CYBER_AWARENESS_SLUG: "cyber-awareness",
  getEnrolment: async (_u: string, course: string) => {
    m.enrolmentCourses.push(course);
    return m.enrolled && course === "cyber-awareness" ? { id: "e1" } : null;
  },
}));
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

const PASSAGE = "Most cyber attacks on a business start with a person,   not clever code.";
const post = (b: unknown) =>
  POST(new NextRequest("http://localhost/api/cyber-awareness/summarise", { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b), headers: { "content-type": "application/json" } }));

describe("/api/cyber-awareness/summarise", () => {
  beforeEach(() => {
    m.userId = "u1";
    m.entitled = true;
    m.enrolled = true;
    m.over = false;
    m.noModel = false;
    m.entitlementSlugs = [];
    m.enrolmentCourses = [];
    m.stream.mockReset();
    m.stream.mockImplementation(() => fakeStream(["- Most attacks start ", "with a person."]));
    m.recordModelCall.mockClear();
  });

  it("needs a signed-in account", async () => {
    m.userId = null;
    const r = await post({ title: "The Human Firewall", text: PASSAGE });
    expect(r.status).toBe(401);
    expect((await r.json()).error).toBe("Sign in to make notes.");
    expect(m.stream).not.toHaveBeenCalled();
  });

  it("needs the Cyber Awareness entitlement", async () => {
    m.entitled = false;
    const r = await post({ title: "The Human Firewall", text: PASSAGE });
    expect(r.status).toBe(403);
    expect((await r.json()).error).toBe("Cyber Awareness is not on your account.");
    expect(m.stream).not.toHaveBeenCalled();
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("needs a Cyber Awareness enrolment as well", async () => {
    m.enrolled = false;
    expect((await post({ title: "The Human Firewall", text: PASSAGE })).status).toBe(403);
    expect(m.stream).not.toHaveBeenCalled();
  });

  it("checks Cyber Awareness, not another course", async () => {
    await post({ title: "The Human Firewall", text: PASSAGE });
    expect(m.entitlementSlugs).toEqual(["cyber-awareness"]);
    expect(m.enrolmentCourses).toEqual(["cyber-awareness"]);
  });

  it("stops at the daily allowance, before the model", async () => {
    m.over = true;
    const r = await post({ title: "The Human Firewall", text: PASSAGE });
    expect(r.status).toBe(429);
    expect((await r.json()).error).toBe("allowance used");
    expect(m.stream).not.toHaveBeenCalled();
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("refuses a request it does not understand", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post({ title: "", text: PASSAGE })).status).toBe(400);
    expect((await post({ title: "T", text: "x".repeat(6001) })).status).toBe(400);
    expect(m.stream).not.toHaveBeenCalled();
  });

  it("streams the note and counts the call as Cyber Awareness", async () => {
    const r = await post({ title: "The Human Firewall", text: PASSAGE });
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.text()).toBe("- Most attacks start with a person.");
    expect(m.recordModelCall).toHaveBeenCalledTimes(1);
    expect(m.recordModelCall).toHaveBeenCalledWith("u1", "CYBER_AWARENESS", "summarise");
    const args = m.stream.mock.calls[0][0];
    expect(args.model).toBe("claude-sonnet-5-5");
    expect(args.messages).toEqual([{ role: "user", content: `Passage to turn into a note (from the lesson "The Human Firewall"):\n\n${PASSAGE}` }]);
  });

  it("hands back the tidied highlight when there is no model, and counts nothing", async () => {
    m.noModel = true;
    const r = await post({ title: "The Human Firewall", text: PASSAGE });
    expect(await r.text()).toBe("Most cyber attacks on a business start with a person, not clever code.");
    expect(m.recordModelCall).not.toHaveBeenCalled();
  });

  it("hands back the tidied highlight on an empty reply or a failed call", async () => {
    m.stream.mockImplementation(() => fakeStream([]));
    expect(await (await post({ title: "T", text: PASSAGE })).text()).toBe("Most cyber attacks on a business start with a person, not clever code.");
    m.stream.mockImplementation(() => {
      throw new Error("boom");
    });
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await (await post({ title: "T", text: PASSAGE })).text()).toBe("Most cyber attacks on a business start with a person, not clever code.");
    expect(err).toHaveBeenCalledWith("[cyber-awareness/summarise] model call failed:", "error");
    err.mockRestore();
  });
});
