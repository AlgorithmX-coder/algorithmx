/* Where a double-click on the fill handle stops, Excel's way. Pure, so it
 * can be tested without a workbook. */

import type { Range } from "./addr";

/**
 * The last row a double-click on the fill handle fills to, or null when it
 * fills nothing.
 *
 * Like real Excel: it runs down as far as the list in the column beside the
 * selection goes (the left one, or the right one when that runs further),
 * and it never writes over a cell that already holds something in the
 * columns being filled. So a formula in G2 above a Total in G7 fills G3 to
 * G6 and stops, even though the Hours column beside it carries on to its
 * own total in F7.
 */
export function fillDoubleEnd(g: Range, filled: (r: number, c: number) => boolean): number | null {
  const side = (c: number) => {
    if (c < 0 || !filled(g.r1 + 1, c)) return -1;
    let r = g.r1 + 1;
    while (filled(r + 1, c)) r++;
    return r;
  };
  let end = Math.max(side(g.c0 - 1), side(g.c1 + 1));
  for (let r = g.r1 + 1; r <= end; r++) {
    let taken = false;
    for (let c = g.c0; c <= g.c1; c++) if (filled(r, c)) taken = true;
    if (taken) {
      end = r - 1;
      break;
    }
  }
  return end > g.r1 ? end : null;
}
