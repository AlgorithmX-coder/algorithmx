"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import type { SpotProps } from "./m8Figures";

/* Module 10 figures: drawn copies of the real things an office handles,
 * light look, with numbered parts named OUTSIDE the picture and arrows to
 * them, a caption saying what it is, and a legend that lights a part on tap
 * (spec section 5): an invoice, a delivery note with the count written on
 * it, a timesheet in Excel, a VAT receipt beside a card slip, a courier's
 * booking page and the desk phone's voicemail in Teams. Names, numbers and
 * firms are the practice ones the Do it uses. No real company's artwork. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const PAPER = "Arial, Helvetica, sans-serif";
const HAND = "'Segoe Print', 'Ink Free', 'Bradley Hand', cursive";
const C = { text: "#1f1f1f", text2: "#4a4a4a", text3: "#6b6b6b", line: "#d9d9d9", soft: "#f3f3f3", ink: "#1d3a8a", red: "#b4232a", blue: "#0f6cbd", tm: "#5b5fc7" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", ...extra });
const row = (extra?: CSSProperties): CSSProperties => ({ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", ...extra });
const t = (x: number, y: number, w: number, s: ReactNode, extra?: CSSProperties) => (
  <span style={abs(x, y, w, 16, { fontFamily: PAPER, fontSize: 10.5, color: C.text, whiteSpace: "nowrap", ...extra })}>{s}</span>
);

export const CAP_PAPER = "A drawn copy of a real business document, as it arrives by email as a PDF. Every company's looks a little different; the parts are always there.";

/* ── 1. An invoice ─────────────────────────────────────────────────── */

const PW = 660;
const PH = 340;

function InvoicePicture() {
  return (
    <>
      <div style={abs(0, 0, PW, PH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 4, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" })} />
      <div style={abs(20, 14, 260, 50, { fontFamily: PAPER })}>
        <div style={{ fontSize: 14, fontWeight: 700, color: C.text }}>Harlow Packaging Ltd</div>
        <div style={{ fontSize: 9.5, color: C.text3 }}>Unit 9, Canal Business Park, Leicester LE4 0XA</div>
        <div style={{ fontSize: 9.5, color: C.text3 }}>VAT no GB 293 4471 58</div>
      </div>
      <div style={abs(470, 14, 170, 24, { fontFamily: PAPER, fontSize: 20, fontWeight: 700, letterSpacing: "0.05em", textAlign: "right", color: C.text })}>INVOICE</div>
      <div style={abs(20, 66, PW - 40, 2, { background: C.text })} />
      {t(20, 76, 180, <b>To: Northfield Supplies Ltd</b>)}
      {t(20, 92, 200, "Accounts Payable, Leicester LE4 5AA", { color: C.text3 })}
      <div style={abs(420, 74, 220, 56, { fontFamily: PAPER, fontSize: 10.5, display: "grid", gridTemplateColumns: "96px 1fr", rowGap: 2 })}>
        <span style={{ color: C.text3 }}>Invoice no</span>
        <b>HP-2318</b>
        <span style={{ color: C.text3 }}>Date</span>
        <b>01/12/2026</b>
        <span style={{ color: C.text3 }}>PO number</span>
        <b>4436</b>
      </div>
      <div style={abs(20, 138, PW - 40, 20, { background: "#f0f0f0", borderTop: "1px solid #bbb", borderBottom: "1px solid #bbb" })} />
      {t(28, 140, 60, <b>Code</b>)}
      {t(90, 140, 250, <b>Description</b>)}
      {t(390, 140, 50, <b>Qty</b>, { textAlign: "right" })}
      {t(450, 140, 80, <b>Price</b>, { textAlign: "right" })}
      {t(540, 140, 92, <b>Amount</b>, { textAlign: "right" })}
      {t(28, 166, 60, "CB-450")}
      {t(90, 166, 290, "Cardboard boxes 450 x 350 x 300 mm (pack of 25)")}
      {t(390, 166, 50, "20", { textAlign: "right" })}
      {t(450, 166, 80, "£21.60", { textAlign: "right" })}
      {t(540, 166, 92, "£432.00", { textAlign: "right" })}
      <div style={abs(20, 188, PW - 40, 1, { background: C.line })} />
      <div style={abs(440, 200, 200, 66, { fontFamily: PAPER, fontSize: 10.5, display: "grid", gridTemplateColumns: "1fr auto", rowGap: 3 })}>
        <span>Net</span>
        <span>£432.00</span>
        <span>VAT at 20%</span>
        <span>£86.40</span>
        <b style={{ borderTop: `2px solid ${C.text}`, paddingTop: 2 }}>Total due</b>
        <b style={{ borderTop: `2px solid ${C.text}`, paddingTop: 2 }}>£518.40</b>
      </div>
      <div style={abs(20, 200, 250, 36, { fontFamily: PAPER, fontSize: 10.5 })}>
        <div>
          Terms: <b>30 days</b>
        </div>
        <div>
          Due: <b>31/12/2026</b>
        </div>
      </div>
      <div style={abs(20, 248, 290, 72, { fontFamily: PAPER, fontSize: 10, border: "1px solid #ccc", padding: "6px 10px", display: "grid", rowGap: 1 })}>
        <b>Pay by bank transfer</b>
        <span>Midshire Bank plc, Harlow Packaging Ltd</span>
        <span>Sort code 30-94-57, Account 21748390</span>
        <span style={{ color: C.text3 }}>Please quote HP-2318</span>
      </div>
    </>
  );
}
const INVOICE_PARTS: FigPart[] = [
  { k: "from", n: 1, name: "Who it is from", what: "The supplier's name, address and VAT number. Check it is a company you really buy from.", at: [22, 30], side: "left", box: [20, 14, 260, 50] },
  { k: "no", n: 2, name: "Invoice number and date", what: "The supplier's number for it, and the date they sent it. Quote the number in any email about it.", at: [638, 86], side: "right", box: [420, 74, 220, 36] },
  { k: "po", n: 3, name: "Our PO number", what: "Our own order number. It tells you which purchase order to check the invoice against.", at: [638, 122], side: "right", box: [420, 110, 220, 20] },
  { k: "lines", n: 4, name: "The lines", what: "What they want paying for: how many, the price each, and the amount (how many times the price).", at: [22, 166], side: "left", box: [20, 138, PW - 40, 50] },
  { k: "sums", n: 5, name: "Net, VAT and total", what: "Net is before VAT. VAT is 20% of the net (0% on most food). The total is what is owed.", at: [638, 232], side: "right", box: [440, 200, 200, 66] },
  { k: "due", n: 6, name: "Terms and due date", what: "When it must be paid by. 30 days from 1 December is 31 December.", at: [22, 218], side: "left", box: [20, 200, 250, 36] },
  { k: "bank", n: 7, name: "Bank details", what: "Where to pay. If these ever change, check by phone on the number you already have before paying a penny.", at: [22, 284], side: "left", box: [20, 248, 290, 72] },
];
export function InvoiceFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={CAP_PAPER} width={PW} height={PH} parts={INVOICE_PARTS} focus={focus} label="An invoice from Harlow Packaging" route="elbow">
      <InvoicePicture />
    </Figure>
  );
}

/* ── 2. A delivery note, with the count written on it ──────────────── */

function DeliveryNotePicture() {
  return (
    <>
      <div style={abs(0, 0, PW, PH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 4, boxShadow: "0 1px 3px rgba(0,0,0,0.12)" })} />
      <div style={abs(20, 14, 260, 40, { fontFamily: PAPER })}>
        <div style={{ fontSize: 14, fontWeight: 700 }}>Harlow Packaging Ltd</div>
        <div style={{ fontSize: 9.5, color: C.text3 }}>Delivered by Harlow own van</div>
      </div>
      <div style={abs(400, 14, 240, 24, { fontFamily: PAPER, fontSize: 18, fontWeight: 700, textAlign: "right", letterSpacing: "0.05em" })}>DELIVERY NOTE</div>
      <div style={abs(20, 58, PW - 40, 2, { background: C.text })} />
      <div style={abs(420, 68, 220, 40, { fontFamily: PAPER, fontSize: 10.5, display: "grid", gridTemplateColumns: "96px 1fr", rowGap: 2 })}>
        <span style={{ color: C.text3 }}>Note no</span>
        <b>DN-77812</b>
        <span style={{ color: C.text3 }}>Your PO</span>
        <b>4417</b>
      </div>
      {t(20, 72, 300, <b>Deliver to: Northfield Supplies Ltd, Goods in</b>)}
      {t(20, 88, 300, "Date: 28/11/2026", { color: C.text3 })}
      <div style={abs(20, 120, PW - 40, 20, { background: "#f0f0f0", borderTop: "1px solid #bbb", borderBottom: "1px solid #bbb" })} />
      {t(28, 122, 60, <b>Code</b>)}
      {t(90, 122, 220, <b>Description</b>)}
      {t(380, 122, 80, <b>Sent</b>, { textAlign: "right" })}
      {t(480, 122, 140, <b>Received</b>)}
      {t(28, 152, 60, "PW-400")}
      {t(90, 152, 260, "Pallet wrap 400 mm x 300 m (pallets)")}
      <span style={abs(400, 146, 60, 24, { fontFamily: PAPER, fontSize: 11, textAlign: "right" })}>12</span>
      <span style={abs(486, 140, 120, 30, { fontFamily: HAND, fontSize: 20, color: C.ink, transform: "rotate(-5deg)" })}>10</span>
      <span style={abs(476, 140, 48, 30, { border: `2px solid ${C.ink}`, borderRadius: "50%", transform: "rotate(-8deg)" })} />
      <span style={abs(300, 190, 330, 34, { fontFamily: HAND, fontSize: 17, color: C.ink, transform: "rotate(-3deg)", whiteSpace: "nowrap" })}>Only 10 received. 2 pallets short. SP</span>
      <div style={abs(20, 246, PW - 40, 76, { border: "1px solid #bbb", padding: "8px 12px", fontFamily: PAPER, fontSize: 10 })}>
        <div style={{ color: C.text3 }}>Received in good order (count and sign)</div>
        <div style={{ display: "grid", gridTemplateColumns: "auto 1fr auto 1fr", gap: 10, alignItems: "end", marginTop: 14 }}>
          <span>Signed</span>
          <span style={{ borderBottom: "1px solid #555", height: 24, fontFamily: HAND, fontSize: 18, color: C.ink }}>S Patel</span>
          <span>Date</span>
          <span style={{ borderBottom: "1px solid #555", height: 24, fontFamily: HAND, fontSize: 14, color: C.ink }}>28/11/26</span>
        </div>
      </div>
    </>
  );
}
/* 3 comes down the clear gap left of the note number box, then across to
 * the printed 12; 4 comes in from the right, beside the circled 10. Neither
 * line crosses the DELIVERY NOTE heading or the numbers under it. */
const DN_PARTS: FigPart[] = [
  { k: "no", n: 1, name: "Delivery note number", what: "The supplier's number for this delivery. The invoice often quotes it.", at: [638, 80], side: "right", box: [420, 68, 220, 20] },
  { k: "po", n: 2, name: "Our PO", what: "Which of our orders this delivers. Match it to the invoice's PO number.", at: [638, 100], side: "right", box: [420, 88, 220, 20] },
  { k: "sent", n: 3, name: "What they say they sent", what: "Printed by the supplier before the van left.", at: [446, 154], side: "top", box: [380, 140, 90, 30], via: [[400, 154]] },
  { k: "got", n: 4, name: "What was really counted in", what: "Written on by whoever checked it at goods-in. This is what we pay for.", at: [524, 160], side: "right", box: [476, 138, 130, 34] },
  { k: "note", n: 5, name: "A note in the margin", what: "Read every word written on: a shortage or damage is noted here first.", at: [638, 206], side: "right", box: [300, 188, 330, 36] },
  { k: "sign", n: 6, name: "Signed for", what: "Who counted it in, and when. Ask them if anything is unclear.", at: [22, 290], side: "left", box: [20, 246, PW - 40, 76] },
];
export function DeliveryNoteFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={CAP_PAPER} width={PW} height={PH} parts={DN_PARTS} focus={focus} label="A delivery note with the count written on it" route="elbow">
      <DeliveryNotePicture />
    </Figure>
  );
}

/* ── 3. A timesheet in Excel ───────────────────────────────────────── */

const TW = 660;
const TH = 300;
const TCOLS = [44, 64, 64, 64, 84, 72, 84];
const TX = [36];
for (const w of TCOLS) TX.push(TX[TX.length - 1] + w);

function TimesheetPicture() {
  const rows = [
    ["Day", "Start", "Finish", "Break (mins)", "Hours", "Overtime"],
    ["Mon", "08:30", "17:00", "30", "8.00", "0.50"],
    ["Tue", "08:30", "16:30", "30", "7.50", "0.00"],
    ["Wed", "08:00", "18:15", "45", "9.50", "2.00"],
    ["Thu", "08:30", "17:00", "60", "7.50", "0.00"],
    ["Fri", "08:30", "15:30", "30", "6.50", "0.00"],
    ["Total", "", "", "", "39.00", "2.50"],
  ];
  const cols = [0, 2, 3, 4, 5, 6];
  const y0 = 78;
  const rh = 24;
  return (
    <>
      <div style={abs(0, 0, TW, TH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden", fontFamily: UI })} />
      <div style={abs(0, 0, TW, 30, { background: "#107c41", borderRadius: "8px 8px 0 0", color: "#fff", fontFamily: UI, fontSize: 12, padding: "7px 12px" })}>Timesheet Jordan Miles w-c 30-11-2026 - Excel</div>
      <div style={abs(10, 40, 60, 24, row({ border: "1px solid #d1d1d1", fontFamily: UI, fontSize: 11.5, padding: "0 8px" }))}>F2</div>
      <div style={abs(78, 40, 572, 24, row({ border: "1px solid #d1d1d1", fontFamily: "Consolas, monospace", fontSize: 12, padding: "0 8px" }))}>
        <i style={{ fontFamily: "serif", color: C.text3, marginRight: 6 }}>fx</i>=(D2-C2)*24-E2/60
      </div>
      {rows.map((r, i) =>
        cols.map((c, j) => {
          const x = TX[c];
          const w = TCOLS[c] + (c === 0 ? TCOLS[1] : 0);
          const sel = i === 1 && j === 4;
          return (
            <span key={`${i}-${j}`} style={abs(x, y0 + i * rh, w, rh, { border: `1px solid ${sel ? "#107c41" : "#e1e1e1"}`, borderWidth: sel ? 2 : 1, fontFamily: UI, fontSize: 11.5, padding: "4px 6px", fontWeight: i === 0 || i === 6 ? 600 : 400, textAlign: j > 0 && i > 0 ? "right" : "left", background: i === 0 ? C.soft : "#fff", color: C.text })}>
              {r[j]}
            </span>
          );
        }),
      )}
      {[1, 2, 3, 4, 5, 6, 7].map((n, i) => (
        <span key={n} style={abs(10, y0 + i * rh, 26, rh, { fontFamily: UI, fontSize: 10.5, color: C.text3, textAlign: "center", paddingTop: 5, background: C.soft, border: "1px solid #e1e1e1" })}>
          {n}
        </span>
      ))}
      <span style={abs(36, y0 + 7 * rh + 12, 600, 18, { fontFamily: UI, fontSize: 11, color: C.text2 })}>Contracted day: 7.5 hours. Overtime is time worked over 7.5 hours in a day. Breaks are unpaid.</span>
    </>
  );
}
const TS_PARTS: FigPart[] = [
  { k: "times", n: 1, name: "Start and finish", what: "Typed as times, 08:30. Excel keeps a time as part of a day, so finish minus start is part of a day too.", at: [TX[2] + 60, 78], side: "top", box: [TX[2], 102, TCOLS[2] + TCOLS[3], 120] },
  { k: "break", n: 2, name: "Break, in minutes", what: "Unpaid, so it comes off. Divide by 60 to make it hours.", at: [TX[4] + 40, 78], side: "top", box: [TX[4], 102, TCOLS[4], 120] },
  { k: "fx", n: 3, name: "The formula", what: "Finish minus start, times 24 for hours, less the break over 60.", at: [640, 52], side: "right", box: [78, 40, 572, 24] },
  { k: "hours", n: 4, name: "Hours worked", what: "One formula in F2, filled down: each day works out its own.", at: [TX[5] + 40, 260], side: "bottom", box: [TX[5], 102, TCOLS[5], 120] },
  { k: "over", n: 5, name: "Overtime", what: "Hours over 7.5: =MAX(0,F2-7.5), so a short day is 0, never a minus.", at: [TX[6] + 40, 260], side: "bottom", box: [TX[6], 102, TCOLS[6], 120] },
  { k: "total", n: 6, name: "The week's totals", what: "SUM formulas already there. They add up by themselves.", at: [640, 234], side: "right", box: [TX[5], 222, TCOLS[5] + TCOLS[6], 24] },
];
export function TimesheetFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a timesheet in Excel, the kind many offices use. Yours may be on a website instead; the sums are the same." width={TW} height={TH} parts={TS_PARTS} focus={focus} label="A weekly timesheet in Excel" route="elbow">
      <TimesheetPicture />
    </Figure>
  );
}

/* ── 4. A VAT receipt and a card slip ──────────────────────────────── */

function ReceiptsPicture() {
  const slip = (x: number, w: number, h: number, children: ReactNode) => <div style={abs(x, 12, w, h, { background: "#fbfaf6", border: "1px solid #d9d5c8", boxShadow: "0 2px 6px rgba(0,0,0,0.12)", fontFamily: "Consolas, 'Courier New', monospace", fontSize: 10.5, color: "#262626", padding: "10px 12px", lineHeight: 1.45 })}>{children}</div>;
  return (
    <>
      <div style={abs(0, 0, PW, 320, { background: "#c9a77c", borderRadius: 8 })} />
      {slip(
        40,
        280,
        296,
        <>
          <div style={{ textAlign: "center", fontWeight: 700 }}>MARKET STREET CAR PARK</div>
          <div style={{ textAlign: "center" }}>Ivanhoe Parking Ltd</div>
          <div style={{ textAlign: "center" }}>Ashby de la Zouch LE65 1AP</div>
          <div style={{ textAlign: "center" }}>VAT no GB 554 1180 26</div>
          <div style={{ marginTop: 8 }}>26/11/2026 13:38</div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>Parking, 4 hours</span>
            <span>6.00</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px dashed #999", marginTop: 4, paddingTop: 4 }}>
            <span>Net</span>
            <span>5.00</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>VAT 20%</span>
            <span>1.00</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
            <span>TOTAL</span>
            <span>6.00</span>
          </div>
          <div style={{ marginTop: 6 }}>Paid by card</div>
          <div style={{ textAlign: "center", marginTop: 6 }}>VAT receipt. Keep for your records</div>
        </>,
      )}
      {slip(
        380,
        230,
        196,
        <>
          <div style={{ textAlign: "center", fontWeight: 700 }}>ABBEY DIY AND HARDWARE</div>
          <div style={{ textAlign: "center" }}>ABBEY LANE, LEICESTER</div>
          <div style={{ marginTop: 8 }}>25/11/26 16:02</div>
          <div style={{ fontWeight: 700 }}>SALE £14.99</div>
          <div>VISA DEBIT ************4417</div>
          <div>AUTH 551902</div>
          <div style={{ textAlign: "center", marginTop: 6 }}>CARDHOLDER COPY</div>
        </>,
      )}
    </>
  );
}
const RECEIPT_PARTS: FigPart[] = [
  { k: "shop", n: 1, name: "Who and where", what: "The business you paid, and its address.", at: [42, 40], side: "left", box: [40, 12, 280, 60] },
  { k: "vatno", n: 2, name: "VAT number", what: "Only a VAT-registered business can charge VAT. Its number makes this a VAT receipt.", at: [42, 74], side: "left", box: [40, 64, 280, 18] },
  { k: "items", n: 3, name: "What was bought", what: "What the policy needs to see: the item, not just a total.", at: [42, 116], side: "left", box: [40, 96, 280, 34] },
  { k: "vat", n: 4, name: "The VAT in it", what: "1.00 of the 6.00 is VAT. Put 1.00 in the VAT column so it can be claimed back.", at: [42, 152], side: "left", box: [40, 132, 280, 34] },
  { k: "slip", n: 5, name: "A card slip", what: "Only proves you paid 14.99. No items, no VAT: it is not a receipt, and on its own cannot be claimed.", at: [608, 90], side: "right", box: [380, 12, 230, 196] },
];
export function ReceiptsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="Drawn copies of a VAT receipt and a card slip, as photographed for an expenses claim." width={PW} height={320} parts={RECEIPT_PARTS} focus={focus} label="A VAT receipt next to a card slip" route="elbow">
      <ReceiptsPicture />
    </Figure>
  );
}

/* ── 5. A courier's booking page ───────────────────────────────────── */

const BW = 660;
const BH = 340;

function BookingPicture() {
  const lab = (x: number, y: number, s: string) => <span style={abs(x, y, 200, 14, { fontFamily: UI, fontSize: 10.5, fontWeight: 600, color: C.text2 })}>{s}</span>;
  const box = (x: number, y: number, w: number, s: string, on = false) => <span style={abs(x, y, w, 26, row({ fontFamily: UI, fontSize: 11.5, border: `1px solid ${on ? "#0b5d4f" : "#c8c8c8"}`, borderWidth: on ? 2 : 1, borderRadius: 4, padding: "0 8px", color: C.text, background: on ? "#e6f2ef" : "#fff" }))}>{s}</span>;
  return (
    <>
      <div style={abs(0, 0, BW, BH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, BW, 34, row({ background: "#0b5d4f", color: "#fff", fontFamily: UI, fontSize: 13, fontWeight: 700, padding: "0 14px", gap: 18, borderRadius: "8px 8px 0 0" }))}>
        Hopwell Couriers
        <span style={{ fontWeight: 400, fontSize: 11.5 }}>Book</span>
        <span style={{ fontWeight: 400, fontSize: 11.5 }}>My bookings</span>
      </div>
      {lab(16, 46, "Collect from")}
      {box(16, 62, 200, "Goods in, LE4 5AA")}
      {lab(232, 46, "Deliver to")}
      {box(232, 62, 200, "Brightwater Cups, DE1 2QY")}
      {lab(16, 100, "Parcels")}
      {box(16, 116, 60, "2")}
      {lab(92, 100, "Weight of each (kg)")}
      {box(92, 116, 80, "12")}
      {lab(16, 154, "Size")}
      {box(16, 170, 120, "Small 5 kg")}
      {box(142, 170, 140, "Medium 15 kg", true)}
      {box(288, 170, 140, "Large 30 kg")}
      <span style={abs(16, 198, 420, 14, { fontFamily: UI, fontSize: 10, color: C.text3 })}>Medium: up to 60 x 50 x 40 cm</span>
      {lab(16, 218, "Service")}
      {box(16, 234, 130, "Economy")}
      {box(152, 234, 130, "Next day", true)}
      {box(288, 234, 140, "Same day")}
      {lab(448, 46, "Collection date")}
      <div style={abs(448, 62, 196, 150, { border: "1px solid #c8c8c8", borderRadius: 4, fontFamily: UI, fontSize: 10.5, display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 4, padding: 8, alignContent: "start" })}>
        {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
          <b key={d} style={{ textAlign: "center", color: C.text3 }}>
            {d}
          </b>
        ))}
        {[7, 8, 9, 10, 11, 14, 15, 16, 17, 18].map((d) => (
          <span key={d} style={{ textAlign: "center", padding: "4px 0", borderRadius: 4, background: d === 7 ? "#0b5d4f" : undefined, color: d === 7 ? "#fff" : C.text }}>
            {d}
          </span>
        ))}
      </div>
      {lab(16, 272, "Your reference (printed on the label)")}
      {box(16, 288, 200, "RMA 5561")}
      <span style={abs(448, 236, 196, 24, { fontFamily: UI, fontSize: 12, textAlign: "right", color: C.text })}>
        Price <b>£21.48</b> including VAT
      </span>
      <span style={abs(498, 282, 146, 34, { fontFamily: UI, fontSize: 12.5, fontWeight: 700, color: "#fff", background: "#0b5d4f", borderRadius: 4, textAlign: "center", paddingTop: 8 })}>Book collection</span>
    </>
  );
}
const BOOK_PARTS: FigPart[] = [
  { k: "where", n: 1, name: "From and to", what: "From the address book. Goods in and Reception are different collection points.", at: [120, 46], side: "top", box: [16, 62, 416, 26] },
  { k: "count", n: 2, name: "Parcels and weight", what: "How many, and the weight of EACH one, not all of them together.", at: [22, 128], side: "left", box: [16, 116, 156, 26] },
  { k: "size", n: 3, name: "Size", what: "The smallest that fits both the size and the weight. A bigger size costs more.", at: [22, 182], side: "left", box: [16, 170, 412, 42] },
  { k: "service", n: 4, name: "Service", what: "How fast. Next day unless someone asks for faster: same day costs far more.", at: [22, 246], side: "left", box: [16, 234, 412, 26] },
  { k: "date", n: 5, name: "Collection date", what: "The day the driver comes. Check it against the email, and that someone is in.", at: [642, 120], side: "right", box: [448, 62, 196, 150] },
  { k: "ref", n: 6, name: "Your reference", what: "Printed on the label, so the other end knows what it is: an order or return number.", at: [22, 300], side: "left", box: [16, 288, 200, 26] },
  { k: "book", n: 7, name: "Price and Book", what: "Read the price first. Press Book collection once: pressing twice books twice.", at: [642, 296], side: "right", box: [448, 236, 196, 80] },
];
export function BookingFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of a courier's booking page in Edge. Hopwell Couriers is made up for practice; real courier sites ask the same things." width={BW} height={BH} parts={BOOK_PARTS} focus={focus} label="A courier's Book a collection page" route="elbow">
      <BookingPicture />
    </Figure>
  );
}

/* ── 6. The desk phone's voicemail in Teams ────────────────────────── */

const VW = 660;
const VH = 320;

function PhonePicture() {
  return (
    <>
      <div style={abs(0, 0, VW, VH, { background: "#f5f5f5", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, VW, 32, row({ background: "#ebebf5", fontFamily: UI, fontSize: 12, color: C.text, padding: "0 12px", borderRadius: "8px 8px 0 0" }))}>Microsoft Teams</div>
      <div style={abs(0, 32, 64, VH - 32, { background: "#ebebf5", borderRight: "1px solid #e0e0e0" })} />
      {["Chat", "Teams", "Calls", "Calendar"].map((x, i) => (
        <span key={x} style={abs(4, 44 + i * 50, 56, 44, { fontFamily: UI, fontSize: 10, color: x === "Calls" ? C.tm : C.text3, fontWeight: x === "Calls" ? 700 : 400, textAlign: "center", paddingTop: 26, borderLeft: x === "Calls" ? `3px solid ${C.tm}` : undefined })}>
          {x}
        </span>
      ))}
      <div style={abs(72, 40, 236, 30, row({ fontFamily: UI, fontSize: 12, gap: 14 }))}>
        <span style={{ color: C.text3 }}>History</span>
        <b style={{ color: C.tm, borderBottom: `2px solid ${C.tm}`, paddingBottom: 3 }}>Voicemail</b>
        <span style={{ color: C.text3 }}>Contacts</span>
      </div>
      <div style={abs(72, 76, 236, 54, { background: "#fff", borderRadius: 6, border: `1px solid ${C.tm}`, fontFamily: UI, fontSize: 11.5, padding: "6px 10px" })}>
        <b>Imran Ahmed</b> <span style={{ color: C.text3 }}>Kent Bakery</span>
        <div style={{ color: C.text3, fontSize: 10.5 }}>0116 496 0738 · 18 min ago · 0:27</div>
      </div>
      <div style={abs(72, 136, 236, 54, { background: "#fff", borderRadius: 6, border: "1px solid #e0e0e0", fontFamily: UI, fontSize: 11.5, padding: "6px 10px" })}>
        <b>Tom Hale</b> <span style={{ color: C.text3 }}>Harlow Packaging</span>
        <div style={{ color: C.text3, fontSize: 10.5 }}>01632 960 552 · 6 min ago · 0:25</div>
      </div>
      <div style={abs(318, 40, 332, 270, { background: "#fff", borderRadius: 8, border: "1px solid #e0e0e0", fontFamily: UI, padding: 12 })} />
      <span style={abs(332, 50, 300, 20, { fontFamily: UI, fontSize: 13, fontWeight: 700 })}>Imran Ahmed, Kent Bakery</span>
      <div style={abs(332, 80, 300, 30, row({ gap: 10 }))}>
        <span style={{ width: 28, height: 28, borderRadius: "50%", background: C.tm, color: "#fff", display: "grid", placeItems: "center", fontSize: 12 }}>▶</span>
        <span style={{ flex: 1, height: 4, background: "#e0e0e0", borderRadius: 2, position: "relative" }}>
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "62%", background: C.tm, borderRadius: 2 }} />
        </span>
        <span style={{ fontFamily: UI, fontSize: 10.5, color: C.text3 }}>0:17 / 0:27</span>
      </div>
      <div style={abs(332, 120, 300, 130, { fontFamily: UI, fontSize: 11, color: C.text, lineHeight: 1.45, display: "grid", gap: 4 })}>
        <span>Hello, it's Imran Ahmed from Kent Bakery. This is a message for Sarah Patel, please.</span>
        <span>It's about our flour delivery on Thursday. We've got 20 sacks booked, but we need 30 now.</span>
        <span>Could Sarah ring me back before 4 o'clock today, to confirm?</span>
        <span style={{ color: C.text3 }}>...</span>
      </div>
      <span style={abs(332, 266, 120, 30, { fontFamily: UI, fontSize: 12, fontWeight: 600, color: "#fff", background: C.tm, borderRadius: 4, textAlign: "center", paddingTop: 6 })}>Call back</span>
    </>
  );
}
const PHONE_PARTS: FigPart[] = [
  { k: "calls", n: 1, name: "Calls", what: "Teams as a desk phone: calls in and out, and messages left.", at: [8, 166], side: "left", box: [4, 144, 56, 44] },
  { k: "tab", n: 2, name: "Voicemail", what: "Every message left, newest first. A bold one has not been played yet.", at: [180, 40], side: "top", box: [120, 40, 80, 26] },
  { k: "msg", n: 3, name: "A message", what: "Who left it, their number as the phone saw it, when, and how long it is.", at: [74, 102], side: "left", box: [72, 76, 236, 54] },
  { k: "play", n: 4, name: "Play", what: "Plays it; the bar shows how far through. Play it again to check a number.", at: [642, 94], side: "right", box: [332, 80, 300, 30] },
  { k: "words", n: 5, name: "The transcript", what: "The words appear as it plays. Copy names and numbers from here, digit by digit.", at: [642, 170], side: "right", box: [332, 120, 300, 130] },
  { k: "back", n: 6, name: "Call back", what: "Rings them from your desk phone. For a message that is for someone else, pass it on instead.", at: [392, 306], side: "bottom", box: [332, 266, 120, 30] },
];
export function PhoneFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A copy of the Calls part of Microsoft Teams, which many offices use as the desk phone. Your phone may look different; voicemail works the same way." width={VW} height={VH} parts={PHONE_PARTS} focus={focus} label="Voicemail in Teams Calls" route="elbow">
      <PhonePicture />
    </Figure>
  );
}

/* ── spot pictures for the quick checks ────────────────────────────── */

/** Parts of an invoice to pick from. */
export function InvoiceSpot({ pick, marks }: SpotProps) {
  const b = (id: string, label: string, value: string) => (
    <button key={id} type="button" className="dr2-spotbtn" data-mark={marks[id]} onClick={() => pick(id)} style={{ display: "grid", gridTemplateColumns: "110px 1fr", alignItems: "center", textAlign: "left", width: "100%", padding: "8px 12px", fontFamily: PAPER, fontSize: 13, color: C.text, background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6 }}>
      <span style={{ color: C.text3 }}>{label}</span>
      <b>{value}</b>
    </button>
  );
  return (
    <div style={{ display: "grid", gap: 8, width: "min(100%, 420px)", padding: 14, borderRadius: 8, border: "1px solid #e0e0e0", background: "#fff" }}>
      <div style={{ fontFamily: PAPER, fontWeight: 700, fontSize: 15 }}>INVOICE</div>
      {b("no", "Invoice no", "BW-5561")}
      {b("account", "Account", "NFS-220")}
      {b("po", "PO number", "4438")}
      {b("delivery", "Delivery", "BWD-2207")}
    </div>
  );
}
