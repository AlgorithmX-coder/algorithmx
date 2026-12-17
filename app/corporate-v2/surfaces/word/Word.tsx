"use client";

/* Word for Windows (Microsoft 365, 2025-2026 look, English (United Kingdom)
 * display language) as a props-driven surface: the title bar with AutoSave,
 * the file name and Search; the tab row with Comments, Editing and Share;
 * the Home ribbon; the document on A4 pages that scroll; the status bar
 * with the page, the word count and zoom.
 *
 * With `copilot` (only when the learner's tool is Copilot) the ribbon's
 * Copilot button and the Copilot button in the page corner open the Copilot
 * pane on the right; `draftBox` adds Draft with Copilot over a blank page.
 * Without it this is plain Word.
 *
 * The light chrome is from Microsoft's 2025 captures (Learn module
 * "copilot-productivity-workflows"); `theme="colourful"` gives the blue
 * title bar of the Colourful Office theme, which the Excel surface uses. */

import "@/app/corporate-v2/inbox/desktop.css";
import "./word.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { CopilotActionButton, CopilotPane } from "./CopilotPane";
import { DraftBox } from "./DraftBox";
import { PAGE_W, WordDocument } from "./Document";
import { countLabel, fitZoom, reflows, wordCount } from "./doc";
import { WordMark, Wx } from "./icons";
import { WordRibbon } from "./Ribbon";
import type { WordRef, WordSurfaceProps } from "./types";

const TABS = ["File", "Home", "Insert", "Draw", "Design", "Layout", "References", "Mailings", "Review", "View", "Help"];

/** Where Word's zoom slider sits for a zoom: 10% at the left, 100% in the
 * middle, 500% at the right. */
function sliderPos(z: number) {
  return z <= 1 ? ((z - 0.1) / 0.9) * 50 : 50 + ((z - 1) / 4) * 50;
}

export function WordSurface(p: WordSurfaceProps) {
  const cp = p.copilot ?? null;
  const [ownOpen, setOwnOpen] = useState(false);
  const paneOpen = !!cp && (cp.paneOpen ?? ownOpen);
  const setPane = (open: boolean) => {
    if (!cp) return;
    if (cp.paneOpen === undefined) setOwnOpen(open);
    cp.onPaneOpenChange?.(open);
  };

  const canvas = useRef<HTMLDivElement>(null);
  const [canvasW, setCanvasW] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCanvasW(el.clientWidth));
    ro.observe(el);
    setCanvasW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  /* As narrow as a phone, Mobile View: the text reflowed at full size
     rather than an A4 page shrunk past reading (doc.ts, reflows). */
  const reflow = reflows(canvasW, p.zoom);
  const zoom = reflow ? 1 : p.zoom === undefined || p.zoom === "fit" ? fitZoom(canvasW, PAGE_W) : p.zoom;

  const [pages, setPages] = useState(1);
  const [inView, setInView] = useState(0);
  const [cited, setCited] = useState<string | null>(null);
  const onCite = useCallback(
    (r: WordRef, messageId: string) => {
      setCited(r.blockId);
      cp?.onReference?.(r, messageId);
    },
    [cp],
  );

  const name = p.fileName.replace(/[.]docx$/i, "");
  const words = wordCount(p.blocks);
  const autoSave = p.autoSave ?? true;

  return (
    <div className="wdx" data-theme={p.theme ?? "light"} data-pane={paneOpen || undefined} data-reflow={reflow || undefined}>
      <div className="wdx-win">
        <div className="wdx-titlebar">
          <div className="wdx-tb-left">
            <span className="wdx-tb-mark">
              <WordMark s={18} />
            </span>
            <span className="wdx-autosave">
              AutoSave
              <span className="wdx-toggle" data-on={autoSave}>
                {autoSave ? "On" : "Off"}
                <i />
              </span>
            </span>
            <span className="wdx-qat" title="Save (Ctrl+S)">
              <Wx n="save_20_regular" s={16} />
            </span>
            <span className="wdx-qat" title="Undo (Ctrl+Z)">
              <Wx n="arrow_undo_20_regular" s={16} />
            </span>
            <span className="wdx-qat wdx-qat-chev">
              <Wx n="chevron_down_12_regular" s={10} />
            </span>
            <span className="wdx-qat wdx-qat-off" title="Repeat (Ctrl+Y)">
              <Wx n="arrow_redo_20_regular" s={16} />
            </span>
            <span className="wdx-qat wdx-qat-chev" title="Customise Quick Access Toolbar">
              <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 2.5h6M2.5 5l2.5 2.5L7.5 5" fill="none" stroke="currentColor" strokeWidth="1" />
              </svg>
            </span>
          </div>
          <div className="wdx-tb-name">
            <span className="wdx-tb-file">{name}</span>
            {p.sensitivity && (
              <span className="wdx-tb-label">
                <Wx n="shield_20_filled" s={15} />
                {p.sensitivity}
              </span>
            )}
            {p.status !== "" && (
              <span className="wdx-tb-status">
                {" "}
                • {p.status ?? "Saved"}
                <Wx n="chevron_down_12_regular" s={10} />
              </span>
            )}
          </div>
          <div className="wdx-tb-search">
            <div className="wdx-search">
              <Wx n="search_20_regular" s={16} />
              <span>Search</span>
            </div>
          </div>
          <div className="wdx-tb-right" />
          <span className="wdx-caps">
            <WinCaps />
          </span>
        </div>

        <div className="wdx-tabsrow">
          <div className="wdx-tabs" role="tablist">
            {TABS.map((t) => (
              <span key={t} role="tab" className="wdx-tab" data-on={t === "Home" || undefined} aria-selected={t === "Home"}>
                {t}
              </span>
            ))}
          </div>
          <span className="wdx-grow" />
          <span className="wdx-pill">
            <Wx n="comment_20_regular" s={16} />
            <span className="wdx-pill-t">Comments</span>
          </span>
          <span className="wdx-pill">
            <Wx n="edit_20_regular" s={16} />
            <span className="wdx-pill-t">Editing</span>
            <Wx n="chevron_down_12_regular" s={10} />
          </span>
          <span className="wdx-share">
            <Wx n="share_20_regular" s={16} />
            Share
            <span className="wdx-share-chev">
              <Wx n="chevron_down_12_regular" s={10} />
            </span>
          </span>
        </div>

        <WordRibbon copilot={!!cp} paneOpen={paneOpen} onCopilot={() => setPane(!paneOpen)} />

        <div className="wdx-body">
          <div className="wdx-canvas" ref={canvas}>
            <WordDocument
              blocks={p.blocks}
              zoom={zoom}
              reflow={reflow}
              canvasRef={canvas}
              pick={p.pick}
              picked={p.picked}
              onPick={p.onPick}
              onSelectText={p.onSelectText}
              onBlockClick={p.onBlockClick}
              highlight={p.highlight}
              cited={cited}
              onCitedClear={() => setCited(null)}
              onPages={setPages}
              onPageInView={setInView}
              overlay={cp && p.draftBox ? <DraftBox d={p.draftBox} /> : null}
            />
          </div>
          {cp && !paneOpen && (cp.actionButton ?? true) && <CopilotActionButton onClick={() => setPane(true)} />}
          {cp && paneOpen && <CopilotPane c={cp} fileName={p.fileName} onClose={() => setPane(false)} onCite={onCite} />}
        </div>

        <div className="wdx-status">
          <span className="wdx-st">{`Page ${Math.min(inView + 1, pages)} of ${pages}`}</span>
          <span className="wdx-st">{countLabel(words)}</span>
          <span className="wdx-st wdx-st-ico" title="No proofing errors found">
            <Wx n="text_proofing_tools_20_regular" s={16} />
          </span>
          <span className="wdx-st wdx-st-lang">{p.language ?? "English (United Kingdom)"}</span>
          <span className="wdx-st wdx-st-pred">Text Predictions: On</span>
          <span className="wdx-st wdx-st-acc">
            <Wx n="accessibility_checkmark_20_regular" s={16} />
            Accessibility: Good to go
          </span>
          <span className="wdx-grow" />
          <span className="wdx-st wdx-st-disp">
            <Wx n="desktop_20_regular" s={16} />
            Display Settings
          </span>
          <span className="wdx-st wdx-st-focus">
            <Wx n="center_vertical_20_regular" s={16} />
            Focus
          </span>
          <span className="wdx-views">
            <span className="wdx-view" title="Read Mode">
              <Wx n="book_open_20_regular" s={16} />
            </span>
            <span className="wdx-view" data-on="true" title="Print Layout">
              <Wx n="document_one_page_20_regular" s={16} />
            </span>
            <span className="wdx-view" title="Web Layout">
              <Wx n="globe_20_regular" s={16} />
            </span>
          </span>
          <span className="wdx-zoom">
            <Wx n="subtract_20_regular" s={14} />
            <span className="wdx-zoom-track">
              <i className="wdx-zoom-mid" />
              <i className="wdx-zoom-thumb" style={{ left: `${sliderPos(zoom)}%` }} />
            </span>
            <Wx n="add_20_regular" s={14} />
            <span className="wdx-zpct">{Math.round(zoom * 100)}%</span>
          </span>
        </div>
      </div>
    </div>
  );
}
