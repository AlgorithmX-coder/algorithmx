"use client";

/* The paperwork, drawn as the real thing: an A4 purchase order, invoice,
 * credit note or delivery note, as a PDF shows it, and a photo of a
 * receipt, card slip or ticket on a desk, as a phone takes it. The page is
 * drawn at A4 width and scaled to fit the window, so it still reads with
 * two windows side by side. */

import "./paper.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { docTotals, money, pence, type PaperDoc, type PaperParty } from "./paper";

const PAGE_W = 720;
const PAGE_H = 1018;

/** Scale a fixed-width page to the width it has. */
function useFit(width: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setK(Math.min(1, Math.max(0.3, (el.clientWidth - 28) / width)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return { ref, k };
}

/** A PDF of business paperwork, one A4 page, fitted to the window. */
export function PaperPdf({ doc, sim }: { doc: PaperDoc; sim?: string }) {
  const { ref, k } = useFit(PAGE_W);
  return (
    <div className="pp-fit" ref={ref} data-sim={sim}>
      <div className="pp-slot" style={{ width: PAGE_W * k, height: PAGE_H * k }}>
        <div className="pp-page" data-kind={doc.kind} style={{ width: PAGE_W, height: PAGE_H, transform: `scale(${k})` }}>
          <PaperBody doc={doc} />
        </div>
      </div>
    </div>
  );
}

/** A photo (.jpg) of a receipt, a card slip or a ticket. */
export function PaperPhoto({ doc, sim }: { doc: PaperDoc; sim?: string }) {
  return (
    <div className="pp-photo" data-sim={sim} data-kind={doc.kind}>
      <PhotoSvg doc={doc} />
    </div>
  );
}

export function PaperBody({ doc }: { doc: PaperDoc }) {
  switch (doc.kind) {
    case "po":
      return <PurchaseOrder d={doc} />;
    case "invoice":
      return <Invoice d={doc} />;
    case "creditNote":
      return <CreditNote d={doc} />;
    case "deliveryNote":
      return <DeliveryNote d={doc} />;
    default:
      return <PhotoSvg doc={doc} />;
  }
}

/* ---------- the documents ---------- */

/** The firm's mark: initials in a shape, coloured per firm. */
function Mark({ name }: { name: string }) {
  const n = name.toLowerCase();
  const tone = n.includes("northfield") ? "#1f4e79" : n.includes("harlow") ? "#7a4b1e" : n.includes("kent") ? "#5b6b2e" : n.includes("brightwater") ? "#1b6f8a" : "#444";
  const initials = name
    .replace(/\b(Ltd|Limited|plc)\b/gi, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
  return (
    <svg className="pp-mark" width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
      <rect x="1" y="1" width="44" height="44" rx={n.includes("kent") ? 22 : 6} fill={tone} />
      <text x="23" y="29.5" textAnchor="middle" fontSize="17" fontWeight="700" fill="#fff" fontFamily="Arial, Helvetica, sans-serif">
        {initials}
      </text>
    </svg>
  );
}

function Letterhead({ p, title }: { p: PaperParty; title: string }) {
  return (
    <header className="pp-head">
      <div className="pp-firm">
        <Mark name={p.name} />
        <div>
          <b className="pp-firm-name">{p.name}</b>
          {p.lines.map((l) => (
            <span key={l}>{l}</span>
          ))}
          {p.phone && <span>Tel {p.phone}</span>}
          {p.email && <span>{p.email}</span>}
        </div>
      </div>
      <h1 className="pp-title">{title}</h1>
    </header>
  );
}

function Party({ label, p, extra }: { label: string; p: PaperParty | { name: string; lines: string[] }; extra?: ReactNode }) {
  return (
    <div className="pp-party">
      <span className="pp-label">{label}</span>
      <b>{p.name}</b>
      {p.lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
      {extra}
    </div>
  );
}

function Facts({ rows }: { rows: [string, string | undefined][] }) {
  return (
    <table className="pp-facts">
      <tbody>
        {rows
          .filter((r) => r[1])
          .map(([k, v]) => (
            <tr key={k}>
              <th>{k}</th>
              <td>{v}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}

function Lines({ d, vat }: { d: { lines: import("./paper").PaperLine[] }; vat: number }) {
  const t = docTotals({ kind: "po", lines: d.lines, vat } as PaperDoc)!;
  return (
    <table className="pp-lines">
      <thead>
        <tr>
          <th>Code</th>
          <th>Description</th>
          <th className="pp-num">Qty</th>
          <th className="pp-num">Unit price</th>
          <th className="pp-num">VAT</th>
          <th className="pp-num">Net</th>
        </tr>
      </thead>
      <tbody>
        {d.lines.map((l, i) => (
          <tr key={i}>
            <td>{l.code}</td>
            <td>
              {l.desc}
              {l.unit && <span className="pp-unit"> (per {l.unit})</span>}
            </td>
            <td className="pp-num">{l.qty}</td>
            <td className="pp-num">{money(pence(l.price ?? 0))}</td>
            <td className="pp-num">{l.vat ?? vat}%</td>
            <td className="pp-num">{money(t.lineNet[i])}</td>
          </tr>
        ))}
        <tr className="pp-fill">
          <td colSpan={6} />
        </tr>
      </tbody>
    </table>
  );
}

function Sums({ d, vat, label = "Total due" }: { d: { lines: import("./paper").PaperLine[] }; vat: number; label?: string }) {
  const t = docTotals({ kind: "po", lines: d.lines, vat } as PaperDoc)!;
  const rates = [...new Set(d.lines.map((l) => l.vat ?? vat))];
  return (
    <table className="pp-sums">
      <tbody>
        <tr>
          <th>Net</th>
          <td>{money(t.net)}</td>
        </tr>
        <tr>
          <th>VAT{rates.length === 1 ? ` at ${rates[0]}%` : ""}</th>
          <td>{money(t.vat)}</td>
        </tr>
        <tr className="pp-sum-total">
          <th>{label}</th>
          <td>{money(t.gross)}</td>
        </tr>
      </tbody>
    </table>
  );
}

function Foot({ p }: { p: PaperParty }) {
  return (
    <footer className="pp-foot">
      {p.name}
      {p.companyNo ? ` . Registered in England and Wales no ${p.companyNo}` : ""}
      {p.vatNo ? ` . VAT registration no ${p.vatNo}` : ""}
    </footer>
  );
}

function PurchaseOrder({ d }: { d: Extract<PaperDoc, { kind: "po" }> }) {
  return (
    <>
      <Letterhead p={d.from} title="Purchase order" />
      <div className="pp-row">
        <Party label="Supplier" p={d.to} />
        <Party label="Deliver to" p={{ name: d.from.name, lines: d.deliverTo }} />
        <Facts
          rows={[
            ["PO number", d.no],
            ["Date", d.date],
            ["Raised by", d.raisedBy],
            ["Approved by", d.approvedBy],
          ]}
        />
      </div>
      <Lines d={d} vat={d.vat} />
      <div className="pp-row pp-end">
        <div className="pp-notes">
          <b>Please quote our PO number on your delivery note and invoice.</b>
          <span>Payment terms: {d.terms}.</span>
          {d.note && <span>{d.note}</span>}
        </div>
        <Sums d={d} vat={d.vat} label="Order total" />
      </div>
      <Foot p={d.from} />
    </>
  );
}

function Invoice({ d }: { d: Extract<PaperDoc, { kind: "invoice" }> }) {
  return (
    <>
      <Letterhead p={d.from} title="Invoice" />
      <div className="pp-row">
        <Party label="Invoice to" p={d.to} />
        <Facts
          rows={[
            ["Invoice number", d.no],
            ["Invoice date (tax point)", d.date],
            ["Your PO number", d.po],
            ["Delivery note", d.delivery],
            ["Account", d.account],
          ]}
        />
      </div>
      <Lines d={d} vat={d.vat} />
      <div className="pp-row pp-end">
        <div className="pp-notes">
          <span>
            Payment terms: <b>{d.terms}</b>. Please pay by <b>{d.due}</b>.
          </span>
          <div className="pp-bank" data-notice={d.notice ? true : undefined}>
            {d.notice && <b className="pp-notice">{d.notice}</b>}
            <span className="pp-label">Pay by bank transfer to</span>
            <span>{d.bank.bank}</span>
            <span>Account name: {d.bank.name}</span>
            <span>
              Sort code: <b>{d.bank.sort}</b> . Account number: <b>{d.bank.account}</b>
            </span>
            <span>Please use the invoice number as your reference.</span>
          </div>
        </div>
        <Sums d={d} vat={d.vat} />
      </div>
      <Foot p={d.from} />
    </>
  );
}

function CreditNote({ d }: { d: Extract<PaperDoc, { kind: "creditNote" }> }) {
  return (
    <>
      <Letterhead p={d.from} title="Credit note" />
      <div className="pp-row">
        <Party label="Credit to" p={d.to} />
        <Facts
          rows={[
            ["Credit note number", d.no],
            ["Date", d.date],
            ["Against invoice", d.invoice],
            ["Your PO number", d.po],
          ]}
        />
      </div>
      <Lines d={d} vat={d.vat} />
      <div className="pp-row pp-end">
        <div className="pp-notes">
          <span>Reason: {d.reason}</span>
          <span>Please take this credit off the invoice above when you pay it.</span>
        </div>
        <Sums d={d} vat={d.vat} label="Total credit" />
      </div>
      <Foot p={d.from} />
    </>
  );
}

function DeliveryNote({ d }: { d: Extract<PaperDoc, { kind: "deliveryNote" }> }) {
  return (
    <>
      <Letterhead p={d.from} title="Delivery note" />
      <div className="pp-row">
        <Party label="Delivered to" p={d.to} />
        <Facts
          rows={[
            ["Delivery note", d.no],
            ["Delivery date", d.date],
            ["Your PO number", d.po],
            ["Carrier", d.carrier],
          ]}
        />
      </div>
      <table className="pp-lines">
        <thead>
          <tr>
            <th>Code</th>
            <th>Description</th>
            <th className="pp-num">Ordered</th>
            <th className="pp-num">Delivered</th>
          </tr>
        </thead>
        <tbody>
          {d.lines.map((l, i) => (
            <tr key={i}>
              <td>{l.code}</td>
              <td>
                {l.desc}
                {l.unit && <span className="pp-unit"> ({l.unit})</span>}
              </td>
              <td className="pp-num">{l.qty}</td>
              <td className="pp-num">
                <span className="pp-hand-wrap" data-struck={l.received !== undefined || undefined}>
                  {l.delivered ?? l.qty}
                  {l.delivered !== undefined && l.delivered !== l.qty && <span className="pp-hand pp-hand-ring" aria-hidden="true" />}
                </span>
                {l.received !== undefined && <span className="pp-hand pp-hand-qty">{l.received}</span>}
              </td>
            </tr>
          ))}
          <tr className="pp-fill">
            <td colSpan={4} />
          </tr>
        </tbody>
      </table>
      <div className="pp-sign">
        <span className="pp-label">Received by (please check the goods before you sign)</span>
        <div className="pp-sign-row">
          <span>Signed</span>
          <span className="pp-sign-line">{d.signedBy && <span className="pp-hand pp-hand-sig">{d.signedBy}</span>}</span>
          <span>Print name</span>
          <span className="pp-sign-line">{d.signedBy && <span className="pp-print">{d.signedBy}</span>}</span>
          <span>Date</span>
          <span className="pp-sign-line">{d.signedAt && <span className="pp-hand pp-hand-date">{d.signedAt}</span>}</span>
        </div>
        {d.handNote && <span className="pp-hand pp-hand-note">{d.handNote}</span>}
      </div>
      <Foot p={d.from} />
    </>
  );
}

/* ---------- photos of till receipts, card slips and tickets ---------- */

const MONO = "Consolas, 'Courier New', monospace";

function receiptLines(d: PaperDoc): { t: string; b?: boolean; c?: boolean; gap?: boolean }[] {
  const row = (l: string, r: string, w = 30) => `${l}${" ".repeat(Math.max(1, w - l.length - r.length))}${r}`;
  if (d.kind === "receipt") {
    const total = d.items.reduce((a, i) => a + pence(i.amount), 0);
    return [
      { t: d.shop, b: true, c: true },
      ...d.address.map((t) => ({ t, c: true })),
      ...(d.vatNo ? [{ t: `VAT No ${d.vatNo}`, c: true }] : []),
      { t: "", gap: true },
      { t: row(d.date, d.time) },
      { t: "-".repeat(30) },
      ...d.items.map((i) => ({ t: row(i.desc, money(pence(i.amount))) })),
      { t: "-".repeat(30) },
      { t: row("TOTAL", money(total)), b: true },
      { t: row(d.paid, money(total)) },
      ...(d.vat
        ? [
            { t: "", gap: true },
            { t: "VAT SUMMARY", b: true },
            { t: row(`Net`, money(pence(d.vat.net))) },
            { t: row(`VAT @ ${d.vat.rate}%`, money(pence(d.vat.vat))) },
            { t: row("Gross", money(total)) },
          ]
        : []),
      { t: "", gap: true },
      { t: d.foot ?? "Thank you", c: true },
    ];
  }
  if (d.kind === "cardSlip") {
    return [
      { t: d.merchant, b: true, c: true },
      ...d.address.map((t) => ({ t, c: true })),
      { t: "", gap: true },
      { t: "CUSTOMER COPY", c: true, b: true },
      { t: "PLEASE RETAIN RECEIPT", c: true },
      { t: "", gap: true },
      { t: d.card },
      { t: "CONTACTLESS" },
      { t: row("SALE", money(pence(d.amount))), b: true },
      { t: "", gap: true },
      { t: row(d.date, d.time) },
      { t: `AUTH CODE: ${d.auth}` },
      { t: "", gap: true },
      { t: "THANK YOU", c: true },
    ];
  }
  return [];
}

function PhotoSvg({ doc }: { doc: PaperDoc }) {
  const W = 760;
  const H = 900;
  if (doc.kind === "ticket") return <TicketPhoto d={doc} />;
  const lines = receiptLines(doc);
  const lh = 22;
  const paperH = 60 + lines.length * lh + 40;
  const paperW = 330;
  const x0 = (W - paperW) / 2;
  const y0 = Math.max(30, (H - paperH) / 2);
  const torn = Array.from({ length: 23 }, (_, i) => `${x0 + (paperW / 22) * i},${y0 + paperH + (i % 2 ? 7 : 0)}`).join(" ");
  const id = `rc-${doc.kind}`;
  return (
    <svg className="pp-photo-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={doc.kind === "receipt" ? `Photo of a receipt from ${doc.shop}` : doc.kind === "cardSlip" ? `Photo of a card slip from ${doc.merchant}` : "Photo"}>
      <defs>
        <linearGradient id={`${id}-desk`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a6a4c" />
          <stop offset="1" stopColor="#5e4530" />
        </linearGradient>
        <linearGradient id={`${id}-paper`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ecebe6" />
          <stop offset="0.45" stopColor="#fbfbf8" />
          <stop offset="1" stopColor="#e6e4de" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="6" dy="10" stdDeviation="9" floodColor="#000" floodOpacity="0.45" />
        </filter>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}-desk)`} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M0 ${70 + i * 95} C ${W / 3} ${55 + i * 95}, ${(2 * W) / 3} ${95 + i * 95}, ${W} ${75 + i * 95}`} stroke="#4a3524" strokeOpacity="0.25" strokeWidth="2" fill="none" />
      ))}
      <g transform={`rotate(${doc.kind === "cardSlip" ? 3 : -2.5} ${W / 2} ${H / 2})`} filter={`url(#${id}-shadow)`}>
        <polygon points={`${x0},${y0} ${x0 + paperW},${y0} ${torn.split(" ").reverse().join(" ")}`} fill={`url(#${id}-paper)`} />
        <path d={`M${x0 + 30} ${y0 + paperH * 0.42} L ${x0 + paperW - 20} ${y0 + paperH * 0.46}`} stroke="#000" strokeOpacity="0.05" strokeWidth="3" />
        {lines.map((l, i) =>
          l.gap ? null : (
            <text
              key={i}
              x={l.c ? x0 + paperW / 2 : x0 + 22}
              y={y0 + 46 + i * lh}
              textAnchor={l.c ? "middle" : "start"}
              fontFamily={MONO}
              fontSize="14.5"
              fontWeight={l.b ? 700 : 400}
              fill="#2b2b2b"
              fillOpacity={doc.kind === "cardSlip" ? 0.78 : 0.9}
              xmlSpace="preserve"
            >
              {l.t}
            </text>
          ),
        )}
      </g>
    </svg>
  );
}

function TicketPhoto({ d }: { d: Extract<PaperDoc, { kind: "ticket" }> }) {
  const W = 760;
  const H = 900;
  return (
    <svg className="pp-photo-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Photo of a train ticket from ${d.from} to ${d.to}`}>
      <defs>
        <filter id="tk-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="6" dy="10" stdDeviation="9" floodColor="#000" floodOpacity="0.45" />
        </filter>
      </defs>
      <rect width={W} height={H} fill="#6f5640" />
      <g transform={`rotate(-4 ${W / 2} ${H / 2})`} filter="url(#tk-shadow)">
        <rect x="130" y="300" width="500" height="250" rx="10" fill="#f4efe0" />
        <rect x="130" y="300" width="500" height="44" rx="10" fill="#c26a2c" />
        <rect x="130" y="330" width="500" height="14" fill="#c26a2c" />
        <text x="150" y="330" fontFamily={MONO} fontSize="17" fontWeight="700" fill="#fff">
          {d.operator.toUpperCase()}
        </text>
        <text x="610" y="330" textAnchor="end" fontFamily={MONO} fontSize="15" fill="#fff">
          {d.no}
        </text>
        <text x="150" y="380" fontFamily={MONO} fontSize="15" fill="#333">
          {d.type.toUpperCase()}
        </text>
        <text x="150" y="410" fontFamily={MONO} fontSize="13" fill="#666">
          FROM
        </text>
        <text x="150" y="434" fontFamily={MONO} fontSize="20" fontWeight="700" fill="#222">
          {d.from.toUpperCase()}
        </text>
        <text x="400" y="410" fontFamily={MONO} fontSize="13" fill="#666">
          TO
        </text>
        <text x="400" y="434" fontFamily={MONO} fontSize="20" fontWeight="700" fill="#222">
          {d.to.toUpperCase()}
        </text>
        <text x="150" y="476" fontFamily={MONO} fontSize="13" fill="#666">
          VALID
        </text>
        <text x="150" y="498" fontFamily={MONO} fontSize="16" fill="#222">
          {d.date}
        </text>
        <text x="400" y="476" fontFamily={MONO} fontSize="13" fill="#666">
          PRICE
        </text>
        <text x="400" y="498" fontFamily={MONO} fontSize="18" fontWeight="700" fill="#222">
          {money(pence(d.price))}
        </text>
        {d.route && (
          <text x="150" y="532" fontFamily={MONO} fontSize="12" fill="#555">
            ROUTE: {d.route.toUpperCase()}
          </text>
        )}
      </g>
    </svg>
  );
}
