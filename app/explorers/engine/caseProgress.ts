/**
 * Case completion for the map, for the Phone / Console / War Room runtimes
 * (Blocks 2-4). Where a learner is inside a case is saved on their account
 * (engine/caseSave.ts); this only records that a case is finished.
 */

/**
 * Mark a case complete for the MAP's progression gate. The map (page.tsx) reads
 * `explorers:checkpoint:{id}` and treats `pos.beat === "closed"` as done, which
 * unlocks the next case. Block 1's MissionRuntime writes this itself; Blocks 2-4
 * had no such write (so finishing a phone/console/war-room case never unlocked
 * the next one) — they now call this on passing the final test.
 */
export function markCaseComplete(caseId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(`explorers:checkpoint:${caseId}`, JSON.stringify({ missionId: caseId, pos: { beat: "closed" }, events: [] }));
  } catch {
    /* ignore */
  }
}
