/* Notepad's document: text, selection and a real undo/redo stack.
 * Pure reducer, no React. Typing runs merge into one undo step the way the
 * Windows 11 Notepad does: a run of letters typed in one go undoes together,
 * a paste, cut or delete is its own step, and a new line starts a new step. */

export interface Sel {
  start: number;
  end: number;
}

export interface Snapshot {
  text: string;
  sel: Sel;
}

export type EditKind = "type" | "delete" | "paste" | "cut" | "replace";

export interface NoteDoc {
  text: string;
  sel: Sel;
  undo: Snapshot[];
  redo: Snapshot[];
  /** Text as last saved (or opened). Unsaved when text differs. */
  saved: string;
  /** File system id once saved or opened from a file. */
  fileId: string | null;
  /** "Untitled" or the file name, e.g. "Timesheet 12-12-2022.txt". */
  name: string;
  /** For merging typing runs into one undo step. */
  last?: { kind: EditKind; at: number; end: number };
}

export type DocAction =
  /** The new full text after a user edit, with the caret after it. */
  | { type: "edit"; text: string; sel: Sel; kind?: EditKind; now: number }
  | { type: "select"; sel: Sel }
  | { type: "undo" }
  | { type: "redo" }
  /** Insert at the selection (paste, or typing from "Do it for me"). */
  | { type: "insert"; text: string; kind?: EditKind; now: number }
  /** Remove the selection (Delete key, Edit > Delete, cut). */
  | { type: "deleteSel"; kind?: EditKind; now: number }
  | { type: "selectAll" }
  | { type: "saved"; fileId: string; name: string }
  | { type: "load"; text: string; fileId: string | null; name: string };

const BAD_NAME_CHARS = ["/", ":", "*", "?", '"', "<", ">", "|", String.fromCharCode(92)];

/** Merge typing within this many ms into one step. */
export const MERGE_MS = 2000;
export const UNDO_LIMIT = 200;

export function newDoc(text = "", name = "Untitled", fileId: string | null = null): NoteDoc {
  return { text, sel: { start: 0, end: 0 }, undo: [], redo: [], saved: text, fileId, name };
}

export function isDirty(d: NoteDoc): boolean {
  return d.text !== d.saved;
}

export function canUndo(d: NoteDoc): boolean {
  return d.undo.length > 0;
}

export function canRedo(d: NoteDoc): boolean {
  return d.redo.length > 0;
}

export function selectedText(d: NoteDoc): string {
  const a = Math.min(d.sel.start, d.sel.end);
  const b = Math.max(d.sel.start, d.sel.end);
  return d.text.slice(a, b);
}

function clampSel(sel: Sel, len: number): Sel {
  const c = (n: number) => Math.max(0, Math.min(len, n));
  return { start: c(sel.start), end: c(sel.end) };
}

/** Work out what changed between two texts: was it a plain insertion of
 * characters typed at one spot? */
function classify(prev: string, next: string): { kind: EditKind; insertedNewline: boolean } {
  if (next.length > prev.length) {
    let i = 0;
    while (i < prev.length && prev[i] === next[i]) i++;
    const added = next.length - prev.length;
    const inserted = next.slice(i, i + added);
    if (prev.slice(i) === next.slice(i + added)) return { kind: "type", insertedNewline: inserted.includes("\n") };
    return { kind: "replace", insertedNewline: inserted.includes("\n") };
  }
  if (next.length < prev.length) return { kind: "delete", insertedNewline: false };
  return { kind: "replace", insertedNewline: false };
}

function commit(d: NoteDoc, text: string, sel: Sel, kind: EditKind, now: number, insertedNewline = false): NoteDoc {
  if (text === d.text) return { ...d, sel: clampSel(sel, text.length) };
  const prevSel = d.sel;
  const caretStart = Math.min(prevSel.start, prevSel.end);
  // Merge a typing (or backspacing) run into the step before it.
  const mergeable =
    !!d.last &&
    d.last.kind === kind &&
    (kind === "type" || kind === "delete") &&
    !insertedNewline &&
    now - d.last.at <= MERGE_MS &&
    prevSel.start === prevSel.end &&
    caretStart === d.last.end &&
    d.undo.length > 0;
  const undo = mergeable ? d.undo : [...d.undo, { text: d.text, sel: d.sel }].slice(-UNDO_LIMIT);
  const s = clampSel(sel, text.length);
  return {
    ...d,
    text,
    sel: s,
    undo,
    redo: [],
    last: { kind, at: now, end: s.end },
  };
}

export function docReducer(d: NoteDoc, a: DocAction): NoteDoc {
  switch (a.type) {
    case "edit": {
      const c = classify(d.text, a.text);
      return commit(d, a.text, a.sel, a.kind ?? c.kind, a.now, c.insertedNewline);
    }
    case "select":
      return { ...d, sel: clampSel(a.sel, d.text.length), last: undefined };
    case "insert": {
      const s = Math.min(d.sel.start, d.sel.end);
      const e = Math.max(d.sel.start, d.sel.end);
      const text = d.text.slice(0, s) + a.text + d.text.slice(e);
      const caret = s + a.text.length;
      const kind = a.kind ?? "paste";
      return commit(d, text, { start: caret, end: caret }, kind, a.now, kind !== "type" || a.text.includes("\n"));
    }
    case "deleteSel": {
      const s = Math.min(d.sel.start, d.sel.end);
      const e = Math.max(d.sel.start, d.sel.end);
      if (s === e) return d;
      const text = d.text.slice(0, s) + d.text.slice(e);
      return commit(d, text, { start: s, end: s }, a.kind ?? "delete", a.now, true);
    }
    case "selectAll":
      return { ...d, sel: { start: 0, end: d.text.length }, last: undefined };
    case "undo": {
      if (!d.undo.length) return d;
      const prev = d.undo[d.undo.length - 1];
      return {
        ...d,
        text: prev.text,
        sel: prev.sel,
        undo: d.undo.slice(0, -1),
        redo: [...d.redo, { text: d.text, sel: d.sel }],
        last: undefined,
      };
    }
    case "redo": {
      if (!d.redo.length) return d;
      const next = d.redo[d.redo.length - 1];
      return {
        ...d,
        text: next.text,
        sel: next.sel,
        redo: d.redo.slice(0, -1),
        undo: [...d.undo, { text: d.text, sel: d.sel }],
        last: undefined,
      };
    }
    case "saved":
      return { ...d, saved: d.text, fileId: a.fileId, name: a.name };
    case "load":
      return newDoc(a.text, a.name, a.fileId);
  }
}

/** "Ln 3, Col 14" for the caret (end of the selection), 1-based. */
export function caretPos(d: NoteDoc): { ln: number; col: number } {
  const upto = d.text.slice(0, d.sel.end);
  const lines = upto.split("\n");
  return { ln: lines.length, col: lines[lines.length - 1].length + 1 };
}

/** Notepad's suggested file name: the first line, trimmed, else "Untitled". */
export function suggestedName(d: NoteDoc): string {
  if (d.fileId) return d.name;
  const first = d.text.split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  const clean = first
    .split("")
    .filter((ch) => !BAD_NAME_CHARS.includes(ch))
    .join("")
    .slice(0, 40)
    .trim();
  return `${clean || "Untitled"}.txt`;
}
