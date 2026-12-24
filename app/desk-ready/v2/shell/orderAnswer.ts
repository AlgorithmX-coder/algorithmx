/* The check for a Quick check "put in order" question: pure, so it is
 * unit-tested. Some steps can honestly be done either way round (check the
 * rows, count the rows): a question lists those places in `free`, and the
 * items there may come in any order among themselves. And where two whole
 * orders are both sensible (the number to ring back before or after the
 * message), the other is listed in `also`. */

/** The first place the learner's order is wrong (0-based), or -1 when it is right. */
export function orderMistake(items: string[], got: string[], free: number[][] = [], also: string[][] = []): number {
  if (also.some((o) => o.length === got.length && o.every((x, i) => got[i] === x))) return -1;
  for (let i = 0; i < items.length; i++) {
    if (got[i] === items[i]) continue;
    const group = free.find((g) => g.includes(i));
    if (group && group.some((j) => items[j] === got[i])) continue;
    return i;
  }
  return -1;
}
