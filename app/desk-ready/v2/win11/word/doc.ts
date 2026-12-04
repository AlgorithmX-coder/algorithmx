/* The practice Word document: a pure model and the edits a person makes to
 * it. Paragraphs carry a real style; runs carry formatting, tracked-change
 * marks, comment anchors and content-control membership. Tables hold one
 * paragraph per cell. No React, no DOM, no clock (callers pass `at`).
 *
 * A position is a paragraph id and an offset into its text (UTF-16 units,
 * as the DOM counts). Edits work on a paragraph exploded into characters,
 * each with its formatting, then merged back into runs. */

export type StyleName = "Normal" | "No Spacing" | "Title" | "Subtitle" | "Heading 1" | "Heading 2" | "Heading 3" | "Quote" | "List Paragraph";

export const STYLES: StyleName[] = ["Normal", "No Spacing", "Heading 1", "Heading 2", "Heading 3", "Title", "Subtitle", "Quote", "List Paragraph"];

export interface Fmt {
  b?: boolean;
  i?: boolean;
  u?: boolean;
  strike?: boolean;
  color?: string;
  hl?: string;
  font?: string;
  size?: number;
  /** Tracked insertion or deletion: the change id. */
  ins?: string;
  del?: string;
  /** Comments anchored on this text. */
  c?: string[];
  /** Placeholder text ("[Recipient name]"): a click selects all of it. */
  ph?: boolean;
  /** Belongs to a content control. */
  cc?: string;
  /** A field: the page number. */
  fld?: "page" | "pages";
}

export interface Run extends Fmt {
  t: string;
}

export type Align = "left" | "center" | "right" | "justify";

export interface Para {
  kind: "p";
  id: string;
  style: StyleName;
  runs: Run[];
  align?: Align;
  list?: { kind: "bullet" | "number"; level: number };
  /** Left indent in steps of 1.27 cm (not lists). */
  indent?: number;
  /** Line spacing multiple (1, 1.15, 1.5, 2...). */
  spacing?: number;
  /** The paragraph mark itself is a tracked insertion or deletion. */
  ins?: string;
  del?: string;
}

export interface Table {
  kind: "table";
  id: string;
  rows: Para[][];
  header?: boolean;
}

export interface Pic {
  kind: "pic";
  id: string;
  name: string;
  path: string;
  w: number;
  h: number;
}

export interface Brk {
  kind: "break";
  id: string;
}

export type Block = Para | Table | Pic | Brk;

export interface Change {
  id: string;
  kind: "ins" | "del";
  author: string;
  at: number;
}

export interface Reply {
  id: string;
  author: string;
  at: number;
  text: string;
}

export interface Comment {
  id: string;
  author: string;
  at: number;
  text: string;
  replies: Reply[];
  resolved?: boolean;
}

export interface Control {
  id: string;
  type: "text" | "date" | "check" | "drop";
  title: string;
  /** Shown while it is empty ("Click or tap here to enter text."). */
  ph: string;
  options?: string[];
}

export type Margins = "normal" | "narrow" | "moderate" | "wide";

export interface WDoc {
  v: 1;
  blocks: Block[];
  header: Para[];
  footer: Para[];
  changes: Record<string, Change>;
  comments: Comment[];
  controls: Record<string, Control>;
  page: { margins: Margins; orient: "portrait" | "landscape" };
  track: boolean;
  /** Spelling ignored: "all:<word>" or "once:<paraId>:<word>". */
  ignored: string[];
  seq: number;
}

export interface Pos {
  p: string;
  o: number;
}

export interface Sel {
  a: Pos;
  f: Pos;
}

export type Zone = "body" | "header" | "footer";

export const CHECK_ON = "☒";
export const CHECK_OFF = "☐";

/* ---------- building ---------- */

export function emptyDoc(): WDoc {
  return { v: 1, blocks: [{ kind: "p", id: "p1", style: "Normal", runs: [] }], header: [], footer: [], changes: {}, comments: [], controls: {}, page: { margins: "normal", orient: "portrait" }, track: false, ignored: [], seq: 2 };
}

/** Mint ids while an edit runs; `done` writes the counter back. */
function ids(doc: WDoc) {
  let seq = doc.seq;
  return {
    next: (prefix: string) => `${prefix}${seq++}`,
    done: (d: WDoc): WDoc => (d.seq === seq ? d : { ...d, seq }),
  };
}

/* ---------- runs and characters ---------- */

interface Ch {
  ch: string;
  f: Fmt;
}

const fmtOf = (r: Run): Fmt => {
  const { t: _t, ...f } = r;
  void _t;
  return f;
};

function explode(p: Para): Ch[] {
  const out: Ch[] = [];
  for (const r of p.runs) {
    const f = fmtOf(r);
    for (const ch of r.t.split("")) out.push({ ch, f });
  }
  return out;
}

const KEYS: (keyof Fmt)[] = ["b", "i", "u", "strike", "color", "hl", "font", "size", "ins", "del", "ph", "cc", "fld"];

export function fmtEq(a: Fmt, b: Fmt): boolean {
  if (a === b) return true;
  for (const k of KEYS) if ((a[k] ?? undefined) !== (b[k] ?? undefined)) return false;
  const ca = a.c ?? [];
  const cb = b.c ?? [];
  return ca.length === cb.length && ca.every((x, i) => x === cb[i]);
}

/** Drop empty keys so stored runs stay small and comparable. */
function clean(f: Fmt): Fmt {
  const out: Fmt = {};
  for (const k of KEYS) {
    const v = f[k];
    if (v !== undefined && v !== false && v !== "") (out as Record<string, unknown>)[k] = v;
  }
  if (f.c?.length) out.c = [...f.c].sort();
  return out;
}

function implode(chs: Ch[]): Run[] {
  const out: Run[] = [];
  for (const c of chs) {
    const last = out[out.length - 1];
    // Fields stay one run each, so a page number is never merged into text.
    if (last && !c.f.fld && !last.fld && fmtEq(fmtOf(last), c.f)) last.t += c.ch;
    else out.push({ t: c.ch, ...clean(c.f) });
  }
  return out;
}

export const paraText = (p: Para) => p.runs.map((r) => r.t).join("");
/** The text as it will read once every tracked change is accepted. */
export const finalText = (p: Para) =>
  p.runs
    .filter((r) => !r.del)
    .map((r) => r.t)
    .join("");
/** The text as it read before the tracked changes. */
export const originalText = (p: Para) =>
  p.runs
    .filter((r) => !r.ins)
    .map((r) => r.t)
    .join("");

/* ---------- finding paragraphs ---------- */

export interface Where {
  zone: Zone;
  /** Index in the zone's list (blocks for the body). */
  i: number;
  /** For a table cell. */
  r?: number;
  c?: number;
}

interface Index {
  order: string[];
  where: Map<string, Where>;
  para: Map<string, Para>;
}

const cache = new WeakMap<WDoc, Index>();

export function index(doc: WDoc): Index {
  const hit = cache.get(doc);
  if (hit) return hit;
  const order: string[] = [];
  const where = new Map<string, Where>();
  const para = new Map<string, Para>();
  doc.blocks.forEach((b, i) => {
    if (b.kind === "p") {
      order.push(b.id);
      where.set(b.id, { zone: "body", i });
      para.set(b.id, b);
    } else if (b.kind === "table")
      b.rows.forEach((row, r) =>
        row.forEach((cell, c) => {
          order.push(cell.id);
          where.set(cell.id, { zone: "body", i, r, c });
          para.set(cell.id, cell);
        }),
      );
  });
  (["header", "footer"] as const).forEach((zone) =>
    doc[zone].forEach((p, i) => {
      order.push(p.id);
      where.set(p.id, { zone, i });
      para.set(p.id, p);
    }),
  );
  const out = { order, where, para };
  cache.set(doc, out);
  return out;
}

export const paraOf = (doc: WDoc, id: string) => index(doc).para.get(id);
export const whereOf = (doc: WDoc, id: string) => index(doc).where.get(id);
export const inTable = (doc: WDoc, id: string) => whereOf(doc, id)?.r !== undefined;

/** Paragraph ids of one zone, in reading order. */
export function zoneOrder(doc: WDoc, zone: Zone): string[] {
  const ix = index(doc);
  return ix.order.filter((id) => ix.where.get(id)!.zone === zone);
}

/** Replace one paragraph (anywhere: body, a cell, the header or footer). */
export function updatePara(doc: WDoc, id: string, fn: (p: Para) => Para): WDoc {
  const w = whereOf(doc, id);
  if (!w) return doc;
  if (w.zone !== "body") {
    const list = doc[w.zone].slice();
    const next = fn(list[w.i]);
    if (next === list[w.i]) return doc;
    list[w.i] = next;
    return { ...doc, [w.zone]: list };
  }
  const blocks = doc.blocks.slice();
  const b = blocks[w.i];
  if (b.kind === "p") {
    const next = fn(b);
    if (next === b) return doc;
    blocks[w.i] = next;
  } else if (b.kind === "table" && w.r !== undefined && w.c !== undefined) {
    const cell = b.rows[w.r][w.c];
    const next = fn(cell);
    if (next === cell) return doc;
    const rows = b.rows.map((row, r) => (r === w.r ? row.map((x, c) => (c === w.c ? next : x)) : row));
    blocks[w.i] = { ...b, rows };
  }
  return { ...doc, blocks };
}

/** Compare two positions in reading order. */
export function cmpPos(doc: WDoc, a: Pos, b: Pos): number {
  if (a.p === b.p) return a.o - b.o;
  const ord = index(doc).order;
  return ord.indexOf(a.p) - ord.indexOf(b.p);
}

export function ordered(doc: WDoc, s: Sel): [Pos, Pos] {
  return cmpPos(doc, s.a, s.f) <= 0 ? [s.a, s.f] : [s.f, s.a];
}

export const collapsed = (s: Sel) => s.a.p === s.f.p && s.a.o === s.f.o;
export const caret = (p: Pos): Sel => ({ a: p, f: p });

/** Paragraph ids a selection touches, in order. */
export function parasIn(doc: WDoc, s: Sel): string[] {
  const [x, y] = ordered(doc, s);
  const ord = index(doc).order;
  const i = ord.indexOf(x.p);
  const j = ord.indexOf(y.p);
  if (i < 0 || j < 0) return [];
  return ord.slice(i, j + 1);
}

export function docStart(doc: WDoc): Pos {
  return { p: zoneOrder(doc, "body")[0], o: 0 };
}
export function docEnd(doc: WDoc): Pos {
  const ord = zoneOrder(doc, "body");
  const last = paraOf(doc, ord[ord.length - 1])!;
  return { p: last.id, o: paraText(last).length };
}

/** The word around an offset: [start, end). */
export function wordAt(text: string, o: number): [number, number] {
  const isW = (c: string | undefined) => !!c && /[\p{L}\p{N}'’-]/u.test(c);
  let s = o;
  let e = o;
  if (!isW(text[o]) && isW(text[o - 1])) {
    s = o - 1;
    e = o;
  }
  while (s > 0 && isW(text[s - 1])) s--;
  while (e < text.length && isW(text[e])) e++;
  if (s === e && e < text.length) e++;
  // Word's double-click takes the space after a word too.
  while (e < text.length && text[e] === " ") e++;
  return [s, e];
}

/* ---------- typing ---------- */

export interface EditOpts {
  /** Who is typing (for tracked changes). */
  author?: string;
  at?: number;
  /** Formatting chosen before typing (Ctrl+B with nothing selected). */
  fmt?: Fmt;
}

const ATOMIC = (doc: WDoc, cc?: string) => !!cc && (doc.controls[cc]?.type === "check" || doc.controls[cc]?.type === "drop");

function changeId(doc: WDoc, gen: ReturnType<typeof ids>, kind: "ins" | "del", author: string, at: number, near?: string): [WDoc, string] {
  if (near && doc.changes[near]?.kind === kind && doc.changes[near].author === author) return [doc, near];
  const id = gen.next("ch");
  return [{ ...doc, changes: { ...doc.changes, [id]: { id, kind, author, at } } }, id];
}

const tracking = (doc: WDoc, o?: EditOpts) => doc.track && !!o?.author;

/** Type text at a selection (replacing what is selected). */
export function insertText(doc0: WDoc, sel: Sel, text: string, o: EditOpts = {}): { doc: WDoc; sel: Sel } {
  let doc = doc0;
  let at = ordered(doc, sel)[0];
  let carryCc: string | undefined;
  if (!collapsed(sel)) {
    const [x, y] = ordered(doc, sel);
    if (x.p === y.p) {
      const chs = explode(paraOf(doc, x.p)!).slice(x.o, y.o);
      const cc = chs[0]?.f.cc;
      if (cc && chs.every((c) => c.f.cc === cc) && !ATOMIC(doc, cc)) carryCc = cc;
    }
    const r = deleteRange(doc, sel, o);
    doc = r.doc;
    at = r.sel.a;
  }
  if (!text) return { doc, sel: caret(at) };
  const p = paraOf(doc, at.p);
  if (!p) return { doc, sel };
  const gen = ids(doc);
  let chs = explode(p);
  let pos = Math.min(at.o, chs.length);
  // Never type inside a tick box or a drop-down: step past it.
  while (pos > 0 && pos < chs.length && chs[pos - 1].f.cc && chs[pos - 1].f.cc === chs[pos].f.cc && ATOMIC(doc, chs[pos].f.cc)) pos++;
  // An empty control's placeholder goes when you type in it.
  const before = chs[pos - 1]?.f;
  const after = chs[pos]?.f;
  let base: Fmt = before && !before.fld ? before : after && !after.fld ? after : {};
  if (base.ph) {
    const ccPh = base.cc;
    // Remove the placeholder run this position touches.
    let s = pos;
    let e = pos;
    while (s > 0 && chs[s - 1].f.ph && chs[s - 1].f.cc === ccPh) s--;
    while (e < chs.length && chs[e].f.ph && chs[e].f.cc === ccPh) e++;
    if (e > s) {
      chs = [...chs.slice(0, s), ...chs.slice(e)];
      pos = s;
      if (ccPh) carryCc = ccPh;
    }
  }
  base = { ...base };
  delete base.ins;
  delete base.del;
  delete base.ph;
  delete base.fld;
  // Comments grow only from inside, not at their edges.
  const cb = before?.c ?? [];
  const ca = after?.c ?? [];
  base.c = cb.filter((x) => ca.includes(x));
  // A control grows from inside; a tick box never does.
  const inCc = before?.cc && before.cc === after?.cc ? before.cc : undefined;
  base.cc = carryCc ?? (inCc && !ATOMIC(doc, inCc) ? inCc : undefined);
  if (before?.cc && !after?.cc && !ATOMIC(doc, before.cc) && !before.ph) base.cc = carryCc ?? before.cc;
  Object.assign(base, o.fmt ?? {});
  if (tracking(doc, o)) {
    const near = chs[pos - 1]?.f.ins;
    const [d2, cid] = changeId(doc, gen, "ins", o.author!, o.at ?? 0, near);
    doc = d2;
    base.ins = cid;
  }
  const add = text.split("").map((ch) => ({ ch, f: base }));
  chs = [...chs.slice(0, pos), ...add, ...chs.slice(pos)];
  doc = updatePara(doc, p.id, (q) => ({ ...q, runs: implode(chs) }));
  return { doc: gen.done(doc), sel: caret({ p: p.id, o: pos + text.length }) };
}

/** Delete what is selected. With Track Changes on, other people's text is
 * marked deleted; your own tracked insertions really go. */
export function deleteRange(doc0: WDoc, sel: Sel, o: EditOpts = {}): { doc: WDoc; sel: Sel } {
  let doc = doc0;
  const [x, y] = ordered(doc, sel);
  if (x.p === y.p && x.o === y.o) return { doc, sel: caret(x) };
  const gen = ids(doc);
  const track = tracking(doc, o);
  let delId: string | undefined;
  const ensureDel = (near?: string) => {
    if (!delId) {
      const [d2, cid] = changeId(doc, gen, "del", o.author!, o.at ?? 0, near);
      doc = d2;
      delId = cid;
    }
    return delId;
  };
  const cutChars = (chs: Ch[], s: number, e: number): Ch[] => {
    const out: Ch[] = [];
    chs.forEach((c, i) => {
      if (i < s || i >= e) return void out.push(c);
      if (ATOMIC(doc, c.f.cc)) return void out.push(c);
      if (track) {
        if (c.f.ins && doc.changes[c.f.ins]?.author === o.author) return;
        if (c.f.del) return void out.push(c);
        out.push({ ch: c.ch, f: { ...c.f, del: ensureDel(chs[s - 1]?.f.del ?? chs[e]?.f.del) } });
        return;
      }
      // removed
    });
    return out;
  };
  /** After a deletion, an emptied control gets its placeholder back. */
  const refill = (before: Ch[], after: Ch[], at: number): Ch[] => {
    const gone = new Set(before.map((c) => c.f.cc).filter((c): c is string => !!c));
    for (const c of after) if (c.f.cc) gone.delete(c.f.cc);
    let out = after;
    for (const id of gone) {
      const ctl = doc.controls[id];
      if (!ctl) continue;
      const f0 = before.find((c) => c.f.cc === id)!.f;
      const f: Fmt = { ...f0, ph: true, cc: id };
      delete f.ins;
      delete f.del;
      out = [...out.slice(0, at), ...ctl.ph.split("").map((ch) => ({ ch, f })), ...out.slice(at)];
    }
    return out;
  };
  if (x.p === y.p) {
    const p = paraOf(doc, x.p)!;
    const chs = explode(p);
    let s = x.o;
    let e = y.o;
    // A placeholder goes whole.
    while (s > 0 && chs[s]?.f.ph && chs[s - 1].f.ph && chs[s - 1].f.cc === chs[s].f.cc) s--;
    let next = cutChars(chs, s, e);
    if (!track) next = refill(chs, next, s);
    e = Math.max(e, s);
    doc = updatePara(doc, p.id, (q) => ({ ...q, runs: implode(next) }));
    return { doc: gen.done(doc), sel: caret({ p: p.id, o: track ? s : s }) };
  }
  const ix = index(doc);
  const wx = ix.where.get(x.p)!;
  const wy = ix.where.get(y.p)!;
  const span = parasIn(doc, sel);
  const cellish = wx.r !== undefined || wy.r !== undefined || wx.zone !== wy.zone;
  if (track || cellish) {
    // Mark (or clear) each paragraph's part; keep the structure.
    for (const id of span) {
      const p = paraOf(doc, id)!;
      const chs = explode(p);
      const s = id === x.p ? x.o : 0;
      const e = id === y.p ? y.o : chs.length;
      const next = cutChars(chs, s, e);
      const markDel = track && id !== y.p && !cellish;
      doc = updatePara(doc, id, (q) => ({ ...q, runs: implode(track ? next : refill(chs, next, s)), ...(markDel ? { del: q.ins && doc.changes[q.ins]?.author === o.author ? undefined : ensureDel() } : {}) }));
    }
    return { doc: gen.done(doc), sel: caret(x) };
  }
  // Both in the same flowing zone: join the first and last paragraphs and
  // drop whatever lay between (paragraphs, tables, pictures, breaks).
  const zone = wx.zone;
  const px = paraOf(doc, x.p)!;
  const py = paraOf(doc, y.p)!;
  const cx = explode(px);
  const cy = explode(py);
  const joined = [...cx.slice(0, x.o), ...cy.slice(y.o)];
  const merged: Para = { ...px, runs: implode(refill([...cx.slice(x.o), ...cy.slice(0, y.o)], joined, x.o)), del: py.del, ins: py.ins };
  if (!merged.del) delete merged.del;
  if (!merged.ins) delete merged.ins;
  if (zone === "body") {
    const blocks = doc.blocks.slice(0, wx.i).concat([merged], doc.blocks.slice(wy.i + 1));
    doc = { ...doc, blocks };
  } else {
    const list = doc[zone].slice(0, wx.i).concat([merged], doc[zone].slice(wy.i + 1));
    doc = { ...doc, [zone]: list };
  }
  doc = dropOrphanComments(doc);
  return { doc: gen.done(doc), sel: caret(x) };
}

/** Backspace: the character (or selection) before the caret. */
export function backspace(doc: WDoc, sel: Sel, o: EditOpts = {}, word = false): { doc: WDoc; sel: Sel } {
  if (!collapsed(sel)) return deleteRange(doc, sel, o);
  const { p: pid, o: off } = sel.a;
  const p = paraOf(doc, pid)!;
  if (off > 0) {
    const text = paraText(p);
    let s = off - 1;
    if (word) {
      s = off;
      while (s > 0 && text[s - 1] === " ") s--;
      while (s > 0 && text[s - 1] !== " ") s--;
    }
    const chs = explode(p);
    // A whole placeholder goes in one press.
    if (chs[s]?.f.ph) while (s > 0 && chs[s - 1].f.ph && chs[s - 1].f.cc === chs[s].f.cc) s--;
    // Tracked: step back over text already marked deleted.
    if (tracking(doc, o) && chs[off - 1]?.f.del && !word) return { doc, sel: caret({ p: pid, o: off - 1 }) };
    return deleteRange(doc, { a: { p: pid, o: s }, f: { p: pid, o: off } }, o);
  }
  // At the start of a paragraph: a list number or indent goes first.
  if (p.list) return { doc: updatePara(doc, pid, (q) => ({ ...q, list: undefined, style: q.style === "List Paragraph" ? "Normal" : q.style })), sel };
  if (p.indent) return { doc: updatePara(doc, pid, (q) => ({ ...q, indent: (q.indent ?? 1) - 1 || undefined })), sel };
  const w = whereOf(doc, pid)!;
  if (w.r !== undefined) return { doc, sel };
  const list: Block[] = w.zone === "body" ? doc.blocks : doc[w.zone];
  const prev = list[w.i - 1];
  if (!prev) return { doc, sel };
  if (prev.kind === "pic" || prev.kind === "break") {
    const blocks = doc.blocks.filter((b) => b !== prev);
    return { doc: { ...doc, blocks }, sel };
  }
  if (prev.kind === "table") return { doc, sel: caret({ p: prev.rows[prev.rows.length - 1].slice(-1)[0].id, o: paraText(prev.rows[prev.rows.length - 1].slice(-1)[0]).length }) };
  const end = { p: prev.id, o: paraText(prev).length };
  if (tracking(doc, o)) {
    if (prev.ins && doc.changes[prev.ins]?.author === o.author) return joinParas(doc, prev.id, end);
    const gen = ids(doc);
    const [d2, cid] = changeId(doc, gen, "del", o.author!, o.at ?? 0);
    return { doc: gen.done(updatePara(d2, prev.id, (q) => ({ ...q, del: cid }))), sel: caret(end) };
  }
  return joinParas(doc, prev.id, end);
}

function joinParas(doc: WDoc, firstId: string, end: Pos) {
  const w = whereOf(doc, firstId)!;
  const list: Block[] = w.zone === "body" ? doc.blocks : doc[w.zone];
  const next = list[w.i + 1];
  if (!next || next.kind !== "p") return { doc, sel: caret(end) };
  return deleteRange(doc, { a: end, f: { p: next.id, o: 0 } });
}

/** Delete: the character (or selection) after the caret. */
export function deleteForward(doc: WDoc, sel: Sel, o: EditOpts = {}, word = false): { doc: WDoc; sel: Sel } {
  if (!collapsed(sel)) return deleteRange(doc, sel, o);
  const { p: pid, o: off } = sel.a;
  const p = paraOf(doc, pid)!;
  const text = paraText(p);
  if (off < text.length) {
    let e = off + 1;
    if (word) {
      e = off;
      while (e < text.length && text[e] !== " ") e++;
      while (e < text.length && text[e] === " ") e++;
    }
    const chs = explode(p);
    if (chs[off]?.f.ph) while (e < chs.length && chs[e].f.ph && chs[e].f.cc === chs[off].f.cc) e++;
    const r = deleteRange(doc, { a: { p: pid, o: off }, f: { p: pid, o: e } }, o);
    return tracking(doc, o) ? { doc: r.doc, sel: caret({ p: pid, o: e }) } : r;
  }
  const w = whereOf(doc, pid)!;
  if (w.r !== undefined) return { doc, sel };
  const list: Block[] = w.zone === "body" ? doc.blocks : doc[w.zone];
  const next = list[w.i + 1];
  if (!next) return { doc, sel };
  if (next.kind === "pic" || next.kind === "break") return { doc: { ...doc, blocks: doc.blocks.filter((b) => b !== next) }, sel };
  if (next.kind !== "p") return { doc, sel };
  if (tracking(doc, o)) {
    const gen = ids(doc);
    const [d2, cid] = changeId(doc, gen, "del", o.author!, o.at ?? 0);
    return { doc: gen.done(updatePara(d2, pid, (q) => ({ ...q, del: cid }))), sel };
  }
  return joinParas(doc, pid, sel.a);
}

const HEADINGISH: StyleName[] = ["Title", "Subtitle", "Heading 1", "Heading 2", "Heading 3"];

/** Enter: split the paragraph. In a table cell, a new line in the cell. */
export function splitPara(doc0: WDoc, sel: Sel, o: EditOpts = {}): { doc: WDoc; sel: Sel } {
  let { doc, sel: s } = collapsed(sel) ? { doc: doc0, sel } : deleteRange(doc0, sel, o);
  const at = s.a;
  const w = whereOf(doc, at.p);
  if (!w) return { doc, sel: s };
  if (w.r !== undefined) return insertText(doc, s, "\n", o);
  const p = paraOf(doc, at.p)!;
  const chs = explode(p);
  // Enter on an empty list item ends the list.
  if (p.list && chs.length === 0) return { doc: updatePara(doc, p.id, (q) => ({ ...q, list: undefined, style: q.style === "List Paragraph" ? "Normal" : q.style })), sel: s };
  const gen = ids(doc);
  const rid = gen.next("p");
  let markIns: string | undefined;
  if (tracking(doc, o)) {
    const [d2, cid] = changeId(doc, gen, "ins", o.author!, o.at ?? 0, chs[at.o - 1]?.f.ins);
    doc = d2;
    markIns = cid;
  }
  const atEnd = at.o >= chs.length;
  const leftRuns = implode(chs.slice(0, at.o));
  // The new paragraph carries the formatting of the text it came from.
  const tail = chs.slice(at.o);
  const rightRuns = implode(tail);
  const left: Para = { ...p, runs: leftRuns, ...(markIns ? { ins: markIns } : {}) };
  delete left.del;
  const right: Para = { ...p, id: rid, runs: rightRuns, style: atEnd && HEADINGISH.includes(p.style) ? "Normal" : p.style };
  if (atEnd && HEADINGISH.includes(p.style)) delete right.align;
  if (!p.ins) delete right.ins;
  if (markIns && p.ins) right.ins = p.ins;
  if (!markIns && p.ins) delete left.ins;
  if (!markIns && p.ins) right.ins = p.ins;
  if (p.del) right.del = p.del;
  if (w.zone === "body") {
    const blocks = doc.blocks.slice();
    blocks.splice(w.i, 1, left, right);
    doc = { ...doc, blocks };
  } else {
    const list = doc[w.zone].slice();
    list.splice(w.i, 1, left, right);
    doc = { ...doc, [w.zone]: list };
  }
  return { doc: gen.done(doc), sel: caret({ p: rid, o: 0 }) };
}

/* ---------- formatting ---------- */

/** With nothing selected, Word formats the word the caret is in. */
export function formatTarget(doc: WDoc, sel: Sel): Sel | null {
  if (!collapsed(sel)) return sel;
  const p = paraOf(doc, sel.a.p);
  if (!p) return null;
  const t = paraText(p);
  const isW = (c: string | undefined) => !!c && /[\p{L}\p{N}]/u.test(c);
  if (!isW(t[sel.a.o]) || !isW(t[sel.a.o - 1])) return null;
  let s = sel.a.o;
  let e = sel.a.o;
  while (s > 0 && isW(t[s - 1])) s--;
  while (e < t.length && isW(t[e])) e++;
  return { a: { p: p.id, o: s }, f: { p: p.id, o: e } };
}

function eachChar(doc: WDoc, sel: Sel, fn: (c: Ch) => Fmt): WDoc {
  const [x, y] = ordered(doc, sel);
  let out = doc;
  for (const id of parasIn(doc, sel)) {
    const p = paraOf(out, id)!;
    const chs = explode(p);
    const s = id === x.p ? x.o : 0;
    const e = id === y.p ? y.o : chs.length;
    if (s >= e) continue;
    const next = chs.map((c, i) => (i >= s && i < e ? { ch: c.ch, f: fn(c) } : c));
    out = updatePara(out, id, (q) => ({ ...q, runs: implode(next) }));
  }
  return out;
}

export function formatRange(doc: WDoc, sel: Sel, patch: Fmt): WDoc {
  return eachChar(doc, sel, (c) => clean({ ...c.f, ...patch }));
}

/** True when every character selected has the value. */
export function allHave(doc: WDoc, sel: Sel, key: keyof Fmt, value: unknown = true): boolean {
  const [x, y] = ordered(doc, sel);
  let any = false;
  for (const id of parasIn(doc, sel)) {
    const chs = explode(paraOf(doc, id)!);
    const s = id === x.p ? x.o : 0;
    const e = id === y.p ? y.o : chs.length;
    for (let i = s; i < e; i++) {
      any = true;
      if ((chs[i].f[key] ?? false) !== value) return false;
    }
  }
  return any;
}

/** The formatting at a caret or the start of a selection (for the ribbon). */
export function fmtAt(doc: WDoc, sel: Sel): Fmt {
  const [x] = ordered(doc, sel);
  const p = paraOf(doc, x.p);
  if (!p) return {};
  const chs = explode(p);
  if (!collapsed(sel)) return chs[x.o]?.f ?? chs[x.o - 1]?.f ?? {};
  return chs[x.o - 1]?.f ?? chs[x.o]?.f ?? {};
}

const DIRECT: (keyof Fmt)[] = ["b", "i", "u", "size", "font", "color"];

/** Apply a paragraph style. Direct character formatting goes, as in Word
 * when it covers the paragraph (bold, size, font and colour). */
export function applyStyle(doc: WDoc, paraIds: string[], style: StyleName): WDoc {
  let out = doc;
  for (const id of paraIds) {
    out = updatePara(out, id, (p) => {
      const runs = p.runs.map((r) => {
        const n = { ...r };
        for (const k of DIRECT) delete n[k];
        return n;
      });
      const next: Para = { ...p, style, runs: implode(runs.flatMap((r) => r.t.split("").map((ch) => ({ ch, f: fmtOf(r) })))) };
      if (style !== "List Paragraph" && p.style === "List Paragraph" && !p.list) delete next.list;
      if (HEADINGISH.includes(style)) delete next.list;
      return next;
    });
  }
  return out;
}

export function setParaProps(doc: WDoc, paraIds: string[], patch: Partial<Pick<Para, "align" | "spacing" | "indent">>): WDoc {
  let out = doc;
  for (const id of paraIds) out = updatePara(out, id, (p) => ({ ...p, ...patch }));
  return out;
}

/** Bullets or Numbering: on for all, or off when they all have it. */
export function toggleList(doc: WDoc, paraIds: string[], kind: "bullet" | "number"): WDoc {
  const ps = paraIds.map((id) => paraOf(doc, id)!).filter(Boolean);
  const off = ps.length > 0 && ps.every((p) => p.list?.kind === kind);
  let out = doc;
  for (const p of ps)
    out = updatePara(out, p.id, (q) =>
      off ? { ...q, list: undefined, style: q.style === "List Paragraph" ? "Normal" : q.style } : { ...q, list: { kind, level: q.list?.level ?? 0 }, style: q.style === "Normal" ? "List Paragraph" : q.style, indent: undefined },
    );
  return out;
}

export function indentParas(doc: WDoc, paraIds: string[], delta: 1 | -1): WDoc {
  let out = doc;
  for (const id of paraIds)
    out = updatePara(out, id, (p) => {
      if (p.list) return { ...p, list: { ...p.list, level: Math.max(0, Math.min(8, p.list.level + delta)) } };
      const n = Math.max(0, Math.min(10, (p.indent ?? 0) + delta));
      return { ...p, indent: n || undefined };
    });
  return out;
}

/** The number or bullet each list paragraph shows, by paragraph id. A run of
 * numbered paragraphs counts up; anything else between restarts it. */
export function listLabels(doc: WDoc): Map<string, string> {
  const out = new Map<string, string>();
  const BULLETS = ["•", "o", "▪"];
  const counts: number[] = [];
  let lastWasNumber = false;
  const walk = (p: Para) => {
    if (!p.list) {
      if (finalText(p).length || !p.del) {
        counts.length = 0;
        lastWasNumber = false;
      }
      return;
    }
    if (p.list.kind === "bullet") {
      out.set(p.id, BULLETS[p.list.level % 3]);
      return;
    }
    const lv = p.list.level;
    if (!lastWasNumber) counts.length = 0;
    counts.length = lv + 1;
    counts[lv] = (counts[lv] ?? 0) + 1;
    const n = counts[lv];
    const label = lv % 3 === 0 ? `${n}.` : lv % 3 === 1 ? `${String.fromCharCode(96 + ((n - 1) % 26) + 1)}.` : `${["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"][(n - 1) % 10]}.`;
    out.set(p.id, label);
    lastWasNumber = true;
  };
  for (const b of doc.blocks) {
    if (b.kind === "p") walk(b);
    else {
      counts.length = 0;
      lastWasNumber = false;
    }
  }
  return out;
}

/** AutoFormat as you type: "1. ", "* " or "- " typed on an empty line
 * becomes a real list. Returns null when it does not apply. */
export function autoList(doc: WDoc, paraId: string): WDoc | null {
  const p = paraOf(doc, paraId);
  if (!p || p.list || inTable(doc, paraId)) return null;
  const t = paraText(p);
  const m = /^(1[.)]|\*|-) $/.exec(t);
  if (!m) return null;
  const kind = m[1].startsWith("1") ? "number" : "bullet";
  const cleared = updatePara(doc, paraId, (q) => ({ ...q, runs: [] }));
  return toggleList(cleared, [paraId], kind);
}

/* ---------- blocks ---------- */

/** Split the paragraph at a position so a block can go between. Returns the
 * index the new block takes in doc.blocks and the doc. */
function makeRoom(doc: WDoc, at: Pos, gen: ReturnType<typeof ids>): { doc: WDoc; i: number; after: string } | null {
  const w = whereOf(doc, at.p);
  if (!w || w.zone !== "body" || w.r !== undefined) return null;
  const p = doc.blocks[w.i] as Para;
  const chs = explode(p);
  if (at.o === 0 && chs.length > 0) return { doc, i: w.i, after: p.id };
  if (at.o === 0 && chs.length === 0) return { doc, i: w.i, after: p.id };
  const rid = gen.next("p");
  const left: Para = { ...p, runs: implode(chs.slice(0, at.o)) };
  const right: Para = { ...p, id: rid, runs: implode(chs.slice(at.o)), style: at.o >= chs.length && HEADINGISH.includes(p.style) ? "Normal" : p.style };
  const blocks = doc.blocks.slice();
  blocks.splice(w.i, 1, left, right);
  return { doc: { ...doc, blocks }, i: w.i + 1, after: rid };
}

export function insertTable(doc0: WDoc, at: Pos, rows: number, cols: number, cells?: string[][]): { doc: WDoc; sel: Sel; tableId: string } | null {
  const gen = ids(doc0);
  const room = makeRoom(doc0, at, gen);
  if (!room) return null;
  const tid = gen.next("t");
  const grid: Para[][] = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => ({ kind: "p" as const, id: gen.next("p"), style: "Normal" as StyleName, runs: cells?.[r]?.[c] ? [{ t: cells[r][c] }] : [] })));
  const blocks = room.doc.blocks.slice();
  blocks.splice(room.i, 0, { kind: "table", id: tid, rows: grid });
  return { doc: gen.done({ ...room.doc, blocks }), sel: caret({ p: grid[0][0].id, o: 0 }), tableId: tid };
}

export function insertBlock(doc0: WDoc, at: Pos, block: { kind: "pic"; name: string; path: string; w: number; h: number } | { kind: "break" }): { doc: WDoc; sel: Sel } | null {
  const gen = ids(doc0);
  const room = makeRoom(doc0, at, gen);
  if (!room) return null;
  const blocks = room.doc.blocks.slice();
  const id = gen.next(block.kind === "pic" ? "img" : "br");
  blocks.splice(room.i, 0, { ...block, id } as Block);
  return { doc: gen.done({ ...room.doc, blocks }), sel: caret({ p: room.after, o: 0 }) };
}

export type TableOp = "rowAbove" | "rowBelow" | "colLeft" | "colRight" | "delRow" | "delCol" | "delTable" | "header";

/** Table Layout: rows, columns and the header row, from a cell. */
export function tableOp(doc0: WDoc, cellId: string, op: TableOp): { doc: WDoc; sel: Sel } | null {
  const w = whereOf(doc0, cellId);
  if (!w || w.r === undefined || w.c === undefined) return null;
  const t = doc0.blocks[w.i] as Table;
  const gen = ids(doc0);
  const blank = (): Para => ({ kind: "p", id: gen.next("p"), style: "Normal", runs: [] });
  let rows = t.rows;
  let focus = cellId;
  const ncols = rows[0].length;
  switch (op) {
    case "rowAbove":
    case "rowBelow": {
      const row = Array.from({ length: ncols }, blank);
      const at = op === "rowAbove" ? w.r : w.r + 1;
      rows = [...rows.slice(0, at), row, ...rows.slice(at)];
      focus = row[0].id;
      break;
    }
    case "colLeft":
    case "colRight": {
      const at = op === "colLeft" ? w.c : w.c + 1;
      rows = rows.map((row) => [...row.slice(0, at), blank(), ...row.slice(at)]);
      focus = rows[w.r][at].id;
      break;
    }
    case "delRow":
      rows = rows.filter((_, r) => r !== w.r);
      break;
    case "delCol":
      rows = rows.map((row) => row.filter((_, c) => c !== w.c));
      break;
    case "header": {
      const blocks = doc0.blocks.slice();
      blocks[w.i] = { ...t, header: !t.header };
      return { doc: { ...doc0, blocks }, sel: caret({ p: cellId, o: 0 }) };
    }
    case "delTable":
      rows = [];
      break;
  }
  const blocks = doc0.blocks.slice();
  if (!rows.length || !rows[0].length) {
    blocks.splice(w.i, 1);
    if (!blocks.some((b) => b.kind === "p")) blocks.push(blank());
    const next = blocks.slice(w.i).find((b): b is Para => b.kind === "p") ?? blocks.slice(0, w.i).reverse().find((b): b is Para => b.kind === "p")!;
    return { doc: gen.done({ ...doc0, blocks }), sel: caret({ p: next.id, o: 0 }) };
  }
  blocks[w.i] = { ...t, rows };
  if (op === "delRow" || op === "delCol") {
    const r = Math.min(w.r, rows.length - 1);
    const c = Math.min(w.c, rows[0].length - 1);
    focus = rows[r][c].id;
  }
  return { doc: gen.done({ ...doc0, blocks }), sel: caret({ p: focus, o: 0 }) };
}

/** Tab in a table: the next cell (its text selected); on the last cell, a new row. */
export function nextCell(doc: WDoc, cellId: string, back = false): { doc: WDoc; sel: Sel } | null {
  const w = whereOf(doc, cellId);
  if (!w || w.r === undefined || w.c === undefined) return null;
  const t = doc.blocks[w.i] as Table;
  const flat = t.rows.flat();
  const k = flat.findIndex((p) => p.id === cellId) + (back ? -1 : 1);
  if (k < 0) return { doc, sel: caret({ p: cellId, o: 0 }) };
  if (k >= flat.length) return tableOp(doc, cellId, "rowBelow");
  const cell = flat[k];
  return { doc, sel: { a: { p: cell.id, o: 0 }, f: { p: cell.id, o: paraText(cell).length } } };
}

/* ---------- tracked changes ---------- */

export interface ChangeItem {
  id: string;
  kind: "ins" | "del";
  author: string;
  at: number;
  /** The text inserted or deleted (a paragraph mark shows as a new line). */
  text: string;
  /** Where it starts. */
  pos: Pos;
}

/** Every tracked change in reading order. */
export function changeList(doc: WDoc): ChangeItem[] {
  const out: ChangeItem[] = [];
  const seen = new Map<string, ChangeItem>();
  for (const id of index(doc).order) {
    const p = paraOf(doc, id)!;
    let o = 0;
    for (const r of p.runs) {
      const cid = r.ins ?? r.del;
      if (cid && doc.changes[cid]) {
        const hit = seen.get(cid);
        if (hit) hit.text += r.t;
        else {
          const c = doc.changes[cid];
          const item = { id: cid, kind: c.kind, author: c.author, at: c.at, text: r.t, pos: { p: id, o } };
          seen.set(cid, item);
          out.push(item);
        }
      }
      o += r.t.length;
    }
    const mark = p.ins ?? p.del;
    if (mark && doc.changes[mark]) {
      const hit = seen.get(mark);
      if (hit) hit.text += "\n";
      else {
        const c = doc.changes[mark];
        const item = { id: mark, kind: c.kind, author: c.author, at: c.at, text: "\n", pos: { p: id, o } };
        seen.set(mark, item);
        out.push(item);
      }
    }
  }
  return out;
}

/** The changes a selection touches (or the one at the caret). */
export function changesAt(doc: WDoc, sel: Sel): string[] {
  const [x, y] = ordered(doc, sel);
  const out = new Set<string>();
  for (const id of parasIn(doc, sel)) {
    const p = paraOf(doc, id)!;
    const chs = explode(p);
    const s = id === x.p ? x.o : 0;
    const e = id === y.p ? y.o : chs.length;
    if (s === e) {
      const c = chs[s]?.f ?? chs[s - 1]?.f;
      const cid = c?.ins ?? c?.del;
      if (cid) out.add(cid);
      if (s >= chs.length && (p.ins || p.del)) out.add((p.ins ?? p.del)!);
    }
    for (let i = s; i < e; i++) {
      const cid = chs[i].f.ins ?? chs[i].f.del;
      if (cid) out.add(cid);
    }
    if (e >= chs.length && s < e && (p.ins || p.del) && id !== y.p) out.add((p.ins ?? p.del)!);
  }
  return [...out].filter((cid) => doc.changes[cid]);
}

/** Accept or reject tracked changes by id. */
export function resolveChanges(doc0: WDoc, changeIds: string[], accept: boolean): WDoc {
  const set = new Set(changeIds);
  let doc = doc0;
  const merges: string[] = [];
  for (const id of index(doc).order) {
    const p = paraOf(doc, id)!;
    const chs = explode(p);
    let touched = false;
    const next: Ch[] = [];
    for (const c of chs) {
      if (c.f.ins && set.has(c.f.ins)) {
        touched = true;
        if (accept) next.push({ ch: c.ch, f: { ...c.f, ins: undefined } });
        continue;
      }
      if (c.f.del && set.has(c.f.del)) {
        touched = true;
        if (!accept) next.push({ ch: c.ch, f: { ...c.f, del: undefined } });
        continue;
      }
      next.push(c);
    }
    let q: Para = touched ? { ...p, runs: implode(next) } : p;
    if (q.ins && set.has(q.ins)) {
      q = { ...q, ins: undefined };
      if (!accept) merges.push(q.id);
    }
    if (q.del && set.has(q.del)) {
      q = { ...q, del: undefined };
      if (accept) merges.push(q.id);
    }
    if (q !== p) doc = updatePara(doc, id, () => q);
  }
  // A paragraph mark that goes joins its paragraph to the next one.
  for (const id of merges) {
    const p = paraOf(doc, id);
    if (!p) continue;
    const w = whereOf(doc, id)!;
    if (w.r !== undefined) continue;
    const list: Block[] = w.zone === "body" ? doc.blocks : doc[w.zone];
    const nx = list[w.i + 1];
    if (!nx || nx.kind !== "p") continue;
    // An emptied paragraph simply goes; otherwise the next one joins on.
    if (paraText(p) === "") {
      if (w.zone === "body") doc = { ...doc, blocks: doc.blocks.filter((b) => b.id !== id) };
      else doc = { ...doc, [w.zone]: doc[w.zone].filter((b) => b.id !== id) };
      continue;
    }
    const joined: Para = { ...p, runs: implode([...explode(p), ...explode(nx)]), ins: nx.ins, del: nx.del };
    if (!joined.ins) delete joined.ins;
    if (!joined.del) delete joined.del;
    if (w.zone === "body") {
      const blocks = doc.blocks.slice();
      blocks.splice(w.i, 2, joined);
      doc = { ...doc, blocks };
    } else {
      const zl = doc[w.zone].slice();
      zl.splice(w.i, 2, joined);
      doc = { ...doc, [w.zone]: zl };
    }
  }
  const changes = { ...doc.changes };
  for (const id of set) delete changes[id];
  return dropOrphanComments({ ...doc, changes });
}

/* ---------- comments ---------- */

export function addComment(doc0: WDoc, sel: Sel, text: string, author: string, at: number): { doc: WDoc; id: string } {
  const gen = ids(doc0);
  const id = gen.next("cm");
  let target = sel;
  if (collapsed(sel)) {
    const p = paraOf(doc0, sel.a.p)!;
    const [s, e] = wordAt(paraText(p), sel.a.o);
    target = { a: { p: p.id, o: s }, f: { p: p.id, o: Math.max(s, e) } };
    const t = paraText(p).slice(s, e).trimEnd();
    target = { a: target.a, f: { p: p.id, o: s + t.length } };
  }
  let doc = eachChar(doc0, target, (c) => clean({ ...c.f, c: [...(c.f.c ?? []), id] }));
  doc = { ...doc, comments: [...doc.comments, { id, author, at, text, replies: [] }] };
  return { doc: gen.done(doc), id };
}

export function replyComment(doc0: WDoc, id: string, text: string, author: string, at: number): WDoc {
  const gen = ids(doc0);
  const rid = gen.next("rp");
  return gen.done({ ...doc0, comments: doc0.comments.map((c) => (c.id === id ? { ...c, replies: [...c.replies, { id: rid, author, at, text }] } : c)) });
}

export function editComment(doc: WDoc, id: string, text: string): WDoc {
  return { ...doc, comments: doc.comments.map((c) => (c.id === id ? { ...c, text } : c)) };
}

export function resolveComment(doc: WDoc, id: string, resolved: boolean): WDoc {
  return { ...doc, comments: doc.comments.map((c) => (c.id === id ? { ...c, resolved } : c)) };
}

export function deleteComment(doc: WDoc, id: string): WDoc {
  let out: WDoc = { ...doc, comments: doc.comments.filter((c) => c.id !== id) };
  for (const pid of index(out).order) {
    const p = paraOf(out, pid)!;
    if (!p.runs.some((r) => r.c?.includes(id))) continue;
    out = updatePara(out, pid, (q) => ({ ...q, runs: implode(explode(q).map((c) => ({ ch: c.ch, f: { ...c.f, c: c.f.c?.filter((x) => x !== id) } }))) }));
  }
  return out;
}

/** Comments whose anchor text was all deleted go too, as in Word. */
function dropOrphanComments(doc: WDoc): WDoc {
  if (!doc.comments.length) return doc;
  const live = new Set<string>();
  for (const pid of index(doc).order) for (const r of paraOf(doc, pid)!.runs) for (const c of r.c ?? []) live.add(c);
  const keep = doc.comments.filter((c) => live.has(c.id));
  return keep.length === doc.comments.length ? doc : { ...doc, comments: keep };
}

/** Where each comment is anchored. */
export function commentAnchors(doc: WDoc): Map<string, Pos> {
  const out = new Map<string, Pos>();
  for (const pid of index(doc).order) {
    let o = 0;
    for (const r of paraOf(doc, pid)!.runs) {
      for (const c of r.c ?? []) if (!out.has(c)) out.set(c, { p: pid, o });
      o += r.t.length;
    }
  }
  return out;
}

/** The text a comment is anchored on. */
export function commentText(doc: WDoc, id: string): string {
  let out = "";
  for (const pid of index(doc).order) for (const r of paraOf(doc, pid)!.runs) if (r.c?.includes(id)) out += r.t;
  return out;
}

/* ---------- find and replace ---------- */

export interface FindOpts {
  matchCase?: boolean;
  wholeWord?: boolean;
}

export interface Hit {
  p: string;
  o: number;
  len: number;
}

function matcher(query: string, o: FindOpts): RegExp | null {
  if (!query) return null;
  const esc = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = o.wholeWord ? `(?<![\\p{L}\\p{N}])${esc}(?![\\p{L}\\p{N}])` : esc;
  return new RegExp(body, o.matchCase ? "gu" : "giu");
}

/** Every match in the body (cells included), in reading order. */
export function findAll(doc: WDoc, query: string, o: FindOpts = {}): Hit[] {
  const re = matcher(query, o);
  if (!re) return [];
  const out: Hit[] = [];
  for (const id of zoneOrder(doc, "body")) {
    const t = paraText(paraOf(doc, id)!);
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      out.push({ p: id, o: m.index, len: m[0].length });
      if (!m[0].length) re.lastIndex++;
    }
  }
  return out;
}

/** Replace text in a range, keeping the formatting of its first letter. */
export function replaceAt(doc: WDoc, hit: Hit, repl: string, o: EditOpts = {}): { doc: WDoc; sel: Sel } {
  const p = paraOf(doc, hit.p)!;
  const f0 = explode(p)[hit.o]?.f ?? {};
  const keep: Fmt = { b: f0.b, i: f0.i, u: f0.u, color: f0.color, font: f0.font, size: f0.size, hl: f0.hl };
  const sel = { a: { p: hit.p, o: hit.o }, f: { p: hit.p, o: hit.o + hit.len } };
  if (tracking(doc, o)) {
    const d = deleteRange(doc, sel, o);
    return insertText(d.doc, caret({ p: hit.p, o: hit.o + hit.len }), repl, { ...o, fmt: clean(keep) });
  }
  return insertText(doc, sel, repl, { ...o, fmt: clean(keep) });
}

export function replaceAll(doc0: WDoc, query: string, repl: string, o: FindOpts & EditOpts = {}): { doc: WDoc; count: number } {
  let doc = doc0;
  const hits = findAll(doc, query, o);
  // From the end, so earlier offsets stay right.
  for (const h of [...hits].reverse()) doc = replaceAt(doc, h, repl, o).doc;
  return { doc, count: hits.length };
}

/* ---------- content controls ---------- */

export function controlValue(doc: WDoc, id: string): string {
  let out = "";
  for (const pid of index(doc).order) for (const r of paraOf(doc, pid)!.runs) if (r.cc === id && !r.ph) out += r.t;
  return out;
}

export function isChecked(doc: WDoc, id: string): boolean {
  return controlValue(doc, id) === CHECK_ON;
}

/** Fill a content control (a date picked, a drop-down choice, a tick). */
export function setControl(doc: WDoc, id: string, value: string): WDoc {
  const ctl = doc.controls[id];
  if (!ctl) return doc;
  const shown = ctl.type === "check" ? (value === "1" || value === CHECK_ON ? CHECK_ON : CHECK_OFF) : value;
  for (const pid of index(doc).order) {
    const p = paraOf(doc, pid)!;
    const chs = explode(p);
    const s = chs.findIndex((c) => c.f.cc === id);
    if (s < 0) continue;
    let e = s;
    while (e < chs.length && chs[e].f.cc === id) e++;
    const f: Fmt = { ...chs[s].f, ph: undefined };
    const fill = shown ? shown.split("").map((ch) => ({ ch, f })) : ctl.ph.split("").map((ch) => ({ ch, f: { ...f, ph: true } }));
    return updatePara(doc, pid, (q) => ({ ...q, runs: implode([...chs.slice(0, s), ...fill, ...chs.slice(e)]) }));
  }
  return doc;
}

/** The control a position is in, and its whole range. */
export function controlAt(doc: WDoc, pos: Pos): { id: string; sel: Sel } | null {
  const p = paraOf(doc, pos.p);
  if (!p) return null;
  const chs = explode(p);
  const id = chs[pos.o]?.f.cc ?? chs[pos.o - 1]?.f.cc;
  if (!id) return null;
  const s = chs.findIndex((c) => c.f.cc === id);
  let e = s;
  while (e < chs.length && chs[e].f.cc === id) e++;
  return { id, sel: { a: { p: p.id, o: s }, f: { p: p.id, o: e } } };
}

/** A placeholder ("[Date]") at a position, as a whole selection. */
export function placeholderAt(doc: WDoc, pos: Pos): Sel | null {
  const p = paraOf(doc, pos.p);
  if (!p) return null;
  const chs = explode(p);
  const at = chs[pos.o]?.f.ph ? pos.o : chs[pos.o - 1]?.f.ph ? pos.o - 1 : -1;
  if (at < 0) return null;
  const cc = chs[at].f.cc;
  let s = at;
  let e = at;
  while (s > 0 && chs[s - 1].f.ph && chs[s - 1].f.cc === cc) s--;
  while (e < chs.length && chs[e].f.ph && chs[e].f.cc === cc) e++;
  return { a: { p: p.id, o: s }, f: { p: p.id, o: e } };
}

/* ---------- copy and paste ---------- */

/** What a selection copies: paragraphs (the first and last cut to fit). */
export function fragment(doc: WDoc, sel: Sel): Para[] {
  const [x, y] = ordered(doc, sel);
  const out: Para[] = [];
  for (const id of parasIn(doc, sel)) {
    const p = paraOf(doc, id)!;
    const chs = explode(p).filter((c) => !c.f.del);
    const all = explode(p);
    // Offsets count deleted text too: cut on the full list, then drop it.
    const s = id === x.p ? x.o : 0;
    const e = id === y.p ? y.o : all.length;
    const part = all
      .slice(s, e)
      .filter((c) => !c.f.del)
      .map((c) => ({ ch: c.ch, f: { ...c.f, ins: undefined, c: undefined, ph: undefined, cc: undefined } }));
    void chs;
    const q: Para = { kind: "p", id: p.id, style: p.style, runs: implode(part) };
    if (p.list) q.list = p.list;
    if (p.align) q.align = p.align;
    out.push(q);
  }
  return out;
}

export function fragmentText(paras: Para[]): string {
  return paras.map(paraText).join("\r\n");
}

/** Paste paragraphs at a selection. One paragraph pastes inline. */
export function insertFragment(doc0: WDoc, sel: Sel, paras: Para[], o: EditOpts = {}): { doc: WDoc; sel: Sel } {
  let { doc, sel: s } = collapsed(sel) ? { doc: doc0, sel } : deleteRange(doc0, sel, o);
  if (!paras.length) return { doc, sel: s };
  const gen = ids(doc);
  const at = s.a;
  const p = paraOf(doc, at.p);
  if (!p) return { doc, sel: s };
  const track = tracking(doc, o);
  let insId: string | undefined;
  if (track) {
    const [d2, cid] = changeId(doc, gen, "ins", o.author!, o.at ?? 0);
    doc = d2;
    insId = cid;
  }
  const mark = (chs: Ch[]) => (insId ? chs.map((c) => ({ ch: c.ch, f: { ...c.f, ins: insId } })) : chs);
  const w = whereOf(doc, at.p)!;
  const chs = explode(p);
  if (paras.length === 1 || w.r !== undefined || w.zone !== "body") {
    const add = mark(paras.flatMap((q, i) => [...(i ? [{ ch: "\n", f: {} as Fmt }] : []), ...explode(q)]));
    const next = [...chs.slice(0, at.o), ...add, ...chs.slice(at.o)];
    doc = updatePara(doc, p.id, (q) => ({ ...q, runs: implode(next) }));
    return { doc: gen.done(doc), sel: caret({ p: p.id, o: at.o + add.length }) };
  }
  const first = paras[0];
  const last = paras[paras.length - 1];
  const head: Para = { ...p, runs: implode([...chs.slice(0, at.o), ...mark(explode(first))]) };
  if (chs.slice(0, at.o).length === 0) {
    head.style = first.style;
    if (first.list) head.list = first.list;
  }
  const mids: Para[] = paras.slice(1, -1).map((q) => ({ ...q, id: gen.next("p"), runs: implode(mark(explode(q))), ...(insId ? { ins: insId } : {}) }));
  const tailId = gen.next("p");
  const tail: Para = { ...last, id: tailId, runs: implode([...mark(explode(last)), ...chs.slice(at.o)]) };
  if (insId) head.ins = insId;
  const blocks = doc.blocks.slice();
  blocks.splice(w.i, 1, head, ...mids, tail);
  doc = { ...doc, blocks };
  return { doc: gen.done(doc), sel: caret({ p: tailId, o: paraText(last).length }) };
}

/* ---------- spelling fixes ---------- */

/** Replace a word in place (the Editor's suggestion). */
export function fixWord(doc: WDoc, p: string, o: number, len: number, repl: string, eo: EditOpts = {}): { doc: WDoc; sel: Sel } {
  return replaceAt(doc, { p, o, len }, repl, eo);
}

export function ignoreWord(doc: WDoc, word: string, paraId?: string): WDoc {
  const key = paraId ? `once:${paraId}:${word.toLowerCase()}` : `all:${word.toLowerCase()}`;
  return doc.ignored.includes(key) ? doc : { ...doc, ignored: [...doc.ignored, key] };
}

/* ---------- a plain picture for checks ---------- */

export interface ParaOut {
  id: string;
  style: StyleName;
  /** The text with every tracked change accepted. */
  text: string;
  /** Exactly what is on the page, deletions included. */
  raw: string;
  list: "bullet" | "number" | null;
  level: number;
  align: Align;
  /** Every letter bold / the biggest size used (direct formatting). */
  allBold: boolean;
  size: number | null;
  zone: Zone;
  table: string | null;
}

export interface DocOut {
  paras: ParaOut[];
  /** Body paragraphs only (no cells, header or footer). */
  body: ParaOut[];
  tables: { id: string; rows: string[][]; header: boolean }[];
  pictures: { name: string; path: string }[];
  breaks: number;
  header: string[];
  footer: string[];
  /** Footer or header holds a page number. */
  pageNumbers: boolean;
  changes: ChangeItem[];
  comments: { id: string; author: string; text: string; anchor: string; replies: { author: string; text: string }[]; resolved: boolean }[];
  controls: { id: string; title: string; type: Control["type"]; value: string; filled: boolean }[];
  /** Placeholder text still waiting to be typed over. */
  placeholders: string[];
  track: boolean;
  page: WDoc["page"];
  /** All the text (final), one paragraph per line. */
  text: string;
}

export function docOut(doc: WDoc): DocOut {
  const ix = index(doc);
  const labels = listLabels(doc);
  void labels;
  const paras: ParaOut[] = ix.order.map((id) => {
    const p = ix.para.get(id)!;
    const w = ix.where.get(id)!;
    const live = p.runs.filter((r) => !r.del && r.t.trim());
    const sizes = p.runs.map((r) => r.size).filter((n): n is number => !!n);
    return {
      id,
      style: p.style,
      text: finalText(p),
      raw: paraText(p),
      list: p.list?.kind ?? null,
      level: p.list?.level ?? 0,
      align: p.align ?? "left",
      allBold: live.length > 0 && live.every((r) => r.b),
      size: sizes.length ? Math.max(...sizes) : null,
      zone: w.zone,
      table: w.r !== undefined ? (doc.blocks[w.i] as Table).id : null,
    };
  });
  const tables = doc.blocks.filter((b): b is Table => b.kind === "table").map((t) => ({ id: t.id, rows: t.rows.map((r) => r.map(finalText)), header: !!t.header }));
  const placeholders: string[] = [];
  for (const id of ix.order) {
    let cur = "";
    for (const r of ix.para.get(id)!.runs) {
      if (r.ph && !r.cc) cur += r.t;
      else if (cur) {
        placeholders.push(cur);
        cur = "";
      }
    }
    if (cur) placeholders.push(cur);
  }
  const fields = [...doc.header, ...doc.footer].some((p) => p.runs.some((r) => r.fld === "page"));
  const body = paras.filter((p) => p.zone === "body" && !p.table);
  return {
    paras,
    body,
    tables,
    pictures: doc.blocks.filter((b): b is Pic => b.kind === "pic").map((p) => ({ name: p.name, path: p.path })),
    breaks: doc.blocks.filter((b) => b.kind === "break").length,
    header: doc.header.map(finalText),
    footer: doc.footer.map(finalText),
    pageNumbers: fields,
    changes: changeList(doc),
    comments: doc.comments.map((c) => ({ id: c.id, author: c.author, text: c.text, anchor: commentText(doc, c.id), replies: c.replies.map((r) => ({ author: r.author, text: r.text })), resolved: !!c.resolved })),
    controls: Object.values(doc.controls).map((c) => {
      const v = controlValue(doc, c.id);
      return { id: c.id, title: c.title, type: c.type, value: c.type === "check" ? (v === CHECK_ON ? "1" : "0") : v, filled: c.type === "check" ? v === CHECK_ON : !!v };
    }),
    placeholders,
    track: doc.track,
    page: doc.page,
    text: body.map((p) => p.text).join("\n"),
  };
}

/* ---------- making documents in code (seeds and tests) ---------- */

type RunIn = string | Run;
export interface ParaIn {
  style?: StyleName;
  runs?: RunIn[];
  text?: string;
  list?: "bullet" | "number";
  level?: number;
  align?: Align;
  ins?: string;
  del?: string;
}
export type BlockIn = ParaIn | string | { table: (string | ParaIn)[][]; header?: boolean } | { pic: string; path: string } | { pageBreak: true };

/** Build a document from a light description. */
export function makeDoc(blocks: BlockIn[], extra: Partial<Pick<WDoc, "header" | "footer" | "changes" | "comments" | "controls" | "page" | "track">> & { headerIn?: ParaIn[]; footerIn?: ParaIn[] } = {}): WDoc {
  let n = 1;
  const nid = (pre: string) => `${pre}${n++}`;
  const para = (x: ParaIn | string): Para => {
    const q: ParaIn = typeof x === "string" ? { text: x } : x;
    const runs = (q.runs ?? (q.text !== undefined ? [q.text] : [])).map((r) => (typeof r === "string" ? { t: r } : r)).filter((r) => r.t.length);
    const p: Para = { kind: "p", id: nid("p"), style: q.style ?? (q.list ? "List Paragraph" : "Normal"), runs: implode(runs.flatMap((r) => r.t.split("").map((ch) => ({ ch, f: clean(fmtOf(r)) })))) };
    if (q.list) p.list = { kind: q.list, level: q.level ?? 0 };
    if (q.align) p.align = q.align;
    if (q.ins) p.ins = q.ins;
    if (q.del) p.del = q.del;
    return p;
  };
  const out: Block[] = blocks.map((b) => {
    if (typeof b === "object" && "table" in b) return { kind: "table", id: nid("t"), rows: b.table.map((row) => row.map(para)), header: b.header };
    if (typeof b === "object" && "pic" in b) return { kind: "pic", id: nid("img"), name: b.pic, path: b.path, w: 320, h: 200 };
    if (typeof b === "object" && "pageBreak" in b) return { kind: "break", id: nid("br") };
    return para(b);
  });
  if (!out.some((b) => b.kind === "p")) out.push(para(""));
  if (out[out.length - 1].kind === "table") out.push(para(""));
  const header = extra.header ?? (extra.headerIn ?? []).map(para);
  const footer = extra.footer ?? (extra.footerIn ?? []).map(para);
  return { v: 1, blocks: out, header, footer, changes: extra.changes ?? {}, comments: extra.comments ?? [], controls: extra.controls ?? {}, page: extra.page ?? { margins: "normal", orient: "portrait" }, track: !!extra.track, ignored: [], seq: n + 1000 };
}
