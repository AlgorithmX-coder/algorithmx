"use client";

/* OneDrive and a SharePoint document library on the web, in Edge. Built
 * against Microsoft's own screenshots of the 2025 pages: SharePoint's
 * "+ New", "Upload", "Edit in grid view", "Share", "Copy link", "Sync" and
 * "Add shortcut to OneDrive" command bar over Name, Modified and Modified By;
 * OneDrive's "My files" with Name, Modified, File size and Sharing. The
 * files are the same nodes File Explorer and Teams show (cloud.ts), so a
 * change here is a change everywhere. */

import "./web.css";
import { useEffect, useRef, type ReactNode } from "react";
import { useSim } from "../ctx";
import { LIB_PATH, LIB_URL, LIBRARY, OD_URL, ONEDRIVE_ROOT, ORG_NAME, SITE_NAME, pathForUrl, webUrlFor } from "../cloud";
import { childrenOf, findByPath, formatSize, getNode, isInBin, pathOf, sortNodes, type FsNode } from "../fs";
import { NodeGlyph } from "../icons";
import { sharedWords } from "../ShareBox";
import type { EdgeTab } from "./state";

const G = {
  waffle: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      {[2.5, 8, 13.5].flatMap((x) => [2.5, 8, 13.5].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="currentColor" />))}
    </svg>
  ),
  search: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
  plus: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 2.5v11M2.5 8h11" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  up: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 13V3M4 7l4-4 4 4M2.5 14h11" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  grid: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <rect x="2" y="2.5" width="12" height="11" rx="1" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M2 6.2h12M2 9.8h12M6 2.5v11" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  share: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M9.5 3H13v3.5M13 3 7.5 8.5M11.5 9.5V13H3V4.5h3.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  link: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M6.5 9.5l3-3M7 4.6l1.2-1.2a2.8 2.8 0 014 4L11 8.6M9 11.4l-1.2 1.2a2.8 2.8 0 01-4-4L5 7.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  ),
  sync: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3.2 7.2A4.9 4.9 0 0 1 12 5.1M12.8 8.8A4.9 4.9 0 0 1 4 10.9M12.4 2.6v2.8H9.6M3.6 13.4v-2.8h2.8" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  shortcut: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M4.6 12.5h7.2a2.8 2.8 0 0 0 .5-5.6 4 4 0 0 0-7.4-1A3.3 3.3 0 0 0 4.6 12.5z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d="M8 6.5v4M6 8.5h4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  ),
  open: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3 3.5h4M3 3.5v9h9v-4M9 3h4v4M13 3 7.5 8.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  download: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bin: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  history: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M2.8 8a5.2 5.2 0 1 0 1.5-3.7M2.5 2.5v2.8h2.8M8 5v3.2l2.2 1.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  people: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="6" cy="5.5" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M2 13c.3-2.2 1.9-3.4 4-3.4s3.7 1.2 4 3.4" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="11" cy="6" r="1.8" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M11 9.6c1.6 0 2.8 1 3 2.8" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  ),
  dots: (n = 14) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <circle cx="3.5" cy="8" r="1.1" fill="currentColor" />
      <circle cx="8" cy="8" r="1.1" fill="currentColor" />
      <circle cx="12.5" cy="8" r="1.1" fill="currentColor" />
    </svg>
  ),
  chev: (n = 10) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  x: (n = 10) => (
    <svg width={n} height={n} viewBox="0 0 10 10" aria-hidden>
      <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  ),
  tick: (n = 12) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="m3.5 8.5 3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  home: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M2.5 7.2 8 2.8l5.5 4.4V13.5h-3.7V9.6H6.2v3.9H2.5z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
  folder: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="M1.8 4.2c0-.7.5-1.2 1.2-1.2h3.2l1.5 1.5H13c.7 0 1.2.5 1.2 1.2v6.6c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2z" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  star: (n = 16) => (
    <svg width={n} height={n} viewBox="0 0 16 16" aria-hidden>
      <path d="m8 2 1.8 3.8 4.2.5-3.1 2.9.8 4.1L8 11.3l-3.7 2 .8-4.1L2 6.3l4.2-.5z" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
};

/** OneDrive's cloud and SharePoint's tile, drawn plain (not the brand artwork). */
const OdMark = ({ n = 20 }: { n?: number }) => (
  <svg width={n} height={n} viewBox="0 0 48 48" aria-hidden>
    <path d="M14 38h22.5a8.5 8.5 0 0 0 1.6-16.8A12 12 0 0 0 15.4 18 10 10 0 0 0 14 38z" fill="#0F6CBD" />
  </svg>
);
const SpMark = ({ n = 20 }: { n?: number }) => (
  <svg width={n} height={n} viewBox="0 0 48 48" aria-hidden>
    <circle cx="20" cy="18" r="13" fill="#036C70" />
    <circle cx="32" cy="29" r="10" fill="#1A9BA1" />
    <rect x="6" y="14" width="22" height="22" rx="3" fill="#03787C" />
    <text x="17" y="31" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
      S
    </text>
  </svg>
);

/** "A few seconds ago", "Yesterday at 14:32", "28 November": the way the web lists times. */
export function webWhen(ms: number, now: number): string {
  const d = new Date(ms);
  const n = new Date(now);
  const mins = Math.round((now - ms) / 60_000);
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  if (mins < 1) return "A few seconds ago";
  if (mins < 60) return `${mins} minute${mins === 1 ? "" : "s"} ago`;
  const sameDay = d.toDateString() === n.toDateString();
  if (sameDay) return `${Math.round(mins / 60)} hour${Math.round(mins / 60) === 1 ? "" : "s"} ago`;
  const y = new Date(n);
  y.setDate(n.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return `Yesterday at ${hm}`;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(d.getFullYear() !== n.getFullYear() ? { year: "numeric" } : {}) });
}

type Note = (title: string, body: string) => void;

export function CloudPage({ id, tab, url }: { id: string; tab: EdgeTab; url: string }) {
  const { ctl, s, clock } = useSim();
  const ed = ctl.edge;
  const path = pathForUrl(url) ?? "";
  const od = path.split("/")[0] === ONEDRIVE_ROOT;
  const hit = findByPath(s.fs, path);
  const folder = hit && !isInBin(s.fs, hit.id) ? (hit.kind === "folder" ? hit : getNode(s.fs, hit.parent)) : undefined;
  const web = tab.web ?? { sel: null, menu: null, naming: null };
  const sel = web.sel ?? (hit && hit.kind === "file" && !tab.web ? hit.id : null);
  const selNode = sel ? getNode(s.fs, sel) : undefined;
  const note: Note = (title, body) => ctl.dialog({ title, icon: "info", body, buttons: [{ id: "ok", label: "OK", primary: true }] });

  if (!folder)
    return (
      <Chrome od={od} id={id} note={note}>
        <div className="wb-missing" data-sim="web.missing">
          <h1>This item might not exist or is no longer available</h1>
          <p>It may have been moved or deleted, or you may not have permission to see it. Ask the person who shared it with you.</p>
        </div>
      </Chrome>
    );

  const fpath = pathOf(s.fs, folder.id);
  const rootPath = od ? ONEDRIVE_ROOT : LIB_PATH;
  const crumbs = fpath
    .slice(rootPath.length)
    .split("/")
    .filter(Boolean)
    .map((name, i, all) => ({ name, path: [rootPath, ...all.slice(0, i + 1)].join("/") }));
  const items = sortNodes(childrenOf(s.fs, folder.id), "name");
  const go = (p: string) => {
    const n = findByPath(s.fs, p);
    const u = n ? webUrlFor(s.fs, n.id) : null;
    if (u) ed.navigate(id, u);
  };
  const open = (n: FsNode) => (n.kind === "folder" ? go(pathOf(s.fs, n.id)) : ctl.openItem(n.id));
  const menu = (m: string | null) => ed.webMenu(id, m);
  const rowMenu = (n: FsNode): { id: string; label: string; icon: ReactNode; run: () => void }[] => [
    { id: "open", label: n.kind === "folder" ? "Open" : "Open in app", icon: G.open(), run: () => open(n) },
    ...(n.kind === "file" ? [{ id: "openWeb", label: "Open in browser", icon: G.open(), run: () => note("Open in browser", `${n.name} would open in ${n.name.endsWith(".xlsx") ? "Excel" : "Word"} for the web, inside this tab. On this practice computer it opens in the desktop app, which saves to the same file.`) }] : []),
    { id: "share", label: "Share", icon: G.share(), run: () => ctl.cloud.openShare(n.id, "edge") },
    { id: "copyLink", label: "Copy link", icon: G.link(), run: () => copyLink(n) },
    { id: "access", label: "Manage access", icon: G.people(), run: () => manage(n) },
    { id: "download", label: "Download", icon: G.download(), run: () => note("Download", `Download saves a copy of ${n.name} in your Downloads folder. A downloaded copy is yours alone: changes to it do not reach the shared file.`) },
    { id: "delete", label: "Delete", icon: G.bin(), run: () => ed.webDelete(id, n.id) },
    ...(n.kind === "file" ? [{ id: "versions", label: "Version history", icon: G.history(), run: () => ctl.cloud.openVersions(n.id, "edge") }] : []),
  ];
  const copyLink = (n: FsNode) => {
    ctl.cloud.openShare(n.id, "edge");
    ctl.cloud.copyLink();
  };
  const manage = (n: FsNode) => {
    ctl.cloud.openShare(n.id, "edge");
    ctl.cloud.openAccess();
  };

  return (
    <Chrome od={od} id={id} note={note} here={od ? "files" : "docs"}>
      <div className="wb-cmd" data-sim="web.cmdbar">
        {selNode ? (
          <>
            <CmdBtn sim="web.cmd.open" icon={G.open()} label="Open" onClick={() => open(selNode)} />
            <CmdBtn sim="web.cmd.share" icon={G.share()} label="Share" onClick={() => ctl.cloud.openShare(selNode.id, "edge")} />
            <CmdBtn sim="web.cmd.copyLink" icon={G.link()} label="Copy link" onClick={() => copyLink(selNode)} />
            <CmdBtn sim="web.cmd.access" icon={G.people()} label="Manage access" onClick={() => manage(selNode)} />
            <CmdBtn sim="web.cmd.download" icon={G.download()} label="Download" onClick={() => rowMenu(selNode).find((x) => x.id === "download")?.run()} />
            <CmdBtn sim="web.cmd.delete" icon={G.bin()} label="Delete" onClick={() => ed.webDelete(id, selNode.id)} />
            {selNode.kind === "file" && <CmdBtn sim="web.cmd.versions" icon={G.history()} label="Version history" onClick={() => ctl.cloud.openVersions(selNode.id, "edge")} />}
            <span className="wb-cmd-gap" />
            <button className="wb-selcount" data-sim="web.cmd.clear" onClick={() => ed.webSelect(id, null)}>
              {G.x(9)} 1 selected
            </button>
          </>
        ) : (
          <>
            <span className="wb-dd">
              <CmdBtn sim="web.cmd.new" icon={G.plus()} label="New" primary={od} chev onClick={() => menu("new")} />
              {web.menu === "new" && (
                <Menu
                  onClose={() => menu(null)}
                  items={[
                    { id: "new.folder", label: "Folder", icon: G.folder(), run: () => ed.webNaming(id, "") },
                    { id: "new.word", label: "Word document", icon: <NodeGlyph node={{ kind: "file", name: "a.docx" }} size={16} />, run: () => note("Word document", "This makes a new, blank Word document here and opens it in Word for the web. On this practice computer, start new documents in Word and save them into this folder.") },
                    { id: "new.excel", label: "Excel workbook", icon: <NodeGlyph node={{ kind: "file", name: "a.xlsx" }} size={16} />, run: () => note("Excel workbook", "This makes a new, blank workbook here and opens it in Excel for the web. On this practice computer, start new workbooks in Excel and save them into this folder.") },
                  ]}
                />
              )}
            </span>
            <span className="wb-dd">
              <CmdBtn sim="web.cmd.upload" icon={G.up()} label="Upload" chev onClick={() => menu("upload")} />
              {web.menu === "upload" && (
                <Menu
                  onClose={() => menu(null)}
                  items={[
                    { id: "upload.files", label: "Files", icon: <NodeGlyph node={{ kind: "file", name: "a.txt" }} size={16} />, run: () => ed.webUpload(id) },
                    { id: "upload.folder", label: "Folder", icon: G.folder(), run: () => note("Upload a folder", "Upload a folder sends a whole folder up from this PC, with everything in it. Upload files one at a time for this practice.") },
                  ]}
                />
              )}
            </span>
            {!od && <CmdBtn sim="web.cmd.grid" icon={G.grid()} label="Edit in grid view" onClick={() => note("Edit in grid view", "Grid view turns the list into a table you can type into, to change names or details of many files at once.")} />}
            {!od && <CmdBtn sim="web.cmd.sync" icon={G.sync()} label="Sync" onClick={() => note("Sync", `Sync puts this library in File Explorer on your PC, under ${ORG_NAME}. It is already synced on this computer: look for ${ORG_NAME} in File Explorer's left-hand list.`)} />}
            {!od && <CmdBtn sim="web.cmd.shortcut" icon={G.shortcut()} label="Add shortcut to OneDrive" onClick={() => note("Add shortcut to OneDrive", "This puts a shortcut to the library in your OneDrive, so you can find it from My files. The files stay in the library.")} />}
          </>
        )}
        <span className="wb-cmd-gap" />
        {!selNode && <span className="wb-view">{od ? "" : "All Documents"}</span>}
      </div>
      <div className="wb-crumbs" data-sim="web.crumbs">
        <button className="wb-crumb" data-sim={`web.crumb.${od ? "My files" : "Documents"}`} onClick={() => go(rootPath)}>
          {od ? "My files" : "Documents"}
        </button>
        {crumbs.map((c) => (
          <span key={c.path} className="wb-crumb-wrap">
            <span className="wb-crumb-sep">&gt;</span>
            <button className="wb-crumb" data-sim={`web.crumb.${c.name}`} onClick={() => go(c.path)}>
              {c.name}
            </button>
          </span>
        ))}
      </div>
      <div className="wb-list" data-sim="web.list" role="grid">
        <div className="wb-row wb-head" role="row">
          <span className="wb-c-check" />
          <span className="wb-c-ico" />
          <span className="wb-c-name">Name</span>
          <span className="wb-c-mod">Modified</span>
          {od ? <span className="wb-c-size">File size</span> : <span className="wb-c-by">Modified By</span>}
          <span className="wb-c-share">Sharing</span>
        </div>
        {items.length === 0 && <div className="wb-empty">This folder is empty. Drag files here, or choose Upload.</div>}
        {items.map((n) => {
          const on = sel === n.id;
          const words = sharedWords(n);
          return (
            <div key={n.id} className="wb-row" role="row" data-on={on || undefined} data-sim={`web.row.${n.name}`} onClick={() => ed.webSelect(id, n.id)} onDoubleClick={() => open(n)}>
              <span className="wb-c-check">
                <span className="wb-check" data-sim={`web.check.${n.name}`} data-on={on || undefined}>
                  {on && G.tick(10)}
                </span>
              </span>
              <span className="wb-c-ico">
                <NodeGlyph node={n} size={20} />
              </span>
              <span className="wb-c-name">
                <button
                  className="wb-name"
                  data-sim={`web.open.${n.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    open(n);
                  }}
                >
                  {n.name}
                </button>
                <span className="wb-more-wrap">
                  <button
                    className="wb-more"
                    aria-label={`Show actions for ${n.name}`}
                    title="Show actions"
                    data-sim={`web.more.${n.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      menu(`row:${n.id}`);
                    }}
                  >
                    {G.dots()}
                  </button>
                  {web.menu === `row:${n.id}` && <Menu onClose={() => menu(null)} items={rowMenu(n)} />}
                </span>
              </span>
              <span className="wb-c-mod">{webWhen(n.modified, clock)}</span>
              {od ? <span className="wb-c-size">{n.kind === "file" ? formatSize(n) : `${childrenOf(s.fs, n.id).length} items`}</span> : <span className="wb-c-by">{n.by ?? (n.kind === "folder" ? "Daniel Okafor" : "Jordan Miles")}</span>}
              <span className="wb-c-share">
                {words ? (
                  <button
                    className="wb-shared"
                    data-sim={`web.shared.${n.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      manage(n);
                    }}
                  >
                    {G.people(13)} Shared
                  </button>
                ) : (
                  <span className="wb-private">{od ? "Private" : ""}</span>
                )}
              </span>
            </div>
          );
        })}
      </div>
      {web.naming !== null && <NewFolderBox id={id} value={web.naming} />}
    </Chrome>
  );
}

function NewFolderBox({ id, value }: { id: string; value: string }) {
  const { ctl } = useSim();
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div className="wb-modal" onPointerDown={(e) => e.stopPropagation()}>
      <div className="wb-dialog" role="dialog" aria-label="Create a folder" data-sim="web.folderBox">
        <h2>Create a folder</h2>
        <input
          ref={ref}
          className="wb-input"
          data-sim="web.folderName"
          placeholder="Enter your folder name"
          value={value}
          spellCheck={false}
          onChange={(e) => ctl.edge.webNaming(id, e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") ctl.edge.webNewFolder(id, value);
            if (e.key === "Escape") ctl.edge.webNaming(id, null);
          }}
        />
        <div className="wb-dialog-foot">
          <button className="wb-btn" data-primary="true" data-sim="web.folderCreate" disabled={!value.trim()} onClick={() => ctl.edge.webNewFolder(id, value)}>
            Create
          </button>
          <button className="wb-btn" data-sim="web.folderCancel" onClick={() => ctl.edge.webNaming(id, null)}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

function CmdBtn({ sim, icon, label, onClick, primary, chev }: { sim: string; icon: ReactNode; label: string; onClick: () => void; primary?: boolean; chev?: boolean }) {
  return (
    <button className="wb-cmdbtn" data-primary={primary || undefined} data-sim={sim} onClick={onClick}>
      {icon}
      <span>{label}</span>
      {chev && G.chev()}
    </button>
  );
}

function Menu({ items, onClose }: { items: { id: string; label: string; icon: ReactNode; run: () => void }[]; onClose: () => void }) {
  return (
    <>
      <div
        className="wb-menu-back"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      />
      <div className="wb-menu" role="menu" onClick={(e) => e.stopPropagation()}>
        {items.map((x) => (
          <button
            key={x.id}
            role="menuitem"
            className="wb-menu-item"
            data-sim={`web.menu.${x.id}`}
            onClick={() => {
              onClose();
              x.run();
            }}
          >
            <span className="wb-menu-ico">{x.icon}</span>
            {x.label}
          </button>
        ))}
      </div>
    </>
  );
}

/** The suite bar and the left-hand list, OneDrive's or the team site's. */
function Chrome({ od, id, note, here, children }: { od: boolean; id: string; note: Note; here?: "files" | "docs"; children: ReactNode }) {
  const { ctl } = useSim();
  const go = (u: string) => ctl.edge.navigate(id, u);
  return (
    <div className="wb" data-kind={od ? "od" : "sp"}>
      <header className="wb-suite">
        <button className="wb-waffle" aria-label="App launcher" title="App launcher" onClick={() => note("App launcher", "The app launcher lists the Microsoft 365 apps your work account can use: Outlook, Teams, Word, Excel, OneDrive and SharePoint.")}>
          {G.waffle()}
        </button>
        <span className="wb-brand">
          {od ? <OdMark n={20} /> : <SpMark n={20} />}
          {od ? "OneDrive" : "SharePoint"}
        </span>
        <span className="wb-search">
          {G.search()}
          <span>{od ? "Search" : `Search this library`}</span>
        </span>
        <span className="wb-me" title="Jordan Miles">
          JM
        </span>
      </header>
      <div className="wb-body">
        {od ? (
          <nav className="wb-nav" aria-label="OneDrive">
            <span className="wb-navname">Jordan Miles</span>
            <button className="wb-navbtn" onClick={() => note("Home", "Home shows the files you opened lately, wherever they are.")}>
              {G.home()} Home
            </button>
            <button className="wb-navbtn" data-on={here === "files" || undefined} data-sim="web.nav.myfiles" onClick={() => go(OD_URL)}>
              {G.folder()} My files
            </button>
            <button className="wb-navbtn" onClick={() => note("Shared", "Shared lists the files other people have shared with you, and the files you have shared.")}>
              {G.people(16)} Shared
            </button>
            <button className="wb-navbtn" onClick={() => note("Favourites", "Favourites keeps files you have starred, to find them quickly.")}>
              {G.star()} Favourites
            </button>
            <button className="wb-navbtn" onClick={() => note("Recycle bin", "Files deleted from OneDrive wait here for 93 days, then go for good.")}>
              {G.bin(16)} Recycle bin
            </button>
            <span className="wb-navsec">Browse files by</span>
            <button className="wb-navbtn" data-sim="web.nav.library" onClick={() => go(LIB_URL)}>
              <SpMark n={16} /> {SITE_NAME}
            </button>
          </nav>
        ) : (
          <nav className="wb-nav" aria-label={SITE_NAME}>
            <button className="wb-navbtn" onClick={() => note("Home", `The ${SITE_NAME} site's home page: news and links for the team.`)}>
              Home
            </button>
            <button className="wb-navbtn" onClick={() => note("Conversations", "Conversations are the team's group emails. Most teams chat in Teams instead.")}>
              Conversations
            </button>
            <button className="wb-navbtn" data-on={here === "docs" || undefined} data-sim="web.nav.documents" onClick={() => go(LIB_URL)}>
              Documents
            </button>
            <button className="wb-navbtn" onClick={() => note("Pages", "Pages are the site's own web pages, such as a welcome page.")}>
              Pages
            </button>
            <button className="wb-navbtn" onClick={() => note("Site contents", "Site contents lists every library and list on this site.")}>
              Site contents
            </button>
            <button className="wb-navbtn" onClick={() => note("Recycle bin", "Files deleted from the library wait here for 93 days, then go for good.")}>
              Recycle bin
            </button>
            <span className="wb-navsec">My files</span>
            <button className="wb-navbtn" data-sim="web.nav.onedrive" onClick={() => go(OD_URL)}>
              <OdMark n={16} /> OneDrive
            </button>
          </nav>
        )}
        <main className="wb-main">
          {!od && (
            <div className="wb-site">
              <span className="wb-site-tile">OT</span>
              <span className="wb-site-name">
                <b>{SITE_NAME}</b>
                <span>Private group</span>
              </span>
              <span className="wb-cmd-gap" />
              <span className="wb-site-meta" title={LIBRARY}>
                {G.people(14)} 4 members
              </span>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
