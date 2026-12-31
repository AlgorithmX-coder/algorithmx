import { prisma } from "@/app/lib/prisma";
import { hasEntitlement } from "@/app/lib/entitlements";
import { isCourseSlug } from "@/app/ai-cleared/engine/courses";
import type { ResumeCourse } from "@/app/lib/resumePoint";

/**
 * Does this account hold this course? The yes or no behind every save,
 * finish, first certificate and AI practice reply, for routes and server
 * actions, which answer rather than redirect.
 *
 * It asks what the course's own pages ask, never a second rule:
 *
 *   - Cyber Heroes, Explorers, Ops, Pro and Desk Ready: the entitlement, as
 *     requireCourse does (app/lib/courseAccess.ts). That covers a purchase,
 *     a staff or tester grant, and a school place while the school's access
 *     is open. Opening the course page comes first, so a tester who is given
 *     the course at the page already holds it by the time anything saves.
 *   - AI Cleared, AI Fluent and Cyber Awareness: the entitlement and an
 *     enrolment, as the module page does (app/corporate-v2/live/modulePage.tsx).
 *     That covers a company seat and a course bought for oneself.
 *
 * Throws when the database cannot answer: that is not a no, so the caller
 * reports a failed save and the client tries again. Server only.
 */
export async function holdsCourse(userId: string, slug: string): Promise<boolean> {
  if (!(await hasEntitlement(userId, slug))) return false;
  if (!isCourseSlug(slug)) return true;
  return (await prisma.enrolment.findFirst({ where: { userId, product: { slug } }, select: { id: true } })) !== null;
}

/** The product each ResumePoint course key belongs to. */
export const RESUME_COURSE_PRODUCT: Record<ResumeCourse, string> = {
  explorers: "cyberexplorers",
  ops: "cyberstart",
  pro: "cyberstart-pro",
  "heroes-ext": "cyber-heroes",
  "ai-cleared": "ai-cleared",
  "ai-fluent": "ai-fluent",
  "cyber-awareness": "cyber-awareness",
};

/** What a signed-in account without the course is answered with. */
export const NOT_YOUR_COURSE = "This course is not on your account.";
