import { getSchoolContext, type SchoolContext } from "@/app/lib/schoolClasses";
import { closedReason } from "@/app/lib/schoolClosed";
import { courseSlugsFor } from "@/app/lib/schoolStages";
import { PACK_COURSE_SLUG, findPack, type TeacherPack } from "@/app/lib/teacherPacks";

/**
 * May this person open THAT teacher pack?
 *
 * The same check the class page makes, plus one: staff (head or teacher) of
 * a school, the school open, and the school licensed for the pack's course
 * by its stages of education (app/lib/schoolStages.ts). Asked by the pack
 * page and by the printable document alike, so the two can never disagree.
 *
 * A pack that does not exist and a course the school does not run both come
 * back as "missing": a school is not told what another stage would open.
 */
export type PackAccess =
  | { state: "signed-out" }
  | { state: "no-school" }
  | { state: "closed"; school: SchoolContext }
  | { state: "missing"; school: SchoolContext }
  | { state: "open"; school: SchoolContext; pack: TeacherPack };

export async function packAccess(userId: string | null | undefined, course: string, n: string): Promise<PackAccess> {
  if (!userId) return { state: "signed-out" };
  const school = await getSchoolContext(userId);
  if (!school) return { state: "no-school" };
  if (closedReason(school)) return { state: "closed", school };
  const pack = findPack(course, n);
  if (!pack || !courseSlugsFor(school.stages).includes(PACK_COURSE_SLUG[pack.course])) {
    return { state: "missing", school };
  }
  return { state: "open", school, pack };
}
