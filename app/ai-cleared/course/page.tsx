import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { hasEntitlement } from "@/app/lib/entitlements";
import { AI_CLEARED_SLUG, DB_TO_TRACK, FIRM_ORG, firstNameOf, getEnrolments } from "@/app/lib/aiCleared";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { ADDON_LIST, MODULE_LIST, getModule } from "../manifests";
import ConsoleHome from "../ConsoleHome";
import { enrolHeldWorkplace, testerEnrolWorkplace } from "@/app/lib/consumerCheckout";
import { workplaceDenied } from "@/app/lib/courseAccess";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { getAiTool } from "@/app/lib/aiTool";

/* /ai-cleared/course: the AI Cleared course home, as /desk-ready/course is
 * Desk Ready's. /ai-cleared itself is the course landing for everyone
 * (owner, 2026-12-07). Signed out, the sign-in door; staff, firm admins and
 * firm members are sent on first, as before; a seatless individual is
 * sent to the buy page (workplaceDenied in app/lib/courseAccess.ts). */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your course | AI Cleared",
  robots: { index: false, follow: false },
};

export default async function AiClearedCourse() {
  const session = await auth();
  if (!session?.user?.id) redirect("/ai-cleared/login?callbackUrl=%2Fai-cleared%2Fcourse");
  const userId = session.user.id;

  const [entitled, { cleared: enrolment, fluent }, adminRow, staff] = await Promise.all([
    hasEntitlement(userId, AI_CLEARED_SLUG),
    getEnrolments(userId),
    /* An admin of a FIRM. A head teacher is an ADMIN of their school, so
       without the filter this page sent them into the firm console. */
    prisma.orgMember.findFirst({ where: { userId, role: { in: ["ADMIN", "MANAGER"] }, org: FIRM_ORG }, select: { id: true } }),
    isStaffUser(userId),
  ]);
  if (staff && !enrolment) redirect("/ai-cleared/ops");
  if (adminRow && !enrolment) redirect("/cyber-secured/admin");
  /* Anyone at a firm without this enrolment yet: the portal enrols them. */
  if ((!entitled || !enrolment) && fluent && !isIndividualLearnersOrg(fluent.org)) redirect("/cyber-secured");
  if (!entitled || !enrolment) {
    if (entitled && (await enrolHeldWorkplace(userId, AI_CLEARED_SLUG))) redirect("/ai-cleared/course");
    if (await testerEnrolWorkplace(userId, AI_CLEARED_SLUG)) redirect("/ai-cleared/course");
    redirect(await workplaceDenied(userId, AI_CLEARED_SLUG));
  }
  /* The first time in, ask which AI tool they use; every practice runs on
   * it (owner 2026-12-09). The picker saves it and comes back here. */
  const tool = await getAiTool(userId);
  if (!tool) redirect("/ai-cleared/tool?back=%2Fai-cleared%2Fcourse");

  const progress = new Map(enrolment.modules.map((m) => [m.module, m]));
  const modules = MODULE_LIST.map((m) => {
    const p = progress.get(m.n);
    const phaseLabel = p && !p.completedAt ? (p.phase === "LEARN" ? "in Learn" : p.phase === "PRACTISE" ? "in Practise" : p.phase === "PROVE" || p.phase === "DONE" ? "in Prove" : undefined) : undefined;
    return { ...m, done: !!p?.completedAt, phaseLabel, promise: plainPromise(getModule(m.n)?.promise, enrolment.org.name) };
  });
  const addons = ADDON_LIST.map((a) => ({ ...a, done: !!progress.get(a.n)?.completedAt }));
  const resume = modules.find((m) => m.available && !m.done && progress.has(m.n)) ?? modules.find((m) => m.available && !m.done) ?? null;

  return (
    <ConsoleHome
      course="ai-cleared"
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email, enrolment.user.preferredName)}
      track={DB_TO_TRACK[enrolment.track]}
      trackLocked={!!enrolment.trackChangedAt}
      modules={modules}
      resumeN={resume?.n ?? null}
      complete={!!enrolment.completedAt}
      isAdmin={!!adminRow}
      isStaff={staff}
      individual={isIndividualLearnersOrg(enrolment.org)}
      tool={tool}
      addons={addons}
    />
  );
}

/* A module's one-line promise for the course home. The home cannot see
 * which tool the learner practises on (that lives in the player), so the
 * tool reads as "your AI tool"; the firm's name is filled in. */
function plainPromise(text: string | undefined, firmName: string): string | undefined {
  if (!text) return undefined;
  return text
    .replaceAll("{{tool}}", "your AI tool")
    .replaceAll("{{firm.name}}", firmName)
    .replace(/\{\{[^}]+\}\}/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
