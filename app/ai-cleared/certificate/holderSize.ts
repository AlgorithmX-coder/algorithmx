/* The holder's name on the on-screen certificate (LightTable): a size step
 * by length, so a long name never reaches the seal beside it. The name's
 * box already stops short of the seal (light-table.css, .holder); this
 * keeps a long name on one line, or two for the longest, at a size that
 * reads as a name. Counted in characters as a person sees them, so an
 * accented letter counts once. */
export type HolderSize = "m" | "l" | "xl";

export function holderSize(name: string): HolderSize | undefined {
  const n = [...name.normalize("NFC").trim()].length;
  if (n <= 20) return undefined;
  if (n <= 28) return "m";
  if (n <= 40) return "l";
  return "xl";
}
