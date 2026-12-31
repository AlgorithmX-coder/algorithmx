import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { CYBER_AWARENESS_SLUG, DB_TO_TRACK, firstNameOf, getEnrolment } from "@/app/lib/aiCleared";
import { AWARENESS_MODULE_LIST } from "../manifests";
import ConsoleHome from "@/app/ai-cleared/ConsoleHome";
import { enrolHeldWorkplace, testerEnrolWorkplace } from "@/app/lib/consumerCheckout";
import { workplaceDenied } from "@/app/lib/courseAccess";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";

/* /cyber-awareness/course: the Cyber Awareness course home, as
 * /desk-ready/course is Desk Ready's. /cyber-awareness itself is the course
 * landing for everyone (owner, 2026-12-07). Signed out, the sign-in door; a
 * seatless person is sent to the buy page (workplaceDenied in
 * app/lib/courseAccess.ts). Modules ship one at a time (see ../manifests):
 * released ones open, the rest show as coming. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your course | Cyber Awareness",
  robots: { index: false, follow: false },
};

export default async function CyberAwarenessCourse() {
  const session = await auth();
  if (!session?.user?.id) redirect("/cyber-awareness/login?callbackUrl=%2Fcyber-awareness%2Fcourse");
  const userId = session.user.id;

  const [entitled, enrolment] = await Promise.all([hasEntitlement(userId, CYBER_AWARENESS_SLUG), getEnrolment(userId, "cyber-awareness")]);

  if (!entitled || !enrolment) {
    if (entitled && (await enrolHeldWorkplace(userId, CYBER_AWARENESS_SLUG))) redirect("/cyber-awareness/course");
    if (await testerEnrolWorkplace(userId, CYBER_AWARENESS_SLUG)) redirect("/cyber-awareness/course");
    redirect(await workplaceDenied(userId, CYBER_AWARENESS_SLUG));
  }

  const progress = new Map(enrolment.modules.map((m) => [m.module, m]));
  const modules = AWARENESS_MODULE_LIST.map((m) => {
    const p = progress.get(m.n);
    const phaseLabel = p && !p.completedAt ? (p.phase === "LEARN" ? "in Learn" : p.phase === "PRACTISE" ? "in Practise" : p.phase === "PROVE" || p.phase === "DONE" ? "in Prove" : undefined) : undefined;
    return { ...m, done: !!p?.completedAt, phaseLabel };
  });
  const resume = modules.find((m) => m.available && !m.done && progress.has(m.n)) ?? modules.find((m) => m.available && !m.done) ?? null;

  return (
    <ConsoleHome
      course="cyber-awareness"
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email, enrolment.user.preferredName)}
      track={DB_TO_TRACK[enrolment.track]}
      trackLocked={!!enrolment.trackChangedAt}
      modules={modules}
      resumeN={resume?.n ?? null}
      complete={!!enrolment.completedAt}
      individual={isIndividualLearnersOrg(enrolment.org)}
    />
  );
}
