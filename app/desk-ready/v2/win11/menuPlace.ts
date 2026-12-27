/* Where a Share box menu goes, in screen (design) pixels. Under its control,
 * left-aligned where it fits inside the box, right-aligned where it would
 * pass the box's right edge, never past the box's sides or the screen's
 * edges; above the control instead when below would run into the taskbar. */

export type Rect = { left: number; right: number; top: number; bottom: number };

export const MENU_EDGE = 8;
export const MENU_GAP = 2;

export function placeMenu(o: { anchor: Rect; box: Pick<Rect, "left" | "right">; w: number; h: number; screenW: number; floor: number }): { left: number; top: number } {
  const { anchor: a, box, w, h, screenW, floor } = o;
  const lo = Math.max(MENU_EDGE, box.left);
  const hi = Math.min(screenW - MENU_EDGE, box.right);
  let left = a.left;
  if (left + w > hi) left = a.right - w;
  left = Math.max(lo, Math.min(left, hi - w));
  const bottom = floor - MENU_EDGE;
  let top = a.bottom + MENU_GAP;
  if (top + h > bottom) top = a.top - MENU_GAP - h;
  if (top < MENU_EDGE) top = Math.max(MENU_EDGE, bottom - h);
  return { left: Math.round(left), top: Math.round(top) };
}
