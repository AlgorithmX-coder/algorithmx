import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMISSIONS_FROM, mailboxFor, SUPPORT_FROM } from "./mailSenders";
import { SCHOOLS_EMAIL, SCHOOLS_FROM } from "./schoolMail";

const h = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: h.send };
  },
}));

const MAIL = { to: "sam@example.com", subject: "Hello", html: "<p>Hello</p>" };

/* The default sender is read when the module loads, so each case loads it
   afresh with the environment it is about. */
async function send(opts: { from?: string; replyTo?: string } = {}) {
  vi.resetModules();
  const { sendEmail } = await import("./resend");
  await sendEmail({ ...MAIL, ...opts });
  return h.send.mock.calls[0][0] as { from: string; replyTo: string };
}

beforeEach(() => {
  h.send.mockReset();
  h.send.mockResolvedValue({ data: { id: "e1" }, error: null });
  delete (globalThis as { resend?: unknown }).resend;
  vi.stubEnv("RESEND_API_KEY", "test-key");
  vi.stubEnv("RESEND_FROM", undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe("who an email comes from and who a reply reaches", () => {
  it("sends from support@ on the .io domain, with replies to the support mailbox", async () => {
    const mail = await send();
    expect(mail.from).toBe("AlgorithmX <support@algorithmx.io>");
    expect(mail.replyTo).toBe("support@algorithmx.co.uk");
  });

  it("sends admissions emails from .io, with replies to the admissions mailbox", async () => {
    const mail = await send({ from: ADMISSIONS_FROM });
    expect(mail.from).toBe("AlgorithmX <admissions@algorithmx.io>");
    expect(mail.replyTo).toBe("admissions@algorithmx.co.uk");
  });

  it("keeps the reply-to a caller asked for, on either sender", async () => {
    expect((await send({ replyTo: "lead@example.com" })).replyTo).toBe("lead@example.com");
    h.send.mockClear();
    expect((await send({ from: ADMISSIONS_FROM, replyTo: "lead@example.com" })).replyTo).toBe("lead@example.com");
  });

  it("lets RESEND_FROM replace the default sender only", async () => {
    vi.stubEnv("RESEND_FROM", "AlgorithmX <hello@example.com>");
    const mail = await send();
    expect(mail.from).toBe("AlgorithmX <hello@example.com>");
    expect(mail.replyTo).toBe("support@algorithmx.co.uk");
    h.send.mockClear();
    expect((await send({ from: ADMISSIONS_FROM })).from).toBe(ADMISSIONS_FROM);
  });

  it("reads a bare address as well as a named one", () => {
    expect(mailboxFor("admissions@algorithmx.io")).toBe("admissions@algorithmx.co.uk");
    expect(mailboxFor(SUPPORT_FROM)).toBe("support@algorithmx.co.uk");
  });

  it("shows teachers the mailbox, not the sender", () => {
    expect(SCHOOLS_FROM).toBe("AlgorithmX <admissions@algorithmx.io>");
    expect(SCHOOLS_EMAIL).toBe("admissions@algorithmx.co.uk");
  });
});
