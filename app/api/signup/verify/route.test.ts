import { beforeEach, describe, expect, it, vi } from "vitest";

/* The second half of signing up. The tester grant follows the one launch
 * switch (app/lib/launchSwitch.ts): on during the tester period, off at
 * launch. Wrong codes count against the machine sending them. */

const m = vi.hoisted(() => ({ finishSignup: vi.fn(), grantEntitlement: vi.fn(), hit: vi.fn(), peek: vi.fn(), free: true }));
vi.mock("@/app/lib/pendingSignup", () => ({ finishSignup: m.finishSignup }));
vi.mock("@/app/lib/entitlements", () => ({ grantEntitlement: m.grantEntitlement }));
vi.mock("@/app/lib/rateLimit", () => ({
  RULES: { signupCodeFailIp: {} },
  clientIp: () => "127.0.0.1",
  rateKey: (...p: string[]) => p.join(":"),
  hit: m.hit,
  peek: m.peek,
  tooManyResponse: () => Response.json({ error: "Too many", rateLimited: true }, { status: 429 }),
}));
vi.mock("@/app/lib/launchSwitch", () => ({
  get TESTER_FREE_ACCESS() {
    return m.free;
  },
  CONSUMER_CHECKOUT_OPEN: false,
}));

import { POST } from "./route";

const verify = (body: unknown = { id: "p1", code: "123456" }) => POST(new Request("http://x/api/signup/verify", { method: "POST", body: JSON.stringify(body) }));
const created = (course: string | null, existing = false) => m.finishSignup.mockResolvedValue({ ok: true, userId: "u1", course, existing });

beforeEach(() => {
  vi.clearAllMocks();
  m.free = true;
  m.peek.mockResolvedValue({ ok: true });
  m.hit.mockResolvedValue({ ok: true });
});

describe("/api/signup/verify", () => {
  it("switch on: grants the course signed up through", async () => {
    created("desk-ready");
    expect((await verify()).status).toBe(201);
    expect(m.finishSignup).toHaveBeenCalledWith("p1", "123456");
    expect(m.grantEntitlement).toHaveBeenCalledWith("u1", "desk-ready", "MANUAL");
  });

  it("switch off, or a course outside the free list: the account and nothing else", async () => {
    m.free = false;
    created("desk-ready");
    expect((await verify()).status).toBe(201);
    m.free = true;
    created("ai-cleared");
    expect((await verify()).status).toBe(201);
    expect(m.grantEntitlement).not.toHaveBeenCalled();
  });

  it("an address that had an account: the course is added to it", async () => {
    created("desk-ready", true);
    const res = await verify();
    expect(res.status).toBe(201);
    expect((await res.json()).message).toBe("Course added");
    expect(m.grantEntitlement).toHaveBeenCalledWith("u1", "desk-ready", "MANUAL");
  });

  it("a grant that fails does not fail the sign-up", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    created("cyberstart");
    m.grantEntitlement.mockRejectedValueOnce(new Error("no product"));
    expect((await verify()).status).toBe(201);
  });

  it("a wrong code: 400, counted, and the last tries are named", async () => {
    m.finishSignup.mockResolvedValue({ ok: false, why: "wrong", left: 1 });
    const res = await verify();
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "That code isn't right. Check the email and try again. 1 try left.", reason: "wrong" });
    expect(m.hit).toHaveBeenCalledTimes(1);
  });

  it("run out: 400 and not counted; over: 410; already an account: 409", async () => {
    m.finishSignup.mockResolvedValue({ ok: false, why: "expired", left: 0 });
    expect((await verify()).status).toBe(400);
    m.finishSignup.mockResolvedValue({ ok: false, why: "gone", left: 0 });
    expect((await verify()).status).toBe(410);
    m.finishSignup.mockResolvedValue({ ok: false, why: "exists" });
    const res = await verify();
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe("ACCOUNT_EXISTS");
    expect(m.hit).not.toHaveBeenCalled();
  });

  it("a body with no attempt in it never reaches the database", async () => {
    expect((await verify({ code: "123456" })).status).toBe(410);
    expect((await verify(null)).status).toBe(410);
    expect((await verify({ id: { not: "" }, code: "1" })).status).toBe(410);
    expect(m.finishSignup).not.toHaveBeenCalled();
  });

  it("a machine over its limit is refused before the code is looked at", async () => {
    m.peek.mockResolvedValue({ ok: false });
    expect((await verify()).status).toBe(429);
    expect(m.finishSignup).not.toHaveBeenCalled();
  });
});
