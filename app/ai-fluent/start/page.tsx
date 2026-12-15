import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getEnrolment } from "@/app/lib/aiCleared";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { editionOf } from "../library/editions";
import { JOB_FAMILIES, libraryFor } from "../library/catalogue";
import { libraryPreview } from "@/app/lib/fluentLibrary";
import Frame from "@/app/ai-cleared/Frame";
import LibraryPicker from "./LibraryPicker";

/* /ai-fluent/start: the AI Fluent picker (edition 2, the module library).
 * Five short steps, one question a screen: job, tool, which version, desk
 * or on your feet, then "Here is your course". The course home sends a new
 * edition 2 learner here first, and its "Change your modules" comes back
 * to the last step (?step=course) with their answers in place. Edition 1
 * learners have nine fixed modules, so they go straight to their course. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your course · AI Fluent | AlgorithmX",
  robots: { index: false, follow: false },
};

export default async function StartPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/ai-fluent/login?callbackUrl=%2Fai-fluent%2Fstart");
  const enrolment = await getEnrolment(session.user.id, "ai-fluent");
  if (!enrolment || editionOf(enrolment.edition) !== 2) redirect("/ai-fluent/course");

  const step = (await searchParams).step;
  const answered = !!enrolment.jobTitle && isTool(enrolment.tool) && !!enrolment.toolPlan && enrolment.onFeet != null;
  /* Only what a learner may see: available modules (every one in the
     developer preview, never in production). */
  const modules = libraryFor(libraryPreview()).filter((m) => m.available);

  return (
    <Frame course="ai-fluent">
      <LibraryPicker
        modules={modules}
        families={JOB_FAMILIES.filter((f) => modules.some((m) => m.family === f.id))}
        saved={{
          jobTitle: enrolment.jobTitle,
          tool: isTool(enrolment.tool) ? enrolment.tool : null,
          toolPlan: enrolment.toolPlan,
          onFeet: enrolment.onFeet,
          picks: enrolment.picks,
        }}
        startAtCourse={answered && step === "course"}
        editing={answered}
      />
    </Frame>
  );
}
