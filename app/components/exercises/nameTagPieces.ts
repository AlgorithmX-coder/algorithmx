/* How a name tag piece may wrap on a narrow screen (Name Tag Check, tag skin).
 *
 * A piece like "office@puddlehill" must never break mid-word: on a phone the
 * old wrap read "office / @pebbl / ebay", which showed a real company's name
 * that was never on the tag, and a dash the copycat added could land at the end
 * of a line and look like ordinary hyphenation, hiding the very swap the game
 * teaches. So a piece breaks only at a space, after "@", or after a dot that is
 * not its first character; everything between is one unbreakable run. */

/** The words of a piece (split at spaces), each as its unbreakable runs. */
export function tagPieceWords(text: string): string[][] {
  return text
    .split(" ")
    .filter(Boolean)
    .map((w) => w.split(/(?<=@)|(?<=.\.)(?=.)/).filter(Boolean));
}

/** The longest run in a piece, in characters (the tag font is monospace). */
export function longestRun(text: string): number {
  return Math.max(0, ...tagPieceWords(text).flat().map((r) => r.length));
}

/** Column weights for a tag's pieces on a narrow screen: each column gets room
 *  in proportion to the longest run any row shows in it, so an address keeps
 *  its runs whole instead of being squeezed into an equal third. */
export function tagColumnWeights(rows: string[][]): number[] {
  const cols = Math.max(0, ...rows.map((r) => r.length));
  return Array.from({ length: cols }, (_, i) => Math.max(4, ...rows.map((r) => longestRun(r[i] ?? ""))));
}
