import type { Metadata } from "next";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { CYBER_AWARENESS_SLUG, getEnrolment } from "@/app/lib/aiCleared";
import CourseLanding from "@/app/components/course-landing/CourseLanding";
import { landingModules } from "@/app/components/course-landing/landingModules";
import { LANDING } from "@/app/components/course-landing/landingContent";

/* /cyber-awareness: the Cyber Awareness landing, for everyone (owner,
 * 2026-12-07: like Desk Ready, the course has its own landing). The course
 * home is at /cyber-awareness/course. Someone who already holds the course
 * is offered the way in. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = LANDING["cyber-awareness"].meta;

export default async function CyberAwarenessLanding() {
  const modules = landingModules("cyber-awareness");
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return <CourseLanding slug="cyber-awareness" modules={modules} />;
  const [entitled, enrolment] = await Promise.all([hasEntitlement(userId, CYBER_AWARENESS_SLUG), getEnrolment(userId, "cyber-awareness")]);
  return <CourseLanding slug="cyber-awareness" modules={modules} signedIn hasCourse={entitled || !!enrolment} />;
}
