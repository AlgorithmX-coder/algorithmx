import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { hasEntitlement } from "@/app/lib/entitlements";
import { AI_FLUENT_SLUG, DB_TO_TRACK, FIRM_ORG, firstNameOf, getEnrolments } from "@/app/lib/aiCleared";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { FLUENT_MODULE_LIST } from "../manifests";
import FluentHome from "../home/FluentHome";
import { fluentHome, libraryStages } from "../home/model";
import { editionOf, editionTwoComplete, hasEarlierCourseCertificate, needsPicker } from "../library/editions";
import { learnerMap } from "../library/learnerMap";
import { CORE_MODULES, FINISH_MODULE } from "../library/catalogue";
import { libraryPreview } from "@/app/lib/fluentLibrary";
import { upgradeUntouchedFluent } from "@/app/lib/fluentUpgrade";
import { enrolHeldWorkplace, testerEnrolWorkplace } from "@/app/lib/consumerCheckout";
import { workplaceDenied } from "@/app/lib/courseAccess";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { courseHomeTool, FLUENT_TOOL_PICKER } from "../toolGate";

/* /ai-fluent/course: the AI Fluent course home, as /desk-ready/course is
 * Desk Ready's. /ai-fluent itself is the course landing for everyone
 * (owner, 2026-12-07). Signed out, the sign-in door; firm members, admins
 * and staff are sent on first, as before; a seatless individual is
 * sent to the buy page (workplaceDenied in app/lib/courseAccess.ts). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your course | AI Fluent",
  robots: { index: false, follow: false },
};

export default async function AiFluentCourse({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/ai-fluent/login?callbackUrl=%2Fai-fluent%2Fcourse");
  const userId = session.user.id;

  const [entitled, { cleared, fluent: enrolment }, adminRow, staff] = await Promise.all([
    hasEntitlement(userId, AI_FLUENT_SLUG),
    getEnrolments(userId),
    /* An admin of a FIRM. A head teacher is an ADMIN of their school, so
       without the filter this page sent them into the firm console. */
    prisma.orgMember.findFirst({ where: { userId, role: { in: ["ADMIN", "MANAGER"] }, org: FIRM_ORG }, select: { id: true } }),
    isStaffUser(userId),
  ]);
  if (!entitled || !enrolment) {
    /* One seat opens every course. Someone at a firm who is not on Fluent
       yet (they claimed before it was part of their seat) is enrolled by
       the portal; an admin without a seat goes to their team page. */
    if (cleared && !isIndividualLearnersOrg(cleared.org)) redirect("/cyber-secured");
    if (adminRow) redirect("/cyber-secured/admin");
    if (staff) redirect("/admin/firms");
    /* Anyone else, including someone who bought AI Cleared for themselves:
       AI Fluent is theirs to buy too. */
    if (entitled && (await enrolHeldWorkplace(userId, AI_FLUENT_SLUG))) redirect("/ai-fluent/course");
    if (await testerEnrolWorkplace(userId, AI_FLUENT_SLUG)) redirect("/ai-fluent/course");
    redirect(await workplaceDenied(userId, AI_FLUENT_SLUG));
  }

  /* The first question (owner, 2026-12-09): which AI tool they use. Until
     it is answered the course home sends them to it; the answer lives on
     the enrolment and sets the tool shown here and in every module. */
  /* Edition 2, the module library: the picker comes first (tool, whose
     account and version, then what they do at work), and the home shows
     the core, their modules and the finish. Edition 1 is exactly as before. */
  /* An edition 1 row the learner never began moves to the library the
     first time they open the course (app/lib/fluentUpgrade.ts), and they
     go to the picker. A learner who has begun stays on the nine modules. */
  if (editionOf(enrolment.edition) === 1 && (await upgradeUntouchedFluent(enrolment.id, enrolment))) redirect("/ai-fluent/start");
  const library = editionOf(enrolment.edition) === 2;
  /* tool, version and modules not all chosen (a learner moved from edition
     1 on 2026-12-24 has none of the last two): the picker first */
  if (needsPicker(enrolment)) redirect("/ai-fluent/start");

  const tool = courseHomeTool(enrolment.tool, (await searchParams).tool);
  if (!tool) redirect(FLUENT_TOOL_PICKER);

  const playbookCount = await prisma.playbookEntry.count({ where: { enrolmentId: enrolment.id } });
  const saved = enrolment.modules.map((m) => ({ module: m.module, phase: m.phase, screen: m.screen, completedAt: m.completedAt }));
  /* Design A, "The Route" (owner pick 2026-12-09): the modules on a path in
     three stages, worked out from the saved progress in ./home/model.ts. */
  /* Edition 3: moved to the library after finishing the earlier course
     (nine modules). Its completion date stays the earlier course's, so the
     home goes by the library's own rule instead, and keeps their earlier
     certificate in reach. */
  const earlier = hasEarlierCourseCertificate(enrolment.edition);
  let model;
  if (library) {
    const preview = libraryPreview();
    /* the core, what they ticked and the finish: an unticked module is off
       the route, begun or passed, and its progress is kept for its return */
    const list = learnerMap(enrolment.picks, preview);
    const complete = earlier ? editionTwoComplete(saved.filter((m) => m.completedAt).map((m) => m.module)) : !!enrolment.completedAt;
    model = fluentHome(list, saved.filter((m) => list.some((x) => x.n === m.module)), complete, libraryStages(list, CORE_MODULES, FINISH_MODULE));
  } else {
    model = fluentHome(FLUENT_MODULE_LIST, saved, !!enrolment.completedAt);
  }

  return (
    <FluentHome
      model={model}
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email, enrolment.user.preferredName)}
      track={DB_TO_TRACK[enrolment.track]}
      trackLocked={!!enrolment.trackChangedAt}
      isAdmin={!!adminRow}
      isStaff={staff}
      individual={isIndividualLearnersOrg(enrolment.org)}
      playbookCount={playbookCount}
      tool={tool}
      library={library ? { changeHref: "/ai-fluent/start?step=work" } : undefined}
      earlierCertificate={earlier && !!enrolment.completedAt}
    />
  );
}
