import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getEnrolment } from "@/app/lib/aiCleared";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { editionOf } from "../library/editions";
import { libraryFor } from "../library/catalogue";
import { libraryPreview } from "@/app/lib/fluentLibrary";
import { upgradeUntouchedFluent } from "@/app/lib/fluentUpgrade";
import Frame from "@/app/ai-cleared/Frame";
import { LIBRARY_COURSE_NOTE } from "@/app/ai-cleared/engine/courseNote";
import LibraryPicker from "./LibraryPicker";
import { progressMarks } from "./limits";

/* /ai-fluent/start: the AI Fluent picker (edition 2, the module library).
 * Three short steps: the tool, whose account and which version, then "What
 * do you do at work?" (BUILD-SPEC section 9). No job question. The course
 * home sends a new edition 2 learner here first, and its "Change your
 * modules" comes back to the last step (?step=work) with their answers in
 * place. Edition 1 learners have nine fixed modules, so they go straight
 * to their course. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your course · AI Fluent | AlgorithmX",
  robots: { index: false, follow: false },
};

export default async function StartPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/ai-fluent/login?callbackUrl=%2Fai-fluent%2Fstart");
  let enrolment = await getEnrolment(session.user.id, "ai-fluent");
  /* an edition 1 row never begun moves to the library here too (app/lib/fluentUpgrade.ts) */
  if (enrolment && editionOf(enrolment.edition) === 1 && (await upgradeUntouchedFluent(enrolment.id, enrolment))) enrolment = { ...enrolment, edition: 2 };
  if (!enrolment || editionOf(enrolment.edition) !== 2) redirect("/ai-fluent/course");

  const step = (await searchParams).step;
  const answered = isTool(enrolment.tool) && !!enrolment.toolPlan;
  /* Only what a learner may see: available modules (every one in the
     developer preview, never in production). */
  const modules = libraryFor(libraryPreview()).filter((m) => m.available);

  return (
    <Frame course="ai-fluent" courseNote={LIBRARY_COURSE_NOTE}>
      <LibraryPicker
        modules={modules}
        saved={{
          tool: isTool(enrolment.tool) ? enrolment.tool : null,
          toolPlan: enrolment.toolPlan,
          picks: enrolment.picks,
        }}
        startAtWork={answered && step === "work"}
        editing={answered}
        /* "Done" or "Started" on each module they have progress in, from
           their saved rows (the saved progress itself is never touched) */
        marks={progressMarks(enrolment.modules)}
      />
    </Frame>
  );
}
