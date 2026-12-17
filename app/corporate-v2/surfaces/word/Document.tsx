"use client";

/* The document canvas: A4 pages (210 x 297 mm at 96 dpi, 2.54 cm margins,
 * Word's UK default) on the grey canvas, scrolling. Paragraphs are laid out
 * once in a hidden column, measured, and dealt onto pages, so "Page 2 of 3"
 * means what it says. Styles are Word's Normal template (Office 2023+
 * theme): Aptos 12 pt body, 1.15 lines, 8 pt after; headings in Aptos
 * Display, dark teal #0F4761.
 *
 * Looking closer works as in Word: drag to select text (onSelectText), click
 * a paragraph (onBlockClick). With `pick` on, hovering a sentence or a
 * paragraph shades it in Word's selection grey and a click picks it. */

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { paginate, plain, splitSentences } from "./doc";
import type { WordBlock, WordPick, WordSurfaceProps } from "./types";

export const PAGE_W = 794;
export const PAGE_H = 1123;
export const MARGIN = 96;
const USABLE = PAGE_H - MARGIN * 2;
const NBSP = String.fromCharCode(160);

/** **bold** runs inside a piece of text. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") && p.endsWith("**") && p.length > 4 ? <strong key={i}>{p.slice(2, -2)}</strong> : <Fragment key={i}>{p}</Fragment>,
      )}
    </>
  );
}

/** The number each "number" paragraph shows: 1, 2, 3, restarting after
 * anything that is not a numbered paragraph. And which list paragraphs are
 * the last of their list (they carry the space after). */
function listInfo(blocks: WordBlock[]) {
  const num: Record<string, number> = {};
  const last: Record<string, boolean> = {};
  let n = 0;
  blocks.forEach((b, i) => {
    const s = b.style ?? "normal";
    if (s === "number") num[b.id] = ++n;
    else n = 0;
    if (s === "bullet" || s === "number") last[b.id] = (blocks[i + 1]?.style ?? "normal") !== s;
  });
  return { num, last };
}

type DocProps = Pick<WordSurfaceProps, "blocks" | "pick" | "picked" | "onPick" | "onSelectText" | "onBlockClick" | "highlight"> & {
  zoom: number;
  /** Mobile View: each page's text reflowed to the width at full size
   * (word.css, data-reflow). Pages are still dealt as A4, so "Page 2 of 3"
   * means the same. */
  reflow?: boolean;
  canvasRef: RefObject<HTMLDivElement | null>;
  /** A paragraph to bring into view and show selected (a citation). */
  cited: string | null;
  onCitedClear: () => void;
  onPages: (count: number) => void;
  onPageInView: (index: number) => void;
  /** Drawn over the top of the first page (Draft with Copilot). */
  overlay?: ReactNode;
};

export function WordDocument(p: DocProps) {
  const { blocks, zoom, canvasRef } = p;
  const measure = useRef<HTMLDivElement>(null);
  const [pageOf, setPageOf] = useState<number[]>([]);
  const info = useMemo(() => listInfo(blocks), [blocks]);

  /* Lay the paragraphs out in one column, measure, deal onto pages. */
  const relayout = useCallback(() => {
    const el = measure.current;
    if (!el) return;
    const kids = Array.from(el.children) as HTMLElement[];
    const spans = kids.map((k) => ({ top: k.offsetTop, bottom: k.offsetTop + k.offsetHeight }));
    const next = paginate(spans, USABLE);
    setPageOf((prev) => (prev.length === next.length && prev.every((v, i) => v === next[i]) ? prev : next));
  }, []);
  useLayoutEffect(relayout, [blocks, relayout]);
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => live && relayout());
    return () => {
      live = false;
    };
  }, [relayout]);

  const pages = useMemo(() => {
    const out: WordBlock[][] = [[]];
    blocks.forEach((b, i) => {
      const pg = pageOf.length === blocks.length ? pageOf[i] : 0;
      while (out.length <= pg) out.push([]);
      out[pg].push(b);
    });
    return out;
  }, [blocks, pageOf]);

  useEffect(() => p.onPages(pages.length), [pages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The page at the top of the view, for "Page n of N". */
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const on = () => {
      const boxes = Array.from(c.querySelectorAll<HTMLElement>(".wdx-pagebox"));
      const mid = c.scrollTop + c.clientHeight * 0.33;
      let idx = 0;
      boxes.forEach((b, i) => {
        if (b.offsetTop <= mid) idx = i;
      });
      p.onPageInView(idx);
    };
    on();
    c.addEventListener("scroll", on, { passive: true });
    return () => c.removeEventListener("scroll", on);
  }, [canvasRef, pages.length]); // eslint-disable-line react-hooks/exhaustive-deps

  /* A citation: scroll its paragraph to the middle of the view. */
  useEffect(() => {
    if (!p.cited) return;
    const c = canvasRef.current;
    const el = c?.querySelector<HTMLElement>(`.wdx-pages [data-block="${CSS.escape(p.cited)}"]`);
    if (!c || !el) return;
    const cb = c.getBoundingClientRect();
    const eb = el.getBoundingClientRect();
    c.scrollTo({ top: c.scrollTop + eb.top - cb.top - c.clientHeight / 2 + eb.height / 2, behavior: "smooth" });
  }, [p.cited, canvasRef]);

  const selectionUp = () => {
    const sel = window.getSelection();
    const root = canvasRef.current;
    if (!sel || sel.isCollapsed || !root) return;
    const text = sel.toString();
    if (!text.trim()) return;
    const ids = Array.from(root.querySelectorAll<HTMLElement>(".wdx-pages [data-block]"))
      .filter((el) => sel.containsNode(el, true))
      .map((el) => el.dataset.block!)
      .filter(Boolean);
    if (ids.length) p.onSelectText?.(text, ids);
  };

  const hl = new Set(p.highlight ?? []);
  if (p.cited) hl.add(p.cited);

  const block = (b: WordBlock, live: boolean) => {
    const s = b.style ?? "normal";
    const list = s === "bullet" || s === "number";
    const isPicked = live && p.picked?.blockId === b.id;
    const selAll = live && (hl.has(b.id) || (isPicked && p.picked?.sentence === undefined && p.pick === "paragraph"));
    let body: ReactNode;
    if (live && p.pick === "sentence") {
      const parts = splitSentences(b.text);
      body = parts.map((t, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span
            className="wdx-sent"
            data-sel={(isPicked && p.picked?.sentence === i) || selAll || undefined}
            onClick={(e) => {
              e.stopPropagation();
              p.onCitedClear();
              p.onPick?.({ blockId: b.id, sentence: i, text: plain(t) });
            }}
          >
            <Inline text={t} />
          </span>
        </Fragment>
      ));
    } else {
      body = (
        <span className="wdx-run" data-sel={selAll || undefined}>
          <Inline text={b.text} />
        </span>
      );
    }
    return (
      <div
        key={b.id}
        className="wdx-p"
        data-s={s}
        data-last={(list && info.last[b.id]) || undefined}
        data-block={live ? b.id : undefined}
        onClick={
          live
            ? () => {
                const sel = window.getSelection();
                if (sel && !sel.isCollapsed) return;
                if (p.pick === "paragraph") p.onPick?.({ blockId: b.id, text: plain(b.text) });
                p.onCitedClear();
                p.onBlockClick?.(b.id);
              }
            : undefined
        }
      >
        {list && <span className="wdx-mark">{s === "bullet" ? "•" : `${info.num[b.id]}.`}</span>}
        {b.text ? body : NBSP}
      </div>
    );
  };

  return (
    <>
      <div className="wdx-measure-wrap" aria-hidden="true">
        <div className="wdx-measure wdx-text" ref={measure}>
          {blocks.map((b) => block(b, false))}
        </div>
      </div>
      <div className="wdx-pages" data-pick={p.pick || undefined} onMouseUp={selectionUp}>
        {pages.map((pg, i) => (
          <div key={i} className="wdx-pagebox" style={p.reflow ? undefined : { width: PAGE_W * zoom, height: PAGE_H * zoom }}>
            <div className="wdx-page" style={p.reflow ? undefined : { zoom }}>
              <i className="wdx-crop" data-c="tl" />
              <i className="wdx-crop" data-c="tr" />
              <div className="wdx-text">{pg.map((b) => block(b, true))}</div>
            </div>
            {i === 0 && p.overlay}
          </div>
        ))}
      </div>
    </>
  );
}
