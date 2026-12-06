import type { Metadata } from "next";
import FinalTask from "../v2/final/FinalTask";
import { requireCourse } from "@/app/lib/courseAccess";

/**
 * /desk-ready/final - the final task, Monday morning at the desk: Daniel's
 * email and nine jobs from across the course, done in any order on the
 * practice computer, then Finish and a job-by-job scorecard (rebuilt on the
 * v2 practice computer; the first version's timed office morning is
 * retired). Open during UAT like the rest of the course; noindex until
 * launch.
 */
export const metadata: Metadata = {
  title: "The final task: Monday morning at the desk | Desk Ready",
  robots: { index: false, follow: false },
};

export default async function DeskFinalPage() {
  await requireCourse("desk-ready", "/desk-ready/final");
  return <FinalTask />;
}
