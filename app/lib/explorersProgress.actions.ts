"use server";

/**
 * Account-synced progress for Cyber Explorers (case = week under the
 * "cyberexplorers" product).
 *
 * A finished case is kept on the signed-in ACCOUNT for every learner
 * (CourseUnitCompletion, via courseFinish.ts; the same row the certificate
 * counts): a family, individual or tester account has no ChildProfile, and
 * before this the map showed its finished cases only in the browser that
 * played them. A learner who does have a ChildProfile (a school pupil) also
 * keeps getting the Progress row as before, so class reports read exactly
 * what they did. Reads merge the two. The map treats the account as the
 * source of truth and the browser's copy as a cache
 * (app/explorers/engine/accountProgress.ts).
 *
 * A case is saved only for someone who holds Cyber Explorers, as the course
 * pages ask (courseHolder.ts).
 *
 * Every action is best-effort and never throws: a failed save must not stop
 * the case.
 */

import { createHash } from "node:crypto";
import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { upsertProgress, resolveActiveChildProfileId } from "@/app/lib/progressService";
import { isFinishUnit, listFinishes, mergeExplorers, recordFinish } from "@/app/lib/courseFinish";
import { recordLearningDay } from "@/app/lib/learningDays";

const SLUG = "cyberexplorers";
/** No case awards more than this (a full case runs 300-500 XP). */
const CASE_XP_CAP = 1000;

export type ExplorersCaseProgress = { completed: boolean; screen: number; xp: number };
export type ExplorersProgress = {
  /** False when signed out or the account could not be read: the map then
   *  falls back to this browser's own copy. */
  ok: boolean;
  /** A stable, opaque tag for the signed-in account (not its id), so the map
   *  can tell this account's browser copy from another account's on a shared
   *  computer. Empty when `ok` is false. */
  account: string;
  byCase: Record<number, ExplorersCaseProgress>;
  totalXp: number;
};

const EMPTY: ExplorersProgress = { ok: false, account: "", byCase: {}, totalXp: 0 };

async function signedInUser(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

function accountTag(userId: string): string {
  return createHash("sha256").update(`explorers:${userId}`).digest("hex").slice(0, 16);
}

const cleanCaseXp = (xp: unknown) => Math.min(Math.max(0, Math.trunc(Number(xp) || 0)), CASE_XP_CAP);

/** Save one case's progress to the account. */
export async function saveExplorersProgress(
  caseNumber: number,
  opts: { screen?: number; completed?: boolean; xp?: number } = {},
): Promise<{ ok: boolean; skipped?: string }> {
  try {
    if (!isFinishUnit(caseNumber)) return { ok: false, skipped: "bad-case" };
    const userId = await signedInUser();
    if (!userId) return { ok: false, skipped: "no-user" };
    if (!(await holdsCourse(userId, SLUG))) return { ok: false, skipped: "not-held" };
    const xp = cleanCaseXp(opts.xp);
    const childProfileId = await resolveActiveChildProfileId(userId);

    // 1. The account copy, for every learner, with or without a child
    //    profile, and whether or not the Progress row below can be written
    //    (it needs the case's CourseContent row). The certificate counts
    //    only these server records (courseCompletion.ts).
    if (opts.completed) await recordFinish(userId, "explorers", caseNumber, childProfileId ?? "", { xp });
    // Real progress saved by the learner on this account: this week counts
    // for their weekly streak (never throws). Not in importExplorersFinishes,
    // which only carries over finishes made before.
    await recordLearningDay(userId, "explorers", childProfileId ?? "");

    // 2. A learner with a ChildProfile (a school pupil) keeps the Progress row
    //    their class reports read. Its own failure (e.g. a week's content not
    //    seeded) does not undo the account copy above.
    if (!childProfileId) return opts.completed ? { ok: true } : { ok: false, skipped: "no-child" };
    const res = await upsertProgress({
      userId,
      childProfileId,
      productSlug: SLUG,
      week: caseNumber,
      screen: Math.max(0, Math.trunc(opts.screen ?? 0)),
      stars: 0, // Explorers has no star rating; completion is tracked via completedAt
      xp,
      completed: opts.completed ?? false,
    });
    if (opts.completed) return { ok: true };
    return res.ok ? { ok: true } : { ok: false, skipped: res.error.kind };
  } catch (e) {
    console.error("[explorers] save failed", e);
    return { ok: false, skipped: "error" };
  }
}

/** The signed-in account's Explorers progress (which cases are done, XP). */
export async function loadExplorersProgress(): Promise<ExplorersProgress> {
  try {
    const userId = await signedInUser();
    if (!userId) return EMPTY;
    return { ok: true, account: accountTag(userId), ...(await readMerged(userId)) };
  } catch (e) {
    console.error("[explorers] load failed", e);
    return EMPTY;
  }
}

async function readMerged(userId: string) {
  const childProfileId = await resolveActiveChildProfileId(userId);
  const [finishes, childRows] = await Promise.all([
    listFinishes(userId, "explorers", childProfileId ?? ""),
    (async () => {
      if (!childProfileId) return [];
      const product = await prisma.product.findUnique({ where: { slug: SLUG }, select: { id: true } });
      if (!product) return [];
      return prisma.progress.findMany({
        where: { childProfileId, productId: product.id },
        select: { week: true, screen: true, xp: true, completedAt: true },
      });
    })(),
  ]);
  return mergeExplorers(childRows, finishes);
}

/**
 * Copy cases this account finished in this browser whose save never reached
 * the server (or that were finished before the account kept them) onto the
 * account, then return the account's progress. The map calls this once with
 * what it found in the browser.
 */
export async function importExplorersFinishes(cases: { caseNumber: number; xp: number }[]): Promise<ExplorersProgress> {
  try {
    const userId = await signedInUser();
    if (!userId) return EMPTY;
    if (!(await holdsCourse(userId, SLUG))) return EMPTY;
    const learner = (await resolveActiveChildProfileId(userId)) ?? "";
    const seen = new Set<number>();
    for (const c of Array.isArray(cases) ? cases.slice(0, 20) : []) {
      if (!c || !isFinishUnit(c.caseNumber) || seen.has(c.caseNumber)) continue;
      seen.add(c.caseNumber);
      await recordFinish(userId, "explorers", c.caseNumber, learner, { xp: cleanCaseXp(c.xp) });
    }
    return { ok: true, account: accountTag(userId), ...(await readMerged(userId)) };
  } catch (e) {
    console.error("[explorers] import failed", e);
    return EMPTY;
  }
}
