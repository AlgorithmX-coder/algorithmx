import type { Metadata } from "next";
import V2Home from "../v2/V2Home";
import { requireCourse } from "@/app/lib/courseAccess";

/**
 * /desk-ready/course - "Your desk": every module of the course in its Part,
 * how far the learner has got in each, one "Carry on", then the final task.
 * Where a learner lands after signing up or in (courseIntent COURSE_HOME),
 * and where every module's "Back to all modules" goes. The rebuilt modules
 * and the ones still on their first version sit in one list (v2/V2Home).
 * The first version's home (./CourseHome) stays on disk, unrouted, until
 * the final clean-up. Noindex until launch.
 */
export const metadata: Metadata = {
  title: "Your desk | Desk Ready",
  robots: { index: false, follow: false },
};

export default async function DeskCoursePage() {
  await requireCourse("desk-ready", "/desk-ready/course");
  return <V2Home />;
}
