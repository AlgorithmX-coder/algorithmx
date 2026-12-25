"use client";

import type { CSSProperties, ReactNode } from "react";
import { Figure, type FigPart } from "../shell/Figure";
import { CloudGlyph, FileGlyph, FolderGlyph, Ico, OrgGlyph, SharedGlyph, SyncGlyph, ThisPcGlyph } from "../win11/icons";
import { TeamsMark } from "../win11/teams/tmIcons";

/* Module 9 figures: drawn copies of File Explorer in Windows 11, OneDrive
 * and SharePoint in Edge, a team's Shared tab in Teams, Outlook's attach
 * chip and the Share box, light look, with numbered parts named OUTSIDE the
 * picture and arrows to them, a caption naming the real product, and a
 * legend that lights a part on tap (spec section 5). The icons are the
 * practice computer's own, so what the learner reads here is what they
 * click in the Do it. No Microsoft artwork. */

const UI = "'Segoe UI Variable', 'Segoe UI', system-ui, sans-serif";
const C = { text: "#242424", text2: "#424242", text3: "#616161", line: "#e5e5e5", sel: "#cce8ff", blue: "#0f6cbd", sp: "#03787c", warn: "#751d1f", warnBg: "#fde7e9" };
const abs = (x: number, y: number, w: number, h: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: x, top: y, width: w, height: h, boxSizing: "border-box", fontFamily: UI, ...extra });
const row = (extra?: CSSProperties): CSSProperties => ({ display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", ...extra });

export const CAP_EXPLORER = "This is a copy of File Explorer in Windows 11, the program for files and folders on a work PC. At your work it may look slightly different.";

/* ── 1. File Explorer, Documents > Deliveries ──────────────────────── */

const EW = 660;
const EH = 330;
const NAV_W = 150;
const LIST_X = NAV_W + 8;
const LIST_W = EW - LIST_X - 8;
const COLS = "220px 128px 1fr";

function ExplorerPicture({ search = false }: { search?: boolean }) {
  const cmd = (icon: ReactNode, label: string, x: number, w: number) => (
    <span style={abs(x, 44, w, 26, row({ fontSize: 11.5, color: C.text }))}>
      {icon}
      {label}
    </span>
  );
  const nav = (y: number, icon: ReactNode, label: string, on = false, indent = 0) => (
    <span style={abs(6 + indent, y, NAV_W - 12 - indent, 22, row({ fontSize: 11.5, color: C.text, background: on ? "#e3e3e3" : undefined, borderRadius: 4, padding: "0 6px" }))}>
      {icon}
      {label}
    </span>
  );
  const item = (y: number, name: string, date: string, type: string, folder = false) => (
    <div key={name} style={abs(LIST_X, y, LIST_W, 24, { display: "grid", gridTemplateColumns: COLS, alignItems: "center", fontSize: 11.5, color: C.text, padding: "0 6px" })}>
      <span style={row()}>
        {folder ? <FolderGlyph size={16} /> : <FileGlyph name={name} size={16} />}
        {name}
      </span>
      <span style={{ color: C.text3 }}>{date}</span>
      <span style={{ color: C.text3 }}>{type}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, EW, EH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, EW, 36, { background: "#f3f3f3", borderBottom: `1px solid ${C.line}`, borderRadius: "8px 8px 0 0" })} />
      <span style={abs(10, 6, 170, 30, row({ background: "#fff", borderRadius: "6px 6px 0 0", padding: "0 10px", fontSize: 12, color: C.text }))}>
        <FolderGlyph size={14} /> {search ? "Search Results in Deliveries" : "Deliveries"}
      </span>
      {cmd(Ico.newItem(16), "New", 10, 56)}
      <span style={abs(70, 50, 1, 16, { background: "#d6d6d6" })} />
      <span style={abs(78, 44, 150, 26, row({ gap: 12, color: C.text }))}>
        {Ico.cut(16)}
        {Ico.copy(16)}
        {Ico.paste(16)}
        {Ico.rename(16)}
        {Ico.share(16)}
        {Ico.delete(16)}
      </span>
      <span style={abs(236, 50, 1, 16, { background: "#d6d6d6" })} />
      {cmd(Ico.sort(16), "Sort", 244, 56)}
      {cmd(Ico.view(16), "View", 304, 56)}
      <div style={abs(10, 78, 440, 26, row({ border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 11.5, color: C.text, padding: "0 10px" }))}>{"Documents  >  Deliveries"}</div>
      <div style={abs(458, 78, 192, 26, row({ border: `1px solid ${search ? C.blue : "#d1d1d1"}`, borderRadius: 4, fontSize: 11.5, color: search ? C.text : C.text3, padding: "0 10px" }))}>
        {Ico.search(14)}
        {search ? "77812" : "Search Deliveries"}
      </div>
      <div style={abs(0, 112, NAV_W, EH - 112, { borderRight: `1px solid ${C.line}` })} />
      {nav(118, <CloudGlyph size={16} />, "OneDrive - Northfield...")}
      {nav(142, <OrgGlyph size={16} />, "Northfield Supplies")}
      {nav(170, <FolderGlyph size={16} />, "Desktop")}
      {nav(194, <FolderGlyph size={16} />, "Documents", true)}
      {nav(218, <FolderGlyph size={16} />, "Downloads")}
      {nav(246, <ThisPcGlyph size={16} />, "This PC")}
      <div style={abs(LIST_X, 116, LIST_W, 22, { display: "grid", gridTemplateColumns: COLS, fontSize: 11, color: C.text3, padding: "0 6px", borderBottom: "1px solid #eee", alignItems: "center" })}>
        <span>Name</span>
        <span style={row({ gap: 4, color: C.text })}>
          Date modified <span style={{ fontSize: 9 }}>▾</span>
        </span>
        <span>Type</span>
      </div>
      {search ? (
        <>
          {item(142, "Delivery note DN-77812.pdf", "02/12/2026 08:51", "PDF document")}
          <span style={abs(LIST_X + 30, 166, 300, 18, { fontSize: 10.5, color: C.text3 })}>In: Documents &gt; Deliveries &gt; 2026</span>
        </>
      ) : (
        <>
          {item(142, "2025", "04/12/2026 10:02", "File folder", true)}
          {item(166, "2026", "03/12/2026 09:26", "File folder", true)}
          {item(190, "2026-11-27 Delivery report.xlsx", "27/11/2026 17:02", "Excel worksheet")}
          {item(214, "2026-11-26 Letter to Harlow Pa...", "26/11/2026 11:40", "PDF document")}
          {item(238, "2025-12-15 Delivery report.xlsx", "15/12/2025 16:55", "Excel worksheet")}
        </>
      )}
      <div style={abs(0, EH - 24, EW, 24, row({ borderTop: `1px solid ${C.line}`, fontSize: 10.5, color: C.text3, padding: "0 10px" }))}>{search ? "1 item" : "5 items"}</div>
    </>
  );
}
const EXPLORER_PARTS: FigPart[] = [
  { k: "places", n: 1, name: "Navigation pane", what: "Your places: OneDrive, the team's library (Northfield Supplies), Documents and the rest. Click one to go there.", at: [20, 206], side: "left", box: [0, 112, NAV_W, EH - 136] },
  { k: "path", n: 2, name: "Address bar", what: "Where you are: Documents, then Deliveries. Click any step to go back up to it.", at: [12, 91], side: "left", box: [10, 78, 440, 26] },
  { k: "new", n: 3, name: "New", what: "New, then Folder, makes a folder here. Type its name straight away and press Enter.", at: [12, 57], side: "left", box: [10, 44, 56, 26] },
  { k: "edit", n: 4, name: "Cut, Copy, Paste, Rename, Share, Delete", what: "Click a file first, then one of these. Cut and Paste moves it; Copy and Paste makes a second one.", at: [150, 57], side: "top", box: [78, 44, 152, 26] },
  { k: "sort", n: 5, name: "Column headings", what: "Click one to sort by it; click again to turn it round. Date modified, newest first, shows today's work at the top.", at: [640, 127], side: "right", box: [LIST_X, 116, LIST_W, 22] },
  { k: "search", n: 6, name: "Search box", what: "Searches this folder and every folder inside it. Part of a name is enough.", at: [645, 91], side: "right", box: [458, 78, 192, 26] },
  { k: "folder", n: 7, name: "A folder", what: "Drag a file onto it to move the file inside. It lights up when you are over it.", at: [645, 154], side: "right", box: [LIST_X, 142, LIST_W, 48] },
  { k: "file", n: 8, name: "A file", what: "Its name, when it was last saved, and what kind of file it is.", at: [645, 202], side: "right", box: [LIST_X, 190, LIST_W, 72] },
];
export function ExplorerFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={CAP_EXPLORER} width={EW} height={EH} parts={EXPLORER_PARTS} focus={focus} label="File Explorer open on Documents > Deliveries" route="elbow">
      <ExplorerPicture />
    </Figure>
  );
}
const SEARCH_PARTS: FigPart[] = [
  { k: "search", n: 1, name: "What you typed", what: "Part of the name, here the delivery note's number. Capitals do not matter.", at: [560, 91], side: "right", box: [458, 78, 192, 26] },
  { k: "result", n: 2, name: "The file it found", what: "Found inside the 2026 folder, without opening it. Double-click to open it.", at: [LIST_X + 140, 154], side: "right", box: [LIST_X, 142, LIST_W, 44] },
  { k: "tab", n: 3, name: "Search Results", what: "You are looking at results, not the folder. Clear the search box to see the folder again.", at: [90, 20], side: "top", box: [10, 6, 170, 30] },
];
export function SearchFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption={CAP_EXPLORER} width={EW} height={EH} parts={SEARCH_PARTS} focus={focus} label="Search in File Explorer" route="elbow">
      <ExplorerPicture search />
    </Figure>
  );
}

/* ── 2. a file name, part by part ──────────────────────────────────── */

const NW = 620;
const NH = 230;
function NamePicture() {
  const seg = (x: number, w: number, t: string, bg: string) => (
    <span style={abs(x, 70, w, 40, { display: "grid", placeItems: "center", fontSize: 19, color: C.text, background: bg, borderRadius: 4, fontFamily: UI, whiteSpace: "pre" })}>{t}</span>
  );
  const line = (y: number, name: string, ok: boolean) => (
    <div style={abs(40, y, 540, 24, row({ fontSize: 12, color: C.text }))}>
      <FileGlyph name={name} size={16} />
      <span style={{ flex: 1 }}>{name}</span>
      <span style={{ fontSize: 11, fontWeight: 600, color: ok ? "#0e6b2f" : C.warn }}>{ok ? "Easy to find" : "Hard to find"}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, NW, NH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      <span style={abs(40, 26, 400, 20, { fontSize: 12, color: C.text3 })}>The house name, as File Explorer shows it</span>
      <span style={abs(40, 78, 24, 24, { display: "grid", placeItems: "center" })}>
        <FileGlyph name="x.pdf" size={24} />
      </span>
      {seg(72, 118, "2026-12-02", "#e7f1fb")}
      {seg(192, 14, " ", "#f3f3f3")}
      {seg(208, 300, "Purchase order PO 3312", "#eef7ea")}
      {seg(510, 56, ".pdf", "#f6efe2")}
      {line(140, "scan002.pdf", false)}
      {line(166, "Kent order FINAL v2.xlsx", false)}
      {line(192, "12-02-2026 Purchase order.pdf", false)}
    </>
  );
}
const NAME_PARTS: FigPart[] = [
  { k: "date", n: 1, name: "The date, year first", what: "The date on the paper, as year-month-day with dashes. Year first lists every file in date order by itself.", at: [130, 70], side: "top", box: [72, 70, 118, 40] },
  { k: "space", n: 2, name: "One space", what: "Between the date and the words.", at: [199, 110], side: "bottom", box: [190, 70, 18, 40] },
  { k: "words", n: 3, name: "What it is", what: "A few plain words someone would search for. No FINAL, no v2, no initials.", at: [358, 70], side: "top", box: [208, 70, 300, 40] },
  { k: "ext", n: 4, name: "The ending", what: ".pdf, .xlsx, .docx: what kind of file it is. File Explorer keeps it when you rename.", at: [566, 90], side: "right", box: [510, 70, 56, 40] },
  { k: "bad", n: 5, name: "Names nobody can find", what: "No date, a date month first, or words like FINAL and v2 that say nothing about what is inside.", at: [40, 178], side: "left", box: [36, 138, 548, 80] },
];
export function NameFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="A file name in File Explorer in Windows 11, split into its parts." width={NW} height={NH} parts={NAME_PARTS} focus={focus} label="A file name, part by part" route="elbow">
      <NamePicture />
    </Figure>
  );
}

/* ── 3. the three places ───────────────────────────────────────────── */

const PW = 660;
const PH = 300;
function PlacesPicture() {
  const nav = (y: number, icon: ReactNode, label: string, on = false, indent = 0) => (
    <span style={abs(6 + indent, y, 196 - indent, 22, row({ fontSize: 11.5, color: C.text, background: on ? "#e3e3e3" : undefined, borderRadius: 4, padding: "0 6px" }))}>
      {icon}
      {label}
    </span>
  );
  const item = (y: number, name: string, status: ReactNode, by: string) => (
    <div style={abs(216, y, 436, 24, { display: "grid", gridTemplateColumns: "220px 70px 1fr", alignItems: "center", fontSize: 11.5, color: C.text, padding: "0 6px" })}>
      <span style={row()}>
        <FileGlyph name={name} size={16} />
        {name}
      </span>
      <span style={row({ gap: 4 })}>{status}</span>
      <span style={{ color: C.text3 }}>{by}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, PW, PH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, PW, 34, row({ background: "#f3f3f3", borderBottom: `1px solid ${C.line}`, borderRadius: "8px 8px 0 0", fontSize: 12, color: C.text, padding: "0 12px" }))}>
        <FolderGlyph size={14} /> Stock
      </div>
      <div style={abs(10, 42, 640, 26, row({ border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 11.5, color: C.text, padding: "0 10px" }))}>{"Northfield Supplies  >  Operations Team - Documents  >  Stock"}</div>
      <div style={abs(0, 76, 208, PH - 76, { borderRight: `1px solid ${C.line}` })} />
      {nav(84, <CloudGlyph size={16} />, "OneDrive - Northfield Supplies")}
      {nav(108, <FolderGlyph size={16} />, "Drafts", false, 18)}
      {nav(136, <OrgGlyph size={16} />, "Northfield Supplies")}
      {nav(160, <FolderGlyph size={16} />, "Operations Team - Documents", false, 18)}
      {nav(184, <FolderGlyph size={16} />, "Stock", true, 36)}
      {nav(216, <ThisPcGlyph size={16} />, "This PC")}
      {nav(240, <FolderGlyph size={16} />, "Documents", false, 18)}
      <div style={abs(216, 80, 436, 22, { display: "grid", gridTemplateColumns: "220px 70px 1fr", fontSize: 11, color: C.text3, padding: "0 6px", borderBottom: "1px solid #eee", alignItems: "center" })}>
        <span>Name</span>
        <span>Status</span>
        <span>Modified by</span>
      </div>
      {item(106, "Stock December.xlsx", <><SyncGlyph state="local" /><SharedGlyph /></>, "Sarah Patel")}
      {item(130, "2026-12-03 Harlow stock.pdf", <SyncGlyph state="online" />, "Jordan Miles")}
      {item(154, "Bay plan.pdf", <SyncGlyph state="always" />, "Daniel Okafor")}
    </>
  );
}
const PLACES_PARTS: FigPart[] = [
  { k: "onedrive", n: 1, name: "OneDrive - Northfield Supplies", what: "Your own work files, kept safe online. Nobody else can open them until you share them.", at: [24, 95], side: "left", box: [6, 84, 196, 46] },
  { k: "library", n: 2, name: "Northfield Supplies", what: "The team's SharePoint library, synced to this PC. A file put here is on the team site for everyone in the team.", at: [24, 147], side: "left", box: [6, 136, 196, 70] },
  { k: "pc", n: 3, name: "This PC", what: "Only on this computer. Nobody else can open it, and if the PC breaks it is gone.", at: [24, 239], side: "left", box: [6, 216, 196, 46] },
  { k: "local", n: 4, name: "Green tick", what: "On this PC and online, up to date.", at: [229, 118], side: "bottom", box: [222, 106, 70, 24] },
  { k: "online", n: 5, name: "Cloud", what: "Online only: it downloads when you open it, so you need the internet.", at: [229, 142], side: "bottom", box: [222, 130, 70, 24] },
  { k: "always", n: 6, name: "Solid green tick", what: "Always kept on this PC, even with no internet. Right-click, Always keep on this device.", at: [229, 166], side: "bottom", box: [222, 154, 70, 24] },
  { k: "shared", n: 7, name: "Shared", what: "Shared with people by name. Right-click, Share, to see who.", at: [455, 118], side: "top", box: [444, 106, 30, 24] },
];
export function PlacesFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of File Explorer in Windows 11 with OneDrive and a team's SharePoint library synced to it." width={PW} height={PH} parts={PLACES_PARTS} focus={focus} label="Your OneDrive, the team's library and this PC" route="elbow">
      <PlacesPicture />
    </Figure>
  );
}

/* ── 3b. a team's Shared tab in Teams ──────────────────────────────── */

const TW = 640;
const TH = 270;
function TeamsPicture() {
  const file = (y: number, name: string, by: string) => (
    <div style={abs(190, y, 440, 24, { display: "grid", gridTemplateColumns: "240px 1fr", alignItems: "center", fontSize: 11.5, color: C.text, padding: "0 8px" })}>
      <span style={row()}>
        <FileGlyph name={name} size={16} />
        {name}
      </span>
      <span style={{ color: C.text3 }}>{by}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, TW, TH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, overflow: "hidden" })} />
      <div style={abs(0, 0, TW, 34, row({ background: "#ebebeb", borderRadius: "8px 8px 0 0", fontSize: 12, color: C.text, padding: "0 12px" }))}>
        <TeamsMark size={16} /> Microsoft Teams
      </div>
      <div style={abs(0, 34, 180, TH - 34, { background: "#f5f5f5", borderRight: `1px solid ${C.line}` })} />
      <span style={abs(10, 44, 160, 24, row({ fontSize: 12, fontWeight: 600, color: C.text }))}>
        <span style={{ width: 20, height: 20, borderRadius: 4, background: "#5b8f2a", color: "#fff", fontSize: 9, fontWeight: 700, display: "grid", placeItems: "center" }}>OT</span>
        Operations Team
      </span>
      {["General", "Deliveries", "Stock"].map((c, i) => (
        <span key={c} style={abs(34, 74 + i * 24, 140, 22, row({ fontSize: 11.5, color: C.text, background: c === "Stock" ? "#e1e1e1" : undefined, borderRadius: 4, padding: "0 6px", fontWeight: c === "Stock" ? 600 : 400 }))}>
          {c}
        </span>
      ))}
      <span style={abs(190, 44, 200, 24, { fontSize: 14, fontWeight: 600, color: C.text })}>Stock</span>
      <span style={abs(190, 72, 60, 22, { fontSize: 12, color: C.text3 })}>Posts</span>
      <span style={abs(244, 72, 60, 22, { fontSize: 12, color: C.text, fontWeight: 600, borderBottom: "2px solid #5b5fc7" })}>Shared</span>
      <span style={abs(450, 102, 180, 24, row({ fontSize: 11, color: C.text2, justifyContent: "flex-end" }))}>
        <OrgGlyph size={14} /> Open in SharePoint
      </span>
      <div style={abs(190, 130, 440, 22, { display: "grid", gridTemplateColumns: "240px 1fr", fontSize: 11, color: C.text3, padding: "0 8px", borderBottom: "1px solid #eee", alignItems: "center" })}>
        <span>Name</span>
        <span>Modified by</span>
      </div>
      {file(156, "Stock December.xlsx", "Sarah Patel")}
      {file(180, "2026-12-03 Harlow stock.pdf", "Jordan Miles")}
    </>
  );
}
const TEAMS_PARTS: FigPart[] = [
  { k: "team", n: 1, name: "The team", what: "Operations Team: the same team as the SharePoint site.", at: [20, 56], side: "left", box: [6, 44, 170, 24] },
  { k: "channel", n: 2, name: "A channel", what: "Each channel has its own folder in the team's library: Stock here.", at: [40, 133], side: "left", box: [30, 122, 146, 24] },
  { k: "shared", n: 3, name: "Shared tab", what: "The files in that channel's folder. The very same files as on the team site and in File Explorer, not copies.", at: [274, 72], side: "top", box: [244, 72, 60, 22] },
  { k: "file", n: 4, name: "The team's file", what: "Click to open it. Everyone who opens it from here, the site or File Explorer is in the one file.", at: [300, 168], side: "bottom", box: [190, 156, 440, 24] },
  { k: "sp", n: 5, name: "Open in SharePoint", what: "Opens the same folder on the team site in Edge, with Version history and Manage access.", at: [560, 114], side: "right", box: [450, 102, 180, 24] },
];
export function TeamsFilesFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Microsoft Teams with a channel's Shared tab open. At your work the tab may be called Files." width={TW} height={TH} parts={TEAMS_PARTS} focus={focus} label="A team's files in Teams" route="elbow">
      <TeamsPicture />
    </Figure>
  );
}

/* ── 3c. Version history on SharePoint ─────────────────────────────── */

const VW = 600;
const VH = 250;
function VersionsPicture() {
  const ver = (y: number, no: string, when: string, by: string, menu = false) => (
    <div style={abs(20, y, 560, 30, { display: "grid", gridTemplateColumns: "70px 200px 1fr 30px", alignItems: "center", fontSize: 11.5, color: C.text, padding: "0 10px", borderBottom: "1px solid #f0f0f0", background: menu ? "#f5f5f5" : undefined })}>
      <span>{no}</span>
      <span>{when}</span>
      <span>{by}</span>
      <span style={{ color: C.text2 }}>{Ico.more(14)}</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, VW, VH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, boxShadow: "0 6px 18px rgba(0,0,0,.12)" })} />
      <span style={abs(20, 14, 400, 26, { fontSize: 15, fontWeight: 600, color: C.text })}>Version history</span>
      <span style={abs(20, 40, 400, 20, { fontSize: 11.5, color: C.text3 })}>Price list.xlsx</span>
      <div style={abs(20, 66, 560, 22, { display: "grid", gridTemplateColumns: "70px 200px 1fr 30px", fontSize: 11, color: C.text3, padding: "0 10px", borderBottom: "1px solid #e5e5e5", alignItems: "center" })}>
        <span>No.</span>
        <span>Modified</span>
        <span>Modified By</span>
        <span />
      </div>
      {ver(90, "3.0", "Today 09:02", "Daniel Okafor")}
      {ver(120, "2.0", "Yesterday 16:05", "Priya Shah", true)}
      {ver(150, "1.0", "02/11/2026 10:30", "Priya Shah")}
      <div style={abs(420, 146, 150, 62, { background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6, boxShadow: "0 4px 12px rgba(0,0,0,.14)", fontSize: 11.5, color: C.text, padding: "4px 0" })}>
        <div style={{ padding: "5px 12px" }}>View</div>
        <div style={{ padding: "5px 12px", background: "#f0f0f0" }}>Restore</div>
      </div>
    </>
  );
}
const VERSION_PARTS: FigPart[] = [
  { k: "current", n: 1, name: "The current version", what: "What everyone opens now, with when and who saved it.", at: [40, 105], side: "left", box: [20, 90, 560, 30] },
  { k: "older", n: 2, name: "An earlier version", what: "Every save is kept. Check the time and the name to find the one you want.", at: [40, 135], side: "left", box: [20, 120, 560, 30] },
  { k: "more", n: 3, name: "...", what: "Its menu: View to read it first, Restore to make it the current one.", at: [554, 135], side: "right", box: [540, 120, 40, 30] },
  { k: "restore", n: 4, name: "Restore", what: "Brings it back as a new current version. The one it replaces stays in the list, in case.", at: [480, 193], side: "bottom", box: [420, 182, 150, 22] },
];
export function VersionsFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of Version history in SharePoint, opened from the team's library in Edge. OneDrive has the same." width={VW} height={VH} parts={VERSION_PARTS} focus={focus} label="Version history" route="elbow">
      <VersionsPicture />
    </Figure>
  );
}

/* ── 4. a link or a copy in Outlook ────────────────────────────────── */

const OW = 640;
const OH = 250;
function LinkPicture() {
  const chip = (x: number, y: number, name: string, sub: string, cloud: boolean) => (
    <div style={abs(x, y, 250, 44, row({ border: "1px solid #d1d1d1", borderRadius: 4, padding: "0 10px", gap: 8, background: "#fff" }))}>
      <span style={{ position: "relative", display: "grid" }}>
        <FileGlyph name={name} size={24} />
        {cloud && (
          <span style={{ position: "absolute", right: -6, bottom: -4 }}>
            <CloudGlyph size={14} />
          </span>
        )}
      </span>
      <span style={{ display: "grid", flex: 1, minWidth: 0 }}>
        <span style={{ fontSize: 11.5, color: C.text, overflow: "hidden", textOverflow: "ellipsis" }}>{name}</span>
        <span style={{ fontSize: 10.5, color: C.text3 }}>{sub}</span>
      </span>
      <span style={{ fontSize: 10, color: C.text2 }}>▾</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, OW, OH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8 })} />
      <span style={abs(20, 16, 60, 22, { fontSize: 12, color: C.text3 })}>To</span>
      <span style={abs(70, 14, 260, 24, row({ fontSize: 12, color: C.text, background: "#eef3fa", borderRadius: 12, padding: "0 10px", width: "fit-content" }))}>Priya Shah</span>
      <span style={abs(20, 46, 600, 22, { fontSize: 12, color: C.text, borderBottom: `1px solid ${C.line}` })}>RE: Stock sheet for December</span>
      {chip(20, 82, "Stock December.xlsx", "Recipients can edit", true)}
      {chip(290, 82, "2026-12-03 Harlow stock.pdf", "86 KB", false)}
      {/* four 24px rows, so the box holds every item down to Copy link */}
      <div style={abs(20, 136, 250, 106, { background: "#fff", border: "1px solid #d1d1d1", borderRadius: 6, boxShadow: "0 4px 12px rgba(0,0,0,.12)", fontSize: 11.5, lineHeight: "16px", color: C.text, padding: "4px 0" })}>
        <div style={{ padding: "4px 12px" }}>Preview</div>
        <div style={{ padding: "4px 12px", background: "#f0f0f0" }}>Manage access</div>
        <div style={{ padding: "4px 12px" }}>Attach as a copy</div>
        <div style={{ padding: "4px 12px" }}>Copy link</div>
      </div>
      <div style={abs(290, 140, 330, 52, { background: C.warnBg, color: C.warn, borderRadius: 4, fontSize: 11, padding: "6px 10px", lineHeight: 1.35 })}>Tom Hale can&apos;t open 2026-12-03 Harlow stock.pdf. The link only works for people in Northfield Supplies.</div>
    </>
  );
}
const LINK_PARTS: FigPart[] = [
  { k: "link", n: 1, name: "A link", what: "The cloud on the icon means a link to the one file in OneDrive or the team's library. Changes go into that file.", at: [36, 104], side: "left", box: [20, 82, 250, 44] },
  /* in from the left along the gap under the chip, so the line crosses no words */
  { k: "who", n: 2, name: "Who it works for", what: "Under the name: Recipients can edit, or can view, or anyone in the organisation. Read it before you press Send.", at: [110, 122], side: "left", box: [58, 104, 150, 18], via: [[110, 131]] },
  { k: "menu", n: 3, name: "The chip's menu", what: "Manage access changes who it works for; Attach as a copy sends the file itself instead.", at: [20, 189], side: "left", box: [20, 136, 250, 106] },
  { k: "copy", n: 4, name: "A copy", what: "No cloud, and a size: the file itself goes. Theirs to keep, and it never changes when ours does.", at: [600, 104], side: "right", box: [290, 82, 250, 44] },
  { k: "tip", n: 5, name: "The red warning", what: "Someone outside Northfield cannot open our links. Attach a copy for them instead.", at: [620, 166], side: "right", box: [290, 140, 330, 52] },
];
export function LinkFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of a reply in the new Outlook for Windows, with one file attached as a link and one as a copy." width={OW} height={OH} parts={LINK_PARTS} focus={focus} label="A link or a copy in Outlook" route="elbow">
      <LinkPicture />
    </Figure>
  );
}

/* ── 5. the Share box and Manage access ────────────────────────────── */

const SW = 640;
const SH = 290;
function SharePicture() {
  const person = (y: number, name: string, role: string, note?: string) => (
    <div style={abs(350, y, 270, 30, row({ fontSize: 11.5, color: C.text, justifyContent: "space-between" }))}>
      <span style={row({ gap: 8 })}>
        <span style={{ width: 22, height: 22, borderRadius: 11, background: "#d6e4f5", color: "#1f4e79", fontSize: 9, fontWeight: 700, display: "grid", placeItems: "center" }}>{name.split(" ").map((w) => w[0]).join("")}</span>
        <span style={{ display: "grid" }}>
          <span>{name}</span>
          {note && <span style={{ fontSize: 10, color: C.text3 }}>{note}</span>}
        </span>
      </span>
      <span style={{ color: C.text2 }}>{role} ▾</span>
    </div>
  );
  return (
    <>
      <div style={abs(0, 0, 320, SH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, boxShadow: "0 6px 18px rgba(0,0,0,.12)" })} />
      <span style={abs(16, 14, 240, 22, { fontSize: 14, fontWeight: 600, color: C.text })}>Share &quot;2026-12-07 Warehouse rota&quot;</span>
      <span style={abs(286, 14, 20, 22, { color: C.text2 })}>{Ico.more(14)}</span>
      <div style={abs(16, 48, 288, 34, row({ border: `1px solid ${C.blue}`, borderRadius: 4, padding: "0 8px", gap: 6, fontSize: 11.5, color: C.text }))}>
        <span style={{ background: "#eef3fa", borderRadius: 10, padding: "1px 8px" }}>Emma Clarke</span>
        <span style={{ background: "#eef3fa", borderRadius: 10, padding: "1px 8px" }}>Tom Reid</span>
      </div>
      <span style={abs(16, 88, 120, 22, row({ fontSize: 11.5, color: C.text }))}>Can view ▾</span>
      <div style={abs(16, 116, 288, 44, { border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 11.5, color: C.text3, padding: "6px 8px" })}>Add a message</div>
      <span style={abs(224, 168, 80, 28, { display: "grid", placeItems: "center", background: C.blue, color: "#fff", borderRadius: 4, fontSize: 12, fontWeight: 600 })}>Send</span>
      <div style={abs(0, 206, 320, 1, { background: C.line })} />
      <span style={abs(16, 216, 200, 20, { fontSize: 11.5, fontWeight: 600, color: C.text })}>Copy link</span>
      <span style={abs(16, 238, 288, 36, { fontSize: 11, color: C.text3, lineHeight: 1.35 })}>People in Northfield Supplies with the link can edit</span>

      <div style={abs(336, 0, 304, SH, { background: "#fff", border: "1px solid #c9c9c9", borderRadius: 8, boxShadow: "0 6px 18px rgba(0,0,0,.12)" })} />
      <span style={abs(350, 14, 240, 22, { fontSize: 14, fontWeight: 600, color: C.text })}>Manage access</span>
      <span style={abs(350, 44, 120, 20, { fontSize: 11, fontWeight: 600, color: C.text3 })}>People</span>
      {person(66, "Priya Shah", "Can edit")}
      {person(98, "Tom Reid", "Can view")}
      {person(130, "Kai Morgan", "Can edit", "No longer works with us")}
      <span style={abs(350, 172, 200, 20, { fontSize: 11, fontWeight: 600, color: C.text3 })}>Links</span>
      <div style={abs(350, 194, 270, 34, row({ fontSize: 11, color: C.text, justifyContent: "space-between" }))}>
        <span style={row({ gap: 8 })}>
          <OrgGlyph size={18} />
          People in Northfield Supplies
        </span>
        <span style={{ color: C.text2 }}>{Ico.more(14)}</span>
      </div>
      <span style={abs(350, 246, 120, 26, { display: "grid", placeItems: "center", border: "1px solid #d1d1d1", borderRadius: 4, fontSize: 11.5, color: C.text })}>Stop sharing</span>
    </>
  );
}
const SHARE_PARTS: FigPart[] = [
  { k: "people", n: 1, name: "Add a name, group, or email", what: "Type a name and pick the person from the list. Check the job under the name: two people can share a first name.", at: [80, 65], side: "left", box: [16, 48, 288, 34] },
  { k: "role", n: 2, name: "Can edit or Can view", what: "Give the least they need. Reading only? Can view.", at: [50, 99], side: "left", box: [16, 88, 120, 22] },
  { k: "send", n: 3, name: "Send", what: "Gives exactly those people access, and emails them a link.", at: [264, 182], side: "bottom", box: [224, 168, 80, 28] },
  { k: "link", n: 4, name: "Copy link", what: "Read who the link works for before you copy it. People in Northfield Supplies lets in the whole company.", at: [120, 256], side: "bottom", box: [16, 216, 288, 58] },
  { k: "access", n: 5, name: "Manage access", what: "On the ... menu at the top. Everyone who can open the file, and every link.", at: [420, 25], side: "top", box: [350, 14, 240, 22] },
  { k: "person", n: 6, name: "A person's role", what: "Change it, or choose Remove access when someone leaves. Only they lose it.", at: [590, 145], side: "right", box: [350, 130, 270, 30] },
  { k: "wide", n: 7, name: "A link for everyone", what: "Its ... menu has Delete link. Then the link stops working for everyone who has it.", at: [610, 211], side: "right", box: [350, 194, 270, 34] },
  { k: "stop", n: 8, name: "Stop sharing", what: "Takes everyone off at once, the people who still need it too. Rarely what you want.", at: [410, 272], side: "bottom", box: [350, 246, 120, 26] },
];
export function ShareFigure({ focus }: { focus?: string[] }) {
  return (
    <Figure caption="This is a copy of the Share box and Manage access in Microsoft 365, the same from File Explorer, OneDrive, SharePoint, Word and Excel." width={SW} height={SH} parts={SHARE_PARTS} focus={focus} label="The Share box and Manage access" route="elbow">
      <SharePicture />
    </Figure>
  );
}
