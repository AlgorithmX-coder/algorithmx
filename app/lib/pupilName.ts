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
 * One pupil as typed: "first name, then family name".
 *
 * Split at the FIRST run of whitespace. The first word is the first name and
 * everything after it is the family name, so "Lily van Dyke" keeps "van
 * Dyke" whole. A one word line has no family name. "Surname, First" is not
 * attempted: commas separate pupils, because that is what a pasted register
 * uses them for.
 */
export function splitPupilName(raw: string): SplitName | null {
  const line = raw.trim();
  if (!line) return null;
  const m = /^(\S+)\s+(.+)$/.exec(line);
  if (!m) return { name: line, familyName: null };
  /* Inner runs of spaces collapse, so a stray double space in a register
     does not become part of the name a teacher reads back. */
  const familyName = m[2].trim().replace(/\s+/g, " ");
  return { name: m[1], familyName: familyName || null };
}

/**
 * A whole pasted register, one pupil per line. Commas and semicolons
 * separate pupils too, exactly as line breaks do.
 */
export function splitPupilList(raw: string): SplitName[] {
  return raw
    .split(/[\n,;]+/)
    .map(splitPupilName)
    .filter((p): p is SplitName => p !== null);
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

/** The most of a family name a child is ever shown, in letters. */
const SHOWN_MAX = 3;

/**
 * What a child sees, per pupil. NEVER a whole family name: this is what an
 * unauthenticated pick list sends and what a printed card carries.
 *
 * The first name, alone, unless at least two pupils in the list share it
 * (case-insensitively). Then each of those with a family name gets the
 * shortest start of it that sets them apart, up to three letters and always
 * at least one short of the whole name: "Tom B" and "Tom R", or "Tom Ba" and
 * "Tom Br". Where that is not enough (two Ada Okafors, or a Li beside a Lin)
 * they fall back to the initial and a number, "Ada O (1)" and "Ada O (2)"
 * (owner, 2026-11-29). Two with no family name are numbered too.
 *
 * Numbers go by who was added first, so a number on a printed card does not
 * change when somebody else joins.
 *
 * Pass the WHOLE class: a sheet of only the new cards must still mark the
 * Tom who joined in January apart from the Tom who was already there.
 */
export function shownNames(
  pupils: readonly { id: string; name: string; familyName?: string | null; createdAt?: Date | null }[],
): Map<string, string> {
  const low = (v: string) => v.toLocaleLowerCase("en-GB");
  const famOf = (p: { familyName?: string | null }) => p.familyName?.trim() ?? "";

  const byFirst = new Map<string, (typeof pupils)[number][]>();
  for (const p of pupils) {
    const key = low(p.name.trim());
    byFirst.set(key, [...(byFirst.get(key) ?? []), p]);
  }

  const labels = new Map<string, string>();
  for (const group of byFirst.values()) {
    for (const p of group) {
      const first = p.name.trim();
      const fam = famOf(p);
      if (group.length < 2 || !fam) {
        labels.set(p.id, first);
        continue;
      }
      const others = group.filter((o) => o.id !== p.id).map((o) => low(famOf(o))).filter(Boolean);
      const most = Math.max(1, Math.min(SHOWN_MAX, fam.length - 1));
      const clashes = (k: number) => others.some((o) => o.slice(0, k) === low(fam).slice(0, k));
      let k = 1;
      while (k < most && clashes(k)) k++;
      if (clashes(k)) k = 1;
      labels.set(p.id, `${first} ${fam.charAt(0).toLocaleUpperCase("en-GB")}${fam.slice(1, k)}`);
    }
  }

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
