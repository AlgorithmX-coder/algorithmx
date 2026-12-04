"use client";

import type { ReactNode } from "react";
import { Ic } from "./Icon";
import "./edge.css";

/* Edge's own toolbar extras, drawn over the approved BrowserFrame from
 * outside it (the frame itself is not changed): pinned extension icons, the
 * Extensions button (puzzle piece) and the Downloads button with its
 * progress ring, each opening Edge's flyout below the toolbar. Wrap a
 * BrowserFrame in <EdgeExtras> to use it. The flyouts follow Edge on
 * Windows 11 (2025 builds); the icons are Fluent System Icons, which Edge
 * itself uses. */

export type EdgeDownload = {
  id: string;
  /** The file name as saved, for example "FreePDF Pro setup.exe". */
  name: string;
  state: "downloading" | "paused" | "complete" | "cancelled";
  /** 0 to 1, while downloading or paused. */
  progress?: number;
  /** Size text as Edge prints it, for example "4.1 MB/8.6 MB". */
  sizeText?: string;
  /** For example "12 secs left". */
  timeLeft?: string;
};

export type EdgeExtension = {
  id: string;
  name: string;
  /** A letter on a coloured square, or an image path. */
  icon: { letter: string; bg: string; fg?: string } | { src: string };
  /** Shown in the toolbar beside the puzzle piece. */
  pinned?: boolean;
};

export type EdgeFlyout = null | "downloads" | "extensions" | { extension: string };

export type EdgeExtrasProps = {
  children: ReactNode;
  downloads?: EdgeDownload[];
  extensions?: EdgeExtension[];
  /** Which flyout is open. Controlled by the module. */
  open: EdgeFlyout;
  onOpen: (f: EdgeFlyout) => void;
  onDownloadAction?: (id: string, action: "pause" | "resume" | "cancel" | "open" | "show") => void;
  /** The pop-up an extension shows when its toolbar icon is clicked. */
  renderPopup?: (extensionId: string) => ReactNode;
  /** Hover status for the browser frame's status line. */
  onHover?: (text: string | null) => void;
  /** False when the toolbar buttons are placed in BrowserFrame's own
   * `actions` (DownloadsButton); the flyouts still open here. Default true. */
  drawButtons?: boolean;
};

export function ExtIcon({ ext, s = 16 }: { ext: EdgeExtension; s?: number }) {
  if ("src" in ext.icon) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={ext.icon.src} alt="" width={s} height={s} style={{ display: "block", width: s, height: s, objectFit: "contain" }} />;
  }
  return (
    <span className="edx-exticon" style={{ width: s, height: s, background: ext.icon.bg, color: ext.icon.fg ?? "#fff", fontSize: Math.round(s * 0.62), borderRadius: Math.max(3, Math.round(s * 0.22)) }} aria-hidden>
      {ext.icon.letter}
    </span>
  );
}

/** Windows' generic icon for an installer or program file. */
function ExeIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
      <rect x="3.5" y="5.5" width="25" height="21" rx="2.5" fill="#fff" stroke="#8a8a8a" />
      <path d="M3.5 8a2.5 2.5 0 0 1 2.5-2.5h20A2.5 2.5 0 0 1 28.5 8v2.5h-25z" fill="#3c8ce7" stroke="#3277c9" />
      <rect x="7" y="14" width="8" height="2" rx="1" fill="#c8c8c8" />
      <rect x="7" y="18" width="14" height="2" rx="1" fill="#c8c8c8" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
      <path d="M8 3.5h11l6.5 6.5v17a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 27V5A1.5 1.5 0 0 1 8 3.5z" fill="#fff" stroke="#8a8a8a" />
      <path d="M19 3.5V10h6.5" fill="none" stroke="#8a8a8a" />
      <rect x="3" y="15" width="17" height="9" rx="1.5" fill="#c4314b" />
      <text x="11.5" y="22" fontFamily="Segoe UI, Arial" fontSize="6.5" fontWeight="700" fill="#fff" textAnchor="middle">PDF</text>
    </svg>
  );
}

function FileIcon({ name }: { name: string }) {
  return /\.pdf$/i.test(name) ? <PdfIcon /> : <ExeIcon />;
}

function Ring({ progress }: { progress: number }) {
  const r = 12.5;
  const c = 2 * Math.PI * r;
  return (
    <svg className="edx-ring" viewBox="0 0 30 30" aria-hidden>
      <circle cx="15" cy="15" r={r} fill="none" stroke="#d1d1d1" strokeWidth="1.6" />
      <circle cx="15" cy="15" r={r} fill="none" stroke="#0f6cbd" strokeWidth="1.6" strokeDasharray={`${c * Math.max(0.02, Math.min(1, progress))} ${c}`} strokeLinecap="round" transform="rotate(-90 15 15)" />
    </svg>
  );
}

/** Edge's Downloads toolbar button, with the progress ring while a file is
 * under way. For BrowserFrame's `actions`, beside an EdgeExtras with
 * drawButtons={false} that opens the flyout. */
export function DownloadsButton({ downloads, open, onClick }: { downloads: EdgeDownload[]; open: boolean; onClick: () => void }) {
  const active = downloads.find((d) => d.state === "downloading" || d.state === "paused");
  return (
    <button type="button" className={`edx-tb ${open ? "on" : ""}`} aria-label="Downloads" title="Downloads" onClick={onClick}>
      {active && <Ring progress={active.progress ?? 0} />}
      <Ic n="arrow_download_20_regular" s={active ? 14 : 18} />
    </button>
  );
}

export default function EdgeExtras({ children, downloads = [], extensions = [], open, onOpen, onDownloadAction, renderPopup, onHover, drawButtons = true }: EdgeExtrasProps) {
  const pinned = extensions.filter((e) => e.pinned);
  const showDownloads = downloads.length > 0;
  const toggle = (f: Exclude<EdgeFlyout, null>) => {
    const same = typeof f === "string" ? open === f : typeof open === "object" && open !== null && open.extension === f.extension;
    onOpen(same ? null : f);
  };
  const isOpen = (f: Exclude<EdgeFlyout, null>) => (typeof f === "string" ? open === f : typeof open === "object" && open !== null && open.extension === f.extension);

  /* Buttons, right to left, each 30px wide with a 4px gap; the cluster's
   * right edge sits 113px from the frame's right edge (just left of the
   * frame's own favourites star). */
  const order: { key: string; f: Exclude<EdgeFlyout, null> }[] = [
    ...pinned.map((e) => ({ key: `x-${e.id}`, f: { extension: e.id } as const })),
    ...(extensions.length ? [{ key: "extensions", f: "extensions" as const }] : []),
    ...(showDownloads ? [{ key: "downloads", f: "downloads" as const }] : []),
  ];
  const anchorRight = (f: Exclude<EdgeFlyout, null>) => {
    const i = order.findIndex((o) => (typeof o.f === "string" ? o.f === f : typeof f === "object" && o.f.extension === f.extension));
    return 113 + (order.length - 1 - i) * 34;
  };

  const flyout = open && (
    <>
      <div className="edx-scrim" onMouseDown={() => onOpen(null)} />
      {open === "downloads" && (
        <div className="edx-fly edx-dl" style={{ right: anchorRight("downloads") - 6 }} role="dialog" aria-label="Downloads">
          <div className="edx-dl-head">
            <span className="edx-dl-title">Downloads</span>
            <span className="edx-dl-tools">
              <button type="button" className="edx-ib" title="Open downloads folder"><Ic n="folder_open_20_regular" /></button>
              <button type="button" className="edx-ib" title="Search downloads"><Ic n="search_20_regular" /></button>
              <button type="button" className="edx-ib" title="More options"><Ic n="more_horizontal_20_regular" /></button>
              <button type="button" className="edx-ib" title="Pin downloads"><Ic n="pin_20_regular" /></button>
            </span>
          </div>
          <div className="edx-dl-list">
            {downloads.map((d) => (
              <div key={d.id} className="edx-dl-item" data-state={d.state}>
                <span className="edx-dl-icon"><FileIcon name={d.name} /></span>
                <span className="edx-dl-body">
                  <span className="edx-dl-name" title={d.name}>{d.name}</span>
                  {(d.state === "downloading" || d.state === "paused") && (
                    <>
                      <span className="edx-dl-bar"><i style={{ width: `${Math.round((d.progress ?? 0) * 100)}%` }} /></span>
                      <span className="edx-dl-meta">
                        {d.state === "paused" ? `Paused${d.sizeText ? `, ${d.sizeText}` : ""}` : [d.sizeText, d.timeLeft].filter(Boolean).join(", ")}
                      </span>
                    </>
                  )}
                  {d.state === "complete" && (
                    <button type="button" className="edx-dl-open" onClick={() => onDownloadAction?.(d.id, "open")}>Open file</button>
                  )}
                  {d.state === "cancelled" && <span className="edx-dl-meta">Cancelled</span>}
                </span>
                <span className="edx-dl-acts">
                  {d.state === "downloading" && (
                    <button type="button" className="edx-ib" title="Pause" onClick={() => onDownloadAction?.(d.id, "pause")}><Ic n="pause_20_regular" /></button>
                  )}
                  {d.state === "paused" && (
                    <button type="button" className="edx-ib" title="Resume" onClick={() => onDownloadAction?.(d.id, "resume")}><Ic n="play_20_regular" /></button>
                  )}
                  {(d.state === "downloading" || d.state === "paused") && (
                    <button type="button" className="edx-ib" title="Cancel" onClick={() => onDownloadAction?.(d.id, "cancel")}><Ic n="dismiss_20_regular" /></button>
                  )}
                  {(d.state === "complete" || d.state === "cancelled") && (
                    <button type="button" className="edx-ib" title="Show in folder" onClick={() => onDownloadAction?.(d.id, "show")}><Ic n="folder_open_20_regular" /></button>
                  )}
                </span>
              </div>
            ))}
          </div>
          <div className="edx-dl-foot">
            <button type="button" className="edx-link">See more</button>
          </div>
        </div>
      )}
      {open === "extensions" && (
        <div className="edx-fly edx-ext" style={{ right: anchorRight("extensions") - 6 }} role="dialog" aria-label="Extensions">
          <div className="edx-ext-title">Extensions</div>
          {extensions.map((e) => (
            <div key={e.id} className="edx-ext-row">
              <button type="button" className="edx-ext-main" onClick={() => onOpen({ extension: e.id })}>
                <ExtIcon ext={e} />
                <span>{e.name}</span>
              </button>
              <button type="button" className="edx-ib sm" title={e.pinned ? "Hide in toolbar" : "Show in toolbar"}>
                <Ic n={e.pinned ? "eye_20_regular" : "eye_off_20_regular"} s={18} />
              </button>
              <button type="button" className="edx-ib sm" title="More actions"><Ic n="more_horizontal_20_regular" s={18} /></button>
            </div>
          ))}
          <div className="edx-ext-sep" />
          <button type="button" className="edx-ext-link"><Ic n="apps_20_regular" s={18} />Open Microsoft Edge Add-ons</button>
          <button type="button" className="edx-ext-link"><Ic n="settings_20_regular" s={18} />Manage extensions</button>
        </div>
      )}
      {typeof open === "object" && open !== null && (
        <div className="edx-fly edx-pop" style={{ right: anchorRight(open) - 6 }} role="dialog" aria-label={extensions.find((e) => e.id === open.extension)?.name}>
          {renderPopup?.(open.extension)}
        </div>
      )}
    </>
  );

  return (
    <div className="edx">
      {children}
      {drawButtons && order.length > 0 && (
        <div className="edx-tools">
          {pinned.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`edx-tb ${isOpen({ extension: e.id }) ? "on" : ""}`}
              aria-label={e.name}
              onClick={() => toggle({ extension: e.id })}
              onMouseEnter={() => onHover?.(null)}
            >
              <ExtIcon ext={e} />
            </button>
          ))}
          {extensions.length > 0 && (
            <button type="button" className={`edx-tb ${open === "extensions" ? "on" : ""}`} aria-label="Extensions" title="Extensions" onClick={() => toggle("extensions")}>
              <Ic n="puzzle_piece_20_regular" s={18} />
            </button>
          )}
          {showDownloads && <DownloadsButton downloads={downloads} open={open === "downloads"} onClick={() => toggle("downloads")} />}
        </div>
      )}
      {flyout}
    </div>
  );
}

/* A third-party "summarise this page" extension's pop-up. It imitates no
 * real product: name, mark and all wording come from props. */
export function ExtensionPopup({
  ext,
  pageTitle,
  action,
  state,
  summaryTitle,
  summary,
  onRun,
  readingText,
}: {
  ext: EdgeExtension;
  /** The page it would read, as the tab calls it. */
  pageTitle: string;
  /** The main button, for example "Summarise this page". */
  action: string;
  state: "idle" | "reading" | "done";
  summaryTitle?: string;
  summary?: string[];
  readingText?: string;
  onRun?: () => void;
}) {
  return (
    <div className="edx-xp">
      <div className="edx-xp-head">
        <ExtIcon ext={ext} s={22} />
        <span className="edx-xp-name">{ext.name}</span>
        <button type="button" className="edx-ib sm" aria-label="Settings"><Ic n="settings_20_regular" s={18} /></button>
      </div>
      <div className="edx-xp-page">
        <Ic n="document_text_20_regular" s={16} />
        <span title={pageTitle}>{pageTitle}</span>
      </div>
      {state === "idle" && (
        <button type="button" className="edx-xp-run" style={{ background: "src" in ext.icon ? "#3b3ec4" : ext.icon.bg }} onClick={onRun}>
          <Ic n="sparkle_20_regular" s={18} />
          {action}
        </button>
      )}
      {state === "reading" && (
        <div className="edx-xp-reading">
          <span className="edx-xp-spin" style={{ borderTopColor: "src" in ext.icon ? "#3b3ec4" : ext.icon.bg }} />
          {readingText}
        </div>
      )}
      {state === "done" && (
        <div className="edx-xp-out">
          {summaryTitle && <div className="edx-xp-h">{summaryTitle}</div>}
          <ul>
            {(summary ?? []).map((s, i) => <li key={i}>{s}</li>)}
          </ul>
          <div className="edx-xp-acts">
            <button type="button" className="edx-ib sm" aria-label="Copy"><Ic n="copy_20_regular" s={18} /></button>
          </div>
        </div>
      )}
    </div>
  );
}
