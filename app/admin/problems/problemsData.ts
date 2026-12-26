import { prisma } from "@/app/lib/prisma";
import {
  REPORT_COURSES,
  REPORT_COURSE_NAME,
  deviceSummary,
  type ReportCourse,
  type ReportKind,
  type ReportStatus,
} from "@/app/lib/problemReport";
import { reporterLine } from "@/app/lib/problemReport.server";
import { displayCourseName } from "../courseNames";

/* The rows behind /admin/problems: the newest reports, each with who sent
 * it in words and how many reports the same screen has had in the last 14
 * days, so a problem many learners hit stands out from a one-off. */

export const REPEAT_WINDOW_DAYS = 14;
const LIST_LIMIT = 500;

export interface ProblemRow {
  id: string;
  createdAt: string;
  course: string;
  courseName: string;
  place: string;
  path: string;
  kind: ReportKind;
  note: string | null;
  status: ReportStatus;
  staffNote: string | null;
  resolvedAt: string | null;
  emailed: boolean;
  who: {
    line: string;
    /** adult: the account holder; pupil: a school pupil; child: a child on a family account. */
    type: "adult" | "pupil" | "child" | "deleted";
    name: string | null;
    email: string | null;
    userId: string | null;
    className: string | null;
    schoolName: string | null;
    schoolSlug: string | null;
  };
  device: string;
  userAgent: string | null;
  viewport: string | null;
  pixelRatio: number | null;
  language: string | null;
  online: boolean | null;
  buildId: string | null;
  /** Reports on this course + screen in the last 14 days, this one included. */
  sameScreen: number;
}

export function courseLabel(course: string): string {
  return (REPORT_COURSES as readonly string[]).includes(course) ? displayCourseName(REPORT_COURSE_NAME[course as ReportCourse]) : course;
}

export async function listProblems(now = new Date()): Promise<ProblemRow[]> {
  const since = new Date(now.getTime() - REPEAT_WINDOW_DAYS * 86_400_000);
  const [rows, groups] = await Promise.all([
    prisma.problemReport.findMany({
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      include: {
        user: { select: { id: true, name: true, email: true, role: true } },
        childProfile: {
          select: { id: true, name: true, familyName: true, class: { select: { id: true, name: true, org: { select: { name: true, slug: true } } } } },
        },
      },
    }),
    prisma.problemReport.groupBy({ by: ["course", "place"], where: { createdAt: { gte: since } }, _count: { _all: true } }),
  ]);
  const repeat = new Map(groups.map((g) => [`${g.course}\u0000${g.place}`, g._count._all]));

  return rows.map((r) => {
    const child = r.childProfile;
    const type: ProblemRow["who"]["type"] = child?.class ? "pupil" : child ? "child" : r.user ? "adult" : "deleted";
    return {
      id: r.id,
      createdAt: r.createdAt.toISOString(),
      course: r.course,
      courseName: courseLabel(r.course),
      place: r.place,
      path: r.path,
      kind: r.kind,
      note: r.note,
      status: r.status,
      staffNote: r.staffNote,
      resolvedAt: r.resolvedAt?.toISOString() ?? null,
      emailed: r.emailedAt !== null,
      who: {
        line: reporterLine({ user: r.user, child }),
        type,
        name: type === "pupil" ? child!.name : r.user?.name ?? null,
        /* A pupil's account address is a made-up one that receives nothing: never shown. */
        email: type === "pupil" ? null : r.user?.email ?? null,
        userId: r.user?.id ?? null,
        className: child?.class?.name ?? null,
        schoolName: child?.class?.org.name ?? null,
        schoolSlug: child?.class?.org.slug ?? null,
      },
      device: deviceSummary({ userAgent: r.userAgent, viewportW: r.viewportW, online: r.online }),
      userAgent: r.userAgent,
      viewport: r.viewportW && r.viewportH ? `${r.viewportW} x ${r.viewportH}` : null,
      pixelRatio: r.pixelRatio,
      language: r.language,
      online: r.online,
      buildId: r.buildId,
      sameScreen: repeat.get(`${r.course}\u0000${r.place}`) ?? 1,
    };
  });
}

/** The four numbers over the list. */
export function summarise(rows: ProblemRow[], now = Date.now()): { fresh: number; looking: number; thisWeek: number; repeated: number } {
  const weekAgo = now - 7 * 86_400_000;
  return {
    fresh: rows.filter((r) => r.status === "NEW").length,
    looking: rows.filter((r) => r.status === "LOOKING").length,
    thisWeek: rows.filter((r) => new Date(r.createdAt).getTime() >= weekAgo).length,
    repeated: new Set(rows.filter((r) => r.sameScreen > 1).map((r) => `${r.course}|${r.place}`)).size,
  };
}
