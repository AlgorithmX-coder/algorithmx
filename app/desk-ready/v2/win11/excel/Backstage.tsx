"use client";

/* The File tab (Backstage): Home, New, Open, Info, Save, Save As, Print,
 * Share, Export, Close; and Excel's Start screen, which is the same Home
 * page when Excel opens with no workbook. */

import { useState } from "react";
import { useSim } from "../ctx";
import { fmtDate } from "../controller";
import { formatSize, getNode } from "../fs";
import { XI } from "./xlIcons";
import { compute, displayText, usedSize } from "./workbook";
import type { BackstagePage, ExcelState } from "./state";

const NAV: { id: BackstagePage; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: XI.home(18) },
  { id: "new", label: "New", icon: XI.file(18) },
  { id: "open", label: "Open", icon: XI.open(18) },
];
const NAV2: { id: BackstagePage; label: string }[] = [
  { id: "info", label: "Info" },
  { id: "save", label: "Save" },
  { id: "saveAs", label: "Save As" },
  { id: "print", label: "Print" },
  { id: "share", label: "Share" },
  { id: "export", label: "Export" },
  { id: "close", label: "Close" },
];

function greeting(now: number) {
  const h = new Date(now).getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function Backstage({ id, x }: { id: string; x: ExcelState }) {
  const { ctl, clock } = useSim();
  const xl = ctl.excel;
  const page = x.backstage ?? "home";
  const go = (p: BackstagePage) => {
    if (p === "save") {
      xl.closeBackstage(id);
      xl.save(id);
      return;
    }
    if (p === "close") {
      xl.closeBackstage(id);
      ctl.closeWin(id);
      return;
    }
    xl.openBackstage(id, p);
  };
  return (
    <div className="xl-bs" data-sim="excel.backstage">
      <nav className="xl-bs-nav">
        {!x.start && (
          <button className="xl-bs-back" data-sim="excel.bs.back" aria-label="Back" onClick={() => xl.closeBackstage(id)}>
            {XI.back(30)}
          </button>
        )}
        {x.start && <div className="xl-bs-brand">Excel</div>}
        {NAV.map((n) => (
          <button key={n.id} className="xl-bs-item" data-on={page === n.id || undefined} data-sim={`excel.bs.${n.id}`} onClick={() => go(n.id)}>
            <span className="xl-bs-ico">{n.icon}</span>
            {n.label}
          </button>
        ))}
        {!x.start && <div className="xl-bs-sep" />}
        {!x.start &&
          NAV2.map((n) => (
            <button key={n.id} className="xl-bs-item xl-bs-plain" data-on={page === n.id || undefined} data-sim={`excel.bs.${n.id}`} onClick={() => go(n.id)}>
              {n.label}
            </button>
          ))}
        <span style={{ flex: 1 }} />
        <button className="xl-bs-item xl-bs-plain" data-sim="excel.bs.account" onClick={() => xl.message(id, "Account", "Signed in as Jordan Miles (Northfield Supplies). Microsoft 365 apps for business.", undefined, "info")}>
          Account
        </button>
        <button className="xl-bs-item xl-bs-plain" data-sim="excel.bs.feedback" onClick={() => xl.message(id, "Feedback", "Feedback sends a comment to Microsoft about Excel.", undefined, "info")}>
          Feedback
        </button>
        <button className="xl-bs-item xl-bs-plain" data-sim="excel.bs.options" onClick={() => xl.message(id, "Options", "Excel Options change how Excel works, such as the default font and where files are saved. Your IT team usually sets these.", undefined, "info")}>
          Options
        </button>
      </nav>
      <div className="xl-bs-main">
        {page === "home" && <HomePage id={id} x={x} title={greeting(clock)} />}
        {page === "new" && <NewPage id={id} />}
        {page === "open" && <OpenPage id={id} />}
        {page === "info" && <InfoPage id={id} x={x} />}
        {page === "saveAs" && <SaveAsPage id={id} x={x} />}
        {page === "print" && <PrintPage id={id} x={x} />}
        {page === "share" && (
          <Simple title="Share" body="Share sends this workbook to colleagues. To share it today, save it, then attach it to an email in Outlook: New mail, Attach file, Browse this PC." />
        )}
        {page === "export" && <ExportPage id={id} />}
      </div>
    </div>
  );
}

function Simple({ title, body }: { title: string; body: string }) {
  return (
    <div className="xl-bs-page">
      <h1>{title}</h1>
      <p className="xl-bs-p">{body}</p>
    </div>
  );
}

function NewTiles({ id }: { id: string }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const tpl = (name: string) => xl.message(id, name, `${name} is a ready-made workbook from Microsoft's templates. At work, your team usually keeps its own templates in a shared folder.`, undefined, "info");
  return (
    <div className="xl-bs-tiles">
      <button className="xl-bs-tile" data-sim="excel.bs.blank" onClick={() => xl.blank(id)}>
        <span className="xl-bs-thumb xl-bs-blank">
          <svg width="150" height="108" viewBox="0 0 150 108" aria-hidden="true">
            <rect width="150" height="108" fill="#fff" />
            {Array.from({ length: 8 }, (_, i) => (
              <line key={`h${i}`} x1="0" x2="150" y1={i * 14 + 6} y2={i * 14 + 6} stroke="#E1E1E1" />
            ))}
            {Array.from({ length: 4 }, (_, i) => (
              <line key={`v${i}`} y1="0" y2="108" x1={i * 40 + 20} x2={i * 40 + 20} stroke="#E1E1E1" />
            ))}
            <rect x="20" y="6" width="40" height="14" fill="none" stroke="#107C41" strokeWidth="2" />
          </svg>
        </span>
        <span>Blank workbook</span>
      </button>
      {["Welcome to Excel", "Simple budget", "To-do list", "Weekly timesheet"].map((t) => (
        <button key={t} className="xl-bs-tile" onClick={() => tpl(t)}>
          <span className="xl-bs-thumb">
            <svg width="150" height="108" viewBox="0 0 150 108" aria-hidden="true">
              <rect width="150" height="108" fill={t === "Welcome to Excel" ? "#107C41" : "#F3F3F3"} />
              <rect x="12" y="12" width="70" height="9" rx="2" fill={t === "Welcome to Excel" ? "#fff" : "#156082"} />
              {[30, 44, 58, 72, 86].map((y) => (
                <rect key={y} x="12" y={y} width={t === "Simple budget" ? 126 : 100} height="7" rx="1.5" fill={t === "Welcome to Excel" ? "#33C481" : "#D9D9D9"} />
              ))}
            </svg>
          </span>
          <span>{t}</span>
        </button>
      ))}
    </div>
  );
}

function RecentList({ id, limit = 12 }: { id: string; limit?: number }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const list = xl.recent(limit);
  return (
    <div className="xl-bs-recent">
      <div className="xl-bs-rh">
        <span>Name</span>
        <span>Date modified</span>
      </div>
      {list.length === 0 && <p className="xl-bs-p">No recent workbooks.</p>}
      {list.map((f) => (
        <button key={f.id} className="xl-bs-row" data-sim={`excel.bs.recent.${f.name}`} onClick={() => xl.openFile(f.id, id)}>
          <span className="xl-bs-fico">
            <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <path d="M8 3h12l7 7v19H8z" fill="#fff" stroke="#8a8a8a" />
              <rect x="3" y="12" width="14" height="14" rx="2" fill="#107C41" />
              <path d="M6.5 15.5h2.2l1.3 2.4 1.3-2.4h2.1l-2.3 3.3 2.4 3.4h-2.2l-1.4-2.5-1.4 2.5H6.4l2.4-3.4z" fill="#fff" />
            </svg>
          </span>
          <span className="xl-bs-rname">
            <b>{f.name}</b>
            <small>{f.folder.split("/").join(" » ")}</small>
          </span>
          <span className="xl-bs-rdate">{fmtDate(f.modified)}</span>
        </button>
      ))}
    </div>
  );
}

function HomePage({ id, x, title }: { id: string; x: ExcelState; title: string }) {
  void x;
  return (
    <div className="xl-bs-page">
      <h1>{title}</h1>
      <h2>New</h2>
      <NewTiles id={id} />
      <div className="xl-bs-tabsrow">
        <span data-on="true">Recent</span>
        <span>Pinned</span>
        <span>Shared with Me</span>
      </div>
      <RecentList id={id} />
    </div>
  );
}

function NewPage({ id }: { id: string }) {
  return (
    <div className="xl-bs-page">
      <h1>New</h1>
      <NewTiles id={id} />
    </div>
  );
}

function OpenPage({ id }: { id: string }) {
  const { ctl } = useSim();
  return (
    <div className="xl-bs-page">
      <h1>Open</h1>
      <div className="xl-bs-split">
        <div className="xl-bs-places">
          <button className="xl-bs-place" data-on="true">
            {XI.clock(22)} Recent
          </button>
          <button className="xl-bs-place" onClick={() => ctl.excel.message(id, "OneDrive", "OneDrive keeps your files online so they open on any computer. The practice computer keeps files on this PC.", undefined, "info")}>
            {XI.dataGet(22)} OneDrive - Northfield Supplies
          </button>
          <button className="xl-bs-place" data-sim="excel.bs.thisPc" onClick={() => ctl.excel.openDialog(id)}>
            {XI.window(22)} This PC
          </button>
          <button className="xl-bs-place" data-sim="excel.bs.browse" onClick={() => ctl.excel.openDialog(id)}>
            {XI.folder(22)} Browse
          </button>
        </div>
        <div className="xl-bs-right">
          <RecentList id={id} limit={16} />
        </div>
      </div>
    </div>
  );
}

function InfoPage({ id, x }: { id: string; x: ExcelState }) {
  const { ctl } = useSim();
  const node = x.fileId ? getNode(ctl.get().fs, x.fileId) : undefined;
  const note = (t: string, b: string) => ctl.excel.message(id, t, b, undefined, "info");
  return (
    <div className="xl-bs-page">
      <h1>Info</h1>
      <p className="xl-bs-sub">{x.name}</p>
      <div className="xl-bs-split">
        <div>
          {[
            ["Protect Workbook", "Control what types of changes people can make to this workbook."],
            ["Inspect Workbook", "Before publishing this file, be aware that it contains document properties and the author's name."],
            ["Version History", "View and restore previous versions. Files saved on this PC keep no version history; files in OneDrive and SharePoint do."],
            ["Manage Workbook", "There are no unsaved changes to recover."],
          ].map(([t, b]) => (
            <button key={t} className="xl-bs-info" onClick={() => note(t, b)}>
              <span className="xl-bs-info-ico">{XI.lock(30)}</span>
              <span>
                <b>{t}</b>
                <small>{b}</small>
              </span>
            </button>
          ))}
        </div>
        <div className="xl-bs-props">
          <h3>Properties</h3>
          <dl>
            <dt>Size</dt>
            <dd>{node ? formatSize(node) : "Not saved yet"}</dd>
            <dt>Title</dt>
            <dd className="xl-muted">Add a title</dd>
            <dt>Last Modified</dt>
            <dd>{node ? fmtDate(node.modified) : "Never"}</dd>
            <dt>Author</dt>
            <dd>Jordan Miles</dd>
          </dl>
        </div>
      </div>
    </div>
  );
}

function SaveAsPage({ id, x }: { id: string; x: ExcelState }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const [name, setName] = useState(x.name.replace(/\.(xlsx|csv)$/i, ""));
  const [folder, setFolder] = useState("Documents");
  const [type, setType] = useState<"xlsx" | "csv">(x.format);
  const folders = xl.saveFolders();
  const save = () => {
    const fs = ctl.get().fs;
    const f = Object.values(fs.nodes).find((n) => n.kind === "folder" && pathOfQuick(ctl, n.id) === folder);
    if (!f || !name.trim()) return;
    const file = `${name.trim().replace(/\.(xlsx|csv)$/i, "")}.${type}`;
    const r = xl.writeTo(id, f.id, file, type, false, "saveAs");
    if (r === "clash")
      xl.message(id, "Confirm Save As", `${file} already exists.\nDo you want to replace it?`, [
        { id: "yes", label: "Yes", primary: true, run: () => xl.writeTo(id, f.id, file, type, true, "saveAs") },
        { id: "no", label: "No" },
      ]);
  };
  return (
    <div className="xl-bs-page">
      <h1>Save As</h1>
      <div className="xl-bs-split">
        <div className="xl-bs-places">
          <button className="xl-bs-place">{XI.clock(22)} Recent</button>
          <button className="xl-bs-place" onClick={() => xl.message(id, "OneDrive", "OneDrive keeps your files online so they open on any computer. The practice computer keeps files on this PC.", undefined, "info")}>
            {XI.dataGet(22)} OneDrive - Northfield Supplies
          </button>
          <button className="xl-bs-place" data-on="true">
            {XI.window(22)} This PC
          </button>
          <button className="xl-bs-place" data-sim="excel.bs.saveAsBrowse" onClick={() => xl.saveAsDialog(id)}>
            {XI.folder(22)} Browse
          </button>
        </div>
        <div className="xl-bs-right xl-bs-saveform">
          <label>
            <span className="xl-muted">{folder.split("/").join(" » ")}</span>
            <select data-sim="excel.bs.saveFolder" value={folder} onChange={(e) => setFolder(e.target.value)}>
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f.split("/").join(" » ")}
                </option>
              ))}
            </select>
          </label>
          <div className="xl-bs-saverow">
            <input data-sim="excel.bs.saveName" value={name} spellCheck={false} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") save();
            }} />
            <select data-sim="excel.bs.saveType" value={type} onChange={(e) => setType(e.target.value as "xlsx" | "csv")}>
              <option value="xlsx">Excel Workbook (*.xlsx)</option>
              <option value="csv">CSV UTF-8 (Comma delimited) (*.csv)</option>
            </select>
            <button className="xl-bs-savebtn" data-sim="excel.bs.saveButton" onClick={save}>
              {XI.save(18)} Save
            </button>
          </div>
          <button className="xl-link" onClick={() => xl.saveAsDialog(id)}>
            More options...
          </button>
        </div>
      </div>
    </div>
  );
}

function pathOfQuick(ctl: ReturnType<typeof useSim>["ctl"], nodeId: string): string {
  const fs = ctl.get().fs;
  const parts: string[] = [];
  let cur = fs.nodes[nodeId];
  while (cur && cur.id !== "root" && cur.id !== "bin") {
    parts.unshift(cur.name);
    cur = cur.parent ? fs.nodes[cur.parent] : (undefined as never);
  }
  return parts.join("/");
}

function PrintPage({ id, x }: { id: string; x: ExcelState }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  const sh = x.wb.sheets[x.wb.active];
  const comp = compute(x.wb, xl.today());
  const used = usedSize(sh);
  const rows = Math.min(used.rows, 30);
  const cols = Math.min(used.cols, 8);
  return (
    <div className="xl-bs-page xl-bs-print">
      <div className="xl-bs-printleft">
        <h1>Print</h1>
        <div className="xl-bs-printtop">
          <button className="xl-bs-printbtn" data-sim="excel.bs.printButton" onClick={() => xl.message(id, "Print", "On a work computer this sends the sheet to the office printer you chose. The practice computer does not print, so nothing is wasted.", undefined, "info")}>
            {XI.printer(30)}
            Print
          </button>
          <label>
            Copies: <input type="number" defaultValue={1} min={1} style={{ width: 54 }} onKeyDown={(e) => e.stopPropagation()} />
          </label>
        </div>
        <h3>Printer</h3>
        <div className="xl-bs-printer">Office printer (NORTHFIELD-PR1)</div>
        <h3>Settings</h3>
        {["Print Active Sheets", "Collated", "Portrait Orientation", "A4", "Normal Margins", "No Scaling"].map((t) => (
          <div key={t} className="xl-bs-printer">
            {t}
          </div>
        ))}
        <p className="xl-bs-p xl-muted">Check the preview before printing: a wide sheet often fits better on Landscape.</p>
      </div>
      <div className="xl-bs-preview" data-sim="excel.bs.printPreview">
        <div className="xl-bs-paper">
          <table>
            <tbody>
              {Array.from({ length: rows }, (_, r) => (
                <tr key={r}>
                  {Array.from({ length: cols }, (_, c) => (
                    <td key={c} style={{ fontWeight: sh.cells[`${String.fromCharCode(65 + c)}${r + 1}`]?.s?.b ? 700 : 400 }}>
                      {displayText(x.wb, comp, x.wb.active, r, c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="xl-bs-pagecount">1 of 1</div>
      </div>
    </div>
  );
}

function ExportPage({ id }: { id: string }) {
  const { ctl } = useSim();
  const xl = ctl.excel;
  return (
    <div className="xl-bs-page">
      <h1>Export</h1>
      <div className="xl-bs-split">
        <div>
          <button className="xl-bs-info" onClick={() => xl.message(id, "Create PDF/XPS", "A PDF is a copy of the sheet that anyone can open but nobody can change by accident. Useful for sending a price list or report to a customer.", undefined, "info")}>
            <span className="xl-bs-info-ico">{XI.exportIco(30)}</span>
            <span>
              <b>Create PDF/XPS Document</b>
              <small>Preserves layout, formatting, fonts and images. Content can&apos;t be easily changed.</small>
            </span>
          </button>
          <button
            className="xl-bs-info"
            data-sim="excel.bs.changeType"
            onClick={() => {
              xl.saveAsDialog(id);
              ctl.set((s) => (s.fileDialog ? { ...s, fileDialog: { ...s.fileDialog, type: "csv" } } : s));
            }}
          >
            <span className="xl-bs-info-ico">{XI.file(30)}</span>
            <span>
              <b>Change File Type</b>
              <small>Save as CSV (comma delimited): plain text that other systems can read.</small>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
