"use client";

/* The document itself: A4 pages laid out in Print Layout, with the body as
 * one editable flow over the page sheets. The browser draws the caret and
 * the selection; every change goes through the controller (beforeinput and
 * keys are taken over), so the model is the only source of truth. Each
 * paragraph is drawn by its own memoised component: typing redraws one
 * paragraph, never the whole document. */

import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useSim } from "../ctx";
import type { MenuItem } from "../types";
import { changesAt, commentAnchors, controlAt, finalText, listLabels, paraText, whereOf, type Block, type Para, type Pos, type Run, type Sel, type WDoc, type Zone } from "./doc";
import { placeCards, type CardIn } from "./commentPlace";
import { docIssues, type Issue } from "./spell";
import type { WordState } from "./state";
import { WI } from "./wdIcons";
import { opensAbove } from "./pickPlace";
import { textScroll } from "./textFit";

/* ---------- page geometry (96 px to the inch) ---------- */

export const A4 = { w: 794, h: 1123 };
export const PAGE_GAP = 24;
const MARGINS: Record<WDoc["page"]["margins"], { t: number; b: number; l: number; r: number }> = {
  normal: { t: 96, b: 96, l: 96, r: 96 },
  narrow: { t: 48, b: 48, l: 48, r: 48 },
  moderate: { t: 96, b: 96, l: 72, r: 72 },
  wide: { t: 96, b: 96, l: 192, r: 192 },
};
export function pageBox(doc: WDoc) {
  const land = doc.page.orient === "landscape";
  const w = land ? A4.h : A4.w;
  const h = land ? A4.w : A4.h;
  return { w, h, m: MARGINS[doc.page.margins] };
}

/* ---------- drawing one paragraph ---------- */

const ptPx = (pt: number) => (pt * 4) / 3;

function runStyle(r: Run): CSSProperties | undefined {
  const s: CSSProperties = {};
  if (r.b) s.fontWeight = 700;
  if (r.i) s.fontStyle = "italic";
  const deco: string[] = [];
  if (r.u) deco.push("underline");
  if (r.strike) deco.push("line-through");
  if (deco.length) s.textDecorationLine = deco.join(" ");
  if (r.color) s.color = r.color;
  if (r.hl) s.background = r.hl;
  if (r.font) s.fontFamily = `"${r.font}", var(--wd-body)`;
  if (r.size) s.fontSize = ptPx(r.size);
  return Object.keys(s).length ? s : undefined;
}

interface Seg {
  o: number;
  t: string;
  r: Run;
  /** A proofing mark over this piece. */
  sp?: "spelling" | "grammar";
}

/** Cut runs at proofing marks so each piece is one span with one text node. */
function segments(p: Para, issues: Issue[] | undefined): Seg[] {
  const out: Seg[] = [];
  let o = 0;
  const cuts = new Set<number>();
  for (const is of issues ?? []) {
    cuts.add(is.o);
    cuts.add(is.o + is.len);
  }
  for (const r of p.runs) {
    let start = 0;
    const end = r.t.length;
    for (let k = 1; k < end; k++) {
      if (cuts.has(o + k)) {
        out.push({ o: o + start, t: r.t.slice(start, k), r });
        start = k;
      }
    }
    out.push({ o: o + start, t: r.t.slice(start), r });
    o += end;
  }
  for (const s of out) {
    const hit = issues?.find((is) => s.o >= is.o && s.o < is.o + is.len);
    if (hit && !s.r.ph && !s.r.del) s.sp = hit.kind;
  }
  return out;
}

interface ParaProps {
  p: Para;
  label?: string;
  issues?: Issue[];
  spellKey: string;
  markup: WordState["markup"];
  /** Draw the page number in fields (headers and footers). */
  pageNo?: number;
  pages?: number;
  author: (changeId: string) => number;
  dataP?: boolean;
  cell?: boolean;
}

const AUTHOR_COLOURS = ["#B5082E", "#2B579A", "#107C41", "#8764B8"];

export const ParaView = memo(function ParaView({ p, label, issues, markup, pageNo, pages, author, dataP = true, cell }: ParaProps) {
  const segs = segments(p, issues);
  const changed = p.runs.some((r) => r.ins || r.del) || !!p.ins || !!p.del;
  const st: CSSProperties = {};
  if (p.align) st.textAlign = p.align;
  if (p.spacing) st.lineHeight = String(1.2 * p.spacing);
  const ind = p.list ? 48 + p.list.level * 48 : (p.indent ?? 0) * 48;
  if (ind) st.paddingLeft = ind;
  const empty = !p.runs.length || (markup !== "all" && finalText(p) === "" && p.runs.every((r) => r.del));
  return (
    <div className="wd-p" data-p={dataP ? p.id : undefined} data-style={p.style} data-label={label} data-list={p.list?.kind} data-changed={(changed && markup !== "none") || undefined} data-cell={cell || undefined} data-mark={p.ins ? "ins" : p.del ? "del" : undefined} style={st}>
      {segs.map((s) => {
        const cls = ["wd-r"];
        if (s.r.ins) cls.push(markup === "all" ? "wd-ins" : "");
        if (s.r.del) cls.push(markup === "all" ? "wd-del" : "wd-gone");
        if (s.r.ph) cls.push("wd-ph");
        if (s.r.cc) cls.push("wd-cc");
        if (s.r.c?.length) cls.push("wd-cmt");
        if (s.sp) cls.push(s.sp === "spelling" ? "wd-sp" : "wd-gr");
        const cid = s.r.ins ?? s.r.del;
        const style = runStyle(s.r);
        const colour = cid && markup === "all" ? { color: AUTHOR_COLOURS[author(cid) % AUTHOR_COLOURS.length] } : undefined;
        const text = s.r.fld === "page" && pageNo ? String(pageNo) : s.r.fld === "pages" && pages ? String(pages) : s.t;
        return (
          <span key={s.o} className={cls.filter(Boolean).join(" ")} data-o={s.o} data-cc={s.r.cc} data-c={s.r.c?.join(" ")} style={colour ? { ...style, ...colour } : style}>
            {text}
          </span>
        );
      })}
      {empty && (
        <span className="wd-r" data-o={0}>
          <br />
        </span>
      )}
    </div>
  );
}, same);

function same(a: ParaProps, b: ParaProps) {
  return a.p === b.p && a.label === b.label && a.spellKey === b.spellKey && a.markup === b.markup && a.pageNo === b.pageNo && a.pages === b.pages && a.dataP === b.dataP;
}

/* ---------- DOM position mapping ---------- */

function textNodeOf(el: Element): Text | null {
  for (const n of Array.from(el.childNodes)) if (n.nodeType === 3) return n as Text;
  return null;
}

/** A DOM point inside the editor as a document position. */
export function domToPos(node: Node | null, offset: number): Pos | null {
  if (!node) return null;
  const el = (node.nodeType === 3 ? node.parentElement : (node as Element)) as HTMLElement | null;
  if (!el) return null;
  const para = el.closest<HTMLElement>("[data-p]");
  if (!para?.dataset.p) return null;
  const span = el.closest<HTMLElement>("[data-o]");
  if (span && para.contains(span)) {
    const base = Number(span.dataset.o);
    if (node.nodeType === 3) return { p: para.dataset.p, o: base + offset };
    if (node === span) return { p: para.dataset.p, o: base + (offset > 0 ? textNodeOf(span)?.length ?? 0 : 0) };
    return { p: para.dataset.p, o: base };
  }
  // The point is between spans, on the paragraph itself.
  const kids = Array.from(para.children) as HTMLElement[];
  const at = kids[offset];
  if (at?.dataset.o !== undefined) return { p: para.dataset.p, o: Number(at.dataset.o) };
  const last = [...kids].reverse().find((k) => k.dataset.o !== undefined);
  return { p: para.dataset.p, o: last ? Number(last.dataset.o) + (last.textContent?.length ?? 0) : 0 };
}

/** A document position as a DOM point inside the editor. */
export function posToDom(root: HTMLElement, pos: Pos): { node: Node; offset: number } | null {
  const para = root.querySelector<HTMLElement>(`[data-p="${pos.p}"]`);
  if (!para) return null;
  const spans = Array.from(para.querySelectorAll<HTMLElement>(":scope > [data-o]")).filter((s) => !s.classList.contains("wd-gone"));
  if (!spans.length) return { node: para, offset: 0 };
  let pick: HTMLElement | null = null;
  for (const s of spans) {
    const start = Number(s.dataset.o);
    const len = textNodeOf(s)?.length ?? 0;
    if (pos.o >= start && pos.o < start + len) {
      pick = s;
      break;
    }
    if (pos.o === start + len) pick = s;
  }
  pick ??= pos.o <= Number(spans[0].dataset.o) ? spans[0] : spans[spans.length - 1];
  const t = textNodeOf(pick);
  if (!t) return { node: pick, offset: 0 };
  return { node: t, offset: Math.max(0, Math.min(t.length, pos.o - Number(pick.dataset.o))) };
}

/* ---------- the page view ---------- */

export function WordPage({ id, w }: { id: string; w: WordState }) {
  const { ctl, toDesign } = useSim();
  const wd = ctl.word;
  const flowRef = useRef<HTMLDivElement>(null);
  const hfRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const [spacers, setSpacers] = useState<Record<string, number>>({});
  const [pages, setPages] = useState(1);
  const [focused, setFocused] = useState(false);
  const [boxes, setBoxes] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const [cmTops, setCmTops] = useState<Record<string, number>>({});
  const [picker, setPicker] = useState<{ cc: string; x: number; y: number; top: number } | null>(null);
  const doc = w.doc;
  const box = pageBox(doc);
  const editable = !w.protectedView && !w.start;
  const zone = w.zone;

  const labels = useMemo(() => listLabels(doc), [doc]);
  const issues = useMemo(() => {
    const m = new Map<string, Issue[]>();
    for (const is of docIssues(doc)) m.set(is.p, [...(m.get(is.p) ?? []), is]);
    return m;
  }, [doc]);
  const authorIdx = useMemo(() => {
    const names = [...new Set(Object.values(doc.changes).map((c) => c.author))];
    return (cid: string) => Math.max(0, names.indexOf(doc.changes[cid]?.author ?? ""));
  }, [doc.changes]);
  const spellKey = (pid: string) => (issues.get(pid) ?? []).map((i) => `${i.o}:${i.len}:${i.kind}`).join(",");

  /* ----- lay the blocks out on pages ----- */
  useLayoutEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const { h, m } = box;
    const top = (i: number) => i * (h + PAGE_GAP) + m.t;
    const bottom = (i: number) => i * (h + PAGE_GAP) + h - m.b;
    // y is the foot of the last block's text. The space between paragraphs
    // is CSS margin (it collapses, so it is not in offsetHeight): count it,
    // or the text runs on into the bottom margin of the page.
    const px = (v: string) => parseFloat(v) || 0;
    let page = 0;
    let y = top(0);
    let prevMb = 0;
    const next: Record<string, number> = {};
    let forceNew = false;
    for (const el of Array.from(flow.children) as HTMLElement[]) {
      const bid = el.dataset.b;
      if (!bid) continue;
      if (el.dataset.kind === "break") {
        forceNew = true;
        continue;
      }
      const hgt = el.offsetHeight;
      const first = el.firstElementChild ? getComputedStyle(el.firstElementChild) : null;
      const last = el.lastElementChild ? getComputedStyle(el.lastElementChild) : null;
      const mt = first ? px(first.marginTop) : 0;
      const mb = Math.max(px(getComputedStyle(el).marginBottom), last ? px(last.marginBottom) : 0);
      const at = y + Math.max(prevMb, mt);
      if (forceNew || (at + hgt > bottom(page) && y > top(page) + 1)) {
        page++;
        next[bid] = top(page) - y;
        y = top(page);
        forceNew = false;
      } else y = at;
      y += hgt;
      prevMb = mb;
    }
    const n = page + 1;
    setPages((p) => (p === n ? p : n));
    setSpacers((old) => {
      const ka = Object.keys(old);
      const kb = Object.keys(next);
      if (ka.length === kb.length && kb.every((k) => Math.abs((old[k] ?? 0) - next[k]) < 0.5)) return old;
      return next;
    });
  });

  /* ----- comment cards beside the text they are on ----- */
  const anchors = useMemo(() => commentAnchors(doc), [doc]);
  const placeComments = useCallback(() => {
    const flow = flowRef.current;
    const zr = zoomRef.current;
    if (!flow || !zr || !doc.comments.length) return;
    const zb = zr.getBoundingClientRect();
    const k = zr.offsetWidth / (zb.width || 1);
    const cards: CardIn[] = [];
    for (const c of doc.comments) {
      const a = anchors.get(c.id);
      if (!a) continue;
      const span = flow.querySelector<HTMLElement>(`[data-p="${a.p}"] [data-c~="${c.id}"]`);
      if (!span) continue;
      const card = zr.querySelector<HTMLElement>(`.wd-cmcol [data-sim="word.comment.${c.id}"]`);
      const h = card?.offsetHeight || (c.resolved ? 36 : 88 + c.replies.length * 54);
      cards.push({ id: c.id, anchor: (span.getBoundingClientRect().top - zb.top) * k, h });
    }
    // the part of the page the learner can see, less any scroll bar (the
    // desktop itself may be scaled, so client sizes are scaled to screen)
    const canvas = zr.closest<HTMLElement>(".wd-canvas");
    const cb = canvas?.getBoundingClientRect();
    const seen = cb && canvas ? cb.top + canvas.clientHeight * (cb.height / (canvas.offsetHeight || 1)) : 0;
    const view = cb ? { top: (cb.top - zb.top) * k, bottom: (seen - zb.top) * k } : null;
    const tops = placeCards(cards, view);
    setCmTops((old) => (JSON.stringify(old) === JSON.stringify(tops) ? old : tops));
  }, [doc, anchors]);
  useLayoutEffect(placeComments);
  /* the cards keep their feet in the window as the page scrolls */
  useEffect(() => {
    const canvas = zoomRef.current?.closest(".wd-canvas");
    if (!canvas || !doc.comments.length) return;
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(placeComments);
    };
    canvas.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [placeComments, doc.comments.length]);

  /* A window narrower than the page (snapped beside another): each time its
   * width changes, the page is scrolled across so the text shows whole. */
  const fitKey = `${w.zoom}|${box.w}|${box.m.l}|${box.m.r}`;
  useEffect(() => {
    const canvas = zoomRef.current?.closest<HTMLElement>(".wd-canvas");
    if (!canvas || typeof ResizeObserver === "undefined") return;
    let seen = -1;
    const fit = () => {
      const view = canvas.clientWidth;
      const sheet = canvas.querySelector<HTMLElement>(".wd-sheet");
      if (view === seen || !sheet) return;
      seen = view;
      const cb = canvas.getBoundingClientRect();
      const ratio = canvas.offsetWidth / (cb.width || 1);
      const k = w.zoom / 100;
      const left = canvas.scrollLeft + (sheet.getBoundingClientRect().left - cb.left) * ratio + box.m.l * k;
      canvas.scrollLeft = textScroll(left, (box.w - box.m.l - box.m.r) * k, view, canvas.scrollWidth - view);
    };
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey]);

  /* ----- the model's selection, drawn by the browser ----- */
  const rootFor = useCallback((z: Zone) => (z === "body" ? flowRef.current : hfRef.current), []);
  /* The model's selection is drawn into the page only when the model moved
   * it (or the document changed). A render for anything else, such as the
   * page gaining focus as the learner clicks into it, must leave the caret
   * where the browser has just put it: drawing the old selection then put the
   * caret back where it was, so a click into the page from the ribbon did
   * nothing. The browser's caret reaches the model through selectionchange.
   * When the focus arrives from a press inside the page, nothing is drawn at
   * all: the browser places the caret just after the focus event, and the
   * model may have moved while the page was not focused (Editor selects the
   * next slip after Ignore All). Drawing that first turned the learner's drag
   * into an extension of the old selection. */
  const drawn = useRef("");
  const wasMine = useRef(false);
  const pressed = useRef(false);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const root = rootFor(zone);
      pressed.current = !!root && e.target instanceof Node && root.contains(e.target);
    };
    const up = () => {
      pressed.current = false;
    };
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointerup", up, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointerup", up, true);
    };
  }, [rootFor, zone]);
  useLayoutEffect(() => {
    const root = rootFor(zone);
    if (!root) return;
    const s = window.getSelection();
    if (!s) return;
    const active = document.activeElement;
    const mine = !!active && root.contains(active);
    const a = posToDom(root, w.sel.a);
    const f = posToDom(root, w.sel.f);
    if (!a || !f) return;
    if (mine) {
      const cur = s.rangeCount ? s : null;
      const same = cur && cur.anchorNode === a.node && cur.anchorOffset === a.offset && cur.focusNode === f.node && cur.focusOffset === f.offset;
      const key = `${zone}|${w.rev}|${JSON.stringify(w.sel)}`;
      const modelMoved = key !== drawn.current;
      drawn.current = key;
      const browserHasIt = !!cur && root.contains(cur.anchorNode) && root.contains(cur.focusNode);
      const byPress = pressed.current && (!wasMine.current || !browserHasIt);
      wasMine.current = true;
      if (byPress) {
        if (boxes.length) setBoxes([]);
        return;
      }
      if (!same && (modelMoved || !browserHasIt)) {
        try {
          s.setBaseAndExtent(a.node, a.offset, f.node, f.offset);
        } catch {
          /* a node went away mid-render */
        }
      }
      if (boxes.length) setBoxes([]);
      // Keep the caret in view.
      const el = (f.node.nodeType === 3 ? f.node.parentElement : (f.node as HTMLElement)) as HTMLElement | null;
      el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      return;
    }
    // Not focused (the Navigation pane or a dialog has the keyboard): draw
    // the selection ourselves, as Word keeps it shown in grey.
    wasMine.current = false;
    const zr = zoomRef.current;
    if (!zr) return;
    const r = document.createRange();
    try {
      const [x, y] = ordered2(a, f);
      r.setStart(x.node, x.offset);
      r.setEnd(y.node, y.offset);
    } catch {
      return;
    }
    const zb = zr.getBoundingClientRect();
    const k = zr.offsetWidth / (zb.width || 1);
    const rects = Array.from(r.getClientRects()).map((q) => ({ x: (q.left - zb.left) * k, y: (q.top - zb.top) * k, w: q.width * k, h: q.height * k }));
    const key = JSON.stringify(rects);
    if (key !== JSON.stringify(boxes)) setBoxes(rects);
    if (rects[0]) {
      const el = (a.node.nodeType === 3 ? a.node.parentElement : (a.node as HTMLElement)) as HTMLElement | null;
      el?.scrollIntoView?.({ block: "nearest" });
    }
  });

  /* ----- the browser's selection, read back into the model ----- */
  useEffect(() => {
    const onSel = () => {
      const root = rootFor(ctl.word.wdOf(id)?.zone ?? "body");
      const s = window.getSelection();
      if (!root || !s || !s.rangeCount || !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return;
      const a = domToPos(s.anchorNode, s.anchorOffset);
      const f = domToPos(s.focusNode, s.focusOffset);
      if (a && f) wd.setSel(id, { a, f });
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [id, wd, rootFor, ctl]);

  /* ----- input: the browser never edits the page itself ----- */
  useEffect(() => {
    const els = [flowRef.current, hfRef.current].filter((x): x is HTMLDivElement => !!x);
    const onInput = (e: InputEvent) => {
      e.preventDefault();
      switch (e.inputType) {
        case "insertText":
        case "insertReplacementText":
          if (e.data) wd.type(id, e.data);
          break;
        case "insertParagraph":
          wd.enter(id);
          break;
        case "insertLineBreak":
          wd.type(id, "\n");
          break;
        case "deleteContentBackward":
          wd.backspace(id);
          break;
        case "deleteContentForward":
          wd.del(id);
          break;
        case "deleteWordBackward":
          wd.backspace(id, true);
          break;
        case "deleteWordForward":
          wd.del(id, true);
          break;
        case "insertFromPaste":
          wd.paste(id);
          break;
        case "historyUndo":
          wd.undo(id);
          break;
        case "historyRedo":
          wd.redo(id);
          break;
      }
    };
    const stopDrop = (e: Event) => e.preventDefault();
    for (const el of els) {
      el.addEventListener("beforeinput", onInput as EventListener);
      el.addEventListener("drop", stopDrop);
      el.addEventListener("dragstart", stopDrop);
    }
    return () => {
      for (const el of els) {
        el.removeEventListener("beforeinput", onInput as EventListener);
        el.removeEventListener("drop", stopDrop);
        el.removeEventListener("dragstart", stopDrop);
      }
    };
  }, [id, wd, zone, w.start]);

  /* ----- clicks: placeholders, form boxes, spelling menu ----- */
  const posAtPoint = (cx: number, cy: number): Pos | null => {
    const d = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
    const r = d.caretRangeFromPoint?.(cx, cy);
    return r ? domToPos(r.startContainer, r.startOffset) : null;
  };
  const onClick = (e: React.MouseEvent) => {
    if (e.detail > 1 || e.shiftKey) return;
    const s = window.getSelection();
    if (!s || !s.isCollapsed) return;
    const pos = domToPos(s.anchorNode, s.anchorOffset) ?? posAtPoint(e.clientX, e.clientY);
    if (!pos) return;
    const span = (e.target as HTMLElement).closest<HTMLElement>("[data-cc]");
    const hitPos = span ? { p: pos.p, o: Number(span.dataset.o) } : pos;
    const kind = wd.clickAt(id, hitPos);
    if ((kind === "drop" || kind === "date") && span) {
      const zr = zoomRef.current!;
      const zb = zr.getBoundingClientRect();
      const k = zr.offsetWidth / (zb.width || 1);
      const sb = span.getBoundingClientRect();
      setPicker({ cc: span.dataset.cc!, x: (sb.left - zb.left) * k, y: (sb.bottom - zb.top) * k + 2, top: (sb.top - zb.top) * k - 2 });
    } else setPicker(null);
  };
  const onContext = (e: React.MouseEvent) => {
    e.preventDefault();
    const pos = posAtPoint(e.clientX, e.clientY);
    const x = ctl.word.wdOf(id);
    if (!x) return;
    const items: MenuItem[] = [];
    const is = pos ? (issues.get(pos.p) ?? []).find((i) => pos.o >= i.o && pos.o <= i.o + i.len) : undefined;
    if (is) {
      is.suggestions.forEach((sg, k) => items.push({ id: `wd.sug.${k}`, label: sg === "" ? "Delete Repeated Word" : sg, run: () => wd.fixIssue(id, is, sg, "menu") }));
      if (!is.suggestions.length) items.push({ id: "wd.nosug", label: "(No spelling suggestions)", disabled: true });
      items.push({ id: "wd.ignoreAll", label: is.kind === "spelling" ? "Ignore All" : "Ignore Once", run: () => wd.ignoreIssue(id, is, is.kind === "spelling") });
      if (is.kind === "spelling") items.push({ id: "wd.addDict", label: "Add to Dictionary", run: () => wd.ignoreIssue(id, is, true) });
      items.push({ id: "s0", sep: true });
    }
    const chg = pos ? changesAt(x.doc, { a: pos, f: pos }) : [];
    if (chg.length) {
      items.push({ id: "wd.acceptOne", label: "Accept Change", run: () => (wd.setSel(id, { a: pos!, f: pos! }), wd.resolve(id, true, "this", false)) });
      items.push({ id: "wd.rejectOne", label: "Reject Change", run: () => (wd.setSel(id, { a: pos!, f: pos! }), wd.resolve(id, false, "this", false)) });
      items.push({ id: "s1", sep: true });
    }
    items.push({ id: "wd.cut", label: "Cut", shortcut: "Ctrl+X", run: () => wd.copy(id, true) });
    items.push({ id: "wd.copy", label: "Copy", shortcut: "Ctrl+C", run: () => wd.copy(id) });
    items.push({ id: "wd.paste", label: "Paste", shortcut: "Ctrl+V", disabled: ctl.get().clip?.kind !== "text", run: () => wd.paste(id) });
    items.push({ id: "s2", sep: true });
    items.push({ id: "wd.newComment", label: "New Comment", run: () => wd.newComment(id) });
    if (whereOf(x.doc, x.sel.f.p)?.r !== undefined) {
      items.push({ id: "wd.insRow", label: "Insert Rows Below", run: () => wd.tableOp(id, "rowBelow") });
      items.push({ id: "wd.delRow", label: "Delete Rows", run: () => wd.tableOp(id, "delRow") });
    }
    const p = toDesign(e.clientX, e.clientY);
    ctl.openMenu({ name: "word.context", x: p.x, y: p.y, items });
  };

  const k = w.zoom / 100;
  const pageW = box.w;
  const hasComments = doc.comments.length > 0 && w.markup !== "none";
  const totalH = pages * box.h + (pages - 1) * PAGE_GAP;

  const block = (b: Block) => {
    const sp = spacers[b.id] ? { marginTop: spacers[b.id] } : undefined;
    if (b.kind === "p")
      return (
        <div key={b.id} data-b={b.id} data-kind="p" style={sp}>
          <ParaView p={b} label={labels.get(b.id)} issues={issues.get(b.id)} spellKey={spellKey(b.id)} markup={w.markup} author={authorIdx} />
        </div>
      );
    if (b.kind === "table")
      return (
        <div key={b.id} data-b={b.id} data-kind="table" style={sp} className="wd-tablewrap">
          <table className="wd-table" data-header={b.header || undefined}>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={row[0]?.id ?? r}>
                  {row.map((cell) => (
                    <td key={cell.id} style={{ width: `${100 / row.length}%` }}>
                      <ParaView p={cell} issues={issues.get(cell.id)} spellKey={spellKey(cell.id)} markup={w.markup} author={authorIdx} cell />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    if (b.kind === "pic")
      return (
        <div key={b.id} data-b={b.id} data-kind="pic" style={sp} className="wd-picwrap" contentEditable={false}>
          <div className="wd-pic" style={{ width: b.w, height: b.h }} title={b.name}>
            {WI.picture(40)}
            <span>{b.name}</span>
          </div>
        </div>
      );
    return <div key={b.id} data-b={b.id} data-kind="break" style={sp} className="wd-brk" contentEditable={false} />;
  };

  const hf = (zoneName: "header" | "footer", pageNo: number) => {
    const list = doc[zoneName];
    const live = zone === zoneName && pageNo === 1;
    return (
      <div
        ref={live ? hfRef : undefined}
        className={`wd-hf wd-${zoneName}`}
        data-editing={zone === zoneName || undefined}
        contentEditable={live && editable ? true : undefined}
        suppressContentEditableWarning
        spellCheck={false}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onClick={live ? onClick : undefined}
        onDoubleClick={() => zone === "body" && editable && wd.editZone(id, zoneName)}
        style={{ left: box.m.l, width: box.w - box.m.l - box.m.r }}
      >
        {zone === zoneName && <span className="wd-hf-tag">{zoneName === "header" ? "Header" : "Footer"}</span>}
        {list.map((p) => (
          <ParaView key={p.id} p={p} spellKey="" markup={w.markup} author={authorIdx} pageNo={pageNo} pages={pages} dataP={live} />
        ))}
        {!list.length && zone === zoneName && <div className="wd-p wd-hf-empty">Type here</div>}
      </div>
    );
  };

  return (
    <div className="wd-canvas" data-sim="word.page" data-zone={zone}>
      <div className="wd-zoomer" style={{ width: (pageW + (hasComments ? 300 : 0)) * k + 80, height: totalH * k + 48 }}>
        <div ref={zoomRef} className="wd-zoom" style={{ width: pageW + (hasComments ? 300 : 0), height: totalH, transform: `scale(${k})` }}>
          {Array.from({ length: pages }, (_, i) => (
            <div key={i} className="wd-sheet" data-sim={i === 0 ? "word.sheet" : undefined} style={{ top: i * (box.h + PAGE_GAP), width: box.w, height: box.h }}>
              <div className="wd-hf-slot wd-hf-top" style={{ height: box.m.t }}>
                {hf("header", i + 1)}
              </div>
              <div className="wd-hf-slot wd-hf-bottom" style={{ height: box.m.b }}>
                {hf("footer", i + 1)}
              </div>
            </div>
          ))}
          <div
            ref={flowRef}
            className="wd-flow"
            data-sim="word.body"
            data-dim={zone !== "body" || undefined}
            data-painter={!!w.painter || undefined}
            contentEditable={editable && zone === "body" ? true : undefined}
            suppressContentEditableWarning
            spellCheck={false}
            role="textbox"
            aria-multiline="true"
            aria-label="Document"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onClick={onClick}
            onContextMenu={onContext}
            onDoubleClick={(e) => {
              // A double-click in the top or bottom margin opens the header or footer.
              const zr = zoomRef.current;
              if (!zr || !editable) return;
              const zb = zr.getBoundingClientRect();
              const kk = zr.offsetWidth / (zb.width || 1);
              const y = ((e.clientY - zb.top) * kk) % (box.h + PAGE_GAP);
              if (y < box.m.t) wd.editZone(id, "header");
              else if (y > box.h - box.m.b) wd.editZone(id, "footer");
            }}
            style={{ left: box.m.l, width: box.w - box.m.l - box.m.r, top: 0, paddingTop: box.m.t, minHeight: box.h - box.m.b }}
          >
            {doc.blocks.map(block)}
          </div>
          {!focused &&
            boxes.map((r, i) => (
              <div key={i} className="wd-selbox" style={{ left: r.x, top: r.y, width: Math.max(2, r.w), height: r.h }} />
            ))}
          {hasComments && (
            <div className="wd-cmcol" style={{ left: box.w + 16 }}>
              {doc.comments.map((c) => (
                <CommentCard key={c.id} id={id} w={w} c={c} top={cmTops[c.id] ?? 0} />
              ))}
            </div>
          )}
          {picker && <ControlPicker id={id} w={w} cc={picker.cc} x={picker.x} y={picker.y} top={picker.top} close={() => setPicker(null)} />}
        </div>
      </div>
    </div>
  );
}

function ordered2(a: { node: Node; offset: number }, f: { node: Node; offset: number }): [{ node: Node; offset: number }, { node: Node; offset: number }] {
  const pos = a.node.compareDocumentPosition(f.node);
  if (a.node === f.node) return a.offset <= f.offset ? [a, f] : [f, a];
  return pos & Node.DOCUMENT_POSITION_FOLLOWING ? [a, f] : [f, a];
}

/* ---------- a comment card in the margin ---------- */

function initials(n: string) {
  return n
    .split(" ")
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}
const when = (t: number, now: number) => {
  const d = new Date(t);
  const n = new Date(now);
  if (d.toDateString() === n.toDateString()) return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;
};

function CommentCard({ id, w, c, top }: { id: string; w: WordState; c: WDoc["comments"][number]; top: number }) {
  const { ctl, clock } = useSim();
  const wd = ctl.word;
  const draft = w.commentDraft;
  const replying = draft?.replyTo === c.id;
  if (c.resolved)
    return (
      <div className="wd-cm wd-cm-resolved" style={{ top }} data-sim={`word.comment.${c.id}`}>
        <span className="wd-cm-av">{initials(c.author)}</span>
        <span>{c.author}</span>
        <span className="wd-cm-tag">Resolved</span>
        <button className="wd-link" data-sim={`word.comment.reopen.${c.id}`} onClick={() => wd.resolveComment(id, c.id, false)}>
          Reopen
        </button>
      </div>
    );
  return (
    <div className="wd-cm" style={{ top }} data-sim={`word.comment.${c.id}`} data-active={replying || undefined}>
      <div className="wd-cm-head">
        <span className="wd-cm-av" data-me={c.author === "Jordan Miles" || undefined}>
          {initials(c.author)}
        </span>
        <span className="wd-cm-who">
          <b>{c.author}</b>
          <small>{when(c.at, clock)}</small>
        </span>
        <button
          className="wd-cm-more"
          aria-label="More thread actions"
          data-sim={`word.comment.more.${c.id}`}
          onClick={(e) => {
            const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
            void r;
            ctl.word.message(id, "Thread actions", "Delete thread removes this comment and its replies. Resolve thread marks it done and keeps it, so it can be reopened.", [
              { id: "delete", label: "Delete thread", run: () => wd.deleteComment(id, c.id) },
              { id: "resolve", label: "Resolve thread", primary: true, run: () => wd.resolveComment(id, c.id, true) },
              { id: "cancel", label: "Cancel" },
            ]);
          }}
        >
          {WI.more(14)}
        </button>
      </div>
      <p className="wd-cm-text">{c.text}</p>
      {c.replies.map((r) => (
        <div key={r.id} className="wd-cm-reply">
          <div className="wd-cm-head">
            <span className="wd-cm-av wd-cm-av-s" data-me={r.author === "Jordan Miles" || undefined}>
              {initials(r.author)}
            </span>
            <span className="wd-cm-who">
              <b>{r.author}</b>
              <small>{when(r.at, clock)}</small>
            </span>
          </div>
          <p className="wd-cm-text">{r.text}</p>
        </div>
      ))}
      {replying ? (
        <div className="wd-cm-box">
          <textarea
            className="wd-field"
            data-sim={`word.comment.replyBox.${c.id}`}
            autoFocus
            placeholder="Reply"
            value={draft!.text}
            onChange={(e) => wd.setDraft(id, e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter" && e.ctrlKey) wd.postDraft(id);
              if (e.key === "Escape") wd.cancelDraft(id);
            }}
          />
          <div className="wd-cm-actions">
            <button className="wd-post" data-sim={`word.comment.post.${c.id}`} aria-label="Post reply" disabled={!draft!.text.trim()} onClick={() => wd.postDraft(id)}>
              {WI.send(14)}
            </button>
            <button className="wd-cancel" aria-label="Cancel" onClick={() => wd.cancelDraft(id)}>
              &#10005;
            </button>
          </div>
        </div>
      ) : (
        <div className="wd-cm-foot">
          <button className="wd-cm-replybtn" data-sim={`word.comment.reply.${c.id}`} onClick={() => wd.startReply(id, c.id)}>
            Reply
          </button>
          <button className="wd-link" data-sim={`word.comment.resolve.${c.id}`} onClick={() => wd.resolveComment(id, c.id, true)}>
            Resolve
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- drop-down list and date picker on a form ---------- */

function ControlPicker({ id, w, cc, x, y, top, close }: { id: string; w: WordState; cc: string; x: number; y: number; top: number; close: () => void }) {
  const { ctl } = useSim();
  const ctlDef = w.doc.controls[cc];
  const [month, setMonth] = useState(() => {
    const d = new Date(ctl.now());
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  /* Under the box, or above it when the bottom of the window would hide
   * the dates (a box low on a small screen). `at` is the top it opens at. */
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(y);
  useLayoutEffect(() => {
    const el = ref.current;
    const view = el?.closest(".wd-canvas");
    if (!el || !view || !el.offsetHeight) return;
    const r = el.getBoundingClientRect();
    const v = view.getBoundingClientRect();
    const s = r.height / el.offsetHeight;
    const screen = (zy: number) => r.top + (zy - at) * s;
    const h = el.offsetHeight;
    const next = opensAbove({ boxTop: screen(top + 2), boxBottom: screen(y - 2), h: h * s, viewTop: v.top, viewBottom: v.bottom }) ? top - h : y;
    if (next !== at) setAt(next);
  }, [month, y, top, at]);
  if (!ctlDef) return null;
  const pick = (v: string) => {
    ctl.word.setControl(id, cc, v);
    close();
  };
  if (ctlDef.type === "drop")
    return (
      <>
        <div className="wd-pick-back" onPointerDown={close} />
        <div ref={ref} className="wd-pick" style={{ left: x, top: at }} data-sim={`word.cc.list.${cc}`}>
          {(ctlDef.options ?? []).map((o) => (
            <button key={o} data-sim={`word.cc.option.${o}`} onClick={() => pick(o)}>
              {o}
            </button>
          ))}
        </div>
      </>
    );
  if (ctlDef.type !== "date") return null;
  const first = month.getDay() === 0 ? 6 : month.getDay() - 1;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const p2 = (n: number) => String(n).padStart(2, "0");
  return (
    <>
      <div className="wd-pick-back" onPointerDown={close} />
      <div ref={ref} className="wd-pick wd-cal" style={{ left: x, top: at }} data-sim={`word.cc.calendar.${cc}`}>
        <div className="wd-cal-head">
          <button aria-label="Previous month" data-sim="word.cal.prev" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
            &#8249;
          </button>
          <b data-sim="word.cal.month">{month.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</b>
          <button aria-label="Next month" data-sim="word.cal.next" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
            &#8250;
          </button>
        </div>
        <div className="wd-cal-grid">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => (
            <span key={d} className="wd-cal-dow">
              {d}
            </span>
          ))}
          {Array.from({ length: first }, (_, i) => (
            <span key={`b${i}`} />
          ))}
          {Array.from({ length: days }, (_, i) => (
            <button key={i} data-sim={`word.cal.day.${i + 1}`} onClick={() => pick(`${p2(i + 1)}/${p2(month.getMonth() + 1)}/${month.getFullYear()}`)}>
              {i + 1}
            </button>
          ))}
        </div>
        <button className="wd-cal-today" onClick={() => {
          const d = new Date(ctl.now());
          pick(`${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`);
        }}>
          Today
        </button>
      </div>
    </>
  );
}

export { paraText, controlAt };
