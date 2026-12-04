"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import type { ToolMessage } from "./types";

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

/* The composer grows with its text up to a cap, then scrolls. */
export function useAutoGrow(ref: RefObject<HTMLTextAreaElement | null>, value: string, max: number) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(max, el.scrollHeight)}px`;
    el.style.overflowY = el.scrollHeight > max ? "auto" : "hidden";
  }, [ref, value, max]);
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
