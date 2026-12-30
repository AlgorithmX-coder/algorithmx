/* Builds the invoice's fixed artwork: the "Holo" design (owner picked
 * design A, 2026-12-29).
 *
 *   node scripts/build-invoice-art.mjs
 *
 * What it makes:
 *  - app/lib/invoiceArt.ts: base64 images for jsPDF. The header (the
 *    electric-blue band with its grid and glow, the AlgorithmX mark and
 *    wordmark, the "// INVOICE" label and the white card the dates sit
 *    on), the amount-due panel and the footer's gradient rule. Everything
 *    that changes from one invoice to the next (numbers, names, lines) is
 *    drawn on top by app/lib/invoicePdf.ts.
 *  - public/invoice/mark.png: the mark for the invoice email, which email
 *    clients load from the live site.
 *
 * The mark is public/favicon.svg, never redrawn. The wordmark is set in
 * JetBrains Mono from Google Fonts, so this needs the network. Microsoft
 * Edge draws the images (channel "msedge"). */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LIB = path.join(ROOT, "app/lib");
const PUB = path.join(ROOT, "public/invoice");

/* Design units: the invoice is drawn on a 794 x 1123 page (A4 at 96 dpi).
 * Images are stored at SCALE times that. These numbers are shared with
 * invoicePdf.ts (INVOICE_LAYOUT there). */
const SCALE = 2;
const PAGE_W = 794;
const HEADER_H = 340;
const CARD = { x: 56, y: 216, w: 682, h: 72 };
/* Room round the amount-due panel for its shadow, which falls mostly
   downward: little above (the table ends just over it), more below. */
const TOTAL = { w: 300, h: 214, top: 26, side: 44, bottom: 62 };
const TOTAL_W = TOTAL.w + TOTAL.side * 2;
const TOTAL_H = TOTAL.h + TOTAL.top + TOTAL.bottom;

const mark = "data:image/svg+xml;base64," + fs.readFileSync(path.join(ROOT, "public/favicon.svg")).toString("base64");
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&display=swap" rel="stylesheet">`;

const header = `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>
*{box-sizing:border-box}html,body{margin:0;background:#fff}
.pg{width:${PAGE_W}px;height:${HEADER_H}px;position:relative;overflow:hidden;background:#fff}
.hd{position:absolute;left:0;top:0;width:100%;height:250px;background:linear-gradient(125deg,#0a1a6b 0%,#1b3fe6 48%,#2f8bff 100%);overflow:hidden}
.hd:before{content:"";position:absolute;inset:0;background:
  linear-gradient(rgba(255,255,255,.07) 1px,transparent 1px) 0 0/28px 28px,
  linear-gradient(90deg,rgba(255,255,255,.07) 1px,transparent 1px) 0 0/28px 28px;
  -webkit-mask:linear-gradient(100deg,transparent 10%,#000 70%)}
.hd:after{content:"";position:absolute;right:-120px;top:-140px;width:460px;height:460px;border-radius:50%;
  background:radial-gradient(circle,rgba(120,230,255,.55),rgba(120,230,255,0) 62%)}
.brand{position:absolute;left:56px;top:44px;display:flex;align-items:center;gap:12px;color:#fff;z-index:2;font-family:"JetBrains Mono",monospace}
.brand img{width:40px;height:40px;border-radius:9px;box-shadow:0 0 0 1px rgba(255,255,255,.35),0 0 24px rgba(140,220,255,.6)}
.brand b{letter-spacing:.28em;font-size:15px;font-weight:700}
.brand small{display:block;font-size:9.5px;letter-spacing:.24em;opacity:.7;margin-top:3px;font-weight:500}
.lab{position:absolute;left:56px;top:126px;font-family:"JetBrains Mono",monospace;font-size:11px;letter-spacing:.3em;color:#9fe7ff;z-index:2;font-weight:500}
.card{position:absolute;left:${CARD.x}px;top:${CARD.y}px;width:${CARD.w}px;height:${CARD.h}px;background:#fff;border-radius:14px;
  box-shadow:0 14px 40px rgba(16,40,140,.16),0 0 0 1px #e3e8fb;z-index:3;display:grid;grid-template-columns:repeat(4,1fr)}
.card i{border-right:1px solid #eef1fb}.card i:last-child{border:0}
</style></head><body><div class="pg">
<div class="hd"></div>
<div class="brand"><img src="${mark}"><div><b>ALGORITHMX</b><small>CYBER EDUCATION · UK</small></div></div>
<div class="lab">// INVOICE</div>
<div class="card"><i></i><i></i><i></i><i></i></div>
</div></body></html>`;

const total = `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#fff}
.wrap{width:${TOTAL_W}px;height:${TOTAL_H}px;padding:${TOTAL.top}px ${TOTAL.side}px ${TOTAL.bottom}px;box-sizing:border-box;background:#fff}
.tot{width:${TOTAL.w}px;height:${TOTAL.h}px;border-radius:16px;background:linear-gradient(140deg,#0a1a6b,#1b3fe6);position:relative;overflow:hidden;box-shadow:0 18px 40px rgba(27,63,230,.35)}
.tot:after{content:"";position:absolute;right:-60px;bottom:-80px;width:220px;height:220px;border-radius:50%;background:radial-gradient(circle,rgba(94,240,255,.45),transparent 65%)}
</style></head><body><div class="wrap"><div class="tot"></div></div></body></html>`;

const rule = `<!doctype html><html><head><style>html,body{margin:0;background:#fff}
.r{width:${PAGE_W}px;height:2px;background:linear-gradient(90deg,#1b3fe6,#5ef0ff,#ffffff)}</style></head><body><div class="r"></div></body></html>`;

async function shot(page, html, w, h, clear = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(html, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ type: "png", omitBackground: clear, clip: { x: 0, y: 0, width: w, height: h } });
}

const b64 = (buf) => buf.toString("base64");

const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ deviceScaleFactor: SCALE });
const headerJpg = await sharp(await shot(page, header, PAGE_W, HEADER_H)).jpeg({ quality: 88, mozjpeg: true }).toBuffer();
/* JPEG, not see-through PNG: jsPDF decodes a PNG with transparency in
   slow JavaScript on every invoice. The pay panel is drawn after it, over
   the edge of its shadow. */
const totalJpg = await sharp(await shot(page, total, TOTAL_W, TOTAL_H)).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
const rulePng = await sharp(await shot(page, rule, PAGE_W, 2)).png({ compressionLevel: 9 }).toBuffer();
await browser.close();

fs.mkdirSync(PUB, { recursive: true });
await sharp(path.join(ROOT, "public/favicon.svg"), { density: 600 }).resize(96, 96).png({ compressionLevel: 9 }).toFile(path.join(PUB, "mark.png"));

const out = `/* The invoice's fixed artwork for jsPDF ("Holo", design A, owner picked
 * 2026-12-29): the header, the amount-due panel and the footer rule, as
 * base64. Generated by scripts/build-invoice-art.mjs: do not edit. */

export interface InvoiceImage {
  data: string;
  format: "JPEG" | "PNG";
  /** Size in design units (the 794 x 1123 page). */
  w: number;
  h: number;
}

export const INVOICE_HEADER: InvoiceImage = { format: "JPEG", w: ${PAGE_W}, h: ${HEADER_H}, data: "${b64(headerJpg)}" };
export const INVOICE_TOTAL: InvoiceImage = { format: "JPEG", w: ${TOTAL_W}, h: ${TOTAL_H}, data: "${b64(totalJpg)}" };
/** Where the panel sits inside INVOICE_TOTAL, and its size. */
export const INVOICE_TOTAL_PANEL = { x: ${TOTAL.side}, y: ${TOTAL.top}, w: ${TOTAL.w}, h: ${TOTAL.h} };
export const INVOICE_RULE: InvoiceImage = { format: "PNG", w: ${PAGE_W}, h: 2, data: "${b64(rulePng)}" };
`;
fs.writeFileSync(path.join(LIB, "invoiceArt.ts"), out);
console.log("invoiceArt.ts", Math.round(out.length / 1024), "KB; mark.png written");
