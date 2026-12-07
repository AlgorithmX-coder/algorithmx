import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { CYBER_AWARENESS_SLUG, DB_TO_TRACK, firstNameOf, getEnrolment } from "@/app/lib/aiCleared";
import { AWARENESS_MODULE_LIST } from "../manifests";
import ConsoleHome from "@/app/ai-cleared/ConsoleHome";
import { testerEnrolWorkplace } from "@/app/lib/consumerCheckout";

/* /cyber-awareness/course: the Cyber Awareness course home, as
 * /desk-ready/course is Desk Ready's. /cyber-awareness itself is the course
 * landing for everyone (owner, 2026-12-07). Signed out, the sign-in door; a
 * seatless person gets the tester grant while it is on, and the landing's
 * buy offer otherwise. Modules ship one at a time (see ../manifests):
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
    if (await testerEnrolWorkplace(userId, CYBER_AWARENESS_SLUG)) redirect("/cyber-awareness/course");
    redirect("/cyber-awareness");
  }

  const progress = new Map(enrolment.modules.map((m) => [m.module, m]));
  const modules = AWARENESS_MODULE_LIST.map((m) => {
    const p = progress.get(m.n);
    const phaseLabel = p && !p.completedAt ? (p.phase === "LEARN" ? "in Learn" : p.phase === "PRACTISE" ? "in Practise" : p.phase === "PROVE" ? "in Prove" : undefined) : undefined;
    return { ...m, done: !!p?.completedAt, phaseLabel };
  });
  const resume = modules.find((m) => m.available && !m.done && progress.has(m.n)) ?? modules.find((m) => m.available && !m.done) ?? null;
  const profile = enrolment.org.profile;

  return (
    <ConsoleHome
      course="cyber-awareness"
      firmName={enrolment.org.name}
      contactName={profile?.escalationContact ?? enrolment.org.contactName}
      contactRole={profile?.escalationRole ?? enrolment.org.contactRole}
      learnerName={firstNameOf(enrolment.user.name, enrolment.user.email)}
      track={DB_TO_TRACK[enrolment.track]}
      trackLocked={!!enrolment.trackChangedAt}
      modules={modules}
      resumeN={resume?.n ?? null}
      complete={!!enrolment.completedAt}
    />
  );
}
