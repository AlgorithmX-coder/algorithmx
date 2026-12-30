/* The small line over a heading, as a learner reads it. The manifests and
 * the practices write their eyebrows with a middle dot ("Learn · your key
 * card", "Module 9 of 9 · about 22 minutes"); no dot is ever printed (owner,
 * 2026-12-30). The words stay as written in the manifest, because editing a
 * manifest restarts a learner part way through that module: the join is
 * made here, when the line is drawn.
 *
 *   Learn · your key card               Learn: your key card
 *   Practise · step 1 of 4 · the ask    Practise: step 1 of 4, the ask
 *   Step 1 of 3 · Ask for a summary     Step 1 of 3: Ask for a summary
 *   Module 9 of 9 · about 22 minutes    Module 9 of 9, about 22 minutes
 *
 * A label that names what follows takes a colon, unless the line has one
 * already; everything else takes a comma. For eyebrows, card tags and "where
 * you are" lines only, never for body text. */

const NAMES_WHAT_FOLLOWS = /^(learn|practise|step \d+ of \d+)$/i;

export function eyebrowText(raw: string): string {
  const [first, ...rest] = raw.split("·").map((s) => s.trim()).filter(Boolean);
  if (!rest.length) return raw.includes("·") ? first ?? "" : raw;
  const tail = rest.join(", ");
  return `${first}${NAMES_WHAT_FOLLOWS.test(first) && !/:\s/.test(tail) ? ":" : ","} ${tail}`;
}
