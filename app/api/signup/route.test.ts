import { beforeEach, describe, expect, it, vi } from "vitest";

/* Signup's free course grant follows the one launch switch
 * (app/lib/launchSwitch.ts): on during the tester period, off at launch.
 * An address that already has an account never gets a second one (one
 * account, every course): the right password says so, anything else is
 * ACCOUNT_EXISTS, and the check sits behind the sign-in limiter. */

const m = vi.hoisted(() => ({
  findUnique: vi.fn(),
  create: vi.fn(),
  grantEntitlement: vi.fn(),
  emailTaken: vi.fn(),
  findUserByEmail: vi.fn(),
  compare: vi.fn(),
  hit: vi.fn(),
  loginAllowed: vi.fn(),
  loginFailed: vi.fn(),
  free: true,
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: { user: { findUnique: m.findUnique, create: m.create } } }));
vi.mock("@/app/lib/entitlements", () => ({ grantEntitlement: m.grantEntitlement }));
vi.mock("@/app/lib/rateLimit", () => ({
  RULES: { signupIp: {} },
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
vi.mock("@/app/lib/launchSwitch", () => ({
  get TESTER_FREE_ACCESS() {
    return m.free;
  },
  CONSUMER_CHECKOUT_OPEN: false,
}));

import { POST } from "./route";

const signup = (course: string, password = "Password!1") =>
  POST(new Request("http://x/api/signup", { method: "POST", body: JSON.stringify({ name: "T", email: "t@example.invalid", password, course }) }));

beforeEach(() => {
  vi.clearAllMocks();
  m.findUnique.mockResolvedValue(null);
  m.create.mockResolvedValue({ id: "u1" });
  m.emailTaken.mockResolvedValue(false);
  m.findUserByEmail.mockResolvedValue(null);
  m.compare.mockResolvedValue(false);
  m.hit.mockResolvedValue({ ok: true });
  m.loginAllowed.mockResolvedValue({ ok: true });
  m.loginFailed.mockResolvedValue({ ok: true });
});

describe("/api/signup free course grant", () => {
  it("switch on: grants the course signed up through", async () => {
    m.free = true;
    const res = await signup("desk-ready");
    expect(res.status).toBe(201);
    expect(m.grantEntitlement).toHaveBeenCalledWith("u1", "desk-ready", "MANUAL");
  });

  it("switch off: creates the account and grants nothing", async () => {
    m.free = false;
    const res = await signup("desk-ready");
    expect(res.status).toBe(201);
    expect(m.grantEntitlement).not.toHaveBeenCalled();
  });

  it("switch on: a course outside the free list is not granted", async () => {
    m.free = true;
    await signup("ai-cleared");
    expect(m.grantEntitlement).not.toHaveBeenCalled();
  });
});

describe("/api/signup with an address that already has an account", () => {
  beforeEach(() => {
    m.free = true;
    m.emailTaken.mockResolvedValue(true);
  });

  it("a new address is still created as before", async () => {
    m.emailTaken.mockResolvedValue(false);
    const res = await signup("cyberexplorers");
    expect(res.status).toBe(201);
    expect(m.create).toHaveBeenCalledTimes(1);
    expect(m.loginAllowed).not.toHaveBeenCalled();
  });

  it("the right password: 200 existing, nothing created, nothing granted", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(true);
    const res = await signup("cyberexplorers");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ existing: true });
    expect(m.compare).toHaveBeenCalledWith("Password!1", "stored");
    expect(m.create).not.toHaveBeenCalled();
    expect(m.grantEntitlement).not.toHaveBeenCalled();
    expect(m.loginFailed).not.toHaveBeenCalled();
  });

  it("the wrong password: 409 ACCOUNT_EXISTS, counted as a failed sign-in", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(false);
    const res = await signup("cyberstart", "Wrong!Pass1");
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({ error: "account-exists", code: "ACCOUNT_EXISTS" });
    expect(m.create).not.toHaveBeenCalled();
    expect(m.grantEntitlement).not.toHaveBeenCalled();
    expect(m.loginFailed).toHaveBeenCalledWith("t@example.invalid", "127.0.0.1");
  });

  it("an account with no password on file: 409 ACCOUNT_EXISTS without comparing", async () => {
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: null });
    const res = await signup("cyberstart");
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe("ACCOUNT_EXISTS");
    expect(m.compare).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
  });

  it("the sign-in limiter is checked first, on the address and the IP: 429 and no compare", async () => {
    m.loginAllowed.mockResolvedValue({ ok: false, count: 10, retryAfterSec: 60 });
    m.findUserByEmail.mockResolvedValue({ id: "u0", hashedPassword: "stored" });
    m.compare.mockResolvedValue(true);
    const res = await signup("cyberstart");
    expect(res.status).toBe(429);
    expect(m.loginAllowed).toHaveBeenCalledWith("t@example.invalid", "127.0.0.1");
    expect(m.compare).not.toHaveBeenCalled();
    expect(m.create).not.toHaveBeenCalled();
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

  it("stores a cleaned preferred name on the new account", async () => {
    const res = await withPreferred("  <i>Jane</i> ");
    expect(res.status).toBe(201);
    expect(m.create).toHaveBeenCalledWith({ data: { name: "Mrs Jane Smith", email: "j@example.invalid", hashedPassword: "hashed", preferredName: "Jane" } });
  });

  it("an empty or missing preferred name stores nothing", async () => {
    await withPreferred("   ");
    expect((m.create.mock.calls[0][0] as { data: { preferredName: unknown } }).data.preferredName).toBeNull();
    await signup("ai-fluent");
    expect((m.create.mock.calls[1][0] as { data: { preferredName: unknown } }).data.preferredName).toBeNull();
  });

  it("refuses one over 40 characters, and creates nothing", async () => {
    const res = await withPreferred("x".repeat(41));
    expect(res.status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
  });
});
