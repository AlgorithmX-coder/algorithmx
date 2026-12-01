"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { GlossaryEntry } from "./types";

/* Glossary popovers (spec section 5): a dotted-underline word that opens a
 * plain definition and a real example on hover, focus or tap. The popover is
 * drawn in a portal on <body> with fixed positioning, so no card, collapsing
 * block or scrolled frame can ever clip it. It opens above the word, or below
 * when there is no room above, and stays inside the screen sideways. */

const POP_W = 320;

function Term({ entry, children }: { entry: GlossaryEntry; children: ReactNode }) {
  const ref = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean; arrow: number } | null>(null);
  const pop = useRef<HTMLSpanElement>(null);

  const place = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const w = Math.min(POP_W, vw - 24);
    const left = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2));
    const h = pop.current?.offsetHeight ?? 160;
    const below = r.top < h + 24;
    setPos({ left, top: below ? r.bottom + 10 : r.top - 10 - h, below, arrow: Math.max(14, Math.min(w - 14, r.left + r.width / 2 - left)) });
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e.type === "pointerdown" && (ref.current?.contains(e.target as Node) || pop.current?.contains(e.target as Node))) return;
      setOpen(false);
    };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <>
      <button
        ref={ref}
        type="button"
        className="dr2-term"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </button>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <span ref={pop} role="tooltip" className="dr2-pop" data-below={pos?.below ? "" : undefined} style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999, width: Math.min(POP_W, typeof window === "undefined" ? POP_W : window.innerWidth - 24) }}>
            <span className="dr2-pop-term">{entry.term}</span>
            <span className="dr2-pop-def">{entry.definition}</span>
            <span className="dr2-pop-ex">
              <span className="dr2-pop-exlabel">For example</span>
              {entry.example}
            </span>
            <span aria-hidden className="dr2-pop-arrow" style={{ left: pos?.arrow ?? 20 }} />
          </span>,
          document.body,
        )}
    </>
  );
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Wrap the first unseen use of each glossary term in `text`. `seen` is
 *  shared across a beat so each term lights up once, not on every mention. */
export function withGlossary(text: string, glossary: GlossaryEntry[], seen: Set<string>, keyPrefix: string): ReactNode {
  if (!glossary.length) return text;
  const sorted = [...glossary].sort((a, b) => b.term.length - a.term.length);
  const re = new RegExp(`\\b(${sorted.map((g) => escapeRe(g.term)).join("|")})(s|es)?\\b`, "gi");
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const key = m[1].toLowerCase();
    const entry = sorted.find((g) => g.term.toLowerCase() === key);
    if (!entry || seen.has(key)) continue;
    seen.add(key);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Term key={`${keyPrefix}-${m.index}`} entry={entry}>
        {m[0]}
      </Term>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.length ? out : text;
}
