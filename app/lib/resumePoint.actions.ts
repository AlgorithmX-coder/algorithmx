"use server";

/**
 * Save and resume for Cyber Explorers, Cyber Ops and Cyber Pro: where the
 * learner stopped inside one unit (a case, a module, a lesson), stored on
 * their account so they carry on from that exact screen on any device.
 *
 * The learner is always the signed-in User. Every school pupil is their own
 * User, so a save never crosses from one pupil to another on a shared
 * classroom computer. Nothing identifying is taken from the client.
 *
 * Every action is best-effort and never throws: a failed save must not stop
 * the lesson. Signed out, they report { signedIn: false } and the client
 * falls back to a browser copy. When the account or the database could not
 * be reached they say so (`failed: true`), so the client can tell "no save"
 * from "could not read it" and "saved" from "not saved yet", and try again.
 */

import { auth } from "@/app/lib/auth";
import { holdsCourse, RESUME_COURSE_PRODUCT } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { isResumeCourse, isResumeUnit, unwrapState, type ResumeCourse } from "@/app/lib/resumePoint";
import { writeResumePoint } from "@/app/lib/resumePoint.server";
import { resumePlaceChangedSince } from "@/app/lib/resumePointStamps";
import { recordResumeStep } from "@/app/lib/learningDays";

export type ResumePointRead = {
  signedIn: boolean;
  point: { state: unknown; label: string | null; updatedAt: string } | null;
  /** True when the save could not be read: NOT the same as having none. */
  failed?: boolean;
  /** True when there was a save but the unit's content changed after it was
   *  made (resumePointStamps.ts): it is reported as none, and the course must
   *  not bring back an older browser copy in its place either. */
  stale?: boolean;
};

/** The signed-in user's id, null when signed out. Throws if the session could not be read. */
async function userId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.id ?? null;
}

/** The saved place in one unit, or null when there is none. */
export async function getResumePoint(course: ResumeCourse, unit: string): Promise<ResumePointRead> {
  let uid: string | null;
  try {
    uid = await userId();
  } catch (e) {
    console.error("[resumePoint] session read failed", e);
    return { signedIn: true, point: null, failed: true };
  }
  if (!uid) return { signedIn: false, point: null };
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return { signedIn: true, point: null };
  try {
    const row = await prisma.resumePoint.findUnique({
      where: { userId_course_unit: { userId: uid, course, unit } },
      select: { state: true, label: true, updatedAt: true },
    });
    if (row && resumePlaceChangedSince(course, unit, row.updatedAt)) return { signedIn: true, point: null, stale: true };
    return { signedIn: true, point: row ? { state: unwrapState(row.state).state, label: row.label, updatedAt: row.updatedAt.toISOString() } : null };
  } catch (e) {
    console.error("[resumePoint] read failed", e);
    return { signedIn: true, point: null, failed: true };
  }
}

/** Every unit the learner has part-done in one course, newest first, for a
 *  course hub's "carry on" card. A save older than its unit's last content
 *  change is left out: that unit starts again from the top. */
export async function listResumePoints(course: ResumeCourse): Promise<{ unit: string; label: string | null; updatedAt: string }[]> {
  try {
    const uid = await userId();
    if (!uid || !isResumeCourse(course)) return [];
    const rows = await prisma.resumePoint.findMany({
      where: { userId: uid, course },
      orderBy: { updatedAt: "desc" },
      select: { unit: true, label: true, updatedAt: true },
    });
    return rows.filter((r) => !resumePlaceChangedSince(course, r.unit, r.updatedAt)).map((r) => ({ unit: r.unit, label: r.label, updatedAt: r.updatedAt.toISOString() }));
  } catch (e) {
    console.error("[resumePoint] list failed", e);
    return [];
  }
}

/** Record where the learner is now. Called on every move to a new screen.
 *  `at` is the sending page's own sequence (strictly increasing) and `sid`
 *  names that page; see incomingWins in resumePoint.ts for which save wins.
 *  On Explorers and Ops a move also counts this week for the weekly streak,
 *  unless it is `legacy` (a place carried over from an older save). Saved only
 *  for someone who holds the course: anyone else gets { ok: false }, which the
 *  client does not repeat. */
export async function saveResumePoint(
  course: ResumeCourse,
  unit: string,
  state: unknown,
  label?: string | null,
  at?: number,
  sid?: string,
  legacy?: boolean,
): Promise<{ signedIn: boolean; ok: boolean; failed?: boolean }> {
  try {
    const uid = await userId();
    if (!uid) return { signedIn: false, ok: false };
    if (isResumeCourse(course) && !(await holdsCourse(uid, RESUME_COURSE_PRODUCT[course]))) return { signedIn: true, ok: false };
    const ok = await writeResumePoint(uid, course, unit, state, label ?? null, at, sid);
    if (ok) await recordResumeStep(uid, course, legacy);
    return { signedIn: true, ok };
  } catch (e) {
    console.error("[resumePoint] save failed", e);
    return { signedIn: true, ok: false, failed: true };
  }
}

/** Forget the saved place: the unit was finished, or started again. */
export async function clearResumePoint(course: ResumeCourse, unit: string): Promise<{ signedIn: boolean; failed?: boolean }> {
  try {
    const uid = await userId();
    if (!uid) return { signedIn: false };
    if (!isResumeCourse(course) || !isResumeUnit(unit)) return { signedIn: true };
    await prisma.resumePoint.deleteMany({ where: { userId: uid, course, unit } });
    return { signedIn: true };
  } catch (e) {
    console.error("[resumePoint] clear failed", e);
    return { signedIn: true, failed: true };
  }
}
