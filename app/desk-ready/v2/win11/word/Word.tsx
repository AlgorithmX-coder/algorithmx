"use client";

/* Word for Microsoft 365 (Windows, 2025/2026 look): the blue title bar with
 * AutoSave, Save, Undo and Redo, the file name and Search; the tab row; the
 * ribbon; the Navigation and Editor panes; the pages; and the status bar
 * with the page count, words, proofing, views and zoom. Shares Excel's
 * chrome (title bar, ribbon blocks, Backstage, dialogs) restyled in Word
 * blue. Built against Microsoft's published screenshots; drawn here. */

import "../excel/excel.css";
import "./word.css";
import { useState } from "react";
import { useSim } from "../ctx";
import { fmtDate } from "../controller";
import { Frame } from "../Frame";
import { formatSize, getNode } from "../fs";
import type { Win } from "../wm";
import { XI } from "../excel/xlIcons";
import { WordRibbon } from "./WordRibbon";
import { WordPage, pageBox } from "./Page";
import { WI, WordMark } from "./wdIcons";
import { findAll, finalText, index, paraOf, whereOf } from "./doc";
import { docIssues } from "./spell";
import { isDirty } from "./wdController";
import type { WdBackstage, WdTab, WordState } from "./state";

const TABS: { id: WdTab; label: string }[] = [
  { id: "file", label: "File" },
  { id: "home", label: "Home" },
  { id: "insert", label: "Insert" },
  { id: "draw", label: "Draw" },
  { id: "design", label: "Design" },
  { id: "layout", label: "Layout" },
  { id: "references", label: "References" },
  { id: "mailings", label: "Mailings" },
  { id: "review", label: "Review" },
  { id: "view", label: "View" },
  { id: "help", label: "Help" },
];

const baseName = (n: string) => n.replace(/\.(docx|dotx)$/i, "");

export function Word({ win }: { win: Win }) {
  const { ctl, s, toDesign } = useSim();
  const w = s.apps[win.id] as WordState | undefined;
  if (!w || w.kind !== "word") return null;
  const id = win.id;
  const wd = ctl.word;
  const dirty = isDirty(w);
  const nameShown = w.start ? "Word" : baseName(w.name);
  const status = w.start || !w.fileId ? "" : !dirty ? "Saved to this PC" : "";
  const inTable = !w.start && whereOf(w.doc, w.sel.f.p)?.r !== undefined;
  const tabs: { id: WdTab; label: string }[] = [...TABS, ...(inTable ? [{ id: "tableDesign" as WdTab, label: "Table Design" }, { id: "tableLayout" as WdTab, label: "Layout" }] : []), ...(w.zone !== "body" ? [{ id: "headerFooter" as WdTab, label: "Header & Footer" }] : [])];
  const tab = (w.tab === "tableDesign" || w.tab === "tableLayout") && !inTable ? "home" : w.tab === "headerFooter" && w.zone === "body" ? "home" : w.tab;

  return (
    <Frame
      win={win}
      className="xl-win wd-win"
      blocked={false}
      bar={(drag, caps) => (
        <div className="xl-titlebar" onPointerDown={drag.onPointerDown} onDoubleClick={drag.onDoubleClick}>
          <div className="xl-tb-left" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <span className="xl-tb-mark">
              <WordMark size={18} />
            </span>
            {!w.start && (
              <>
                <button className="xl-autosave" data-sim="word.autosave" title="AutoSave is available when the file is saved to OneDrive or SharePoint." onClick={() => wd.message(id, "AutoSave", "AutoSave saves your changes as you go, but only for files kept in OneDrive or SharePoint. This file is on this PC, so AutoSave stays off. Save with Ctrl + S.")}>
                  AutoSave
                  <span className="xl-toggle" data-on="false">
                    <i />
                    Off
                  </span>
                </button>
                <button className="xl-qat" data-sim="word.qat.save" title="Save (Ctrl+S)" aria-label="Save" onClick={() => wd.save(id)}>
                  {XI.save(17)}
                </button>
                <button className="xl-qat" data-sim="word.qat.undo" title="Undo (Ctrl+Z)" aria-label="Undo" disabled={!w.undo.length} onClick={() => wd.undo(id)}>
                  {XI.undo(17)}
                </button>
                <button className="xl-qat" data-sim="word.qat.redo" title="Redo (Ctrl+Y)" aria-label="Redo" disabled={!w.redo.length} onClick={() => wd.redo(id)}>
                  {XI.redo(17)}
                </button>
              </>
            )}
          </div>
          <div className="xl-tb-name" data-sim="word.title">
            <span className="xl-tb-file">{nameShown}</span>
            {!w.start && !w.fileId && !w.protectedView && <span className="xl-tb-status">- Word</span>}
            {status && <span className="xl-tb-status"> • {status}</span>}
            {w.editingTemplate && <span className="xl-tb-status"> • Template</span>}
            {w.protectedView && <span className="xl-tb-status"> • Protected View</span>}
          </div>
          <div className="xl-tb-search" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <SearchBox id={id} />
          </div>
          <div className="xl-tb-right" onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}>
            <span className="xl-tb-user">Jordan Miles</span>
            <span className="xl-avatar" title="Jordan Miles">
              JM
            </span>
          </div>
          {caps}
        </div>
      )}
    >
      <div className="xl wd" data-win-id={id} data-start={w.start || undefined}>
        {w.backstage ? (
          <WordBackstage id={id} w={w} />
        ) : (
          <>
            <div className="xl-tabsrow">
              <div className="xl-tabs" role="tablist">
                {tabs.map((t) => (
                  <button key={t.id} role="tab" className="xl-tab" data-ctx={t.id === "tableDesign" || t.id === "tableLayout" || t.id === "headerFooter" || undefined} data-on={tab === t.id || undefined} data-sim={`word.tab.${t.id}`} onClick={() => wd.setTab(id, t.id)}>
                    {t.label}
                  </button>
                ))}
              </div>
              <span style={{ flex: 1 }} />
              <button className="xl-comments" data-sim="word.comments" data-on={w.pane === "comments" || undefined} onClick={() => wd.setPane(id, "comments")}>
                {XI.comments(15)} Comments
              </button>
              <button className="xl-share" data-sim="word.share" onClick={() => wd.message(id, "Share", "Share sends a link to this document from OneDrive. To send this file today, attach it to an email in Outlook.")}>
                {XI.share(15)} Share
                <span className="xl-share-chev">{XI.chevron(8)}</span>
              </button>
            </div>
            {!w.protectedView && <WordRibbon id={id} w={w} tab={tab} ctl={ctl} toDesign={toDesign} />}
            {w.protectedView && (
              <div className="xl-msgbar" data-sim="word.protectedView">
                <span className="xl-msg-ico">{XI.shield(18)}</span>
                <b>PROTECTED VIEW</b>
                <span>Be careful: files from the internet can contain viruses. Unless you need to edit, it&apos;s safer to stay in Protected View.</span>
                <button className="xl-msg-btn" data-sim="word.enableEditing" onClick={() => wd.enableEditing(id)}>
                  Enable Editing
                </button>
              </div>
            )}
            {w.fromTemplate && !w.fileId && !w.protectedView && w.undo.length === 0 && (
              <div className="xl-msgbar xl-msgbar-info" data-sim="word.templateNote">
                <span>
                  This is a new document made from the template <b>{w.fromTemplate.split("/").pop()}</b>. The template itself stays as it was.
                </span>
              </div>
            )}
            {w.toast && (
              <div className="xl-msgbar xl-msgbar-info" data-sim="word.toast">
                <span>{w.toast.text}</span>
                <span style={{ flex: 1 }} />
                <button className="xl-msg-x" aria-label="Close" onClick={() => wd.patch(id, (y) => ({ ...y, toast: null }))}>
                  {XI.close(10)}
                </button>
              </div>
            )}
            <div className="wd-body">
              {w.pane === "nav" && <NavPane id={id} w={w} />}
              <WordPage id={id} w={w} />
              {w.pane === "editor" && <EditorPane id={id} w={w} />}
              {(w.pane === "comments" || (w.commentDraft && !w.commentDraft.replyTo)) && <CommentsPane id={id} w={w} />}
            </div>
            <StatusBar id={id} w={w} />
          </>
        )}
        <WordDialogs id={id} w={w} />
      </div>
    </Frame>
  );
}

/* ---------- Search (Alt+Q) ---------- */

function SearchBox({ id }: { id: string }) {
  const { ctl } = useSim();
  const [q, setQ] = useState("");
  return (
    <div className="xl-search">
      {XI.search(15)}
      <input
        className="wd-field"
        data-sim="word.search"
        placeholder="Search (Alt+Q)"
        aria-label="Search"
        value={q}
        spellCheck={false}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === "Enter" && q.trim()) {
            ctl.word.message(id, "Search", `Search finds commands and help. To find "${q.trim()}" in the document itself, use Find on the Home tab (Ctrl + F).`);
            setQ("");
          }
          if (e.key === "Escape") setQ("");
        }}
      />
    </div>
  );
}

/* ---------- Navigation pane (Ctrl+F) ---------- */

function NavPane({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const [text, setText] = useState(w.nav.query);
  const [tab, setTab] = useState<"headings" | "results">(w.nav.query ? "results" : "headings");
  const hits = w.nav.query ? findAll(w.doc, w.nav.query) : [];
  const ix = index(w.doc);
  const heads = ix.order.map((pid) => paraOf(w.doc, pid)!).filter((p) => /^Heading|^Title/.test(p.style) && ix.where.get(p.id)!.zone === "body");
  return (
    <aside className="wd-pane wd-nav" data-sim="word.navPane">
      <div className="wd-pane-h">
        <b>Navigation</b>
        <button className="wd-pane-x" aria-label="Close" onClick={() => wd.setPane(id, null)}>
          {XI.close(10)}
        </button>
      </div>
      <div className="wd-nav-search">
        <input
          className="wd-field"
          data-sim="word.navSearch"
          autoFocus
          placeholder="Search document"
          value={text}
          spellCheck={false}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === "Enter") {
              wd.navSearch(id, text);
              setTab("results");
            }
            if (e.key === "Escape") wd.setPane(id, null);
          }}
        />
        {XI.search(14)}
      </div>
      {w.nav.query && (
        <div className="wd-nav-count" data-sim="word.navCount">
          {hits.length ? `Result ${Math.min(w.nav.index + 1, hits.length)} of ${hits.length}` : "No results"}
          <span style={{ flex: 1 }} />
          <button aria-label="Previous result" onClick={() => wd.navStep(id, -1)}>
            &#9650;
          </button>
          <button aria-label="Next result" data-sim="word.navNext" onClick={() => wd.navStep(id, 1)}>
            &#9660;
          </button>
        </div>
      )}
      <div className="wd-nav-tabs">
        <button data-on={tab === "headings" || undefined} onClick={() => setTab("headings")}>
          Headings
        </button>
        <button onClick={() => wd.message(id, "Pages", "Pages shows a small picture of each page, to jump between them.")}>Pages</button>
        <button data-on={tab === "results" || undefined} onClick={() => setTab("results")}>
          Results
        </button>
      </div>
      <div className="wd-nav-list">
        {tab === "headings" &&
          (heads.length ? (
            heads.map((h) => (
              <button key={h.id} className="wd-nav-head" data-level={h.style === "Heading 2" ? 2 : h.style === "Heading 3" ? 3 : 1} onClick={() => wd.setSel(id, { a: { p: h.id, o: 0 }, f: { p: h.id, o: 0 } })}>
                {finalText(h) || "(empty heading)"}
              </button>
            ))
          ) : (
            <p className="wd-pane-p">Create an interactive outline of your document. It&apos;s a great way to keep track of where you are or quickly move your content around. To get started, go to the Home tab and apply Heading styles to the headings in your document.</p>
          ))}
        {tab === "results" &&
          hits.map((h, i) => {
            const t = finalText(paraOf(w.doc, h.p)!);
            return (
              <button key={`${h.p}-${h.o}`} className="wd-nav-hit" data-on={i === w.nav.index || undefined} onClick={() => wd.setSel(id, { a: { p: h.p, o: h.o }, f: { p: h.p, o: h.o + h.len } })}>
                {t.slice(Math.max(0, h.o - 24), h.o)}
                <b>{t.slice(h.o, h.o + h.len)}</b>
                {t.slice(h.o + h.len, h.o + h.len + 40)}
              </button>
            );
          })}
      </div>
    </aside>
  );
}

/* ---------- Editor pane (Review > Spelling & Grammar) ---------- */

function EditorPane({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const list = docIssues(w.doc);
  const is = list[Math.min(w.editor.index, list.length - 1)];
  const spelling = list.filter((x) => x.kind === "spelling").length;
  const grammar = list.length - spelling;
  return (
    <aside className="wd-pane wd-editor" data-sim="word.editorPane">
      <div className="wd-pane-h">
        <b>Editor</b>
        <button className="wd-pane-x" aria-label="Close" data-sim="word.editor.close" onClick={() => wd.setPane(id, null)}>
          {XI.close(10)}
        </button>
      </div>
      {!is || w.editor.done ? (
        <div className="wd-ed-done" data-sim="word.editor.done">
          <div className="wd-ed-score">100%</div>
          <p>
            <b>You&apos;ve finished reviewing.</b>
          </p>
          <p className="wd-pane-p">Spelling and grammar checks are complete. Read it through once more yourself: a checker cannot tell whether a name or a number is right.</p>
          <button className="wd-btn" data-sim="word.editor.ok" onClick={() => wd.setPane(id, null)}>
            OK
          </button>
        </div>
      ) : (
        <div className="wd-ed-issue" data-sim="word.editor.issue">
          <div className="wd-ed-counts">
            <span>
              Spelling <b>{spelling}</b>
            </span>
            <span>
              Grammar <b>{grammar}</b>
            </span>
          </div>
          <h3>{is.kind === "spelling" ? "Spelling" : "Grammar"}</h3>
          <p className="wd-pane-p">{is.note}</p>
          <div className="wd-ed-context" data-sim="word.editor.context">
            <ContextLine w={w} p={is.p} o={is.o} len={is.len} kind={is.kind} />
          </div>
          <div className="wd-ed-h">Suggestions</div>
          {is.suggestions.map((sg, k) => (
            <button key={k} className="wd-ed-sug" data-sim={`word.editor.suggestion.${k}`} onClick={() => wd.fixIssue(id, is, sg, "editor")}>
              <b>{sg === "" ? "Delete Repeated Word" : sg}</b>
            </button>
          ))}
          <button className="wd-ed-link" data-sim="word.editor.ignoreOnce" onClick={() => wd.ignoreIssue(id, is, false)}>
            Ignore Once
          </button>
          {is.kind === "spelling" && (
            <>
              <button className="wd-ed-link" data-sim="word.editor.ignoreAll" onClick={() => wd.ignoreIssue(id, is, true)}>
                Ignore All
              </button>
              <button className="wd-ed-link" data-sim="word.editor.addDict" onClick={() => wd.ignoreIssue(id, is, true)}>
                Add to Dictionary
              </button>
            </>
          )}
          <div className="wd-ed-nav">
            <button aria-label="Previous issue" disabled={w.editor.index <= 0} onClick={() => wd.showIssue(id, w.editor.index - 1)}>
              &#8249;
            </button>
            <span>
              {Math.min(w.editor.index + 1, list.length)} of {list.length}
            </span>
            <button aria-label="Next issue" disabled={w.editor.index >= list.length - 1} onClick={() => wd.showIssue(id, w.editor.index + 1)}>
              &#8250;
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

function ContextLine({ w, p, o, len, kind }: { w: WordState; p: string; o: number; len: number; kind: "spelling" | "grammar" }) {
  const t = paraOf(w.doc, p) ? paraOf(w.doc, p)!.runs.map((r) => r.t).join("") : "";
  const s = Math.max(0, t.lastIndexOf(" ", Math.max(0, o - 30)));
  return (
    <span>
      {s > 0 && "..."}
      {t.slice(s, o)}
      <u data-kind={kind}>{t.slice(o, o + len)}</u>
      {t.slice(o + len, o + len + 50)}
      {o + len + 50 < t.length && "..."}
    </span>
  );
}

/* ---------- Comments pane (new comment box) ---------- */

function CommentsPane({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const d = w.commentDraft;
  return (
    <aside className="wd-pane wd-cmpane" data-sim="word.commentsPane">
      <div className="wd-pane-h">
        <b>Comments</b>
        <button className="wd-pane-x" aria-label="Close" onClick={() => (wd.cancelDraft(id), w.pane === "comments" && wd.setPane(id, null))}>
          {XI.close(10)}
        </button>
      </div>
      {d && !d.replyTo && (
        <div className="wd-cm wd-cm-new" data-active>
          <div className="wd-cm-head">
            <span className="wd-cm-av" data-me>
              JM
            </span>
            <span className="wd-cm-who">
              <b>Jordan Miles</b>
            </span>
          </div>
          <textarea
            className="wd-field"
            data-sim="word.comment.newBox"
            autoFocus
            placeholder="Start a conversation"
            value={d.text}
            onChange={(e) => wd.setDraft(id, e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter" && e.ctrlKey) wd.postDraft(id);
              if (e.key === "Escape") wd.cancelDraft(id);
            }}
          />
          <div className="wd-cm-actions">
            <button className="wd-post" data-sim="word.comment.post" aria-label="Post comment" disabled={!d.text.trim()} onClick={() => wd.postDraft(id)}>
              {WI.send(14)}
            </button>
            <button className="wd-cancel" aria-label="Cancel" onClick={() => wd.cancelDraft(id)}>
              &#10005;
            </button>
          </div>
          <small className="wd-tip">Tip: Press Ctrl+Enter to post.</small>
        </div>
      )}
      <div className="wd-cm-list">
        {w.doc.comments.length === 0 && !d && <p className="wd-pane-p">There are no comments in this document. Select some text, then select New Comment.</p>}
        {w.doc.comments.map((c) => (
          <div key={c.id} className="wd-cm-row" data-resolved={c.resolved || undefined}>
            <b>{c.author}</b>: {c.text}
            {c.replies.length > 0 && <small> ({c.replies.length} repl{c.replies.length === 1 ? "y" : "ies"})</small>}
            {c.resolved && <small> Resolved</small>}
          </div>
        ))}
      </div>
    </aside>
  );
}

/* ---------- status bar ---------- */

function StatusBar({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const text = w.start ? "" : index(w.doc).order.map((p) => finalText(paraOf(w.doc, p)!)).join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  const issues = w.start ? 0 : docIssues(w.doc).length;
  const box = pageBox(w.doc);
  void box;
  const zoomPos = w.zoom <= 100 ? ((w.zoom - 10) / 90) * 50 : 50 + ((w.zoom - 100) / 400) * 50;
  return (
    <div className="xl-status wd-status">
      <span className="xl-st-item" data-sim="word.status.page">
        Page 1 of {Math.max(1, document.querySelectorAll(`[data-win-id="${id}"] .wd-sheet`).length)}
      </span>
      <span className="xl-st-item" data-sim="word.status.words">
        {words} word{words === 1 ? "" : "s"}
      </span>
      <button className="xl-st-item wd-st-proof" data-sim="word.status.proofing" title={issues ? "Proofing errors were found. Select to correct them." : "No proofing errors"} onClick={() => wd.openEditor(id)}>
        {WI.spelling(15)}
        {issues ? <span className="wd-st-x">&#10005;</span> : null}
      </button>
      <span className="xl-st-item">English (United Kingdom)</span>
      {w.doc.track && (
        <span className="xl-st-item" data-sim="word.status.track">
          Track Changes: On
        </span>
      )}
      <span className="xl-st-item xl-st-access" title="Accessibility: Good to go">
        {XI.access(14)} Accessibility: Good to go
      </span>
      <span style={{ flex: 1 }} />
      <button className="xl-st-btn" title="Focus" onClick={() => wd.message(id, "Focus", "Focus hides everything but the page, so you can write without distractions. Press Esc to come back.")}>
        {WI.focus(15)} Focus
      </button>
      <span className="xl-st-views">
        <button title="Read Mode" aria-label="Read Mode" onClick={() => wd.message(id, "Read Mode", "Read Mode shows the document full screen for reading. Press Esc to come back.")}>
          {WI.readMode(15)}
        </button>
        <button title="Print Layout" aria-label="Print Layout" data-on="true">
          {WI.printLayout(15)}
        </button>
        <button title="Web Layout" aria-label="Web Layout" onClick={() => wd.message(id, "Web Layout", "Web Layout shows the document as a web page, without page breaks.")}>
          {WI.webLayout(15)}
        </button>
      </span>
      <span className="xl-zoom">
        <button aria-label="Zoom Out" data-sim="word.zoomOut" onClick={() => wd.setZoom(id, Math.ceil(w.zoom / 10) * 10 - 10)}>
          {XI.minus(10)}
        </button>
        <span className="xl-zoom-track" data-sim="word.zoomSlider">
          <i className="xl-zoom-mid" />
          <i className="xl-zoom-thumb" style={{ left: `${zoomPos}%` }} />
        </span>
        <button aria-label="Zoom In" data-sim="word.zoomIn" onClick={() => wd.setZoom(id, Math.floor(w.zoom / 10) * 10 + 10)}>
          {XI.plus(11)}
        </button>
        <button className="xl-zoom-pct" data-sim="word.zoomPct" onClick={() => wd.setZoom(id, 100)}>
          {w.zoom}%
        </button>
      </span>
    </div>
  );
}

/* ---------- dialogs ---------- */

function Box({ title, children, foot, onClose, width = 420, sim }: { title: string; children: React.ReactNode; foot: React.ReactNode; onClose: () => void; width?: number; sim: string }) {
  return (
    <>
      <div className="xl-dlg-back" />
      <div className="xl-dlg wd-dlg" style={{ width }} data-sim={sim} role="dialog" aria-label={title}>
        <div className="xl-dlg-title">
          <span>{title}</span>
          <span style={{ flex: 1 }} />
          <button className="xl-dlg-x" aria-label="Close" onClick={onClose}>
            {XI.close(10)}
          </button>
        </div>
        <div className="xl-dlg-body">{children}</div>
        <div className="xl-dlg-foot">{foot}</div>
      </div>
    </>
  );
}
const Btn = ({ label, onClick, primary, sim, disabled }: { label: string; onClick: () => void; primary?: boolean; sim: string; disabled?: boolean }) => (
  <button className="xl-btn" data-primary={primary || undefined} data-sim={sim} onClick={onClick} disabled={disabled}>
    {label}
  </button>
);

function WordDialogs({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const d = w.dialog;
  if (!d) return null;
  if (d.kind === "message")
    return (
      <Box title={d.title} sim="word.dialog.message" onClose={() => wd.closeDialog(id, d.buttons.find((b) => ["cancel", "no", "ok"].includes(b.id))?.id)} foot={d.buttons.map((b) => <Btn key={b.id} label={b.label} primary={b.primary} sim={`word.dialog.${b.id}`} onClick={() => wd.closeDialog(id, b.id)} />)}>
        <p className="wd-dlg-p">{d.body}</p>
      </Box>
    );
  if (d.kind === "replace") return <ReplaceBox id={id} w={w} />;
  if (d.kind === "save") return <SaveBox id={id} w={w} />;
  if (d.kind === "date") {
    const list = wd.dateFormats();
    return (
      <Box
        title="Date and Time"
        sim="word.dialog.date"
        width={380}
        onClose={() => wd.setDialog(id, null)}
        foot={
          <>
            <Btn label="OK" primary sim="word.date.ok" onClick={() => wd.insertDate(id, list[d.pick] ?? list[0])} />
            <Btn label="Cancel" sim="word.date.cancel" onClick={() => wd.setDialog(id, null)} />
          </>
        }
      >
        <div className="wd-dlg-label">Available formats:</div>
        <div className="wd-datelist" data-sim="word.date.list">
          {list.map((t, i) => (
            <button key={t} data-on={i === d.pick || undefined} data-sim={`word.date.format.${i}`} onClick={() => wd.setDialog(id, { kind: "date", pick: i })} onDoubleClick={() => wd.insertDate(id, t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="wd-dlg-label">Language: English (United Kingdom)</div>
      </Box>
    );
  }
  if (d.kind === "table")
    return (
      <Box
        title="Insert Table"
        sim="word.dialog.table"
        width={320}
        onClose={() => wd.setDialog(id, null)}
        foot={
          <>
            <Btn label="OK" primary sim="word.tableDlg.ok" onClick={() => (wd.setDialog(id, null), wd.insertTable(id, d.rows, d.cols, "dialog"))} />
            <Btn label="Cancel" sim="word.tableDlg.cancel" onClick={() => wd.setDialog(id, null)} />
          </>
        }
      >
        <div className="wd-dlg-label">Table size</div>
        <label className="wd-dlg-row">
          Number of columns:
          <input className="wd-field" type="number" min={1} max={63} value={d.cols} data-sim="word.tableDlg.cols" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => wd.setDialog(id, { ...d, cols: Math.max(1, Math.min(63, Number(e.target.value) || 1)) })} />
        </label>
        <label className="wd-dlg-row">
          Number of rows:
          <input className="wd-field" type="number" min={1} max={99} value={d.rows} data-sim="word.tableDlg.rows" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => wd.setDialog(id, { ...d, rows: Math.max(1, Math.min(99, Number(e.target.value) || 1)) })} />
        </label>
      </Box>
    );
  return null;
}

function ReplaceBox({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const d = w.dialog;
  if (d?.kind !== "replace") return null;
  const setD = (p: Partial<typeof d>) => wd.setDialog(id, { ...d, ...p });
  return (
    <Box
      title="Find and Replace"
      sim="word.dialog.replace"
      width={460}
      onClose={() => wd.setDialog(id, null)}
      foot={
        <>
          {d.tab === "replace" && <Btn label="Replace" sim="word.replace.one" onClick={() => wd.replaceOne(id)} disabled={!d.query} />}
          {d.tab === "replace" && <Btn label="Replace All" sim="word.replace.all" onClick={() => wd.replaceAll(id)} disabled={!d.query} />}
          <Btn label="Find Next" primary sim="word.replace.findNext" onClick={() => wd.findNext(id)} disabled={!d.query} />
          <Btn label="Cancel" sim="word.replace.cancel" onClick={() => wd.setDialog(id, null)} />
        </>
      }
    >
      <div className="wd-dtabs">
        {(["find", "replace", "goto"] as const).map((t) => (
          <button key={t} data-on={d.tab === t || undefined} data-sim={`word.replace.tab.${t}`} onClick={() => setD({ tab: t, note: null })}>
            {t === "find" ? "Find" : t === "replace" ? "Replace" : "Go To"}
          </button>
        ))}
      </div>
      {d.tab === "goto" ? (
        <p className="wd-dlg-p">Go To jumps to a page, heading or comment. Type a page number and press Enter.</p>
      ) : (
        <>
          <label className="wd-dlg-row">
            Find what:
            <input
              className="wd-field"
              data-sim="word.replace.find"
              autoFocus
              value={d.query}
              spellCheck={false}
              onChange={(e) => setD({ query: e.target.value, note: null })}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") wd.findNext(id);
                if (e.key === "Escape") wd.setDialog(id, null);
              }}
            />
          </label>
          {d.tab === "replace" && (
            <label className="wd-dlg-row">
              Replace with:
              <input
                className="wd-field"
                data-sim="word.replace.with"
                value={d.repl}
                spellCheck={false}
                onChange={(e) => setD({ repl: e.target.value, note: null })}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Escape") wd.setDialog(id, null);
                }}
              />
            </label>
          )}
          <div className="wd-dlg-checks">
            <label onClick={() => setD({ matchCase: !d.matchCase })} data-sim="word.replace.matchCase">
              <input type="checkbox" readOnly checked={d.matchCase} /> Match case
            </label>
            <label onClick={() => setD({ wholeWord: !d.wholeWord })} data-sim="word.replace.wholeWord">
              <input type="checkbox" readOnly checked={d.wholeWord} /> Find whole words only
            </label>
          </div>
          {d.note && (
            <p className="wd-dlg-note" data-sim="word.replace.note">
              {d.note}
            </p>
          )}
        </>
      )}
    </Box>
  );
}

function SaveBox({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const d = w.dialog;
  const [name, setName] = useState(d?.kind === "save" ? d.name : "");
  const [folder, setFolder] = useState("Documents");
  if (d?.kind !== "save") return null;
  const folders = wd.saveFolders();
  if (d.closing && !d.isNew)
    return (
      <Box
        title="Microsoft Word"
        sim="word.dialog.savePrompt"
        width={440}
        onClose={() => wd.saveDialogOk(id, name, folder, "cancel")}
        foot={
          <>
            <Btn label="Save" primary sim="word.savePrompt.save" onClick={() => wd.saveDialogOk(id, name, folder, "save")} />
            <Btn label="Don't Save" sim="word.savePrompt.dontSave" onClick={() => wd.saveDialogOk(id, name, folder, "dontSave")} />
            <Btn label="Cancel" sim="word.savePrompt.cancel" onClick={() => wd.saveDialogOk(id, name, folder, "cancel")} />
          </>
        }
      >
        <p className="wd-dlg-p">Do you want to save changes to {w.name}?</p>
      </Box>
    );
  return (
    <Box
      title={d.closing ? "Microsoft Word" : "Save this file"}
      sim="word.dialog.save"
      width={460}
      onClose={() => wd.saveDialogOk(id, name, folder, "cancel")}
      foot={
        d.closing ? (
          <>
            <Btn label="Save" primary sim="word.savePrompt.save" onClick={() => wd.saveDialogOk(id, name, folder, "save")} />
            <Btn label="Don't Save" sim="word.savePrompt.dontSave" onClick={() => wd.saveDialogOk(id, name, folder, "dontSave")} />
            <Btn label="Cancel" sim="word.savePrompt.cancel" onClick={() => wd.saveDialogOk(id, name, folder, "cancel")} />
          </>
        ) : (
          <>
            <Btn label="Save" primary sim="word.saveBox.save" onClick={() => wd.saveDialogOk(id, name, folder)} />
            <Btn label="Cancel" sim="word.saveBox.cancel" onClick={() => wd.saveDialogOk(id, name, folder, "cancel")} />
          </>
        )
      }
    >
      {d.closing && <p className="wd-dlg-p">Want to save your changes to this file?</p>}
      <label className="wd-dlg-row wd-dlg-col">
        File name
        <span className="wd-dlg-inrow">
          <input
            className="wd-field"
            data-sim="word.saveBox.name"
            value={name}
            spellCheck={false}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") wd.saveDialogOk(id, name, folder);
            }}
          />
          <span className="xl-muted">.docx</span>
        </span>
      </label>
      <label className="wd-dlg-row wd-dlg-col">
        Choose a location
        <select className="wd-field" data-sim="word.saveBox.folder" value={folder} onChange={(e) => setFolder(e.target.value)}>
          {folders.map((f) => (
            <option key={f} value={f}>
              {f.split("/").join(" > ")}
            </option>
          ))}
        </select>
      </label>
      <button
        className="xl-link"
        data-sim="word.saveBox.more"
        onClick={() => {
          wd.setDialog(id, null);
          wd.saveAsDialog(id);
          if (d.closing) wd.patch(id, (x) => ({ ...x, closing: true }));
        }}
      >
        More save options...
      </button>
    </Box>
  );
}

/* ---------- File (Backstage) ---------- */

const NAV: { id: WdBackstage; label: string; icon: React.ReactNode }[] = [
  { id: "home", label: "Home", icon: XI.home(18) },
  { id: "new", label: "New", icon: XI.file(18) },
  { id: "open", label: "Open", icon: XI.open(18) },
];
const NAV2: { id: WdBackstage; label: string }[] = [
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

function WordBackstage({ id, w }: { id: string; w: WordState }) {
  const { ctl, clock } = useSim();
  const wd = ctl.word;
  const page = w.backstage ?? "home";
  const go = (p: WdBackstage) => {
    if (p === "save") {
      wd.closeBackstage(id);
      wd.save(id);
      return;
    }
    if (p === "close") {
      wd.closeBackstage(id);
      ctl.closeWin(id);
      return;
    }
    wd.openBackstage(id, p);
  };
  return (
    <div className="xl-bs wd-bs" data-sim="word.backstage">
      <nav className="xl-bs-nav">
        {!w.start && (
          <button className="xl-bs-back" data-sim="word.bs.back" aria-label="Back" onClick={() => wd.closeBackstage(id)}>
            {XI.back(30)}
          </button>
        )}
        {w.start && <div className="xl-bs-brand">Word</div>}
        {NAV.map((n) => (
          <button key={n.id} className="xl-bs-item" data-on={page === n.id || undefined} data-sim={`word.bs.${n.id}`} onClick={() => go(n.id)}>
            <span className="xl-bs-ico">{n.icon}</span>
            {n.label}
          </button>
        ))}
        {!w.start && <div className="xl-bs-sep" />}
        {!w.start &&
          NAV2.map((n) => (
            <button key={n.id} className="xl-bs-item xl-bs-plain" data-on={page === n.id || undefined} data-sim={`word.bs.${n.id}`} onClick={() => go(n.id)}>
              {n.label}
            </button>
          ))}
        <span style={{ flex: 1 }} />
        <button className="xl-bs-item xl-bs-plain" onClick={() => wd.message(id, "Account", "Signed in as Jordan Miles (Northfield Supplies). Microsoft 365 apps for business.")}>
          Account
        </button>
        <button className="xl-bs-item xl-bs-plain" onClick={() => wd.message(id, "Feedback", "Feedback sends a comment to Microsoft about Word.")}>
          Feedback
        </button>
        <button className="xl-bs-item xl-bs-plain" onClick={() => wd.message(id, "Options", "Word Options change how Word works, such as the proofing language and where files are saved. Your IT team usually sets these.")}>
          Options
        </button>
      </nav>
      <div className="xl-bs-main">
        {page === "home" && (
          <div className="xl-bs-page">
            <h1>{greeting(clock)}</h1>
            <h2>New</h2>
            <NewTiles id={id} />
            <div className="xl-bs-tabsrow">
              <span data-on="true">Recent</span>
              <span>Pinned</span>
              <span>Shared with Me</span>
            </div>
            <RecentList id={id} />
          </div>
        )}
        {page === "new" && (
          <div className="xl-bs-page">
            <h1>New</h1>
            <NewTiles id={id} all />
          </div>
        )}
        {page === "open" && (
          <div className="xl-bs-page">
            <h1>Open</h1>
            <div className="xl-bs-split">
              <div className="xl-bs-places">
                <button className="xl-bs-place" data-on="true">
                  {XI.clock(22)} Recent
                </button>
                <button className="xl-bs-place" onClick={() => wd.message(id, "OneDrive", "OneDrive keeps your files online so they open on any computer. The practice computer keeps files on this PC.")}>
                  {XI.dataGet(22)} OneDrive - Northfield Supplies
                </button>
                <button className="xl-bs-place" data-sim="word.bs.thisPc" onClick={() => wd.openDialog(id)}>
                  {XI.window(22)} This PC
                </button>
                <button className="xl-bs-place" data-sim="word.bs.browse" onClick={() => wd.openDialog(id)}>
                  {XI.folder(22)} Browse
                </button>
              </div>
              <div className="xl-bs-right">
                <RecentList id={id} limit={16} />
              </div>
            </div>
          </div>
        )}
        {page === "info" && <InfoPage id={id} w={w} />}
        {page === "saveAs" && <SaveAsPage id={id} w={w} />}
        {page === "print" && <PrintPage id={id} w={w} />}
        {page === "share" && (
          <div className="xl-bs-page">
            <h1>Share</h1>
            <p className="xl-bs-p">Share sends this document to colleagues. To share it today, save it, then attach it to an email in Outlook. To send a copy that can&apos;t be changed, make a PDF first: Export, Create PDF/XPS Document.</p>
          </div>
        )}
        {page === "export" && (
          <div className="xl-bs-page">
            <h1>Export</h1>
            <div className="xl-bs-split">
              <div>
                <button className="xl-bs-info" data-sim="word.bs.createPdf" onClick={() => wd.pdfDialog(id)}>
                  <span className="xl-bs-info-ico">{WI.pdf(30)}</span>
                  <span>
                    <b>Create PDF/XPS Document</b>
                    <small>Preserves layout, formatting, fonts and images. Content can&apos;t be easily changed. Free viewers are available on the web.</small>
                  </span>
                </button>
                <button
                  className="xl-bs-info"
                  data-sim="word.bs.changeType"
                  onClick={() => {
                    wd.saveAsDialog(id);
                    ctl.set((s) => (s.fileDialog ? { ...s, fileDialog: { ...s.fileDialog, type: "dotx" } } : s));
                  }}
                >
                  <span className="xl-bs-info-ico">{XI.file(30)}</span>
                  <span>
                    <b>Change File Type</b>
                    <small>Save as a Word Template (*.dotx): a starting point for new documents.</small>
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function NewTiles({ id, all }: { id: string; all?: boolean }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const tpls = wd.templates();
  return (
    <div className="xl-bs-tiles">
      <button className="xl-bs-tile" data-sim="word.bs.blank" onClick={() => wd.blank(id)}>
        <span className="xl-bs-thumb wd-thumb">
          <svg width="108" height="140" viewBox="0 0 108 140" aria-hidden="true">
            <rect width="108" height="140" fill="#fff" />
          </svg>
        </span>
        <span>Blank document</span>
      </button>
      {tpls.map((t) => (
        <button key={t.id} className="xl-bs-tile" data-sim={`word.bs.template.${t.name}`} onClick={() => wd.fromTemplate(t.id, id)}>
          <span className="xl-bs-thumb wd-thumb">
            <svg width="108" height="140" viewBox="0 0 108 140" aria-hidden="true">
              <rect width="108" height="140" fill="#fff" />
              <rect x="10" y="10" width="54" height="7" rx="1" fill="#1F4E79" />
              <rect x="10" y="20" width="80" height="3" rx="1" fill="#A6A6A6" />
              {[40, 48, 56, 70, 78, 86, 94].map((y) => (
                <rect key={y} x="10" y={y} width={y > 66 ? 86 : 40} height="3" rx="1" fill="#D0D0D0" />
              ))}
              <rect x="10" y="128" width="88" height="2" rx="1" fill="#A6A6A6" />
            </svg>
          </span>
          <span>{t.name}</span>
        </button>
      ))}
      {(all ? ["Simple letter", "Single spaced (blank)", "Report", "Meeting minutes"] : ["Single spaced (blank)", "Report"]).map((t) => (
        <button key={t} className="xl-bs-tile" onClick={() => wd.message(id, t, `${t} is a ready-made document from Microsoft's templates. At work, your team keeps its own templates, such as the company letterhead.`)}>
          <span className="xl-bs-thumb wd-thumb">
            <svg width="108" height="140" viewBox="0 0 108 140" aria-hidden="true">
              <rect width="108" height="140" fill="#fff" />
              <rect x="10" y="14" width="60" height="8" rx="1" fill="#156082" />
              {[32, 40, 48, 56, 64, 72].map((y) => (
                <rect key={y} x="10" y={y} width="86" height="3" rx="1" fill="#D9D9D9" />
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
  const wd = ctl.word;
  const list = wd.recent(limit);
  return (
    <div className="xl-bs-recent">
      <div className="xl-bs-rh">
        <span>Name</span>
        <span>Date modified</span>
      </div>
      {list.length === 0 && <p className="xl-bs-p">No recent documents.</p>}
      {list.map((f) => (
        <button key={f.id} className="xl-bs-row" data-sim={`word.bs.recent.${f.name}`} onClick={() => wd.openFile(f.id, id, true)}>
          <span className="xl-bs-fico">{f.name.endsWith(".dotx") ? WI.templateFile(26) : WI.docFile(26)}</span>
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

function InfoPage({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const node = w.fileId ? getNode(ctl.get().fs, w.fileId) : undefined;
  const words = index(w.doc)
    .order.map((p) => finalText(paraOf(w.doc, p)!))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return (
    <div className="xl-bs-page">
      <h1>Info</h1>
      <p className="xl-bs-sub">{w.name}</p>
      <div className="xl-bs-split">
        <div>
          {[
            ["Protect Document", "Control what types of changes people can make to this document."],
            ["Inspect Document", "Before publishing this file, be aware that it contains comments, tracked changes, document properties and the author's name."],
            ["Version History", "Files saved on this PC keep no version history; files in OneDrive and SharePoint do."],
          ].map(([t, b]) => (
            <button key={t} className="xl-bs-info" onClick={() => ctl.word.message(id, t, b)}>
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
            <dt>Words</dt>
            <dd>{words}</dd>
            <dt>Template</dt>
            <dd>{w.fromTemplate ? w.fromTemplate.split("/").pop() : "Normal"}</dd>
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

function SaveAsPage({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const wd = ctl.word;
  const [name, setName] = useState(baseName(w.name));
  const [folder, setFolder] = useState(() => {
    const fs = ctl.get().fs;
    const n = w.fileId ? getNode(fs, w.fileId) : undefined;
    return n?.parent ? pathOfQuick(ctl, n.parent) : "Documents";
  });
  const [type, setType] = useState<"docx" | "dotx" | "pdf">(w.editingTemplate ? "dotx" : "docx");
  const folders = wd.saveFolders();
  if (!folders.includes(folder)) folders.unshift(folder);
  const save = () => {
    const fs = ctl.get().fs;
    const f = Object.values(fs.nodes).find((n) => n.kind === "folder" && pathOfQuick(ctl, n.id) === folder);
    if (!f || !name.trim()) return;
    const file = `${name.trim().replace(/\.(docx|dotx|pdf)$/i, "")}.${type}`;
    const write = (replace: boolean) => (type === "pdf" ? wd.writePdfFile(id, f.id, file, replace) : wd.writeTo(id, f.id, file, type, replace, "saveAs"));
    const r = write(false);
    if (r === "clash") wd.message(id, "Confirm Save As", `${file} already exists.\nDo you want to replace it?`, [{ id: "yes", label: "Yes", primary: true, run: () => write(true) }, { id: "no", label: "No" }], "warning");
  };
  return (
    <div className="xl-bs-page">
      <h1>Save As</h1>
      <div className="xl-bs-split">
        <div className="xl-bs-places">
          <button className="xl-bs-place">{XI.clock(22)} Recent</button>
          <button className="xl-bs-place" onClick={() => wd.message(id, "OneDrive", "OneDrive keeps your files online so they open on any computer. The practice computer keeps files on this PC.")}>
            {XI.dataGet(22)} OneDrive - Northfield Supplies
          </button>
          <button className="xl-bs-place" data-on="true">
            {XI.window(22)} This PC
          </button>
          <button className="xl-bs-place" data-sim="word.bs.saveAsBrowse" onClick={() => wd.saveAsDialog(id)}>
            {XI.folder(22)} Browse
          </button>
        </div>
        <div className="xl-bs-right xl-bs-saveform">
          <label>
            <span className="xl-muted">{folder.split("/").join(" » ")}</span>
            <select data-sim="word.bs.saveFolder" value={folder} onChange={(e) => setFolder(e.target.value)}>
              {folders.map((f) => (
                <option key={f} value={f}>
                  {f.split("/").join(" » ")}
                </option>
              ))}
            </select>
          </label>
          <div className="xl-bs-saverow">
            <input
              data-sim="word.bs.saveName"
              value={name}
              spellCheck={false}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") save();
              }}
            />
            <select data-sim="word.bs.saveType" value={type} onChange={(e) => setType(e.target.value as "docx" | "dotx" | "pdf")}>
              <option value="docx">Word Document (*.docx)</option>
              <option value="dotx">Word Template (*.dotx)</option>
              <option value="pdf">PDF (*.pdf)</option>
            </select>
            <button className="xl-bs-savebtn" data-sim="word.bs.saveButton" onClick={save}>
              {XI.save(18)} Save
            </button>
          </div>
          <button className="xl-link" onClick={() => wd.saveAsDialog(id)}>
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

function PrintPage({ id, w }: { id: string; w: WordState }) {
  const { ctl } = useSim();
  const box = pageBox(w.doc);
  return (
    <div className="xl-bs-page xl-bs-print">
      <div className="xl-bs-printleft">
        <h1>Print</h1>
        <div className="xl-bs-printtop">
          <button className="xl-bs-printbtn" data-sim="word.bs.printButton" onClick={() => ctl.word.message(id, "Print", "On a work computer this sends the document to the office printer you chose. The practice computer does not print, so nothing is wasted.")}>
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
        {["Print All Pages", "Print One Sided", "Collated", w.doc.page.orient === "landscape" ? "Landscape Orientation" : "Portrait Orientation", "A4", `${w.doc.page.margins[0].toUpperCase()}${w.doc.page.margins.slice(1)} Margins`, "1 Page Per Sheet"].map((t) => (
          <div key={t} className="xl-bs-printer">
            {t}
          </div>
        ))}
        <p className="xl-bs-p xl-muted">The preview shows the document as it will print: tracked changes and comments print as they are shown on screen.</p>
      </div>
      <div className="xl-bs-preview" data-sim="word.bs.printPreview">
        <PrintPreview w={w} scale={0.5} />
        <div className="xl-bs-pagecount">1 of 1</div>
      </div>
      <span hidden>{box.w}</span>
    </div>
  );
}

/** The first page drawn small and read-only (Print preview). */
export function PrintPreview({ w, scale }: { w: WordState; scale: number }) {
  const box = pageBox(w.doc);
  const ix = index(w.doc);
  return (
    <div className="wd-preview" style={{ width: box.w * scale, height: box.h * scale }}>
      <div className="wd-preview-inner" style={{ width: box.w, height: box.h, transform: `scale(${scale})`, padding: `${box.m.t}px ${box.m.r}px ${box.m.b}px ${box.m.l}px` }}>
        {w.doc.header.map((p) => (
          <div key={p.id} className="wd-p wd-prev-hf" style={{ textAlign: p.align }}>
            {finalText(p)}
          </div>
        ))}
        {w.doc.blocks.map((b) =>
          b.kind === "p" ? (
            <div key={b.id} className="wd-p" data-style={b.style} data-list={b.list?.kind} style={{ textAlign: b.align }}>
              {finalText(b) || " "}
            </div>
          ) : b.kind === "table" ? (
            <table key={b.id} className="wd-table">
              <tbody>
                {b.rows.map((r, i) => (
                  <tr key={i}>
                    {r.map((c) => (
                      <td key={c.id}>{finalText(c)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : null,
        )}
        <span hidden>{ix.order.length}</span>
      </div>
    </div>
  );
}
