import type { Metadata } from "next";
import CourseHub from "../CourseHub";
import { requireCourse } from "@/app/lib/courseAccess";
import { readWeeklyStreak } from "@/app/lib/learningDays";

/**
 * /pro/course — the course hub: all 22 modules across the four acts,
 * with a route into the built ones. Behind the site-password gate;
 * noindex until the tier launches.
 */
export const metadata: Metadata = {
  title: "Cyber Pro - the course",
  robots: { index: false, follow: false },
};

export default async function ProCoursePage() {
  const { userId } = await requireCourse("cyberstart-pro", "/pro/course");
  // Cyber Pro is learnt on the adult's own account: no child profile.
  const streak = await readWeeklyStreak(userId, "pro");
  return <CourseHub streak={streak} />;
}
