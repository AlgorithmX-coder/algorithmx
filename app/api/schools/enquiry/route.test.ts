import { beforeEach, describe, expect, it, vi } from "vitest";

/* The /schools enquiry. Since 2026-12-29 the phone number is required, sent
 * as one string with its country code ("+44 7700 900123"). */

const m = vi.hoisted(() => ({
  sendEmail: vi.fn(async () => undefined),
  create: vi.fn(async () => ({ id: "enq1" })),
  update: vi.fn(async () => ({})),
  opsAlert: vi.fn(async () => undefined),
}));

vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
vi.mock("@/app/lib/prisma", () => ({ prisma: { schoolEnquiry: { create: m.create, update: m.update } } }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: m.opsAlert }));
vi.mock("@/app/lib/rateLimit", () => ({
  RULES: { publicFormIp: {} },
  clientIp: () => "1.2.3.4",
  rateKey: (a: string, b: string) => `${a}:${b}`,
  hit: vi.fn(async () => ({ ok: true })),
  tooManyResponse: vi.fn(),
}));

import { POST } from "./route";

const post = (body: unknown) =>
  POST(new Request("http://x/api/schools/enquiry", { method: "POST", body: JSON.stringify(body) }));

const BASE = {
  name: "Jo Marsh",
  email: "jo@millbrook.example",
  phone: "+44 7700 900456",
  school: "Millbrook Primary",
  role: "head",
  phase: "primary",
  size: "100-300",
  message: "",
};

describe("POST /api/schools/enquiry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("needs a phone number we can call", async () => {
    const missing = await post({ ...BASE, phone: "" });
    expect(missing.status).toBe(400);
    expect((await missing.json()).error).toBe("Please add a phone number we can call you on.");
    expect((await post({ ...BASE, phone: "+44 12" })).status).toBe(400);
    expect((await post({ ...BASE, phone: "not a number" })).status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("saves the phone with its country code and puts it in the staff email", async () => {
    const res = await post(BASE);
    expect(res.status).toBe(200);
    const arg = (m.create.mock.calls[0] as unknown as [{ data: Record<string, unknown> }])[0];
    expect(arg.data).toMatchObject({ phone: "+44 7700 900456", school: "Millbrook Primary", phase: "primary" });
    const mail = (m.sendEmail.mock.calls[0] as unknown as [{ text: string; html: string }])[0];
    expect(mail.text).toContain("Phone: +44 7700 900456");
    expect(mail.html).toContain("+44 7700 900456");
    expect(m.update).toHaveBeenCalledWith({ where: { id: "enq1" }, data: { emailed: true } });
  });

  it("still checks the other required fields", async () => {
    expect((await post({ ...BASE, name: "" })).status).toBe(400);
    expect((await post({ ...BASE, email: "nope" })).status).toBe(400);
    expect((await post({ ...BASE, school: "" })).status).toBe(400);
    expect((await post({ ...BASE, phase: "nursery" })).status).toBe(400);
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("pretends success to a bot that fills the honeypot, and keeps nothing", async () => {
    const res = await post({ ...BASE, website: "http://spam.example" });
    expect(res.status).toBe(200);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("still succeeds when the email fails but the lead was saved", async () => {
    m.sendEmail.mockRejectedValueOnce(new Error("resend down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await post(BASE);
    expect(res.status).toBe(200);
    expect(m.opsAlert).toHaveBeenCalledTimes(1);
  });
});
