import type { Metadata } from "next";
import CourseHub from "../CourseHub";
import { requireCourse } from "@/app/lib/courseAccess";
import { readWeeklyStreak } from "@/app/lib/learningDays";
import { readSavedTopics } from "@/app/lib/proSavedTopics";
import { readExtensionsDone } from "@/app/lib/proExtensions";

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
  // No read throws: each gives null when it could not be read.
  const [streak, saved, extensionsDone] = await Promise.all([readWeeklyStreak(userId, "pro"), readSavedTopics(userId), readExtensionsDone(userId)]);
  return <CourseHub streak={streak} saved={saved} extensionsDone={extensionsDone} />;
}
