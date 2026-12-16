import { beforeEach, describe, expect, it, vi } from "vitest";

/* Signing up with an emailed code: no account before the right code, five
 * tries per code, a code only works for the attempt it was sent for, and a
 * new code retires the old one. Runs against a small in-memory stand-in for
 * the one table involved. */

interface Row { id: string; email: string; name: string; preferredName: string | null; hashedPassword: string; course: string | null; codeHash: string; attempts: number; sends: number; expiresAt: Date; createdAt: Date }
type Where = { id?: string; email?: string; attempts?: { lt: number }; sends?: { lt: number }; expiresAt?: { gt: Date }; createdAt?: { lt: Date } };
type Data = Record<string, unknown>;

const h = vi.hoisted(() => ({ rows: new Map<string, unknown>(), users: [] as Record<string, unknown>[], mails: [] as { to: string; subject: string; html: string; text: string }[], failMail: false, failCreate: null as unknown }));
const rows = h.rows as Map<string, Row>;

vi.mock("@/app/lib/prisma", () => {
  const match = (r: Row, w: Where) =>
    (w.id === undefined || r.id === w.id) &&
    (w.email === undefined || r.email === w.email) &&
    (!w.attempts || r.attempts < w.attempts.lt) &&
    (!w.sends || r.sends < w.sends.lt) &&
    (!w.expiresAt || r.expiresAt > w.expiresAt.gt) &&
    (!w.createdAt || r.createdAt < w.createdAt.lt);
  const all = () => Array.from(h.rows.values()) as Row[];
  const pendingSignup = {
    create: async ({ data }: { data: Data }) => void h.rows.set(data.id as string, { attempts: 0, sends: 1, createdAt: new Date(), ...data }),
    findUnique: async ({ where }: { where: { id: string } }) => (h.rows.has(where.id) ? { ...(h.rows.get(where.id) as Row) } : null),
    updateMany: async ({ where, data }: { where: Where; data: Data }) => {
      const hit = all().filter((r) => match(r, where));
      for (const r of hit)
        for (const [k, v] of Object.entries(data)) {
          const rec = r as unknown as Data;
          rec[k] = v && typeof v === "object" && "increment" in v ? (rec[k] as number) + (v.increment as number) : v;
        }
      return { count: hit.length };
    },
    deleteMany: async ({ where }: { where: Where }) => {
      const hit = all().filter((r) => match(r, where));
      for (const r of hit) h.rows.delete(r.id);
      return { count: hit.length };
    },
  };
  const user = {
    update: async ({ where, data }: { where: { id: string }; data: Data }) => {
      const u = h.users.find((x) => x.id === where.id)!;
      Object.assign(u, data);
      return u;
    },
    create: async ({ data }: { data: Data }) => {
      if (h.failCreate) throw h.failCreate;
      const u = { id: `u${h.users.length + 1}`, ...data };
      h.users.push(u);
      return u;
    },
  };
  return { prisma: { pendingSignup, user, $transaction: (fn: (tx: unknown) => unknown) => fn({ pendingSignup, user }) } };
});
vi.mock("@/app/lib/emailIdentity", () => ({
  emailTaken: async (e: string) => h.users.some((u) => u.email === e),
  findUserByEmail: async (e: string) => h.users.find((u) => u.email === e) ?? null,
}));
vi.mock("@/app/lib/resend", async (orig) => ({
  ...(await orig<typeof import("@/app/lib/resend")>()),
  sendEmail: async (m: (typeof h.mails)[number]) => {
    if (h.failMail) throw new Error("down");
    h.mails.push(m);
    return { id: "e" };
  },
}));

import { Prisma } from "@prisma/client";
import { finishSignup, purgePendingSignups, resendCode, startSignup } from "./pendingSignup";
import { cleanCode } from "./signupCode";

const details = { name: "Mr Sam Carter", preferredName: "Sam" as string | null, email: "sam@example.invalid", hashedPassword: "hash-sam", course: "cyberstart" };
const lastCode = () => /(\d{6})/.exec(h.mails[h.mails.length - 1].subject)![1];
const wrongFor = (code: string) => (code === "000000" ? "111111" : "000000");
const start = async (d = details) => (await startSignup(d))!;

beforeEach(() => {
  process.env.AUTH_SECRET = "test-secret";
  rows.clear();
  h.users.length = 0;
  h.mails.length = 0;
  h.failMail = false;
  h.failCreate = null;
});

describe("signing up with an emailed code", () => {
  it("creates nothing until the code comes back, then a confirmed account", async () => {
    const id = await start();
    expect(h.users).toHaveLength(0);
    expect(h.mails[0].to).toBe("sam@example.invalid");

    const r = await finishSignup(id, lastCode());
    expect(r).toEqual({ ok: true, userId: "u1", course: "cyberstart", existing: false });
    expect(h.users[0]).toMatchObject({ email: "sam@example.invalid", name: "Mr Sam Carter", preferredName: "Sam", hashedPassword: "hash-sam" });
    expect(h.users[0].emailVerified).toBeInstanceOf(Date);
    expect(rows.size).toBe(0);
  });

  it("never stores the code itself, and puts nothing the person typed in the email", async () => {
    const id = await start({ ...details, name: "Click evil.example" });
    const code = lastCode();
    expect(JSON.stringify(rows.get(id))).not.toContain(code);
    expect(h.mails[0].html + h.mails[0].text + h.mails[0].subject).not.toContain("evil.example");
    expect(h.mails[0].text).toContain(code);
  });

  it("reads a code pasted with spaces or a dash", async () => {
    expect(cleanCode(" 123 456 ")).toBe("123456");
    expect(cleanCode("123-456")).toBe("123456");
    const id = await start();
    const c = lastCode();
    expect((await finishSignup(id, `${c.slice(0, 3)} ${c.slice(3)}`)).ok).toBe(true);
  });

  it("five wrong codes spend it: even the right one is refused after that", async () => {
    const id = await start();
    const code = lastCode();
    const seen = [];
    for (let i = 0; i < 5; i++) seen.push(await finishSignup(id, wrongFor(code)));
    expect(seen.map((r) => !r.ok && r.why)).toEqual(["wrong", "wrong", "wrong", "wrong", "spent"]);
    expect(await finishSignup(id, code)).toMatchObject({ ok: false, why: "spent" });
    expect(h.users).toHaveLength(0);
  });

  it("tries sent all at once get no more than five", async () => {
    const id = await start();
    const wrong = wrongFor(lastCode());
    const rs = await Promise.all(Array.from({ length: 30 }, () => finishSignup(id, wrong)));
    expect(rs.every((r) => !r.ok)).toBe(true);
    expect(rows.get(id)!.attempts).toBe(5);
  });

  it("an old code has run out, and a new one works", async () => {
    const id = await start();
    const old = lastCode();
    rows.get(id)!.expiresAt = new Date(Date.now() - 1);
    expect(await finishSignup(id, old)).toMatchObject({ ok: false, why: "expired" });
    expect(await resendCode(id)).toBe("sent");
    expect((await finishSignup(id, lastCode())).ok).toBe(true);
  });

  it("a new code retires the old one and gives five fresh tries", async () => {
    const id = await start();
    const old = lastCode();
    for (let i = 0; i < 5; i++) await finishSignup(id, wrongFor(old));
    await resendCode(id);
    const fresh = lastCode();
    if (fresh !== old) expect(await finishSignup(id, old)).toMatchObject({ ok: false, why: "wrong" });
    expect((await finishSignup(id, fresh)).ok).toBe(true);
  });

  it("sends at most five codes for one sign-up", async () => {
    const id = await start();
    for (let i = 0; i < 4; i++) expect(await resendCode(id)).toBe("sent");
    expect(await resendCode(id)).toBe("max");
    expect(h.mails).toHaveLength(5);
  });

  it("a code only works for the attempt it was sent for", async () => {
    const mine = await start();
    const myCode = lastCode();
    const theirs = await start({ ...details, hashedPassword: "hash-stranger" });
    const theirCode = lastCode();
    if (myCode !== theirCode) expect((await finishSignup(theirs, myCode)).ok).toBe(false);
    expect((await finishSignup(mine, myCode)).ok).toBe(true);
    expect(h.users[0].hashedPassword).toBe("hash-sam");
    /* and the other attempt is finished with */
    expect(await finishSignup(theirs, theirCode)).toMatchObject({ ok: false, why: "gone" });
  });

  it("a used code, or an attempt that never was, creates nothing", async () => {
    const id = await start();
    const code = lastCode();
    await finishSignup(id, code);
    expect(await finishSignup(id, code)).toMatchObject({ ok: false, why: "gone" });
    expect(await finishSignup("nope", "123456")).toMatchObject({ ok: false, why: "gone" });
    expect(await resendCode("nope")).toBe("gone");
    expect(h.users).toHaveLength(1);
  });

  it("an address with an account: the code adds the course to it and sets the new password", async () => {
    h.users.push({ id: "u0", email: details.email, hashedPassword: "hash-old", role: "learner", emailVerified: null });
    const id = await start();
    const mail = h.mails[h.mails.length - 1];
    expect(mail.text).toContain("add the course to your AlgorithmX account");
    expect(mail.text).toContain("your password stays the same");
    expect(await finishSignup(id, wrongFor(lastCode()))).toMatchObject({ ok: false, why: "wrong" });
    expect(h.users[0].hashedPassword).toBe("hash-old");

    expect(await finishSignup(id, lastCode())).toEqual({ ok: true, userId: "u0", course: "cyberstart", existing: true });
    expect(h.users).toHaveLength(1);
    expect(h.users[0].hashedPassword).toBe("hash-sam");
    expect(h.users[0].passwordChangedAt).toBeInstanceOf(Date);
    expect(h.users[0].emailVerified).toBeInstanceOf(Date);
    expect(rows.size).toBe(0);
    expect(await finishSignup(id, lastCode())).toMatchObject({ ok: false, why: "gone" });
  });

  it("a new address gets the new-account email", async () => {
    await start();
    expect(h.mails[0].text).toContain("finish creating your AlgorithmX account");
  });

  it("a pupil account is never changed by a code", async () => {
    h.users.push({ id: "p0", email: details.email, hashedPassword: "hash-pupil", role: "pupil" });
    const id = await start();
    expect(await finishSignup(id, lastCode())).toEqual({ ok: false, why: "exists" });
    expect(h.users[0].hashedPassword).toBe("hash-pupil");
  });

  it("an account made by someone else at the same moment says so", async () => {
    const again = await start();
    h.failCreate = new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "x" });
    expect(await finishSignup(again, lastCode())).toEqual({ ok: false, why: "exists" });
  });

  it("an email that will not send leaves nothing behind", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    h.failMail = true;
    expect(await startSignup(details)).toBeNull();
    expect(rows.size).toBe(0);
  });

  it("unfinished sign-ups are gone after a day", async () => {
    const old = await start();
    rows.get(old)!.createdAt = new Date(Date.now() - 25 * 36e5);
    const fresh = await start({ ...details, email: "new@example.invalid" });
    expect(Array.from(rows.keys())).toEqual([fresh]);
    expect(await purgePendingSignups(Date.now() + 25 * 36e5)).toBe(1);
  });
});
