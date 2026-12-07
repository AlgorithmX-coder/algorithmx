import type { Metadata } from "next";
import { auth } from "@/app/lib/auth";
import { hasEntitlement } from "@/app/lib/entitlements";
import { AI_FLUENT_SLUG, getEnrolments } from "@/app/lib/aiCleared";
import CourseLanding from "@/app/components/course-landing/CourseLanding";
import { landingModules } from "@/app/components/course-landing/landingModules";
import { LANDING } from "@/app/components/course-landing/landingContent";

/* /ai-fluent: the AI Fluent landing, for everyone (owner, 2026-12-07: like
 * Desk Ready, the course has its own landing). The course home is at
 * /ai-fluent/course, where firm members, admins and staff are sent on as
 * before. Someone who already holds the course is offered the way in. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = LANDING["ai-fluent"].meta;

export default async function AiFluentLanding() {
  const modules = landingModules("ai-fluent");
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return <CourseLanding slug="ai-fluent" modules={modules} />;
  const [entitled, { fluent }] = await Promise.all([hasEntitlement(userId, AI_FLUENT_SLUG), getEnrolments(userId)]);
  return <CourseLanding slug="ai-fluent" modules={modules} signedIn hasCourse={entitled || !!fluent} />;
}
