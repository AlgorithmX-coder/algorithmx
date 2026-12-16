"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { StopNote, ToolMessage } from "./types";
import "./composer-note.css";

/* Behaviour every tool shares. Looks live in each tool's own CSS file. */

/* Simple markdown, as the real apps render it: paragraphs, **bold**,
 * "- " bullets and "1. " numbered lists. Each vendor styles the tags. */
/** Draws a run of citation markers ([1][3]) in the vendor's own style. */
export type CiteRender = (ns: number[], key: string) => ReactNode;

export function Md({ text, cite, markers }: { text: string; cite?: CiteRender; markers?: "brackets" | "parens" }) {
  const inline = (t: string) => (cite ? <CiteInline text={t} cite={cite} markers={markers} /> : <PlainInline text={t} />);
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  const out: ReactNode[] = [];
  blocks.forEach((b, i) => {
    const lines = b.split("\n").filter((l) => l.trim().length);
    if (!lines.length) return;
    const isNum = (l: string) => /^\s*\d+[.)]\s/.test(l);
    const isBul = (l: string) => /^\s*[-*•]\s/.test(l);
    /* a block can open with a paragraph line and continue as a list */
    let k = 0;
    const para: string[] = [];
    while (k < lines.length && !isNum(lines[k]) && !isBul(lines[k])) para.push(lines[k++]);
    if (para.length) out.push(<p key={`${i}p`}>{para.map((l, j) => <span key={j}>{j > 0 && <br />}{inline(l)}</span>)}</p>);
    if (k < lines.length) {
      const numbered = isNum(lines[k]);
      const items = lines.slice(k).map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s/, ""));
      out.push(numbered
        ? <ol key={`${i}l`}>{items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ol>
        : <ul key={`${i}l`}>{items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>);
    }
  });
  return <>{out}</>;
}

function PlainInline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return <>{parts.map((p, i) => (p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : <span key={i}>{p}</span>))}</>;
}

/* Inline text with citation markers. A run of markers with nothing
 * between them ("[1][3]") is one group, as the vendors draw it. The space
 * before a marker is dropped: the vendor's chip carries its own margin. */
function CiteInline({ text, cite, markers }: { text: string; cite: CiteRender; markers?: "brackets" | "parens" }) {
  const run = markers === "parens" ? /(\s?(?:\(\d+\))+)/g : /(\s?(?:\[\d+\])+)/g;
  const one = markers === "parens" ? /\((\d+)\)/g : /\[(\d+)\]/g;
  const parts = text.split(run);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 1) {
          const ns = [...p.matchAll(one)].map((m) => Number(m[1]));
          return <span key={i}>{cite(ns, `c${i}`)}</span>;
        }
        return <PlainInline key={i} text={p} />;
      })}
    </>
  );
}

/* A verbatim vendor icon: the SVG markup exactly as captured. */
export function Svg({ html, className }: { html: string; className?: string }) {
  return <span className={className} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}

/* How tall the composer's text box should be: its content, up to the cap,
 * less whatever would push the page region it sits in past its bottom
 * (overflowBy), but never under the floor. Scrolls inside when cut. */
export function fitHeight(content: number, cap: number, overflowBy: number, floor: number): { height: number; scroll: boolean } {
  let height = Math.min(cap, content);
  if (overflowBy > 0) height = Math.max(Math.min(floor, content), height - overflowBy);
  return { height, scroll: content > height + 1 };
}

/* The height the box should reach before the empty chat gives anything
 * up: four lines, or the whole text if shorter, never over the cap. */
export function wantHeight(content: number, cap: number, lineHeight: number): number {
  return Math.min(cap, content, Math.round(lineHeight * 4));
}

/* How far the empty chat gives way so the box reaches wantHeight: 0
 * nothing, 1 the suggestion buttons, 2 the greeting too. `fitAt(level)`
 * lays the page out at that level and returns the height the box gets. */
export function squeezeLevel(want: number, fitAt: (level: number) => number): number {
  for (let level = 0; level < 2; level++) if (fitAt(level) >= want - 1) return level;
  fitAt(2);
  return 2;
}

/* The composer grows with its text up to a cap, then scrolls inside. It
 * re-measures when the text changes, when the layout key changes (a switch
 * to the tall layout) and whenever the box changes width (a ResizeObserver),
 * and skips while hidden so it never measures 0. Inside a hero marked
 * data-grow-room it also stops growing where the hero runs out of height,
 * so the box and its buttons never spill out of the page. When that
 * leaves the box short of four lines (or its whole text), the hero gives
 * way: the suggestion buttons first, then the greeting (squeezeLevel).
 * `stop` is the stop note's count: a new stop line re-measures. */
export function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string, max: number, layout?: string | number | boolean, stop?: number) {
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el || el.clientWidth === 0) return;
    const room = el.closest<HTMLElement>("[data-grow-room]");
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 24;
    /* measuring resets the scroll: keep the cursor in view when it is at
       the end of the text (typing, or the box focused after a stop) */
    const prev = el.scrollTop;
    const atEnd = typeof document !== "undefined" && document.activeElement === el && el.selectionEnd === el.value.length;
    el.style.height = "auto";
    const content = el.scrollHeight;
    const fitAt = (level: number) => {
      if (room) {
        if (level) room.dataset.squeeze = String(level);
        else delete room.dataset.squeeze;
      }
      el.style.height = `${Math.min(max, content)}px`;
      const overflowBy = room ? room.scrollHeight - room.clientHeight : 0;
      const fit = fitHeight(content, max, overflowBy, Math.round(lh * 2));
      el.style.height = `${fit.height}px`;
      el.style.overflowY = fit.scroll ? "auto" : "hidden";
      return fit.height;
    };
    if (room) squeezeLevel(wantHeight(content, max, lh), fitAt);
    else fitAt(0);
    el.scrollTop = atEnd ? el.scrollHeight : prev;
  }, [ref, max]);

  useLayoutEffect(() => {
    measure();
  }, [measure, value, layout, stop]);

  /* The text box being watched. A tool draws its composer in the empty
     chat and again under a thread, so the box is a new element when the
     chat empties or fills (a send the server stopped puts the chat back as
     it was): after every render, a new box is measured and watched too,
     never left at one line. */
  const seen = useRef<HTMLTextAreaElement | null>(null);
  const unwatch = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (el === seen.current) return;
    seen.current = el;
    unwatch.current?.();
    unwatch.current = el ? watchWidth(el, measure) : null;
    measure();
  });
  useEffect(
    () => () => {
      unwatch.current?.();
      unwatch.current = null;
      seen.current = null;
    },
    [],
  );
}

/* Re-measure when the box changes width (or the hero it sits in changes
 * height), never for the height the measure itself sets. */
function watchWidth(el: HTMLTextAreaElement, measure: () => void): (() => void) | null {
  if (typeof ResizeObserver === "undefined") return null;
  const room = el.closest<HTMLElement>("[data-grow-room]");
  let w = el.clientWidth;
  let rh = room?.clientHeight ?? 0;
  let raf = 0;
  const ro = new ResizeObserver(() => {
    const nw = el.clientWidth;
    const nrh = room?.clientHeight ?? 0;
    if (nw === w && nrh === rh) return;
    w = nw;
    rh = nrh;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(measure);
  });
  ro.observe(el);
  if (room) ro.observe(room);
  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
  };
}

/* Enter sends, Shift+Enter makes a new line. */
export function sendKeys(canSend: boolean, onSend: () => void) {
  return (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (canSend) onSend();
    }
  };
}

/* The thread follows the newest words while they stream. */
export function useFollow(ref: RefObject<HTMLElement | null>, messages: ToolMessage[]) {
  const last = messages[messages.length - 1];
  const key = `${messages.length}:${last?.text.length ?? 0}:${last?.pending ? 1 : 0}`;
  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ref, key]);
}

/* A popover that closes on an outside click or Escape. */
export function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", down);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("mousedown", down);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  const toggle = useCallback(() => setOpen((o) => !o), []);
  return { open, setOpen, toggle, ref };
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "Y";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function timeGreeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/* Writes the latest message's text into the clipboard for the Copy button. */
export function copyText(text: string) {
  try {
    void navigator.clipboard?.writeText(text);
  } catch {
    /* clipboard blocked: the button still behaves like the real one */
  }
}

/* A press-feedback state for Copy: the icon turns into a tick for 2s. */
export function useFlash(): [string | null, (id: string) => void] {
  const [on, setOn] = useState<string | null>(null);
  const t = useRef<number | null>(null);
  const flash = useCallback((id: string) => {
    setOn(id);
    if (t.current) window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setOn(null), 2000);
  }, []);
  useEffect(() => () => { if (t.current) window.clearTimeout(t.current); }, []);
  return [on, flash];
}

/* Once a draft wraps past one line the composer switches to its tall
 * layout and stays there until the draft is cleared, as the real ones do. */
export function useMultiline(ref: RefObject<HTMLTextAreaElement | null>, value: string, oneLine: number) {
  const [multi, setMulti] = useState(false);
  useLayoutEffect(() => {
    if (!value) {
      setMulti(false);
      return;
    }
    if (value.includes("\n")) {
      setMulti(true);
      return;
    }
    const el = ref.current;
    if (el && el.scrollHeight > oneLine + 6) setMulti(true);
  }, [ref, value, oneLine]);
  return multi;
}

/* A course line beside the composer, above the send button it explains
 * (AI Fluent, UAT 12-14 point 23: "Start a new chat first"). Only drawn
 * when a practice passes composerNote; the tool is unchanged otherwise. */
export function ComposerNote({ text }: { text: string }) {
  return (
    <p className="tool-cnote" role="status">
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 7.2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="8" cy="4.9" r="0.9" fill="currentColor" /></svg>
      <span>{text}</span>
    </p>
  );
}

/* Why a send was stopped, drawn right above the composer the learner
 * pressed send in (AI Fluent: "Stopped. That looks like..."), at every
 * width. Announced as an alert, and the text box gets the focus back, on
 * every stop: `n` counts them, so the same line said twice is announced
 * twice. Only drawn when a practice passes one. */
/* Focus the box with the cursor at the end of its text, in view inside
 * the box. */
function cursorToEnd(el: HTMLTextAreaElement) {
  el.focus({ preventScroll: true });
  const end = el.value.length;
  el.setSelectionRange(end, end);
  el.scrollTop = el.scrollHeight;
}

export function ComposerStop({ note, focus }: { note?: StopNote; focus?: RefObject<HTMLTextAreaElement | null> }) {
  const n = note?.n;
  useEffect(() => {
    if (n === undefined) return;
    const el = focus?.current;
    if (!el) return;
    cursorToEnd(el);
  }, [n, focus]);
  if (!note) return null;
  return (
    <p key={note.n} className="tool-cnote" data-tone="stop" role="alert">
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M8 4.4v4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /><circle cx="8" cy="11.2" r="0.9" fill="currentColor" /></svg>
      <span>{note.text}</span>
    </p>
  );
}

/* Whether the tool's own box is phone-narrow (under `px` wide), measured
 * on the client: false on the server and the first render. The real apps
 * hide their side menu at phone widths, and so do these (each tool's rail
 * starts closed when narrow; opened, it lies over the chat). */
export function useNarrow(ref: RefObject<HTMLElement | null>, px = 600): boolean {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => setNarrow(entries[0].contentRect.width < px));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, px]);
  return narrow;
}

/* The rail's open state: the learner's own choice once they make one,
 * until then open on a wide screen and closed on a narrow one. */
export function useRail(narrow: boolean): [boolean, (next: boolean | ((open: boolean) => boolean)) => void] {
  const [pick, setPick] = useState<boolean | null>(null);
  const open = pick ?? !narrow;
  const set = (next: boolean | ((open: boolean) => boolean)) => setPick(typeof next === "function" ? next(open) : next);
  return [open, set];
}
