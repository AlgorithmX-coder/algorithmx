/* Small helpers that turn a course's own labels into the plain words a
 * problem report carries as its "place". */

/** "CASE 011" (an Explorers case number) as "Case 011". */
export function caseWords(caseNumber: string): string {
  const n = caseNumber.replace(/^\s*case\s*/i, "").trim();
  return n ? `Case ${n}` : "Case";
}
