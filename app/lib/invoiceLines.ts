/**
 * The lines on an invoice sent from /admin, and the sums. Pure, no imports
 * with side effects, so the invoice form (a client component) totals what
 * staff type and the server charges exactly the same figure. Same split as
 * learnerPlacesPricing.ts and cyberSecuredPricing.ts.
 *
 * No VAT is added anywhere: AlgorithmX is not VAT registered yet (owner,
 * 2026-12-29). When that changes, VAT goes on here and on the invoice
 * footer, and nowhere else.
 */
import { BLOCK_FIRST_PENCE, BLOCK_FURTHER_PENCE, PLACES_PER_BLOCK } from "@/app/lib/learnerPlacesPricing";
import { SECURED_SEAT_PENCE } from "@/app/lib/cyberSecuredPricing";

export interface InvoiceLine {
  description: string;
  quantity: number;
  /** The price of one, in pence. */
  unitPence: number;
}

export const MAX_LINES = 10;
export const DESCRIPTION_MAX = 200;
export const QUANTITY_MAX = 10_000;
/* £100,000 for one of anything: a typo guard, not a business rule. */
export const UNIT_MAX_PENCE = 10_000_000;
export const PAY_WITHIN_DAYS = [14, 30] as const;

/** Ways staff can tick an invoice paid when it was not paid on Stripe's
    page (owner, 2026-12-29: "What if they pay cash?"). */
export const PAID_WAYS = ["bank transfer", "cash", "cheque"] as const;
export type PaidWay = (typeof PAID_WAYS)[number];

/** The footer Stripe prints on every invoice. */
export const INVOICE_FOOTER = "AlgorithmX is not VAT registered, so no VAT is charged on this invoice.";

/** The lines staff can add with one press, by who the enquiry is from. */
export interface LinePreset {
  key: string;
  label: string;
  line: InvoiceLine;
  /** Seats or places one of this line pays for, for the onboarding count. */
  unitsEach: number;
}

export const COMPANY_PRESETS: LinePreset[] = [
  {
    key: "seats",
    label: "Cyber Secured seats",
    line: { description: "Cyber Secured seat, one year (AI Cleared, AI Fluent and Cyber Awareness)", quantity: 10, unitPence: SECURED_SEAT_PENCE },
    unitsEach: 1,
  },
];

export const SCHOOL_PRESETS: LinePreset[] = [
  {
    key: "first-block",
    label: `First ${PLACES_PER_BLOCK} places`,
    line: { description: `Cyber School licence, one year: first ${PLACES_PER_BLOCK} pupil places`, quantity: 1, unitPence: BLOCK_FIRST_PENCE },
    unitsEach: PLACES_PER_BLOCK,
  },
  {
    key: "further-block",
    label: `Each further ${PLACES_PER_BLOCK} places`,
    line: { description: `Cyber School licence, one year: further ${PLACES_PER_BLOCK} pupil places`, quantity: 1, unitPence: BLOCK_FURTHER_PENCE },
    unitsEach: PLACES_PER_BLOCK,
  },
];

export function presetsFor(kind: "school" | "company"): LinePreset[] {
  return kind === "company" ? COMPANY_PRESETS : SCHOOL_PRESETS;
}

export function lineTotalPence(l: InvoiceLine): number {
  return l.quantity * l.unitPence;
}

export function invoiceTotalPence(lines: InvoiceLine[]): number {
  return lines.reduce((sum, l) => sum + lineTotalPence(l), 0);
}

/** Pounds as typed ("69", "2,500", "2250.50") to pence, or null. */
export function poundsToPence(s: string): number | null {
  const t = s.replace(/[£,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

export function penceToPounds(p: number): string {
  return p % 100 ? (p / 100).toFixed(2) : String(p / 100);
}

export function gbp(pence: number): string {
  return `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: pence % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

/** The first thing wrong with the lines, in words staff can act on, or null. */
export function checkLines(lines: InvoiceLine[]): string | null {
  if (!lines.length) return "Add at least one line.";
  if (lines.length > MAX_LINES) return `An invoice can have up to ${MAX_LINES} lines.`;
  for (const [i, l] of lines.entries()) {
    const n = `Line ${i + 1}`;
    if (!l.description.trim()) return `${n} needs a description.`;
    if (l.description.length > DESCRIPTION_MAX) return `${n}: keep the description under ${DESCRIPTION_MAX} characters.`;
    if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > QUANTITY_MAX) return `${n}: the quantity must be a whole number from 1 to ${QUANTITY_MAX.toLocaleString("en-GB")}.`;
    if (!Number.isInteger(l.unitPence) || l.unitPence < 1 || l.unitPence > UNIT_MAX_PENCE) return `${n}: check the price.`;
  }
  return null;
}

/** The note printed at the top of the invoice, unless staff wrote their own. */
export function defaultMemo(kind: "school" | "company", billTo: string, units: number): string {
  return kind === "company"
    ? `Cyber Secured for ${billTo}: ${units} seat${units === 1 ? "" : "s"} for one year. Your team is set up the day this invoice is paid.`
    : `Cyber School licence for ${billTo}: ${units} pupil places for one year. Your school is set up the day this invoice is paid.`;
}
