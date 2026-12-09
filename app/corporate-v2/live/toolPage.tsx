import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import Picker from "@/app/corporate-v2/tools/Picker";
import { getAiTool } from "@/app/lib/aiTool";

/* <course>/tool: the live tool picker. AI Cleared's course home sends a
 * learner here the first time (no tool on their record yet); the tool
 * chip's Change in a module comes here too (?back= returns there). The
 * pick is saved on the learner's record and in this browser (cv2:tool).
 * Server only. */
export async function liveToolPage(course: CourseSlug) {
  const { base, home } = COURSES[course];
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${base}/tool`)}`);
  const current = await getAiTool(session.user.id);
  return <Picker eyebrow={COURSES[course].name} fallback={home} devLinks={false} persist current={current} look={course === "ai-cleared" ? "cleared" : undefined} />;
}
