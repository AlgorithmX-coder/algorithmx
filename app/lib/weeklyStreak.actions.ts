"use server";

/**
 * The weekly streak for a course home that renders in the browser (the Cyber
 * Explorers case board). The learner is resolved from the session, never
 * taken from the client: the signed-in User and the learner on it now
 * (learnerOn: the active child profile, a school pupil's own, or "" for the
 * account holder), the same key the course records its learning days under.
 *
 * Only the children's courses are offered here; Cyber Pro and Cyber Heroes
 * read theirs on the server. Never throws: null when signed out or when it
 * could not be read, and the page then shows no streak.
 */

import { auth } from "@/app/lib/auth";
import { learnerOn } from "@/app/lib/courseCompletion";
import { readWeeklyStreak } from "@/app/lib/learningDays";
import type { WeeklyStreak } from "@/app/lib/weeklyStreak";

export async function getMyWeeklyStreak(course: "explorers" | "ops"): Promise<WeeklyStreak | null> {
  try {
    if (course !== "explorers" && course !== "ops") return null;
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return null;
    return await readWeeklyStreak(userId, course, await learnerOn(userId));
  } catch (e) {
    console.error("[weeklyStreak] read failed", course, e);
    return null;
  }
}
