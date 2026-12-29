import { beforeEach, describe, expect, it, vi } from "vitest";

/* Replying to an enquiry from /admin: the email is escaped, goes out with
 * Reply-To on the team inbox, and is stored only once it has been sent. */

const m = vi.hoisted(() => ({
  sendEmail: vi.fn(async () => ({ id: "re_1" })),
  findUnique: vi.fn(),
  msgCreate: vi.fn(async (a: { data: Record<string, unknown> }) => ({ id: "m1", createdAt: new Date("2026-12-29T10:00:00Z"), ...a.data })),
  enqUpdate: vi.fn(async () => ({})),
}));

vi.mock("@/app/lib/resend", () => ({ sendEmail: m.sendEmail }));
vi.mock("@/app/lib/prisma", () => {
  const tx = { enquiryMessage: { create: m.msgCreate }, schoolEnquiry: { update: m.enqUpdate } };
  return {
    prisma: {
      schoolEnquiry: { findUnique: m.findUnique, update: m.enqUpdate },
      enquiryMessage: { create: m.msgCreate },
      $transaction: async (fn: (t: typeof tx) => unknown) => fn(tx),
    },
  };
});

import { addTheirReply, bodyHtml, defaultSubject, sendEnquiryReply, teamInbox } from "./enquiryThread";

const ENQ = { id: "e1", kind: "company", school: "Harbour Accountants", email: "sam@harbour.example", message: "Twenty staff.", stage: "new", createdAt: new Date("2026-12-28T09:00:00Z") };

describe("enquiry replies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.findUnique.mockResolvedValue(ENQ);
  });

  it("escapes what staff type, and keeps paragraphs", () => {
    const html = bodyHtml("Hello <b>Sam</b>,\n\nLine one\nline two");
    expect(html).not.toContain("<b>");
    expect(html).toContain("&lt;b&gt;Sam&lt;/b&gt;");
    expect(html.match(/<p /g)?.length).toBe(2);
    expect(html).toContain("Line one<br>line two");
  });

  it("emails the enquirer with Reply-To on the team inbox, then stores it and moves the stage on", async () => {
    const r = await sendEnquiryReply({ id: "e1", subject: "", body: "Hello Sam", staffId: "staff1" });
    expect(r.ok).toBe(true);
    const mail = (m.sendEmail.mock.calls[0] as unknown as [{ to: string; replyTo: string; subject: string; text: string }])[0];
    expect(mail.to).toBe("sam@harbour.example");
    expect(mail.replyTo).toBe(teamInbox("company"));
    expect(mail.subject).toBe(defaultSubject("Harbour Accountants"));
    expect(mail.text).toContain("> Twenty staff.");
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ enquiryId: "e1", direction: "out", emailId: "re_1", staffId: "staff1" }) });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "talking" } });
  });

  it("stores nothing when the email fails", async () => {
    m.sendEmail.mockRejectedValueOnce(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const r = await sendEnquiryReply({ id: "e1", subject: "Hi", body: "Hello", staffId: "s" });
    expect(r).toMatchObject({ ok: false, status: 502 });
    expect(m.msgCreate).not.toHaveBeenCalled();
  });

  it("refuses an empty message and an unknown enquiry", async () => {
    expect(await sendEnquiryReply({ id: "e1", subject: "", body: "   ", staffId: "s" })).toMatchObject({ ok: false, status: 400 });
    m.findUnique.mockResolvedValueOnce(null);
    expect(await sendEnquiryReply({ id: "nope", subject: "", body: "Hi", staffId: "s" })).toMatchObject({ ok: false, status: 404 });
    expect(m.sendEmail).not.toHaveBeenCalled();
  });

  it("adds their reply without sending anything", async () => {
    const r = await addTheirReply({ id: "e1", body: "Thanks, March works.", staffId: "s" });
    expect(r.ok).toBe(true);
    expect(m.sendEmail).not.toHaveBeenCalled();
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ direction: "in", body: "Thanks, March works." }) });
  });
});
