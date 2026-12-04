"use client";

import { useEffect, useRef, useState } from "react";
import { Win11, type SimEvent, type SimHandle } from "../win11";
import { BOOKS, bookNeed } from "../win11/excel/books";
import { buildBook } from "../win11/excel/books";
import { DOCS, docNeed } from "../win11/word/docs";

const PULSES = ["taskbar.start", "taskbar.explorer", "taskbar.outlook", "taskbar.excel", "excel.rb.autosum", "excel.fillHandle", "explorer.nav.Documents", "explorer.rename", "window.notepad.close", "notepad.menu.file", "saveas.save", "outlook.newMail", "outlook.rb.report", "keys.windows"];
const PERFORMS: { label: string; action: string; arg?: unknown }[] = [
  { label: "Open Start", action: "openStart" },
  { label: "Open Timesheets", action: "navigate", arg: "Documents/Timesheets" },
  { label: "Type hello", action: "type", arg: "hello" },
  { label: "Undo", action: "undo" },
  { label: "Save As Timesheets", action: "saveAs", arg: { folder: "Documents/Timesheets", name: "Timesheet 12-12-2022" } },
  { label: "Rename To do list", action: "rename", arg: { path: "Documents/To do list.txt", to: "Monday jobs.txt" } },
  { label: "Delete Phone messages", action: "delete", arg: "Documents/Phone messages.txt" },
  { label: "Restore Phone messages", action: "restore", arg: "Phone messages.txt" },
  { label: "Minimise Notepad", action: "minimise", arg: "notepad" },
  { label: "Alt + Tab", action: "altTab" },
];
const MAIL_PERFORMS: { label: string; action: string; arg?: unknown }[] = [
  { label: "Open Outlook", action: "openOutlook" },
  { label: "Read Sarah's email", action: "openMail", arg: "m-sarah-4417" },
  { label: "Reply all", action: "replyAll", arg: "m-sarah-4417" },
  { label: "Type a reply", action: "typeBody", arg: "Thanks Sarah, I've seen this and I'll check it against Tom's invoice today." },
  { label: "Send", action: "sendMail" },
  { label: "New mail", action: "newMail" },
  { label: "To: Priya (suggestion)", action: "addRecipient", arg: { text: "pri", via: "suggestion" } },
  { label: "Subject", action: "typeSubject", arg: "Timesheet for last week" },
  { label: "Body (says attached)", action: "typeBody", arg: "Hi Priya, last week's timesheet is attached." },
  { label: "Attach timesheet", action: "attachFile", arg: "Documents/Timesheets/Timesheet 23-11-2026.xlsx" },
  { label: "Forward Tom's invoice", action: "forward", arg: "m-tom-invoice" },
  { label: "Save Tom's invoice to Invoices", action: "saveAttachment", arg: { id: "m-tom-invoice", name: "Invoice HP-2291.pdf", folder: "Documents/Invoices", as: "Invoice HP-2291 copy" } },
  { label: "New folder Deliveries", action: "createMailFolder", arg: "Deliveries" },
  { label: "Drag Kent Flour to Deliveries", action: "dragMail", arg: { id: "m-kentflour", to: "Deliveries" } },
  { label: "Search pallets", action: "searchMail", arg: "pallets" },
  { label: "Clear search", action: "clearSearch" },
  { label: "Delete newsletter", action: "deleteMail", arg: "m-newsletter" },
  { label: "Undo", action: "undoMail" },
  { label: "Report DocShare", action: "reportMail", arg: { id: "m-docshare", as: "phishing" } },
  { label: "Hover scam link", action: "hoverLink", arg: { id: "m-docshare", linkId: "sign" } },
  { label: "Open newest notification", action: "openToast" },
];

const EXCEL_PERFORMS: { label: string; action: string; arg?: unknown }[] = [
  { label: "Open Excel", action: "openExcel" },
  { label: "Blank workbook", action: "newWorkbook" },
  { label: "Type a table", action: "typeCells", arg: { start: "A1", rows: [["Day", "Sales"], ["Monday", "412.50"], ["Tuesday", "389"], ["Wednesday", "455"]] } },
  { label: "AutoSum B5", action: "autoSum", arg: { cell: "B5" } },
  { label: "C2 = B2 * 1.1 (clicked)", action: "typeFormula", arg: { cell: "C2", parts: ["=", { click: "B2" }, "*1.1"] } },
  { label: "Fill C2 down to C4", action: "fillHandle", arg: { from: "C2", to: "C4" } },
  { label: "Currency B2:C5", action: "format", arg: { range: "B2:C5", what: "currency" } },
  { label: "Bold A1:C1", action: "format", arg: { range: "A1:C1", what: "bold" } },
  { label: "Widen column A", action: "resizeColumn", arg: { col: "A", width: 120 } },
  { label: "Sort B largest first", action: "sort", arg: { col: "B", dir: "desc" } },
  { label: "Filter A = Monday", action: "filter", arg: { col: "A", values: ["Monday"] } },
  { label: "Clear filter", action: "clearFilter" },
  { label: "Freeze top row", action: "freeze", arg: "topRow" },
  { label: "Add sheet", action: "addSheet" },
  { label: "Rename Sheet2 to December", action: "renameSheet", arg: { from: "Sheet2", to: "December" } },
  { label: "Back to Sheet1", action: "switchSheet", arg: "Sheet1" },
  { label: "Chart A1:B4", action: "insertChart", arg: { range: "A1:B4", kind: "column" } },
  { label: "Save As Documents/Week sales", action: "excelSaveAs", arg: { folder: "Documents", name: "Week sales" } },
  { label: "Close Excel", action: "excelClose", arg: { choice: "save" } },
  { label: "Open it from Explorer", action: "openWorkbook", arg: "Documents/Week sales.xlsx" },
  { label: "Copy A1:B3", action: "excelCopy", arg: "A1:B3" },
];

function describe(e: SimEvent): string {
  const rest = Object.entries(e)
    .filter(([k]) => k !== "t" && k !== "type")
    .map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v.length > 40 ? `${v.slice(0, 40)}...` : v) : JSON.stringify(v)}`)
    .join(" ");
  return `${e.type} ${rest}`;
}

export default function SimHarness() {
  const handle = useRef<SimHandle>(null);
  const [log, setLog] = useState<SimEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    (window as unknown as { __w11?: SimHandle | null }).__w11 = handle.current;
    // For testing: put one of v1’s lesson workbooks on the computer, or a big one.
    (window as unknown as { __xlBook?: (name: string, path: string) => void }).__xlBook = (name, path) => handle.current?.restore({ files: [bookNeed(path, name as keyof typeof BOOKS)] });
    (window as unknown as { __wdDoc?: (name: string, path: string) => void }).__wdDoc = (name, path) => handle.current?.restore({ files: [docNeed(path, name as keyof typeof DOCS)] });
    (window as unknown as { __xlBig?: (path: string, rows: number, cols: number) => void }).__xlBig = (path, rows, cols) => {
      const head = Array.from({ length: cols }, (_, c) => `Col ${c + 1}`);
      const body = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => (c === 0 ? `Item ${r + 1}` : String(((r * 7 + c * 13) % 97) + 0.5))));
      handle.current?.restore({ files: [bookNeed(path, buildBook([{ name: "Big", rows: [head, ...body] }]))] });
    };
  });
  return (
    <div className="drsim">
      <style>{`
        .drsim { position: fixed; inset: 0; display: grid; grid-template-columns: 1fr 300px; grid-template-rows: 44px 1fr; background: #F6F4EF; color: #15181E; font-family: system-ui, sans-serif; }
        .drsim header { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; padding: 0 16px; border-bottom: 1px solid #E4E0D6; font-size: 14px; }
        .drsim header b { font-weight: 650; }
        .drsim main { padding: 12px 16px; min-height: 0; min-width: 0; }
        .drsim aside { border-left: 1px solid #E4E0D6; padding: 10px 12px; overflow-y: auto; font-size: 12px; background: #fff; min-height: 0; }
        .drsim aside h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #6B7280; margin: 10px 0 6px; }
        .drsim aside button { display: inline-block; margin: 0 4px 4px 0; padding: 4px 8px; border: 1px solid #C9C4B8; border-radius: 6px; background: #fff; font-size: 12px; cursor: pointer; }
        .drsim aside button:hover { background: #F4F2EC; }
        .drsim ol { margin: 0; padding-left: 18px; font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: #3B4252; }
        .drsim li { margin-bottom: 3px; word-break: break-word; }
        @media (max-width: 900px) {
          .drsim { position: static; display: block; min-height: 100vh; }
          .drsim aside { border-left: 0; border-top: 1px solid #E4E0D6; }
        }
      `}</style>
      <header>
        <b>Desk Ready v2</b> Windows 11 simulator harness
      </header>
      <main>
        <Win11
          handleRef={handle}
          storageKey="sim-harness"
          seed={{ desktopIcons: ["This PC"] }}
          fit={narrow ? "width" : "contain"}
          onEvent={(e) => setLog((l) => [e, ...l].slice(0, 60))}
        />
      </main>
      <aside>
        <h2>Show me where</h2>
        {PULSES.map((p) => (
          <button key={p} onClick={() => handle.current?.pulse(p)}>
            {p}
          </button>
        ))}
        <h2>Do it for me</h2>
        {PERFORMS.map((p) => (
          <button
            key={p.label}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await handle.current?.perform(p.action, p.arg);
              } catch (err) {
                console.warn(err);
              }
              setBusy(false);
            }}
          >
            {p.label}
          </button>
        ))}
        <h2>Outlook: do it for me</h2>
        {MAIL_PERFORMS.map((p) => (
          <button
            key={p.label}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await handle.current?.perform(p.action, p.arg);
              } catch (err) {
                console.warn(err);
              }
              setBusy(false);
            }}
          >
            {p.label}
          </button>
        ))}
        <h2>Excel: do it for me</h2>
        {EXCEL_PERFORMS.map((p) => (
          <button
            key={p.label}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await handle.current?.perform(p.action, p.arg);
              } catch (err) {
                console.warn(err);
              }
              setBusy(false);
            }}
          >
            {p.label}
          </button>
        ))}
        <h2>Reset</h2>
        <button
          onClick={() => {
            handle.current?.reset();
            setLog([]);
          }}
        >
          Reset the computer
        </button>
        <h2>Event log (newest first)</h2>
        <ol>
          {log.map((e, i) => (
            <li key={`${e.t}-${i}`}>{describe(e)}</li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
