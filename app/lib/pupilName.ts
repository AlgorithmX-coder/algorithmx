/**
 * A pupil's name: how a teacher types it, and how a child is shown it.
 *
 * WHY A FAMILY NAME AT ALL (owner, 2026-11-27). With first names only, two
 * children called Tom in one class could not be told apart by anybody: not
 * by the teacher reading the class list, not on the printed login cards
 * (which came out identical), and not by the children on the pick list,
 * where the first Tom to sign in claimed whichever account he tapped.
 *
 * So the teacher gives a family name and sees it. A child never does: the
 * pick list and the login cards show a first name, plus the start of the
 * family name (one letter, up to three) only when two children in the class
 * share that first name, and a number when even that is the same. A whole
 * family name is never sent to a child's screen or printed on a card.
 *
 * Pure on purpose, so both rules are tested without a database.
 */

/** Longest first name, and longest family name, a teacher can give. */
export const PUPIL_NAME_MAX = 30;

export type SplitName = { name: string; familyName: string | null };

/**
 * One pupil as typed: "Tom Baker", or "Baker, Tom" as a school system exports
 * it.
 *
 * With no comma it splits at the FIRST run of whitespace, so "Lily van Dyke"
 * keeps "van Dyke" whole, and one word is a first name alone. With one comma
 * it is family name first. A line with more commas is not guessed at (see
 * unclearLines).
 *
 * A comma used to separate pupils, so "Evans, Maya" became two children
 * called Evans and Maya and spent two places (found 2026-11-29).
 */
export function splitPupilName(raw: string): SplitName | null {
  /* Inner runs of spaces collapse, so a stray double space in a register
     does not become part of the name a teacher reads back. */
  const line = raw.replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");
  if (!line) return null;
  const comma = line.indexOf(",");
  if (comma >= 0) {
    const family = line.slice(0, comma).trim();
    const first = line.slice(comma + 1).trim();
    return { name: first, familyName: family };
  }
  const space = line.indexOf(" ");
  if (space < 0) return { name: line, familyName: null };
  return { name: line.slice(0, space), familyName: line.slice(space + 1) };
}

/** The lines of a pasted register. A semicolon ends one too. */
function registerLines(raw: string): string[] {
  return raw.split(/[\r\n;]+/).map((l) => l.trim()).filter((l) => l.replace(/,/g, "").trim() !== "");
}

/** A whole pasted register, one pupil per line. */
export function splitPupilList(raw: string): SplitName[] {
  return registerLines(raw)
    .map(splitPupilName)
    .filter((p): p is SplitName => p !== null);
}

/** Lines with more than one comma: several names, or something else entirely. */
export function unclearLines(raw: string): string[] {
  return registerLines(raw).filter((l) => l.replace(/^[\s,]+|[\s,]+$/g, "").split(",").length > 2);
}

/**
 * Names that are already in the class, or twice in the same paste. Adding a
 * child again spends a second place, so it is asked about first.
 */
export function repeatedNames(
  adding: readonly SplitName[],
  existing: readonly { name: string; familyName?: string | null }[],
): string[] {
  const key = (p: { name: string; familyName?: string | null }) =>
    fullName(p).replace(/\s+/g, " ").toLocaleLowerCase("en-GB");
  const seen = new Set(existing.map(key));
  const out = new Map<string, string>();
  for (const p of adding) {
    if (seen.has(key(p))) out.set(key(p), fullName(p));
    seen.add(key(p));
  }
  return [...out.values()];
}

/**
 * The first part of a pupil that is over the length limit, or null when both
 * fit. Returned as the text itself so the message can name it.
 */
export function tooLongPart(pupils: readonly SplitName[]): { part: "first" | "family"; text: string } | null {
  for (const p of pupils) {
    if (p.name.length > PUPIL_NAME_MAX) return { part: "first", text: p.name };
    if (p.familyName && p.familyName.length > PUPIL_NAME_MAX) return { part: "family", text: p.familyName };
  }
  return null;
}

/** What a teacher reads: the first name and the family name, when there is one. */
export function fullName(p: { name: string; familyName?: string | null }): string {
  return `${p.name} ${p.familyName ?? ""}`.trim();
}

/**
 * What a child sees, per pupil: the full name, as the teacher typed it (owner,
 * 2026-12-03: "it needs to display the full name, not just the first"). This
 * is what the pick list sends and what a printed card carries. It used to be
 * a first name alone, with as little of the family name as told two Toms
 * apart; the privacy page now says full names (app/privacy/page.tsx).
 *
 * Two children with the very same name are numbered, "Ada Okafor (1)" and
 * "Ada Okafor (2)", by who was added first, so a number on a printed card
 * does not change when somebody else joins.
 *
 * Pass the WHOLE class: a sheet of only the new cards must still number the
 * Ada who joined in January apart from the Ada who was already there.
 */
export function shownNames(
  pupils: readonly { id: string; name: string; familyName?: string | null; createdAt?: Date | null }[],
): Map<string, string> {
  const low = (v: string) => v.toLocaleLowerCase("en-GB");
  const labels = new Map<string, string>();
  for (const p of pupils) labels.set(p.id, fullName({ name: p.name.trim(), familyName: p.familyName?.trim() || null }));

  /* Anything still the same gets a number, oldest first. */
  const byLabel = new Map<string, (typeof pupils)[number][]>();
  for (const p of pupils) {
    const key = low(labels.get(p.id)!);
    byLabel.set(key, [...(byLabel.get(key) ?? []), p]);
  }
  for (const same of byLabel.values()) {
    if (same.length < 2) continue;
    [...same]
      .sort((a, b) => (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0) || (a.id < b.id ? -1 : 1))
      .forEach((p, n) => labels.set(p.id, `${labels.get(p.id)} (${n + 1})`));
  }
  return labels;
}
