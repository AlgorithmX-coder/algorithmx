import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";

/* Outlook's submenus (the More actions menu's Report): where the flyout
 * goes beside its row, so it is always whole and on top. It is drawn
 * position: fixed, so the reading pane's scroll box cannot clip it, and
 * kept inside the Outlook window. */

export type Box = { left: number; top: number; right: number; bottom: number };

/** Where a flyout of `size` goes beside `row`, in viewport coordinates:
 * to the right if it fits inside `bounds`, else to the left, else dropped
 * under the row (or above it), over the menu. It overlaps the row by a
 * couple of pixels so the pointer never crosses a gap on the way in. */
export function placeFlyout(row: Box, size: { w: number; h: number }, bounds: Box, inset = 4, overlap = 2): { x: number; y: number } {
  const fitsX = (x: number) => x >= bounds.left + inset && x + size.w <= bounds.right - inset;
  const clampY = (y: number) => Math.max(bounds.top + inset, Math.min(y, bounds.bottom - inset - size.h));
  const right = row.right - overlap;
  const left = row.left - size.w + overlap;
  if (fitsX(right)) return { x: right, y: clampY(row.top - 4) };
  if (fitsX(left)) return { x: left, y: clampY(row.top - 4) };
  const x = Math.max(bounds.left + inset, Math.min(row.right - size.w, bounds.right - inset - size.w));
  const below = row.bottom - overlap;
  const y = below + size.h <= bounds.bottom - inset ? below : row.top - size.h + overlap;
  return { x, y: Math.max(bounds.top + inset, y) };
}

const HIDDEN: CSSProperties = { position: "fixed", left: 0, top: 0, right: "auto", visibility: "hidden" };

/** Refs for the row and its flyout, and the flyout's style: placed by
 * placeFlyout once it opens, inside the nearest Outlook window (.ibo), and
 * again on resize or scroll. */
export function useFlyout(open: boolean) {
  const row = useRef<HTMLSpanElement>(null);
  const fly = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>(HIDDEN);
  useLayoutEffect(() => {
    if (!open) return;
    let first = true;
    const place = () => {
      const r = row.current;
      const f = fly.current;
      if (!r || !f) return;
      const win = r.closest(".ibo") ?? document.documentElement;
      /* where left: 0, top: 0 really lands: a fixed box is placed from its
       * containing block, which need not be the viewport. The opening
       * animation's nudge is left out of the first measure. */
      const anim = f.style.animation;
      if (first) f.style.animation = "none";
      const o = f.getBoundingClientRect();
      if (first) f.style.animation = anim;
      first = false;
      const ox = o.left - (parseFloat(f.style.left) || 0);
      const oy = o.top - (parseFloat(f.style.top) || 0);
      const { x, y } = placeFlyout(r.getBoundingClientRect(), { w: o.width, h: o.height }, win.getBoundingClientRect());
      setStyle({ position: "fixed", left: Math.round(x - ox), top: Math.round(y - oy), right: "auto", visibility: "visible" });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);
  return { row, fly, style };
}
