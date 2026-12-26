import { beforeEach, describe, expect, it, vi } from "vitest";

/* The report route with the session, the limiter and the database
 * stubbed: who may send, what is kept, and the friendly limit. */

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  allowed: true,
  child: "child-1" as string | null,
  saved: [] as { userId: string; childProfileId: string | null; report: { note: string | null; course: string; path: string }; userAgent: string | null }[],
  alerts: 0,
  saveFails: false,
}));

vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));
vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/progressService", () => ({ resolveActiveChildProfileId: async () => h.child }));
vi.mock("@/app/lib/rateLimit", () => ({
  tooManyResponse: (_v: unknown, message: string) => Response.json({ error: message, rateLimited: true }, { status: 429 }),
}));
vi.mock("@/app/lib/problemReport.server", () => ({
  reportAllowed: async () => ({ ok: h.allowed, count: 1, retryAfterSec: 60 }),
  saveReport: async (input: (typeof h.saved)[number]) => {
    if (h.saveFails) throw new Error("db down");
    h.saved.push(input);
    return { id: "rep-1" };
  },
  readReporter: async () => ({ user: null, child: null }),
  reporterLine: () => "someone",
  alertSupport: async () => {
    h.alerts += 1;
    return "sent";
  },
}));

import { POST } from "./route";

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/problem-report", {
    method: "POST",
    headers: { "content-type": "application/json", "user-agent": "TestBrowser/1.0", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const adult = { course: "pro", kind: "STUCK", place: "Module 6, topic 2", path: "/pro/module6?topic=2&token=secret", note: "The button does nothing" };

beforeEach(() => {
  h.session = { user: { id: "user-1" } };
  h.allowed = true;
  h.child = "child-1";
  h.saved = [];
  h.alerts = 0;
  h.saveFails = false;
});

describe("POST /api/problem-report", () => {
  it("needs a signed-in account", async () => {
    h.session = null;
    const res = await POST(req(adult));
    expect(res.status).toBe(401);
    expect(h.saved).toHaveLength(0);
  });

  it("turns away a cross-site request", async () => {
    const res = await POST(req(adult, { "sec-fetch-site": "cross-site" }));
    expect(res.status).toBe(403);
  });

  it("refuses a body that is not a report", async () => {
    expect((await POST(req("not json"))).status).toBe(400);
    expect((await POST(req({ ...adult, kind: "RUDE" }))).status).toBe(400);
    expect((await POST(req({ ...adult, userId: "someone-else" }))).status).toBe(400);
    expect(h.saved).toHaveLength(0);
  });

  it("saves an adult report with its note, the session's account and the browser string", async () => {
    const res = await POST(req(adult));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(h.saved).toHaveLength(1);
    expect(h.saved[0].userId).toBe("user-1");
    expect(h.saved[0].childProfileId).toBeNull();
    expect(h.saved[0].report.note).toBe("The button does nothing");
    expect(h.saved[0].report.path).toBe("/pro/module6?topic=2");
    expect(h.saved[0].userAgent).toBe("TestBrowser/1.0");
    expect(h.alerts).toBe(1);
  });

  it("drops the note on a children's course and records the child", async () => {
    const res = await POST(req({ ...adult, course: "heroes", place: "Week 4, screen 7", path: "/lesson/4", note: "my address is 1 Oak Road" }));
    expect(res.status).toBe(200);
    expect(h.saved[0].report.note).toBeNull();
    expect(h.saved[0].childProfileId).toBe("child-1");
  });

  it("answers the limit kindly and saves nothing", async () => {
    h.allowed = false;
    const res = await POST(req(adult));
    expect(res.status).toBe(429);
    expect((await res.json()).error).toBe("You have sent a few reports already. Thank you, we are looking at them.");
    expect(h.saved).toHaveLength(0);
  });

  it("says so when it could not save, and sends no email", async () => {
    h.saveFails = true;
    const res = await POST(req(adult));
    expect(res.status).toBe(500);
    expect(h.alerts).toBe(0);
  });
});
