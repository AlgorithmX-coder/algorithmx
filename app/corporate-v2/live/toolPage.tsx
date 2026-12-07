import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import Picker from "@/app/corporate-v2/tools/Picker";

/* <course>/tool: the live tool picker, reached from the tool chip's
 * Change in a module (?back= returns there). The pick is kept in this
 * browser (cv2:tool), as in the preview. Server only. */
export async function liveToolPage(course: CourseSlug) {
  const { base, home } = COURSES[course];
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${base}/tool`)}`);
  return <Picker eyebrow={COURSES[course].name} fallback={home} devLinks={false} />;
}
