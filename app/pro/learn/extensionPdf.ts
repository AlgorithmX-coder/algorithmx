import type { jsPDF as JsPdf } from "jspdf";
import type { OnePager } from "../extensions/marking";

/* The Extension one-pager as a real PDF file, made in the browser from the
 * learner's own answers (jsPDF, loaded only when they press Download). A4
 * portrait, one page, the same content as the sheet on screen. The built-in
 * Helvetica only carries Latin-1, so typed text is folded onto it first
 * (curly quotes and dashes to plain ones). */

/** Text folded onto what the PDF's built-in font can draw. */
export function pdfSafe(s: string): string {
  return s
    .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
    .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[\u00A0\u2007\u202F]/g, " ")
    .replace(/[^\n\x20-\x7E\u00A1-\u00FF]/g, "");
}

const INK: [number, number, number] = [29, 26, 51];
const DIM: [number, number, number] = [107, 103, 144];
const RULE: [number, number, number] = [217, 213, 238];
const VIOLET: [number, number, number] = [107, 86, 214];
const LEVEL: Record<string, { bg: [number, number, number]; fg: [number, number, number] }> = {
  High: { bg: [255, 224, 229], fg: [179, 36, 60] },
  Medium: { bg: [255, 240, 217], fg: [154, 90, 0] },
  Low: { bg: [221, 246, 232], fg: [29, 122, 74] },
};

type PdfOpts = { kicker: string; footer: string; fileName: string; preparedOn: string };

export async function downloadOnePagerPdf(sheet: OnePager, opts: PdfOpts) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  drawOnePager(doc, sheet, opts, () => new jsPDF({ unit: "mm", format: "a4" }));
  doc.save(`${opts.fileName}.pdf`);
}

/** One classify table: a heading, a header row, then one row per item. The
 *  first column is the widest; the rest share what is left. */
function drawTable(doc: JsPdf, t: OnePager["tables"][number], top: number, k: number): number {
  const W = 210;
  const M = 18;
  const inner = W - M * 2;
  let y = top + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5 * k);
  doc.setTextColor(...INK);
  doc.text(pdfSafe(t.heading), M, y);
  y += 6 * k;
  const n = t.columns.length;
  const first = n > 1 ? inner * 0.42 : inner;
  const rest = n > 1 ? (inner - first) / (n - 1) : 0;
  const xs = t.columns.map((_, i) => (i === 0 ? M : M + first + rest * (i - 1)));
  const ws = t.columns.map((_, i) => (i === 0 ? first : rest) - 4);
  doc.setFontSize(7.5);
  doc.setTextColor(...DIM);
  t.columns.forEach((c, i) => doc.text(pdfSafe(c).toUpperCase(), xs[i], y, { charSpace: 0.3 }));
  y += 2.5;
  doc.setDrawColor(...RULE);
  doc.setLineWidth(0.3);
  doc.line(M, y, W - M, y);
  y += 5 * k;
  doc.setFontSize(9.5 * k);
  for (const r of t.rows) {
    // Measure each cell in the weight it is drawn in: the bold first column is wider.
    const cells = r.map((c, i) => {
      doc.setFont("helvetica", i === 0 ? "bold" : "normal");
      return doc.splitTextToSize(pdfSafe(c || "-"), ws[i]) as string[];
    });
    cells.forEach((lines, i) => {
      doc.setFont("helvetica", i === 0 ? "bold" : "normal");
      doc.setTextColor(...INK);
      doc.text(lines, xs[i], y);
    });
    y += Math.max(...cells.map((l) => l.length)) * 4.3 * k + 1.6 * k;
    doc.setDrawColor(235, 232, 247);
    doc.line(M, y - 1.6 * k, W - M, y - 1.6 * k);
    y += 3 * k;
  }
  return y + 3 * k;
}

/** One short section: its heading, then a line or two for each point. */
function drawSection(doc: JsPdf, s: OnePager["sections"][number], top: number, k: number): number {
  const M = 18;
  const inner = 210 - M * 2;
  let y = top + 1;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5 * k);
  doc.setTextColor(...INK);
  doc.text(pdfSafe(s.heading), M, y);
  y += 5 * k;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.2 * k);
  for (const l of s.lines) {
    const lines = doc.splitTextToSize(pdfSafe(l), inner - 4) as string[];
    doc.setFillColor(...VIOLET);
    doc.circle(M + 0.8, y - 1.1 * k, 0.5, "F");
    doc.text(lines, M + 4, y);
    y += (lines.length * 4.1 + 1.2) * k;
  }
  return y + 3 * k;
}

/** The lowest the content may reach on the page (mm), clear of the footer. */
const PAGE_END = 274;

/** Draws the one-pager on a fresh A4 page, always one page: a page too full at
 *  the normal size is drawn a little smaller, tried first on `blank` pages. Returns how far down the page
 *  the content reaches (mm). */
export function drawOnePager(doc: JsPdf, sheet: OnePager, opts: PdfOpts, blank: () => JsPdf): number {
  let k = 1;
  while (k > 0.6 && layOut(blank(), sheet, opts, k) > PAGE_END) k = Math.round((k - 0.04) * 100) / 100;
  return layOut(doc, sheet, opts, k);
}

/** The page at one size: `k` scales the type and the space between lines. */
function layOut(doc: JsPdf, sheet: OnePager, opts: PdfOpts, k: number): number {
  const W = 210;
  const M = 18;
  const inner = W - M * 2;
  let y = 20;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...VIOLET);
  doc.text(pdfSafe(opts.kicker).toUpperCase(), M, y, { charSpace: 0.4 });
  y += 8;

  doc.setTextColor(...INK);
  doc.setFontSize(19);
  const title = doc.splitTextToSize(pdfSafe(sheet.title), inner) as string[];
  doc.text(title, M, y);
  y += title.length * 7.6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...DIM);
  doc.text(pdfSafe(`${sheet.subtitle} \u00b7 ${opts.preparedOn}`), M, y);
  y += 7;

  /* the learner's opening, at the top of the page it opens */
  doc.setFontSize(10.5 * k);
  const opening = doc.splitTextToSize(pdfSafe(sheet.opening || "-"), inner - 12) as string[];
  const boxH = (12 + opening.length * 5.2) * k;
  doc.setFillColor(236, 232, 255);
  doc.roundedRect(M, y, inner, boxH, 2.5, 2.5, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...VIOLET);
  doc.text(pdfSafe(sheet.openingHead).toUpperCase(), M + 6, y + 6.5 * k, { charSpace: 0.4 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5 * k);
  doc.setTextColor(...INK);
  doc.text(opening, M + 6, y + 12.5 * k);
  y += boxH + 8 * k;

  for (const sec of sheet.sections.filter((x) => x.top)) y = drawSection(doc, sec, y, k);

  /* the risk table (Module 1): risk, level, first action */
  if (sheet.rows.length) {
    const cRisk = M;
    const cLevel = M + 86;
    const cAction = M + 108;
    const wRisk = 82;
    const wAction = W - M - cAction;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(...DIM);
    doc.text("RISK", cRisk, y, { charSpace: 0.3 });
    doc.text("LEVEL", cLevel, y, { charSpace: 0.3 });
    doc.text("FIRST ACTION", cAction, y, { charSpace: 0.3 });
    y += 2.5;
    doc.setDrawColor(...RULE);
    doc.setLineWidth(0.3);
    doc.line(M, y, W - M, y);
    y += 5.5;

    doc.setFontSize(10 * k);
    for (const r of sheet.rows) {
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...INK);
      const risk = doc.splitTextToSize(pdfSafe(`${r.code}  ${r.risk}`), wRisk) as string[];
      const action = doc.splitTextToSize(pdfSafe(r.action || "-"), wAction) as string[];
      const lines = Math.max(risk.length, action.length);
      doc.text(risk, cRisk, y);
      doc.text(action, cAction, y);
      const lv = LEVEL[r.level];
      doc.setFillColor(...lv.bg);
      doc.roundedRect(cLevel, y - 3.6, 17, 5.2, 1.2, 1.2, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...lv.fg);
      doc.text(r.level, cLevel + 8.5, y, { align: "center" });
      doc.setFontSize(10 * k);
      y += (lines * 4.6 + 2.4) * k;
      doc.setDrawColor(235, 232, 247);
      doc.line(M, y - 1.6 * k, W - M, y - 1.6 * k);
      y += 3 * k;
    }
  }

  /* tables from classify tasks: the item, then the learner's own choice per column */
  for (const t of sheet.tables) y = drawTable(doc, t, y, k);

  /* what the tables do not carry, in short lines */
  for (const sec of sheet.sections.filter((x) => !x.top)) y = drawSection(doc, sec, y, k);
  y += 4 * k;

  /* points to remember */
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...DIM);
  doc.text("POINTS TO REMEMBER", M, y, { charSpace: 0.4 });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10 * k);
  doc.setTextColor(...INK);
  sheet.notes.forEach((n, i) => {
    const lines = doc.splitTextToSize(pdfSafe(n), inner - 7) as string[];
    doc.text(`${i + 1}.`, M, y);
    doc.text(lines, M + 7, y);
    y += (lines.length * 4.6 + 2) * k;
  });

  doc.setFontSize(8);
  doc.setTextColor(...DIM);
  doc.text(doc.splitTextToSize(pdfSafe(opts.footer), inner) as string[], M, 284);

  return y;
}
