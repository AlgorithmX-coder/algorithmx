"use server";

/* Cyber Explorers Extensions: the server actions behind the case board's
 * "Extension done" tick and the extension's last screen.
 *
 * Finishing records "Case NNN extension done" on the signed-in account under
 * its own key (explorersExtensions.ts), never a closed case, so no XP, rank,
 * clearance, journal or certificate moves. The learner is read from the
 * session; nothing identifying is taken from the client. Only an account
 * holding Cyber Explorers can record one. */

import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { explorersExtensionsDone, recordExplorersExtensionDone } from "@/app/lib/explorersExtensions";
import { extensionForCase } from "@/app/explorers/extensions";

export type FinishExplorersExtensionResult = { ok: true } | { ok: false; reason: "unauthenticated" | "invalid" | "forbidden" | "error" };

export async function finishExplorersExtension(caseNo: number): Promise<FinishExplorersExtensionResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: "unauthenticated" };
  if (!Number.isInteger(caseNo) || !extensionForCase(caseNo)) return { ok: false, reason: "invalid" };
  try {
    if (!(await hasEntitlement(userId, "cyberexplorers"))) return { ok: false, reason: "forbidden" };
    const learner = (await resolveActiveChildProfileId(userId)) ?? "";
    await recordExplorersExtensionDone(userId, caseNo, learner);
    return { ok: true };
  } catch (e) {
    console.error("[explorers-ext] could not record", caseNo, e instanceof Error ? e.message : e);
    return { ok: false, reason: "error" };
  }
}

/** The cases whose extension the signed-in learner has finished, or null
 *  when signed out or they could not be read (not the same as none). */
export async function loadExplorersExtensions(): Promise<number[] | null> {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return null;
    const learner = (await resolveActiveChildProfileId(userId)) ?? "";
    return await explorersExtensionsDone(userId, learner);
  } catch (e) {
    console.error("[explorers-ext] could not read", e instanceof Error ? e.message : e);
    return null;
  }
}
