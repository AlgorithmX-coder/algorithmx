import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { EXCEL_ACTIONS, performExcel } from "../win11/excel/perform";
import { MAIL_ACTIONS, type PerformKit } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { fileUrl } from "../win11/edge/edgeController";
import { docTotals, pence, type PaperDoc } from "../win11/edge/paper";
import { emptyWeb, type CourierBooking, type LeaveRequest, type WebState } from "../win11/web/webState";
import type { ScreenWin } from "../win11/screen";
import * as D from "./m10Data";
import { M10_DO, M10_SIM_STEPS } from "./m10Steps";
import { numberSlip, returnReason } from "./m10Checks";
import { cellAt, sheetOf } from "./xlChecks";
import { NOW, kit, type Kit } from "./xlTestKit";
import type { SendPreview } from "../win11/types";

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
  it("snapping says to click the keys below the practice desktop, never to press real ones", () => {
    for (const s of M10_SIM_STEPS) for (const t of [s.say, ...s.hints, s.didIt, s.done]) expect(t, s.id).not.toMatch(/press(ed)? Windows/);
    expect(step("m10-read-snap").say).toMatch(/click Windows \+ Left below the practice desktop/);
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
    const halfway = judgeCtx("m10-read-snap", { screen: [win("edge-1", [INV_DL], { snap: "left" }), win("edge-2", [D.FILES.po4436])] });
    expectPending(halfway);
    expect(text(halfway)).toMatch(/click Windows \+ Right below the practice desktop/);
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
  it("UAT 24 Dec: the fill tip says drag, and filling into the Total row says how to put it back without Undo", () => {
    const one = ts();
    one.type("F2", "=(D2-C2)*24-E2/60");
    const tip = judge("m10-admin-hours", one);
    expectPending(tip);
    expect(text(tip)).toMatch(/drag the small square at the corner of F2 down to F6/);
    expect(text(tip)).not.toMatch(/double-click/);
    /* the tester's double-click: G2 filled on into G7, the Total */
    const over = fill(ts(), "F", "=(D2-C2)*24-E2/60");
    over.type("G2", "=MAX(0,F2-7.5)");
    over.click("G2");
    over.ctl.excel.fillTo(over.xl(), { r0: 1, c0: 6, r1: 6, c1: 6 }, "drag");
    expectFail(judge("m10-admin-over", over), /G7 has been changed too/, /Ctrl\+Z/, /click G7 and type =SUM\(G2:G6\) back in/);
    /* putting the total back by hand (Undo is gone after a reload) is enough */
    over.type("G7", "=SUM(G2:G6)");
    over.save();
    expectPass(judge("m10-admin-over", over));
  });
  /* Do it for me run for real on the headless practice computer: the
   * pointer and the pauses do nothing, everything else is the real thing */
  const doItForMe = async (id: string, k: Kit) => {
    let last = { x: 0, y: 0 };
    const pk: PerformKit = { ctl: k.ctl, point: async () => true, settle: async () => {}, sleep: async () => {}, setGhost: () => {}, find: () => null, st: k.get, root: { querySelector: () => null, querySelectorAll: () => [] } as unknown as HTMLElement, last: () => last, setLast: (p) => (last = p), toDesign: (x, y) => ({ x, y }) };
    for (const p of step(id).perform) await performExcel(p.action, p.arg, pk);
    return judge(id, k);
  };
  const hoursDone = () => fill(ts(), "F", "=(D2-C2)*24-E2/60");
  it("UAT 26 Dec: Do it for me finishes the overtime step after a fill dragged on into G7 (the tester's state)", async () => {
    const k = hoursDone();
    k.type("G2", "=MAX(0,F2-7.5)");
    k.click("G2");
    k.ctl.excel.fillTo(k.xl(), { r0: 1, c0: 6, r1: 6, c1: 6 }, "drag");
    expectFail(judge("m10-admin-over", k), /G7 has been changed too/);
    expectPass(await doItForMe("m10-admin-over", k));
    const g = (a: string) => cellAt(sheetOf(k.ctx().book!(D.TIMESHEET), D.TS_SHEET), a);
    expect(g("G7")?.formula).toBe("=SUM(G2:G6)");
  });
  it("UAT 26 Dec: Do it for me finishes the overtime step from a fresh start, half done, wrong cells, or saved and closed", async () => {
    expectPass(await doItForMe("m10-admin-over", hoursDone()));
    expectPass(await doItForMe("m10-admin-over", hoursDone().type("G2", "=MAX(0,F2-7.5)")));
    expectPass(await doItForMe("m10-admin-over", hoursDone().type("G2", "=F2-7.5").type("G3", "5").type("H4", "oops").type("G9", "1")));
    /* the hours broken too, and a right hours formula written another way kept as it is */
    const broken = hoursDone().type("F3", "99").type("F4", "=24*(D4-C4)-E4/60");
    expectPass(await doItForMe("m10-admin-over", broken));
    expect(cellAt(sheetOf(broken.ctx().book!(D.TIMESHEET), D.TS_SHEET), "F4")?.formula).toBe("=24*(D4-C4)-E4/60");
    const closed = hoursDone();
    closed.type("G2", "=MAX(0,F2-7.5)").click("G2");
    closed.ctl.excel.fillTo(closed.xl(), { r0: 1, c0: 6, r1: 6, c1: 6 }, "drag");
    closed.save();
    closed.ctl.closeWin(closed.xl());
    expectPass(await doItForMe("m10-admin-over", closed));
  });
  it("UAT 25 Dec: double-clicking G2's fill handle stops at G6, above the Total", () => {
    const k = fill(ts(), "F", "=(D2-C2)*24-E2/60");
    k.type("G2", "=MAX(0,F2-7.5)");
    k.click("G2");
    k.ctl.excel.fillDouble(k.xl());
    const g = (a: string) => cellAt(sheetOf(k.ctx().book!(D.TIMESHEET), D.TS_SHEET), a);
    expect(g("G6")?.formula).toBe("=MAX(0,F6-7.5)");
    expect(g("G7")?.formula).toBe("=SUM(G2:G6)");
    expect(g("G7")?.value).toBeCloseTo(2.5);
    k.save();
    expectPass(judge("m10-admin-over", k));
  });
  it("UAT 25 Dec: with nothing to undo (after leaving and coming back), the Total-row slip never says Ctrl+Z", () => {
    const over = fill(ts(), "F", "=(D2-C2)*24-E2/60");
    over.type("G2", "=MAX(0,F2-7.5)");
    over.click("G2");
    over.ctl.excel.fillTo(over.xl(), { r0: 1, c0: 6, r1: 6, c1: 6 }, "drag");
    const ctx = over.ctx();
    const noUndo = { ...ctx, now: NOW, book: (p?: string) => { const b = ctx.book!(p); return b ? { ...b, canUndo: false } : b; } };
    const r = step("m10-admin-over").check(noUndo);
    expectFail(r, /G7 has been changed too/, /click G7 and type =SUM\(G2:G6\) back in/);
    expect(text(r)).not.toMatch(/Ctrl\+Z/);
  });
  const leaveCtx = (reqs: Partial<LeaveRequest>[]): Partial<StepCtx> => ({ web: { ...emptyWeb(), balance: D.HOL_BALANCE, teamLeave: D.TEAM_LEAVE, leave: reqs.map((r, i) => ({ id: `HOL-${i}`, from: D.HOL_FROM, to: D.HOL_TO, days: 3, note: "", status: "pending", sentAt: 1, ...r })) } as WebState });
  it("holiday: three free days pass; a clash, too many days, or one left live are refused", () => {
    expectPass(judgeCtx("m10-admin-holiday", leaveCtx([{}])));
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_MON, to: D.TEAM_LEAVE[0].to, days: 2 }])), /clashes with Kai Morgan/);
    const fri2 = D.TEAM_LEAVE[1].from; // the week after: Daniel is off then too
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_FROM, to: fri2, days: 6 }])), /clashes|6 days/);
    expectFail(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_FROM, to: D.HOL_TO, days: 3 }, { from: D.HOL_MON, to: D.HOL_MON, days: 1 }])), /still live/);
    expect(text(judgeCtx("m10-admin-holiday", leaveCtx([{ days: 4 }])))).toMatch(/you have 3 left/);
    /* UAT 24 Dec: named as the page names it */
    const clash = text(judgeCtx("m10-admin-holiday", leaveCtx([{ from: D.HOL_MON, to: D.HOL_FROM, days: 3 }])));
    expect(clash).toMatch(/under Your requests/);
    expect(clash).not.toMatch(/My requests/);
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
  it("UAT 24 Dec: a form error fixed on the page goes from the lesson too", () => {
    const err = (m: string) => ({ type: "courierFormError", message: m });
    const fixed = (left: string | null) => ({ type: "courierFormFixed", left });
    expect(text(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS), raw: ev(err("Choose where we collect from.")) }))).toMatch(/collect from/);
    const next = judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS), raw: ev(err("Choose where we collect from."), fixed("Choose a service.")) });
    expect(text(next)).toBe("Choose a service.");
    const all = judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS), raw: ev(err("Choose where we collect from."), fixed("Choose a service."), fixed(null)) });
    expect(all).toEqual({ status: "pending", clear: true });
    /* a new try with something missing says so again */
    expect(text(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS), raw: ev(fixed(null), err("Enter your reference.")) }))).toMatch(/reference/);
    /* and a wrong booking is still refused */
    expectFail(judgeCtx("m10-book-return", { ...web(...D.SEEDED_BOOKINGS, { ...RET, weightKg: 24 }), raw: ev(fixed(null), booked({ ...RET, weightKg: 24 })) }), /both boxes together/);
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
  it("UAT 24 Dec: Bright Cafe are closed the day the samples would arrive, not the day they leave", () => {
    expect(D.MAIL_CAFE.body).toContain(`closed on ${D.D2_SAYS}`);
    expect(D.MAIL_CAFE.body).toContain(`so they arrive on ${D.D3_SAYS}`);
    expect(D.MAIL_CAFE.body).not.toContain(`closed on ${D.D1_SAYS}`);
    expect(step("m10-book-move").say).toContain(`closed on ${D.D2_SAYS}`);
  });
  it("moving the samples: rebooked for the next day, the old one cancelled", () => {
    const moved: CourierBooking = { ...D.CAFE, ref: "HW-NEW003", tracking: "HWP 3333 4444", date: D.D2 };
    const old = { ...D.CAFE, status: "cancelled" as const };
    expectPass(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old, moved)));
    expectFail(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, D.CAFE, moved)), /still live too/);
    expectFail(judgeCtx("m10-book-move", web(D.KAI_1, D.KAI_2, old, { ...moved, date: D.D1 })), /arrive on .* when Bright Cafe are closed/);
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
  it("UAT 24 Dec: the lesson's clock is early afternoon, so 'before 4 o'clock today' is still ahead", () => {
    const seed = seedFor("m10-phone-listen");
    expect(seed.clock).toBe(D.L5_CLOCK);
    const [h, m] = D.L5_CLOCK.split(":").map(Number);
    expect(h * 60 + m).toBeLessThan(16 * 60 - 60);
    expect(D.VM_KENT.lines.some((l) => /before 4 o'clock today/.test(l.text))).toBe(true);
    /* the calls, voicemails and Sarah's email all come before the lesson's clock, on the same day */
    const clock = new Date(D.VM_KENT.at + 18 * 60_000);
    expect([clock.getHours(), clock.getMinutes()]).toEqual([h, m]);
    for (const t of [D.VM_KENT.at, D.VM_HARLOW.at, D.MAIL_PHONE.time, ...D.CALLS.map((c) => c.at)]) {
      expect(t).toBeLessThan(clock.getTime());
      expect(new Date(t).toDateString()).toBe(clock.toDateString());
    }
  });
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

/* ── Hold-open rollout (owner, 21 Dec): a wrong email is kept back at Send ── */

describe("Module 10: Send keeps a wrong email back, draft open", () => {
  const SENDS = ["m10-match-tom", "m10-match-priya", "m10-book-track", "m10-phone-sarah", "m10-phone-priya"];
  const contacts = [
    { name: "Sarah Patel", address: D.ADDR.sarah },
    { name: "Daniel Okafor", address: D.ADDR.daniel },
    { name: "Priya Shah", address: D.ADDR.priya },
    { name: "Tom Hale", address: D.ADDR.tom },
  ];
  const mail = { messages: [], contacts, folders: [] } as unknown as StepCtx["mail"];
  const draft = (o: Record<string, unknown>) => ({ id: "d1", mode: "new", to: [], cc: [], bcc: [], subject: "", body: "", ownBody: "", attachments: [], files: [], ...o }) as unknown as SendPreview;
  const hold = (id: string, d: SendPreview, c: Partial<StepCtx> = {}) => step(id).holdSend!({ events: [], raw: [], now: NOW, mail, ...c } as StepCtx, d);
  const heldEv = (reason: string) => ({ type: "sendHeld", draftId: "d1", reason });
  const sentEv = (d: SendPreview) => ({ type: "mailSent", ...(d as unknown as Record<string, unknown>) });

  it("every Module 10 step that sends an email holds a wrong one", () => {
    for (const id of SENDS) expect(step(id).holdSend, id).toBeTypeOf("function");
  });

  it("Tom: no amount is kept back, saying what to add; with it, it goes and passes", () => {
    const tom = (ownBody: string) => draft({ mode: "reply", inReplyTo: D.MAIL_TOM_2291.id, to: [D.ADDR.tom], subject: "RE: Invoice HP-2291", ownBody });
    const why = hold("m10-match-tom", tom("Hi Tom, please send a credit note for the 2 missing pallets."))!;
    expect(why).toMatch(/^Not sent yet\. Your message does not give the amount, £115\.20 with VAT/);
    expect(why).not.toMatch(/Discard/);
    expectFail(judgeCtx("m10-match-tom", { mail, raw: ev(heldEv(why)) }), /^Not sent yet/);
    const good = tom("Hi Tom, invoice HP-2291 bills 12 pallets but only 10 arrived. Please send a credit note for the 2 missing pallets, £115.20 with VAT.");
    expect(hold("m10-match-tom", good)).toBeNull();
    expectPass(judgeCtx("m10-match-tom", { mail, raw: ev(heldEv(why), sentEv(good)) }));
    /* an obviously wrong one: a new email, not a reply, is told to discard */
    expect(hold("m10-match-tom", draft({ to: [D.ADDR.tom], subject: "Credit note", ownBody: "Please send a credit note for £115.20, 2 pallets short." }))).toMatch(/^Not sent yet\..*Press Discard on this one first\.$/);
  });

  it("Priya: changing the bank details is kept back first; the bank check left out is kept back too; right, it goes", () => {
    const priya = (ownBody: string) => draft({ mode: "reply", inReplyTo: D.MAIL_CHECK.id, to: [D.ADDR.priya], subject: "RE: Three invoices", ownBody });
    const ok = "KF-1175 approve. HP-2291 part hold, credit note asked for. BW-5561 part hold, over the PO price. BW-5561 has new bank details: please check by phone on the number we have.";
    const slip = hold("m10-match-priya", priya(`${ok} I've updated the bank details for Brightwater.`))!;
    expect(slip).toMatch(/^Not sent yet\. Never change a supplier's bank details/);
    expectFail(judgeCtx("m10-match-priya", { mail, raw: ev(heldEv(slip)) }), /^Not sent yet\..*invoice fraud/);
    expect(hold("m10-match-priya", priya("KF-1175 approve. HP-2291 part hold. BW-5561 part hold."))).toMatch(/^Not sent yet\. Your message does not .*bank details/);
    expect(hold("m10-match-priya", priya(ok))).toBeNull();
    expectPass(judgeCtx("m10-match-priya", { mail, raw: ev(heldEv(slip), sentEv(priya(ok))) }));
  });

  it("the tracking number: the old one or the cancelled confirmation is kept back; the new one goes", () => {
    const moved: CourierBooking = { ...D.CAFE, ref: "HW-NEW003", tracking: "HWP 3333 4444", date: D.D2 };
    const w = web(D.KAI_1, D.KAI_2, { ...D.CAFE, status: "cancelled" }, moved);
    const toSarah = (o: Record<string, unknown>) => draft({ mode: "reply", inReplyTo: "x", to: [D.ADDR.sarah], subject: "RE: Bright Cafe", ...o });
    const old = hold("m10-book-track", toSarah({ ownBody: `Tracking: ${D.CAFE.tracking}` }), w)!;
    expect(old).toMatch(/^Not sent yet\. That gives HWP 3320 0815, the old tracking number.*Change it to the new one, HWP 3333 4444\.$/);
    expectFail(judgeCtx("m10-book-track", { ...w, mail, raw: ev(heldEv(old)) }), /^Not sent yet/);
    const fwdOld = hold("m10-book-track", toSarah({ mode: "forward", forwardOf: `hw-ok-${D.CAFE.ref}`, inReplyTo: undefined }), w);
    expect(fwdOld).toMatch(/^Not sent yet\. That forwards the confirmation for HW-P2M6RA, the booking you cancelled.*Press Discard on this one first\.$/);
    expect(hold("m10-book-track", toSarah({ ownBody: "Done, booking HW-NEW003" }), w)).toMatch(/^Not sent yet\. That gives the booking reference/);
    const good = toSarah({ ownBody: "New tracking: HWP 3333 4444" });
    expect(hold("m10-book-track", good, w)).toBeNull();
    expect(hold("m10-book-track", toSarah({ mode: "forward", forwardOf: "hw-ok-HW-NEW003", inReplyTo: undefined }), w)).toBeNull();
    expectPass(judgeCtx("m10-book-track", { ...w, mail, raw: ev(heldEv(old), sentEv(good)) }));
  });

  const IMRAN = "Imran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday, not 20. Please ring him back before 4pm on 0116 496 0738.";
  const toSarah = (o: Record<string, unknown> = {}) => draft({ to: [D.ADDR.sarah], subject: "Kent Bakery: 30 sacks Thursday, call back by 4pm", ownBody: IMRAN, ...o });
  it("Imran's message: the wrong person, a vague subject or a swapped digit is kept back; right, it goes", () => {
    const who = hold("m10-phone-sarah", toSarah({ to: [D.ADDR.daniel] }))!;
    expect(who).toMatch(/^Not sent yet\. This would go to Daniel Okafor\. Imran Ahmed asked for Sarah Patel.*Take Daniel Okafor off and put Sarah Patel in To\.$/);
    expect(hold("m10-phone-sarah", toSarah({ subject: "Phone message" }))).toMatch(/^Not sent yet\. The subject says "Phone message"/);
    expect(hold("m10-phone-sarah", toSarah({ ownBody: IMRAN.replace("0738", "0783") }))).toMatch(/^Not sent yet\..*wrong way round/);
    expect(hold("m10-phone-sarah", toSarah({ mode: "reply", inReplyTo: D.MAIL_PHONE.id }))).toMatch(/^Not sent yet\. That is a reply, so it is joined to another email.*Press Discard on this one first\.$/);
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: ev(heldEv(who)) }), /^Not sent yet/);
    expect(hold("m10-phone-sarah", toSarah())).toBeNull();
    expectPass(judgeCtx("m10-phone-sarah", { mail, raw: ev(heldEv(who), sentEv(toSarah())) }));
  });

  it("Tom's message: kept back until it has been heard, then goes to Priya", () => {
    const body = "Tom Hale from Harlow Packaging rang. Credit note CN-0417 for £115.20 is on its way. Please let him know you have it by Friday on 01632 960 552.";
    const d = draft({ to: [D.ADDR.priya], subject: "Harlow credit note CN-0417", ownBody: body });
    const heard = { type: "voicemailHeard", id: D.VM_HARLOW.id, name: "Tom Hale", number: D.VM_HARLOW.number };
    const why = hold("m10-phone-priya", d)!;
    expect(why).toBe("Not sent yet. Tom Hale's message has not been played to the end yet. Play it first (Calls, then Voicemail), so nothing in it is missed, then press Send.");
    expect(hold("m10-phone-priya", d, { raw: ev(heard) })).toBeNull();
    expect(hold("m10-phone-priya", { ...d, to: [D.ADDR.sarah] }, { raw: ev(heard) })).toMatch(/^Not sent yet\. This would go to Sarah Patel.*Priya Shah/);
    expectPass(judgeCtx("m10-phone-priya", { mail, raw: ev(heldEv(why), heard, sentEv(d)) }));
  });

  it("a wrong email that really went (no hold) keeps the old wording", () => {
    expectFail(judgeCtx("m10-phone-sarah", { mail, raw: ev(sentEv(toSarah({ to: [D.ADDR.daniel] }))) }), /^That went to Daniel Okafor/, /Send it to Sarah Patel/);
  });
});

describe("Module 10 in the practice Outlook: a wrong email is not sent; Do it for me leaves no spare draft", () => {
  function play(id: string) {
    const k = kit(seedFor(id));
    const s = step(id);
    k.ctl.mail.holdSend((d) => s.holdSend!(k.ctx(), d));
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    const person = (a: string) => k.get().mail.contacts.find((c) => c.address === a)!;
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean } | null }).compose;
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const judgeNow = () => s.check({ ...k.ctx(), now: NOW });
    return { k, s, w, person, compose, sends, drafts, judgeNow };
  }

  it("Tom: the credit note with no amount is held, draft open and saved, nothing sent; put right, it goes once", () => {
    const p = play("m10-match-tom");
    p.k.ctl.mail.compose(p.w, "reply", D.MAIL_TOM_2291.id);
    p.k.ctl.mail.typeBody(p.w, "Hi Tom,\nPlease send a credit note for the 2 missing pallets.\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    expectFail(p.judgeNow(), /^Not sent yet\..*115\.20/);
    p.k.ctl.mail.typeBody(p.w, "\nThat is £115.20 with VAT.");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    expectPass(p.judgeNow());
  });

  it("Imran's message to the wrong person is held; Do it for me (held draft dropped, then sent) leaves one sent and no drafts", () => {
    const p = play("m10-phone-sarah");
    p.k.ctl.mail.compose(p.w, "new");
    p.k.ctl.mail.addRecipient(p.w, "to", p.person(D.ADDR.daniel), "suggestion");
    p.k.ctl.mail.updateCompose(p.w, { subject: "Kent Bakery: 30 sacks on Thursday, call back by 4pm" });
    p.k.ctl.mail.typeBody(p.w, "Hi,\nImran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday, not 20. Please ring him back before 4pm on 0116 496 0738.\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.k.log.find((e) => e.type === "sendHeld")?.reason).toMatch(/^Not sent yet\. This would go to Daniel Okafor/);
    /* clicking away parks it in Drafts, as Outlook does */
    p.k.ctl.mail.compose(p.w, "new");
    expect(p.drafts()).toHaveLength(1);
    /* Do it for me: the held draft goes first, then the step is done */
    p.k.ctl.mail.dropHeld();
    expect(p.drafts()).toHaveLength(0);
    p.k.ctl.mail.addRecipient(p.w, "to", p.person(D.ADDR.sarah), "suggestion");
    p.k.ctl.mail.updateCompose(p.w, { subject: "Kent Bakery: 30 sacks on Thursday, call back by 4pm" });
    p.k.ctl.mail.typeBody(p.w, "Hi Sarah,\nImran Ahmed from Kent Bakery rang. They need 30 sacks of flour on Thursday, not 20. Please ring him back before 4pm on 0116 496 0738.\nJordan");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.drafts()).toHaveLength(0);
    expect(p.k.get().mail.messages.filter((m) => m.folder === "sent" && /Kent Bakery/.test(m.subject))).toHaveLength(1);
    expectPass(p.judgeNow());
  });

  it("a held draft put right and sent stays in Sent Items after Put back", () => {
    const p = play("m10-match-tom");
    p.k.ctl.mail.compose(p.w, "reply", D.MAIL_TOM_2291.id);
    p.k.ctl.mail.typeBody(p.w, "Hi Tom,\nPlease send a credit note for the 2 missing pallets.");
    p.k.ctl.mail.send(p.w);
    const id = p.compose()!.id;
    p.k.ctl.mail.typeBody(p.w, " £115.20 with VAT.");
    p.k.ctl.mail.send(p.w);
    p.k.ctl.mail.dropHeld();
    expect(p.k.get().mail.messages.find((m) => m.id === id)?.folder).toBe("sent");
  });
});
