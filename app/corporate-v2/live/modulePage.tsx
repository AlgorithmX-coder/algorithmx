import { notFound, redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { DB_TO_PHASE, DB_TO_TRACK, defaultToolFor, firmViewOf, firstNameOf, getEnrolment } from "@/app/lib/aiCleared";
import { COURSES, type CourseSlug } from "@/app/ai-cleared/engine/courses";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import type { ModuleSummary } from "@/app/ai-cleared/manifests";
import Player from "@/app/corporate-v2/player/Player";
import { getAiTool } from "@/app/lib/aiTool";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { aiRulesPanelForOrg } from "@/app/lib/firmAiRulesStore";
import { parseSnapshot, resumesSavedPlace, resumeUnit, type CorpSnapshot, type ResumeFrom } from "@/app/corporate-v2/player/resume";
import { prisma } from "@/app/lib/prisma";
import { unwrapState } from "@/app/lib/resumePoint";
import { keyCardSets } from "@/app/corporate-v2/player/keycard/keyCards";
import { editionOf, isModuleInEdition } from "@/app/ai-fluent/library/editions";
import { learnerMap } from "@/app/ai-fluent/library/learnerMap";
import { libraryPreview } from "@/app/lib/fluentLibrary";
import { upgradeUntouchedFluent } from "@/app/lib/fluentUpgrade";
import { moduleChangedSince } from "./contentChanged";

/* The player's own snapshot for this module (exact screen, Prove attempt
 * part way), or null. A failed read only loses the refinement: the
 * ModuleProgress row still gives the place. */
async function snapshotFor(userId: string, course: CourseSlug, n: number): Promise<CorpSnapshot | null> {
  try {
    const row = await prisma.resumePoint.findUnique({ where: { userId_course_unit: { userId, course, unit: resumeUnit(n) } }, select: { state: true } });
    return row ? parseSnapshot(unwrapState(row.state).state) : null;
  } catch (e) {
    console.error("[corporate-v2] resume snapshot read failed", e);
    return null;
  }
}

/* One live module page for the three workplace courses on the v2 player:
 * /ai-cleared/m/[n], /ai-fluent/m/[n] and /cyber-awareness/m/[n] each call
 * this with their own manifests. The same gate, firm view, track, course
 * map the old pages fed ClearedPlayer, and the resume point (resume.ts:
 * the exact screen, a Prove attempt part way, a failed Prove's result); the tool chip's
 * Change goes to the course's own picker (<base>/tool). Server only. */

export async function liveModulePage({
  course,
  raw,
  getModule,
  list: givenList,
}: {
  course: CourseSlug;
  raw: string;
  getModule: (n: number) => ModuleManifest | null;
  list: ModuleSummary[];
}) {
  const { base, home } = COURSES[course];
  const n = Number(raw);
  const manifest = Number.isInteger(n) ? getModule(n) : null;
  if (!manifest) notFound();

  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${base}/m/${n}`)}`);
  const userId = session.user.id;

  const [entitled, enrolment, savedTool] = await Promise.all([hasEntitlement(userId, course), getEnrolment(userId, course), getAiTool(userId)]);
  if (!entitled || !enrolment) redirect(home);

  /* AI Fluent has two editions (app/ai-fluent/library/editions.ts): a
   * module outside the learner's edition is not theirs to open, and an
   * edition 2 course map is the core, what they ticked and the finish.
   * Edition 1 gets exactly the list it always had. */
  let list = givenList;
  if (course === "ai-fluent") {
    const edition = editionOf(enrolment.edition);
    /* an edition 1 row never begun moves to the library before a module of
       the nine can open (and save progress), and they go to the picker */
    if (edition === 1 && (await upgradeUntouchedFluent(enrolment.id, enrolment))) redirect("/ai-fluent/start");
    const preview = libraryPreview();
    if (!isModuleInEdition(edition, n, preview)) redirect(home);
    /* the same map as the course home (the core, what they ticked, the
     * finish), plus the one being opened: a module they have not ticked
     * still opens by its address and numbers itself in the place it would
     * take */
    if (edition === 2) list = learnerMap(enrolment.picks, preview, n);
  }

  const firm = firmViewOf(enrolment);
  /* The rules panel: the firm admin's own AI rules when they have set them,
   * otherwise the generic rule. Only the panel reads them; the lessons stay
   * generic and the firm is never named. */
  const aiRules = await aiRulesPanelForOrg(enrolment.org);
  const progress = new Map(enrolment.modules.map((m) => [m.module, m]));
  const mine = progress.get(n);
  /* The learner's tool on their record wins over this browser's pick in the
   * player: AI Fluent keeps it on the enrolment, AI Cleared and Cyber
   * Awareness on the account (UserPreference.aiTool). */
  const fluentTool = course === "ai-fluent" && isTool(enrolment.tool) ? enrolment.tool : undefined;
  const accountTool = fluentTool ?? savedTool ?? undefined;
  const courseMap = list.map((m) => ({ n: m.n, title: m.title, minutes: m.minutes, available: m.available, done: !!progress.get(m.n)?.completedAt }));
  /* AI Fluent's Key card: this module's, then those of the earlier modules
   * the learner has reached (a progress row) or completed. */
  const keyCards = course === "ai-fluent" ? keyCardSets(manifest, list, getModule, enrolment.modules.map((m) => m.module)) : [];
  /* A module not yet complete resumes on the exact screen; so does a
   * complete one part way through being gone through again. A complete one
   * whose last run reached its result opens at the start (resume.ts). A
   * module whose content changed after the place was saved opens at the
   * start too (contentChanged.ts); its ticks and scores stay. */
  const resume: ResumeFrom | undefined = mine && resumesSavedPlace(!!mine.completedAt, DB_TO_PHASE[mine.phase]) && !moduleChangedSince(course, n, mine.updatedAt) ? { phase: DB_TO_PHASE[mine.phase], legacy: mine.screen, snap: await snapshotFor(userId, course, n) } : undefined;

  return (
    <Player
      manifest={manifest}
      track={DB_TO_TRACK[enrolment.track]}
      firm={firm}
      firmTool={defaultToolFor(firm)}
      aiRules={aiRules}
      accountTool={accountTool}
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email, enrolment.user.preferredName)}
      courseMap={courseMap}
      passedModules={enrolment.modules.filter((m) => m.completedAt).map((m) => m.module)}
      resume={resume}
      live
      exitHref={home}
      pickerHref={`${base}/tool`}
      keyCards={keyCards}
    />
  );
}
