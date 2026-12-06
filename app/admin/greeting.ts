/* Names for the staff console: what the overview greets you by, and how a
 * display name is tidied before it is saved. Pure functions, no imports,
 * so both the server action and the tests can use them. */

/* Titles people put in front of a name. The greeting skips them: a
 * stored name of "Miss" alone should not read "Good afternoon, Miss." */
const TITLE = /^(mr|mrs|ms|miss|mx|dr|prof|sir|dame)\.?$/i;

/** The first word of a name once any leading titles are gone, or "there". */
export function firstNameFor(name: string | null | undefined): string {
  const words = (name ?? "").trim().split(/\s+/).filter(Boolean);
  while (words.length > 0 && TITLE.test(words[0])) words.shift();
  return words[0] ?? "there";
}

export const NAME_MAX = 60;

/** A display name made safe to store: control characters gone, runs of
 * space folded to one, ends trimmed. Null when the result is empty or
 * longer than NAME_MAX characters. */
export function cleanDisplayName(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const name = raw
    .replace(/\s+/g, " ")
    .replace(/\p{Cc}/gu, "")
    .replace(/ {2,}/g, " ")
    .trim();
  if (name.length < 1 || name.length > NAME_MAX) return null;
  return name;
}
