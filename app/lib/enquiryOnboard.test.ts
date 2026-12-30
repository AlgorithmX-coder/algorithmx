import { beforeEach, describe, expect, it, vi } from "vitest";

/* Onboard from a paid company invoice: the company is made once, with the
 * seats the invoice paid for, ticked paid, and its lead emailed; a lead who
 * already runs a company gets the seats added to it; nothing happens twice. */

const m = vi.hoisted(() => ({
  invFindUnique: vi.fn(),
  invUpdateMany: vi.fn(async () => ({ count: 1 })),
  invUpdate: vi.fn(async () => ({})),
  invFindFirst: vi.fn(async () => null as null | { orgId: string }),
  orgFindFirst: vi.fn(),
  orgUpdate: vi.fn(async () => ({})),
  seatFindFirst: vi.fn(async () => null as unknown),
  msgCreate: vi.fn(async () => ({})),
  enqUpdate: vi.fn(async () => ({})),
  createFirm: vi.fn(async (a: { name: string; seatsPurchased: number }) => ({ org: { id: "o1", slug: "harbour", name: a.name }, emailed: true, link: "x", token: "t", teamLink: null })),
  sendSeatsAdded: vi.fn(async () => ({ id: "em" })),
  opsAlert: vi.fn(async () => {}),
}));

vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    enquiryInvoice: { findUnique: m.invFindUnique, updateMany: m.invUpdateMany, update: m.invUpdate, findFirst: m.invFindFirst },
    organisation: { findFirst: m.orgFindFirst, update: m.orgUpdate },
    seat: { findFirst: m.seatFindFirst },
    enquiryMessage: { create: m.msgCreate },
    schoolEnquiry: { update: m.enqUpdate },
    $transaction: async (ops: unknown[]) => Promise.all(ops),
  },
}));
vi.mock("@/app/lib/aiClearedOps", () => ({ createFirm: m.createFirm }));
vi.mock("@/app/lib/aiClearedAdmin", () => ({ sendSeatsAdded: m.sendSeatsAdded }));
vi.mock("@/app/lib/firmTeamLink", () => ({ ensureTeamLink: async () => ({ token: "tok", domain: null }), teamJoinUrl: (o: string, t: string) => `${o}/join/${t}` }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: m.opsAlert }));
vi.mock("@/app/lib/enquiryThread", () => ({ teamInbox: () => "admissions@algorithmx.co.uk" }));

import { checkOnboard, onboardFromInvoice } from "./enquiryOnboard";

const PAID = { id: "i1", enquiryId: "e1", number: "AX-0007", status: "paid", units: 25, totalPence: 172500, paidAt: new Date("2026-12-29T12:00:00Z"), onboardedAt: null, enquiry: { id: "e1", kind: "company", role: "it", name: "Sam Reed" } };
const ARGS = { invoiceId: "i1", firmName: " Harbour Accountants ", adminEmail: "Sam@Harbour.example", staffId: "staff1", staffName: "Asad", origin: "https://algorithmx.io" };

describe("onboarding a company from its invoice", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.invUpdateMany.mockResolvedValue({ count: 1 });
    m.invFindFirst.mockResolvedValue(null);
    m.seatFindFirst.mockResolvedValue(null);
  });

  it("checks the form", () => {
    expect(checkOnboard("Harbour", "sam@harbour.example")).toBeNull();
    expect(checkOnboard(" ", "sam@harbour.example")).toMatch(/name/);
    expect(checkOnboard("Harbour", "sam")).toMatch(/email/);
  });

  it("makes the company with the paid seats, ticks it paid, links it and notes it", async () => {
    m.invFindUnique.mockResolvedValue(PAID);
    const r = await onboardFromInvoice(ARGS);
    expect(r).toMatchObject({ ok: true, created: true, slug: "harbour", seats: 25, total: 25, emailed: true });
    expect(m.invUpdateMany).toHaveBeenCalledWith({ where: { id: "i1", status: "paid", onboardedAt: null }, data: { onboardedAt: expect.any(Date) } });
    expect(m.createFirm).toHaveBeenCalledWith(expect.objectContaining({ name: "Harbour Accountants", seatsPurchased: 25, adminEmail: "sam@harbour.example", contactName: "Sam Reed", staffEmail: "admissions@algorithmx.co.uk" }));
    expect(m.orgUpdate).toHaveBeenCalledWith({ where: { id: "o1" }, data: { paidAt: PAID.paidAt, paidById: "staff1" } });
    expect(m.invUpdate).toHaveBeenCalledWith({ where: { id: "i1" }, data: { orgId: "o1" } });
    expect(m.msgCreate).toHaveBeenCalledWith({ data: expect.objectContaining({ direction: "note", body: expect.stringContaining("Set up Harbour Accountants with 25 Cyber Secured seats, from invoice AX-0007") }) });
    expect(m.enqUpdate).toHaveBeenCalledWith({ where: { id: "e1" }, data: { stage: "onboarded" } });
    expect(m.sendSeatsAdded).not.toHaveBeenCalled();
  });

  it("adds the seats to the company the lead already runs", async () => {
    m.invFindUnique.mockResolvedValue(PAID);
    m.seatFindFirst.mockResolvedValue({ org: { id: "o9", name: "Harbour", slug: "harbour", seatsPurchased: 10 } });
    const r = await onboardFromInvoice(ARGS);
    expect(r).toMatchObject({ ok: true, created: false, total: 35 });
    expect(m.createFirm).not.toHaveBeenCalled();
    expect(m.orgUpdate).toHaveBeenCalledWith({ where: { id: "o9" }, data: { seatsPurchased: { increment: 25 }, paidAt: PAID.paidAt, paidById: "staff1" } });
    expect(m.sendSeatsAdded).toHaveBeenCalledWith(expect.objectContaining({ to: "sam@harbour.example", seats: 25, total: 35, teamLink: "https://algorithmx.io/join/tok" }));
  });

  it("tops up the company an earlier invoice on this enquiry set up", async () => {
    m.invFindUnique.mockResolvedValue(PAID);
    m.invFindFirst.mockResolvedValue({ orgId: "o9" });
    m.orgFindFirst.mockResolvedValue({ id: "o9", name: "Harbour", slug: "harbour", seatsPurchased: 25 });
    const r = await onboardFromInvoice({ ...ARGS, adminEmail: "someone.else@harbour.example" });
    expect(r).toMatchObject({ ok: true, created: false, total: 50 });
    expect(m.seatFindFirst).not.toHaveBeenCalled();
  });

  it("refuses an unpaid invoice, a school, and a second press", async () => {
    m.invFindUnique.mockResolvedValueOnce({ ...PAID, status: "open" });
    expect(await onboardFromInvoice(ARGS)).toMatchObject({ ok: false, status: 409, error: expect.stringMatching(/paid first/) });
    m.invFindUnique.mockResolvedValueOnce({ ...PAID, enquiry: { ...PAID.enquiry, kind: "school" } });
    expect(await onboardFromInvoice(ARGS)).toMatchObject({ ok: false, status: 409 });
    m.invFindUnique.mockResolvedValueOnce(PAID);
    m.invUpdateMany.mockResolvedValueOnce({ count: 0 });
    expect(await onboardFromInvoice(ARGS)).toMatchObject({ ok: false, status: 409, error: expect.stringMatching(/already/) });
    expect(m.createFirm).not.toHaveBeenCalled();
  });

  it("hands the claim back if the company could not be made", async () => {
    m.invFindUnique.mockResolvedValue(PAID);
    m.createFirm.mockRejectedValueOnce(new Error("db down"));
    const r = await onboardFromInvoice(ARGS);
    expect(r).toMatchObject({ ok: false, status: 502 });
    expect(m.invUpdate).toHaveBeenCalledWith({ where: { id: "i1" }, data: { onboardedAt: null } });
    expect(m.msgCreate).not.toHaveBeenCalled();
  });
});
