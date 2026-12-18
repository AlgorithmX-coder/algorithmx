/* The check for a Quick check "put in order" question: pure, so it is
 * unit-tested. Some steps can honestly be done either way round (check the
 * rows, count the rows): a question lists those places in `free`, and the
 * items there may come in any order among themselves. */

/** The first place the learner's order is wrong (0-based), or -1 when it is right. */
export function orderMistake(items: string[], got: string[], free: number[][] = []): number {
  for (let i = 0; i < items.length; i++) {
    if (got[i] === items[i]) continue;
    const group = free.find((g) => g.includes(i));
    if (group && group.some((j) => items[j] === got[i])) continue;
    return i;
  }
  return -1;
}
