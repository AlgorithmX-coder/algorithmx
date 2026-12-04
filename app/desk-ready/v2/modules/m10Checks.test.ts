import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { fileUrl } from "../win11/edge/edgeController";
import { docTotals, pence, type PaperDoc } from "../win11/edge/paper";
import { emptyWeb, type CourierBooking, type LeaveRequest, type WebState } from "../win11/web/webState";
import type { ScreenWin } from "../win11/screen";
import * as D from "./m10Data";
import { M10_DO, M10_SIM_STEPS } from "./m10Steps";
import { numberSlip, returnReason } from "./m10Checks";
import { NOW, kit, type Kit } from "./xlTestKit";

/* Module 10's strict checks: the right work passes, and every careless
 * attempt the brief lists is refused with a reason that names the slip.
 * Excel work runs on the REAL practice computer (headless); the websites,
 * windows and phone are given to the checks as the simulator reports them. */

const step = (id: string) => M10_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M10_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    if (i < 0) continue;
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.kind === "sim" && s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");

/* a step's check, on a context made by hand */
const judgeCtx = (id: string, c: Partial<StepCtx>) => step(id).check({ events: [], raw: [], now: NOW, ...c } as StepCtx);
const ev = (...es: Record<string, unknown>[]) => es.map((e, i) => ({ ...e, t: i + 1 })) as unknown as SimEvent[];

/* Excel work, on the real practice computer */
const open = (id: string, path: string) => {
  const k = kit(seedFor(id));
  k.openFile(path);
  return k;
};
const judge = (id: string, k: Kit) => step(id).check({ ...k.ctx(), now: NOW });
const row = (k: Kit, start: string, vals: (string | number)[]) => {
  const col0 = start.charCodeAt(0);
  const r = start.slice(1);
  vals.forEach((v, i) => {
    if (v !== "") k.type(`${String.fromCharCode(col0 + i)}${r}`, String(v));
  });
  return k;
};

describe("Module 10 steps are well formed", () => {
  it("every step has hints, a Show me target and a Do it for me the practice computer knows", () => {
    const desk = ["openFile", "snapWindow", "snapAssist", "focus"];
    const known = new Set([...EDGE_ACTIONS, ...EXCEL_ACTIONS, ...MAIL_ACTIONS, ...TEAMS_ACTIONS, ...desk]);
    for (const s of M10_SIM_STEPS) {
      expect(s.hints.length, s.id).toBeGreaterThanOrEqual(2);
      expect(s.showMe, s.id).toBeTruthy();
      /* the pinned taskbar buttons (win11/Shell.tsx): taskbar.app.* is only for extra apps */
      if (String(s.showMe).startsWith("taskbar.")) expect(["taskbar.explorer", "taskbar.edge", "taskbar.outlook", "taskbar.word", "taskbar.excel", "taskbar.teams"], s.id).toContain(s.showMe);
      expect(s.perform.length, s.id).toBeGreaterThan(0);
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("each lesson's first step lays out its own work", () => {
    for (const d of M10_DO) expect((d.steps[0] as SimStep).seed?.needs, d.format).toBeTruthy();
  });
  it("no em-dashes in anything the learner reads", () => {
    for (const s of M10_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done]) expect(t, s.id).not.toMatch(/—/);
  });
});

describe("the paperwork adds up to the penny", () => {
  const sums = (d: PaperDoc) => {
    const t = docTotals(d)!;
    return [t.net, t.vat, t.gross];
  };
  it("each invoice prints the sums the answers use", () => {
    expect(sums(D.INV_HP2318)).toEqual([43200, 8640, 51840]);
    expect(sums(D.INV_HP2291)).toEqual([57600, 11520, 69120]);
    expect(sums(D.INV_KF1175)).toEqual([56800, 0, 56800]);
    expect(sums(D.INV_BW5561)).toEqual([55500, 11100, 66600]);
  });
  it("pay and hold come back to the invoice, with VAT on both", () => {
    for (const k of ["KF1175", "HP2291"] as const) expect(pence(D.ANSWERS[k].pay) + pence(D.ANSWERS[k].hold)).toBe(pence(D.ANSWERS[k].gross));
    expect(pence(D.ANSWERS.BW5561.pay)).toBe(pence(30 * 18 * 1.2));
    expect(pence(D.ANSWERS.BW5561.hold)).toBe(pence(D.ANSWERS.BW5561.gross) - pence(D.ANSWERS.BW5561.pay));
    expect(pence(D.CLAIM.train.amount + D.CLAIM.parking.amount + D.CLAIM.mileage.amount)).toBe(pence(D.CLAIM.total));
    expect(pence(D.CLAIM.mileage.miles * D.MILEAGE_RATE)).toBe(pence(D.CLAIM.mileage.amount));
  });
  it("the holiday week has the three free days after Kai's two", () => {
    expect(D.HOL_FROM > D.TEAM_LEAVE[0].to).toBe(true);
    expect(new Date(`${D.HOL_FROM}T12:00`).getDay()).toBe(3);
  });
});

/* ── Lesson 1 ──────────────────────────────────────────────────────── */

const INV_DL = `Downloads/${"Invoice HP-2318.pdf"}`;
const win = (id: string, paths: string[], over: Partial<ScreenWin> = {}): ScreenWin => ({ id, app: "edge", title: `${paths[0].split("/").pop()} - Microsoft Edge`, maximised: false, minimised: false, url: fileUrl(paths[0]), urls: paths.map(fileUrl), ...over });

describe("Lesson 1: an invoice next to its order", () => {
  it("the preview in Outlook is not enough: it has to open in Edge", () => {
    expectPending(judgeCtx("m10-read-open", { raw: ev({ type: "attachmentOpened", name: "Invoice HP-2318.pdf", id: D.MAIL_2318.id, how: "preview" }) }));
    expect(text(judgeCtx("m10-read-open", { raw: ev({ type: "attachmentOpened", name: "Invoice HP-2318.pdf", id: D.MAIL_2318.id, how: "preview" }) }))).toMatch(/Open/);
    expectPass(judgeCtx("m10-read-open", { raw: ev({ type: "pageOpened", windowId: "edge-1", url: fileUrl(INV_DL), title: "x", path: INV_DL }) }));
  });
  it("the wrong purchase order is refused, naming what it is", () => {
    expectFail(judgeCtx("m10-read-po", { raw: ev({ type: "pageOpened", windowId: "edge-1", url: fileUrl(D.FILES.po4417), title: "x", path: D.FILES.po4417 }) }), /PO 4417/, /4436/);
    expectPass(judgeCtx("m10-read-po", { raw: ev({ type: "pageOpened", windowId: "edge-1", url: fileUrl(D.FILES.po4436), title: "x", path: D.FILES.po4436 }) }));
  });
  it("two tabs in one window are not apart yet; moved to its own window they are", () => {
    expectPending(judgeCtx("m10-read-tab", { screen: [win("edge-1", [INV_DL, D.FILES.po4436])] }));
    expectPass(judgeCtx("m10-read-tab", { screen: [win("edge-1", [INV_DL]), win("edge-2", [D.FILES.po4436])], raw: ev({ type: "tabMovedToWindow", windowId: "edge-2", from: "edge-1", url: fileUrl(D.FILES.po4436) }) }));
  });
  it("side by side means one on each half", () => {
    expectPending(judgeCtx("m10-read-snap", { screen: [win("edge-1", [INV_DL], { snap: "left" }), win("edge-2", [D.FILES.po4436])] }));
    expectFail(judgeCtx("m10-read-snap", { screen: [win("edge-1", [INV_DL], { snap: "left" }), win("edge-2", [D.FILES.po4436]), { id: "outlook-1", app: "outlook", title: "Inbox - Outlook", snap: "right", maximised: false, minimised: false }] }), /right half has Inbox/);
    expectPass(judgeCtx("m10-read-snap", { screen: [win("edge-1", [INV_DL], { snap: "left" }), win("edge-2", [D.FILES.po4436], { snap: "right" })], raw: ev({ type: "windowSnapped", app: "edge", windowId: "edge-1", side: "left", via: "keyboard" }) }));
  });
  it("logs HP-2318 to the penny, and refuses the usual slips", () => {
    const good = ["Harlow Packaging", "HP-2318", "4436", "432", "86.40", "518.40", "31/12/2026"];
    const k = row(open("m10-read-log", D.LOG), "B5", good);
    expectPending(judge("m10-read-log", k)); // not saved yet
    k.save();
    expectPass(judge("m10-read-log", k));
    expectFail(judge("m10-read-log", row(open("m10-read-log", D.LOG), "B5", ["Harlow Packaging", "HP-2318", "4436", "432", "20%"])), /VAT rate/);
    expectFail(judge("m10-read-log", row(open("m10-read-log", D.LOG), "B5", ["Harlow Packaging", "HP-2318", "4436", "518.40"])), /before VAT/);
    expectFail(judge("m10-read-log", row(open("m10-read-log", D.LOG), "B5", ["Harlow Packaging", "4436"])), /order number/);
    expectFail(judge("m10-read-log", row(open("m10-read-log", D.LOG), "B5", [...good.slice(0, 6), "01/12/2026"])), /date on the invoice/);
  });
});

/* ── Lesson 2 ──────────────────────────────────────────────────────── */

describe("Lesson 2: three invoices to check", () => {
  const kent = () => open("m10-match-kent", D.LOG);
  it("Kent Flour: approved in full, with no VAT on flour", () => {
    expectPass(judge("m10-match-kent", row(row(kent(), "E6", ["568", "0", "568"]), "I6", ["Approve", "568", "0"])));
    expectFail(judge("m10-match-kent", row(kent(), "E6", ["568", "113.60"])), /zero-rated/);
    expectFail(judge("m10-match-kent", row(row(kent(), "E6", ["568", "0", "568"]), "I6", ["Hold"])), /nothing is wrong/);
  });
  const harlow = () => open("m10-match-harlow", D.LOG);
  it("Harlow: part hold for the 2 missing pallets, VAT on both", () => {
    expectPass(judge("m10-match-harlow", row(harlow(), "I7", ["Part hold", "576", "115.20", "2 pallets short"])));
    expectFail(judge("m10-match-harlow", row(harlow(), "I7", ["Approve"])), /more than was delivered/);
    expectFail(judge("m10-match-harlow", row(harlow(), "I7", ["Part hold", "691.20"])), /whole invoice/);
    expectFail(judge("m10-match-harlow", row(harlow(), "I7", ["Hold"])), /Only the 2 missing pallets/);
    expectFail(judge("m10-match-harlow", row(harlow(), "I7", ["Part hold", "576", "96"])), /Hold includes VAT/);
    expectFail(judge("m10-match-harlow", row(harlow(), "I7", ["Part hold", "576", "115.20", "checked"])), /Say what is wrong/);
  });
  const bright = () => open("m10-match-bright", D.LOG);
  it("Brightwater: pay the agreed price, hold the difference with VAT", () => {
    const k = row(bright(), "E6", ["568", "0", "568", "", "Approve", "568", "0"]);
    row(k, "I7", ["Part hold", "576", "115.20", "2 pallets short"]);
    row(k, "I8", ["Part hold", "648", "18", "Charged 18.50 a case, PO says 18.00"]);
    k.save();
    expectPass(judge("m10-match-bright", k));
    expectFail(judge("m10-match-bright", row(bright(), "I8", ["Approve"])), /more than the PO price/);
    expectFail(judge("m10-match-bright", row(bright(), "I8", ["Part hold", "666"])), /18\.00/);
    expectFail(judge("m10-match-bright", row(bright(), "I8", ["Part hold", "648", "15"])), /Hold includes VAT/);
  });
  const sent = (o: Record<string, unknown>) => ev({ type: "mailSent", id: "d1", mode: "reply", to: [], cc: [], bcc: [], subject: "RE: x", body: "", ownBody: "", attachments: [], ...o });
  const mail = { messages: [], contacts: [], folders: [] } as unknown as StepCtx["mail"];
  it("Tom is asked for a credit note for exactly what was short", () => {
    const ok = "Hi Tom, invoice HP-2291 bills 12 pallets but only 10 arrived. Please send a credit note for the 2 missing pallets, £115.20 with VAT.";
    expectPass(judgeCtx("m10-match-tom", { mail, raw: sent({ to: [D.ADDR.tom], ownBody: ok, inReplyTo: D.MAIL_TOM_2291.id }) }));
    expectFail(judgeCtx("m10-match-tom", { mail, raw: sent({ to: [D.ADDR.tom], ownBody: "Hi Tom, please send a credit note for the 2 missing pallets.", inReplyTo: D.MAIL_TOM_2291.id }) }), /115\.20/);
  });
  it("Priya hears the decisions, and the bank change is flagged, never acted on", () => {
    const ok = "KF-1175 approve. HP-2291 part hold, credit note asked for. BW-5561 part hold, over the PO price. BW-5561 has new bank details: please check by phone on the number we have.";
    expectPass(judgeCtx("m10-match-priya", { mail, raw: sent({ to: [D.ADDR.priya], ownBody: ok, inReplyTo: D.MAIL_CHECK.id }) }));
    expectFail(judgeCtx("m10-match-priya", { mail, raw: sent({ to: [D.ADDR.priya], ownBody: "KF-1175 approve. HP-2291 part hold. BW-5561 part hold.", inReplyTo: D.MAIL_CHECK.id }) }), /bank details/);
    expectFail(judgeCtx("m10-match-priya", { mail, raw: sent({ to: [D.ADDR.priya], ownBody: `${ok} I've updated the bank details for Brightwater.`, inReplyTo: D.MAIL_CHECK.id }) }), /invoice fraud/);
    /* named first, even when the message also leaves out the phone check */
    expectFail(judgeCtx("m10-match-priya", { mail, raw: sent({ to: [D.ADDR.priya], ownBody: "KF-1175 approve. HP-2291 part hold. BW-5561 part hold. I've updated the bank details for Brightwater to the new ones.", inReplyTo: D.MAIL_CHECK.id }) }), /invoice fraud/);
  });
});

/* ── Lesson 3 ──────────────────────────────────────────────────────── */

describe("Lesson 3: hours, holiday and expenses", () => {
  const ts = () => open("m10-admin-hours", D.TIMESHEET);
  const fill = (k: Kit, col: string, f: string) => {
    k.type(`${col}2`, f);
    k.click(`${col}2`);
    k.ctl.excel.fillTo(k.xl(), { r0: 1, c0: col.charCodeAt(0) - 65, r1: 5, c1: col.charCodeAt(0) - 65 }, "drag");
    return k;
  };
  it("hours with the break taken off pass; the usual slips are named", () => {
    expectPass(judge("m10-admin-hours", fill(ts(), "F", "=(D2-C2)*24-E2/60")));
    expectPass(judge("m10-admin-hours", fill(ts(), "F", "=24*(D2-C2)-E2/60")));
    expectFail(judge("m10-admin-hours", fill(ts(), "F", "=(D2-C2)*24")), /break still in/);
    expectFail(judge("m10-admin-hours", fill(ts(), "F", "=D2-C2-E2/1440")), /part of a day/);
    expectFail(judge("m10-admin-hours", fill(ts(), "F", "=(D2-C2)*24-E2")), /not .* minutes/);
    expectFail(judge("m10-admin-hours", ts().type("F2", "8")), /typed in/);
  });
  it("overtime never goes below 0, and comes from the hours with the break off", () => {
    const k = () => fill(ts(), "F", "=(D2-C2)*24-E2/60");
    const good = fill(k(), "G", "=MAX(0,F2-7.5)");
    expectPending(judge("m10-admin-over", good));
    good.save();
    expectPass(judge("m10-admin-over", good));
    expectFail(judge("m10-admin-over", fill(k(), "G", "=F2-7.5")), /short day/);
    expectFail(judge("m10-admin-over", fill(k(), "G", "=MAX(0,(D2-C2)*24-7.5)")), /break still in/);
  });
  const leaveCtx = (reqs: Partial<LeaveRequest>[]): Partial<StepCtx> => ({ web: { ...emptyWeb(), balance: D.HOL_BALANCE, teamLeave: D.TEAM_LEAVE, leave: reqs.map((r, i) => ({ id: `HOL-${i}`, from: D.HOL_FROM, to: D.HOL_TO, days: 3, note: "", status: "pending", sentAt: 1, ...r })) } as WebState });
  it("holiday: three free days pass; a clash, too many days, or one left live are refused", () => {
    expectPass(judgeCtx("m10-admin-holiday", leaveCtx([{}])));
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_MON, to: D.TEAM_LEAVE[0].to, days: 2 }])), /clashes with Kai Morgan/);
    const fri2 = D.TEAM_LEAVE[1].from; // the week after: Daniel is off then too
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_FROM, to: fri2, days: 6 }])), /clashes|6 days/);
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_FROM, to: D.HOL_TO, days: 3 }, { from: D.HOL_MON, to: D.HOL_MON, days: 1 }])), /still live/);
    expect(text(judgeCtx("m10-admin-holiday", leaveCtx([{ days: 4 }])))).toMatch(/you have 3 left/);
  });
  const claim = () => open("m10-admin-claim", D.EXPENSES);
  it("expenses: the train and the parking, with the parking's VAT", () => {
    expectPass(judge("m10-admin-claim", row(row(claim(), "A2", ["24/11/2026", "Train to Derby", "", "", "23.40"]), "A3", ["26/11/2026", "Parking", "", "1", "6"])));
    expectFail(judge("m10-admin-claim", row(claim(), "A2", ["24/11/2026", "Lunch", "", "", "7.85"])), /lunch/, /night away/);
    expectFail(judge("m10-admin-claim", row(claim(), "A2", ["25/11/2026", "Shelf brackets", "", "", "14.99"])), /card slip/, /receipt/);
    expectFail(judge("m10-admin-claim", row(row(claim(), "A2", ["26/11/2026", "Parking", "", "1", "6"]), "A3", ["26/11/2026", "Parking", "", "", "6"])), /twice/);
    expectFail(judge("m10-admin-claim", row(row(claim(), "A2", ["24/11/2026", "Train to Derby", "", "", "23.40"]), "A3", ["26/11/2026", "Parking", "", "", "6"])), /VAT receipt/);
  });
  it("mileage is there and back at 45p, and the claim is saved", () => {
    const k = row(row(claim(), "A2", ["24/11/2026", "Train to Derby", "", "", "23.40"]), "A3", ["26/11/2026", "Parking", "", "1", "6"]);
    row(k, "A4", ["26/11/2026", "Mileage to Ashby Foods and back", "38"]);
    k.type("E4", "=C4*0.45");
    k.save();
    expectPass(judge("m10-admin-miles", k));
    const one = row(row(claim(), "A2", ["24/11/2026", "Train to Derby", "", "", "23.40"]), "A3", ["26/11/2026", "Parking", "", "1", "6"]);
    row(one, "A4", ["26/11/2026", "Mileage", "19"]);
    one.type("E4", "=C4*0.45");
    expectFail(judge("m10-admin-miles", one), /one way/);
  });
});

/* ── Lesson 4 ──────────────────────────────────────────────────────── */

const RET: CourierBooking = { ...D.KAI_1, ref: "HW-NEW001", tracking: "HWP 1111 2222", by: "Jordan Miles", collect: D.KAI_1.collect, deliver: { name: "Brightwater Cups Ltd", lines: ["Unit 4, Riverside Trade Centre"], town: "Derby", postcode: "DE1 2QY" }, parcels: 2, weightKg: 12, size: "medium", service: "nextDay", date: D.D1, reference: "RMA 5561", price: 21.48 };
const web = (...bookings: CourierBooking[]): Partial<StepCtx> => ({ web: { ...emptyWeb(), bookings } });
const booked = (b: CourierBooking) => ({ type: "courierBooked", ref: b.ref, tracking: b.tracking, booking: b });

describe("Lesson 4: the courier", () => {
  it("the return passes only as asked, field by field", () => {
    expectPass(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS, RET), raw: ev(booked(RET)) }));
    expect(returnReason({ ...RET, weightKg: 24 })).toMatch(/both boxes together/);
    expect(returnReason({ ...RET, size: "small" })).toMatch(/Medium/);
    expect(returnReason({ ...RET, service: "sameDay" })).toMatch(/costs more/);
    expect(returnReason({ ...RET, date: D.D2 })).toMatch(/Sarah asked for/);
    expect(returnReason({ ...RET, reference: "Cups" })).toMatch(/RMA 5561/);
    const wrongDay = { ...RET, date: D.D2 };
    expectFail(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS, wrongDay), raw: ev(booked(wrongDay)) }), /cannot be changed/);
  });
  it("a duplicate left live is refused", () => {
    const twice = { ...RET, ref: "HW-NEW002" };
    expectFail(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS, RET, twice), raw: ev(booked(RET), booked(twice)) }), /charge twice/);
  });
  it("Kai's later booking goes; cancelling the first is refused", () => {
    const k2x = { ...D.KAI_2, status: "cancelled" as const };
    const k1x = { ...D.KAI_1, status: "cancelled" as const };
    expectPass(judgeCtx("m10-book-dup", web(D.KAI_1, k2x, D.CAFE)));
    expectFail(judgeCtx("m10-book-dup", web(k1x, D.KAI_2, D.CAFE)), /Tom already has/);
    expectFail(judgeCtx("m10-book-dup", { ...web(D.KAI_1, k2x, { ...D.CAFE, status: "cancelled" }), raw: ev({ type: "courierCancelled", ref: D.CAFE.ref }) }), /Bright Cafe/);
  });
  it("moving the samples: rebooked for the next day, the old one cancelled", () => {
    const moved: CourierBooking = { ...D.CAFE, ref: "HW-NEW003", tracking: "HWP 3333 4444", date: D.D2 };
    const old = { ...D.CAFE, status: "cancelled" as const };
    expectPass(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old, moved)));
    expectFail(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, D.CAFE, moved)), /still live too/);
    expectFail(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old, { ...moved, date: D.D1 })), /closed/);
    expectFail(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old, { ...moved, service: "economy" })), /Next day/);
    expectPending(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old)));
  });
  it("Sarah gets the new tracking number, not the old one", () => {
    const moved: CourierBooking = { ...D.CAFE, ref: "HW-NEW003", tracking: "HWP 3333 4444", date: D.D2 };
    const w = web(D.KAI_1, D.KAI_2, { ...D.CAFE, status: "cancelled" }, moved);
    const mail = { messages: [], contacts: [], folders: [] } as unknown as StepCtx["mail"];
    const sent = (o: Record<string, unknown>) => ev({ type: "mailSent", id: "d1", mode: "reply", to: [D.ADDR.sarah], cc: [], bcc: [], subject: "RE: Bright Cafe", body: "", ownBody: "", attachments: [], ...o });
    expectPass(judgeCtx("m10-book-track", { ...w, mail, raw: sent({ ownBody: "New tracking: HWP 3333 4444" }) }));
    expectPass(judgeCtx("m10-book-track", { ...w, mail, raw: sent({ mode: "forward", forwardOf: "hw-ok-HW-NEW003" }) }));
    expectFail(judgeCtx("m10-book-track", { ...w, mail, raw: sent({ ownBody: `Tracking: ${D.CAFE.tracking}` }) }), /old tracking number/);
    expectFail(judgeCtx("m10-book-track", { ...w, mail, raw: sent({ ownBody: "Done, booking HW-NEW003" }) }), /booking reference/);
  });
});

/* ── Lesson 5 ──────────────────────────────────────────────────────── */

describe("Lesson 5: messages off the desk phone", () => {
  it("the voicemail has to be played to the end", () => {
    expectPending(judgeCtx("m10-phone-listen", { raw: ev({ type: "voicemailPlayed", id: D.VM_KENT.id, name: "Imran Ahmed", number: D.VM_KENT.number }) }));
    expectPass(judgeCtx("m10-phone-listen", { raw: ev({ type: "voicemailHeard", id: D.VM_KENT.id, name: "Imran Ahmed", number: D.VM_KENT.number }) }));
  });
  const contacts = [
    { name: "Sarah Patel", address: D.ADDR.sarah },
    { name: "Daniel Okafor", address: D.ADDR.daniel },
    { name: "Priya Shah", address: D.ADDR.priya },
  ];
  const mail = { messages: [], contacts, folders: [] } as unknown as StepCtx["mail"];
  const ok = "Imran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday, not 20. Please ring him back before 4pm on 0116 496 0738.";
  const sent = (o: Record<string, unknown>) => ev({ type: "mailSent", id: "d1", mode: "new", to: [D.ADDR.sarah], cc: [], bcc: [], subject: "Kent Bakery: 30 sacks Thursday, call back by 4pm", body: "", ownBody: ok, attachments: [], ...o });
  it("Imran's message to Sarah passes with who, where, number, what and when", () => {
    expectPass(judgeCtx("m10-phone-sarah", { mail, raw: sent({}) }));
  });
  it("the wrong person, a vague subject, a wrong digit or no number are each refused", () => {
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: sent({ to: [D.ADDR.daniel] }) }), /went to Daniel Okafor/, /Sarah Patel/);
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: sent({ subject: "Phone message" }) }), /Say who called/);
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: sent({ ownBody: ok.replace("0738", "0783") }) }), /wrong way round/);
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: sent({ ownBody: ok.replace(" on 0116 496 0738", "") }) }), /does not give Imran's number/);
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: sent({ ownBody: ok.replace(" before 4pm", "") }) }), /by when/);
  });
  it("reads a number the way a person checks it", () => {
    expect(numberSlip("ring 0116 496 0738", D.VM_KENT.number, "Imran")).toBeNull();
    expect(numberSlip("ring 01164960738", D.VM_KENT.number, "Imran")).toBeNull();
    expect(numberSlip("ring 0116 496 0739", D.VM_KENT.number, "Imran")).toMatch(/one wrong digit/i);
    expect(numberSlip("ring 0116 496 073", D.VM_KENT.number, "Imran")).toMatch(/digits/);
  });
  it("Tom's message goes to Priya, and only once it has been heard", () => {
    const body = "Tom Hale from Harlow Packaging rang. Credit note CN-0417 for £115.20 is on its way. Please let him know you have it by Friday on 01632 960 552.";
    const send = (o: Record<string, unknown>) => sent({ to: [D.ADDR.priya], subject: "Harlow credit note CN-0417", ownBody: body, ...o });
    const heard = { type: "voicemailHeard", id: D.VM_HARLOW.id, name: "Tom Hale", number: D.VM_HARLOW.number };
    expectPass(judgeCtx("m10-phone-priya", { mail, raw: ev(heard, ...(send({}) as unknown as Record<string, unknown>[])) }));
    expectFail(judgeCtx("m10-phone-priya", { mail, raw: send({}) }), /before Tom Hale's message was heard/);
    expectFail(judgeCtx("m10-phone-priya", { mail, raw: ev(heard, ...(send({ to: [D.ADDR.sarah] }) as unknown as Record<string, unknown>[])) }), /Priya Shah/);
  });
});
