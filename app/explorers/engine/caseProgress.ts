/**
 * Case completion for the map, for the Phone / Console / War Room runtimes
 * (Blocks 2-4). Where a learner is inside a case is saved on their account
 * (engine/caseSave.ts); this only records that a case is finished.
 */

import { saveExplorersProgress } from "@/app/lib/explorersProgress.actions";
import { accountTagHere } from "./accountProgress";

/**
 * Mark a case complete in this browser's cache for the MAP. The map
 * (page.tsx) reads `explorers:checkpoint:{id}` and treats `pos.beat ===
 * "closed"` as done. The copy is stamped with the account the map last
 * loaded, so on a shared computer it never counts for another account
 * (engine/accountProgress.ts). The account copy is saveFinishedCase below.
 */
export function markCaseComplete(caseId: string): void {
  if (typeof window === "undefined") return;
  try {
    const by = accountTagHere();
    localStorage.setItem(
      `explorers:checkpoint:${caseId}`,
      JSON.stringify({ missionId: caseId, pos: { beat: "closed" }, events: [], ...(by ? { by } : {}) }),
    );
  } catch {
    /* ignore */
  }
}

/**
 * Save a finished case to the signed-in account, with a couple of retries.
 * Never throws and never holds up the case. If every try fails, the stamped
 * browser copy is uploaded the next time the map opens.
 */
export async function saveFinishedCase(caseNumber: number, xp: number): Promise<boolean> {
  if (!Number.isInteger(caseNumber) || caseNumber < 1 || caseNumber > 20) return false;
  for (let i = 0; i < 3; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1200 * i));
    try {
      const res = await saveExplorersProgress(caseNumber, { completed: true, xp, screen: 99 });
      if (res.ok) return true;
      if (res.skipped === "no-user" || res.skipped === "not-held" || res.skipped === "bad-case") return false;
    } catch {
      /* offline or a server error: try again */
    }
  }
  return false;
}

/** The case number (1-20) in a manifest's "Case 07"-style label, or 0. */
export const caseNumberFrom = (label: string) => parseInt(label.replace(/\D/g, ""), 10) || 0;
