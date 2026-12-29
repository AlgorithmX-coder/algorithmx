"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * The pack, on the page, at a size that fits.
 *
 * The pack is a finished A4 document (794px pages) served on its own by the
 * document route, so it sits in a frame: its own styles never meet the
 * portal's, and printing the frame prints exactly the pack's pages and none
 * of the portal around it. On a narrow screen the whole frame is scaled down
 * rather than scrolled sideways, and it is as tall as the pack, so there is
 * one scroll on the page, not a box inside a box.
 */

/** The pack's own width: a 794px page with a little room either side. */
const DOC_W = 834;
/** One A4 page and its gap, used before the pack has loaded. */
const PAGE_H = 1151;

export const FRAME_ID = "spk-frame";

/** Prints the pack's own document. Falls back to the pack in a tab of its own. */
export function printPack(src: string) {
  const frame = document.getElementById(FRAME_ID) as HTMLIFrameElement | null;
  try {
    const win = frame?.contentWindow;
    if (!win || !frame?.dataset.ready) throw new Error("not loaded");
    win.focus();
    win.print();
  } catch {
    window.open(src, "_blank", "noopener");
  }
}

export function PrintPackButton({ src, label = "Print the pack" }: { src: string; label?: string }) {
  return (
    <button type="button" className="sp-btn" onClick={() => printPack(src)}>
      {label}
    </button>
  );
}

export default function PackViewer({ src, title, pages }: { src: string; title: string; pages: number }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(pages * PAGE_H + 68);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(1, el.clientWidth / DOC_W));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* Ctrl+P on this page means the pack, not the portal around it. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        printPack(src);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src]);

  const measure = useCallback(() => {
    const f = frame.current;
    const doc = f?.contentDocument;
    if (!f || !doc?.body) return;
    f.dataset.ready = "1";
    /* The body, not the scroll height: that is never less than the frame itself. */
    const read = () => setHeight(Math.ceil(doc.body.getBoundingClientRect().height));
    read();
    /* The pack brings its own web fonts, which can change its height. */
    doc.fonts?.ready.then(read).catch(() => {});
  }, []);

  /* The frame can finish loading before this page is interactive, and then
     its load event has already gone by. */
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.location.href !== "about:blank") measure();
  }, [measure]);

  return (
    <div className="spk-view" ref={box}>
      <div className="spk-fit" style={{ width: DOC_W * scale, height: height * scale }}>
        <iframe
          id={FRAME_ID}
          ref={frame}
          src={src}
          title={title}
          onLoad={measure}
          scrolling="no"
          style={{ width: DOC_W, height, transform: `scale(${scale})` }}
        />
      </div>
    </div>
  );
}
