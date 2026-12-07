import type { Metadata } from "next";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { AI_CLEARED_SLUG, getEnrolments } from "@/app/lib/aiCleared";
import CourseLanding from "@/app/components/course-landing/CourseLanding";
import { landingModules } from "@/app/components/course-landing/landingModules";
import { LANDING } from "@/app/components/course-landing/landingContent";

/* /ai-cleared: the AI Cleared landing, for everyone (owner, 2026-12-07:
 * like Desk Ready, the course has its own landing). The course home is at
 * /ai-cleared/course, where staff, firm admins and firm members are sent on
 * as before. Someone who already holds the course is offered the way in. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = LANDING["ai-cleared"].meta;

export default async function AiClearedLanding() {
  const modules = landingModules("ai-cleared");
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return <CourseLanding slug="ai-cleared" modules={modules} />;
  const [entitled, { cleared }] = await Promise.all([hasEntitlement(userId, AI_CLEARED_SLUG), getEnrolments(userId)]);
  return <CourseLanding slug="ai-cleared" modules={modules} signedIn hasCourse={entitled || !!cleared} />;
}
