import { prisma } from "@/app/lib/prisma";
import { deleteIndividual, sweepActionFor } from "@/app/lib/individualDelete";

/* "Remove all free access" on /admin/individuals/free-access (owner,
 * 2026-12-31). Card checkout is live; everyone given a course free while
 * the site was tested is removed. Who goes and how is decided per person by
 * sweepAction (individualDeleteRule.ts):
 *   - never paid by card and not a school or company person: the account is
 *     deleted with deleteIndividual, the same delete as the single button;
 *   - paid by card, or belongs to a school or company: the account stays and
 *     only the courses they did not pay for are removed;
 *   - staff, school pupils and the site's own test accounts: untouched.
 * Never import from a client component. */

const SMOKE_DOMAIN = "@algorithmx-ci.invalid";

export interface SweepRow {
  id: string;
  email: string;
  courses: string[];
  why?: string;
}

export interface SweepPlan {
  deleteAccounts: SweepRow[];
  removeCourses: SweepRow[];
  keptStaff: SweepRow[];
}

/** Everyone who holds a course that was not bought by card or given by a
 *  school or company. The site's test accounts and pupils are left out. */
async function candidates(): Promise<string[]> {
  const rows = await prisma.user.findMany({
    where: {
      role: { not: "pupil" },
      email: { not: { endsWith: SMOKE_DOMAIN } },
      entitlements: { some: { source: { in: ["MANUAL", "PURCHASE"] } } },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

export async function planFreeAccessSweep(actorId: string): Promise<SweepPlan> {
  const plan: SweepPlan = { deleteAccounts: [], removeCourses: [], keptStaff: [] };
  for (const id of await candidates()) {
    const found = await sweepActionFor(prisma, id, actorId);
    if (!found) continue;
    const { email, action } = found;
    if (action.kind === "none") continue;
    const row: SweepRow = { id, email, courses: action.free.map((c) => c.name) };
    if (action.kind === "delete-account") plan.deleteAccounts.push(row);
    else if (action.kind === "remove-courses") plan.removeCourses.push({ ...row, why: action.why });
    else plan.keptStaff.push(row);
  }
  return plan;
}

/** The people the plan would change, for checking the page was not stale. */
export function planIds(plan: SweepPlan): string[] {
  return [...plan.deleteAccounts, ...plan.removeCourses].map((r) => r.id).sort();
}

export type SweepResult =
  | { ok: true; deleted: string[]; coursesRemoved: { email: string; courses: string[] }[]; failed: { email: string; message: string }[] }
  | { ok: false; status: 409; message: string };

/** Removes the free courses of one person who keeps their account. The
 *  check and the delete share a transaction, so a course paid for a moment
 *  ago is not removed on the strength of an older look. */
async function removeFreeCourses(userId: string, actorId: string): Promise<string[]> {
  return prisma.$transaction(async (tx) => {
    const found = await sweepActionFor(tx, userId, actorId);
    if (!found || found.action.kind !== "remove-courses") return [];
    const slugs = found.action.free.map((c) => c.slug);
    await tx.entitlement.deleteMany({ where: { userId, source: { in: ["MANUAL", "PURCHASE"] }, product: { slug: { in: slugs } } } });
    return found.action.free.map((c) => c.name);
  });
}

/**
 * Runs the sweep. `expectIds` are the people the staff member saw on the
 * page; if the list has changed since (someone bought, signed up or was
 * removed), nothing is done and the page is reloaded instead, so nobody is
 * removed who was not on the list that was checked.
 */
export async function runFreeAccessSweep(actorId: string, expectIds: string[]): Promise<SweepResult> {
  const plan = await planFreeAccessSweep(actorId);
  const now = planIds(plan);
  const seen = [...new Set(expectIds)].sort();
  if (now.length !== seen.length || now.some((id, i) => id !== seen[i])) {
    return { ok: false, status: 409, message: "The list has changed since you opened this page. Reload it and check the list again." };
  }

  const deleted: string[] = [];
  const coursesRemoved: { email: string; courses: string[] }[] = [];
  const failed: { email: string; message: string }[] = [];

  for (const row of plan.deleteAccounts) {
    try {
      const res = await deleteIndividual(row.id, actorId, { freeOnly: true });
      if (res.ok) deleted.push(res.email);
      else failed.push({ email: row.email, message: res.message });
    } catch (e) {
      failed.push({ email: row.email, message: e instanceof Error ? e.message : "Could not delete." });
    }
  }
  for (const row of plan.removeCourses) {
    try {
      const courses = await removeFreeCourses(row.id, actorId);
      if (courses.length) coursesRemoved.push({ email: row.email, courses });
    } catch (e) {
      failed.push({ email: row.email, message: e instanceof Error ? e.message : "Could not remove courses." });
    }
  }
  return { ok: true, deleted, coursesRemoved, failed };
}
