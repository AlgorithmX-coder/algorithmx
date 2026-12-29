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

/** A piece box's padding and border, in characters of the tag font. */
export const PIECE_PAD_CHARS = 2.5;

/** Column weights for a tag's pieces on a narrow screen: each column gets room
 *  in proportion to what its longest run needs (the run plus the box's
 *  padding), so an address keeps its runs whole instead of being squeezed
 *  into an equal third, and when a tag is too long for the row every piece
 *  shrinks by about the same amount instead of one shrinking alone. */
export function tagColumnWeights(rows: string[][]): number[] {
  const cols = Math.max(0, ...rows.map((r) => r.length));
  return Array.from({ length: cols }, (_, i) => Math.max(4, ...rows.map((r) => longestRun(r[i] ?? ""))) + PIECE_PAD_CHARS);
}
