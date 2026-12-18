/* Module 13's story and its files: Jordan Miles, on the last week of an
 * office placement at Northfield Supplies, applies for an Office
 * Administrator job at Marlowe Property Services (invented, like every firm
 * here). Jordan's background: six years at Coopers Food Store (tills, stock
 * counts, complaints, the rota, new starters), a year and a half caring for
 * a parent, and the placement. Pure data, so the checks and tests read it. */

import { makeDoc, type WDoc } from "../win11/word/doc";
import { writeDoc, writePdf } from "../win11/word/file";
import { buildBook } from "../win11/excel/books";
import { writeWorkbook } from "../win11/excel/file";
import { at, inviteMessage, type CalEvent } from "../win11/outlook/cal";
import { ME, type Contact } from "../win11/outlook/mail";
import { HARLOW_DAYS, INTERVIEW_SCRIPT, NEIL } from "../win11/teams/scripts";

/* ── Jordan ───────────────────────────────────────────────────────── */

export const MY_EMAIL = "jordan.miles@email.example";
export const MY_PHONE = "07700 900461";

/* ── Lesson 1: experience, in office words ─────────────────────────── */

export const NOTES_PATH = "Documents/CV notes.txt";
export const NOTES_TEXT = [
  "Coopers Food Store, Leicester. Sales assistant, May 2019 to March 2025",
  "",
  "- tills every shift, about 300 customers a day, cash always right",
  "- complaints, mostly me. 10 to 15 a week, sorted most on the spot",
  "- stock count every monday. 400 lines. no mistakes at the audit",
  "- did the rota when Mandy was off. 12 staff, 3 months",
  "- showed the new starters what to do. 6 of them last year, all stayed",
].join("\n");

export const LINES_NAME = "My experience in office words.docx";
export const LINES_PATH = `Documents/${LINES_NAME}`;
export const EXPERIENCE = "Experience";
export const SKILLS = "Skills";
export const PH = { stock: "[Stock counts: type your line here]", rota: "[The rota: type your line here]", train: "[New starters: type your line here]", skills: "[Type each skill from this course on its own line]" };
export const TILLS_LINE = "Served about 300 customers a day on the tills, and balanced the cash at the end of every shift.";
export const COMPLAINTS_LINE = "Handled 10 to 15 customer complaints a week, and sorted most of them on the spot.";

export function linesDoc(): WDoc {
  const ph = (t: string) => ({ t, ph: true });
  return makeDoc([
    { style: "Title", text: "My experience, in office words" },
    { style: "Heading 1", text: EXPERIENCE },
    { runs: [{ t: "Sales Assistant, Coopers Food Store, Leicester. May 2019 to March 2025", b: true }] },
    TILLS_LINE,
    COMPLAINTS_LINE,
    { runs: [ph(PH.stock)] },
    { runs: [ph(PH.rota)] },
    { runs: [ph(PH.train)] },
    { style: "Heading 1", text: SKILLS },
    { runs: [ph(PH.skills)] },
  ]);
}

/** Lines that pass, for Do it for me and the hints. */
export const GOOD = {
  stock: "Counted and recorded stock for 400 lines every week, with no errors at audit.",
  rota: "Planned the weekly rota for 12 staff for three months while the manager was away.",
  train: "Trained 6 new starters on the tills and the shop floor last year, and all of them stayed.",
};
export const SKILL_LINES = ["Outlook: email, calendar and meeting invitations", "Excel formulas and filters", "Teams calls, chat and sharing a screen", "Shared files in OneDrive and SharePoint", "Spotting scams and phishing emails", "Using Copilot safely"];

/* ── Lesson 2: a CV for a desk job ─────────────────────────────────── */

export const POOR_NAME = "CV new FINAL.docx";
export const POOR_PATH = `Documents/${POOR_NAME}`;
export const CV_NAME = "Jordan Miles CV";
export const CV_DOCX = `Documents/${CV_NAME}.docx`;
export const CV_PDF = `Documents/${CV_NAME}.pdf`;

export const ROLE = {
  coopers: "Sales Assistant, Coopers Food Store, Leicester",
  carer: "Carer for a family member, Leicester",
  placement: "Office Administrator (placement), Northfield Supplies, Leicester",
};
export const DATES = { coopers: "May 2019 to March 2025", carer: "March 2025 to August 2026", placement: "September 2026 to December 2026" };
export const DONE_LINE = {
  coopers: ["Served about 300 customers a day and handled 10 to 15 complaints a week, most sorted on the spot.", "Counted and recorded stock for 400 lines every week, with no errors at audit."],
  carer: "Looked after a parent full time: ran a household budget of about £1,800 a month and kept a calender of 6 to 8 appointments a month.",
  placement: "Logged about 12 deliveries a day in Excel, answered customer emails, booked couriers and kept a seperate list of late deliverys.",
};
/** The three slips Word's Editor finds, and what they should be. */
export const SLIPS: [string, string][] = [
  ["calender", "calendar"],
  ["seperate", "separate"],
  ["deliverys", "deliveries"],
];
export const WEAK_PROFILE = "I am a hard worker who is looking for any job.";
export const GOOD_PROFILE = "Organised and friendly, with six years serving customers at Coopers Food Store, a year and a half caring for a parent and a placement as an office administrator. Confident with Outlook, Excel, Word and Teams. Looking for an office administrator job in Leicester.";
export const DOB = "Date of birth: 14 March 1994";
export const MARITAL = "Marital status: Single";
export const STREET = "27 Belgrave Gardens, Leicester LE4 6RT";
export const CONTACT = `${MY_PHONE} | ${MY_EMAIL}`;
export const BLANK_RUN = 34;

/** The CV as Jordan first wrote it: everything the lesson puts right. */
export function poorCvDoc(): WDoc {
  return makeDoc([
    { runs: [{ t: "CURRICULUM VITAE", b: true, size: 20 }] },
    { runs: [{ t: "Jordan Miles", b: true, size: 16 }] },
    DOB,
    MARITAL,
    STREET,
    CONTACT,
    "",
    { runs: [{ t: "Profile", b: true, u: true }] },
    WEAK_PROFILE,
    { style: "Heading 2", text: "Skills" },
    { list: "bullet", text: "Microsoft Outlook, Word and Excel (formulas, sorting and filters)" },
    { list: "bullet", text: "Microsoft Teams calls, chat and screen sharing" },
    { list: "bullet", text: "Shared files in OneDrive and SharePoint" },
    { list: "bullet", text: "Spotting scam emails, and using Copilot safely" },
    { list: "bullet", text: "Customer service, face to face and on the phone" },
    { runs: [{ t: "Experience", b: true }] },
    { runs: [{ t: ROLE.coopers, b: true }] },
    DATES.coopers,
    ...DONE_LINE.coopers,
    { runs: [{ t: ROLE.carer, b: true }] },
    DATES.carer,
    DONE_LINE.carer,
    { runs: [{ t: ROLE.placement, b: true }] },
    DATES.placement,
    DONE_LINE.placement,
    ...Array.from({ length: BLANK_RUN }, () => ""),
    { runs: [{ t: "Education", b: true, u: true }] },
    "Northgate Community College, Leicester",
    "GCSEs including English and Maths, 2010",
    "References available on request.",
  ]);
}

/** The CV as it should end up (what the next lessons attach, if Lesson 2 was skipped). */
export function goodCvDoc(): WDoc {
  return makeDoc([
    { style: "Title", text: "Jordan Miles" },
    `Leicester | ${CONTACT}`,
    { style: "Heading 1", text: "Profile" },
    GOOD_PROFILE,
    { style: "Heading 1", text: "Skills" },
    { list: "bullet", text: "Microsoft Outlook, Word and Excel (formulas, sorting and filters)" },
    { list: "bullet", text: "Microsoft Teams calls, chat and screen sharing" },
    { list: "bullet", text: "Shared files in OneDrive and SharePoint" },
    { list: "bullet", text: "Spotting scam emails, and using Copilot safely" },
    { list: "bullet", text: "Customer service, face to face and on the phone" },
    { style: "Heading 1", text: "Experience" },
    { runs: [{ t: ROLE.placement, b: true }] },
    DATES.placement,
    "Logged about 12 deliveries a day in Excel, answered customer emails, booked couriers and kept a separate list of late deliveries.",
    { runs: [{ t: ROLE.carer, b: true }] },
    DATES.carer,
    "Looked after a parent full time: ran a household budget of about £1,800 a month and kept a calendar of 6 to 8 appointments a month.",
    { runs: [{ t: ROLE.coopers, b: true }] },
    DATES.coopers,
    ...DONE_LINE.coopers,
    { style: "Heading 1", text: "Education" },
    "Northgate Community College, Leicester",
    "GCSEs including English and Maths, 2010",
    "References available on request.",
  ]);
}

/* ── Lesson 3: Roleways ────────────────────────────────────────────── */

export const OLD_CV_PDF = "Documents/CV 2019.pdf";

/** The files Lesson 3 attaches from: the CV (PDF and Word) and an old one. */
export function cvFiles(now: number) {
  const good = goodCvDoc();
  return [
    { path: CV_DOCX, content: writeDoc(good) },
    { path: CV_PDF, content: writePdf(good, CV_DOCX, `${CV_NAME}.docx`, false, now) },
    { path: OLD_CV_PDF, content: writePdf(makeDoc([{ style: "Title", text: "Jordan Miles" }, "Sales Assistant, Coopers Food Store, 2019 to now", "Hard working and reliable."]), null, "CV 2019.docx", false, now - 2_000 * 86_400_000), modified: now - 2_000 * 86_400_000 },
  ];
}

/** A covering message that answers what the advert asks for. */
export const GOOD_MESSAGE =
  "Dear Marlowe Property Services,\n\nI'd like to apply for the Office Administrator job. I have six years' experience helping customers at Coopers Food Store, face to face and on the phone. I'm confident with Outlook, Word and Excel, and on my placement at Northfield Supplies I kept the delivery records and files up to date and booked couriers and meetings in the calendar. I can start in January.\n\nMy CV is attached.\n\nKind regards,\nJordan Miles";
export const HEADLINE = "Office administrator | Customer service, Outlook, Excel and Teams";
export const SUMMARY = "Six years helping customers at Coopers Food Store and a placement as an office administrator, where I logged 12 deliveries a day in Excel.\nOrganised and calm on the phone, and looking for an office administrator job in Leicester.";

/* ── Lesson 5: the interview ───────────────────────────────────────── */

export const DAY = HARLOW_DAYS.today;
const t = (h: number, m = 0) => at(DAY, h, m);

export const NEIL_P = { name: "Neil Barton", address: NEIL };
export const INTERVIEW: CalEvent = {
  id: "m13-ev-interview",
  title: "Interview: Office Administrator, Marlowe Property Services",
  /* 16:30, clear of Module 3's afternoon on the same practice day (the
   * Harlow visit at 14:00, the 15:00 planning call, the 16:00 walk-round
   * Sarah is offered), and of their reminders */
  start: t(16, 30),
  end: t(17),
  organiser: NEIL_P,
  required: [ME],
  location: "Microsoft Teams Meeting",
  teams: true,
  guest: true,
  script: INTERVIEW_SCRIPT,
  response: "none",
  reminder: 15,
  body: "Hi Jordan,\n\nThank you for applying for our Office Administrator job. I'd like to invite you to a video interview on Teams. It will take about 20 minutes.\n\nPlease join a few minutes early, with your camera and microphone on. I may ask you to show an example of your work on screen, so have it open.\n\nKind regards,\nNeil Barton\nOffice Manager, Marlowe Property Services",
};
export const INVITE_MSG = inviteMessage(INTERVIEW, "m13-inv-interview", t(9, 2), { from: NEIL_P, to: [ME], external: true });

export const CONTACTS: Contact[] = [{ ...NEIL_P, lastUsed: t(9, 2), detail: "Office Manager, Marlowe Property Services" }];

export const LOG_NAME = "Delivery log example.xlsx";
export const LOG_PATH = `Documents/My work/${LOG_NAME}`;
/** Jordan's own example of a delivery log, built on the placement with made-up figures. */
export function logBook() {
  return buildBook([
    {
      name: "Log",
      rows: [
        ["Date", "Supplier", "Number expected", "Number received", "Number missing", "Status"],
        ["02/11/2026", "Brightline Supplies", 40, 40, 0, "On time"],
        ["03/11/2026", "Harlow Packaging", 24, 22, 2, "Short"],
        ["04/11/2026", "Kent Flour Mills", 60, 60, 0, "On time"],
        ["05/11/2026", "Brightwater Cups", 18, 18, 0, "Late"],
        ["06/11/2026", "Brightline Supplies", 35, 31, 4, "Short"],
        ["09/11/2026", "Harlow Packaging", 24, 24, 0, "On time"],
      ],
      widths: [86, 150, 120, 124, 118, 76],
      freezeTop: true,
    },
  ]);
}
export const LOG_CONTENT = () => writeWorkbook(logBook());
