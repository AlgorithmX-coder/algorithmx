import type { LearnerOrgKind } from "@prisma/client";

/* The type filter on the one Schools tab.
 *
 * Schools and the other learning groups (youth clubs, scout groups, home-ed
 * co-ops, online schools, charities, councils) are one package and one tab
 * since 2026-12-04. SchoolProfile.kind still tells them apart, so staff can
 * look at either on its own; "groups" is also where the old
 * /admin/organisations address lands. Pure, so it is tested on its own. */

export type KindFilter = "all" | "schools" | "groups";

export const KIND_FILTERS = ["all", "schools", "groups"] as const;

export const KIND_FILTER_LABEL: Record<KindFilter, string> = {
  all: "All types",
  schools: "Schools",
  groups: "Other groups",
};

/** The small marker on each row. */
export const KIND_TAG: Record<LearnerOrgKind, string> = {
  SCHOOL: "School",
  ORGANISATION: "Group",
};

export function matchesKind(kind: LearnerOrgKind, f: KindFilter): boolean {
  if (f === "all") return true;
  return f === "groups" ? kind === "ORGANISATION" : kind === "SCHOOL";
}

/** `?type=` from the address, read leniently: anything unknown is "all". */
export function parseKindFilter(v: unknown): KindFilter {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "schools" || s === "groups" ? s : "all";
}
