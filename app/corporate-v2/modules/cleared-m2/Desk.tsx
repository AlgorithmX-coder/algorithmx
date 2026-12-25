"use client";

import "@/app/corporate-v2/cleared-m2/documents.css";
import "@/app/corporate-v2/inbox/outlook.css";
import "@/app/corporate-v2/surfaces/outlook/outlook-x.css";
import "./cc2.css";
import type { ReactNode } from "react";
import { PDF_TAB_ICON, XLSX_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import { PdfViewer } from "@/app/corporate-v2/surfaces/web";
import { Compose, Reading, type ComposeDraft, type ComposeHandlers, type MailItem } from "@/app/corporate-v2/surfaces/outlook";
import type { DeskFile } from "./logic";

/** Step 4's message, when it is open: the form being written, or the
 * message once it has gone. */
export type DeskReply = { draft: ComposeDraft; quoted?: MailItem; handlers: ComposeHandlers; sent?: MailItem };

/* The desk's documents as the learner opens them in Edge, beside the tool:
 * a PDF in Edge's viewer (surface B3), a sheet in Excel for the web (the
 * approved showpiece's payroll sheet, generalised to any rows), and an
 * email opened from Outlook on the web in its own tab (the shared Outlook
 * reading pane). Read-only, props only, no course wording. */

export const OUTLOOK_TAB_ICON = "/corporate-v2/inbox/outlook.svg";

export function tabIcon(f: DeskFile): string {
  return f.kind === "pdf" ? PDF_TAB_ICON : f.kind === "sheet" ? XLSX_TAB_ICON : OUTLOOK_TAB_ICON;
}

/** The tab's title as Edge shows it. */
export function tabTitle(f: DeskFile): string {
  /* Outlook on the web titles a message's tab "Mail - Name - Outlook". */
  return f.kind === "mail" ? `${f.item.subject} - Outlook` : f.fileName;
}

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
  undo: "M7 5.5L4 8.5l3 3M4 8.5h8a4 4 0 0 1 0 8H9",
  bold: "M6 4h5a3 3 0 0 1 0 6H6zM6 10h6a3 3 0 0 1 0 6H6z",
  share: "M10 12.5V3.5M6.5 7L10 3.5 13.5 7M4.5 10.5v5h11v-5",
  comment: "M4 4.5h12v8.5H8.5L5 16v-3H4z",
  eye: "M2.5 10s3-5.5 7.5-5.5 7.5 5.5 7.5 5.5-3 5.5-7.5 5.5S2.5 10 2.5 10zM10 7.6a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8z",
  chevron: "M6 8l4 4 4-4",
  waffle: "M4 4h.01M10 4h.01M16 4h.01M4 10h.01M10 10h.01M16 10h.01M4 16h.01M10 16h.01M16 16h.01",
  fx: "M8.5 15.5c1.5 0 1.8-1.2 2-3l.8-5.5c.3-1.8.7-3 2.2-3M7.5 9h5M12.5 10.5l3.5 4M16 10.5l-3.5 4",
  gear: "M10 7.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6zM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4",
  bell: "M5.5 13.5V9a4.5 4.5 0 0 1 9 0v4.5l1.5 1.5h-12zM8.5 16.5a1.6 1.6 0 0 0 3 0",
};

const COLS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];
const ROWS = 28;

/** Excel for the web in view mode, the showpiece's PayrollSheet with its
 * cells from props: a bold heading row, then the rows. */
export function WebSheet({ f, initials }: { f: Extract<DeskFile, { kind: "sheet" }>; initials: string }) {
  const cells: Record<string, { v: string; cls?: string }> = {};
  f.head.forEach((h, c) => (cells[`${COLS[c]}1`] = { v: h, cls: `hd${f.num.includes(c) ? " num" : ""}` }));
  f.rows.forEach((r, ri) => r.forEach((v, c) => (cells[`${COLS[c]}${ri + 2}`] = { v, cls: f.num.includes(c) ? "num" : undefined })));
  /* Columns as wide as their longest entry, as after a double-click on the
   * column border (AutoFit); at least Excel's default 64px. */
  const width = (c: number) => {
    const longest = Math.max(0, ...[f.head[c] ?? "", ...f.rows.map((r) => r[c] ?? "")].map((s) => s.length));
    return longest ? Math.max(64, Math.round(longest * 8.2 + 16)) : 100;
  };
  const stem = f.fileName.replace(/\.xlsx$/i, "");
  return (
    <div className="xlw cc2-xlw">
      <div className="xlw-app">
        <span className="xlw-waffle"><I d={IC.waffle} /></span>
        <span className="xlw-logo" aria-hidden>
          <svg viewBox="0 0 16 16"><rect x="4" y="1.5" width="11" height="13" rx="1.2" fill="#21a366" /><rect x="9.5" y="1.5" width="5.5" height="4.3" fill="#33c481" /><rect x="9.5" y="10.2" width="5.5" height="4.3" fill="#107c41" /><rect x="1" y="4" width="8" height="8" rx="1" fill="#107c41" /><path d="M3 6l3 4M6 6l-3 4" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" /></svg>
        </span>
        <span className="xlw-name">Excel</span>
        <span className="xlw-file">{stem} <I d={IC.chevron} /></span>
        <span className="xlw-search"><I d={IC.search} />Search for tools, help, and more (Alt + Q)</span>
        <span className="xlw-me">{initials}</span>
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
        <span className="xlw-fxv">{f.head[0] ?? ""}</span>
      </div>
      <div className="xlw-grid">
        <table>
          <thead>
            <tr><th className="corner" />{COLS.map((c, i) => <th key={c} className={c === "A" ? "sel" : ""} style={{ width: width(i), minWidth: width(i) }}>{c}</th>)}</tr>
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
        <span className="xlw-sheet on">{f.sheet}</span>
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

/* Step 4's message in Outlook's reading pane: the compose form, or the
 * sent message once Send has gone through. */
function ReplyPane({ r, people }: { r: DeskReply; people?: MailItem["from"][] }) {
  if (r.sent)
    return (
      <section className="ibo-read" aria-label="Reading pane">
        <Reading m={r.sent} people={people} />
      </section>
    );
  return (
    <section className="ibo-read olx cc2-owa-compose" aria-label="Compose">
      <Compose draft={r.draft} handlers={r.handlers} quoted={r.quoted} popped />
    </section>
  );
}

/** One message opened from Outlook on the web in its own tab: Outlook's
 * header bar over the shared reading pane. With onReply, Reply and Reply
 * all open the reply in the same pane. */
export function MailTab({ f, initials, onReply, reply }: { f: Extract<DeskFile, { kind: "mail" }>; initials: string; onReply?: (all: boolean) => void; reply?: DeskReply | null }) {
  return (
    <OwaShell initials={initials}>
      {reply ? (
        <ReplyPane r={reply} people={f.people} />
      ) : (
        <section className="ibo-read" aria-label="Reading pane">
          <Reading m={f.item} people={f.people} onReply={onReply} />
        </section>
      )}
    </OwaShell>
  );
}

/** A new message opened from Outlook on the web in its own tab, for the
 * desks whose documents hold no email. */
export function NewMessageTab({ initials, reply }: { initials: string; reply: DeskReply }) {
  return (
    <OwaShell initials={initials}>
      <ReplyPane r={reply} />
    </OwaShell>
  );
}

function OwaShell({ initials, children }: { initials: string; children: ReactNode }) {
  return (
    <div className="ibo cc2-owa">
      {/* GUESS: Outlook on the web's header for a message opened in its own
       * tab: app launcher, the Outlook name, search, settings, avatar. */}
      <div className="cc2-owa-bar">
        <span className="cc2-owa-waffle"><I d={IC.waffle} /></span>
        <img src={OUTLOOK_TAB_ICON} alt="" width={20} height={20} />
        <b>Outlook</b>
        <span className="cc2-owa-search"><I d={IC.search} />Search</span>
        <span className="cc2-owa-r">
          <span className="cc2-owa-ib" aria-label="Notifications"><I d={IC.bell} /></span>
          <span className="cc2-owa-ib" aria-label="Settings"><I d={IC.gear} /></span>
          <span className="cc2-owa-me">{initials}</span>
        </span>
      </div>
      <div className="cc2-owa-body">{children}</div>
    </div>
  );
}

/** The file's view, filling its tab. */
export function DeskView({ f, initials, onReply, reply }: { f: DeskFile; initials: string; onReply?: (all: boolean) => void; reply?: DeskReply | null }) {
  if (f.kind === "pdf") return <PdfViewer fileName={f.fileName} pages={f.pages} />;
  if (f.kind === "sheet") return <WebSheet f={f} initials={initials} />;
  return <MailTab f={f} initials={initials} onReply={onReply} reply={reply} />;
}
