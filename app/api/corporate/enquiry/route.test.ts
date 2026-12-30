import { beforeEach, describe, expect, it, vi } from "vitest";

/* The /corporate enquiry. We no longer ask which AI tools a company uses:
 * a page cached from before may still send them, and the enquiry must go
 * through without them appearing anywhere. */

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
  POST(new Request("http://x/api/corporate/enquiry", { method: "POST", body: JSON.stringify(body) }));

const BASE = { name: "Sam Rivers", email: "sam@harbour.example", phone: "+44 7700 900123", company: "Harbour Practice", role: "it", size: "10-49", message: "Hello" };

describe("POST /api/corporate/enquiry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  it("sends the enquiry with no AI tools line", async () => {
    const res = await post(BASE);
    expect(res.status).toBe(200);
    expect(m.sendEmail).toHaveBeenCalledTimes(1);
    const mail = (m.sendEmail.mock.calls[0] as unknown as [{ text: string; html: string }])[0];
    expect(mail.text).toContain("Headcount: 10 to 49 staff");
    expect(mail.text).not.toMatch(/AI tools/i);
    expect(mail.html).not.toMatch(/AI tools/i);
  });

  it("an old cached page that still sends tools goes through, and the tools are ignored", async () => {
    const res = await post({ ...BASE, tools: ["copilot", "chatgpt"] });
    expect(res.status).toBe(200);
    const mail = (m.sendEmail.mock.calls[0] as unknown as [{ text: string; html: string }])[0];
    expect(mail.text).not.toMatch(/Copilot|ChatGPT|AI tools/);
    expect(mail.html).not.toMatch(/Copilot|ChatGPT|AI tools/);
    const logged = JSON.stringify((console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls);
    expect(logged).not.toMatch(/copilot|chatgpt|tools/i);
  });

  it("still checks the required fields", async () => {
    expect((await post({ ...BASE, name: "" })).status).toBe(400);
    expect((await post({ ...BASE, email: "nope" })).status).toBe(400);
    expect((await post({ ...BASE, company: "" })).status).toBe(400);
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("needs a phone number we can call", async () => {
    const missing = await post({ ...BASE, phone: "" });
    expect(missing.status).toBe(400);
    expect((await missing.json()).error).toBe("Please add a phone number we can call you on.");
    const absent = { ...BASE } as Record<string, unknown>;
    delete absent.phone;
    expect((await post(absent)).status).toBe(400);
    expect((await post({ ...BASE, phone: "+44 12" })).status).toBe(400);
    expect((await post({ ...BASE, phone: "call me maybe" })).status).toBe(400);
    expect(m.create).not.toHaveBeenCalled();
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("saves the phone with its country code and puts it in the staff email", async () => {
    const res = await post(BASE);
    expect(res.status).toBe(200);
    const arg = (m.create.mock.calls[0] as unknown as [{ data: Record<string, unknown> }])[0];
    expect(arg.data.phone).toBe("+44 7700 900123");
    const mail = (m.sendEmail.mock.calls[0] as unknown as [{ text: string; html: string }])[0];
    expect(mail.text).toContain("Phone: +44 7700 900123");
    expect(mail.html).toContain("+44 7700 900123");
  });

  it("saves the enquiry as a company lead before emailing it", async () => {
    const res = await post(BASE);
    expect(res.status).toBe(200);
    expect(m.create).toHaveBeenCalledTimes(1);
    const arg = (m.create.mock.calls[0] as unknown as [{ data: Record<string, unknown> }])[0];
    expect(arg.data).toMatchObject({ kind: "company", school: "Harbour Practice", role: "it", size: "10-49", email: "sam@harbour.example" });
    expect(m.update).toHaveBeenCalledWith({ where: { id: "enq1" }, data: { emailed: true } });
  });

  it("still succeeds when the email fails but the lead was saved", async () => {
    m.sendEmail.mockRejectedValueOnce(new Error("resend down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await post(BASE);
    expect(res.status).toBe(200);
    expect(m.opsAlert).toHaveBeenCalledTimes(1);
  });

  it("reports failure only when the lead was neither saved nor emailed", async () => {
    m.create.mockRejectedValueOnce(new Error("db down"));
    m.sendEmail.mockRejectedValueOnce(new Error("resend down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await post(BASE);
    expect(res.status).toBe(502);
  });
});
