"use client";

import { FIRM_ADDRESS, INVOICE, PAYROLL } from "./data";
import "./documents.css";

/* The two documents on Hannah's desk, as she would open them in Edge:
 * the Ashcombe sales invoice in Edge's PDF viewer, and the payroll
 * extract in Excel for the web. Both are read-only views. Every value
 * comes from the Module 2 manifest via data.ts. */

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;

export const PDF_TAB_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><path d='M3.5 1h6l3.5 3.5V14a1 1 0 0 1-1 1h-8.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1z' fill='#fff' stroke='#c4314b'/><path d='M9.5 1v3.5H13' fill='none' stroke='#c4314b'/><rect x='1' y='8' width='9' height='5' rx='1' fill='#c4314b'/><text x='5.5' y='12' font-family='Segoe UI,Arial' font-size='4' font-weight='700' fill='#fff' text-anchor='middle'>PDF</text></svg>");

export const XLSX_TAB_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect x='4' y='1.5' width='11' height='13' rx='1.2' fill='#21a366'/><rect x='9.5' y='1.5' width='5.5' height='4.3' fill='#33c481'/><rect x='9.5' y='10.2' width='5.5' height='4.3' fill='#107c41'/><rect x='1' y='4' width='8' height='8' rx='1' fill='#107c41'/><path d='M3 6l3 4M6 6l-3 4' stroke='#fff' stroke-width='1.2' stroke-linecap='round'/></svg>");

function I({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const IC = {
  menu: "M3.5 5.5h13M3.5 10h13M3.5 14.5h13",
  search: "M8.8 3.5a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zM12.6 12.6l3.9 3.9",
  minus: "M5 10h10",
  plus: "M10 5v10M5 10h10",
  fit: "M4 7.5V4h3.5M16 7.5V4h-3.5M4 12.5V16h3.5M16 12.5V16h-3.5",
  rotate: "M15.5 10a5.5 5.5 0 1 1-1.6-3.9M15.5 3.5v3h-3",
  draw: "M4 16l1-3.5L13.5 4a1.4 1.4 0 0 1 2 2L7 14.5 4 16z",
  highlight: "M6 13l5.5-8.5 3 2L9 15H6v-2zM4 17h12",
  erase: "M7 16h9M4.5 12.5l6-6 4 4-5 5H7.2l-2.7-3z",
  read: "M3.5 5h5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0-1.5-1.5h-5V5zM16.5 5h-5A1.5 1.5 0 0 0 10 6.5V16a1.5 1.5 0 0 1 1.5-1.5h5V5z",
  save: "M4 4h9.5L16 6.5V16H4V4zM7 4v4h6V4M6.5 16v-5h7v5",
  print: "M6 8V3.5h8V8M6 14H4V8.5h12V14h-2M6 11.5h8V17H6z",
  more: "M5 10h.01M10 10h.01M15 10h.01",
  undo: "M7 5.5L4 8.5l3 3M4 8.5h8a4 4 0 0 1 0 8H9",
  bold: "M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z",
  share: "M10 12.5V3.5M6.5 7L10 3.5 13.5 7M4.5 10.5v5h11v-5",
  comment: "M4 4.5h12v8.5H8.5L5 16v-3H4z",
  eye: "M2.5 10s3-5.5 7.5-5.5 7.5 5.5 7.5 5.5-3 5.5-7.5 5.5S2.5 10 2.5 10zM10 7.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z",
  chevron: "M6 8l4 4 4-4",
  waffle: "M4 4h.01M10 4h.01M16 4h.01M4 10h.01M10 10h.01M16 10h.01M4 16h.01M10 16h.01M16 16h.01",
  fx: "M8.5 15.5c1.5 0 1.8-1.2 2-3l.8-5.5c.3-1.8.7-3 2.2-3M7.5 9h5M12.5 10.5l3.5 4M16 10.5l-3.5 4",
};

export function InvoicePdf() {
  return (
    <div className="pdfv">
      <div className="pdfv-bar">
        <span className="pdfv-l">
          <button type="button" className="pdfv-ib" aria-label="Table of contents"><I d={IC.menu} /></button>
          <span className="pdfv-page"><input readOnly value="1" aria-label="Page number" /> of 1</span>
          <span className="pdfv-sep" />
          <button type="button" className="pdfv-ib" aria-label="Zoom out"><I d={IC.minus} /></button>
          <button type="button" className="pdfv-ib" aria-label="Zoom in"><I d={IC.plus} /></button>
          <span className="pdfv-sep" />
          <button type="button" className="pdfv-ib" aria-label="Page fit"><I d={IC.fit} /></button>
          <button type="button" className="pdfv-ib" aria-label="Rotate"><I d={IC.rotate} /></button>
        </span>
        <span className="pdfv-c">
          <button type="button" className="pdfv-tool" aria-label="Read aloud"><I d={IC.read} />Read aloud</button>
          <span className="pdfv-sep" />
          <button type="button" className="pdfv-ib" aria-label="Draw"><I d={IC.draw} /></button>
          <button type="button" className="pdfv-ib" aria-label="Highlight"><I d={IC.highlight} /></button>
          <button type="button" className="pdfv-ib" aria-label="Erase"><I d={IC.erase} /></button>
        </span>
        <span className="pdfv-r">
          <button type="button" className="pdfv-ib" aria-label="Find"><I d={IC.search} /></button>
          <button type="button" className="pdfv-ib" aria-label="Print"><I d={IC.print} /></button>
          <button type="button" className="pdfv-ib" aria-label="Save"><I d={IC.save} /></button>
          <button type="button" className="pdfv-ib" aria-label="More options"><I d={IC.more} /></button>
        </span>
      </div>
      <div className="pdfv-scroll">
        <article className="pdfv-page-sheet" aria-label={`Invoice ${INVOICE.number}`}>
          <header className="inv-head">
            <div>
              <div className="inv-firm">Marlow Fenwick LLP</div>
              <div className="inv-addr">{FIRM_ADDRESS}</div>
            </div>
            <div className="inv-title">INVOICE</div>
          </header>
          <div className="inv-meta">
            <div>
              <div className="inv-lab">Bill to</div>
              <div className="inv-strong">{INVOICE.client}</div>
              <div>For the attention of {INVOICE.contactName}</div>
              <div>{INVOICE.contactEmail}</div>
              <div>{INVOICE.contactPhone}</div>
            </div>
            <table className="inv-kv">
              <tbody>
                <tr><th>Invoice number</th><td>{INVOICE.number}</td></tr>
                <tr><th>Invoice date</th><td>{INVOICE.issued}</td></tr>
                <tr><th>Payment terms</th><td>{INVOICE.terms}</td></tr>
              </tbody>
            </table>
          </div>
          <table className="inv-lines">
            <thead><tr><th>Description</th><th className="num">Amount</th></tr></thead>
            <tbody><tr><td>Services as agreed</td><td className="num">{INVOICE.amount}</td></tr></tbody>
            <tfoot><tr><th>Total due</th><th className="num">{INVOICE.amount}</th></tr></tfoot>
          </table>
          <div className="inv-pay">
            <div className="inv-lab">How to pay</div>
            <div>Bank transfer to Marlow Fenwick LLP</div>
            <div>Sort code {INVOICE.sortCode} &nbsp; Account {INVOICE.account}</div>
            <div>Please quote {INVOICE.number} as your reference.</div>
          </div>
          <footer className="inv-foot">Marlow Fenwick LLP · {FIRM_ADDRESS}</footer>
        </article>
      </div>
    </div>
  );
}

const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
const ROWS = 28;

export function PayrollSheet() {
  const cells: Record<string, { v: string; cls?: string }> = {
    A1: { v: "Employee", cls: "hd" },
    B1: { v: "Role", cls: "hd" },
    C1: { v: "NI number", cls: "hd" },
    D1: { v: "Annual salary", cls: "hd num" },
    A2: { v: PAYROLL.name },
    B2: { v: PAYROLL.role.charAt(0).toUpperCase() + PAYROLL.role.slice(1) },
    C2: { v: PAYROLL.ni },
    D2: { v: PAYROLL.salary, cls: "num" },
  };
  return (
    <div className="xlw">
      <div className="xlw-app">
        <span className="xlw-waffle"><I d={IC.waffle} /></span>
        <span className="xlw-logo" aria-hidden>
          <svg viewBox="0 0 16 16"><rect x="4" y="1.5" width="11" height="13" rx="1.2" fill="#21a366" /><rect x="9.5" y="1.5" width="5.5" height="4.3" fill="#33c481" /><rect x="9.5" y="10.2" width="5.5" height="4.3" fill="#107c41" /><rect x="1" y="4" width="8" height="8" rx="1" fill="#107c41" /><path d="M3 6l3 4M6 6l-3 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" /></svg>
        </span>
        <span className="xlw-name">Excel</span>
        <span className="xlw-file">Payroll extract <I d={IC.chevron} /></span>
        <span className="xlw-search"><I d={IC.search} />Search for tools, help, and more (Alt + Q)</span>
        <span className="xlw-me">H</span>
      </div>
      <div className="xlw-tabs">
        {["File", "Home", "Insert", "Share", "Page Layout", "Formulas", "Data", "Review", "View", "Help"].map((t) => (
          <span key={t} className={t === "Home" ? "on" : ""}>{t}</span>
        ))}
        <span className="xlw-tabs-r">
          <span className="xlw-mode"><I d={IC.eye} />Viewing<I d={IC.chevron} /></span>
          <span className="xlw-pill"><I d={IC.comment} />Comments</span>
          <span className="xlw-share"><I d={IC.share} />Share</span>
        </span>
      </div>
      <div className="xlw-ribbon">
        <span className="xlw-rb"><I d={IC.undo} /></span>
        <span className="xlw-div" />
        <span className="xlw-font">Aptos Narrow<I d={IC.chevron} /></span>
        <span className="xlw-font sm">11<I d={IC.chevron} /></span>
        <span className="xlw-div" />
        <span className="xlw-rb"><I d={IC.bold} /></span>
        <span className="xlw-rb it">I</span>
        <span className="xlw-rb ul">U</span>
        <span className="xlw-div" />
        <span className="xlw-font">General<I d={IC.chevron} /></span>
        <span className="xlw-rb">£</span>
        <span className="xlw-rb">%</span>
        <span className="xlw-rb">,</span>
      </div>
      <div className="xlw-fx">
        <span className="xlw-box">A1</span>
        <span className="xlw-fxic"><I d={IC.fx} /></span>
        <span className="xlw-fxv">Employee</span>
      </div>
      <div className="xlw-grid">
        <table>
          <thead>
            <tr><th className="corner" />{COLS.map((c) => <th key={c} className={c === "A" ? "sel" : ""}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {Array.from({ length: ROWS }, (_, r) => (
              <tr key={r}>
                <th className={r === 0 ? "sel" : ""}>{r + 1}</th>
                {COLS.map((c) => {
                  const cell = cells[`${c}${r + 1}`];
                  return <td key={c} className={`${cell?.cls ?? ""} ${c === "A" && r === 0 ? "active" : ""}`}>{cell?.v ?? ""}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="xlw-sheets">
        <span className="xlw-add">+</span>
        <span className="xlw-menu"><I d={IC.menu} /></span>
        <span className="xlw-sheet on">Payroll</span>
      </div>
      <div className="xlw-status">
        <span>Calculation mode: Automatic</span>
        <span>Workbook Statistics</span>
        <span className="xlw-status-r">Give Feedback to Microsoft</span>
        <span>100%</span>
      </div>
    </div>
  );
}
