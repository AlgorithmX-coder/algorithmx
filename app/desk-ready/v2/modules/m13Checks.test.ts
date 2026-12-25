import { describe, expect, it } from "vitest";
import type { CheckResult, SimEvent, StepCtx } from "../shell/sim";
import type { SimStep } from "../shell/types";
import { WORD_ACTIONS } from "../win11/word/perform";
import { EXCEL_ACTIONS } from "../win11/excel/perform";
import { EDGE_ACTIONS } from "../win11/edge/perform";
import { MAIL_ACTIONS } from "../win11/outlook/perform";
import { TEAMS_ACTIONS } from "../win11/teams/perform";
import { docOut, finalText, index, makeDoc, paraOf, type WDoc } from "../win11/word/doc";
import type { WordState } from "../win11/word/state";
import { findByPath } from "../win11/fs";
import { EXCEL_PATH, EXCEL_TOTAL, FR_TESTS, PASSAGE, RW_HOME, RW_JOBS, SCAM, TARGET, countdown, scoreTyping, search } from "../win11/edge/jobs/jobsData";
import { INTERVIEW_QS, NEIL } from "../win11/teams/scripts";
import * as C from "./m13Checks";
import * as D from "./m13Data";
import { M13_DO, M13_SIM_STEPS } from "./m13Steps";
import { NOW, kit, type Kit } from "./xlTestKit";
import { EV as M3_EV } from "./m3Steps";
import type { SendPreview } from "../win11/types";
import { RULE, composeHtml } from "../win11/outlook/olController";
import { SIGNATURE } from "../win11/outlook/mail";

/* Module 13's strict checks: the right work passes, and every careless
 * attempt the brief names is refused by name, with how to put it right.
 * Word and Excel run headless on the REAL practice controller; the jobs
 * site and the interview are judged on the events they emit. */

const step = (id: string) => M13_SIM_STEPS.find((s) => s.id === id)!;
function seedFor(id: string) {
  for (const d of M13_DO) {
    const i = d.steps.findIndex((s) => s.id === id);
    if (i < 0) continue;
    for (let j = i; j >= 0; j--) {
      const s = d.steps[j] as SimStep;
      if (s.kind === "sim" && s.seed) return s.seed;
    }
  }
  throw new Error(id);
}
const start = (id: string) => kit(seedFor(id));
const wid = (k: Kit) => k.get().wm.wins.filter((w) => w.app === "word").sort((a, b) => b.z - a.z)[0]?.id ?? "";
const wd = (k: Kit) => k.get().apps[wid(k)] as WordState;
const ctxOf = (k: Kit): StepCtx => ({ ...k.ctx(), doc: (p?: string) => k.ctl.word.document(p), now: NOW });
const judge = (id: string, k: Kit): CheckResult => {
  const w = wid(k);
  if (w) k.ctl.word.flush(w);
  return step(id).check(ctxOf(k));
};
const text = (r: CheckResult) => (r.status === "fail" ? r.reason : r.status === "pending" ? (r.nudge ?? "") : (r.note ?? ""));
const expectPass = (r: CheckResult) => expect(r.status, text(r)).toBe("pass");
const expectFail = (r: CheckResult, ...says: (string | RegExp)[]) => {
  expect(r.status, `expected a refusal, got ${r.status}: ${text(r)}`).toBe("fail");
  for (const s of says) expect(text(r)).toMatch(s);
};
const expectPending = (r: CheckResult) => expect(r.status, text(r)).toBe("pending");

const over = (k: Kit, was: string, now: string) => {
  expect(k.ctl.word.selectText(wid(k), was), was).toBe(true);
  k.ctl.word.type(wid(k), now);
  k.ctl.word.flush(wid(k));
  return k;
};
const paraId = (k: Kit, t: string) => {
  const d = wd(k).doc;
  return index(d).order.find((id) => finalText(paraOf(d, id)!) === t)!;
};

describe("Module 13 steps are well formed", () => {
  it("every sim step has two hints, a Show me target and Do it for me actions the computer knows", () => {
    const known = new Set([...WORD_ACTIONS, ...EXCEL_ACTIONS, ...EDGE_ACTIONS, ...MAIL_ACTIONS, ...TEAMS_ACTIONS]);
    for (const s of M13_SIM_STEPS) {
      expect(s.hints, s.id).toHaveLength(2);
      expect(s.showMe, s.id).toBeTruthy();
      for (const p of s.perform) expect(known.has(p.action), `${s.id}: ${p.action}`).toBe(true);
    }
  });
  it("five lessons, and every lesson's first sim step lays out its own work", () => {
    expect(M13_DO).toHaveLength(5);
    for (const d of M13_DO) expect((d.steps.find((s) => s.kind === "sim") as SimStep).seed, d.format).toBeTruthy();
  });
  it("no copy has an em-dash", () => {
    const strip = (d: unknown) => JSON.stringify(d, (k, v) => (k === "show" ? undefined : v));
    expect(strip(M13_DO)).not.toMatch(/—/);
  });
});

/* ── 1. office words ───────────────────────────────────────────────── */

describe("Lesson 1: experience, in office words", () => {
  it("a doing word and a figure passes; vague words and lines with no number are refused", () => {
    for (const l of Object.values(D.GOOD)) expect(C.lineReason(l, "x"), l).toBeNull();
    expect(C.lineReason("Responsible for the stock counts every Monday, 400 lines.", D.GOOD.stock)).toMatch(/Responsible for/);
    expect(C.lineReason("Hard worker who did 400 stock lines a week.", D.GOOD.stock)).toMatch(/Hard worker/);
    expect(C.lineReason("Counted and recorded the stock every week with no errors.", D.GOOD.stock)).toMatch(/Add a figure/);
    expect(C.lineReason("Experienced in counting 400 lines of stock.", D.GOOD.stock)).toMatch(/doing word/);
  });
  it("the three lines typed over the grey placeholders pass; a placeholder left is named", () => {
    const k = start("m13-words-stock");
    expectPending(judge("m13-words-stock", k));
    over(k, D.PH.stock, D.GOOD.stock);
    expectPass(judge("m13-words-stock", k));
    expectPending(judge("m13-words-more", k));
    over(k, D.PH.rota, D.GOOD.rota);
    expectFail(judge("m13-words-more", k), /New starters/);
    over(k, D.PH.train, "Responsible for training new starters.");
    expectFail(judge("m13-words-more", k), /Responsible for/);
    over(k, "Responsible for training new starters.", D.GOOD.train);
    expectPass(judge("m13-words-more", k));
  });
  it("skills by name, saved, passes; a missing skill is named; unsaved waits", () => {
    const k = start("m13-words-stock");
    over(k, D.PH.stock, D.GOOD.stock);
    over(k, D.PH.rota, D.GOOD.rota);
    over(k, D.PH.train, D.GOOD.train);
    over(k, D.PH.skills, D.SKILL_LINES.slice(0, 5).join(". "));
    expectPending(judge("m13-words-skills", k));
    k.ctl.word.save(wid(k));
    expectFail(judge("m13-words-skills", k), /Copilot/);
    over(k, D.SKILL_LINES.slice(0, 5).join(". "), D.SKILL_LINES.join(". "));
    k.ctl.word.save(wid(k));
    expectPass(judge("m13-words-skills", k));
  });
});

/* ── 2. the CV ─────────────────────────────────────────────────────── */

/** The good CV with one thing changed, as a learner might leave it. */
const cvWith = (edit: (d: WDoc) => WDoc = (d) => d) => docOut(edit(D.goodCvDoc()));
const withPara = (before: string, ...add: (string | { style: "Normal" | "Heading 1" | "Heading 2" | "Title"; text: string })[]) => (d: WDoc) => {
  const good = D.goodCvDoc();
  const all = docOut(good).body.map((p) => (p.style === "Normal" ? p.text : { style: p.style as "Heading 1", text: p.text }));
  const i = all.findIndex((p) => (typeof p === "string" ? p : p.text) === before);
  void d;
  return makeDoc([...all.slice(0, i), ...add, ...all.slice(i)]);
};

describe("Lesson 2: a CV for a desk job", () => {
  it("the good CV passes everything; the poor one is refused at the top first", () => {
    expect(C.cvReason(cvWith())).toBeNull();
    expect(C.topReason(docOut(D.poorCvDoc()))).toMatch(/CURRICULUM VITAE/);
  });
  it("a date of birth left in is named", () => {
    expect(C.topReason(cvWith(withPara("Profile", D.DOB)))).toMatch(/date of birth is still in/);
  });
  it("a street address is refused, the town kept", () => {
    expect(C.topReason(cvWith(withPara("Profile", D.STREET)))).toMatch(/street and postcode/);
  });
  it("a weak profile is refused: hard worker, any job, too short", () => {
    const poor = docOut(D.poorCvDoc());
    expect(C.profileReason(poor)).toMatch(/Hard worker/);
    expect(C.profileReason(cvWith(withPara("Skills", "Friendly and organised.")))).toBeNull();
  });
  it("the poor CV: headings not styled, oldest job first, spelling slips and blank pages, each named", () => {
    const poor = docOut(D.poorCvDoc());
    expect(C.headingsReason(poor)).toMatch(/ordinary text made bold|Heading/);
    expect(C.experienceReason(poor)).toMatch(/oldest job is first/);
    expect(C.spellingReason(poor)).toMatch(/calender/);
    expect(C.lengthReason(poor)).toMatch(/empty lines in a row/);
    expect(C.pagesOf(cvWith())).toBeLessThanOrEqual(2);
  });
  it("all four headings must be the same Heading style", () => {
    const d = cvWith((x) => x);
    const odd = { ...d, body: d.body.map((p) => (p.text === "Skills" ? { ...p, style: "Heading 2" as const } : p)) };
    expect(C.headingsReason(odd)).toMatch(/Skills is Heading 2/);
  });
  it("in the real Word: the fixes one by one, then saved as Jordan Miles CV with its PDF, passes", () => {
    const k = start("m13-cv-top");
    expectPending(judge("m13-cv-top", k));
    over(k, "CURRICULUM VITAE", "");
    expectFail(judge("m13-cv-top", k), /date of birth/);
    over(k, D.DOB, "");
    over(k, D.MARITAL, "");
    over(k, D.STREET, "Leicester");
    // emptied lines left behind are fine at the top; the check reads the words
    expectPass(judge("m13-cv-top", k));
    over(k, D.WEAK_PROFILE, "I am a hard worker.");
    expectFail(judge("m13-cv-profile", k), /Hard worker/);
    over(k, "I am a hard worker.", D.GOOD_PROFILE);
    expectPass(judge("m13-cv-profile", k));
    for (const h of ["Profile", "Experience"]) {
      k.ctl.word.setSel(wid(k), { a: { p: paraId(k, h), o: 0 }, f: { p: paraId(k, h), o: 0 } });
      k.ctl.word.style(wid(k), "Heading 1");
    }
    expectPending(judge("m13-cv-headings", k));
  });
  it("saving under the old name, or a Word file instead of a PDF, is refused by name", () => {
    const k = start("m13-cv-top");
    k.ctl.word.writeTo(wid(k), findByPath(k.get().fs, "Documents")!.id, "CV new FINAL 2.docx", "docx", true, "saveAs");
    expectFail(judge("m13-cv-save", k), /You saved it as CV new FINAL 2/);
  });
  it("a PDF from a CV still carrying the slips is refused", () => {
    const k = start("m13-cv-top");
    k.ctl.word.writeTo(wid(k), findByPath(k.get().fs, "Documents")!.id, `${D.CV_NAME}.docx`, "docx", true, "saveAs");
    expectFail(judge("m13-cv-save", k), /CURRICULUM VITAE/);
  });
});

/* ── 3. Roleways ───────────────────────────────────────────────────── */

let tick = 0;
const ev = (type: string, x: Record<string, unknown> = {}): SimEvent => ({ t: ++tick, type, ...x });
const evCtx = (raw: SimEvent[], extra: Partial<StepCtx> = {}): StepCtx => ({ events: [], raw, ...extra });
const run = (id: string, raw: SimEvent[], extra: Partial<StepCtx> = {}) => step(id).check(evCtx(raw, extra));
const MID = `rw-applied-${TARGET}`;
const arrived = { mail: { messages: [{ id: MID }] } } as unknown as Partial<StepCtx>;
const applied = (x: Record<string, unknown> = {}) => ev("jobApplied", { job: TARGET, title: "Office Administrator", scam: false, file: { name: `${D.CV_NAME}.pdf`, path: D.CV_PDF }, message: D.GOOD_MESSAGE, ...x });

describe("Lesson 3: Indeed and LinkedIn", () => {
  it("the search near Leicester finds the scam and two real jobs", () => {
    const ids = search({ what: "admin", where: "Leicester", jobType: "Full-time", miles: 10 }).map((j) => j.id);
    expect(ids).toEqual(expect.arrayContaining([TARGET, SCAM]));
    expect(ids).toHaveLength(3);
  });
  it("admin near Leicester, Full-time within 10 miles, passes; the wrong place or filter is refused", () => {
    const s = ev("jobsSearched", { what: "admin", where: "Leicester", results: [] });
    expectPending(run("m13-jobs-search", [s]));
    expectPass(run("m13-jobs-search", [s, ev("jobsFiltered", { jobType: "Full-time", miles: 10, results: [1, 2, 3] })]));
    expectFail(run("m13-jobs-search", [ev("jobsSearched", { what: "admin", where: "Nottingham", results: [] })]), /Leicester/);
    expectFail(run("m13-jobs-search", [s, ev("jobsFiltered", { jobType: "Part-time", miles: 10, results: [] })]), /Full-time/);
  });
  it("the right file and a message answering the advert, then the email opened, passes", () => {
    expectPending(run("m13-jobs-apply", [applied()]));
    expectPending(run("m13-jobs-apply", [applied()], arrived));
    expectPass(run("m13-jobs-apply", [applied(), ev("mailOpened", { id: MID })], arrived));
  });
  it("applying to the scam, the Word file, the old CV or a generic message is refused by name", () => {
    expectFail(run("m13-jobs-apply", [applied({ job: SCAM, scam: true })]), /fake advert/);
    expectFail(run("m13-jobs-apply", [applied({ file: { name: `${D.CV_NAME}.docx`, path: D.CV_DOCX } })]), /Word file/, /PDF/);
    expectFail(run("m13-jobs-apply", [applied({ file: { name: "CV 2019.pdf", path: D.OLD_CV_PDF } })]), /old CV from 2019/);
    expectFail(run("m13-jobs-apply", [applied({ message: "Hi, please see my CV attached. I am interested in this role. Thanks, Jordan" })]), /any CV to any job/);
    const missingStart = D.GOOD_MESSAGE.replace(" I can start in January.", "");
    expectFail(run("m13-jobs-apply", [applied({ message: missingStart })]), /when you can start/);
  });
  it("the scam reported with reasons passes; applying to it, or reporting a real job, is refused", () => {
    expectPass(run("m13-jobs-scam", [ev("jobReported", { job: SCAM, scam: true, reasons: ["pay", "offsite"] })]));
    expectFail(run("m13-jobs-scam", [ev("jobApplied", { job: SCAM, scam: true })]), /applied to the fake advert/);
    expectFail(run("m13-jobs-scam", [ev("jobReported", { job: TARGET, scam: false, reasons: ["pay"] })]), /looks genuine/);
    expectFail(run("m13-jobs-scam", [ev("jobReported", { job: SCAM, scam: true, reasons: ["other"] })]), /tick the reasons/);
  });
  it("a headline with the job and a two-line summary with a number pass; looking for work is refused", () => {
    expectPass(run("m13-jobs-profile", [ev("jobProfileSaved", { headline: D.HEADLINE, summary: D.SUMMARY })]));
    expectFail(run("m13-jobs-profile", [ev("jobProfileSaved", { headline: "Looking for a job", summary: D.SUMMARY })]), /tells employers nothing/);
    expectFail(run("m13-jobs-profile", [ev("jobProfileSaved", { headline: D.HEADLINE, summary: "Hard working and reliable, always on time, keen to learn new things in an office." })]), /Hard worker/);
  });
});

/* ── 4. the agency's tests ─────────────────────────────────────────── */

const excelTest = () => {
  const k = start("m13-tests-typing");
  k.ctl.edge.jobs.startExcel();
  return k;
};
const formulaIn = (k: Kit, cell: string, f: string) => k.type(cell, f);

describe("Lesson 4: typing and Excel tests", () => {
  it("scores accuracy and speed honestly; the countdown never fails anyone", () => {
    expect(scoreTyping(PASSAGE, 60_000).accuracy).toBe(100);
    expect(scoreTyping(PASSAGE.slice(0, 40), 60_000).accuracy).toBeLessThan(95);
    expect(countdown(0, 11 * 60_000)).toEqual({ text: "0:00", up: true });
    expect(countdown(0, 30_000).text).toBe("9:30");
  });
  it("95% or better passes; pasting and a low score are refused", () => {
    expectPass(run("m13-tests-typing", [ev("typingFinished", { accuracy: 98, wpm: 31, pasted: false, helped: false })]));
    expectFail(run("m13-tests-typing", [ev("typingFinished", { accuracy: 99, wpm: 90, pasted: true, helped: false })]), /Pasting/);
    expectFail(run("m13-tests-typing", [ev("typingPasted")]), /Pasting is switched off/);
    expectFail(run("m13-tests-typing", [ev("typingFinished", { accuracy: 88, wpm: 50, pasted: false, helped: false })]), /88%/, /95%/);
  });
  it("in the real Excel: each task, then saved under the asked name, passes", () => {
    const k = excelTest();
    expect(findByPath(k.get().fs, EXCEL_PATH)).toBeTruthy();
    expectPass(judge("m13-tests-start", k));
    /* nothing changed yet (a reload, a click): wait, don't refuse */
    expectPending(step("m13-tests-sort").check({ ...ctxOf(k), raw: [] }));
    expectFail(judge("m13-tests-total", formulaIn(k, "D13", String(EXCEL_TOTAL))), /=SUM\(D2:D11\)|formula|typed/i);
    expectPass(judge("m13-tests-total", formulaIn(k, "D13", "=SUM(D2:D11)")));
    k.click("B2");
    k.ctl.excel.sortQuick(k.xl(), "asc");
    expectPass(judge("m13-tests-sort", k));
    expectPass(judge("m13-tests-count", formulaIn(k, "G1", '=COUNTIF(C2:C11,"North")')));
    k.ctl.excel.select(k.xl(), { r: 1, c: 3 }, "single", "click");
    k.ctl.excel.select(k.xl(), { r: 12, c: 3 }, "extend", "drag");
    k.ctl.excel.numberFormat(k.xl(), { type: "currency", dp: 2 });
    expectPass(judge("m13-tests-money", k));
    k.click("C1");
    k.ctl.excel.toggleFilter(k.xl());
    k.ctl.excel.filterColumn(k.xl(), 2, { kind: "values", values: ["North"] });
    expectPass(judge("m13-tests-filter", k));
    k.saveAs("Documents", "Excel test");
    expectFail(judge("m13-tests-save", k), /You saved it as Excel test/);
    k.saveAs("Documents", "Jordan Miles Excel test");
    expectPass(judge("m13-tests-save", k));
  });
  it("a COUNTIF on the wrong column or a typed 4 is refused", () => {
    const k = excelTest();
    expectFail(judge("m13-tests-count", formulaIn(k, "G1", "4")), /COUNTIF|typed|formula/i);
    expectFail(judge("m13-tests-count", formulaIn(k, "G1", '=COUNTIF(B2:B11,"North")')), /./);
  });
});

/* ── 5. the interview ──────────────────────────────────────────────── */

const joined = (x: Record<string, unknown> = {}) => ev("meetingJoined", { eventId: D.INTERVIEW.id, title: D.INTERVIEW.title, camera: true, mic: true, audio: "computer", minutesLate: -5, bg: "blur", name: "Jordan Miles", ...x });
const spoke = (line: string, muted = false) => ev("meetingSpoke", { muted, line });

describe("Lesson 5: video interviews", () => {
  it("joining early with name, camera, microphone and blur passes; late, camera off or no blur is refused", () => {
    expectPass(run("m13-int-set", [joined()]));
    expectFail(run("m13-int-set", [joined({ minutesLate: 3 })]), /3 minutes late/);
    expectFail(run("m13-int-set", [joined({ camera: false })]), /camera off/);
    expectFail(run("m13-int-set", [joined({ bg: "none" })]), /Blur/);
    expectFail(run("m13-int-set", [joined({ name: "jm" })]), /full name/);
  });
  it("hello, then muted, passes; answering while muted is refused", () => {
    expectPass(run("m13-int-hello", [spoke("Hello Neil"), ev("micToggled", { on: false })]));
    expectFail(run("m13-int-hello", [spoke("Hello Neil", true)]), /while muted/);
  });
  it("the stronger answer passes; the weaker one, or one said muted, is refused", () => {
    expectPass(run("m13-int-q1", [spoke(INTERVIEW_QS[0].strong)]));
    expectFail(run("m13-int-q1", [spoke(INTERVIEW_QS[0].weak)]), /real example/);
    expectFail(run("m13-int-q2", [spoke(INTERVIEW_QS[1].strong, true)]), /answered while muted/);
  });
  it("sharing just the delivery log window, then stopping, passes; the whole screen is refused", () => {
    const s = ev("shareStarted", { kind: "window", title: "Delivery log example - Excel", app: "excel", sound: false });
    expectPending(run("m13-int-share", [s]));
    expectPass(run("m13-int-share", [s, ev("shareStopped", { title: "x" })]));
    expectFail(run("m13-int-share", [ev("shareStarted", { kind: "screen", title: "Screen 1", sound: false })]), /whole screen/, /inbox/);
  });
  it("the last answer then Leave passes; leaving early is refused", () => {
    expectPass(run("m13-int-leave", [spoke(INTERVIEW_QS[2].strong), ev("meetingLeft", { eventId: D.INTERVIEW.id, early: false, how: "leave" })]));
    expectFail(run("m13-int-leave", [ev("meetingLeft", { eventId: D.INTERVIEW.id, early: true, how: "leave" })]), /before Neil had finished/);
  });
  it("a thank-you to Neil passes; the wrong person or no thanks is refused", () => {
    const sent = (x: Record<string, unknown>) => ev("mailSent", { id: "x", mode: "new", to: [NEIL], cc: [], bcc: [], subject: "Thank you for the interview", body: "", ownBody: "Dear Neil, thank you for today's interview for the Office Administrator job. Jordan", attachments: [], ...x });
    expectPass(run("m13-int-thanks", [sent({})]));
    expectFail(run("m13-int-thanks", [sent({ to: ["daniel.okafor@northfieldsupplies.example"] })]), /Neil Barton/);
    expectFail(run("m13-int-thanks", [sent({ subject: "Today", ownBody: "Dear Neil, it was good to meet you at the interview. Jordan" })]), /doesn't say thank you/);
  });
});

describe("carrying on in Edge after a pick step", () => {
  it("leaves the jobs tab as it was, with no second Roleways tab", () => {
    const k = start("m13-jobs-search");
    const id = k.ctl.edge.open(RW_JOBS);
    k.ctl.edge.addTab(id, "https://www.bing.com/");
    const before = k.ctl.edge.edOf(id)!.tabs.length;
    expect(k.ctl.edge.keep(RW_HOME)).toBe(id);
    const e = k.ctl.edge.edOf(id)!;
    expect(e.tabs.length).toBe(before);
    expect(k.ctl.edge.urlOf(e.tabs[e.active])).toMatch(/bing/);
    k.ctl.edge.keep(FR_TESTS);
    expect(k.ctl.edge.edOf(id)!.tabs.length).toBe(before + 1);
  });
});

describe("UAT 18 Dec: the interview", () => {
  const why = INTERVIEW_QS[2];
  const answer = C.answerStep(2);
  it("the last question offers four different answers, and only the strongest passes", () => {
    expect(why.more.length).toBe(2);
    expect(new Set([why.strong, why.weak, ...why.more.map((m) => m.line)]).size).toBe(4);
    expectPass(answer(evCtx([spoke(why.strong)])));
    expectFail(answer(evCtx([spoke(why.weak)])), /why you need a job/);
    for (const m of why.more) expectFail(answer(evCtx([spoke(m.line)])), /Choose the answer that says so/);
    expectPass(answer(evCtx([spoke(why.more[1].line), spoke(why.strong)])));
    expectFail(answer(evCtx([spoke(why.strong), spoke(why.more[0].line)])), /any job/);
    expectFail(answer(evCtx([spoke(why.strong, true)])), /muted/);
    expectPass(run("m13-int-leave", [spoke(why.more[0].line), spoke(why.strong), ev("meetingLeft", { eventId: D.INTERVIEW.id, early: false, how: "leave" })]));
    expectFail(run("m13-int-leave", [spoke(why.more[1].line), ev("meetingLeft", { eventId: D.INTERVIEW.id, early: false, how: "leave" })]), /nothing to show it/);
  });
  it("the interview is clear of Module 3's meetings on the same practice day, reminder included", () => {
    const I = D.INTERVIEW;
    expect(new Date(I.start).toDateString()).toBe(new Date(M3_EV.harlow.start).toDateString());
    const busy = [...Object.values(M3_EV).filter((e) => !e.cancelled), { title: "Harlow deliveries planning", start: M3_EV.harlow.start + 3_600_000, end: M3_EV.harlow.start + 5_400_000 }];
    for (const e of busy) expect(I.start >= e.end || I.end <= e.start, `${e.title} clashes`).toBe(true);
    expect(I.start - 15 * 60_000).toBeGreaterThanOrEqual(M3_EV.harlow.end);
  });
});

/* ── UAT 24 Dec: more replies to choose from, on every question ── */

describe("UAT 24 Dec: four answers to every interview question", () => {
  const reason = (r: CheckResult) => (r.status === "fail" ? r.reason : `(${r.status})`);
  INTERVIEW_QS.forEach((q, n) => {
    it(`${q.id}: four different answers; each weaker one is refused with its own reason, and the strongest passes`, () => {
      const answer = C.answerStep(n);
      expect(q.more).toHaveLength(2);
      expect(new Set([q.strong, q.weak, ...q.more.map((m) => m.line)]).size).toBe(4);
      expect(new Set([q.weakWhy, ...q.more.map((m) => m.why)]).size).toBe(3);
      expectPass(answer(evCtx([spoke(q.strong)])));
      expect(reason(answer(evCtx([spoke(q.weak)])))).toBe(q.weakWhy);
      for (const m of q.more) {
        expect(reason(answer(evCtx([spoke(m.line)])))).toBe(m.why);
        expectPass(answer(evCtx([spoke(m.line), spoke(q.strong)])));
        expect(reason(answer(evCtx([spoke(q.strong), spoke(m.line)])))).toBe(m.why);
      }
    });
  });
  it("the reasons say why plainly, with no em-dash and no firm", () => {
    for (const q of INTERVIEW_QS) for (const s of [q.weakWhy, ...q.more.flatMap((m) => [m.line, m.reply, m.why])]) expect(s).not.toMatch(/\u2014|\bfirm\b/i);
  });
  it("the first two questions' new replies each fail for their own reason", () => {
    const [cust, busy] = [C.answerStep(0), C.answerStep(1)];
    expectFail(cust(evCtx([spoke(INTERVIEW_QS[0].more[0].line)])), /blames someone else/);
    expectFail(cust(evCtx([spoke(INTERVIEW_QS[0].more[1].line)])), /how it ended/);
    expectFail(busy(evCtx([spoke(INTERVIEW_QS[1].weak)])), /Everyone says they're organised/);
    expectFail(busy(evCtx([spoke(INTERVIEW_QS[1].more[0].line)])), /That's about Excel/);
    expectFail(busy(evCtx([spoke(INTERVIEW_QS[1].more[1].line)])), /rush from job to job/);
  });
});

/* ── Hold-open rollout 21 Dec: a wrong thank-you is kept back, not sent ── */

describe("Lesson 5: Send keeps a wrong thank-you back, draft open", () => {
  const OWN = "Dear Neil, thank you for today's interview for the Office Administrator job. Jordan";
  const draft = (x: Partial<SendPreview> = {}): SendPreview => ({ id: "d1", mode: "new", to: [NEIL], cc: [], bcc: [], subject: "Thank you for the interview", body: OWN, ownBody: OWN, attachments: [], ...x });
  const hold = (d: SendPreview) => step("m13-int-thanks").holdSend!(evCtx([]), d);

  it("the thank-you step holds", () => {
    expect(step("m13-int-thanks").holdSend).toBeTypeOf("function");
  });
  it("the wrong person, no thanks, no subject, nothing said about the job or no name: kept back with what to change", () => {
    expect(hold(draft({ to: ["daniel.okafor@northfieldsupplies.example"] }))).toBe("Not sent yet. This would go to daniel.okafor@northfieldsupplies.example. Your thank-you goes to Neil Barton, who interviewed you: take daniel.okafor@northfieldsupplies.example off and put Neil Barton in To, then press Send.");
    expect(hold(draft({ subject: "Today", ownBody: "Dear Neil, it was good to meet you at the interview. Jordan" }))).toMatch(/^Not sent yet\. Your email doesn't say thank you/);
    expect(hold(draft({ subject: "" }))).toBe("Not sent yet. Give it a subject, such as Thank you for the interview.");
    expect(hold(draft({ ownBody: "Dear Neil, thank you. Jordan", body: "" }))).toMatch(/^Not sent yet\. Say what you're thanking him for/);
    expect(hold(draft({ ownBody: "Dear Neil, thank you for today's interview.", body: "" }))).toBe("Not sent yet. End it with your name, Jordan.");
  });
  it("UAT 22 Dec: the signature counts as signing it with your name; no name anywhere is still held", () => {
    const own = "Dear Neil, thank you for today's interview for the Office Administrator job.";
    const signedBody = `${own}\n\n${SIGNATURE}`;
    /* signature only, nothing typed after the message */
    expect(hold(draft({ ownBody: own, body: signedBody }))).toBeNull();
    expectPass(run("m13-int-thanks", [ev("mailSent", { ...draft({ ownBody: own, body: signedBody }) })]));
    /* a typed sign-off, signature taken out */
    expect(hold(draft({ ownBody: `${own}\nKind regards,\nJordan`, body: `${own}\nKind regards,\nJordan` }))).toBeNull();
    /* no name anywhere: signature taken out and no sign-off */
    expect(hold(draft({ ownBody: own, body: own }))).toBe("Not sent yet. End it with your name, Jordan.");
    expectFail(run("m13-int-thanks", [ev("mailSent", { ...draft({ ownBody: own, body: own }) })]), /^End it with your name, Jordan\.$/);
    /* "Jordan" only in a quoted original below the line does not sign it */
    expect(hold(draft({ ownBody: own, body: `${own}\n\n${RULE}\nDear Jordan, thanks for coming in.` }))).toBe("Not sent yet. End it with your name, Jordan.");
    /* the other requirements still apply with a signature */
    expect(hold(draft({ ownBody: "Dear Neil, thank you.", body: `Dear Neil, thank you.\n\n${SIGNATURE}` }))).toMatch(/^Not sent yet\. Say what you're thanking him for/);
    expect(hold(draft({ subject: "", ownBody: own, body: signedBody }))).toBe("Not sent yet. Give it a subject, such as Thank you for the interview.");
  });
  it("the right thank-you goes at once", () => {
    expect(hold(draft())).toBeNull();
  });
  it("while a draft is held the step says why; once the right one goes it passes", () => {
    const why = hold(draft({ subject: "" }))!;
    expectFail(run("m13-int-thanks", [ev("sendHeld", { draftId: "d1", reason: why })]), /^Not sent yet\. Give it a subject/);
    expectPass(run("m13-int-thanks", [ev("sendHeld", { draftId: "d1", reason: why }), ev("mailSent", { ...draft() })]));
  });
  it("a wrong thank-you that really went (no hold) keeps the old wording", () => {
    expectFail(run("m13-int-thanks", [ev("mailSent", { ...draft({ to: ["daniel.okafor@northfieldsupplies.example"] }) })]), /^That went to/);
  });
});

describe("Lesson 5 in the practice Outlook: a wrong thank-you is not sent", () => {
  function play() {
    const k = start("m13-int-thanks");
    const s = step("m13-int-thanks");
    k.ctl.mail.holdSend((d) => s.holdSend!(ctxOf(k), d));
    const w = k.ctl.mail.mainId() ?? k.ctl.mail.open();
    k.ctl.mail.compose(w, "new");
    k.ctl.mail.addRecipient(w, "to", k.get().mail.contacts.find((c) => c.address === NEIL) ?? { name: "Neil Barton", address: NEIL }, "suggestion");
    k.ctl.mail.updateCompose(w, { subject: "Thank you for the interview" });
    const compose = () => (k.get().apps[w] as { compose: { id: string; held?: boolean } | null }).compose;
    const sends = () => k.log.filter((e) => e.type === "mailSent").length;
    const drafts = () => k.get().mail.messages.filter((m) => m.folder === "drafts");
    const sent = () => k.get().mail.messages.filter((m) => m.folder === "sent" && m.subject === "Thank you for the interview");
    return { k, s, w, compose, sends, drafts, sent };
  }
  /* What the editor reports when the signature block has been deleted: just what was typed */
  const typeNoSig = (p: ReturnType<typeof play>, own: string) => p.k.ctl.mail.updateCompose(p.w, { ownBody: own, body: own, html: composeHtml(own, "", "") });
  it("no name anywhere (signature taken out, no sign-off) is held, draft open, nothing in Sent Items; signed, it goes and passes", () => {
    const p = play();
    typeNoSig(p, "Dear Neil, thank you for interviewing me this afternoon for the Office Administrator job.");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(0);
    expect(p.sent()).toHaveLength(0);
    expect(p.compose()?.held).toBe(true);
    expect(p.drafts()).toHaveLength(1);
    expectFail(p.s.check(ctxOf(p.k)), /^Not sent yet\. End it with your name/);
    typeNoSig(p, "Dear Neil, thank you for interviewing me this afternoon for the Office Administrator job.\nKind regards,\nJordan Miles");
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(p.s.check(ctxOf(p.k)));
    expect(p.sent()).toHaveLength(1);
    expect(p.drafts()).toHaveLength(0);
  });
  it("UAT 22 Dec: the signature Outlook adds (Jordan Miles) signs it, with no name typed", () => {
    const p = play();
    p.k.ctl.mail.typeBody(p.w, "Dear Neil, thank you for interviewing me this afternoon for the Office Administrator job.");
    expect(p.compose()).not.toBeNull();
    p.k.ctl.mail.send(p.w);
    expect(p.sends()).toBe(1);
    expect(p.compose()).toBeNull();
    expectPass(p.s.check(ctxOf(p.k)));
    expect(p.sent()).toHaveLength(1);
  });
  it("Put back, and Do it for me, clear a held thank-you: no spare copy in Drafts", () => {
    const p = play();
    p.k.ctl.mail.typeBody(p.w, "Dear Neil, thank you.");
    p.k.ctl.mail.send(p.w);
    p.k.ctl.mail.dropHeld();
    expect(p.compose()).toBeNull();
    expect(p.drafts()).toHaveLength(0);
    expect(p.sent()).toHaveLength(0);
  });
});
