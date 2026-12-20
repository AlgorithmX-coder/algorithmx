import type { CourseSlug } from "@/app/ai-cleared/engine/courses";
import { moduleListFor } from "@/app/lib/courseModules";
import { isAddon } from "@/app/ai-cleared/manifests";
import { editionOf, isModuleInEdition } from "@/app/ai-fluent/library/editions";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "@/app/ai-fluent/library/switch";

/* The server's side of the AI Fluent library: the developer preview, the
 * edition a new enrolment gets, and the one check every route makes on a
 * module number. Server only: it reads the environment. */

/* Every library module shown as available, so the picker can be seen full
 * on a developer's machine before the modules are written. Only outside
 * production, and only when FLUENT_LIBRARY_PREVIEW=1 is set: a production
 * build (the live site and every preview deploy) never turns it on. */
export function libraryPreview(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.FLUENT_LIBRARY_PREVIEW === "1";
}

/* The edition a new enrolment on this course is made with. Only AI Fluent
 * has editions; everything else is 1, the column's default. */
export function newEnrolmentEdition(slug: string, on: boolean = FLUENT_LIBRARY_FOR_NEW_ENROLMENTS): 1 | 2 {
  return slug === "ai-fluent" && on ? 2 : 1;
}

/* Whether a module number a request carries is one this learner's course
 * has: the course's own list, AI Cleared's optional add-ons, and on AI
 * Fluent the list for the enrolment's edition. The browser never decides
 * this. */
export function moduleAllowed(course: CourseSlug, edition: number | null | undefined, n: number, preview: boolean = libraryPreview()): boolean {
  if (!Number.isInteger(n)) return false;
  if (course === "ai-fluent") return isModuleInEdition(editionOf(edition), n, preview);
  if (course === "ai-cleared" && isAddon(n)) return true;
  return moduleListFor(course).some((m) => m.n === n);
}
