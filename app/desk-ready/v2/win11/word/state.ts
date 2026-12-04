/* The practice Word's window state, its events and the picture of a
 * document that lesson checks read. Types only. */

import type { DocOut, Fmt, Sel, StyleName, WDoc, Zone } from "./doc";

export type WdTab = "file" | "home" | "insert" | "draw" | "design" | "layout" | "references" | "mailings" | "review" | "view" | "help" | "tableDesign" | "tableLayout" | "headerFooter";
export type WdBackstage = "home" | "new" | "open" | "info" | "save" | "saveAs" | "print" | "share" | "export" | "close" | "account" | "options";

export type WdDialog =
  | { kind: "replace"; tab: "find" | "replace" | "goto"; query: string; repl: string; matchCase: boolean; wholeWord: boolean; note: string | null }
  | { kind: "save"; name: string; closing: boolean; isNew: boolean; folder?: string }
  | { kind: "date"; pick: number }
  | { kind: "table"; rows: number; cols: number }
  | { kind: "message"; title: string; body: string; icon?: "warning" | "info" | "error" | "question"; buttons: { id: string; label: string; primary?: boolean; run?: () => void }[] };

export type WdPane = "nav" | "editor" | "comments" | null;

export interface WordState {
  kind: "word";
  /** Word's Start screen, before a document is open. */
  start: boolean;
  doc: WDoc;
  /** The document as last opened or saved (dirty when doc differs). */
  saved: WDoc;
  fileId: string | null;
  /** "Document1", or the file's name with its ending. */
  name: string;
  /** Opened the template file itself for editing (File > Open on a .dotx). */
  editingTemplate: boolean;
  /** The template a new document was made from (its path). */
  fromTemplate: string | null;
  /** Opened from an email: read-only until Enable Editing. */
  protectedView: boolean;
  sel: Sel;
  /** Where the caret is: the body, or the header or footer being edited. */
  zone: Zone;
  /** Formatting chosen with nothing selected, for the next letters typed. */
  pending: Fmt | null;
  undo: { doc: WDoc; sel: Sel; what: string }[];
  redo: { doc: WDoc; sel: Sel; what: string }[];
  /** The undo step typing is adding to, so a word is one undo. */
  typing: { para: string; at: number } | null;
  tab: WdTab;
  backstage: WdBackstage | null;
  zoom: number;
  dialog: WdDialog | null;
  pane: WdPane;
  /** The Navigation pane's search, its matches and which is selected. */
  nav: { query: string; index: number };
  /** The Editor pane: which issue it is showing. */
  editor: { index: number; done: boolean };
  /** Review > Show Markup: All Markup, Simple Markup or No Markup. */
  markup: "all" | "simple" | "none";
  /** Format Painter: the formatting it carries. */
  painter: { fmt: Fmt; style: StyleName; sticky: boolean } | null;
  /** A comment box being written (new, or a reply). */
  commentDraft: { id: string | null; replyTo: string | null; text: string } | null;
  /** Close the window once the save prompt is answered. */
  closing: boolean;
  docNo: number;
  toast: { id: number; text: string } | null;
  /** Bumped when the document must be drawn again from outside the editor. */
  rev: number;
}

/* ---------- events ---------- */

export type WordEvent =
  | { type: "docOpened"; windowId: string; path: string | null; name: string; via: "file" | "attachment" | "new" | "template" | "start"; template?: string }
  | { type: "docSaved"; windowId: string; path: string; name: string; folder: string; via: "save" | "saveAs"; format: "docx" | "dotx"; replaced: boolean; text: string }
  | { type: "textTyped"; windowId: string; paraId: string; text: string; inserted: string; style: StyleName }
  | { type: "styleApplied"; windowId: string; style: StyleName; paraText: string; paraIds: string[]; count: number }
  | { type: "formatApplied"; windowId: string; app: "word"; what: string; value: unknown; text: string }
  | { type: "listApplied"; windowId: string; kind: "bullet" | "number"; on: boolean; count: number; texts: string[] }
  | { type: "paraFormatted"; windowId: string; what: "align" | "spacing" | "indent"; value: unknown; count: number }
  | { type: "tableInserted"; windowId: string; rows: number; cols: number; via: "grid" | "dialog" | "paste" }
  | { type: "tableEdited"; windowId: string; op: string; rows: number; cols: number }
  | { type: "wordPictureInserted"; windowId: string; name: string; path: string }
  | { type: "pageBreakInserted"; windowId: string }
  | { type: "headerFooterEdited"; windowId: string; zone: "header" | "footer"; text: string }
  | { type: "pageNumberInserted"; windowId: string; where: "header" | "footer" }
  | { type: "dateInserted"; windowId: string; text: string }
  | { type: "spellingFixed"; windowId: string; from: string; to: string; kind: "spelling" | "grammar"; via: "editor" | "menu" }
  | { type: "spellingIgnored"; windowId: string; word: string; all: boolean; kind: "spelling" | "grammar" }
  | { type: "editorOpened"; windowId: string; issues: number }
  | { type: "trackChangesToggled"; windowId: string; on: boolean }
  | { type: "changeAccepted" | "changeRejected"; windowId: string; ids: string[]; texts: { kind: "ins" | "del"; text: string; author: string }[]; all: boolean }
  | { type: "commentAdded"; windowId: string; id: string; text: string; anchor: string }
  | { type: "commentReplied"; windowId: string; id: string; text: string; to: string }
  | { type: "commentResolved"; windowId: string; id: string; on: boolean }
  | { type: "commentDeleted"; windowId: string; id: string }
  | { type: "wordFound"; windowId: string; query: string; hits: number; via: "nav" | "dialog" }
  | { type: "findReplaced"; windowId: string; query: string; with: string; count: number; all: boolean }
  | { type: "pdfExported"; windowId: string; app: "word"; path: string; name: string; from: string | null; unsaved: boolean; text: string }
  | { type: "templateUsed"; windowId: string; template: string }
  | { type: "formFieldSet"; windowId: string; id: string; title: string; value: string; kind: "text" | "date" | "check" | "drop" }
  | { type: "layoutChanged"; windowId: string; what: "margins" | "orientation"; value: string }
  | { type: "wordUndone" | "wordRedone"; windowId: string; what: string }
  | { type: "wordBackstage"; windowId: string; page: WdBackstage }
  | { type: "wordPrompt"; windowId: string; prompt: string; choice: string }
  | { type: "wordCopied"; windowId: string; text: string; cut: boolean }
  | { type: "wordPasted"; windowId: string; text: string; asTable: boolean };

/** What handle.document() gives a check. */
export type DocView = DocOut & {
  windowId: string | null;
  path: string | null;
  name: string;
  /** Changed since it was opened or saved. */
  dirty: boolean;
  /** This is the template file itself (.dotx), open for editing. */
  editingTemplate: boolean;
  fromTemplate: string | null;
  protectedView: boolean;
  /** The selected text, when the document is open. */
  selection: string | null;
};
