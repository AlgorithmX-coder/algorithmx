/* The final task, "Monday morning at the desk": the morning's story, its
 * files and emails, the nine jobs Daniel sends, and the seed that sets up
 * the practice computer for them. Each job draws on a different part of
 * the course and is judged by finalChecks.ts. Pure data, so the checks and
 * the tests read it without React. */

import type { SimSeed } from "../shell/sim";
import type { FileNeed, Needs } from "../win11/ensure";
import { MAIL_PEOPLE as P } from "../win11/seed";
import { ME, msg, type Message } from "../win11/outlook/mail";
import { at as atDay, workdayName, type CalEvent } from "../win11/outlook/cal";
import { buildBook } from "../win11/excel/books";
import { readWorkbook, writeWorkbook } from "../win11/excel/file";
import { workbookOut } from "../win11/excel/workbook";
import { makeDoc } from "../win11/word/doc";
import { writeDoc } from "../win11/word/file";
import { writePaper, type PaperDoc } from "../win11/edge/paper";
import { ONEDRIVE_ROOT } from "../win11/cloud";
import { HARLOW_DAYS, MONDAY_PART, MONDAY_SCRIPT } from "../win11/teams/scripts";
import { STORY_DAY } from "../modules/xlChecks";
import * as M10 from "../modules/m10Data";
import * as M11 from "../modules/m11Data";
import * as M12 from "../modules/m12Data";

/* ── the morning ───────────────────────────────────────────────────── */

export const DAY = HARLOW_DAYS.today;
const t = (h: number, m = 0) => atDay(DAY, h, m);
/** The practice clock when the morning starts. */
export const START_CLOCK = "09:40";
const D = "northfieldsupplies.example";
export const ADDR = {
  daniel: `daniel.okafor@${D}`,
  sarah: `sarah.patel@${D}`,
  emma: `emma.clarke@${D}`,
  tomReid: `tom.reid@${D}`,
  imran: "imran.ahmed@kentbakery.example",
  rita: M12.ADDR.rita,
} as const;

const SIG = {
  daniel: "Daniel Okafor\nOffice Manager | Northfield Supplies\n01632 960 400",
  imran: "Imran Ahmed\nOwner, Kent Bakery",
};

/* ── 1. a customer's question (Module 2) ───────────────────────────── */

export const ORDER = "4471";
export const IMRAN_SUBJECT = `Order ${ORDER} this week`;
export const IMRAN_MSG: Message = msg({
  id: "final-imran-4471",
  from: P.imran,
  subject: IMRAN_SUBJECT,
  time: t(8, 52),
  body: `Hello Jordan,\n\nCould you tell me when our order ${ORDER} will arrive this week? And are the 4 boxes of paper cups coming with it? We are nearly out.\n\nThanks,\n${SIG.imran}`,
});

/* ── 2. the 10:00 catch-up (Module 3) ──────────────────────────────── */

export const CATCHUP: CalEvent = {
  id: "final-ev-catchup",
  title: "Monday catch-up",
  start: t(10),
  end: t(10, 20),
  organiser: P.daniel,
  required: [ME, P.sarah, P.emma],
  location: "Microsoft Teams Meeting",
  teams: true,
  script: MONDAY_SCRIPT,
  response: "accepted",
  reminder: 15,
  body: "Hi all,\n\nOur usual Monday catch-up. Please join on time, with your camera on and your microphone muted until you speak.\n\nDaniel",
};
/** Joining this many minutes after the start still counts as on time. */
export const LATE_BY = 5;
export const ROTA = "Documents/Rotas/Rota 2026.xlsx";

/* ── 3. the delivery report (Modules 5 and 6) ──────────────────────── */

export const REPORT_DIR = "Documents/Deliveries";
export const REPORT_NAME = "2026-12-07 Delivery report.xlsx";
export const REPORT = `${REPORT_DIR}/${REPORT_NAME}`;
export const REPORT_SHEET = "Deliveries";
export const REPORT_HEAD = ["Delivery note", "Supplier", "Number expected", "Number received", "Number missing"];
/** Delivery note, supplier, expected, received. */
export const REPORT_ROWS: [string, string, number, number][] = [
  ["DN-41020", "Kent Flour Mills", 40, 40],
  ["DN-77830", "Harlow Packaging", 12, 10],
  ["BWD-2231", "Brightwater Cups", 30, 30],
  ["DN-77836", "Harlow Packaging", 20, 17],
  ["OS-1188", "Oakfield Stationery", 15, 15],
  ["DN-41027", "Kent Flour Mills", 25, 24],
];
export const FIRST_ROW = 2;
export const LAST_ROW = FIRST_ROW + REPORT_ROWS.length - 1;
export const TOTAL_ROW = LAST_ROW + 2;
export const MISSING_TOTAL = REPORT_ROWS.reduce((a, r) => a + r[2] - r[3], 0);
export const FILTER_SUPPLIER = "Harlow Packaging";
export function reportBook() {
  return buildBook([
    {
      name: REPORT_SHEET,
      rows: [REPORT_HEAD, ...REPORT_ROWS.map((r) => [...r, ""]), [], ["", "", "", "Total missing", ""]],
      widths: [110, 160, 130, 130, 130],
      freezeTop: true,
    },
  ]);
}
export const REPORT_CONTENT = () => writeWorkbook(reportBook());

/* ── 4. a file with a name nobody could find (Module 9) ────────────── */

export const DRAFTS = `${ONEDRIVE_ROOT}/Drafts`;
export const LOST_NAME = "Document7.docx";
export const LOST = `${DRAFTS}/${LOST_NAME}`;
export const VAN_NAME = { want: "2026-12-04 Thursday van checklist.docx", date: "2026-12-04", dateSays: "4 December 2026", doc: "the checklist", words: "Thursday van checklist" };
export const VAN = `${DRAFTS}/${VAN_NAME.want}`;
const VAN_DOC = () => writeDoc(makeDoc(["Thursday van checklist", "Written 4 December 2026 by Sarah Patel", "Tyres and lights checked", "Delivery notes printed for every drop", "Cages strapped before the van leaves"]));

/* ── 5 and 6. an invoice and a courier (Module 10) ─────────────────── */

const ukAt = (s: string, h = 9) => {
  const [d, m, y] = s.split("/").map(Number);
  return new Date(y, m - 1, d, h).getTime();
};
const paperFile = (path: string, doc: PaperDoc): FileNeed => ({ path, content: writePaper(doc), modified: "date" in doc && /^[0-9]{2}[/][0-9]{2}[/][0-9]{4}$/.test(doc.date) ? ukAt(doc.date, 10) : DAY });
export const INVOICE_LOG = M10.LOG;
export const LOG_START = workbookOut(readWorkbook(M10.LOG_NAME, M10.LOG_L2, STORY_DAY).wb, STORY_DAY);

/* ── 7. three alarming emails (Module 11) ──────────────────────────── */

export const SCAM = M11.SCAM_PARCEL;
/** The DocShare sign-in scam every practice inbox already holds (win11/seed.ts). */
export const SCAM_DOCSHARE = "m-docshare";
export const GENUINE = M11.REAL_IT;

/* ── 8. a draft from Copilot (Module 12) ───────────────────────────── */

export const COPILOT_JOB = "m12-delivery";

/* ── 9. a notice in Word (Module 8) ────────────────────────────────── */

export const NOTICE_DIR = "Documents/Notices";
export const NOTICE_NAME = "Car park closure";
export const NOTICE = `${NOTICE_DIR}/${NOTICE_NAME}.docx`;
export const NOTICE_PDF = `${NOTICE_DIR}/${NOTICE_NAME}.pdf`;
export const NOTICE_TITLE = "Car park closed on Friday";
export const NOTICE_H1 = ["What is happening", "Where to park", "Who to ask"];
/** The Friday the car park closes: the coming one, or next week's when the
 * morning is itself a Friday, so the date is always still ahead, whatever
 * day the learner sits the task. */
export const noticeFriday = (day: number) => atDay(day, 0, 0, (5 - new Date(day).getDay() + 7) % 7 || 7);
export const NOTICE_WHEN = workdayName(noticeFriday(DAY));
const NOTICE_DOC = () =>
  writeDoc(
    makeDoc([
      NOTICE_TITLE,
      NOTICE_H1[0],
      `The staff car park is being resurfaced on ${NOTICE_WHEN}, from 6am until 6pm.`,
      NOTICE_H1[1],
      "Please use the Market Street car park. Keep your ticket and claim it back on an expenses form.",
      NOTICE_H1[2],
      "Sarah Patel, Warehouse Supervisor, on 01632 960 412.",
    ]),
  );

/* ── Daniel's email: the jobs ──────────────────────────────────────── */

export type LessonRef = { mod: string; lesson: number; title: string };
export const lessonHref = (l: LessonRef) => `/desk-ready/${l.mod}?lesson=${l.lesson}`;

export interface JobDef {
  id: string;
  /** Short, for the list and the scorecard. */
  title: string;
  /** What Daniel asks, in full. */
  ask: string;
  /** One quiet line. */
  hint: string;
  /** The lesson that teaches it. */
  lesson: LessonRef;
  /** What it would say on a CV. */
  cv: string;
}

const L = (mod: string, lesson: number, title: string): LessonRef => ({ mod, lesson, title });
export const LESSONS = {
  m2Say: L("m2", 3, "Say what you need, once"),
  m2Sorry: L("m2", 5, "Polite but direct: chasing and saying sorry"),
  m3Join: L("m3", 2, "Joining a Teams or Zoom call"),
  m3Share: L("m3", 3, "Mute, camera and sharing your screen"),
  m5Filter: L("m5", 4, "Sort and filter"),
  m6Sum: L("m6", 2, "SUM, AVERAGE and COUNT"),
  m6First: L("m6", 1, "Your first formula"),
  m4Save: L("m4", 5, "Saving your work"),
  m8Head: L("m8", 1, "Headings, lists and tables"),
  m8Pdf: L("m8", 4, "Making a PDF"),
  m9Name: L("m9", 2, "File names you can find again"),
  m9Share: L("m9", 5, "Who can see it: sharing settings"),
  m10Check: L("m10", 2, "Checking an invoice against a delivery"),
  m10Book: L("m10", 4, "Booking systems"),
  m11Scam: L("m11", 1, "Spotting a scam email"),
  m12Draft: L("m12", 2, "Asking it to draft an email"),
};

export const JOBS: JobDef[] = [
  {
    id: "reply",
    title: "Answer Imran at Kent Bakery",
    ask: `Imran at Kent Bakery has asked about order ${ORDER}. Reply to his email: it arrives on Wednesday, between 7am and 9am. The paper cups are out of stock, so they will follow next Monday: say sorry about that.`,
    hint: "Reply to his email (not New mail): greet him, give the day and the time, say sorry about the cups, and sign off.",
    lesson: LESSONS.m2Say,
    cv: "Answered a customer's delivery question by email, with the facts and a short apology",
  },
  {
    id: "meeting",
    title: "The 10:00 catch-up on Teams",
    ask: "Join the 10:00 Monday catch-up on Teams on time, with your camera on and your microphone muted. Emma will ask to see the rota (Rota 2026, in Documents > Rotas): share just that window, stop when asked, and leave when I end it.",
    hint: "Open the rota in Excel first. Join from the reminder or the calendar, then Share, Window, Rota 2026.",
    lesson: LESSONS.m3Share,
    cv: "Joined a team call on Teams and shared a spreadsheet window on request",
  },
  {
    id: "report",
    title: "Finish the delivery report",
    ask: `Finish the delivery report for the week of 7 December, ${REPORT_NAME.replace(/\.xlsx$/, "")} in Documents > Deliveries. Work out Number missing on each row with a formula, put the total missing in E${TOTAL_ROW} with SUM, filter Supplier to show only ${FILTER_SUPPLIER} for my call, and save it.`,
    hint: `In E${FIRST_ROW} type =C${FIRST_ROW}-D${FIRST_ROW} and fill it down; the total is a SUM of the column; the filter is on the Data tab.`,
    lesson: LESSONS.m6Sum,
    cv: "Completed a weekly delivery report in Excel with formulas, a total and a filter",
  },
  {
    id: "file",
    title: "Find, rename and share the checklist",
    ask: `Sarah saved her Thursday van checklist in your OneDrive as ${LOST_NAME}. Find it, give it the house name (the date on it, year first, then Thursday van checklist), and share it with Sarah Patel and Tom Reid, our driver, so they can read it but not change it.`,
    hint: "Search your OneDrive for Document7, press F2 to rename, then right-click, Share, Can view.",
    lesson: LESSONS.m9Share,
    cv: "Renamed shared files to a naming rule and shared them with named people only",
  },
  {
    id: "invoice",
    title: "Check Harlow's invoice HP-2291",
    ask: "Check Harlow's invoice HP-2291 (in Accounts > Invoices to check, on the Operations Team files in File Explorer) against PO 4417 and delivery note DN-77812. Fill in row 7 of the Invoice log: the Decision, what to Pay and what to Hold (both with VAT), and a Note. Then save the log.",
    hint: "Pay only for what arrived; hold back the rest. Pay and Hold both include VAT.",
    lesson: LESSONS.m10Check,
    cv: "Checked a supplier invoice against the order and the delivery note before payment",
  },
  {
    id: "courier",
    title: "Book the Brightwater collection",
    ask: "Sarah needs the Brightwater return collected: her email has the details. Book it once, exactly as she asks, on Hopwell Couriers.",
    hint: "Hopwell Couriers is in Edge's favourites. Weight is per parcel; the reference is the RMA number.",
    lesson: LESSONS.m10Book,
    cv: "Booked a courier collection online to a customer's exact details",
  },
  {
    id: "scam",
    title: "Three alarming emails",
    ask: "Three alarming emails are waiting in the inbox. Two are scams: report each one as phishing. The third is real: leave it where it is. Don't click anything in the scams.",
    hint: "Check who really sent each one, and what it asks you to do. Report, then Report phishing, for each scam.",
    lesson: LESSONS.m11Scam,
    cv: "Spotted and reported phishing emails, and kept a genuine one",
  },
  {
    id: "copilot",
    title: "Tell Rita her delivery has moved",
    ask: "Sarah wants Rita at Oak Street Deli told that her delivery has moved (her email has the details). Get a first draft from Copilot, check every detail against Sarah's email, and send it to Rita.",
    hint: "Give Copilot who, what, when, the tone and the length. Then fix its gaps and its mistakes before you send.",
    lesson: LESSONS.m12Draft,
    cv: "Used Copilot for a first draft, then checked and corrected it before sending",
  },
  {
    id: "notice",
    title: "The car park notice, as a PDF",
    ask: `The car park notice in Documents > Notices is plain text. Make its first line the Title and the three section lines Heading 1, then save it as a PDF with the same name in the same folder.`,
    hint: "Title and Heading 1 are in Styles on the Home tab. Then File, Export, Create PDF/XPS.",
    lesson: LESSONS.m8Head,
    cv: "Formatted a notice in Word with styles and published it as a PDF",
  },
];

/** How many jobs must be right to pass. */
export const PASS_MARK = 7;

export const DANIEL_SUBJECT = "This morning's jobs";
export const DANIEL_MSG: Message = msg({
  id: "final-daniel-monday",
  from: P.daniel,
  subject: DANIEL_SUBJECT,
  time: t(9, 31),
  body: `Hi Jordan,\n\nWelcome to Monday. Here is what I need from you this morning. Do them in any order, but the catch-up is at 10:00.\n\n${JOBS.map((j, i) => `${i + 1}. ${j.ask}`).join("\n\n")}\n\nPress Finish when you're done and I'll look over everything.\n\nThanks,\nDaniel\n\n${SIG.daniel}`,
});

/* ── the practice computer ─────────────────────────────────────────── */

const FILES: FileNeed[] = [
  { path: REPORT, content: REPORT_CONTENT(), modified: t(8, 5) },
  { path: LOST, content: VAN_DOC(), modified: atDay(DAY, 15, 12, -3) },
  { path: NOTICE, content: NOTICE_DOC(), modified: atDay(DAY, 16, 40, -3) },
  ...M10.PAPER_FILES.map(([p, d]) => paperFile(p, d)),
  { path: M10.LOG, content: M10.LOG_L2, modified: atDay(DAY, 15, 40, -3), meta: { by: "Priya Shah" } },
];

/** What the morning needs. Nothing is "fresh": a reload never puts work back. */
export function finalNeeds(first: boolean): Needs {
  return {
    folders: [REPORT_DIR, NOTICE_DIR, DRAFTS, M10.PO_DIR, M10.DN_DIR, M10.INV_DIR],
    files: FILES,
    messages: [DANIEL_MSG, IMRAN_MSG, M10.MAIL_RETURN, SCAM, GENUINE, M12.MAIL_DELIVERY],
    contacts: M12.CONTACTS,
    events: [CATCHUP],
    web: { bookings: M10.SEEDED_BOOKINGS },
    copilot: { jobs: [COPILOT_JOB] },
    /* the meeting is set up once: after a reload a call carries on, or stays left */
    ...(first ? { remind: [CATCHUP.id], teams: { meeting: { eventId: CATCHUP.id, title: CATCHUP.title, script: MONDAY_SCRIPT, state: "none" as const, part: MONDAY_PART } } } : {}),
  };
}

/** The seed: Outlook open on Daniel's email, the clock at 09:40. */
export function finalSeed(first: boolean): SimSeed {
  return { open: ["outlook"], clock: START_CLOCK, needs: finalNeeds(first) };
}
