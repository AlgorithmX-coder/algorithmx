import { INVOICE_FOOTER, gbp, lineTotalPence, type InvoiceLine } from "@/app/lib/invoiceLines";

/* The email an invoice goes out in, in the invoice's own "Holo" look
 * (design A, owner picked 2026-12-29): the blue band with the AlgorithmX
 * mark, the amount and due date large, the lines, one Pay button to
 * Stripe's pay page, and the PDF attached. Table layout and inline styles,
 * because email clients ignore style sheets. Every value that came from a
 * person is escaped here. */

const SITE = "https://algorithmx.io";
const MARK = `${SITE}/invoice/mark.png`;
const FONT = "'Space Grotesk',Inter,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono',ui-monospace,Consolas,Menlo,monospace";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pounds = (p: number) => `£${(p / 100).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const longDay = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/London" });

export interface InvoiceMailArgs {
  number: string;
  billTo: string;
  memo: string;
  lines: InvoiceLine[];
  totalPence: number;
  dueAt: Date;
  payUrl: string;
  poNumber?: string;
  contactEmail: string;
}

export function invoiceEmail(a: InvoiceMailArgs): { subject: string; html: string; text: string } {
  const subject = `Invoice ${a.number} from AlgorithmX: ${pounds(a.totalPence)} due ${longDay(a.dueAt)}`;
  const due = longDay(a.dueAt);
  const pay = `Pay ${gbp(a.totalPence)} now`;
  const rows = a.lines
    .map(
      (l) => `<tr>
<td style="padding:12px 0;border-bottom:1px solid #e6eafa;font:500 14px/1.45 ${FONT};color:#0b1433">${esc(l.description.trim())}<div style="font:400 12px/1.5 ${MONO};color:#6b769e;margin-top:2px">${l.quantity.toLocaleString("en-GB")} x ${pounds(l.unitPence)}</div></td>
<td align="right" style="padding:12px 0 12px 16px;border-bottom:1px solid #e6eafa;font:700 14px/1.45 ${FONT};color:#0b1433;white-space:nowrap;vertical-align:top">${pounds(lineTotalPence(l))}</td>
</tr>`,
    )
    .join("");

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#e9edf8">
<div style="display:none;max-height:0;overflow:hidden">${esc(`${pounds(a.totalPence)} due ${due}. The invoice is attached as a PDF.`)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9edf8"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#1b3fe6;background-image:linear-gradient(125deg,#0a1a6b 0%,#1b3fe6 50%,#2f8bff 100%);padding:28px 32px 30px">
  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
    <td style="padding-right:12px"><img src="${MARK}" width="40" height="40" alt="AlgorithmX" style="display:block;border-radius:9px"></td>
    <td style="font:700 14px/1.2 ${MONO};letter-spacing:4px;color:#ffffff">ALGORITHMX<div style="font:500 9px/1.6 ${MONO};letter-spacing:3px;color:#c9dcff">CYBER EDUCATION &middot; UK</div></td>
  </tr></table>
  <div style="font:500 11px/1 ${MONO};letter-spacing:4px;color:#9fe7ff;margin-top:30px">// INVOICE ${esc(a.number)}</div>
  <div style="font:700 40px/1.1 ${FONT};color:#ffffff;margin-top:10px">${pounds(a.totalPence)}</div>
  <div style="font:400 14px/1.4 ${FONT};color:#dbe7ff;margin-top:6px">due by ${due}</div>
</td></tr>
<tr><td style="padding:28px 32px 8px">
  <p style="margin:0 0 6px;font:400 15px/1.6 ${FONT};color:#33406b">Hello ${esc(a.billTo)},</p>
  <p style="margin:0 0 20px;font:400 15px/1.6 ${FONT};color:#33406b">${esc(a.memo)}</p>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr><td style="font:500 10px/1 ${MONO};letter-spacing:3px;color:#5b6aa0;padding-bottom:8px;border-bottom:1.5px solid #0b1433">DESCRIPTION</td><td align="right" style="font:500 10px/1 ${MONO};letter-spacing:3px;color:#5b6aa0;padding-bottom:8px;border-bottom:1.5px solid #0b1433">AMOUNT</td></tr>
    ${rows}
    <tr><td style="padding:14px 0 0;font:600 15px/1 ${FONT};color:#0b1433">Total to pay <span style="font:400 12px ${MONO};color:#6b769e">(no VAT)</span></td><td align="right" style="padding:14px 0 0;font:700 18px/1 ${FONT};color:#1b3fe6">${pounds(a.totalPence)}</td></tr>
  </table>
  ${a.poNumber?.trim() ? `<p style="margin:14px 0 0;font:400 13px/1.5 ${MONO};color:#5b6aa0">PO number: ${esc(a.poNumber.trim())}</p>` : ""}
</td></tr>
<tr><td align="center" style="padding:24px 32px 6px">
  <a href="${esc(a.payUrl)}" style="display:inline-block;background:#1f4cf0;color:#ffffff;text-decoration:none;font:600 16px/1 ${FONT};padding:16px 30px;border-radius:12px">${esc(pay)}</a>
  <p style="margin:12px 0 0;font:400 13px/1.55 ${FONT};color:#5b6aa0">Card or bank transfer, on Stripe's secure page.<br>The invoice is attached as a PDF for your records.</p>
</td></tr>
<tr><td style="padding:22px 32px 26px">
  <div style="height:2px;background:#1b3fe6;background-image:linear-gradient(90deg,#1b3fe6,#5ef0ff,#ffffff);margin-bottom:14px"></div>
  <p style="margin:0;font:400 12px/1.6 ${FONT};color:#4b5785">Questions about this invoice? Reply to this email, or write to ${esc(a.contactEmail)}.<br>${esc(INVOICE_FOOTER)}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `Invoice ${a.number} from AlgorithmX`,
    `${pounds(a.totalPence)} due by ${due}`,
    "",
    `Hello ${a.billTo},`,
    a.memo,
    "",
    ...a.lines.map((l) => `${l.description.trim()}: ${l.quantity} x ${pounds(l.unitPence)} = ${pounds(lineTotalPence(l))}`),
    `Total to pay (no VAT): ${pounds(a.totalPence)}`,
    ...(a.poNumber?.trim() ? [`PO number: ${a.poNumber.trim()}`] : []),
    "",
    `Pay by card or bank transfer: ${a.payUrl}`,
    "The invoice is attached as a PDF.",
    "",
    `Questions? Reply to this email, or write to ${a.contactEmail}.`,
    INVOICE_FOOTER,
  ].join("\n");

  return { subject, html, text };
}
