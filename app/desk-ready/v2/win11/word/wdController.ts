/* Word's controller: every user-level action in the practice Word (type,
 * select, style, list, table, review, save, export) as a method that changes
 * the window's state through the pure document model and writes the event
 * log. No React here; the components and "Do it for me" both call these. */

import {
  CHECK_ON,
  addComment,
  allHave,
  applyStyle,
  autoList,
  backspace as bksp,
  caret,
  changeList,
  changesAt,
  collapsed,
  commentText,
  controlAt,
  controlValue,
  deleteComment as delComment,
  deleteForward,
  deleteRange,
  docEnd,
  docOut,
  docStart,
  emptyDoc,
  findAll,
  fmtAt,
  formatRange,
  formatTarget,
  fragment,
  fragmentText,
  ignoreWord,
  indentParas,
  insertBlock,
  insertFragment,
  insertTable as insTable,
  insertText,
  nextCell as nxCell,
  ordered,
  paraOf,
  paraText,
  parasIn,
  placeholderAt,
  replaceAll as replAll,
  replaceAt,
  replyComment,
  resolveChanges,
  resolveComment as resComment,
  setControl as setCc,
  setParaProps,
  splitPara,
  tableOp as tblOp,
  toggleList,
  updatePara,
  whereOf,
  zoneOrder,
  type Align,
  type Fmt,
  type Margins,
  type Para,
  type Sel,
  type StyleName,
  type TableOp,
  type WDoc,
  type Zone,
} from "./doc";
import { docIssues, type Issue } from "./spell";
import { docPlainText, readDoc, writeDoc, writePdf } from "./file";
import { DOCS } from "./docs";
import type { DocView, WdBackstage, WdDialog, WdPane, WdTab, WordState } from "./state";
import { applyFs, childrenOf, extOf, findByPath, getNode, isInBin, knownFolderId, pathOf } from "../fs";
import type { WmAction } from "../wm";
import type { EventInput, SimState } from "../types";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface WordBase {
  get: Get;
  set: SetS;
  emit: Emit;
  now: () => number;
  wm: (a: WmAction) => void;
  focusWin: (id: string) => void;
  closeWin: (id: string, force?: boolean) => void;
  closeTransient: () => void;
  info: (topic: string) => void;
  /** Open a file in its app (a PDF in Edge). */
  openPath: (path: string) => void;
}

export const ME = "Jordan Miles";

let seq = 0;
let docs = 0;

export interface WordSnap {
  doc: WDoc;
  dirty: boolean;
  name: string;
  fileId: string | null;
  editingTemplate: boolean;
  fromTemplate: string | null;
  protectedView: boolean;
  start: boolean;
  sel: Sel;
  zoom: number;
  bounds?: { x: number; y: number; w: number; h: number };
  maximised?: boolean;
}

export function newWordState(doc: WDoc, opts: Partial<WordState> = {}): WordState {
  return {
    kind: "word",
    start: false,
    doc,
    saved: doc,
    fileId: null,
    name: "Document1",
    editingTemplate: false,
    fromTemplate: null,
    protectedView: false,
    sel: caret(docStart(doc)),
    zone: "body",
    pending: null,
    undo: [],
    redo: [],
    typing: null,
    tab: "home",
    backstage: null,
    zoom: 100,
    dialog: null,
    pane: null,
    nav: { query: "", index: 0 },
    editor: { index: 0, done: false },
    markup: "all",
    painter: null,
    commentDraft: null,
    closing: false,
    docNo: 1,
    toast: null,
    rev: 0,
    ...opts,
  };
}

export const isDirty = (w: WordState) => !w.start && w.doc !== w.saved;
export const wordTitle = (w: WordState) => (w.start ? "Word" : `${w.name} - Word`);
const baseName = (n: string) => n.replace(/\.(docx|dotx|doc)$/i, "");

/** A document from a file: what is in it, or Northfield's document of that name. */
export function docFromFile(name: string, content: string | undefined): WDoc {
  const d = readDoc(content);
  if (d) return d;
  const make = DOCS[name];
  return make ? make() : emptyDoc();
}

export type WordController = ReturnType<typeof createWordController>;

export function createWordController(b: WordBase) {
  const { get, set, emit, now } = b;

  const wdOf = (id: string) => {
    const a = get().apps[id];
    return a?.kind === "word" ? a : undefined;
  };
  const patch = (id: string, fn: (w: WordState) => WordState) =>
    set((s) => {
      const a = s.apps[id];
      return a?.kind === "word" ? { ...s, apps: { ...s.apps, [id]: fn(a) } } : s;
    });

  function toast(id: string, text: string) {
    const t = ++seq;
    patch(id, (w) => ({ ...w, toast: { id: t, text } }));
    setTimeout(() => patch(id, (w) => (w.toast?.id === t ? { ...w, toast: null } : w)), 6000);
  }
  function message(id: string, title: string, body: string, buttons: { id: string; label: string; primary?: boolean; run?: () => void }[] = [{ id: "ok", label: "OK", primary: true }], icon: "warning" | "info" | "error" | "question" = "info") {
    patch(id, (w) => ({ ...w, dialog: { kind: "message", title, body, icon, buttons } }));
  }
  function closeDialog(id: string, buttonId?: string) {
    const d = wdOf(id)?.dialog;
    patch(id, (w) => ({ ...w, dialog: null }));
    if (d?.kind === "message") {
      emit({ type: "wordPrompt", windowId: id, prompt: d.title, choice: buttonId ?? "close" });
      d.buttons.find((x) => x.id === buttonId)?.run?.();
    }
  }
  function setDialog(id: string, d: WdDialog | null) {
    patch(id, (w) => ({ ...w, dialog: d }));
  }
  function patchDialog(id: string, p: Partial<WdDialog>) {
    patch(id, (w) => (w.dialog ? { ...w, dialog: { ...w.dialog, ...p } as WdDialog } : w));
  }

  const blocked = (id: string) => {
    const w = wdOf(id);
    if (!w || w.start) return true;
    if (w.protectedView) {
      toast(id, "This file is in Protected View. To change it, select Enable Editing on the yellow bar.");
      return true;
    }
    return false;
  };
  const opts = (w: WordState) => ({ author: ME, at: now() });

  /* ----- typing bursts: one undo step and one event per run of typing ----- */

  const bursts = new Map<string, { para: string; inserted: string; timer: ReturnType<typeof setTimeout> | null }>();
  function flush(id: string) {
    const bu = bursts.get(id);
    if (!bu) return;
    bursts.delete(id);
    if (bu.timer) clearTimeout(bu.timer);
    const w = wdOf(id);
    if (!w) return;
    const p = paraOf(w.doc, bu.para);
    if (!p) return;
    emit({ type: "textTyped", windowId: id, paraId: p.id, text: paraText(p), inserted: bu.inserted, style: p.style });
    // Typing in a form's box fills it in.
    const ccs = new Set(p.runs.map((r) => r.cc).filter((c): c is string => !!c && w.doc.controls[c]?.type !== "check" && w.doc.controls[c]?.type !== "drop"));
    for (const c of ccs) {
      const ctl = w.doc.controls[c];
      emit({ type: "formFieldSet", windowId: id, id: c, title: ctl.title, value: controlValue(w.doc, c), kind: ctl.type });
    }
    patch(id, (x) => ({ ...x, typing: null }));
  }

  /** Change the document with an undo step. Returns false when nothing changed. */
  function edit(id: string, what: string, fn: (doc: WDoc, sel: Sel) => { doc: WDoc; sel?: Sel } | null, o: { typing?: string; keepPending?: boolean } = {}): boolean {
    const w = wdOf(id);
    if (!w || blocked(id)) return false;
    if (!o.typing) flush(id);
    const r = fn(w.doc, w.sel);
    if (!r || r.doc === w.doc) {
      if (r?.sel) patch(id, (x) => ({ ...x, sel: r.sel! }));
      return false;
    }
    const t = now();
    const same = o.typing && w.typing && w.typing.para === o.typing && t - w.typing.at < 2500 && w.undo.length > 0;
    patch(id, (x) => ({
      ...x,
      doc: r.doc,
      sel: r.sel ?? x.sel,
      undo: same ? x.undo : [...x.undo, { doc: x.doc, sel: x.sel, what }].slice(-100),
      redo: [],
      typing: o.typing ? { para: o.typing, at: t } : null,
      pending: o.keepPending ? x.pending : null,
    }));
    return true;
  }

  /* ----- windows ----- */

  function newWindow(w: WordState): string {
    b.closeTransient();
    const id = `word-${get().wm.opened + 1}`;
    set((s) => ({ ...s, apps: { ...s.apps, [id]: w }, anim: { ...s.anim, [id]: "open" } }));
    const step = (get().wm.wins.filter((x) => x.app === "word").length % 4) * 22;
    b.wm({ type: "open", id, app: "word", title: wordTitle(w), bounds: { x: 40 + step, y: 8 + step, w: 1160, h: 640 } });
    emit({ type: "opened", app: "word", windowId: id, path: w.fileId ? pathOf(get().fs, w.fileId) : undefined });
    return id;
  }
  const retitle = (id: string) => {
    const w = wdOf(id);
    if (w) b.wm({ type: "setTitle", id, title: wordTitle(w) });
  };

  /** Word from the taskbar or Start: the Start screen. */
  function open(): string {
    const existing = get().wm.wins.filter((w) => w.app === "word").sort((p, q) => q.z - p.z)[0];
    if (existing) {
      b.focusWin(existing.id);
      return existing.id;
    }
    return newWindow(newWordState(emptyDoc(), { start: true, backstage: "home" }));
  }

  /** In the same window when it is the Start screen or an untouched new document. */
  function place(fromId0: string | undefined, w: WordState): string {
    // Opened from File Explorer while Word shows its Start screen: the file
    // takes that window, as Word does.
    const fromId = fromId0 ?? get().wm.wins.find((x) => x.app === "word" && wdOf(x.id)?.start)?.id;
    const from = fromId ? wdOf(fromId) : undefined;
    if (from && (from.start || (!isDirty(from) && !from.fileId && from.undo.length === 0))) {
      patch(fromId!, (x) => ({ ...w, zoom: x.zoom }));
      retitle(fromId!);
      b.focusWin(fromId!);
      return fromId!;
    }
    return newWindow(w);
  }

  function blank(fromId?: string): string {
    docs++;
    const name = `Document${docs}`;
    const id = place(fromId, newWordState(emptyDoc(), { name, docNo: docs }));
    emit({ type: "docOpened", windowId: id, path: null, name, via: "new" });
    return id;
  }

  const openWindowFor = (fileId: string) => Object.entries(get().apps).find(([, a]) => a.kind === "word" && a.fileId === fileId)?.[0];

  /** A new document from a template (double-clicking a .dotx, or File > New). */
  function fromTemplate(nodeId: string, fromId?: string): string | undefined {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || n.kind !== "file") return undefined;
    docs++;
    const name = `Document${docs}`;
    const doc = docFromFile(n.name, n.content);
    const path = pathOf(fs, n.id);
    const id = place(fromId, newWordState(doc, { name, docNo: docs, fromTemplate: path, saved: emptyDoc() }));
    // A new document from a template is unsaved from the start.
    patch(id, (w) => ({ ...w, saved: { ...doc, seq: -1 } }));
    emit({ type: "docOpened", windowId: id, path: null, name, via: "template", template: path });
    emit({ type: "templateUsed", windowId: id, template: path });
    return id;
  }

  /** Open a .docx (or, from File > Open, the template itself). */
  function openFile(nodeId: string, fromId?: string, asTemplateFile = false): string | undefined {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || n.kind !== "file") return undefined;
    if (extOf(n.name) === "dotx" && !asTemplateFile) return fromTemplate(nodeId, fromId);
    const already = openWindowFor(nodeId);
    if (already) {
      b.focusWin(already);
      patch(already, (w) => ({ ...w, backstage: null }));
      return already;
    }
    const doc = docFromFile(n.name, n.content);
    const id = place(fromId, newWordState(doc, { fileId: n.id, name: n.name, editingTemplate: extOf(n.name) === "dotx" }));
    emit({ type: "docOpened", windowId: id, path: pathOf(fs, n.id), name: n.name, via: "file" });
    return id;
  }

  /** An attachment: a temporary copy in Protected View. */
  function openText(name: string, content: string | undefined): string {
    const doc = docFromFile(name, content);
    const id = newWindow(newWordState(doc, { name, protectedView: true }));
    emit({ type: "docOpened", windowId: id, path: null, name, via: "attachment" });
    return id;
  }

  function enableEditing(id: string) {
    const w = wdOf(id);
    if (!w?.protectedView) return;
    patch(id, (x) => ({ ...x, protectedView: false }));
    emit({ type: "editingEnabled", windowId: id, name: w.name });
  }

  function requestClose(id: string): boolean {
    flush(id);
    const w = wdOf(id);
    if (!w) return true;
    if (isDirty(w) && !w.protectedView) {
      b.focusWin(id);
      patch(id, (x) => ({ ...x, closing: true, backstage: null, dialog: { kind: "save", name: baseName(x.name), closing: true, isNew: !x.fileId } }));
      return false;
    }
    bursts.delete(id);
    b.closeWin(id, true);
    return true;
  }

  /* ----- selection ----- */

  function setSel(id: string, sel: Sel) {
    const w = wdOf(id);
    if (!w) return;
    const cur = w.sel;
    if (cur.a.p === sel.a.p && cur.a.o === sel.a.o && cur.f.p === sel.f.p && cur.f.o === sel.f.o) return;
    if (w.typing && sel.a.p !== w.typing.para) flush(id);
    const z = whereOf(w.doc, sel.f.p)?.zone ?? "body";
    patch(id, (x) => ({ ...x, sel, pending: null, zone: z === x.zone ? x.zone : z }));
    if (w.painter && !collapsed(sel)) applyPainter(id);
  }

  /** A click: a placeholder or a content control is chosen whole. */
  function clickAt(id: string, pos: { p: string; o: number }): "drop" | "date" | "check" | "text" | null {
    const w = wdOf(id);
    if (!w) return null;
    const ph = placeholderAt(w.doc, pos);
    const cc = controlAt(w.doc, pos);
    if (cc) {
      const t = w.doc.controls[cc.id]?.type;
      if (t === "check") {
        if (!blocked(id)) setControl(id, cc.id, controlValue(w.doc, cc.id) === CHECK_ON ? "0" : "1");
        return "check";
      }
      if (ph || t === "drop") {
        setSel(id, cc.sel);
        return t === "drop" ? "drop" : t === "date" ? "date" : "text";
      }
      return t === "date" ? "date" : "text";
    }
    if (ph) {
      setSel(id, ph);
      return "text";
    }
    return null;
  }

  function selectAll(id: string) {
    const w = wdOf(id);
    if (!w) return;
    if (w.zone !== "body") {
      const ord = zoneOrder(w.doc, w.zone);
      const last = paraOf(w.doc, ord[ord.length - 1])!;
      setSel(id, { a: { p: ord[0], o: 0 }, f: { p: last.id, o: paraText(last).length } });
      return;
    }
    setSel(id, { a: docStart(w.doc), f: docEnd(w.doc) });
  }

  /** Select a run of text by what it says (for "Do it for me" and Find). */
  function selectText(id: string, text: string, nth = 0): boolean {
    const w = wdOf(id);
    if (!w) return false;
    const hits = findAll(w.doc, text, { matchCase: true });
    const h = hits[nth] ?? findAll(w.doc, text)[nth];
    if (!h) return false;
    setSel(id, { a: { p: h.p, o: h.o }, f: { p: h.p, o: h.o + h.len } });
    return true;
  }

  /* ----- typing ----- */

  function type(id: string, text: string) {
    const w = wdOf(id);
    if (!w) return;
    if (blocked(id)) return;
    const pending = w.pending ?? undefined;
    const target = ordered(w.doc, w.sel)[0].p;
    let typedAt = target;
    edit(
      id,
      "Typing",
      (doc, sel) => {
        const r = insertText(doc, sel, text, { ...opts(w), fmt: pending });
        typedAt = r.sel.a.p;
        return r;
      },
      { typing: target, keepPending: true },
    );
    const bu = bursts.get(id) ?? { para: typedAt, inserted: "", timer: null };
    if (bu.para !== typedAt) {
      flush(id);
      bursts.set(id, { para: typedAt, inserted: text, timer: null });
    } else {
      bu.inserted += text;
      bursts.set(id, bu);
    }
    const cur = bursts.get(id)!;
    if (cur.timer) clearTimeout(cur.timer);
    cur.timer = setTimeout(() => flush(id), 1500);
    // AutoFormat: "1. " on an empty line starts a numbered list.
    if (text === " ") {
      const now2 = wdOf(id)!;
      const al = autoList(now2.doc, typedAt);
      if (al) {
        flush(id);
        edit(id, "AutoFormat", () => ({ doc: al, sel: caret({ p: typedAt, o: 0 }) }));
        const p = paraOf(al, typedAt)!;
        emit({ type: "listApplied", windowId: id, kind: p.list!.kind, on: true, count: 1, texts: [""] });
      }
    }
  }

  function enter(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    edit(id, "Typing", (doc, sel) => splitPara(doc, sel, opts(w)));
  }
  function backspace(id: string, word = false) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    edit(id, "Typing", (doc, sel) => bksp(doc, sel, opts(w), word));
  }
  function del(id: string, word = false) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    edit(id, "Typing", (doc, sel) => deleteForward(doc, sel, opts(w), word));
  }
  /** Tab: the next cell in a table, a list item down a level, or a tab. */
  function tab(id: string, back = false) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const pid = w.sel.f.p;
    const where = whereOf(w.doc, pid);
    if (where?.r !== undefined) {
      const before = w.doc;
      const r = nxCell(w.doc, pid, back);
      if (!r) return;
      if (r.doc !== before) {
        edit(id, "Insert Rows", () => r);
        const t = (wdOf(id)!.doc.blocks[where.i] as { rows: Para[][] }).rows;
        emit({ type: "tableEdited", windowId: id, op: "rowBelow", rows: t.length, cols: t[0].length });
      } else setSel(id, r.sel);
      return;
    }
    const p = paraOf(w.doc, pid);
    if (p?.list && collapsed(w.sel) && w.sel.a.o === 0) {
      indent(id, back ? -1 : 1);
      return;
    }
    if (!back) type(id, "\t");
  }

  /* ----- undo ----- */

  function undo(id: string) {
    flush(id);
    const w = wdOf(id);
    if (!w || !w.undo.length) return;
    const last = w.undo[w.undo.length - 1];
    patch(id, (x) => ({ ...x, doc: last.doc, sel: last.sel, undo: x.undo.slice(0, -1), redo: [...x.redo, { doc: x.doc, sel: x.sel, what: last.what }], typing: null, rev: x.rev + 1 }));
    emit({ type: "wordUndone", windowId: id, what: last.what });
  }
  function redo(id: string) {
    flush(id);
    const w = wdOf(id);
    if (!w || !w.redo.length) return;
    const last = w.redo[w.redo.length - 1];
    patch(id, (x) => ({ ...x, doc: last.doc, sel: last.sel, redo: x.redo.slice(0, -1), undo: [...x.undo, { doc: x.doc, sel: x.sel, what: last.what }], typing: null, rev: x.rev + 1 }));
    emit({ type: "wordRedone", windowId: id, what: last.what });
  }

  /* ----- clipboard ----- */

  function copy(id: string, cut = false) {
    const w = wdOf(id);
    if (!w || collapsed(w.sel)) return;
    const frag = fragment(w.doc, w.sel);
    const text = fragmentText(frag);
    set((s) => ({ ...s, clip: { kind: "text", text, word: frag } }));
    emit({ type: "wordCopied", windowId: id, text, cut });
    emit({ type: cut ? "cut" : "copied", source: "notepad", text });
    if (cut) edit(id, "Cut", (doc, sel) => deleteRange(doc, sel, opts(w)));
  }
  function paste(id: string, mode: "keep" | "text" = "keep") {
    const w = wdOf(id);
    const clip = get().clip;
    if (!w || clip?.kind !== "text" || blocked(id)) return;
    // Cells copied in Excel arrive as a Word table.
    if (clip.excel && mode === "keep") {
      const rows = clip.text
        .replace(/\r\n$/, "")
        .split(/\r?\n/)
        .map((r) => r.split("\t"));
      const ok = edit(id, "Paste", (doc, sel) => {
        const base = collapsed(sel) ? { doc, sel } : deleteRange(doc, sel, opts(w));
        const r = insTable(base.doc, base.sel.a, rows.length, Math.max(...rows.map((r) => r.length)), rows);
        return r ? { doc: r.doc, sel: r.sel } : null;
      });
      if (ok) {
        emit({ type: "tableInserted", windowId: id, rows: rows.length, cols: Math.max(...rows.map((r) => r.length)), via: "paste" });
        emit({ type: "wordPasted", windowId: id, text: clip.text, asTable: true });
      }
      return;
    }
    const frag: Para[] =
      clip.word && mode === "keep"
        ? clip.word
        : clip.text
            .replace(/\r\n/g, "\n")
            .split("\n")
            .map((t, i) => ({ kind: "p" as const, id: `clip${i}`, style: "Normal" as StyleName, runs: t ? [{ t }] : [] }));
    if (edit(id, "Paste", (doc, sel) => insertFragment(doc, sel, frag, opts(w)))) emit({ type: "wordPasted", windowId: id, text: clip.text, asTable: false });
  }

  /* ----- formatting ----- */

  const selText = (w: WordState, s = w.sel) =>
    parasIn(w.doc, s)
      .map((pid) => {
        const [x, y] = ordered(w.doc, s);
        const t = paraText(paraOf(w.doc, pid)!);
        return t.slice(pid === x.p ? x.o : 0, pid === y.p ? y.o : t.length);
      })
      .join("\n");

  /** Bold, italic, underline, strikethrough: on for all, or off. */
  function toggle(id: string, key: "b" | "i" | "u" | "strike") {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const target = formatTarget(w.doc, w.sel);
    if (!target) {
      // Nothing to format yet: the next letters typed carry it.
      const cur = w.pending?.[key] ?? fmtAt(w.doc, w.sel)[key] ?? false;
      patch(id, (x) => ({ ...x, pending: { ...(x.pending ?? {}), [key]: !cur } }));
      emit({ type: "formatApplied", windowId: id, app: "word", what: key, value: !cur, text: "" });
      return;
    }
    const on = !allHave(w.doc, target, key);
    if (edit(id, key === "b" ? "Bold" : key === "i" ? "Italic" : key === "u" ? "Underline" : "Strikethrough", (doc) => ({ doc: formatRange(doc, target, { [key]: on }) })))
      emit({ type: "formatApplied", windowId: id, app: "word", what: key, value: on, text: selText(wdOf(id)!, target) });
  }
  function setFmt(id: string, what: "font" | "size" | "color" | "hl", value: string | number | null) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const target = formatTarget(w.doc, w.sel);
    const patchF = { [what]: value ?? undefined } as Fmt;
    if (!target) {
      patch(id, (x) => ({ ...x, pending: { ...(x.pending ?? {}), ...patchF } }));
      emit({ type: "formatApplied", windowId: id, app: "word", what, value, text: "" });
      return;
    }
    if (edit(id, "Formatting", (doc) => ({ doc: formatRange(doc, target, patchF) }))) emit({ type: "formatApplied", windowId: id, app: "word", what, value, text: selText(wdOf(id)!, target) });
  }
  const SIZE_STEPS = [8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  function growFont(id: string, dir: 1 | -1) {
    const w = wdOf(id);
    if (!w) return;
    const cur = fmtAt(w.doc, w.sel).size ?? STYLE_SIZE[paraOf(w.doc, w.sel.f.p)?.style ?? "Normal"];
    const next = dir > 0 ? SIZE_STEPS.find((s) => s > cur) ?? cur + 10 : [...SIZE_STEPS].reverse().find((s) => s < cur) ?? 8;
    setFmt(id, "size", next);
  }
  function clearFormatting(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id) || collapsed(w.sel)) return;
    if (edit(id, "Clear Formatting", (doc, sel) => ({ doc: formatRange(doc, sel, { b: undefined, i: undefined, u: undefined, strike: undefined, color: undefined, hl: undefined, font: undefined, size: undefined }) })))
      emit({ type: "formatApplied", windowId: id, app: "word", what: "clear", value: null, text: selText(wdOf(id)!) });
  }

  const paraIds = (w: WordState) => parasIn(w.doc, w.sel);

  function style(id: string, name: StyleName) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ps = paraIds(w);
    if (edit(id, `Style ${name}`, (doc) => ({ doc: applyStyle(doc, ps, name) }))) {
      const d = wdOf(id)!.doc;
      emit({ type: "styleApplied", windowId: id, style: name, paraText: paraText(paraOf(d, ps[0])!), paraIds: ps, count: ps.length });
    }
  }
  function list(id: string, kind: "bullet" | "number") {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ps = paraIds(w).filter((p) => whereOf(w.doc, p)?.r === undefined || true);
    if (edit(id, kind === "bullet" ? "Bullets" : "Numbering", (doc) => ({ doc: toggleList(doc, ps, kind) }))) {
      const d = wdOf(id)!.doc;
      emit({ type: "listApplied", windowId: id, kind, on: !!paraOf(d, ps[0])?.list, count: ps.length, texts: ps.map((p) => paraText(paraOf(d, p)!)) });
    }
  }
  function indent(id: string, delta: 1 | -1) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ps = paraIds(w);
    if (edit(id, delta > 0 ? "Increase Indent" : "Decrease Indent", (doc) => ({ doc: indentParas(doc, ps, delta) }))) emit({ type: "paraFormatted", windowId: id, what: "indent", value: delta, count: ps.length });
  }
  function align(id: string, a: Align) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ps = paraIds(w);
    if (edit(id, "Alignment", (doc) => ({ doc: setParaProps(doc, ps, { align: a === "left" ? undefined : a }) }))) emit({ type: "paraFormatted", windowId: id, what: "align", value: a, count: ps.length });
  }
  function spacing(id: string, n: number) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ps = paraIds(w);
    if (edit(id, "Line Spacing", (doc) => ({ doc: setParaProps(doc, ps, { spacing: n }) }))) emit({ type: "paraFormatted", windowId: id, what: "spacing", value: n, count: ps.length });
  }

  function startPainter(id: string, sticky = false) {
    const w = wdOf(id);
    if (!w) return;
    if (w.painter) return void patch(id, (x) => ({ ...x, painter: null }));
    const f = { ...fmtAt(w.doc, w.sel) };
    for (const k of ["ins", "del", "c", "ph", "cc", "fld"] as const) delete f[k];
    patch(id, (x) => ({ ...x, painter: { fmt: f, style: paraOf(w.doc, w.sel.f.p)?.style ?? "Normal", sticky } }));
  }
  function applyPainter(id: string) {
    const w = wdOf(id);
    if (!w?.painter || collapsed(w.sel)) return;
    const pf = w.painter;
    edit(id, "Format Painter", (doc, sel) => ({ doc: formatRange(doc, sel, { b: pf.fmt.b, i: pf.fmt.i, u: pf.fmt.u, color: pf.fmt.color, hl: pf.fmt.hl, font: pf.fmt.font, size: pf.fmt.size }) }));
    emit({ type: "formatApplied", windowId: id, app: "word", what: "painter", value: pf.fmt, text: selText(wdOf(id)!) });
    if (!pf.sticky) patch(id, (x) => ({ ...x, painter: null }));
  }

  /* ----- insert ----- */

  function insertTable(id: string, rows: number, cols: number, via: "grid" | "dialog" = "grid") {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    if (whereOf(w.doc, w.sel.f.p)?.r !== undefined || w.zone !== "body") {
      toast(id, "Put the cursor outside a table, in the document, to insert a new table.");
      return;
    }
    const ok = edit(id, "Insert Table", (doc, sel) => {
      const base = collapsed(sel) ? { doc, sel } : deleteRange(doc, sel, opts(w));
      const r = insTable(base.doc, base.sel.a, rows, cols);
      return r ? { doc: r.doc, sel: r.sel } : null;
    });
    if (ok) {
      emit({ type: "tableInserted", windowId: id, rows, cols, via });
      patch(id, (x) => ({ ...x, tab: "tableDesign" }));
    }
  }
  function tableOp(id: string, op: TableOp) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const where = whereOf(w.doc, w.sel.f.p);
    if (where?.r === undefined) return;
    const labels: Record<TableOp, string> = { rowAbove: "Insert Above", rowBelow: "Insert Below", colLeft: "Insert Left", colRight: "Insert Right", delRow: "Delete Rows", delCol: "Delete Columns", delTable: "Delete Table", header: "Header Row" };
    if (edit(id, labels[op], (doc) => tblOp(doc, w.sel.f.p, op))) {
      const t = wdOf(id)!.doc.blocks[where.i];
      const rows = t?.kind === "table" ? t.rows.length : 0;
      const cols = t?.kind === "table" ? t.rows[0].length : 0;
      emit({ type: "tableEdited", windowId: id, op, rows, cols });
      if (op === "delTable") patch(id, (x) => ({ ...x, tab: "home" }));
    }
  }
  function pictureDialog(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const fs = get().fs;
    const folder = knownFolderId(fs, "Pictures") ?? knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "wordPicture", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: "", type: "img", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  function insertPicture(id: string, nodeId: string) {
    const w = wdOf(id);
    const n = getNode(get().fs, nodeId);
    if (!w || !n) return;
    const path = pathOf(get().fs, n.id);
    if (edit(id, "Insert Picture", (doc, sel) => insertBlock(doc, ordered(doc, sel)[0], { kind: "pic", name: n.name, path, w: 320, h: 200 }))) emit({ type: "wordPictureInserted", windowId: id, name: n.name, path });
  }
  function pageBreak(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    if (edit(id, "Page Break", (doc, sel) => insertBlock(doc, ordered(doc, sel)[0], { kind: "break" }))) emit({ type: "pageBreakInserted", windowId: id });
  }
  /** Insert > Date & Time: today's date in the format picked. */
  function dateFormats(): string[] {
    const d = new Date(now());
    const p = (n: number) => String(n).padStart(2, "0");
    const day = d.toLocaleDateString("en-GB", { weekday: "long" });
    const month = d.toLocaleDateString("en-GB", { month: "long" });
    return [`${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`, `${day} ${d.getDate()} ${month} ${d.getFullYear()}`, `${d.getDate()} ${month} ${d.getFullYear()}`, `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}`, `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`, `${d.getDate()} ${month.slice(0, 3)} ${String(d.getFullYear()).slice(2)}`];
  }
  function insertDate(id: string, text: string) {
    if (blocked(id)) return;
    const w = wdOf(id)!;
    if (edit(id, "Insert Date", (doc, sel) => insertText(doc, sel, text, opts(w)))) emit({ type: "dateInserted", windowId: id, text });
    patch(id, (x) => ({ ...x, dialog: x.dialog?.kind === "date" ? null : x.dialog }));
  }
  /** Header or footer: edit it (the body dims while you do). */
  function editZone(id: string, zone: Zone) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    flush(id);
    if (zone === "body") {
      const z = w.zone;
      patch(id, (x) => ({ ...x, zone: "body", sel: caret(docStart(x.doc)), tab: x.tab === "headerFooter" ? "home" : x.tab }));
      if (z !== "body") emit({ type: "headerFooterEdited", windowId: id, zone: z, text: w.doc[z].map(paraText).join("\n") });
      return;
    }
    let doc = w.doc;
    if (!doc[zone].length) {
      const p: Para = { kind: "p", id: `p${doc.seq}`, style: "Normal", runs: [] };
      doc = { ...doc, [zone]: [p], seq: doc.seq + 1 };
      edit(id, zone === "header" ? "Header" : "Footer", () => ({ doc }));
    }
    const first = wdOf(id)!.doc[zone][0];
    patch(id, (x) => ({ ...x, zone, sel: caret({ p: first.id, o: paraText(first).length }), tab: "headerFooter" }));
  }
  function pageNumber(id: string, where: "header" | "footer" = "footer") {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    if (w.doc[where].some((p) => p.runs.some((r) => r.fld === "page"))) {
      toast(id, "This document already has page numbers.");
      return;
    }
    const ok = edit(id, "Page Number", (doc) => {
      const p: Para = { kind: "p", id: `p${doc.seq}`, style: "Normal", align: "center", runs: [{ t: "1", fld: "page" }] };
      return { doc: { ...doc, [where]: [...doc[where], p], seq: doc.seq + 1 } };
    });
    if (ok) emit({ type: "pageNumberInserted", windowId: id, where });
  }

  /* ----- layout ----- */

  function margins(id: string, m: Margins) {
    if (edit(id, "Margins", (doc) => ({ doc: { ...doc, page: { ...doc.page, margins: m } } }))) emit({ type: "layoutChanged", windowId: id, what: "margins", value: m });
  }
  function orientation(id: string, o: "portrait" | "landscape") {
    if (edit(id, "Orientation", (doc) => ({ doc: { ...doc, page: { ...doc.page, orient: o } } }))) emit({ type: "layoutChanged", windowId: id, what: "orientation", value: o });
  }

  /* ----- proofing ----- */

  function issues(id: string): Issue[] {
    const w = wdOf(id);
    return w ? docIssues(w.doc) : [];
  }
  function openEditor(id: string) {
    flush(id);
    const list = issues(id);
    patch(id, (x) => ({ ...x, pane: "editor", editor: { index: 0, done: list.length === 0 } }));
    emit({ type: "editorOpened", windowId: id, issues: list.length });
    if (list[0]) setSel(id, { a: { p: list[0].p, o: list[0].o }, f: { p: list[0].p, o: list[0].o + list[0].len } });
  }
  function showIssue(id: string, k: number) {
    const list = issues(id);
    if (!list.length) return void patch(id, (x) => ({ ...x, editor: { index: 0, done: true } }));
    const i = Math.max(0, Math.min(list.length - 1, k));
    patch(id, (x) => ({ ...x, editor: { index: i, done: false } }));
    setSel(id, { a: { p: list[i].p, o: list[i].o }, f: { p: list[i].p, o: list[i].o + list[i].len } });
  }
  function fixIssue(id: string, is: Issue, to: string, via: "editor" | "menu") {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    if (edit(id, "Spelling and Grammar", (doc) => replaceAt(doc, { p: is.p, o: is.o, len: is.len }, to, opts(w)))) {
      emit({ type: "spellingFixed", windowId: id, from: is.word, to, kind: is.kind, via });
      if (wdOf(id)!.pane === "editor") showIssue(id, wdOf(id)!.editor.index);
    }
  }
  function ignoreIssue(id: string, is: Issue, all: boolean) {
    const w = wdOf(id);
    if (!w) return;
    // Ignoring is not a change to the text: no undo step, as in Word.
    patch(id, (x) => ({ ...x, doc: ignoreWord(x.doc, is.word, all ? undefined : is.p), rev: x.rev + 1 }));
    emit({ type: "spellingIgnored", windowId: id, word: is.word, all, kind: is.kind });
    if (wdOf(id)!.pane === "editor") showIssue(id, wdOf(id)!.editor.index);
  }

  /* ----- track changes ----- */

  function toggleTrack(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    flush(id);
    const on = !w.doc.track;
    patch(id, (x) => ({ ...x, doc: { ...x.doc, track: on } }));
    emit({ type: "trackChangesToggled", windowId: id, on });
  }
  function setMarkup(id: string, m: WordState["markup"]) {
    patch(id, (x) => ({ ...x, markup: m }));
  }
  /** Accept or reject: the change(s) selected, or all of them. Then on to the next. */
  function resolve(id: string, accept: boolean, which: "this" | "all" | "allStop" = "this", moveNext = true) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const all = which !== "this";
    const items = changeList(w.doc);
    const ids = all ? items.map((c) => c.id) : changesAt(w.doc, w.sel);
    if (!ids.length) {
      if (!items.length) toast(id, "There are no tracked changes in this document.");
      else nextChange(id, 1);
      return;
    }
    const texts = items.filter((c) => ids.includes(c.id)).map((c) => ({ kind: c.kind, text: c.text, author: c.author }));
    const at = items.find((c) => c.id === ids[0])!.pos;
    if (edit(id, accept ? "Accept Change" : "Reject Change", (doc) => ({ doc: resolveChanges(doc, ids, accept), sel: caret(at) }))) {
      emit({ type: accept ? "changeAccepted" : "changeRejected", windowId: id, ids, texts, all });
      if (which === "allStop") toggleTrackOff(id);
      if (!all && moveNext) nextChange(id, 1, true);
    }
  }
  function toggleTrackOff(id: string) {
    const w = wdOf(id);
    if (w?.doc.track) toggleTrack(id);
  }
  function nextChange(id: string, dir: 1 | -1, quiet = false) {
    const w = wdOf(id);
    if (!w) return;
    const items = changeList(w.doc);
    if (!items.length) {
      if (!quiet) toast(id, "The document contains no comments or tracked changes.");
      return;
    }
    const ord = zoneOrder(w.doc, "body").concat(zoneOrder(w.doc, "header"), zoneOrder(w.doc, "footer"));
    const key = (p: { p: string; o: number }) => ord.indexOf(p.p) * 100000 + p.o;
    const [x0, y0] = ordered(w.doc, w.sel);
    const here = dir > 0 ? key(y0) : key(x0);
    const sorted = [...items].sort((a, c) => key(a.pos) - key(c.pos));
    let hit = dir > 0 ? sorted.find((c) => key(c.pos) >= here && !changesAt(w.doc, w.sel).includes(c.id)) : [...sorted].reverse().find((c) => key(c.pos) < here);
    if (!hit) hit = dir > 0 ? sorted[0] : sorted[sorted.length - 1];
    // Select the whole change.
    const p = paraOf(w.doc, hit.pos.p)!;
    let len = 0;
    let o = 0;
    for (const r of p.runs) {
      if ((r.ins ?? r.del) === hit.id && o >= hit.pos.o) len += r.t.length;
      else if (len) break;
      o += r.t.length;
    }
    setSel(id, { a: hit.pos, f: { p: hit.pos.p, o: hit.pos.o + len } });
  }

  /* ----- comments ----- */

  function newComment(id: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    flush(id);
    patch(id, (x) => ({ ...x, commentDraft: { id: null, replyTo: null, text: "" }, pane: x.pane === "nav" || x.pane === "editor" ? x.pane : x.pane }));
  }
  function setDraft(id: string, text: string) {
    patch(id, (x) => (x.commentDraft ? { ...x, commentDraft: { ...x.commentDraft, text } } : x));
  }
  function startReply(id: string, commentId: string) {
    patch(id, (x) => ({ ...x, commentDraft: { id: null, replyTo: commentId, text: "" } }));
  }
  function cancelDraft(id: string) {
    patch(id, (x) => ({ ...x, commentDraft: null }));
  }
  function postDraft(id: string) {
    const w = wdOf(id);
    const d = w?.commentDraft;
    if (!w || !d || !d.text.trim()) return;
    const text = d.text.trim();
    if (d.replyTo) {
      const to = w.doc.comments.find((c) => c.id === d.replyTo);
      if (edit(id, "Reply", (doc) => ({ doc: replyComment(doc, d.replyTo!, text, ME, now()) }))) emit({ type: "commentReplied", windowId: id, id: d.replyTo, text, to: to?.author ?? "" });
    } else {
      let cid = "";
      if (edit(id, "New Comment", (doc, sel) => {
        const r = addComment(doc, sel, text, ME, now());
        cid = r.id;
        return { doc: r.doc };
      }))
        emit({ type: "commentAdded", windowId: id, id: cid, text, anchor: commentText(wdOf(id)!.doc, cid) });
    }
    patch(id, (x) => ({ ...x, commentDraft: null }));
  }
  function resolveComment(id: string, commentId: string, on = true) {
    if (edit(id, on ? "Resolve" : "Reopen", (doc) => ({ doc: resComment(doc, commentId, on) }))) emit({ type: "commentResolved", windowId: id, id: commentId, on });
  }
  function deleteComment(id: string, commentId: string) {
    if (edit(id, "Delete Comment", (doc) => ({ doc: delComment(doc, commentId) }))) emit({ type: "commentDeleted", windowId: id, id: commentId });
  }
  function setPane(id: string, pane: WdPane) {
    flush(id);
    patch(id, (x) => ({ ...x, pane: x.pane === pane ? null : pane }));
  }

  /* ----- find and replace ----- */

  function navSearch(id: string, query: string) {
    const w = wdOf(id);
    if (!w) return;
    const hits = findAll(w.doc, query);
    patch(id, (x) => ({ ...x, pane: "nav", nav: { query, index: 0 } }));
    if (query) emit({ type: "wordFound", windowId: id, query, hits: hits.length, via: "nav" });
    if (hits[0]) setSel(id, { a: { p: hits[0].p, o: hits[0].o }, f: { p: hits[0].p, o: hits[0].o + hits[0].len } });
  }
  function navStep(id: string, dir: 1 | -1) {
    const w = wdOf(id);
    if (!w) return;
    const hits = findAll(w.doc, w.nav.query);
    if (!hits.length) return;
    const i = (w.nav.index + dir + hits.length) % hits.length;
    patch(id, (x) => ({ ...x, nav: { ...x.nav, index: i } }));
    setSel(id, { a: { p: hits[i].p, o: hits[i].o }, f: { p: hits[i].p, o: hits[i].o + hits[i].len } });
  }
  function openReplace(id: string, tab: "find" | "replace" = "replace") {
    const w = wdOf(id);
    if (!w) return;
    flush(id);
    const q = !collapsed(w.sel) && w.sel.a.p === w.sel.f.p ? selText(w) : w.nav.query;
    setDialog(id, { kind: "replace", tab, query: q, repl: "", matchCase: false, wholeWord: false, note: null });
  }
  function findNext(id: string) {
    const w = wdOf(id);
    const d = w?.dialog;
    if (!w || d?.kind !== "replace") return;
    const hits = findAll(w.doc, d.query, d);
    if (!hits.length) return patchDialog(id, { note: `We couldn't find what you were looking for.` } as Partial<WdDialog>);
    const [, y] = ordered(w.doc, w.sel);
    const ord = zoneOrder(w.doc, "body");
    const k = (h: { p: string; o: number }) => ord.indexOf(h.p) * 100000 + h.o;
    const hit = hits.find((h) => k(h) >= k(y)) ?? hits[0];
    setSel(id, { a: { p: hit.p, o: hit.o }, f: { p: hit.p, o: hit.o + hit.len } });
    patchDialog(id, { note: null } as Partial<WdDialog>);
    emit({ type: "wordFound", windowId: id, query: d.query, hits: hits.length, via: "dialog" });
  }
  function replaceOne(id: string) {
    const w = wdOf(id);
    const d = w?.dialog;
    if (!w || d?.kind !== "replace" || blocked(id)) return;
    const hits = findAll(w.doc, d.query, d);
    const [x0, y0] = ordered(w.doc, w.sel);
    const cur = hits.find((h) => h.p === x0.p && h.o === x0.o && y0.p === h.p && y0.o === h.o + h.len);
    if (cur) {
      if (edit(id, "Replace", (doc) => replaceAt(doc, cur, d.repl, { ...opts(w), ...d }))) emit({ type: "findReplaced", windowId: id, query: d.query, with: d.repl, count: 1, all: false });
    }
    findNext(id);
  }
  function replaceAll(id: string) {
    const w = wdOf(id);
    const d = w?.dialog;
    if (!w || d?.kind !== "replace" || blocked(id)) return;
    let count = 0;
    edit(id, "Replace All", (doc) => {
      const r = replAll(doc, d.query, d.repl, { ...d, ...opts(w) });
      count = r.count;
      return { doc: r.doc };
    });
    emit({ type: "findReplaced", windowId: id, query: d.query, with: d.repl, count, all: true });
    patchDialog(id, { note: count ? `All done. We made ${count} replacement${count === 1 ? "" : "s"}.` : "We couldn't find what you were looking for." } as Partial<WdDialog>);
  }

  /* ----- content controls ----- */

  function setControl(id: string, ccId: string, value: string) {
    const w = wdOf(id);
    if (!w || blocked(id)) return;
    const ctl = w.doc.controls[ccId];
    if (!ctl) return;
    if (edit(id, "Typing", (doc) => ({ doc: setCc(doc, ccId, value) })))
      emit({ type: "formFieldSet", windowId: id, id: ccId, title: ctl.title, value: ctl.type === "check" ? (value === "1" || value === CHECK_ON ? "1" : "0") : value, kind: ctl.type });
  }

  /* ----- File ----- */

  function setTab(id: string, t: WdTab) {
    if (t === "file") return openBackstage(id, "home");
    patch(id, (x) => ({ ...x, tab: t, backstage: null }));
  }
  function openBackstage(id: string, page: WdBackstage) {
    flush(id);
    patch(id, (x) => ({ ...x, backstage: page }));
    emit({ type: "wordBackstage", windowId: id, page });
  }
  function closeBackstage(id: string) {
    patch(id, (x) => (x.start ? x : { ...x, backstage: null }));
  }
  function setZoom(id: string, z: number) {
    patch(id, (x) => ({ ...x, zoom: Math.max(10, Math.min(500, Math.round(z))) }));
  }

  /** Write the document into a folder. Returns "clash" when a file of that name is there. */
  function writeTo(id: string, folder: string, name: string, format: "docx" | "dotx", replace: boolean, via: "save" | "saveAs"): "ok" | "clash" | string {
    flush(id);
    const w = wdOf(id);
    if (!w) return "gone";
    const fs = get().fs;
    const content = writeDoc(w.doc);
    let r = applyFs(fs, { type: "writeFile", parent: folder, name, content, replace, now: now() });
    if (!r.ok) return r.clashes?.length ? "clash" : r.error ?? "error";
    const over = getNode(r.fs, r.ids[0]);
    if (over && over.name !== name && over.name.toLowerCase() === name.toLowerCase()) {
      const rn = applyFs(r.fs, { type: "rename", id: over.id, name, now: now() });
      if (rn.ok) r = { ...r, fs: rn.fs };
    }
    const node = getNode(r.fs, r.ids[0])!;
    set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "save" }].slice(-30) }));
    patch(id, (x) => ({ ...x, fileId: node.id, name: node.name, saved: x.doc, backstage: null, protectedView: false, editingTemplate: format === "dotx" }));
    retitle(id);
    const path = pathOf(r.fs, node.id);
    emit({ type: "docSaved", windowId: id, path, name: node.name, folder: pathOf(r.fs, folder), via, format, replaced: replace, text: docPlainText(w.doc) });
    emit({ type: "saved", path, name: node.name, folder: pathOf(r.fs, folder), content: `[document ${node.name}]`, replaced: replace, via });
    const x = wdOf(id);
    if (x?.closing) {
      patch(id, (y) => ({ ...y, closing: false }));
      b.closeWin(id, true);
    }
    return "ok";
  }

  /** Ctrl+S and the Save button. A new document asks for a name first. */
  function save(id: string) {
    flush(id);
    const w = wdOf(id);
    if (!w || w.start) return;
    const fs = get().fs;
    const node = w.fileId ? getNode(fs, w.fileId) : undefined;
    if (node && !isInBin(fs, node.id) && node.parent && !w.protectedView) {
      writeTo(id, node.parent, node.name, extOf(node.name) === "dotx" ? "dotx" : "docx", true, "save");
      return;
    }
    patch(id, (x) => ({ ...x, dialog: { kind: "save", name: baseName(x.name), closing: false, isNew: true } }));
  }
  /** The "Save this file" box: a name and a folder (or Save / Don't Save / Cancel on close). */
  function saveDialogOk(id: string, name: string, folderPath: string, choice: "save" | "dontSave" | "cancel" = "save") {
    const w = wdOf(id);
    const d = w?.dialog;
    if (!w || d?.kind !== "save") return;
    if (d.closing) emit({ type: "savePrompt", choice, name: w.name });
    if (choice === "cancel") return void patch(id, (x) => ({ ...x, dialog: null, closing: false }));
    if (choice === "dontSave") {
      patch(id, (x) => ({ ...x, dialog: null }));
      bursts.delete(id);
      b.closeWin(id, true);
      return;
    }
    if (!d.isNew && w.fileId) {
      patch(id, (x) => ({ ...x, dialog: null }));
      save(id);
      return;
    }
    const folder = findByPath(get().fs, folderPath)?.id ?? knownFolderId(get().fs, "Documents");
    const clean = name.trim().replace(/\.docx$/i, "");
    if (!clean || !folder) return;
    const r = writeTo(id, folder, `${clean}.docx`, "docx", false, "saveAs");
    if (r === "clash") {
      message(
        id,
        "Microsoft Word",
        `A file named '${clean}.docx' already exists in this location. Do you want to replace it?`,
        [
          { id: "yes", label: "Yes", primary: true, run: () => writeTo(id, folder, `${clean}.docx`, "docx", true, "saveAs") },
          { id: "no", label: "No", run: () => patch(id, (x) => ({ ...x, dialog: d })) },
        ],
        "warning",
      );
      return;
    }
    if (r === "ok") patch(id, (x) => ({ ...x, dialog: x.dialog?.kind === "save" ? null : x.dialog }));
  }
  /** F12 and Save As > Browse: the Windows Save As box. */
  function saveAsDialog(id: string) {
    flush(id);
    const w = wdOf(id);
    if (!w || w.start) return;
    const fs = get().fs;
    const node = w.fileId ? getNode(fs, w.fileId) : undefined;
    const folder = node?.parent && !isInBin(fs, node.id) ? node.parent : knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "save", purpose: { kind: "wordSave", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: baseName(w.name), type: w.editingTemplate ? "dotx" : "docx", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  /** File > Export > Create PDF/XPS, or Save As with PDF chosen. */
  function pdfDialog(id: string) {
    flush(id);
    const w = wdOf(id);
    if (!w || w.start) return;
    const fs = get().fs;
    const node = w.fileId ? getNode(fs, w.fileId) : undefined;
    const folder = node?.parent && !isInBin(fs, node.id) ? node.parent : knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "save", purpose: { kind: "wordPdf", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: baseName(w.name), type: "pdf", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  function writePdfFile(id: string, folder: string, name: string, replace: boolean): "ok" | "clash" | string {
    flush(id);
    const w = wdOf(id);
    if (!w) return "gone";
    const fs = get().fs;
    const from = w.fileId && getNode(fs, w.fileId) ? pathOf(fs, w.fileId) : null;
    const content = writePdf(w.doc, from, w.name, isDirty(w), now());
    const r = applyFs(fs, { type: "writeFile", parent: folder, name, content, replace, now: now() });
    if (!r.ok) return r.clashes?.length ? "clash" : r.error ?? "error";
    set((s) => ({ ...s, fs: r.fs, fsUndo: [...s.fsUndo, { fs, what: "export" }].slice(-30) }));
    patch(id, (x) => ({ ...x, backstage: null }));
    const path = pathOf(r.fs, r.ids[0]);
    emit({ type: "pdfExported", windowId: id, app: "word", path, name, from, unsaved: isDirty(w), text: docPlainText(w.doc) });
    toast(id, `Published as a PDF: ${name}.`);
    return "ok";
  }
  /** File > Open > Browse: the Windows Open box. */
  function openDialog(id: string) {
    const fs = get().fs;
    const folder = knownFolderId(fs, "Documents") ?? "root";
    b.closeTransient();
    set((s) => ({ ...s, fileDialog: { mode: "open", purpose: { kind: "wordOpen", winId: id }, ownerId: id, tabId: "", folder, history: [folder], index: 0, fileName: "", type: "word", selection: null, confirm: null, error: null, renaming: null, search: "" } }));
  }
  /** Documents for File > Open and the Start screen's Recent list. */
  function recent(n = 12) {
    const fs = get().fs;
    return Object.values(fs.nodes)
      .filter((x) => x.kind === "file" && ["docx", "dotx"].includes(extOf(x.name)) && !isInBin(fs, x.id))
      .sort((p, q) => q.modified - p.modified)
      .slice(0, n)
      .map((x) => ({ id: x.id, name: x.name, folder: x.parent ? pathOf(fs, x.parent) : "", modified: x.modified }));
  }
  /** Templates for File > New: the company's own ones in Documents/Templates. */
  function templates() {
    const fs = get().fs;
    return Object.values(fs.nodes)
      .filter((x) => x.kind === "file" && extOf(x.name) === "dotx" && !isInBin(fs, x.id))
      .sort((p, q) => p.name.localeCompare(q.name))
      .map((x) => ({ id: x.id, name: baseName(x.name), path: pathOf(fs, x.id) }));
  }
  function saveFolders(): string[] {
    const fs = get().fs;
    const docsId = knownFolderId(fs, "Documents");
    const out = ["Documents"];
    const walk = (fid: string, path: string, depth: number) => {
      for (const c of childrenOf(fs, fid)
        .filter((n) => n.kind === "folder")
        .sort((p, q) => p.name.localeCompare(q.name))) {
        out.push(`${path}/${c.name}`);
        if (depth < 2) walk(c.id, `${path}/${c.name}`, depth + 1);
      }
    };
    if (docsId) walk(docsId, "Documents", 1);
    out.push("Desktop", "Downloads");
    return out;
  }

  /* ----- keyboard ----- */

  /** Shortcuts. `inEditor`: the key came from the page itself. */
  function onKey(id: string, e: { key: string; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; metaKey: boolean }, inEditor: boolean, inField: boolean): boolean {
    const w = wdOf(id);
    if (!w) return false;
    if (w.dialog) return false;
    const k = e.key.toLowerCase();
    const ctrl = e.ctrlKey || e.metaKey;
    if (w.backstage) {
      if (e.key === "Escape" && !w.start) {
        closeBackstage(id);
        return true;
      }
      return false;
    }
    if (inField && !inEditor) {
      if (ctrl && k === "s") return save(id), true;
      return false;
    }
    if (e.key === "Escape") {
      if (w.painter) return patch(id, (x) => ({ ...x, painter: null })), true;
      if (w.zone !== "body") return editZone(id, "body"), true;
      if (w.pane) return setPane(id, null), true;
      return false;
    }
    if (e.key === "F12") return saveAsDialog(id), true;
    if (e.key === "F7") return openEditor(id), true;
    if (ctrl && !e.altKey) {
      if (e.shiftKey && k === "n") return style(id, "Normal"), true;
      if (e.shiftKey && k === "e") return toggleTrack(id), true;
      if (e.shiftKey && k === "l") return list(id, "bullet"), true;
      if (e.shiftKey && (k === ">" || k === ".")) return growFont(id, 1), true;
      if (e.shiftKey && (k === "<" || k === ",")) return growFont(id, -1), true;
      switch (k) {
        case "s":
          return save(id), true;
        case "z":
          return undo(id), true;
        case "y":
          return redo(id), true;
        case "b":
        case "i":
        case "u":
          return toggle(id, k), true;
        case "a":
          return selectAll(id), true;
        case "c":
          return copy(id), true;
        case "x":
          return copy(id, true), true;
        case "v":
          return paste(id), true;
        case "f":
          return patch(id, (x) => ({ ...x, pane: "nav" })), true;
        case "h":
          return openReplace(id, "replace"), true;
        case "e":
          return align(id, "center"), true;
        case "l":
          return align(id, "left"), true;
        case "r":
          return align(id, "right"), true;
        case "j":
          return align(id, "justify"), true;
        case "enter":
          return pageBreak(id), true;
        case "n":
          return blank(), true;
        case "o":
          return openBackstage(id, "open"), true;
        case "p":
          return openBackstage(id, "print"), true;
        case "w":
          return requestClose(id), true;
        case "backspace":
          return backspace(id, true), true;
        case "delete":
          return del(id, true), true;
        case "]":
          return growFont(id, 1), true;
        case "[":
          return growFont(id, -1), true;
      }
    }
    if (ctrl && e.altKey && ["1", "2", "3"].includes(k)) return style(id, `Heading ${k}` as StyleName), true;
    if (ctrl && e.altKey && k === "m") return newComment(id), true;
    if (!inEditor) {
      // In Word the ribbon never keeps the keyboard: after a ribbon button
      // (Insert Table, a style) the learner types straight into the page.
      const typing = (e.key.length === 1 && !ctrl && !e.altKey) || ["Enter", "Backspace", "Delete", "Tab"].includes(e.key);
      if (!typing || w.start || w.protectedView || w.zone !== "body" || blocked(id)) return false;
      // (globalThis: this controller has a document() of its own.)
      globalThis.document?.querySelector<HTMLElement>(`[data-win-id="${id}"] .wd-flow`)?.focus({ preventScroll: true });
      if (e.key.length === 1) return type(id, e.key), true;
    }
    if (e.key === "Enter" && !ctrl) {
      if (e.shiftKey) return type(id, "\n"), true;
      return enter(id), true;
    }
    if (e.key === "Backspace") return backspace(id), true;
    if (e.key === "Delete") return del(id), true;
    if (e.key === "Tab") return tab(id, e.shiftKey), true;
    return false;
  }

  /* ----- surviving a page reload ----- */

  function snapshot(): WordSnap[] {
    for (const id of bursts.keys()) flush(id);
    const s = get();
    return s.wm.wins
      .filter((w) => w.app === "word")
      .sort((p, q) => p.z - q.z)
      .map((win) => {
        const w = wdOf(win.id)!;
        return { doc: w.doc, dirty: isDirty(w), name: w.name, fileId: w.fileId, editingTemplate: w.editingTemplate, fromTemplate: w.fromTemplate, protectedView: w.protectedView, start: w.start, sel: w.sel, zoom: w.zoom, bounds: win.bounds, maximised: win.maximised };
      });
  }
  function restoreWindows(list: WordSnap[]) {
    for (const k of list) {
      if (k.fileId && !getNode(get().fs, k.fileId)) k.fileId = null;
      const w = newWordState(k.doc, { name: k.name, fileId: k.fileId, editingTemplate: !!k.editingTemplate, fromTemplate: k.fromTemplate ?? null, protectedView: !!k.protectedView, start: !!k.start, backstage: k.start ? "home" : null, zoom: k.zoom ?? 100 });
      if (k.sel && paraOf(k.doc, k.sel.a.p) && paraOf(k.doc, k.sel.f.p)) w.sel = k.sel;
      if (k.dirty) w.saved = { ...k.doc, seq: -1 };
      const m = /^Document(\d+)$/.exec(k.name);
      if (m) docs = Math.max(docs, Number(m[1]));
      const id = newWindow(w);
      if (k.bounds) b.wm({ type: "resize", id, bounds: k.bounds });
      if (k.maximised) b.wm({ type: "maximise", id });
    }
  }

  /* ----- a plain picture for checks ----- */

  function view(winId: string): DocView | null {
    const w = wdOf(winId);
    if (!w) return null;
    const fs = get().fs;
    return {
      ...docOut(w.doc),
      windowId: winId,
      path: w.fileId && getNode(fs, w.fileId) ? pathOf(fs, w.fileId) : null,
      name: w.name,
      dirty: isDirty(w),
      editingTemplate: w.editingTemplate,
      fromTemplate: w.fromTemplate,
      protectedView: w.protectedView,
      selection: w.start ? null : selText(w),
    };
  }
  /** By window id, by path (the open window, or the file read from disk), or the front Word window. */
  function document(pathOrId?: string): DocView | null {
    const s = get();
    if (!pathOrId) {
      const win = s.wm.wins.filter((x) => x.app === "word").sort((p, q) => q.z - p.z)[0];
      return win ? view(win.id) : null;
    }
    if (wdOf(pathOrId)) return view(pathOrId);
    const n = findByPath(s.fs, pathOrId);
    if (!n || n.kind !== "file") return null;
    const open = openWindowFor(n.id);
    if (open) return view(open);
    const doc = docFromFile(n.name, n.content);
    return { ...docOut(doc), windowId: null, path: pathOf(s.fs, n.id), name: n.name, dirty: false, editingTemplate: false, fromTemplate: null, protectedView: false, selection: null };
  }

  /** Close every Word window without saving (a step that starts on a clear desk). */
  function closeAll() {
    for (const w of get().wm.wins.filter((x) => x.app === "word")) {
      bursts.delete(w.id);
      b.closeWin(w.id, true);
    }
  }

  return {
    wdOf,
    patch,
    toast,
    message,
    closeDialog,
    setDialog,
    patchDialog,
    flush,
    // windows
    open,
    blank,
    openFile,
    fromTemplate,
    openText,
    enableEditing,
    requestClose,
    closeAll,
    // selection and typing
    setSel,
    clickAt,
    selectAll,
    selectText,
    type,
    enter,
    backspace,
    del,
    tab,
    undo,
    redo,
    copy,
    paste,
    // formatting
    toggle,
    setFmt,
    growFont,
    clearFormatting,
    style,
    list,
    indent,
    align,
    spacing,
    startPainter,
    applyPainter,
    // insert and layout
    insertTable,
    tableOp,
    pictureDialog,
    insertPicture,
    pageBreak,
    dateFormats,
    insertDate,
    editZone,
    pageNumber,
    margins,
    orientation,
    // review
    issues,
    openEditor,
    showIssue,
    fixIssue,
    ignoreIssue,
    toggleTrack,
    setMarkup,
    resolve,
    nextChange,
    newComment,
    setDraft,
    startReply,
    cancelDraft,
    postDraft,
    resolveComment,
    deleteComment,
    setPane,
    navSearch,
    navStep,
    openReplace,
    findNext,
    replaceOne,
    replaceAll,
    setControl,
    // file
    setTab,
    openBackstage,
    closeBackstage,
    setZoom,
    writeTo,
    save,
    saveDialogOk,
    saveAsDialog,
    pdfDialog,
    writePdfFile,
    openDialog,
    recent,
    templates,
    saveFolders,
    onKey,
    snapshot,
    restoreWindows,
    view,
    document,
    openPath: b.openPath,
  };
}

/** Each style's font size in points (for Grow Font). */
export const STYLE_SIZE: Record<StyleName, number> = {
  Normal: 12,
  "No Spacing": 12,
  Title: 28,
  Subtitle: 14,
  "Heading 1": 20,
  "Heading 2": 16,
  "Heading 3": 14,
  Quote: 12,
  "List Paragraph": 12,
};

void updatePara;
