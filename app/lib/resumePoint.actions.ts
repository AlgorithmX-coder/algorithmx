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
 * falls back to a browser copy.
 */

import type { Prisma } from "@prisma/client";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { cleanLabel, encodeState, isResumeCourse, isResumeUnit, type ResumeCourse } from "@/app/lib/resumePoint";

export type ResumePointRead = {
  signedIn: boolean;
  point: { state: unknown; label: string | null; updatedAt: string } | null;
};

async function userId(): Promise<string | null> {
  try {
    const session = await auth();
    return session?.user?.id ?? null;
  } catch {
    return null;
  }
}

/** The saved place in one unit, or null when there is none. */
export async function getResumePoint(course: ResumeCourse, unit: string): Promise<ResumePointRead> {
  const uid = await userId();
  if (!uid) return { signedIn: false, point: null };
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return { signedIn: true, point: null };
  try {
    const row = await prisma.resumePoint.findUnique({
      where: { userId_course_unit: { userId: uid, course, unit } },
      select: { state: true, label: true, updatedAt: true },
    });
    return { signedIn: true, point: row ? { state: row.state, label: row.label, updatedAt: row.updatedAt.toISOString() } : null };
  } catch (e) {
    console.error("[resumePoint] read failed", e);
    return { signedIn: true, point: null };
  }
}

/** Every unit the learner has part-done in one course, newest first, for a
 *  course hub's "carry on" card. */
export async function listResumePoints(course: ResumeCourse): Promise<{ unit: string; label: string | null; updatedAt: string }[]> {
  const uid = await userId();
  if (!uid || !isResumeCourse(course)) return [];
  try {
    const rows = await prisma.resumePoint.findMany({
      where: { userId: uid, course },
      orderBy: { updatedAt: "desc" },
      select: { unit: true, label: true, updatedAt: true },
    });
    return rows.map((r) => ({ unit: r.unit, label: r.label, updatedAt: r.updatedAt.toISOString() }));
  } catch (e) {
    console.error("[resumePoint] list failed", e);
    return [];
  }
}

/** Record where the learner is now. Called on every move to a new screen. */
export async function saveResumePoint(course: ResumeCourse, unit: string, state: unknown, label?: string | null): Promise<{ signedIn: boolean; ok: boolean }> {
  const uid = await userId();
  if (!uid) return { signedIn: false, ok: false };
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return { signedIn: true, ok: false };
  const json = encodeState(state);
  if (json === null) return { signedIn: true, ok: false };
  const value = JSON.parse(json) as Prisma.InputJsonValue;
  const lab = cleanLabel(label);
  try {
    await prisma.resumePoint.upsert({
      where: { userId_course_unit: { userId: uid, course, unit } },
      create: { userId: uid, course, unit, state: value, label: lab },
      update: { state: value, label: lab },
    });
    return { signedIn: true, ok: true };
  } catch (e) {
    console.error("[resumePoint] save failed", e);
    return { signedIn: true, ok: false };
  }
}

/** Forget the saved place: the unit was finished, or started again. */
export async function clearResumePoint(course: ResumeCourse, unit: string): Promise<{ signedIn: boolean }> {
  const uid = await userId();
  if (!uid) return { signedIn: false };
  if (!isResumeCourse(course) || !isResumeUnit(unit)) return { signedIn: true };
  try {
    await prisma.resumePoint.deleteMany({ where: { userId: uid, course, unit } });
  } catch (e) {
    console.error("[resumePoint] clear failed", e);
  }
  return { signedIn: true };
}
