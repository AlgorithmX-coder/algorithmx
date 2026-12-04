import type { OrgWords } from "./schools/AdminSchoolsPanel";

/**
 * The two vocabularies.
 *
 * A school and any other learning group (a youth club, scout group, home-ed
 * co-op, online school, charity or council) run on identical machinery: the
 * same courses, the same classes, pupils, picture sign-in and places ledger.
 * Since 2026-12-04 they are one package on one Schools tab; what still
 * differs is what they call themselves, so the difference lives here, in
 * words, rather than in a second set of screens that would drift apart.
 */

export const SCHOOL_WORDS: OrgWords = {
  kind: "SCHOOL",
  Noun: "School",
  noun: "school",
  namePlaceholder: "Oakwood Primary",
  sectorPlaceholder: "Primary school",
  contactPlaceholder: "Head of computing",
  emailHint: "teacher@school.sch.uk",
  firstPerson: "First teacher",
  article: "a",
};

export const ORGANISATION_WORDS: OrgWords = {
  kind: "ORGANISATION",
  Noun: "Group",
  noun: "group",
  namePlaceholder: "Leicester Youth Club",
  sectorPlaceholder: "Youth club, home-ed co-op, online school",
  contactPlaceholder: "Who runs the sessions",
  emailHint: "their.name@example.com",
  firstPerson: "First leader",
  article: "a",
};

/** The words for a kind. */
export function orgWordsFor(kind: OrgWords["kind"]): OrgWords {
  return kind === "ORGANISATION" ? ORGANISATION_WORDS : SCHOOL_WORDS;
}
