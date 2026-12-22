"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import "../../cleared-m2/documents.css";
import "./pdf.css";

/* Edge's PDF viewer, grown from the approved tab in cleared-m2/Documents.tsx
 * (same toolbar, same page sheet), with a real text layer: every word on the
 * page is real text that can be selected, copied and found, exactly as in
 * Edge. Two marks in the text model what a careless document hides:
 *
 *   [[words]]  a black box drawn on top of the words. The words are still
 *              there: selecting across the box highlights it, copying gives
 *              the words, and Find counts them.
 *   {{words}}  words in white on the white page. Invisible until selected,
 *              when they show on the selection highlight.
 *
 * Content is props only; the viewer knows nothing about any course. */

export type PdfBlock =
  | { t: "letterhead"; name: string; lines?: string[]; align?: "left" | "right"; /** A logo image (a URL or data URL) above the name. */ logo?: string }
  | { t: "title"; text: string }
  | { t: "h"; text: string }
  | { t: "p"; text: string; align?: "left" | "right" | "center" }
  | { t: "small"; text: string }
  | { t: "kv"; rows: [string, string][] }
  | { t: "table"; head: string[]; rows: string[][]; foot?: string[]; num?: number[] }
  | { t: "sign"; name: string; role?: string }
  | { t: "gap"; size?: number }
  | { t: "rule" };

export type PdfPage = { blocks: PdfBlock[]; footer?: string; font?: "sans" | "serif" };

export type PdfViewerProps = {
  fileName: string;
  pages: PdfPage[];
  /** Fired when text is copied from the page (Ctrl+C or the menu). */
  onCopy?: (text: string, coveredText: string[]) => void;
  /** Fired as the selection changes inside the document. */
  onSelectionChange?: (text: string, touchesCovered: boolean) => void;
  /** Open with the Find box showing this query (for reviews and lessons). */
  initialFind?: string;
};

type Seg = { text: string; kind: "plain" | "red" | "hid" };

export function parseMarks(s: string): Seg[] {
  const out: Seg[] = [];
  const re = /\[\[([\s\S]*?)\]\]|\{\{([\s\S]*?)\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), kind: "plain" });
    out.push(m[1] !== undefined ? { text: m[1], kind: "red" } : { text: m[2] ?? "", kind: "hid" });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ text: s.slice(last), kind: "plain" });
  return out;
}

/** The plain text a copy would give: marks removed, words kept. */
export function plainText(s: string): string {
  return parseMarks(s).map((x) => x.text).join("");
}

/** Count case-insensitive matches of q across every block's text. */
export function countMatches(pages: PdfPage[], q: string): number {
  if (!q) return 0;
  const needle = q.toLowerCase();
  let n = 0;
  for (const p of pages) for (const t of [...blockTexts(p.blocks), p.footer ?? ""]) {
    for (const seg of parseMarks(t)) {
      const hay = seg.text.toLowerCase();
      let i = hay.indexOf(needle);
      while (i !== -1) { n++; i = hay.indexOf(needle, i + needle.length); }
    }
  }
  return n;
}

function blockTexts(blocks: PdfBlock[]): string[] {
  const out: string[] = [];
  for (const b of blocks) {
    switch (b.t) {
      case "letterhead": out.push(b.name, ...(b.lines ?? [])); break;
      case "title": case "h": case "p": case "small": out.push(b.text); break;
      case "kv": for (const [k, v] of b.rows) out.push(k, v); break;
      case "table": out.push(...b.head); for (const r of b.rows) out.push(...r); if (b.foot) out.push(...b.foot); break;
      case "sign": out.push(b.name); if (b.role) out.push(b.role); break;
      default: break;
    }
  }
  return out;
}

function I({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

const IC = {
  menu: "M3.5 5.5h13M3.5 10h13M3.5 14.5h13",
  search: "M8.8 3.5a5.3 5.3 0 1 1 0 10.6 5.3 5.3 0 0 1 0-10.6zM12.6 12.6l3.9 3.9",
  minus: "M5 10h10",
  plus: "M10 5v10M5 10h10",
  fit: "M4 7.5V4h3.5M16 7.5V4h-3.5M4 12.5V16h3.5M16 12.5V16h-3.5",
  rotate: "M15.5 10a5.5 5.5 0 1 1-1.6-3.9M15.5 3.5v3h-3",
  draw: "M4 16l1-3.5L13.5 4a1.4 1.4 0 0 1 2 2L7 14.5 4 16z",
  highlight: "M6 13l5.5-8.5 3 2L9 15H6v-2zM4 17h12",
  erase: "M7 16h9M4.5 12.5l6-6 4 4-5 5H7.2l-2.7-3z",
  read: "M3.5 5h5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0-1.5-1.5h-5V5zM16.5 5h-5A1.5 1.5 0 0 0 10 6.5V16a1.5 1.5 0 0 1 1.5-1.5h5V5z",
  save: "M4 4h9.5L16 6.5V16H4V4zM7 4v4h6V4M6.5 16v-5h7v5",
  print: "M6 8V3.5h8V8M6 14H4V8.5h12V14h-2M6 11.5h8V17H6z",
  more: "M5 10h.01M10 10h.01M15 10h.01",
  up: "M5.5 12.5L10 8l4.5 4.5",
  down: "M5.5 7.5L10 12l4.5-4.5",
  close: "M5.5 5.5l9 9M14.5 5.5l-9 9",
};

const ZOOMS = [0.75, 0.9, 1, 1.1, 1.25, 1.5];

export default function PdfViewer({ fileName, pages, onCopy, onSelectionChange, initialFind }: PdfViewerProps) {
  const [zoom, setZoom] = useState(2);
  const [findOpen, setFindOpen] = useState(initialFind !== undefined);
  const [query, setQuery] = useState(initialFind ?? "");
  const [cur, setCur] = useState(0);
  const [pageNo, setPageNo] = useState(1);
  const scroller = useRef<HTMLDivElement>(null);
  const docRef = useRef<HTMLDivElement>(null);
  const findInput = useRef<HTMLInputElement>(null);
  const total = useMemo(() => countMatches(pages, query.trim()), [pages, query]);

  useEffect(() => { setCur(0); }, [query]);
  useEffect(() => { if (findOpen) findInput.current?.focus({ preventScroll: true }); }, [findOpen]);
  useEffect(() => {
    if (!total) return;
    const el = docRef.current?.querySelector(`[data-hit="${cur}"]`);
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [cur, total, query]);

  useEffect(() => {
    if (!onSelectionChange) return;
    const onSel = () => {
      const sel = window.getSelection();
      const root = docRef.current;
      if (!sel || !root || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (!root.contains(range.commonAncestorContainer)) return;
      const covered = [...root.querySelectorAll(".pdx-red, .pdx-hid")].some((el) => range.intersectsNode(el));
      onSelectionChange(sel.toString(), covered && !sel.isCollapsed);
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [onSelectionChange]);

  const handleCopy = () => {
    const sel = window.getSelection();
    const root = docRef.current;
    if (!sel || !root || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    const covered = [...root.querySelectorAll<HTMLElement>(".pdx-red, .pdx-hid")].filter((el) => range.intersectsNode(el)).map((el) => el.textContent ?? "");
    onCopy?.(sel.toString(), covered);
  };

  const onScroll = () => {
    const sc = scroller.current;
    if (!sc) return;
    const sheets = [...sc.querySelectorAll<HTMLElement>(".pdx-sheet")];
    const mid = sc.scrollTop + sc.clientHeight / 3;
    let n = 1;
    sheets.forEach((s, i) => { if (s.offsetTop <= mid) n = i + 1; });
    setPageNo(n);
  };

  /* Render text with marks and find hits. hit numbers run in document order. */
  let hitNo = 0;
  const needle = query.trim().toLowerCase();
  const rich = (s: string): ReactNode => {
    const segs = parseMarks(s);
    return segs.map((seg, si) => {
      const parts: ReactNode[] = [];
      if (needle) {
        const low = seg.text.toLowerCase();
        let from = 0;
        let i = low.indexOf(needle);
        while (i !== -1) {
          if (i > from) parts.push(seg.text.slice(from, i));
          const n = hitNo++;
          parts.push(<mark key={`h${n}`} className={`pdx-hit ${n === cur ? "cur" : ""}`} data-hit={n}>{seg.text.slice(i, i + needle.length)}</mark>);
          from = i + needle.length;
          i = low.indexOf(needle, from);
        }
        if (from < seg.text.length) parts.push(seg.text.slice(from));
      } else parts.push(seg.text);
      if (seg.kind === "plain") return <span key={si}>{parts}</span>;
      return <span key={si} className={seg.kind === "red" ? "pdx-red" : "pdx-hid"}>{parts}</span>;
    });
  };

  const block = (b: PdfBlock, i: number): ReactNode => {
    switch (b.t) {
      case "letterhead":
        return (
          <header key={i} className="pdx-lh" style={{ textAlign: b.align ?? "left" }}>
            {b.logo && (
              <div className="pdx-lh-mark">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.logo} alt="" />
              </div>
            )}
            <div className="pdx-lh-name">{rich(b.name)}</div>
            {b.lines?.map((l, j) => <div key={j}>{rich(l)}</div>)}
          </header>
        );
      case "title": return <h1 key={i} className="pdx-title">{rich(b.text)}</h1>;
      case "h": return <h2 key={i} className="pdx-h">{rich(b.text)}</h2>;
      case "p": return <p key={i} className="pdx-p" style={b.align ? { textAlign: b.align } : undefined}>{rich(b.text)}</p>;
      case "small": return <p key={i} className="pdx-small">{rich(b.text)}</p>;
      case "kv":
        return (
          <table key={i} className="pdx-kv"><tbody>
            {b.rows.map(([k, v], j) => <tr key={j}><th>{rich(k)}</th><td>{rich(v)}</td></tr>)}
          </tbody></table>
        );
      case "table":
        return (
          <table key={i} className="pdx-tbl">
            <thead><tr>{b.head.map((h, j) => <th key={j} className={b.num?.includes(j) ? "num" : ""}>{rich(h)}</th>)}</tr></thead>
            <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className={b.num?.includes(k) ? "num" : ""}>{rich(c)}</td>)}</tr>)}</tbody>
            {b.foot && <tfoot><tr>{b.foot.map((c, k) => <th key={k} className={b.num?.includes(k) ? "num" : ""}>{rich(c)}</th>)}</tr></tfoot>}
          </table>
        );
      case "sign":
        return (
          <div key={i} className="pdx-sign">
            <div className="pdx-sig" data-sig={plainText(b.name)} aria-hidden />
            <div className="pdx-sign-name">{rich(b.name)}</div>
            {b.role && <div>{rich(b.role)}</div>}
          </div>
        );
      case "gap": return <div key={i} style={{ height: `${b.size ?? 1.6}em` }} />;
      case "rule": return <hr key={i} className="pdx-rule" />;
    }
  };

  const z = ZOOMS[zoom];
  const step = (d: 1 | -1) => total && setCur((c) => (c + d + total) % total);

  return (
    <div className="pdfv pdx" onKeyDown={(e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") { e.preventDefault(); setFindOpen(true); findInput.current?.focus(); }
    }}>
      <div className="pdfv-bar">
        <span className="pdfv-l">
          <button type="button" className="pdfv-ib" aria-label="Table of contents"><I d={IC.menu} /></button>
          <span className="pdfv-page"><input readOnly value={pageNo} aria-label="Page number" /> of {pages.length}</span>
          <span className="pdfv-sep" />
          <button type="button" className="pdfv-ib" aria-label="Zoom out" onClick={() => setZoom((v) => Math.max(0, v - 1))}><I d={IC.minus} /></button>
          <button type="button" className="pdfv-ib" aria-label="Zoom in" onClick={() => setZoom((v) => Math.min(ZOOMS.length - 1, v + 1))}><I d={IC.plus} /></button>
          <span className="pdfv-sep pdx-wide" />
          <button type="button" className="pdfv-ib pdx-wide" aria-label="Page fit" onClick={() => setZoom(2)}><I d={IC.fit} /></button>
          <button type="button" className="pdfv-ib pdx-wide" aria-label="Rotate"><I d={IC.rotate} /></button>
        </span>
        <span className="pdfv-c">
          <button type="button" className="pdfv-tool" aria-label="Read aloud"><I d={IC.read} />Read aloud</button>
          <span className="pdfv-sep" />
          <button type="button" className="pdfv-ib" aria-label="Draw"><I d={IC.draw} /></button>
          <button type="button" className="pdfv-ib" aria-label="Highlight"><I d={IC.highlight} /></button>
          <button type="button" className="pdfv-ib" aria-label="Erase"><I d={IC.erase} /></button>
        </span>
        <span className="pdfv-r">
          <button type="button" className={`pdfv-ib ${findOpen ? "pdx-on" : ""}`} aria-label="Find" onClick={() => setFindOpen((v) => !v)}><I d={IC.search} /></button>
          <button type="button" className="pdfv-ib pdx-wide" aria-label="Print"><I d={IC.print} /></button>
          <button type="button" className="pdfv-ib pdx-wide" aria-label="Save"><I d={IC.save} /></button>
          <button type="button" className="pdfv-ib" aria-label="More options"><I d={IC.more} /></button>
        </span>
      </div>
      {findOpen && (
        <div className="pdx-find" role="search">
          <input
            ref={findInput}
            value={query}
            placeholder="Find in document"
            aria-label="Find in document"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") step(e.shiftKey ? -1 : 1);
              if (e.key === "Escape") { setFindOpen(false); setQuery(""); }
            }}
          />
          <span className="pdx-count">{query.trim() ? (total ? `${cur + 1}/${total}` : "0/0") : ""}</span>
          <span className="pdx-fsep" />
          <button type="button" className="pdfv-ib" aria-label="Previous result" disabled={!total} onClick={() => step(-1)}><I d={IC.up} /></button>
          <button type="button" className="pdfv-ib" aria-label="Next result" disabled={!total} onClick={() => step(1)}><I d={IC.down} /></button>
          <button type="button" className="pdfv-ib" aria-label="Close find bar" onClick={() => { setFindOpen(false); setQuery(""); }}><I d={IC.close} /></button>
        </div>
      )}
      <div className="pdfv-scroll pdx-scroll" ref={scroller} onScroll={onScroll} onCopy={handleCopy}>
        <div ref={docRef} className="pdx-doc" aria-label={fileName} style={{ ["--pdx-z" as string]: z }}>
          {pages.map((p, i) => (
            <article key={i} className={`pdx-sheet ${p.font === "serif" ? "serif" : ""}`} aria-label={`Page ${i + 1}`}>
              {p.blocks.map(block)}
              {p.footer && <footer className="pdx-foot">{rich(p.footer)}</footer>}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
