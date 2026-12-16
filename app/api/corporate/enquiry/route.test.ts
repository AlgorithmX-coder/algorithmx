import { beforeEach, describe, expect, it, vi } from "vitest";

/* The /corporate enquiry. We no longer ask which AI tools a company uses:
 * a page cached from before may still send them, and the enquiry must go
 * through without them appearing anywhere. */

const m = vi.hoisted(() => ({ sendEmail: vi.fn(async () => undefined) }));

vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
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

const BASE = { name: "Sam Rivers", email: "sam@harbour.example", company: "Harbour Practice", role: "it", size: "10-49", message: "Hello" };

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
});
