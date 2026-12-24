/* File Explorer's Name column can be made wider, as in Windows: drag the
 * right edge of its header, or double-click that edge to fit the longest
 * name. Pure helpers (widths in design px), used by Explorer.tsx. */

export const NAME_MIN = 120;
export const NAME_MAX = 900;

/** Room a name cell needs around its text: the icon, the gap, the padding. */
export const NAME_CHROME = 18 + 10 + 16 + 8;

const clamp = (w: number) => Math.round(Math.max(NAME_MIN, Math.min(NAME_MAX, w)));

/** The column template with the Name column (its first track) at a set width. */
export function withNameWidth(cols: string, w: number | null): string {
  if (w == null) return cols;
  const m = /^\s*(minmax\([^)]*\)|\S+)/.exec(cols);
  if (!m) return cols;
  return `${clamp(w)}px${cols.slice(m[0].length)}`;
}

/** The width after dragging the edge by dx from a starting width. */
export function dragNameWidth(start: number, dx: number): number {
  return clamp(start + dx);
}

/** The width that shows every name whole, from the widths of the names' text. */
export function fitNameWidth(textWidths: number[]): number {
  return clamp(Math.max(0, ...textWidths) + NAME_CHROME);
}

