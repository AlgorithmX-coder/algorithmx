/* The module label a learner sees in the player. Edition 1 (modules 1 to
 * 9) says "Module n". A library module (101 and up) never shows its number:
 * it shows its place in the learner's own course map ("Module 3"), or
 * nothing (title only) when the map does not hold it. */
export function libraryModuleLabel(n: number, courseMap: { n: number }[]): string | null {
  if (n < 100) return `Module ${n}`;
  const at = courseMap.findIndex((m) => m.n === n);
  return at >= 0 ? `Module ${at + 1}` : null;
}
