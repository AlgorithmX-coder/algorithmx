"use client";

/* Notepad (Windows 11): tabs with the unsaved dot, File / Edit / View
 * menus with real shortcuts, a text area backed by the undo/redo reducer,
 * the simulated clipboard, a status bar, and the "save changes?" prompt. */

import { useEffect, useLayoutEffect, useRef, type KeyboardEvent as RKeyboardEvent, type MouseEvent as RMouseEvent } from "react";
import { useSim } from "./ctx";
import { Frame } from "./Frame";
import { Ico, NotepadGlyph } from "./icons";
import { canRedo, canUndo, caretPos, isDirty, selectedText } from "./notepadDoc";
import type { MenuItem, NotepadState } from "./types";
import type { Win } from "./wm";

export function Notepad({ win }: { win: Win }) {
  const { ctl, s, toDesign } = useSim();
  const np = s.apps[win.id] as NotepadState | undefined;
  const ta = useRef<HTMLTextAreaElement>(null);
  const focused = s.wm.focus === win.id && !win.minimised;
  const tab = np && np.kind === "notepad" ? np.tabs[np.active] : undefined;
  const doc = tab?.doc;

  // Keep the caret where the document says (after undo, paste, select all).
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el || !doc) return;
    if (el.value === doc.text && (el.selectionStart !== doc.sel.start || el.selectionEnd !== doc.sel.end) && document.activeElement === el) {
      el.setSelectionRange(doc.sel.start, doc.sel.end);
    }
  });
  // Focus the text when the window comes to the front or the tab changes.
  useEffect(() => {
    if (focused && !np?.prompt && !s.fileDialog && !s.dialogs.length && !s.start.open && !s.menu) {
      const el = ta.current;
      if (el && document.activeElement !== el && !document.activeElement?.closest(".w11-np-menubar")) {
        el.focus({ preventScroll: true });
        if (doc) el.setSelectionRange(doc.sel.start, doc.sel.end);
      }
    }
  }, [focused, tab?.id, np?.prompt, s.fileDialog, s.dialogs.length, s.start.open, s.menu]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!np || np.kind !== "notepad" || !tab || !doc) return null;
  const now = () => Date.now();
  const hasSel = doc.sel.start !== doc.sel.end;
  const clipHasText = !!s.clip;

  const fileItems = (): MenuItem[] => [
    { id: "file.newTab", label: "New tab", shortcut: "Ctrl+N", run: () => ctl.npNewTab(win.id) },
    { id: "file.newWindow", label: "New window", shortcut: "Ctrl+Shift+N", run: () => ctl.openNotepad() },
    { id: "file.open", label: "Open", shortcut: "Ctrl+O", run: () => ctl.openFileDialog(win.id, "open") },
    { id: "file.save", label: "Save", shortcut: "Ctrl+S", run: () => ctl.npSave(win.id) },
    { id: "file.saveAs", label: "Save as", shortcut: "Ctrl+Shift+S", run: () => ctl.openFileDialog(win.id, "save") },
    { id: "file.saveAll", label: "Save all", shortcut: "Ctrl+Alt+S", run: () => ctl.npSave(win.id) },
    { id: "s1", sep: true },
    { id: "file.pageSetup", label: "Page setup", run: () => ctl.info("pageSetup") },
    { id: "file.print", label: "Print", shortcut: "Ctrl+P", run: () => ctl.info("print") },
    { id: "s2", sep: true },
    { id: "file.closeTab", label: "Close tab", shortcut: "Ctrl+W", run: () => ctl.npCloseTab(win.id, tab.id) },
    { id: "file.closeWindow", label: "Close window", shortcut: "Ctrl+Shift+W", run: () => ctl.closeWin(win.id) },
    { id: "file.exit", label: "Exit", run: () => ctl.closeWin(win.id) },
  ];
  const editItems = (): MenuItem[] => [
    { id: "edit.undo", label: "Undo", shortcut: "Ctrl+Z", disabled: !canUndo(doc), run: () => ctl.docDo(win.id, { type: "undo" }) },
    { id: "edit.redo", label: "Redo", shortcut: "Ctrl+Y", disabled: !canRedo(doc), run: () => ctl.docDo(win.id, { type: "redo" }) },
    { id: "s1", sep: true },
    { id: "edit.cut", label: "Cut", shortcut: "Ctrl+X", disabled: !hasSel, run: () => ctl.npCopy(win.id, true) },
    { id: "edit.copy", label: "Copy", shortcut: "Ctrl+C", disabled: !hasSel, run: () => ctl.npCopy(win.id) },
    { id: "edit.paste", label: "Paste", shortcut: "Ctrl+V", disabled: !clipHasText, run: () => ctl.npPaste(win.id) },
    { id: "edit.delete", label: "Delete", shortcut: "Del", disabled: !hasSel, run: () => ctl.docDo(win.id, { type: "deleteSel", now: now() }) },
    { id: "s2", sep: true },
    { id: "edit.find", label: "Find", shortcut: "Ctrl+F", run: () => ctl.info("find") },
    { id: "edit.replace", label: "Replace", shortcut: "Ctrl+H", run: () => ctl.info("replace") },
    { id: "edit.goto", label: "Go to", shortcut: "Ctrl+G", run: () => ctl.info("goto") },
    { id: "s3", sep: true },
    { id: "edit.selectAll", label: "Select all", shortcut: "Ctrl+A", run: () => selectAll() },
    { id: "edit.timeDate", label: "Time/Date", shortcut: "F5", run: () => ctl.npTimeDate(win.id) },
    { id: "s4", sep: true },
    { id: "edit.font", label: "Font", run: () => ctl.info("font") },
  ];
  const viewItems = (): MenuItem[] => [
    {
      id: "view.zoom",
      label: "Zoom",
      submenu: [
        { id: "view.zoomIn", label: "Zoom in", shortcut: "Ctrl+Plus", run: () => ctl.npSetting(win.id, { zoom: np.zoom + 10 }) },
        { id: "view.zoomOut", label: "Zoom out", shortcut: "Ctrl+Minus", run: () => ctl.npSetting(win.id, { zoom: np.zoom - 10 }) },
        { id: "view.zoomReset", label: "Restore default zoom", shortcut: "Ctrl+0", run: () => ctl.npSetting(win.id, { zoom: 100 }) },
      ],
    },
    { id: "view.statusBar", label: "Status bar", checked: np.statusBar, run: () => ctl.npSetting(win.id, { statusBar: !np.statusBar }) },
    { id: "view.wordWrap", label: "Word wrap", checked: np.wrap, run: () => ctl.npSetting(win.id, { wrap: !np.wrap }) },
  ];

  const selectAll = () => {
    ctl.docDo(win.id, { type: "selectAll" });
    ctl.emit({ type: "selectAll", app: "notepad" });
    ta.current?.focus();
  };

  const openMenu = (name: string, e: RMouseEvent, items: MenuItem[]) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const p = toDesign(r.left, r.bottom);
    if (s.menu?.name === name) return ctl.closeMenu();
    ctl.openMenu({ name, x: p.x, y: p.y + 2, items, dropdown: true });
  };

  const onKey = (e: RKeyboardEvent<HTMLTextAreaElement>) => {
    const k = e.key.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    let handled = true;
    if (ctrl && !e.shiftKey && k === "z") ctl.docDo(win.id, { type: "undo" });
    else if (ctrl && (k === "y" || (e.shiftKey && k === "z"))) ctl.docDo(win.id, { type: "redo" });
    else if (ctrl && k === "x") ctl.npCopy(win.id, true);
    else if (ctrl && k === "c" && !e.shiftKey) ctl.npCopy(win.id);
    else if (ctrl && k === "v") ctl.npPaste(win.id);
    else if (ctrl && k === "a") selectAll();
    else if (ctrl && e.shiftKey && k === "s") ctl.openFileDialog(win.id, "save");
    else if (ctrl && k === "s") ctl.npSave(win.id);
    else if (ctrl && k === "o") ctl.openFileDialog(win.id, "open");
    else if (ctrl && k === "n") e.shiftKey ? ctl.openNotepad() : ctl.npNewTab(win.id);
    else if (ctrl && k === "w") ctl.npCloseTab(win.id, tab.id);
    else if (ctrl && (k === "=" || k === "+")) ctl.npSetting(win.id, { zoom: np.zoom + 10 });
    else if (ctrl && k === "-") ctl.npSetting(win.id, { zoom: np.zoom - 10 });
    else if (ctrl && k === "0") ctl.npSetting(win.id, { zoom: 100 });
    else if (ctrl && (k === "f" || k === "h" || k === "g" || k === "p")) ctl.info(k === "f" ? "find" : k === "h" ? "replace" : k === "g" ? "goto" : "print");
    else if (e.key === "F5") ctl.npTimeDate(win.id);
    else if (e.key === "Tab" && !ctrl && !e.altKey) ctl.docDo(win.id, { type: "insert", text: "\t", kind: "type", now: now() });
    else handled = false;
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
      ctl.emit({ type: "keyPressed", key: e.key, combo: combo(e), via: "keyboard" });
    }
  };

  const textMenu = (e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    ctl.openMenu({
      name: "notepad.text",
      x: p.x,
      y: p.y,
      items: [
        { id: "undo", label: "Undo", icon: "undo", shortcut: "Ctrl+Z", disabled: !canUndo(doc), run: () => ctl.docDo(win.id, { type: "undo" }) },
        { id: "s1", sep: true },
        { id: "cut", label: "Cut", icon: "cut", shortcut: "Ctrl+X", disabled: !hasSel, run: () => ctl.npCopy(win.id, true) },
        { id: "copy", label: "Copy", icon: "copy", shortcut: "Ctrl+C", disabled: !hasSel, run: () => ctl.npCopy(win.id) },
        { id: "paste", label: "Paste", icon: "paste", shortcut: "Ctrl+V", disabled: !clipHasText, run: () => ctl.npPaste(win.id) },
        { id: "delete", label: "Delete", icon: "delete", disabled: !hasSel, run: () => ctl.docDo(win.id, { type: "deleteSel", now: now() }) },
        { id: "s2", sep: true },
        { id: "selectAll", label: "Select all", icon: "selectAll", shortcut: "Ctrl+A", run: () => selectAll() },
      ],
    });
  };

  const pos = caretPos(doc);
  const promptTab = np.prompt ? np.tabs.find((t) => t.id === np.prompt!.tabId) : undefined;

  return (
    <Frame
      win={win}
      className="w11-np"
      blocked={!!s.fileDialog && s.fileDialog.ownerId === win.id}
      bar={(drag, caps) => (
        <div className="w11-tabstrip" onDoubleClick={drag.onDoubleClick}>
          <div className="w11-tabs" onPointerDown={drag.onPointerDown}>
            <span style={{ display: "grid", placeItems: "center", width: 30, height: 32, marginRight: 4, alignSelf: "flex-end" }}>
              <NotepadGlyph size={16} />
            </span>
            {np.tabs.map((t, i) => (
              <div
                key={t.id}
                className="w11-tab"
                role="tab"
                data-active={i === np.active}
                data-sim={`notepad.tab.${i}`}
                style={{ width: 200 }}
                title={t.doc.name}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  ctl.focusWin(win.id);
                  ctl.npSwitchTab(win.id, i);
                }}
                onDoubleClick={(e) => e.stopPropagation()}
              >
                <span className="w11-tab-title">{t.doc.name}</span>
                {isDirty(t.doc) ? (
                  <button className="w11-tab-x" aria-label="Unsaved changes. Close tab" title="Unsaved changes" data-sim={`notepad.tab.${i}.close`} onPointerDown={(e) => e.stopPropagation()} onClick={() => ctl.npCloseTab(win.id, t.id)}>
                    <span className="w11-tab-dot" data-sim="notepad.unsaved" style={{ margin: 0 }} />
                  </button>
                ) : (
                  <button className="w11-tab-x" aria-label="Close tab" data-sim={`notepad.tab.${i}.close`} onPointerDown={(e) => e.stopPropagation()} onClick={() => ctl.npCloseTab(win.id, t.id)}>
                    {Ico.close(8)}
                  </button>
                )}
              </div>
            ))}
            <button className="w11-tab-add" aria-label="Add new tab" title="Add new tab (Ctrl+N)" data-sim="notepad.tab.add" onPointerDown={(e) => e.stopPropagation()} onClick={() => ctl.npNewTab(win.id)}>
              {Ico.plus(14)}
            </button>
            <div className="w11-drag-zone" />
          </div>
          {caps}
        </div>
      )}
    >
      <div className="w11-np-menubar">
        <button className="w11-np-menu" data-sim="notepad.menu.file" data-open={s.menu?.name === "notepad.file"} onClick={(e) => openMenu("notepad.file", e, fileItems())}>
          File
        </button>
        <button className="w11-np-menu" data-sim="notepad.menu.edit" data-open={s.menu?.name === "notepad.edit"} onClick={(e) => openMenu("notepad.edit", e, editItems())}>
          Edit
        </button>
        <button className="w11-np-menu" data-sim="notepad.menu.view" data-open={s.menu?.name === "notepad.view"} onClick={(e) => openMenu("notepad.view", e, viewItems())}>
          View
        </button>
        <span className="w11-np-right">
          <button className="w11-navbtn" aria-label="Settings" title="Settings" data-sim="notepad.settings" onClick={() => ctl.info("notepadSettings")}>
            {Ico.settingsLine(16)}
          </button>
        </span>
      </div>
      <div className="w11-np-text">
        <textarea
          ref={ta}
          data-sim="notepad.text"
          aria-label="Text editor"
          spellCheck={false}
          wrap={np.wrap ? "soft" : "off"}
          style={{ fontSize: Math.round(NP_FONT_PX * (np.zoom / 100)), whiteSpace: np.wrap ? "pre-wrap" : "pre", overflowX: np.wrap ? "hidden" : "auto" }}
          value={doc.text}
          onChange={(e) => {
            const el = e.target;
            ctl.docDo(win.id, { type: "edit", text: el.value, sel: { start: el.selectionStart, end: el.selectionEnd }, now: now() });
          }}
          onSelect={(e) => {
            const el = e.currentTarget;
            if (el.value !== doc.text) return;
            if (el.selectionStart !== doc.sel.start || el.selectionEnd !== doc.sel.end) ctl.docDo(win.id, { type: "select", sel: { start: el.selectionStart, end: el.selectionEnd } });
          }}
          onKeyDown={onKey}
          onContextMenu={textMenu}
          onPointerDown={(e) => e.stopPropagation()}
        />
      </div>
      {np.statusBar && (
        <div className="w11-np-status" data-sim="notepad.status">
          <span>
            Ln {pos.ln}, Col {pos.col}
          </span>
          <span>{hasSel ? `${selectedText(doc).length} of ${doc.text.length} characters` : `${doc.text.length} characters`}</span>
          <span className="w11-grow" />
          <span>{np.zoom}%</span>
          <span>Windows (CRLF)</span>
          <span>UTF-8</span>
        </div>
      )}
      {np.prompt && promptTab && (
        <div className="w11-cdlg-back" onPointerDown={(e) => e.stopPropagation()}>
          <div className="w11-cdlg" role="dialog" aria-label="Notepad" data-sim="notepad.prompt">
            <div className="w11-cdlg-body">
              <h3>Notepad</h3>
              <div>Do you want to save changes to {promptTab.doc.name}?</div>
            </div>
            <div className="w11-cdlg-foot">
              <button className="w11-btn" data-primary="true" autoFocus data-sim="prompt.save" onClick={() => ctl.savePrompt(win.id, "save")}>
                Save
              </button>
              <button className="w11-btn" data-sim="prompt.dontSave" onClick={() => ctl.savePrompt(win.id, "dontSave")}>
                Don&apos;t save
              </button>
              <button className="w11-btn" data-sim="prompt.cancel" onClick={() => ctl.savePrompt(win.id, "cancel")}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </Frame>
  );
}

export function combo(e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }): string {
  const parts: string[] = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey && (e.key.length > 1 || e.ctrlKey || e.altKey || e.metaKey)) parts.push("Shift");
  if (e.metaKey && e.key !== "Meta") parts.push("Win");
  const k = e.key === " " ? "Space" : e.key.length === 1 ? e.key.toUpperCase() : e.key === "Meta" ? "Windows" : e.key;
  if (!["Control", "Shift", "Alt"].includes(e.key)) parts.push(k);
  return parts.join("+");
}

/* Notepad's text size at 100% zoom, in the simulator's design pixels. Real
 * Notepad uses 11pt Consolas, which on a typical office laptop (display
 * scaling at 125 to 150%) is about 18 to 22 real pixels. The simulated
 * screen is drawn smaller than a real one, so the text is set at the size
 * that reads like the real thing for a beginner, not at a literal 14.7px. */
export const NP_FONT_PX = 18;
