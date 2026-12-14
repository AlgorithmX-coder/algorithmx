import { beforeEach, describe, expect, it, vi } from "vitest";

/* A new address gets a code by email and no account (the account comes from
 * /api/signup/verify). An address that already has an account never gets a second one (one
 * account, every course): the right password says so, anything else is
 * ACCOUNT_EXISTS, and the check sits behind the sign-in limiter. */

const m = vi.hoisted(() => ({
  startSignup: vi.fn(),
  emailTaken: vi.fn(),
  findUserByEmail: vi.fn(),
  compare: vi.fn(),
  hit: vi.fn(),
  loginAllowed: vi.fn(),
  loginFailed: vi.fn(),
}));
vi.mock("@/app/lib/pendingSignup", () => ({ startSignup: m.startSignup }));
vi.mock("@/app/lib/rateLimit", () => ({
  RULES: { signupIp: {}, signupCodeEmail: {} },
  clientIp: () => "127.0.0.1",
  rateKey: (...p: string[]) => p.join(":"),
  hit: m.hit,
  loginAllowed: m.loginAllowed,
  loginFailed: m.loginFailed,
  tooManyResponse: () => Response.json({ error: "Too many", rateLimited: true }, { status: 429 }),
}));
vi.mock("@/app/lib/emailIdentity", () => ({
  normaliseEmail: (e: string) => e.trim().toLowerCase(),
  emailTaken: m.emailTaken,
  findUserByEmail: m.findUserByEmail,
}));
vi.mock("bcryptjs", () => ({ default: { hash: vi.fn(async () => "hashed"), compare: m.compare } }));

import { POST } from "./route";

const signup = (course: string, password = "Password!1", email = "t@example.invalid") =>
  POST(new Request("http://x/api/signup", { method: "POST", body: JSON.stringify({ name: "T", email, password, course }) }));

beforeEach(() => {
  vi.clearAllMocks();
  m.startSignup.mockResolvedValue("p1");
  m.emailTaken.mockResolvedValue(false);
  m.findUserByEmail.mockResolvedValue(null);
  m.compare.mockResolvedValue(false);
  m.hit.mockResolvedValue({ ok: true });
  m.loginAllowed.mockResolvedValue({ ok: true });
  m.loginFailed.mockResolvedValue({ ok: true });
});

describe("/api/signup with a new address", () => {
  it("emails a code and answers with the attempt, not an account", async () => {
    const res = await signup("desk-ready", "Password!1", "  T@Example.invalid ");
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ verify: true, id: "p1" });
    expect(m.startSignup).toHaveBeenCalledWith({ name: "T", preferredName: null, email: "t@example.invalid", hashedPassword: "hashed", course: "desk-ready" });
  });

  it("something that is not an address: 400 and no email", async () => {
    const res = await signup("desk-ready", "Password!1", "not-an-address");
    expect(res.status).toBe(400);
    expect(m.startSignup).not.toHaveBeenCalled();
  });

  it("too many codes to one address: 429 and no email", async () => {
    m.hit.mockImplementation(async (key: string) => ({ ok: !key.startsWith("signup-code-email") }));
    const res = await signup("desk-ready");
    expect(res.status).toBe(429);
    expect(m.startSignup).not.toHaveBeenCalled();
  });

  it("an email that will not send: 502, said plainly", async () => {
    m.startSignup.mockResolvedValue(null);
    const res = await signup("desk-ready");
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/couldn't send the email/);
  });
});

describe("/api/signup with an address that already has an account", () => {
  beforeEach(() => {
    m.emailTaken.mockResolvedValue(true);
  });

  it("a new address never touches the sign-in limiter", async () => {
    m.emailTaken.mockResolvedValue(false);
    const res = await signup("cyberexplorers");
    expect(res.status).toBe(202);
    expect(m.startSignup).toHaveBeenCalledTimes(1);
    expect(m.loginAllowed).not.toHaveBeenCalled();
  });

  it("the right password: 200 existing, nothing started", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(true);
    const res = await signup("cyberexplorers");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ existing: true });
    expect(m.compare).toHaveBeenCalledWith("Password!1", "stored");
    expect(m.startSignup).not.toHaveBeenCalled();
    expect(m.loginFailed).not.toHaveBeenCalled();
  });

  it("the wrong password: 409 ACCOUNT_EXISTS, counted as a failed sign-in", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(false);
    const res = await signup("cyberstart", "Wrong!Pass1");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "account-exists", code: "ACCOUNT_EXISTS" });
    expect(m.startSignup).not.toHaveBeenCalled();
    expect(m.loginFailed).toHaveBeenCalledWith("t@example.invalid", "127.0.0.1");
  });

  it("an account with no password on file: 409 ACCOUNT_EXISTS without comparing", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: null });
    const res = await signup("cyberstart");
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe("ACCOUNT_EXISTS");
    expect(m.compare).not.toHaveBeenCalled();
    expect(m.startSignup).not.toHaveBeenCalled();
  });

  it("the sign-in limiter is checked first, on the address and the IP: 429 and no compare", async () => {
    m.loginAllowed.mockResolvedValue({ ok: false, count: 10, retryAfterSec: 60 });
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(true);
    const res = await signup("cyberstart");
    expect(res.status).toBe(429);
    expect(m.loginAllowed).toHaveBeenCalledWith("t@example.invalid", "127.0.0.1");
    expect(m.compare).not.toHaveBeenCalled();
    expect(m.startSignup).not.toHaveBeenCalled();
  });

  it("the per-IP signup limiter still runs first", async () => {
    m.hit.mockResolvedValue({ ok: false, count: 21, retryAfterSec: 60 });
    const res = await signup("cyberstart");
    expect(res.status).toBe(429);
    expect(m.emailTaken).not.toHaveBeenCalled();
  });
});

describe("/api/signup preferred name (What should we call you?)", () => {
  const withPreferred = (preferredName: unknown) =>
    POST(new Request("http://x/api/signup", { method: "POST", body: JSON.stringify({ name: "Mrs Jane Smith", preferredName, email: "j@example.invalid", password: "Password!1", course: "ai-fluent" }) }));

  it("holds a cleaned preferred name for the new account", async () => {
    const res = await withPreferred("  <i>Jane</i> ");
    expect(res.status).toBe(202);
    expect(m.startSignup).toHaveBeenCalledWith({ name: "Mrs Jane Smith", email: "j@example.invalid", hashedPassword: "hashed", preferredName: "Jane", course: "ai-fluent" });
  });

  it("an empty or missing preferred name stores nothing", async () => {
    await withPreferred("   ");
    expect((m.startSignup.mock.calls[0][0] as { preferredName: unknown }).preferredName).toBeNull();
    await signup("ai-fluent");
    expect((m.startSignup.mock.calls[1][0] as { preferredName: unknown }).preferredName).toBeNull();
  });

  it("refuses one over 40 characters, and starts nothing", async () => {
    const res = await withPreferred("x".repeat(41));
    expect(res.status).toBe(400);
    expect(m.startSignup).not.toHaveBeenCalled();
  });
});
