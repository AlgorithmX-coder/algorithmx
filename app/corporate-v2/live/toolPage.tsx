import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import { defaultToolFor, firmViewOf, getEnrolment } from "@/app/lib/aiCleared";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import Picker from "@/app/corporate-v2/tools/Picker";

/* <course>/tool: the live tool picker, reached from the tool chip's
 * Change in a module (?back= returns there). The pick is kept in this
 * browser (cv2:tool), as in the preview. Server only.
 *
 * AI Fluent asks it as the first question of the course (owner,
 * 2026-12-09) and also keeps the answer on the learner's Enrolment
 * (/api/ai-fluent/tool), which then wins over this browser's pick. A firm
 * learner sees their firm's tool marked; an individual (the house org)
 * does not. AI Cleared and Cyber Awareness are unchanged. */
export async function liveToolPage(course: CourseSlug) {
  const { base, home } = COURSES[course];
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${base}/tool`)}`);
  if (course !== "ai-fluent") return <Picker eyebrow={COURSES[course].name} fallback={home} devLinks={false} />;

  const enrolment = await getEnrolment(session.user.id, course);
  const firmTool = enrolment && !isIndividualLearnersOrg(enrolment.org) ? defaultToolFor(firmViewOf(enrolment)) : undefined;
  return (
    <Picker
      eyebrow={COURSES[course].name}
      fallback={home}
      devLinks={false}
      heading="Which AI tool do you use at work?"
      lead="Your practice screens will be a full-size copy of it, on practice data. You can change it any time from the top right of your course."
      firmTool={firmTool}
      saveUrl="/api/ai-fluent/tool"
    />
  );
}
