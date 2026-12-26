/* Teacher packs: one printable lesson plan per Cyber Heroes week and per
 * Cyber Explorers case, served to signed-in staff of a school that runs the
 * course (see app/lib/teacherPackAccess.ts).
 *
 * Pure data and no HTML, so the class page can list the packs without
 * pulling a megabyte of pack into its bundle. Each pack's document is loaded
 * only when it is asked for.
 *
 * To add a pack: write its finished HTML, run
 *   node scripts/teacher-pack-module.mjs <pack.html> <heroes|explorers> <n>
 * and add one line to PACKS below. The class page panel, the pack page and
 * the printable document all follow this list. */

/** The two teacher-led courses, as they appear in a pack address. */
export const PACK_COURSES = ["heroes", "explorers"] as const;
export type PackCourse = (typeof PACK_COURSES)[number];

/** The catalogue slug each pack course belongs to (Product.slug). */
export const PACK_COURSE_SLUG: Record<PackCourse, string> = {
  heroes: "cyber-heroes",
  explorers: "cyberexplorers",
};

export interface TeacherPack {
  course: PackCourse;
  /** The week (Cyber Heroes) or case (Cyber Explorers) it teaches. */
  n: number;
  /** As the teacher sees it: "Week 1: Passwords, The Secret Code". */
  title: string;
  /** One line, under the title. */
  summary: string;
  /** A4 pages when printed. */
  pages: number;
  load: () => Promise<string>;
}

const SUMMARY = "A 1-hour lesson plan, with a club extension for 2-hour sessions.";

export const PACKS: readonly TeacherPack[] = [
  { course: "heroes", n: 1, title: "Week 1: Passwords, The Secret Code", summary: SUMMARY, pages: 10, load: () => import("./content/heroes-01").then((m) => m.default) },
  { course: "explorers", n: 1, title: "Case 001: Phishing", summary: SUMMARY, pages: 11, load: () => import("./content/explorers-01").then((m) => m.default) },
];

export function isPackCourse(v: unknown): v is PackCourse {
  return typeof v === "string" && (PACK_COURSES as readonly string[]).includes(v);
}

/** The pack course for a catalogue slug, or null for a course with no packs. */
export function packCourseFor(courseSlug: string): PackCourse | null {
  return PACK_COURSES.find((c) => PACK_COURSE_SLUG[c] === courseSlug) ?? null;
}

/** The packs that exist for a course, in lesson order. */
export function packsFor(course: PackCourse): TeacherPack[] {
  return PACKS.filter((p) => p.course === course).sort((a, b) => a.n - b.n);
}

/** One pack from the address parts, or null. Only plain whole numbers match. */
export function findPack(course: string, n: string): TeacherPack | null {
  if (!isPackCourse(course) || !/^[1-9]\d{0,1}$/.test(n)) return null;
  return PACKS.find((p) => p.course === course && p.n === Number(n)) ?? null;
}

/** The course's name for a teacher: "Cyber Heroes". */
export const PACK_COURSE_NAME: Record<PackCourse, string> = {
  heroes: "Cyber Heroes",
  explorers: "Cyber Explorers",
};

export function packHref(p: Pick<TeacherPack, "course" | "n">): string {
  return `/schools/packs/${p.course}/${p.n}`;
}

/** The pack on its own, as printed. */
export function packDocumentHref(p: Pick<TeacherPack, "course" | "n">): string {
  return `${packHref(p)}/document`;
}
