import { jsPDF } from "jspdf";
import { accreditationLine, accreditationsFor, type AccreditationScheme, type CertificateCourse } from "@/app/lib/accreditation";
import {
  AWARENESS_LOCKUP,
  BYLINE,
  CLEARED_LOCKUP,
  DESK_READY_LOCKUP,
  EXPLORERS_LOCKUP,
  FLUENT_LOCKUP,
  OPS_LOCKUP,
  PRO_LOCKUP,
  type CertificateMark,
} from "@/app/lib/certificateMarks";

/* The completion certificate, as one shared A4 landscape template.
 *
 * Every course that prints a certificate of completion on paper draws it
 * here (Cyber Heroes keeps its own illustrated paper, and borrows only the
 * accreditation slot, drawAccreditation below). It is the AI Cleared
 * certificate's design, generalised: paper ground, the course's accent rule
 * down the left, a hairline frame, the course's own lockup, the holder's
 * name, what they completed, a row of facts ending in the serial, and the
 * fine print. What changes per course is only the data handed in and the
 * look (the accent and the lockup, which comes from the brand pack exported
 * from the live logo components: never redrawn).
 *
 * The accreditation slot sits just under the facts row, next to the serial.
 * It draws whatever accreditationsFor() returns, which is nothing while the
 * launch switch is off, and when it is nothing the sheet closes up so no
 * gap is left. Server only: never import from a client component. */

export const SHEET_W = 297;
export const SHEET_H = 210;

const INK = "#14161d";
const MUTED = "#5b6572";
const FAINT = "#98a0aa";
const LINE = "#d9dde2";
const PAPER = "#fbfaf7";

/** How a course looks on paper. */
export interface SheetLook {
  /** The accent: the rule, the eyebrow, the course name. */
  accent: string;
  /** The course lockup, and how tall to draw it (mm). */
  mark: CertificateMark;
  markH: number;
  /** "by AlgorithmX", for a lockup that does not carry it already. */
  byline?: { mark: CertificateMark; h: number };
}

export const SHEET_LOOKS: Partial<Record<CertificateCourse, SheetLook>> = {
  "cyber-pro": { accent: "#b4470f", mark: PRO_LOCKUP, markH: 9, byline: { mark: BYLINE, h: 5.2 } },
  "cyber-awareness": { accent: "#a5117f", mark: AWARENESS_LOCKUP, markH: 25 },
  "ai-cleared": { accent: "#0a7085", mark: CLEARED_LOCKUP, markH: 25 },
  "ai-fluent": { accent: "#4b3fc0", mark: FLUENT_LOCKUP, markH: 25 },
  "cyber-explorers": { accent: "#0a6675", mark: EXPLORERS_LOCKUP, markH: 8, byline: { mark: BYLINE, h: 5.2 } },
  "cyber-ops": { accent: "#5744c9", mark: OPS_LOCKUP, markH: 10, byline: { mark: BYLINE, h: 5.2 } },
  "desk-ready": { accent: "#3a6ee0", mark: DESK_READY_LOCKUP, markH: 25 },
};

export interface SheetFact {
  label: string;
  value: string;
}

export interface CertificateSheet {
  course: CertificateCourse;
  /** The holder's name, as the database has it. */
  holder: string;
  /** "of <firm>", for the firm courses; left out for an individual. */
  of?: string | null;
  /** "Cyber Pro" */
  courseName: string;
  /** One or two sentences on what the course covered. */
  summary: string;
  /** The small labelled chips under the summary (AI Cleared, AI Fluent). */
  chips?: { label: string; colour: string }[];
  /** The facts row. The serial goes last. */
  facts: SheetFact[];
  /** The fine print, first line darker. */
  fine: string[];
  /** More modules than the paper names: the full set, on a second page. */
  listed?: { heading: string; items: string[] };
}

/** The PDF, as bytes. `accreditations` is for tests: leave it out and the
 *  course's own (none while the switch is off) are drawn. */
export function renderCertificatePdf(sheet: CertificateSheet, accreditations: AccreditationScheme[] = accreditationsFor(sheet.course)): ArrayBuffer {
  const look = SHEET_LOOKS[sheet.course];
  if (!look) throw new Error(`No certificate look for ${sheet.course}`);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = SHEET_W;
  const H = SHEET_H;
  const x = 28;
  const right = W - 28;
  const room = right - x;

  doc.setFillColor(PAPER);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(look.accent);
  doc.rect(14, 14, 2.2, H - 28, "F");
  doc.setDrawColor(LINE);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, W - 28, H - 28, "S");

  /* the course's own lockup, top left, with the byline under it if the
     lockup does not carry one */
  const markW = (look.mark.w / look.mark.h) * look.markH;
  const markTop = look.byline ? 24 : 20;
  doc.addImage(look.mark.png, "PNG", x - (look.byline ? 0 : 2.5), markTop, markW, look.markH, undefined, "FAST");
  if (look.byline) {
    const bw = (look.byline.mark.w / look.byline.mark.h) * look.byline.h;
    doc.addImage(look.byline.mark.png, "PNG", x + 0.4, markTop + look.markH + 2.6, bw, look.byline.h, undefined, "FAST");
  }

  doc.setFont("courier", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(look.accent);
  /* right-aligned by hand: jsPDF leaves the letter spacing out when it
     aligns, so its own right alignment runs past the frame */
  const eyebrow = "CERTIFICATE OF COMPLETION";
  const eyebrowW = doc.getTextWidth(eyebrow) + 1.2 * (eyebrow.length - 1);
  doc.text(eyebrow, right - eyebrowW, 31, { charSpace: 1.2 });

  /* The name: 30 point, smaller for a long one, and never below 20; a name
     too long even then goes onto two lines. */
  doc.setFont("helvetica", "bold");
  const nameSize = fitSize(doc, sheet.holder, 30, 20, room);
  doc.setFontSize(nameSize);
  const nameLines: string[] = doc.splitTextToSize(sheet.holder, room);
  const lineGap = nameSize * 0.42;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11.5);
  const summary: string[] = doc.splitTextToSize(sheet.summary, room - 20);

  /* The facts row, and the accreditation slot right under it. With no
     accreditation the row sits lower, so the space it would take is not
     left standing empty. */
  const accredited = accreditations.length > 0;
  const factsY = accredited ? 146 : 152;

  /* Where the body would end, measured before anything is drawn. A tall
     body (two-line name, a firm, chips) lifts the whole heading so it never
     crowds the facts row; the lift is capped to keep clear of the mark. */
  const bodyEnd =
    79 +
    (Math.min(nameLines.length, 2) - 1) * lineGap +
    (sheet.of ? 9 : 0) +
    15 +
    9 +
    (Math.min(summary.length, 3) - 1) * 11.5 * 0.3528 * 1.4 +
    (sheet.chips?.length ? 12.5 : 0);
  const lift = Math.min(Math.max(0, bodyEnd - (factsY - 11)), 10);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(MUTED);
  doc.text("This certifies that", x, 64 - lift);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(INK);
  doc.setFontSize(nameSize);
  let y = 79 - lift;
  nameLines.slice(0, 2).forEach((l, i) => doc.text(l, x, y + i * lineGap));
  y += (Math.min(nameLines.length, 2) - 1) * lineGap;

  if (sheet.of) {
    y += 9;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(12);
    doc.setTextColor(MUTED);
    doc.text(`of ${sheet.of}`, x, y);
  }

  /* "has completed" and the course, on one line */
  y += 15;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(MUTED);
  const lead = "has completed";
  doc.text(lead, x, y);
  const leadW = doc.getTextWidth(lead);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(19);
  doc.setTextColor(look.accent);
  doc.text(sheet.courseName, x + leadW + 3, y);

  y += 9;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(INK);
  doc.text(summary.slice(0, 3), x, y, { lineHeightFactor: 1.4 });
  y += (Math.min(summary.length, 3) - 1) * 11.5 * 0.3528 * 1.4;

  if (sheet.chips?.length) {
    y += 6;
    let cx = x;
    doc.setFont("courier", "bold");
    doc.setFontSize(7.5);
    for (const chip of sheet.chips) {
      const w = doc.getTextWidth(chip.label) + 6;
      doc.setDrawColor(chip.colour);
      doc.setLineWidth(0.3);
      doc.roundedRect(cx, y, w, 6.5, 1, 1, "S");
      doc.setTextColor(chip.colour);
      doc.text(chip.label, cx + 3, y + 4.6);
      cx += w + 3;
    }
  }

  const logos = accreditations.filter((a) => a.logo);
  const logoRoom = logos.length ? logos.length * 34 : 0;
  const colW = (room - logoRoom) / Math.max(sheet.facts.length, 1);
  sheet.facts.forEach((f, i) => {
    const fx = x + i * colW;
    doc.setFont("courier", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(FAINT);
    doc.text(f.label.toUpperCase(), fx, factsY, { charSpace: 0.8 });
    doc.setFont("helvetica", "bold");
    doc.setTextColor(INK);
    doc.setFontSize(fitSize(doc, f.value, 11.5, 8.5, colW - 4));
    doc.text(f.value, fx, factsY + 7);
  });
  if (accredited) {
    drawAccreditation(doc, accreditations, { x, y: factsY + 15, colour: look.accent, logosRight: right, logosTop: factsY - 6 });
  }

  doc.setDrawColor(LINE);
  doc.setLineWidth(0.3);
  doc.line(x, 168, right, 168);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  let fy = 176;
  sheet.fine.forEach((line, i) => {
    doc.setTextColor(i === 0 ? MUTED : FAINT);
    const parts: string[] = doc.splitTextToSize(line, room - 78);
    for (const p of parts) {
      doc.text(p, x, fy);
      fy += 4.6;
    }
    fy += 1.2;
  });

  /* signed for AlgorithmX, bottom right */
  doc.setDrawColor("#c6ccd3");
  doc.setLineWidth(0.3);
  doc.line(right - 58, 180, right, 180);
  doc.setFontSize(9);
  doc.setTextColor(MUTED);
  doc.text("Programme Director, AlgorithmX", right, 185, { align: "right" });

  if (sheet.listed?.items.length) drawListedPage(doc, sheet, look.accent);

  doc.setProperties({
    title: `${sheet.holder} - ${sheet.courseName} certificate of completion`,
    subject: `${sheet.courseName} certificate of completion`,
    creator: "AlgorithmX",
    author: "AlgorithmX",
  });
  return doc.output("arraybuffer");
}

/* The second page: every module passed, numbered, in up to three columns,
 * with the holder, the course and the serial so it is never read alone. */
function drawListedPage(doc: jsPDF, sheet: CertificateSheet, accent: string) {
  const listed = sheet.listed!;
  const W = SHEET_W;
  const H = SHEET_H;
  const x = 28;
  const right = W - 28;
  doc.addPage("a4", "landscape");
  doc.setFillColor(PAPER);
  doc.rect(0, 0, W, H, "F");
  doc.setFillColor(accent);
  doc.rect(14, 14, 2.2, H - 28, "F");
  doc.setDrawColor(LINE);
  doc.setLineWidth(0.3);
  doc.rect(14, 14, W - 28, H - 28, "S");

  doc.setFont("courier", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(accent);
  doc.text(listed.heading.toUpperCase(), x, 31, { charSpace: 1.2 });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(INK);
  doc.text(`${sheet.holder}, ${sheet.courseName}`, x, 43);
  const serial = sheet.facts.find((f) => f.label === "Serial")?.value;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(MUTED);
  doc.text(`The modules on certificate${serial ? ` ${serial}` : ""}, as passed when the course was completed.`, x, 50);

  const items = listed.items;
  const cols = items.length > 30 ? 3 : 2;
  const rows = Math.ceil(items.length / cols);
  const top = 62;
  const lineH = Math.min(7, (162 - top) / Math.max(rows, 1));
  const size = lineH < 5.2 ? 8.5 : 10;
  const colW = (right - x) / cols;
  doc.setFontSize(size);
  items.forEach((title, i) => {
    const c = Math.floor(i / rows);
    const r = i % rows;
    const cx = x + c * colW;
    const cy = top + r * lineH;
    doc.setFont("courier", "bold");
    doc.setTextColor(accent);
    doc.text(String(i + 1).padStart(2, "0"), cx, cy);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(INK);
    const line: string[] = doc.splitTextToSize(title, colW - 14);
    doc.text(line.length > 1 ? `${line[0].replace(/[\s,;:]+$/, "")}...` : line[0], cx + 8, cy);
  });

  doc.setDrawColor(LINE);
  doc.line(x, 168, right, 168);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(FAINT);
  doc.text(sheet.fine[sheet.fine.length - 1] ?? "", x, 176);
}

/** The accreditation slot: one line of text per scheme at (x, y), and the
 *  logos of any scheme that has one, right-aligned at logosRight with the
 *  reference under each. Draws nothing for an empty list. Returns the
 *  height of the text it drew (mm). Shared with the Cyber Heroes paper. */
export function drawAccreditation(
  doc: jsPDF,
  list: AccreditationScheme[],
  at: { x: number; y: number; colour: string; align?: "left" | "center"; size?: number; logosRight?: number; logosTop?: number },
): number {
  if (list.length === 0) return 0;
  const size = at.size ?? 9.5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(size);
  doc.setTextColor(at.colour);
  const step = size * 0.3528 * 1.45;
  list.forEach((a, i) => doc.text(accreditationLine(a), at.x, at.y + i * step, { align: at.align ?? "left" }));

  const logos = list.filter((a) => a.logo);
  if (logos.length && at.logosRight !== undefined && at.logosTop !== undefined) {
    let rx = at.logosRight;
    for (const a of [...logos].reverse()) {
      const logo = a.logo!;
      const h = 13;
      const w = Math.min(30, (logo.w / logo.h) * h);
      doc.addImage(logo.png, "PNG", rx - w, at.logosTop, w, h, undefined, "FAST");
      doc.setFontSize(7);
      doc.setTextColor("#5b6572");
      doc.text(a.reference, rx - w / 2, at.logosTop + h + 3.6, { align: "center" });
      rx -= w + 4;
    }
  }
  return list.length * step;
}

/** The largest size, from `size` down to `least`, at which `text` fits `room`. */
function fitSize(doc: jsPDF, text: string, size: number, least: number, room: number): number {
  doc.setFontSize(size);
  const wide = doc.getTextWidth(text);
  return wide > room ? Math.max(least, (size * room) / wide) : size;
}
