/* Where a form's calendar or drop-down list opens, as in Word: under the
 * box, unless there is not room for it there and there is more room above.
 * All in screen pixels: the box's top and bottom, the list's height, and
 * the top and bottom of the page area that shows it. */
export function opensAbove(p: { boxTop: number; boxBottom: number; h: number; viewTop: number; viewBottom: number }): boolean {
  const below = p.viewBottom - p.boxBottom;
  const above = p.boxTop - p.viewTop;
  if (below >= p.h) return false;
  return above >= p.h || above > below;
}
