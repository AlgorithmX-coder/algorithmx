/* Small tidy-ups for the short label text course shells print from lesson data:
 * header lines, finish headlines, "next" buttons. Display only. Never run spoken
 * lines through these: narration clips are looked up by the exact text. */

/** Opening words that name what follows them, so they take a colon. */
const LEADING_LABEL = /^(NEXT MODULE|CASE|[A-Z ]+ COMPLETE)$/;

/** Joins the parts of a dotted label the way a person would write them:
 *  "VAULT \u00b7 GENERATE" becomes "VAULT, GENERATE" and
 *  "NEXT MODULE \u00b7 Injection" becomes "NEXT MODULE: Injection". */
export function plainLabel(text: string): string {
  const [first, ...rest] = text.split(" \u00b7 ");
  if (rest.length === 0) return text;
  return first + (LEADING_LABEL.test(first) ? ": " : ", ") + rest.join(", ");
}

/** Drops one full stop from the end of a headline. "...", "?" and "!" stay. */
export function headlineText(text: string): string {
  return text.replace(/(^|[^.])\.$/, "$1");
}
