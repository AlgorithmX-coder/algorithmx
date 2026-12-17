/* The Word surface's pure logic: sentences, the word count, pages. */

import type { WordBlock } from "./types";

/** The text without its **bold** marks. */
export function plain(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, "$1");
}

/** Sentences as a reader sees them: a full stop, question or exclamation
 * mark (and any closing quote or bracket) followed by a space and a capital,
 * a digit, a pound sign or an opening quote. "£82,870", "INV-3107" and
 * "e.g. this" stay whole. The pieces keep their own text exactly, so joining
 * them with single spaces gives the paragraph back. */
export function splitSentences(text: string): string[] {
  const t = text.trim();
  if (!t) return [];
  const out: string[] = [];
  const re = /([.!?]["')\]]*)\s+(?=[A-Z0-9£"'(])/g;
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(t))) {
    const end = m.index + m[1].length;
    const piece = t.slice(start, end);
    /* "e.g." and "i.e." are not the end of a sentence */
    if (/\b(e\.g|i\.e|Mr|Mrs|Ms|Dr)\.$/.test(piece)) continue;
    out.push(piece);
    start = re.lastIndex;
  }
  out.push(t.slice(start));
  return out.filter((s) => s.length > 0);
}

/** Word's count: runs of non-space characters, bold marks ignored. */
export function wordCount(blocks: WordBlock[]): number {
  return blocks.reduce((n, b) => n + (plain(b.text).match(/\S+/g)?.length ?? 0), 0);
}

/** "1,234" as Word's status bar writes it. */
export function countLabel(n: number): string {
  return `${n.toLocaleString("en-GB")} ${n === 1 ? "word" : "words"}`;
}

/** Which page each paragraph falls on. `spans` are the paragraphs' tops and
 * bottoms in one continuous column (margins included); `usable` is the
 * height between a page's top and bottom margins. A paragraph that would
 * run past the bottom starts the next page, unless it is first on its page
 * (then it simply runs on: Word would split it, we keep it whole). */
export function paginate(spans: { top: number; bottom: number }[], usable: number): number[] {
  const pages: number[] = [];
  let page = 0;
  let pageTop = spans[0]?.top ?? 0;
  let first = true;
  for (const s of spans) {
    if (!first && s.bottom - pageTop > usable) {
      page += 1;
      pageTop = s.top;
      first = true;
    }
    pages.push(page);
    first = false;
  }
  return pages;
}

/** Under this canvas width a fitted A4 page would put 12 pt body text at
 * 11px or less (about 7px on a phone). Word on a phone shows Mobile View there instead: the text reflowed
 * to the width, at full size. */
export const REFLOW_BELOW = 600;

/** Whether the document shows reflowed (Mobile View) rather than as pages:
 * only when it is fitted to the window, and only once the canvas has been
 * measured. A fixed zoom always shows pages. */
export function reflows(canvasW: number, zoom: number | "fit" | undefined): boolean {
  return (zoom === undefined || zoom === "fit") && canvasW > 0 && canvasW < REFLOW_BELOW;
}

/** The zoom that fits a page `pageW` wide, with `gutter` either side, in a
 * canvas `canvasW` wide: whole per cent, 10% to 100%. */
export function fitZoom(canvasW: number, pageW: number, gutter = 24): number {
  if (canvasW <= 0) return 1;
  const z = Math.floor(((canvasW - gutter * 2) / pageW) * 100) / 100;
  return Math.max(0.1, Math.min(1, z));
}
