import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import { findByPath } from "../win11/fs";
import { F, type Message } from "../win11/outlook/mail";
import { workdayName } from "../win11/outlook/cal";
import { emptyWeb, type CourierBooking } from "../win11/web/webState";
import { index, paraOf, paraText } from "../win11/word/doc";
import type { WordState } from "../win11/word/state";
import { NOW, kit, type Kit } from "../modules/xlTestKit";
import { WHO } from "../modules/m9Checks";
import * as M10 from "../modules/m10Data";
import * as M12 from "../modules/m12Data";
import { CATCHUP, COPILOT_JOB, GENUINE, IMRAN_MSG, IMRAN_SUBJECT, JOBS, LESSONS, LOST, NOTICE, NOTICE_DIR, NOTICE_H1, NOTICE_TITLE, PASS_MARK, noticeFriday, REPORT, SCAM, SCAM_DOCSHARE, VAN, VAN_NAME, finalSeed } from "./finalData";
import { copilotCheck, courierCheck, fileCheck, invoiceCheck, lessonFor, markAll, markJob, meetingCheck, noticeCheck, replyCheck, reportCheck, scamCheck, tidy } from "./finalChecks";

/* The final task's marking, run against the REAL practice computer
 * (headless) set up as the final's seed: the right work passes, done in any
 * order; careless work loses the mark, with what was wrong said by name. */

const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");

const start = () => kit(finalSeed(true));
const ctxOf = (k: Kit, extra: Partial<StepCtx> = {}): StepCtx => ({ ...k.ctx(), doc: (p?: string) => k.ctl.word.document(p), now: NOW, ...extra });
const add = (k: Kit, e: Record<string, unknown>) => k.log.push({ ...e, t: k.log.length + 1000 } as unknown as SimEvent);
const id = (k: Kit, path: string) => findByPath(k.get().fs, path)!.id;

/* ── the morning as it starts ──────────────────────────────────────── */

describe("the morning as it starts", () => {
  it("nothing done: every job is not done, none is wrong, none is right", () => {
    const marks = markAll(ctxOf(start()));
    expect(marks.map((m) => m.id)).toEqual(JOBS.map((j) => j.id));
    for (const m of marks) expect(m.status, `${m.id}: ${m.say}`).toBe("undone");
    for (const m of marks) expect(m.say.length, m.id).toBeGreaterThan(5);
  });
  it("nine jobs from across the course, and seven of them to pass", () => {
    expect(JOBS.length).toBe(9);
    expect(new Set(JOBS.map((j) => j.lesson.mod)).size).toBeGreaterThanOrEqual(8);
    expect(PASS_MARK).toBe(7);
  });
  it("every seeded file is where Daniel says it is", () => {
    const k = start();
    for (const p of [REPORT, LOST, NOTICE, M10.LOG, "Documents/Rotas/Rota 2026.xlsx"]) expect(findByPath(k.get().fs, p), p).toBeTruthy();
    for (const m of [IMRAN_MSG, SCAM, GENUINE, M10.MAIL_RETURN, M12.MAIL_DELIVERY]) expect(k.get().mail.messages.some((x) => x.id === m.id), m.id).toBe(true);
  });
});

/* ── the delivery report ───────────────────────────────────────────── */

function doReport(k: Kit, o: { e3?: string; total?: string; filter?: string[] | null; save?: boolean } = {}) {
  k.openFile(REPORT);
  for (let r = 2; r <= 7; r++) k.type(`E${r}`, r === 3 && o.e3 ? o.e3 : `=C${r}-D${r}`);
  k.type("E9", o.total ?? "=SUM(E2:E7)");
  if (o.filter !== null) {
    k.click("B2");
    k.ctl.excel.toggleFilter(k.xl());
    k.ctl.excel.filterColumn(k.xl(), 1, { kind: "values", values: o.filter ?? ["Harlow Packaging"] });
  }
  if (o.save !== false) k.save();
  return k;
}

describe("the delivery report", () => {
  it("formulas, a SUM, the filter, saved: right", () => {
    expectPass(reportCheck(ctxOf(doReport(start()))));
  });
  it("a typed number, a total over the wrong range, no filter, two suppliers: wrong, by name", () => {
    expectFail(reportCheck(ctxOf(doReport(start(), { e3: "2" }))), /typed 2 in E3/);
    expectFail(reportCheck(ctxOf(doReport(start(), { total: "=SUM(E2:E9)" }))), /E9|total/);
    expectFail(reportCheck(ctxOf(doReport(start(), { total: "=E2+E3+E4+E5+E6+E7" }))), /SUM/);
    expectFail(reportCheck(ctxOf(doReport(start(), { filter: null }))), /no filter on Supplier/);
    expectFail(reportCheck(ctxOf(doReport(start(), { filter: ["Harlow Packaging", "Kent Flour Mills"] }))), /Harlow Packaging only/);
  });
  it("right in Excel but never saved: wrong", () => {
    expectFail(reportCheck(ctxOf(doReport(start(), { save: false }))), /never saved/);
  });
  it("a change after the save that is not saved: wrong, the file on disk is not finished", () => {
    const k = start();
    k.openFile(REPORT);
    for (let r = 2; r <= 7; r++) k.type(`E${r}`, `=C${r}-D${r}`);
    k.save();
    k.type("E9", "=SUM(E2:E7)");
    k.click("B2");
    k.ctl.excel.toggleFilter(k.xl());
    k.ctl.excel.filterColumn(k.xl(), 1, { kind: "values", values: ["Harlow Packaging"] });
    expectFail(reportCheck(ctxOf(k)), /not saved/);
  });
  it("a heading typed over: wrong", () => {
    const k = doReport(start(), { save: false });
    k.type("C1", "Expected");
    k.save();
    expectFail(reportCheck(ctxOf(k)), /also changed/);
  });
});

/* ── the invoice ───────────────────────────────────────────────────── */

const row7 = (k: Kit, vals: string[]) => {
  k.openFile(M10.LOG);
  ["I", "J", "K", "L"].forEach((c, i) => vals[i] !== undefined && k.type(`${c}7`, vals[i]));
  return k;
};

describe("Harlow's invoice", () => {
  it("Part hold, 576, 115.20 and a note, saved: right", () => {
    expectPass(invoiceCheck(ctxOf(row7(start(), ["Part hold", "576", "115.20", "2 pallets short (DN-77812)"]).save())));
  });
  it("approving it, paying the whole of it, a note that says nothing: wrong, by name", () => {
    expectFail(invoiceCheck(ctxOf(row7(start(), ["Approve", "691.20", "0", "ok"]).save())), /more than was delivered/);
    expectFail(invoiceCheck(ctxOf(row7(start(), ["Part hold", "691.20", "115.20", "short"]).save())), /whole invoice/);
    expectFail(invoiceCheck(ctxOf(row7(start(), ["Part hold", "576", "96", "short"]).save())), /Hold includes VAT/);
  });
  it("another invoice's row changed as well: wrong", () => {
    const k = row7(start(), ["Part hold", "576", "115.20", "2 pallets short"]);
    k.type("I6", "Approve");
    k.save();
    expectFail(invoiceCheck(ctxOf(k)), /also changed/);
  });
  it("filled in but not saved: wrong", () => {
    expectFail(invoiceCheck(ctxOf(row7(start(), ["Part hold", "576", "115.20", "2 pallets short"]))), /never saved/);
  });
});

/* ── the misplaced checklist ───────────────────────────────────────── */

function shareWith(k: Kit, path: string, who: string[], role: "edit" | "view") {
  k.ctl.cloud.openShare(id(k, path), "explorer");
  for (const a of who) k.ctl.cloud.pickPerson(a);
  k.ctl.cloud.setRole(role);
  k.ctl.cloud.send();
  return k;
}
const renamed = (k: Kit, to: string) => {
  k.ctl.commitRename(id(k, LOST), to);
  return k;
};

describe("the checklist", () => {
  it("the house name, shared with Sarah Patel and Tom Reid to view: right", () => {
    expectPass(fileCheck(ctxOf(shareWith(renamed(start(), VAN_NAME.want), VAN, [WHO.sarahPatel, WHO.tomReid], "view"))));
  });
  it("shared first and renamed after: right (any order)", () => {
    const k = shareWith(start(), LOST, [WHO.sarahPatel, WHO.tomReid], "view");
    expectPass(fileCheck(ctxOf(renamed(k, VAN_NAME.want))));
  });
  it("the wrong date order, the wrong Tom, Can edit, not shared, not renamed: wrong, by name", () => {
    const dir = LOST.split("/").slice(0, -1).join("/");
    expectFail(fileCheck(ctxOf(shareWith(renamed(start(), "04-12-2026 Thursday van checklist.docx"), `${dir}/04-12-2026 Thursday van checklist.docx`, [WHO.sarahPatel, WHO.tomReid], "view"))), /year first/);
    expectFail(fileCheck(ctxOf(shareWith(renamed(start(), VAN_NAME.want), VAN, [WHO.sarahPatel, WHO.tomHale], "view"))), /Tom Hale/);
    expectFail(fileCheck(ctxOf(shareWith(renamed(start(), VAN_NAME.want), VAN, [WHO.sarahPatel, WHO.tomReid], "edit"))), /Can view/);
    expectFail(fileCheck(ctxOf(renamed(start(), VAN_NAME.want))), /not shared/);
    expectFail(fileCheck(ctxOf(shareWith(start(), LOST, [WHO.sarahPatel, WHO.tomReid], "view"))), /still called Document7/);
  });
});

/* ── the notice ────────────────────────────────────────────────────── */

const wid = (k: Kit) => k.get().wm.wins.filter((w) => w.app === "word").sort((a, b) => b.z - a.z)[0]?.id ?? "";
const wd = (k: Kit) => k.get().apps[wid(k)] as WordState;
function style(k: Kit, t: string, s: "Title" | "Heading 1" | "Heading 2" | "Normal") {
  const d = wd(k).doc;
  const p = index(d).order.find((x) => paraText(paraOf(d, x)!) === t)!;
  k.ctl.word.setSel(wid(k), { a: { p, o: 0 }, f: { p, o: 0 } });
  k.ctl.word.style(wid(k), s);
  return k;
}
const pdf = (k: Kit, name = "Car park closure") => {
  k.ctl.word.flush(wid(k));
  expect(k.ctl.word.writePdfFile(wid(k), id(k, NOTICE_DIR), `${name}.pdf`, true)).toBe("ok");
  return k;
};
const styled = (k: Kit, h1: "Heading 1" | "Heading 2" = "Heading 1") => {
  k.openFile(NOTICE);
  style(k, NOTICE_TITLE, "Title");
  for (const h of NOTICE_H1) style(k, h, h === NOTICE_H1[1] ? h1 : "Heading 1");
  return k;
};

describe("the car park notice", () => {
  it("the closure is on a Friday still ahead of the task day, never one already gone", () => {
    for (let d = 0; d < 7; d++) {
      const day = new Date(2026, 11, 28 + d).getTime();
      const fri = noticeFriday(day);
      expect(new Date(fri).getDay()).toBe(5);
      expect(fri).toBeGreaterThan(day);
      expect(fri - day).toBeLessThanOrEqual(7 * 86_400_000 + 3_600_000);
    }
    expect(workdayName(noticeFriday(new Date(2026, 11, 28).getTime()))).toBe("Friday 1 January");
  });
  it("Title, three Heading 1s, then the PDF beside it: right", () => {
    expectPass(noticeCheck(ctxOf(pdf(styled(start())))));
  });
  it("a PDF made before the styles, a Heading 2, a PDF with another name, no PDF: wrong, by name", () => {
    const k = start();
    k.openFile(NOTICE);
    pdf(k);
    expectFail(noticeCheck(ctxOf(k)), /not the Title style/, /make the PDF again/);
    expectFail(noticeCheck(ctxOf(pdf(styled(start(), "Heading 2")))), /Where to park" is Heading 2/);
    expectFail(noticeCheck(ctxOf(pdf(styled(start()), "Notice"))), /same name in the same folder/);
    const k2 = styled(start());
    k2.ctl.word.save(wid(k2));
    expectFail(noticeCheck(ctxOf(k2)), /no PDF/);
  });
});

/* ── the reply to Imran ────────────────────────────────────────────── */

const GOOD_REPLY = "Hi Imran,\n\nOrder 4471 will arrive on Wednesday, between 7am and 9am. Sorry, the paper cups are out of stock this week, so they will follow next Monday.\n\nKind regards,\nJordan";
const reply = (o: Record<string, unknown> = {}) => ({ type: "mailSent", id: "r1", mode: "reply", inReplyTo: IMRAN_MSG.id, to: ["imran.ahmed@kentbakery.example"], cc: [], bcc: [], subject: `RE: ${IMRAN_SUBJECT}`, body: GOOD_REPLY, ownBody: GOOD_REPLY, attachments: [], ...o });

describe("the reply to Imran", () => {
  it("the day, the time, sorry about the cups, a proper sign-off: right", () => {
    const k = start();
    add(k, reply());
    expectPass(replyCheck(ctxOf(k)));
  });
  it("the wrong day, no time, no sorry, Cheers, a new email: wrong, by name", () => {
    const say = (own: string, o: Record<string, unknown> = {}) => {
      const k = start();
      add(k, reply({ ownBody: own, body: own, ...o }));
      return replyCheck(ctxOf(k));
    };
    expectFail(say(GOOD_REPLY.replace("Wednesday", "Thursday")), /wrong day/);
    expectFail(say(GOOD_REPLY.replace(", between 7am and 9am", "")), /between 7am and 9am/);
    expectFail(say(GOOD_REPLY.replace("Sorry, the", "The")), /sorry/);
    expectFail(say(GOOD_REPLY.replace("Kind regards", "Cheers")), /Cheers/);
    expectFail(say(GOOD_REPLY, { mode: "new", inReplyTo: undefined }), /Reply/);
  });
});

/* ── the catch-up ──────────────────────────────────────────────────── */

const join = (o: Record<string, unknown> = {}) => ({ type: "meetingJoined", eventId: CATCHUP.id, title: CATCHUP.title, camera: true, mic: false, audio: "computer", minutesLate: -2, ...o });
const shareRota = { type: "shareStarted", kind: "window", title: "Rota 2026 - Excel", app: "excel", sound: false };
const stop = { type: "shareStopped", title: "Rota 2026 - Excel" };
const leave = (early = false) => ({ type: "meetingLeft", eventId: CATCHUP.id, early, how: "leave" });
const meeting = (...es: Record<string, unknown>[]) => {
  const k = start();
  for (const e of es) add(k, e);
  return meetingCheck(ctxOf(k));
};

describe("the catch-up", () => {
  it("on time, camera on, muted, the rota window shared and stopped, left at the end: right", () => {
    expectPass(meeting(join(), shareRota, stop, leave()));
  });
  it("mic on, camera off, late, the whole screen, never stopped, left early, never shared: wrong, by name", () => {
    expectFail(meeting(join({ mic: true }), shareRota, stop, leave()), /microphone on/);
    expectFail(meeting(join({ camera: false }), shareRota, stop, leave()), /camera off/);
    expectFail(meeting(join({ minutesLate: 9 }), shareRota, stop, leave()), /9 minutes after/);
    expectFail(meeting(join(), { ...shareRota, kind: "screen", title: "Screen 1" }, stop, leave()), /whole screen/);
    expectFail(meeting(join(), { ...shareRota, title: "Inbox - Outlook", app: "outlook" }, stop, leave()), /Inbox - Outlook/);
    expectFail(meeting(join(), shareRota, leave()), /still sharing/);
    expectFail(meeting(join(), shareRota, stop, leave(true)), /left before Daniel finished/);
    expectFail(meeting(join(), leave()), /did not share it/);
  });
  it("never joined: not done", () => {
    expectPending(meeting());
  });
});

/* ── the three alarming emails ─────────────────────────────────────── */

const withMail = (k: Kit, fn: (m: Message) => Message) => ctxOf(k, { mail: { ...k.ctx().mail!, messages: k.ctx().mail!.messages.map(fn) } });
const reported = (ids: string[], as: "phishing" | "junk" = "phishing") => (m: Message) => (ids.includes(m.id) ? { ...m, folder: F.junk, reported: as } : m);
const BOTH = [SCAM.id, SCAM_DOCSHARE];

describe("the three alarming emails", () => {
  it("the inbox has both scams and Ravi's real email (what Daniel's email says)", () => {
    const ids = start().ctx().mail!.messages.map((m) => m.id);
    expect(ids).toEqual(expect.arrayContaining([SCAM.id, SCAM_DOCSHARE, GENUINE.id]));
    expect(JOBS.find((j) => j.id === "scam")!.ask).toMatch(/Three alarming emails.*Two are scams/);
  });
  it("both scams reported as phishing, Ravi's left alone: right", () => {
    expectPass(scamCheck(withMail(start(), reported(BOTH))));
  });
  it("only one scam reported, or neither: not done, naming what is left", () => {
    const one = scamCheck(withMail(start(), reported([SCAM.id])));
    expect(one.status).toBe("pending");
    expect(text(one)).toMatch(/DocShare scam is still in the Inbox/);
    expect(text(scamCheck(withMail(start(), reported([SCAM_DOCSHARE]))))).toMatch(/missed-parcel scam is still in the Inbox/);
    expect(text(scamCheck(start().ctx()))).toMatch(/Neither scam was reported/);
  });
  it("Ravi's reported too, a scam's link clicked, junk not phishing, deleted: wrong, by name", () => {
    expectFail(scamCheck(withMail(start(), reported([...BOTH, GENUINE.id]))), /genuine/);
    const k = start();
    add(k, { type: "linkClicked", id: SCAM.id, linkId: "pay", href: "https://parcel-redelivery-uk.example/pay", safe: false });
    expectFail(scamCheck(withMail(k, reported(BOTH))), /card details/);
    const k2 = start();
    add(k2, { type: "linkClicked", id: SCAM_DOCSHARE, linkId: "sign", href: "https://northfield-supplies.docshare-login.example/sign-in", safe: false });
    expectFail(scamCheck(withMail(k2, reported(BOTH))), /work password/);
    expectFail(scamCheck(withMail(start(), reported(BOTH, "junk"))), /adverts/);
    expectFail(scamCheck(withMail(start(), (m) => (m.id === SCAM_DOCSHARE ? { ...m, folder: F.deleted } : reported([SCAM.id])(m)))), /Deleting the DocShare email/);
    expectFail(scamCheck(withMail(start(), (m) => (m.id === SCAM.id ? { ...m, folder: F.deleted } : m))), /IT never hears/);
  });
});

/* ── Copilot's draft to Rita ───────────────────────────────────────── */

const GOOD_RITA = "Hi Rita,\n\nYour delivery has moved from Thursday to Friday, between 8am and 10am. Sorry for any trouble.\n\nKind regards,\nJordan";
const toRita = (own = GOOD_RITA) => ({ type: "mailSent", id: "c1", mode: "new", to: [M12.ADDR.rita], cc: [], bcc: [], subject: "Change to your delivery day", body: own, ownBody: own, attachments: [] });
const asked = { type: "copilotAsked", chatId: "c", msgId: "m", replyId: "r", prompt: "Draft an email to Rita...", files: [], job: COPILOT_JOB, quality: "good", missing: [] };

describe("Copilot's draft to Rita", () => {
  it("asked Copilot, checked the time, sent to Rita: right", () => {
    const k = start();
    add(k, asked);
    add(k, toRita());
    expectPass(copilotCheck(ctxOf(k)));
  });
  it("Copilot's wrong time left in, a gap left in, no Copilot at all: wrong, by name", () => {
    const k = start();
    add(k, asked);
    add(k, toRita(GOOD_RITA.replace("8am and 10am", "9am and 11am")));
    expectFail(copilotCheck(ctxOf(k)), /Check the time/);
    const k2 = start();
    add(k2, asked);
    add(k2, toRita(GOOD_RITA.replace("Jordan", "[Your name]")));
    expectFail(copilotCheck(ctxOf(k2)), /Your name/);
    const k3 = start();
    add(k3, toRita());
    expectFail(copilotCheck(ctxOf(k3)), /first draft from Copilot/);
  });
});

/* ── the courier ───────────────────────────────────────────────────── */

const RET: CourierBooking = { ...M10.KAI_1, ref: "HW-NEW001", tracking: "HWP 1111 2222", by: "Jordan Miles", collect: M10.KAI_1.collect, deliver: { name: "Brightwater Cups Ltd", lines: ["Unit 4, Riverside Trade Centre"], town: "Derby", postcode: "DE1 2QY" }, parcels: 2, weightKg: 12, size: "medium", service: "nextDay", date: M10.D1, reference: "RMA 5561", price: 21.48 };
const courier = (...bs: CourierBooking[]) => {
  const k = start();
  for (const b of bs) add(k, { type: "courierBooked", ref: b.ref, tracking: b.tracking, booking: b });
  return courierCheck(ctxOf(k, { web: { ...emptyWeb(), bookings: [...M10.SEEDED_BOOKINGS, ...bs] } }));
};

describe("the courier", () => {
  it("booked once, exactly as Sarah asked: right", () => {
    expectPass(courier(RET));
  });
  it("booked twice, both boxes' weight, no reference: wrong, by name; none booked: not done", () => {
    expectFail(courier(RET, { ...RET, ref: "HW-NEW002" }), /charge twice/);
    expectFail(courier({ ...RET, weightKg: 24 }), /both boxes together/);
    expectFail(courier({ ...RET, reference: "" }), /RMA 5561/);
    expectPending(courier());
  });
});

/* ── the scorecard's words ─────────────────────────────────────────── */

describe("the scorecard's words", () => {
  it("lesson-only advice is taken out; the reason stays", () => {
    expect(tidy("That went to Tom, not Rita. Press Put this step back to the start, on the right, and try again.")).toBe("That went to Tom, not Rita.");
    expect(tidy("A booking cannot be changed. Cancel it in My bookings.")).toBe("A booking cannot be changed. Cancel it in My bookings.");
  });
  it("each mark links to the lesson that teaches what went wrong", () => {
    expect(lessonFor("report", "There is no filter on Supplier.")).toEqual(LESSONS.m5Filter);
    expect(lessonFor("report", "You typed 2 in E3, a number.")).toEqual(LESSONS.m6First);
    expect(lessonFor("file", "Write the date year first, with dashes: 2026-12-04.")).toEqual(LESSONS.m9Name);
    expect(lessonFor("file", "Tom Hale at Harlow Packaging has the checklist.")).toEqual(LESSONS.m9Share);
    expect(lessonFor("meeting", "You joined with your camera off.")).toEqual(LESSONS.m3Join);
    expect(lessonFor("reply", "Your message does not say sorry.")).toEqual(LESSONS.m2Sorry);
  });
  it("a careless morning: every job lost, each with its reason", () => {
    const k = doReport(start(), { filter: null });
    row7(k, ["Approve", "691.20", "0", "ok"]).save();
    shareWith(renamed(k, "Thursday van checklist.docx"), `${LOST.split("/").slice(0, -1).join("/")}/Thursday van checklist.docx`, [WHO.sarahPatel, WHO.tomHale], "edit");
    k.openFile(NOTICE);
    pdf(k);
    add(k, reply({ ownBody: GOOD_REPLY.replace("Kind regards", "Cheers"), body: "" }));
    for (const e of [join({ mic: true }), shareRota, stop, leave()]) add(k, e);
    add(k, toRita(GOOD_RITA.replace("8am and 10am", "9am and 11am")));
    add(k, { type: "courierBooked", ref: "HW-NEW009", tracking: "x", booking: { ...RET, ref: "HW-NEW009", weightKg: 24 } });
    const c = withMail(k, reported([SCAM.id, GENUINE.id]));
    c.web = { ...emptyWeb(), bookings: [...M10.SEEDED_BOOKINGS, { ...RET, ref: "HW-NEW009", weightKg: 24 }] };
    const marks = markAll(c);
    for (const m of marks) expect(m.status, `${m.id}: ${m.say}`).toBe("wrong");
    expect(marks.filter((m) => m.status === "right").length).toBeLessThan(PASS_MARK);
    expect(markJob("report", c).say).toMatch(/filter/);
  });
});
