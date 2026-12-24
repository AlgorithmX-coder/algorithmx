/* A Word window narrower than its page (snapped beside another window):
 * where to scroll the page across so the whole width of the text shows,
 * the page's margins cut rather than the ends of its lines. Pure. */

/** The scroll position (left) that shows the text column, centred when it
 *  fits; its left edge first when it does not. `textLeft` and `textW` are in
 *  the canvas's own scroll coordinates; `max` is the furthest it scrolls. */
export function textScroll(textLeft: number, textW: number, view: number, max: number): number {
  if (max <= 0) return 0;
  const x = textW >= view ? textLeft : textLeft - (view - textW) / 2;
  return Math.max(0, Math.min(max, Math.round(x)));
}
