/* Business paperwork on the practice computer: purchase orders, invoices,
 * delivery notes and credit notes saved as PDFs, and photos of receipts,
 * card slips and tickets saved as .jpg. A file's content is
 *   {"app":"practice-paper","doc":{...}}
 * and Edge (and Outlook's previewer) draw it as the real thing. Pure: the
 * types, reading and writing, and the sums, in pence so they come right to
 * the penny. Unit-tested. */

export interface PaperParty {
  name: string;
  lines: string[];
  phone?: string;
  email?: string;
  vatNo?: string;
  companyNo?: string;
}

export interface PaperLine {
  code?: string;
  desc: string;
  /** Quantity ordered or billed. */
  qty: number;
  /** "pallet", "sack", "case of 1,000". */
  unit?: string;
  /** Price each before VAT (pounds). */
  price?: number;
  /** VAT rate on this line (%): 20 standard, 0 zero-rated. Default the document's. */
  vat?: number;
  /** On a delivery note: how many the supplier sent. */
  delivered?: number;
  /** On a delivery note: what was counted in, written by hand when it differs. */
  received?: number;
}

export interface BankDetails {
  bank: string;
  name: string;
  sort: string;
  account: string;
}

interface Common {
  no: string;
  /** "10/11/2026" */
  date: string;
  from: PaperParty;
  to: PaperParty;
  lines: PaperLine[];
}

export type PaperDoc =
  | (Common & { kind: "po"; deliverTo: string[]; vat: number; terms: string; raisedBy: string; approvedBy?: string; note?: string })
  | (Common & { kind: "invoice"; po: string; delivery?: string; account?: string; vat: number; terms: string; due: string; bank: BankDetails; notice?: string })
  | (Common & { kind: "creditNote"; po: string; invoice: string; vat: number; reason: string })
  | (Common & { kind: "deliveryNote"; po: string; signedBy?: string; signedAt?: string; handNote?: string; carrier?: string })
  | { kind: "receipt"; shop: string; address: string[]; vatNo?: string; date: string; time: string; items: { desc: string; amount: number }[]; vat?: { rate: number; net: number; vat: number }; paid: string; foot?: string }
  | { kind: "cardSlip"; merchant: string; address: string[]; date: string; time: string; amount: number; card: string; auth: string }
  | { kind: "ticket"; operator: string; type: string; from: string; to: string; date: string; price: number; route?: string; no: string };

export type PaperKind = PaperDoc["kind"];

const MARK = '{"app":"practice-paper"';

export const isPaperContent = (content: string | undefined) => !!content && content.startsWith(MARK);

export function writePaper(doc: PaperDoc): string {
  return JSON.stringify({ app: "practice-paper", doc });
}

export function readPaper(content: string | undefined): PaperDoc | null {
  if (!isPaperContent(content)) return null;
  try {
    const d = (JSON.parse(content!) as { doc?: PaperDoc }).doc;
    return d && typeof d === "object" && typeof d.kind === "string" ? d : null;
  } catch {
    return null;
  }
}

/** Pence, from pounds, without float slips. */
export const pence = (pounds: number) => Math.round(pounds * 100);
/** "£1,234.50" */
export const money = (pence: number) => `${pence < 0 ? "-" : ""}£${(Math.abs(pence) / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface Totals {
  /** Each line's net (pence). */
  lineNet: number[];
  net: number;
  vat: number;
  gross: number;
}

/** A document's totals: each line's net, the VAT on it at its rate, and
 *  the total, in pence. VAT is worked out on the net per rate and rounded
 *  to the nearest penny, as an invoice prints it. */
export function totals(lines: PaperLine[], rate = 20): Totals {
  const lineNet = lines.map((l) => Math.round(l.qty * pence(l.price ?? 0)));
  const byRate = new Map<number, number>();
  lines.forEach((l, i) => byRate.set(l.vat ?? rate, (byRate.get(l.vat ?? rate) ?? 0) + lineNet[i]));
  const net = lineNet.reduce((a, b) => a + b, 0);
  let vat = 0;
  for (const [r, n] of byRate) vat += Math.round((n * r) / 100);
  return { lineNet, net, vat, gross: net + vat };
}

/** The totals a document prints (none for a delivery note or a photo). */
export function docTotals(d: PaperDoc): Totals | null {
  if (d.kind === "po" || d.kind === "invoice" || d.kind === "creditNote") return totals(d.lines, d.vat);
  return null;
}

/** What it is, as a person would say it. */
export const KIND_LABEL: Record<PaperKind, string> = {
  po: "Purchase order",
  invoice: "Invoice",
  creditNote: "Credit note",
  deliveryNote: "Delivery note",
  receipt: "Receipt",
  cardSlip: "Card slip",
  ticket: "Train ticket",
};

/** The words on a document, one line each, for checks and search. */
export function paperText(d: PaperDoc): string[] {
  switch (d.kind) {
    case "receipt":
      return [d.shop, ...d.address, ...(d.vatNo ? [`VAT no ${d.vatNo}`] : []), `${d.date} ${d.time}`, ...d.items.map((i) => `${i.desc} ${money(pence(i.amount))}`), ...(d.vat ? [`VAT ${d.vat.rate}% ${money(pence(d.vat.vat))}`] : []), d.paid];
    case "cardSlip":
      return [d.merchant, ...d.address, `${d.date} ${d.time}`, `SALE ${money(pence(d.amount))}`, d.card, `Auth ${d.auth}`];
    case "ticket":
      return [d.operator, d.type, `${d.from} to ${d.to}`, d.date, money(pence(d.price)), d.no];
    default: {
      const t = docTotals(d);
      return [
        KIND_LABEL[d.kind],
        d.no,
        d.date,
        d.from.name,
        d.to.name,
        ...d.lines.map((l) => `${l.code ?? ""} ${l.desc} ${l.qty}${l.delivered !== undefined ? ` ${l.delivered}` : ""}`.trim()),
        ...(t ? [money(t.net), money(t.vat), money(t.gross)] : []),
      ];
    }
  }
}
