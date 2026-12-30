import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { JETBRAINS_MONO_400, JETBRAINS_MONO_600, SPACE_GROTESK_400, SPACE_GROTESK_600, SPACE_GROTESK_700 } from "@/app/lib/certificateFonts";
import { INVOICE_HEADER, INVOICE_RULE, INVOICE_TOTAL, INVOICE_TOTAL_PANEL, type InvoiceImage } from "@/app/lib/invoiceArt";
import { INVOICE_FOOTER, gbp, invoiceTotalPence, lineTotalPence, type InvoiceLine } from "@/app/lib/invoiceLines";

/* The invoice PDF: the "Holo" design (owner picked design A, 2026-12-29:
 * "Invoices need to look far better than that ... far more futuristic").
 *
 * The page is laid out in the design's own units (a 794 x 1123 page, the
 * approved mock-up's pixels) and turned into points as it is drawn. The
 * parts that never change (the blue header with the mark, the dates card,
 * the amount-due panel, the footer rule) are pictures made by
 * scripts/build-invoice-art.mjs; everything else is drawn here in Space
 * Grotesk and JetBrains Mono, embedded, the certificate's typefaces.
 *
 * Amounts are set in Space Grotesk: the JetBrains Mono cut only holds
 * ASCII, and "£" is not ASCII. Many lines run onto a second page with the
 * table header repeated. Server only. */

export interface InvoiceSheet {
  /** Stripe's number, or "" for a preview. */
  number: string;
  status: "preview" | "open" | "paid" | "void";
  issuedAt: Date;
  dueAt: Date | null;
  payWithinDays: number;
  poNumber?: string;
  kind: "school" | "company";
  units: number;
  billTo: string;
  address: string[];
  email: string;
  memo: string;
  lines: InvoiceLine[];
  /** Stripe's pay page. Empty for a preview. */
  payUrl: string;
  paidAt?: Date | null;
  /** The team inbox questions go to. */
  fromEmail: string;
}

/** AlgorithmX's postal address on the invoice, one line each. Empty
    leaves the line out (owner to supply). */
export const FROM_ADDRESS: string[] = [];

const PAGE = { w: 794, h: 1123 };
const PT = 595.28 / PAGE.w;
const X0 = 56;
const X1 = 738;
const CARD_Y = 216;
const FOOT_Y = 1071;
/** Nothing but the footer goes below this. */
const LIMIT = 1046;

const COL = { ink: "#0b1433", label: "#5b6aa0", sub: "#6b769e", blue: "#2f8bff", memo: "#33406b", rowLine: "#e6eafa", foot: "#4b5785", cyan: "#9fe7ff" };

type Face = "regular" | "semi" | "bold" | "mono" | "monoBold";
const FACES: Record<Face, [string, string]> = {
  regular: ["SpaceGrotesk", "normal"],
  semi: ["SpaceGroteskSemi", "normal"],
  bold: ["SpaceGrotesk", "bold"],
  mono: ["JetBrainsMono", "normal"],
  monoBold: ["JetBrainsMono", "bold"],
};

const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });
/** Stripe's due date, or, before it is sent, the date it will have. */
const dueDate = (s: InvoiceSheet) => s.dueAt ?? new Date(s.issuedAt.getTime() + s.payWithinDays * 86_400_000);
const pounds = (p: number) => `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** "Cyber Secured seat, one year (AI Cleared, ...)" shows its bracket as a
    quieter second line, as the design does. */
export function splitDescription(d: string): { main: string; sub: string } {
  const m = d.trim().match(/^(.*\S)\s*\(([^()]+)\)$/);
  return m ? { main: m[1], sub: m[2] } : { main: d.trim(), sub: "" };
}

export function coversWord(kind: "school" | "company", units: number): string {
  if (kind === "company") return `${units.toLocaleString("en-GB")} ${units === 1 ? "seat" : "seats"}`;
  return `${units.toLocaleString("en-GB")} pupil ${units === 1 ? "place" : "places"}`;
}

class Page {
  constructor(readonly doc: jsPDF) {}
  font(face: Face, size: number, color: string) {
    this.doc.setFont(FACES[face][0], FACES[face][1]);
    this.doc.setFontSize(size * PT);
    this.doc.setTextColor(color);
  }
  text(s: string | string[], x: number, y: number, o: { align?: "left" | "right" | "center"; space?: number; lineGap?: number } = {}) {
    this.doc.text(s, x * PT, y * PT, { align: o.align, charSpace: o.space ? o.space * PT : undefined, lineHeightFactor: o.lineGap });
  }
  width(s: string, space = 0) {
    return this.doc.getTextWidth(s) / PT + space * s.length;
  }
  wrap(s: string, w: number): string[] {
    return this.doc.splitTextToSize(s, w * PT) as string[];
  }
  image(img: InvoiceImage, x: number, y: number) {
    this.doc.addImage(img.data, img.format, x * PT, y * PT, img.w * PT, img.h * PT, undefined, "FAST");
  }
  rect(x: number, y: number, w: number, h: number, o: { fill?: string; stroke?: string; r?: number; lw?: number }) {
    if (o.fill) this.doc.setFillColor(o.fill);
    if (o.stroke) {
      this.doc.setDrawColor(o.stroke);
      this.doc.setLineWidth((o.lw ?? 1) * PT);
    }
    const style = o.fill && o.stroke ? "FD" : o.fill ? "F" : "S";
    if (o.r) this.doc.roundedRect(x * PT, y * PT, w * PT, h * PT, o.r * PT, o.r * PT, style);
    else this.doc.rect(x * PT, y * PT, w * PT, h * PT, style);
  }
  line(x1: number, y1: number, x2: number, y2: number, color: string, lw = 1) {
    this.doc.setDrawColor(color);
    this.doc.setLineWidth(lw * PT);
    this.doc.line(x1 * PT, y1 * PT, x2 * PT, y2 * PT);
  }
  link(x: number, y: number, w: number, h: number, url: string) {
    this.doc.link(x * PT, y * PT, w * PT, h * PT, { url });
  }
}

function addFonts(doc: jsPDF) {
  const add = (file: string, data: string, family: string, style: string) => {
    doc.addFileToVFS(file, data);
    doc.addFont(file, family, style);
  };
  add("SpaceGrotesk-Regular.ttf", SPACE_GROTESK_400, "SpaceGrotesk", "normal");
  add("SpaceGrotesk-SemiBold.ttf", SPACE_GROTESK_600, "SpaceGroteskSemi", "normal");
  add("SpaceGrotesk-Bold.ttf", SPACE_GROTESK_700, "SpaceGrotesk", "bold");
  add("JetBrainsMono-Regular.ttf", JETBRAINS_MONO_400, "JetBrainsMono", "normal");
  add("JetBrainsMono-SemiBold.ttf", JETBRAINS_MONO_600, "JetBrainsMono", "bold");
}

function footer(p: Page) {
  p.image(INVOICE_RULE, 0, FOOT_Y);
  p.font("regular", 11.5, COL.foot);
  p.text(INVOICE_FOOTER, X0, FOOT_Y + 31);
  p.font("mono", 11.5, COL.foot);
  p.text("algorithmx.io", X1, FOOT_Y + 31, { align: "right" });
}

const COLS = { ix: X0, desc: X0 + 36, qty: 513, unit: 609, amount: X1 };

function tableHead(p: Page, y: number): number {
  p.font("mono", 9.5, COL.label);
  p.text("DESCRIPTION", COLS.desc, y + 10, { space: 2 });
  p.text("QTY", COLS.qty, y + 10, { align: "right", space: 2 });
  p.text("UNIT", COLS.unit, y + 10, { align: "right", space: 2 });
  p.text("AMOUNT", COLS.amount, y + 10, { align: "right", space: 2 });
  p.line(X0, y + 20, X1, y + 20, COL.ink, 1.5);
  return y + 21;
}

const STATUS_WORD: Record<InvoiceSheet["status"], string> = { preview: "PREVIEW", open: "AWAITING PAYMENT", paid: "PAID", void: "CANCELLED" };

/** The invoice as PDF bytes. */
export function renderInvoicePdf(s: InvoiceSheet): ArrayBuffer {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4", compress: true });
  addFonts(doc);
  doc.setProperties({ title: s.number ? `AlgorithmX invoice ${s.number}` : "AlgorithmX invoice (preview)", author: "AlgorithmX" });
  const p = new Page(doc);
  const total = invoiceTotalPence(s.lines);

  /* Header: the number, big, and the status chip. */
  p.image(INVOICE_HEADER, 0, 0);
  const num = s.number || "Preview";
  let size = 54;
  p.font("semi", size, "#ffffff");
  while (p.width(num) > 470 && size > 30) p.font("semi", (size -= 2), "#ffffff");
  p.text(num, X0 - 2, 195);

  const word = STATUS_WORD[s.status];
  p.font("mono", 10.5, "#dff8ff");
  const chipW = p.width(word, 2.1) + 44;
  const chipX = X1 - chipW;
  p.rect(chipX, 171, chipW, 31, { stroke: "#9fdcff", r: 15.5, lw: 1 });
  doc.setFillColor(s.status === "paid" ? "#7dffb0" : "#5ef0ff");
  doc.circle((chipX + 21) * PT, 186.5 * PT, 3.5 * PT, "F");
  p.text(word, chipX + 32, 190.5, { space: 2.1 });

  /* The dates card. */
  const cells: [string, string][] = [
    ["ISSUED", day(s.issuedAt)],
    ["DUE", day(dueDate(s))],
    s.poNumber?.trim() ? ["PO NUMBER", s.poNumber.trim()] : ["PAY WITHIN", `${s.payWithinDays} days`],
    ["COVERS", coversWord(s.kind, s.units)],
  ];
  const cellW = (X1 - X0) / 4;
  cells.forEach(([k, v], i) => {
    const x = X0 + i * cellW + 18;
    p.font("mono", 9.5, COL.label);
    p.text(k, x, CARD_Y + 26, { space: 2 });
    let vs = 15;
    p.font("semi", vs, COL.ink);
    while (p.width(v) > cellW - 30 && vs > 10) p.font("semi", (vs -= 0.5), COL.ink);
    p.text(v, x, CARD_Y + 52);
  });

  /* From and Bill to. */
  const party = (x: number, label: string, first: string, rest: string[]) => {
    p.line(x, 328, x + 16, 328, COL.blue, 2);
    p.font("mono", 9.5, COL.label);
    p.text(label, x + 24, 331.5, { space: 2 });
    p.font("bold", 13.5, COL.ink);
    const w = 300;
    const firstLines = p.wrap(first, w);
    let y = 356;
    for (const l of firstLines) {
      p.text(l, x, y);
      y += 21.6;
    }
    p.font("regular", 13.5, COL.ink);
    for (const r of rest) {
      for (const l of p.wrap(r, w)) {
        p.text(l, x, y);
        y += 21.6;
      }
    }
    return y;
  };
  const yFrom = party(X0, "FROM", "AlgorithmX", [...FROM_ADDRESS, s.fromEmail]);
  const yTo = party(411, "BILL TO", s.billTo, [...s.address.filter((a) => a.trim()), s.email]);
  let y = Math.max(yFrom, yTo) - 21.6 + 30;

  /* The note. */
  p.font("regular", 13.5, COL.memo);
  const memo = p.wrap(s.memo, X1 - X0 - 36);
  const memoH = 28 + memo.length * 21;
  p.rect(X0, y, X1 - X0, memoH, { fill: "#f4f7ff" });
  p.rect(X0, y, 3, memoH, { fill: COL.blue });
  memo.forEach((l, i) => p.text(l, X0 + 28, y + 14 + 15 + i * 21));
  y += memoH + 26;

  /* The lines. */
  y = tableHead(p, y);
  s.lines.forEach((l, i) => {
    const { main, sub } = splitDescription(l.description);
    p.font("semi", 13.5, COL.ink);
    const mainLines = p.wrap(main, COLS.qty - 60 - COLS.desc);
    p.font("regular", 12, COL.sub);
    const subLines = sub ? p.wrap(sub, COLS.qty - 60 - COLS.desc) : [];
    const h = 16 + mainLines.length * 19 + subLines.length * 17 + 14;
    if (y + h > LIMIT) {
      footer(p);
      doc.addPage();
      y = tableHead(p, 56);
    }
    const base = y + 16 + 13;
    p.font("mono", 11, COL.blue);
    p.text(String(i + 1).padStart(2, "0"), COLS.ix, base);
    p.font("semi", 13.5, COL.ink);
    mainLines.forEach((t, j) => p.text(t, COLS.desc, base + j * 19));
    p.font("regular", 12, COL.sub);
    subLines.forEach((t, j) => p.text(t, COLS.desc, base + mainLines.length * 19 - 2 + j * 17));
    p.font("regular", 13, COL.ink);
    p.text(l.quantity.toLocaleString("en-GB"), COLS.qty, base, { align: "right" });
    p.text(pounds(l.unitPence), COLS.unit, base, { align: "right" });
    p.font("bold", 13, COL.ink);
    p.text(pounds(lineTotalPence(l)), COLS.amount, base, { align: "right" });
    y += h;
    p.line(X0, y, X1, y, COL.rowLine, 1);
  });

  /* Pay panel and amount due. */
  y += 28;
  const PANEL_H = INVOICE_TOTAL_PANEL.h;
  if (y + PANEL_H > LIMIT) {
    footer(p);
    doc.addPage();
    y = 56;
  }
  const tx = 438;
  p.image(INVOICE_TOTAL, tx - INVOICE_TOTAL_PANEL.x, y - INVOICE_TOTAL_PANEL.y);
  payPanel(p, s, total, y, PANEL_H);
  p.font("mono", 9.5, COL.cyan);
  p.text(s.status === "paid" ? "PAID IN FULL" : "AMOUNT DUE", tx + 22, y + 34, { space: 2.2 });
  let big = 40;
  p.font("bold", big, "#ffffff");
  while (p.width(pounds(total)) > 256 && big > 24) p.font("bold", (big -= 2), "#ffffff");
  p.text(pounds(total), tx + 22, y + 84);
  p.font("mono", 11, "#c9d6ff");
  const by = s.status === "paid" && s.paidAt ? `paid ${day(s.paidAt)}` : `by ${day(dueDate(s))}`;
  p.text(by, tx + 22, y + 108);
  p.line(tx + 22, y + 130, tx + 278, y + 130, "#3d5bd6", 1);
  p.line(tx + 22, y + 168, tx + 278, y + 168, "#3d5bd6", 1);
  p.font("regular", 12.5, "#ffffff");
  p.text("Subtotal", tx + 22, y + 154);
  p.text("VAT", tx + 22, y + 192);
  p.text(pounds(total), tx + 278, y + 154, { align: "right" });
  p.font("mono", 12, COL.cyan);
  p.text("None", tx + 278, y + 192, { align: "right" });

  footer(p);
  return doc.output("arraybuffer");
}

function payPanel(p: Page, s: InvoiceSheet, total: number, y: number, h: number) {
  const x = X0;
  const w = 354;
  p.rect(x, y, w, h, { fill: "#f8faff", stroke: "#dfe6ff", r: 16, lw: 1 });
  const tx = x + 138;
  const tw = w - 138 - 18;

  if (s.status === "paid" || s.status === "void") {
    p.font("semi", 15, COL.ink);
    const head = s.status === "paid" ? "Paid. Thank you." : "This invoice was cancelled.";
    p.text(head, x + 24, y + 70);
    p.font("regular", 12, COL.label);
    const body = s.status === "paid" ? "Nothing more to pay. Keep this copy for your records." : "It can no longer be paid. If you need a new one, reply to the email it came with.";
    p.wrap(body, w - 48).forEach((l, i) => p.text(l, x + 24, y + 96 + i * 18));
    return;
  }

  /* The code: Stripe's pay page, or a placeholder on a preview. */
  const qx = x + 22;
  const qs = 100;
  const qy = y + (h - qs) / 2;
  if (s.payUrl) {
    const qr = QRCode.create(s.payUrl, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    const cell = qs / n;
    p.doc.setFillColor(COL.ink);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.modules.get(r, c)) p.doc.rect((qx + c * cell) * PT, (qy + r * cell) * PT, cell * PT + 0.15, cell * PT + 0.15, "F");
      }
    }
    p.link(qx, qy, qs, qs, s.payUrl);
  } else {
    p.rect(qx, qy, qs, qs, { stroke: "#b9c6f0", r: 8, lw: 1 });
    p.font("mono", 8.5, COL.label);
    p.text(["PAY CODE", "ADDED WHEN", "SENT"], qx + qs / 2, qy + 42, { align: "center", lineGap: 1.5 });
  }

  p.font("semi", 15, COL.ink);
  p.text("Pay in under a minute", tx, y + 62);
  p.font("regular", 12, COL.label);
  const para = p.wrap("Scan the code or press the button. Card or bank transfer, through Stripe.", tw);
  para.forEach((l, i) => p.text(l, tx, y + 86 + i * 18));
  const by = y + 86 + para.length * 18 + 8;
  const label = `Pay ${gbp(total)} now`;
  p.font("semi", 13, "#ffffff");
  const bw = Math.min(p.width(label) + 36, tw);
  p.rect(tx, by, bw, 40, { fill: "#1f4cf0", r: 10 });
  p.text(label, tx + bw / 2, by + 25, { align: "center" });
  if (s.payUrl) p.link(tx, by, bw, 40, s.payUrl);
}
