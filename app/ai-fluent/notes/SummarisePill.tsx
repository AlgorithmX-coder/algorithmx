"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { pickSelection, pillPlace, type Box } from "./summarise";
import "./notes.css";

/* The floating "Summarise to notes" pill (Cyber Awareness Learn screens).
 * It appears by a selection of lesson text inside `root` (12 characters or
 * more), above it and kept on screen, and goes when the selection clears.
 * Mouse, keyboard and touch selections all surface it: mouseup, keyup and
 * touchend look at once, and selectionchange (debounced) catches the rest,
 * such as a phone's selection handles. It never takes focus. */

const EDITABLE = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";

/* The selection's text and where it is, or null when it offers nothing. */
function readSelection(root: HTMLElement | null): { text: string; rect: Box } | null {
  if (!root) return null;
  const sel = typeof window !== "undefined" ? window.getSelection() : null;
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0);
  const inside = root.contains(range.commonAncestorContainer) && !!sel.anchorNode && root.contains(sel.anchorNode) && !!sel.focusNode && root.contains(sel.focusNode);
  const editable = inside && Array.from(root.querySelectorAll(EDITABLE)).some((el) => range.intersectsNode(el));
  const text = pickSelection({ text: sel.toString(), inside, editable });
  if (!text) return null;
  const r = range.getBoundingClientRect();
  if (!r || (r.width === 0 && r.height === 0)) return null;
  return { text, rect: { left: r.left, top: r.top, width: r.width, bottom: r.bottom } };
}

export default function SummarisePill({ root, hidden, onSummarise }: { root: RefObject<HTMLElement | null>; hidden: boolean; onSummarise: (text: string) => void }) {
  const [sel, setSel] = useState<{ text: string; rect: Box } | null>(null);
  const [size, setSize] = useState({ width: 180, height: 38 });
  const [view, setView] = useState({ width: 1366, height: 768 });
  const pillRef = useRef<HTMLButtonElement>(null);

  const update = useCallback(() => {
    setSel(readSelection(root.current));
    setView({ width: window.innerWidth, height: window.innerHeight });
  }, [root]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const soon = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(update, 0);
    };
    const later = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(update, 220);
    };
    document.addEventListener("mouseup", soon);
    document.addEventListener("keyup", soon);
    document.addEventListener("touchend", soon);
    document.addEventListener("selectionchange", later);
    window.addEventListener("scroll", soon, { capture: true, passive: true });
    window.addEventListener("resize", soon);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener("mouseup", soon);
      document.removeEventListener("keyup", soon);
      document.removeEventListener("touchend", soon);
      document.removeEventListener("selectionchange", later);
      window.removeEventListener("scroll", soon, { capture: true });
      window.removeEventListener("resize", soon);
    };
  }, [update]);

  /* the pill's own size, so it is kept on screen exactly */
  useLayoutEffect(() => {
    const el = pillRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    if (width && height && (Math.abs(width - size.width) > 0.5 || Math.abs(height - size.height) > 0.5)) setSize({ width, height });
  }, [sel, hidden, size.width, size.height]);

  if (!sel || hidden) return null;
  const at = pillPlace(sel.rect, view, size);
  return (
    <div className="fn-sum-at" data-below={at.below ? "true" : "false"} style={{ left: at.x, top: at.y }}>
      <button
        ref={pillRef}
        type="button"
        className="fn-sum-pill"
        /* keep the selection: pressing the pill must not clear it first */
        onMouseDown={(e) => e.preventDefault()}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => {
          const text = sel.text;
          setSel(null);
          try {
            window.getSelection()?.removeAllRanges();
          } catch {
            /* nothing to clear */
          }
          onSummarise(text);
        }}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9z" />
          <path d="M18.5 15.5l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" />
        </svg>
        Summarise to notes
      </button>
    </div>
  );
}
