/* The player's own small lines, built from a module's titles and terms. Pure,
 * so they are tested on every extension (wording.test.ts). */

/** "Next: Which backup? It opens when this one is done." A title that already
 *  ends in a question or exclamation mark never gets a full stop after it. */
export function nextPartLine(title: string): string {
  const t = title.trim();
  return `Next: ${t}${/[?!.]$/.test(t) ? "" : "."} It opens when this one is done.`;
}

/** The check button on a line-by-line part, naming what is being read
 *  ("CHECK THE CODE"). `source` is the part's own LogTerms word for it. */
export function checkLineLabel(source: string | undefined): string {
  return `CHECK ${(source ?? "the log").toUpperCase()} →`;
}
