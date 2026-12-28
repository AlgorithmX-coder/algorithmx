/* The final task's marking: one pure check per job, run once, on Finish,
 * against the practice computer as it was left (the files on disk, the
 * mailbox, the bookings) and everything the learner did this morning (the
 * events). Each job is right, wrong (with what was wrong, by name), or not
 * done. Careless work loses the mark: nothing here passes on a near miss.
 * Built on the module checks, so the final says the same things the lessons
 * do, without the lessons' "put this step back" advice. */

import type { CheckResult, StepCtx } from "../shell/sim";
import { fail, pass, pending } from "../shell/sim";
import { findByPath, isInBin, pathOf, type FsNode, type SimFs } from "../win11/fs";
import { F, type Message } from "../win11/outlook/mail";
import { readWorkbook } from "../win11/excel/file";
import { workbookOut, type WorkbookOut } from "../win11/excel/workbook";
import { docOut, type DocOut } from "../win11/word/doc";
import { docFromFile } from "../win11/word/wdController";
import { MAIL_PEOPLE as P } from "../win11/seed";
import type { Sent } from "../modules/m1Checks";
import { writeReason, type WriteSpec } from "../modules/m2Checks";
import { formulaReason } from "../modules/xlMaths";
import { cellAt, changedCells, diskBook, sheetOf, strayReason, STORY_DAY } from "../modules/xlChecks";
import { LOG_ROW7, returnStep } from "../modules/m10Checks";
import { FAKE_TYPED, PARCEL_CLICK } from "../modules/m11Checks";
import { deliveryReason } from "../modules/m12Checks";
import { diskPdf } from "../modules/m8Checks";
import { accessReason, nameReason, WHO, type AccessSpec } from "../modules/m9Checks";
import * as M10 from "../modules/m10Data";
import { ADDR as M12_ADDR } from "../modules/m12Data";
import {
  CATCHUP,
  COPILOT_JOB,
  DRAFTS,
  FILTER_SUPPLIER,
  FIRST_ROW,
  GENUINE,
  IMRAN_MSG,
  IMRAN_SUBJECT,
  JOBS,
  LAST_ROW,
  LATE_BY,
  LESSONS,
  LOG_START,
  LOST_NAME,
  MISSING_TOTAL,
  NOTICE,
  NOTICE_H1,
  NOTICE_PDF,
  NOTICE_TITLE,
  REPORT,
  REPORT_CONTENT,
  REPORT_NAME,
  REPORT_ROWS,
  REPORT_SHEET,
  SCAM,
  SCAM_DOCSHARE,
  TOTAL_ROW,
  VAN_NAME,
  type LessonRef,
} from "./finalData";

type E = Record<string, unknown> & { type: string };
const evs = (ctx: StepCtx): E[] => (ctx.raw ?? []) as unknown as E[];
const of = (ctx: StepCtx, type: string): E[] => evs(ctx).filter((e) => e.type === type);
const lastOf = <T>(xs: T[]): T | undefined => xs[xs.length - 1];
const low = (s: unknown) => String(s ?? "").trim().toLowerCase();
const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();
const fsOf = (ctx: StepCtx) => ctx.fs as SimFs | undefined;

/* ── 1. the reply to Imran ─────────────────────────────────────────── */

const IMRAN = P.imran.address;
export const REPLY_SPEC: WriteSpec = {
  mode: "reply",
  source: { id: IMRAN_MSG.id, desc: `Imran's email, ${IMRAN_SUBJECT}`, sender: "Imran" },
  want: { to: [IMRAN] },
  keepSubject: IMRAN_SUBJECT,
  greet: { kind: "name", first: "Imran", pron: "his", example: "Hi Imran,", who: "Imran, a customer who writes to you" },
  facts: [
    { re: /wednesday/i, need: "say the day it arrives, Wednesday" },
    { re: /\b7\s*(:00|\.00)?\s*(am|a\.m\.)?\s*(to|-|and|until|till|–)\s*9(?![0-9])/i, need: "give the time it arrives, between 7am and 9am" },
    { re: /\bcups?\b/i, need: "say what is happening with the paper cups" },
    { re: /monday/i, need: "say the cups will follow next Monday" },
  ],
  wrong: [
    { re: /\b(tuesday|thursday|friday)\b/i, say: "Your reply names the wrong day. Daniel said order 4471 arrives on Wednesday, and the cups follow next Monday." },
    { re: /\b(8|9)\s*(:00)?\s*(am)?\s*(to|-|and|until|till|–)\s*(10|11)(?![0-9])/i, say: "Your reply gives the wrong time. Daniel said between 7am and 9am." },
  ],
  apology: { what: "the paper cups are out of stock, so they will follow next Monday" },
  signoff: "formal",
  reader: "Imran",
  maxWords: 110,
  copied: [JOBS[0].ask],
  example: "Hi Imran,\n\nOrder 4471 will arrive on Wednesday, between 7am and 9am. Sorry, the paper cups are out of stock, so they will follow next Monday.\n\nKind regards,\nJordan",
};

export function replyCheck(ctx: StepCtx): CheckResult {
  const sends = of(ctx, "mailSent") as unknown as Sent[];
  const toImran = sends.filter((s) => s.inReplyTo === IMRAN_MSG.id || [...s.to, ...s.cc].some((a) => low(a) === IMRAN));
  const last = lastOf(toImran);
  if (!last) return pending("Nothing was sent to Imran. Reply to his email about order 4471.");
  const r = writeReason(ctx, last, REPLY_SPEC);
  return r ? fail(r) : pass();
}

/* ── 2. the 10:00 catch-up ─────────────────────────────────────────── */

export function meetingCheck(ctx: StepCtx): CheckResult {
  const mine = (t: string) => of(ctx, t).filter((e) => !e.eventId || e.eventId === CATCHUP.id);
  const joins = mine("meetingJoined");
  const j = joins[0];
  const now = ctx.now ?? 0;
  if (!j) return pending(now > CATCHUP.end ? "You missed the 10:00 catch-up: nobody joined it from your computer." : "You did not join the 10:00 catch-up.");
  const again = "Set the camera and the microphone on the screen before you press Join now.";
  if (j.audio === "none") return fail(`You joined with Don't use audio, so you could not hear anyone and nobody could hear you. ${again}`);
  if (j.mic) return fail(`You joined with your microphone on. Daniel's invitation asked everyone to join muted, so the noise around you went into the call. ${again}`);
  if (!j.camera) return fail(`You joined with your camera off. Daniel's invitation asked for cameras on. ${again}`);
  const late = Number(j.minutesLate);
  if (late > LATE_BY) return fail(`You joined ${late} minutes after it started. Join a minute or two before 10:00, so nobody waits for you.`);
  const shares = of(ctx, "shareStarted");
  const s = lastOf(shares);
  if (!s) {
    const left = lastOf(mine("meetingLeft"));
    return left || ctx.teams?.meeting?.stage === "left" ? fail("Emma asked to see the rota, and you did not share it. Open Rota 2026 in Excel first, then in the meeting press Share, then choose its window.") : pending("The meeting is still going: Emma is waiting to see the rota.");
  }
  const wrongShare = shares.find((x) => x.kind === "screen" || !low(x.title).includes("rota 2026"));
  if (wrongShare) {
    if (wrongShare.kind === "screen") return fail("You shared your whole screen, so everyone could see everything on it, your inbox included. Share just the window that is needed: Share, then the Rota 2026 window under Window.");
    return fail(`You shared ${String(wrongShare.title)}, so everyone saw that instead of the rota. Share just the Excel window called Rota 2026.`);
  }
  const stoppedAfter = evs(ctx).lastIndexOf(s) < evs(ctx).map((e) => e.type).lastIndexOf("shareStopped");
  const left = lastOf(mine("meetingLeft"));
  if (!left) return pending(ctx.teams?.meeting?.stage === "in" ? "You are still in the meeting. Leave when Daniel ends it." : "You did not leave the meeting at the end.");
  if (left.early) return fail("You left before Daniel finished the meeting, so you missed the end of it. Stay until he thanks everyone, then press Leave.");
  if (!stoppedAfter) return fail("You were still sharing the rota when Daniel asked you to stop. Press Stop sharing on the bar at the top of the screen as soon as you are asked.");
  return pass();
}

/* ── 3. the delivery report ────────────────────────────────────────── */

export const REPORT_START: WorkbookOut = workbookOut(readWorkbook(REPORT_NAME, REPORT_CONTENT(), STORY_DAY).wb, STORY_DAY);
const REPORT_CELLS = [...REPORT_ROWS.map((_, i) => `E${FIRST_ROW + i}`), `E${TOTAL_ROW}`];

export function reportReason(book: WorkbookOut): string | null {
  const sh = sheetOf(book, REPORT_SHEET);
  for (let i = 0; i < REPORT_ROWS.length; i++) {
    const r = FIRST_ROW + i;
    const [note, , exp, got] = REPORT_ROWS[i];
    const why = formulaReason(cellAt(sh, `E${r}`), { sheet: REPORT_SHEET, addr: `E${r}`, where: `E${r} (Number missing for ${note})`, value: exp - got, model: `=C${r}-D${r}`, rows: { head: 1, total: TOTAL_ROW } });
    if (why) return why;
  }
  const range = `E${FIRST_ROW}:E${LAST_ROW}`;
  const tot = formulaReason(cellAt(sh, `E${TOTAL_ROW}`), {
    sheet: REPORT_SHEET,
    addr: `E${TOTAL_ROW}`,
    where: `E${TOTAL_ROW} (the total missing)`,
    value: MISSING_TOTAL,
    model: `=SUM(${range})`,
    fn: "SUM",
    range,
    rows: { head: 1, total: TOTAL_ROW, last: REPORT_ROWS[REPORT_ROWS.length - 1][0], first: REPORT_ROWS[0][0], colWhat: { C: "Number expected", D: "Number received", E: "Number missing" } },
  });
  if (tot) return tot;
  const stray = changedCells(book, REPORT_START, REPORT_CELLS.map((a) => `${REPORT_SHEET}!${a}`));
  if (stray.length) return strayReason(book, REPORT_START, stray);
  const f = sh?.filter;
  const crit = f?.columns ?? {};
  const keys = Object.keys(crit);
  if (!keys.length) return `There is no filter on Supplier. Daniel wanted to see only ${FILTER_SUPPLIER}: Data, Filter, then the arrow on Supplier, untick Select All and tick ${FILTER_SUPPLIER}.`;
  const other = keys.find((k) => k !== "B");
  if (other) return `The filter is on column ${other}${cellAt(sh, `${other}1`)?.raw ? ` (${cellAt(sh, `${other}1`)?.raw})` : ""}. Daniel asked about the Supplier: clear that filter and filter column B.`;
  const c = crit.B;
  if (c.kind !== "values") return `Use the list of names under the Supplier arrow: untick Select All, then tick just ${FILTER_SUPPLIER}.`;
  if (c.values.length !== 1 || c.values[0] !== FILTER_SUPPLIER) return `The filter shows ${c.values.join(" and ") || "nothing"}. Daniel asked for ${FILTER_SUPPLIER} only.`;
  return null;
}

export function reportCheck(ctx: StepCtx): CheckResult {
  const disk = diskBook(fsOf(ctx), REPORT);
  if (!disk) return fail(`${REPORT_NAME} is not in Documents > Deliveries any more. It should stay where it is, with the same name.`);
  const view = ctx.book?.(REPORT) ?? null;
  const unsaved = !!view && view.windowId !== null && view.dirty;
  const touched = changedCells(disk, REPORT_START, []).length > 0 || Object.keys(sheetOf(disk, REPORT_SHEET)?.filter?.columns ?? {}).length > 0;
  if (!touched) return unsaved ? fail(`You worked on the delivery report but never saved it, so the file on disk is still blank. Press Ctrl+S when you finish.`) : pending("The delivery report was not touched.");
  const r = reportReason(disk);
  if (!r) return pass();
  /* right in Excel, but the last of it not saved */
  if (unsaved && view && !reportReason(view)) return fail("It is right in Excel, but the last changes were not saved, so the file on disk is not finished. Press Ctrl+S when you finish.");
  return fail(r);
}

/* ── 4. the misplaced checklist ────────────────────────────────────── */

const firstLine = (n: FsNode): string => {
  try {
    const d = docOut(docFromFile(n.name, n.content));
    return d.body[0]?.text ?? "";
  } catch {
    return "";
  }
};

/** Sarah's checklist, wherever it is now and whatever it is called. */
export function vanFile(fs: SimFs | undefined): FsNode | undefined {
  if (!fs) return undefined;
  const all = Object.values(fs.nodes).filter((n) => n.kind === "file" && /\.docx$/i.test(n.name) && !isInBin(fs, n.id));
  return all.find((n) => norm(firstLine(n)) === "thursday van checklist");
}

export const VAN_ACCESS = (path: string): AccessSpec => ({
  path,
  want: { [WHO.sarahPatel]: "view", [WHO.tomReid]: "view" },
  never: {
    [WHO.tomHale]: "Tom Hale at Harlow Packaging has the checklist, and he is not our Tom. Our driver is Tom Reid, at a northfieldsupplies address. Remove Tom Hale in Manage access.",
    [WHO.sarahPearce]: "Sarah Pearce, a customer, has the checklist. The Sarah who wrote it is Sarah Patel, at a northfieldsupplies address. Remove Sarah Pearce in Manage access.",
  },
  noWideLinks: true,
  what: "the checklist",
});

export function fileCheck(ctx: StepCtx): CheckResult {
  const fs = fsOf(ctx);
  if (!fs) return pending();
  const n = vanFile(fs);
  if (!n) return fail(`Sarah's checklist (${LOST_NAME}) has gone: it was deleted. Restore it from the Recycle Bin.`);
  const path = pathOf(fs, n.id);
  const folder = path.split("/").slice(0, -1).join("/");
  const renamed = n.name !== LOST_NAME;
  const access = accessReason(fs, VAN_ACCESS(path));
  const shared = access !== "";
  if (!renamed && !shared) return pending(`${LOST_NAME} is still in Drafts, not renamed or shared.`);
  if (folder !== DRAFTS) return fail(`The checklist was moved to ${folder.split("/").join(" > ")}. Daniel asked you to rename it and share it, not move it: it stays in Drafts in your OneDrive.`);
  const nr = nameReason(n.name, VAN_NAME);
  if (nr) return fail(renamed ? nr : `It is still called ${LOST_NAME}. Give it the house name: ${VAN_NAME.want}.`);
  if (access === "") return fail(`It is renamed, but not shared with both Sarah Patel and Tom Reid. Right-click it, Share, and give them Can view.`);
  if (access) return fail(access);
  return pass();
}

/* ── 5. Harlow's invoice ───────────────────────────────────────────── */

const LOG_CELLS = LOG_ROW7.map((f) => `${M10.LOG_SHEET}!${f.addr}`);

export function invoiceReason(book: WorkbookOut): string | null {
  const sh = sheetOf(book, M10.LOG_SHEET);
  for (const f of LOG_ROW7) {
    const r = f.reason(cellAt(sh, f.addr), sh);
    if (r) return r;
  }
  const stray = changedCells(book, LOG_START, LOG_CELLS);
  return stray.length ? strayReason(book, LOG_START, stray) : null;
}

export function invoiceCheck(ctx: StepCtx): CheckResult {
  const disk = diskBook(fsOf(ctx), M10.LOG);
  if (!disk) return fail("The Invoice log is not in Accounts any more. It should stay where it is, with the same name.");
  const view = ctx.book?.(M10.LOG) ?? null;
  const unsaved = !!view && view.windowId !== null && view.dirty;
  const touched = changedCells(disk, LOG_START, []).length > 0;
  if (!touched) return unsaved ? fail("You filled in the Invoice log but never saved it, so the file on disk still has row 7 empty. Press Ctrl+S when you finish.") : pending("Row 7 of the Invoice log is still empty.");
  const r = invoiceReason(disk);
  if (!r) return pass();
  if (unsaved && view && !invoiceReason(view)) return fail("It is right in Excel, but the last changes were not saved, so the log on disk is not finished. Press Ctrl+S when you finish.");
  return fail(r);
}

/* ── 6. the courier ────────────────────────────────────────────────── */

const RETURN = returnStep();
export function courierCheck(ctx: StepCtx): CheckResult {
  const r = RETURN(ctx);
  return r.status === "pending" ? pending("No collection was booked for the Brightwater return.") : r;
}

/* ── 7. the three alarming emails ──────────────────────────────────── */

const msgOf = (ctx: StepCtx, id: string): Message | undefined => ctx.mail?.messages.find((m) => m.id === id);

const DOCSHARE_CLICK = "That link goes to northfield-supplies.docshare-login.example, a fake sign-in page built to take your work password. DocShare Secure is not a service we use, and a real shared document never needs your password typed into an email link. On a real computer, close the page without typing anything and tell IT.";

/** The two scams, with what is wrong if each is dealt with the wrong way. */
const SCAMS = [
  { id: SCAM.id, what: "missed-parcel", after: "your card details" },
  { id: SCAM_DOCSHARE, what: "DocShare", after: "your work password" },
];

export function scamCheck(ctx: StepCtx): CheckResult {
  for (const e of evs(ctx)) {
    if (e.type === "fakeTyped" || e.type === "fakeSubmitted") return fail(FAKE_TYPED);
    if (e.type === "linkClicked" && e.id === SCAM.id) return fail(PARCEL_CLICK);
    if (e.type === "linkClicked" && e.id === SCAM_DOCSHARE) return fail(DOCSHARE_CLICK);
  }
  const g = msgOf(ctx, GENUINE.id);
  const genuineWhy = "it comes from Ravi's own Northfield address, asks you only to restart your PC, and says IT will never ask for your password";
  if (g && g.folder === F.junk) return fail(`Ravi's email about restarting your PC is genuine: ${genuineWhy}. Reporting a real email tells IT it is a scam, and you would miss what it says.`);
  if (g && g.folder === F.deleted) return fail(`Ravi's email about restarting your PC is genuine: ${genuineWhy}. Alarming is not the same as fake: it should have stayed in the Inbox.`);
  if (!msgOf(ctx, SCAM.id)) return pending();
  const left: string[] = [];
  for (const sc of SCAMS) {
    const s = msgOf(ctx, sc.id);
    /* a mailbox without it (an older practice computer) has nothing to report */
    if (!s || (s.reported === "phishing" && s.folder === F.junk)) continue;
    if (s.reported === "junk") return fail(`Report junk is for unwanted adverts. The ${sc.what} email is trying to get ${sc.after}, so it is phishing: Report, then Report phishing.`);
    if (s.folder === F.deleted) return fail(`Deleting the ${sc.what} email hides it from you, but IT never hears about it, and the next person may fall for it. Report it as phishing instead.`);
    left.push(sc.what);
  }
  if (!left.length) return pass();
  if (left.length === SCAMS.length) return pending("Neither scam was reported: the missed-parcel email and the DocShare email are both still in the Inbox.");
  return pending(`The ${left[0]} scam is still in the Inbox, not reported. There are two scams: report each one as phishing.`);
}

/* ── 8. Copilot's draft to Rita ────────────────────────────────────── */

export function copilotCheck(ctx: StepCtx): CheckResult {
  const rita = low(M12_ADDR.rita);
  const sends = (of(ctx, "mailSent") as unknown as Sent[]).filter((s) => [...s.to, ...s.cc, ...s.bcc].some((a) => low(a) === rita) || /deliver/i.test(s.subject));
  const last = lastOf(sends);
  const asked = of(ctx, "copilotAsked").some((e) => e.job === COPILOT_JOB);
  if (!last) return pending(asked ? "You asked Copilot, but nothing was sent to Rita." : "Nothing was sent to Rita.");
  const r = deliveryReason(last);
  if (r) return fail(r);
  if (!asked) return fail("The email to Rita is right, but Daniel asked you to get a first draft from Copilot and check it. Practise that: it is how most offices now write routine emails.");
  return pass();
}

/* ── 9. the car park notice ────────────────────────────────────────── */

const NOTICE_TEXT = [NOTICE_TITLE, ...NOTICE_H1];

export function noticeDocReason(d: DocOut, what: string): string | null {
  const first = d.body.find((p) => p.text.trim());
  if (!first || norm(first.text) !== norm(NOTICE_TITLE)) return `The first line of ${what} should still say ${NOTICE_TITLE}.`;
  if (first.style !== "Title") return first.style.startsWith("Heading") ? `In ${what}, ${NOTICE_TITLE} is ${first.style}. The notice's own name at the very top is the Title style.` : `In ${what}, ${NOTICE_TITLE} is ordinary text (${first.style}), not the Title style.`;
  for (const h of NOTICE_H1) {
    const p = d.body.find((x) => norm(x.text) === norm(h));
    if (!p) return `"${h}" is missing from ${what}.`;
    if (p.style !== "Heading 1") {
      const bold = p.style === "Normal" && (p.allBold || (p.size ?? 0) >= 13);
      return bold ? `In ${what}, "${h}" is made bold, so it looks like a heading, but Word still sees an ordinary line: use Heading 1 in Styles.` : `In ${what}, "${h}" is ${p.style}, not Heading 1.`;
    }
  }
  const stray = d.body.find((p) => (p.style === "Title" || p.style.startsWith("Heading")) && !NOTICE_TEXT.some((t) => norm(t) === norm(p.text)));
  if (stray) return `In ${what}, "${stray.text.trim().slice(0, 50)}" is ${stray.style}, but it is not a section heading: it should be Normal.`;
  return null;
}

export function noticeCheck(ctx: StepCtx): CheckResult {
  const fs = fsOf(ctx);
  if (!fs) return pending();
  const pdf = diskPdf(fs, NOTICE_PDF);
  if (!pdf) {
    const elsewhere = Object.values(fs.nodes).find((n) => n.kind === "file" && /\.pdf$/i.test(n.name) && !isInBin(fs, n.id) && norm(diskPdf(fs, pathOf(fs, n.id))?.body[0]?.text ?? "") === norm(NOTICE_TITLE));
    if (elsewhere) return fail(`The PDF was saved as ${pathOf(fs, elsewhere.id).split("/").join(" > ")}. Daniel asked for the same name in the same folder: Documents > Notices > Car park closure.pdf.`);
    const doc = findByPath(fs, NOTICE);
    const styled = doc && doc.kind === "file" && !noticeDocReason(docOut(docFromFile(doc.name, doc.content)), "the notice");
    return styled ? fail("The notice is formatted, but there is no PDF of it in Documents > Notices: File, Export, Create PDF/XPS.") : pending("The notice is still plain text, and there is no PDF of it.");
  }
  const r = noticeDocReason(pdf, "the PDF");
  return r ? fail(`${r} Format the notice in Word first, then make the PDF again, so the PDF has the styles in it.`) : pass();
}

/* ── the scorecard ─────────────────────────────────────────────────── */

export type MarkStatus = "right" | "wrong" | "undone";
export interface JobMark {
  id: string;
  status: MarkStatus;
  /** What was wrong, or what was left to do; empty when right. */
  say: string;
  /** The lesson to go back to. */
  lesson: LessonRef;
}

const CHECKS: Record<string, (ctx: StepCtx) => CheckResult> = {
  reply: replyCheck,
  meeting: meetingCheck,
  report: reportCheck,
  file: fileCheck,
  invoice: invoiceCheck,
  courier: courierCheck,
  scam: scamCheck,
  copilot: copilotCheck,
  notice: noticeCheck,
};

/** Lesson advice ("Press Put this step back to the start, on the right") has
 *  no place in the final: there are no steps. Drop those sentences. */
export function tidy(say: string): string {
  const parts = say.split(/(?<=[.!?])\s+(?=[A-Z"])/);
  const kept = parts.filter((p) => !/put this step back|on the right, and try again|this step\b|press rejoin/i.test(p));
  return (kept.length ? kept : parts).join(" ").trim();
}

/** The lesson that teaches what went wrong (the job's own lesson by default). */
export function lessonFor(id: string, say: string): LessonRef {
  const job = JOBS.find((j) => j.id === id)!;
  if (id === "report") {
    if (/filter/i.test(say)) return LESSONS.m5Filter;
    if (/saved|ctrl\+s/i.test(say)) return LESSONS.m4Save;
    if (/\bE[2-7]\b/.test(say) && !/\bE9\b/.test(say)) return LESSONS.m6First;
  }
  if (id === "notice" && /pdf/i.test(say) && !/style|heading|title/i.test(say)) return LESSONS.m8Pdf;
  if (id === "file" && (/name|ending|date|still called/i.test(say) && !/share|access|can view|can edit/i.test(say))) return LESSONS.m9Name;
  if (id === "reply" && /sorry/i.test(say)) return LESSONS.m2Sorry;
  if (id === "meeting" && /joined|join/i.test(say) && !/shar/i.test(say)) return LESSONS.m3Join;
  return job.lesson;
}

const UNDONE: Record<string, string> = {
  reply: "Nothing was sent to Imran.",
  meeting: "You did not join the 10:00 catch-up.",
  report: "The delivery report was not touched.",
  file: "The checklist was not renamed or shared.",
  invoice: "Row 7 of the Invoice log is still empty.",
  courier: "No collection was booked.",
  scam: "Neither scam was reported.",
  copilot: "Nothing was sent to Rita.",
  notice: "There is no PDF of the notice.",
};

export function markJob(id: string, ctx: StepCtx): JobMark {
  const r = CHECKS[id](ctx);
  if (r.status === "pass") return { id, status: "right", say: "", lesson: JOBS.find((j) => j.id === id)!.lesson };
  const say = tidy(r.status === "fail" ? r.reason : r.nudge || UNDONE[id]);
  return { id, status: r.status === "fail" ? "wrong" : "undone", say, lesson: lessonFor(id, say) };
}

export function markAll(ctx: StepCtx): JobMark[] {
  return JOBS.map((j) => markJob(j.id, ctx));
}
