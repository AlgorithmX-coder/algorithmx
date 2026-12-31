import { prisma } from "@/app/lib/prisma";
import { holdsCourse } from "@/app/lib/courseHolder";
import { makeSerial, fmtDate } from "@/app/lib/aiClearedCertificate";
import { firstNameOf } from "@/app/lib/aiCleared";
import { maySeeClass } from "@/app/lib/schoolClasses";
import { PRO_MODULE_COUNT, PRO_TOPIC_IDS, PRO_TOPIC_MINUTES } from "@/app/pro/learn/proCourse";
import { deskCourseFinished, unitCourseFinished } from "@/app/lib/courseCompletion";
import { UNIT_COURSES } from "@/app/lib/unitCourses";
import { DESK_MODULE_COUNT } from "@/app/desk-ready/deskCourse";
import type { CertificateCourse } from "@/app/lib/accreditation";
import type { CertificateSheet } from "@/app/lib/nightCertificate";

/* Certificates of completion for the courses a person finishes on their own
 * account (Cyber Pro, Cyber Explorers, Cyber Ops and Desk Ready), as
 * opposed to the firm courses, whose certificates hang off their Enrolment
 * (aiClearedCertificate.ts).
 *
 * EARNED, NEVER MINTED. Nothing about the holder comes from the caller: the
 * name is the account's (or its child profile's), the date is the day the
 * course's own progress records on the server say it was finished, and the
 * certificate exists only once those records show the whole course done
 * (Pro: ProProgress; Explorers and Ops: CourseUnitCompletion, plus a child's
 * Progress rows; Desk Ready: DeskProgress; see courseCompletion.ts). The
 * first time a finished course is asked for its certificate a
 * CourseCertificate row is made with a serial, and from then on that row is
 * the certificate: the same serial and the same date on every download. That
 * first making needs the learner to hold the course (courseHolder.ts); one
 * already made always opens.
 *
 * WHO MAY ASK. The learner, for themselves; and a member of staff at the
 * school whose class the learner sits in (the same rule as the Cyber Heroes
 * certificate, certificateAccess.ts), which is how a teacher prints one for
 * a pupil. Anybody else, and anybody asking for a certificate that is not
 * earned, gets the same refusal, so the answer never says whether a pupil
 * exists. Server only. */

/* The table also holds one key this file never reads: "ai-fluent-library",
 * AI Fluent's second certificate for a learner who finished the earlier
 * course (fluentLibraryCertificate.ts). Everything here asks for its own
 * keys only, so the two never meet. */
export type CourseCertificateKey = "pro" | "explorers" | "ops" | "desk-ready";

export interface CourseCertificateDef {
  name: string;
  /** The product a learner holds to have one made. */
  product: string;
  /** The serial's prefix. */
  prefix: string;
  /** The certificate page, and the course home it goes back to. */
  page: string;
  home: string;
  /** The course as the paper and the accreditation config know it. */
  sheet: CertificateCourse;
  /** A course children take: the paper carries a first name only. */
  child: boolean;
}

export const COURSE_CERTIFICATES: Record<CourseCertificateKey, CourseCertificateDef> = {
  pro: { name: "Cyber Pro", product: "cyberstart-pro", prefix: "AXP", page: "/pro/certificate", home: "/pro/course", sheet: "cyber-pro", child: false },
  explorers: { name: "Cyber Explorers", product: "cyberexplorers", prefix: "AXE", page: "/explorers/certificate", home: "/explorers", sheet: "cyber-explorers", child: true },
  ops: { name: "Cyber Ops", product: "cyberstart", prefix: "AXO", page: "/operators/certificate", home: "/operators/portfolio", sheet: "cyber-ops", child: true },
  "desk-ready": { name: "Desk Ready", product: "desk-ready", prefix: "AXD", page: "/desk-ready/certificate", home: "/desk-ready/course", sheet: "desk-ready", child: false },
};

export function isCourseCertificateKey(v: unknown): v is CourseCertificateKey {
  return v === "pro" || v === "explorers" || v === "ops" || v === "desk-ready";
}

export type CourseCertificateGrant =
  | {
      ok: true;
      course: CourseCertificateKey;
      learnerId: string;
      holder: string;
      email: string | null;
      serial: string;
      completedAt: Date;
      issuedAt: Date;
      /** True when a teacher is printing a pupil's. */
      forPupil: boolean;
    }
  | { ok: false; reason: "unauthenticated" | "not_found"; error: string };

const REFUSED = { ok: false as const, reason: "not_found" as const, error: "There is no certificate here for you." };

/** The day the learner finished all of Cyber Pro, or null if they have not. */
export async function proFinishedOn(userId: string): Promise<Date | null> {
  const rows = await prisma.proProgress.findMany({
    where: { userId, topicId: { in: [...PRO_TOPIC_IDS] } },
    select: { topicId: true, completedAt: true },
  });
  const have = new Set(rows.map((r) => r.topicId));
  if (!PRO_TOPIC_IDS.every((id) => have.has(id))) return null;
  return rows.reduce<Date>((latest, r) => (r.completedAt > latest ? r.completedAt : latest), rows[0].completedAt);
}

/** Whether this account has a certificate to download for the course: one
 *  already made, or a course they hold and the server has finished. For the screens
 *  that offer the link; reads, never issues. */
export async function certificateAvailable(userId: string, course: CourseCertificateKey): Promise<boolean> {
  if (!userId) return false;
  const made = await prisma.courseCertificate.findUnique({ where: { userId_course: { userId, course } }, select: { id: true } });
  if (made) return true;
  return (await courseFinished(userId, course)) !== null && (await holdsCourse(userId, COURSE_CERTIFICATES[course].product));
}

/** Whether the server holds the whole course finished for this account's
 *  learner, and when; null when it does not. Reads, never issues. */
export async function courseFinished(userId: string, course: CourseCertificateKey): Promise<{ completedAt: Date; childProfileId: string | null } | null> {
  if (!userId) return null;
  if (course === "pro") {
    const at = await proFinishedOn(userId);
    return at ? { completedAt: at, childProfileId: null } : null;
  }
  if (course === "desk-ready") {
    const at = await deskCourseFinished(userId);
    return at ? { completedAt: at, childProfileId: null } : null;
  }
  return unitCourseFinished(userId, course);
}

/** The name a certificate carries. A child's certificate carries a first
 *  name only, as everything a child sees does (pupilName.ts: a family name
 *  never goes on a child's screen or a card): the child profile's name for
 *  a pupil or a child on a family account, and the first word of the
 *  account's name for someone taking a child's course on their own account.
 *  Anyone else: the name on their account. */
async function holderName(user: { id: string; name: string | null; email: string; role: string }, course: CourseCertificateKey, childProfileId: string | null): Promise<string> {
  if (childProfileId) {
    const child = await prisma.childProfile.findUnique({ where: { id: childProfileId }, select: { name: true } });
    const first = child?.name?.trim().split(/\s+/)[0];
    if (first) return first;
  }
  if (user.role === "pupil") {
    const own = await prisma.childProfile.findFirst({ where: { userId: user.id, classId: { not: null } }, select: { name: true } });
    if (own?.name?.trim()) return own.name.trim();
  }
  if (COURSE_CERTIFICATES[course].child) return firstNameOf(user.name, user.email);
  return user.name?.trim() || firstNameOf(user.name, user.email);
}

/** May this caller have this course's certificate for this learner, and is
 *  it earned? Makes the certificate on the first ask. */
export async function courseCertificateFor(args: {
  userId: string;
  course: CourseCertificateKey;
  /** Only a teacher needs this: the pupil's profile id. */
  childProfileId?: string | null;
}): Promise<CourseCertificateGrant> {
  if (!args.userId) return { ok: false, reason: "unauthenticated", error: "Sign in first." };

  let learnerId = args.userId;
  let forPupil = false;
  const childProfileId = args.childProfileId?.trim() || null;
  if (childProfileId) {
    const child = await prisma.childProfile.findUnique({
      where: { id: childProfileId },
      select: { userId: true, class: { select: { orgId: true, teacherId: true } } },
    });
    if (!child) return REFUSED;
    if (child.userId !== args.userId) {
      /* Staff at the school that owns this child's class, asked about the
         child's school rather than the asker's current one. */
      if (!child.class || !(await maySeeClass(args.userId, child.class))) return REFUSED;
      learnerId = child.userId;
      forPupil = true;
    }
  }

  const user = await prisma.user.findUnique({ where: { id: learnerId }, select: { id: true, name: true, email: true, role: true } });
  if (!user) return REFUSED;

  const existing = await prisma.courseCertificate.findUnique({ where: { userId_course: { userId: learnerId, course: args.course } } });
  let cert = existing;
  if (!cert) {
    const finished = await courseFinished(learnerId, args.course);
    if (!finished) return REFUSED;
    /* The learner, not the asker: a teacher prints for a pupil who holds it. */
    if (!(await holdsCourse(learnerId, COURSE_CERTIFICATES[args.course].product))) return REFUSED;
    cert = await issue(learnerId, args.course, finished.completedAt, finished.childProfileId);
  }

  return {
    ok: true,
    course: args.course,
    learnerId,
    holder: await holderName(user, args.course, cert.childProfileId ?? null),
    email: user.role === "pupil" ? null : user.email,
    serial: cert.serial,
    completedAt: cert.completedAt,
    issuedAt: cert.issuedAt,
    forPupil,
  };
}

async function issue(userId: string, course: CourseCertificateKey, completedAt: Date, childProfileId: string | null) {
  const prefix = COURSE_CERTIFICATES[course].prefix;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.courseCertificate.create({
        data: { userId, course, serial: makeSerial(prefix), completedAt, ...(childProfileId ? { childProfileId } : {}) },
      });
    } catch (err) {
      /* Two first downloads at once: the other one made it, so use that. */
      const made = await prisma.courseCertificate.findUnique({ where: { userId_course: { userId, course } } });
      if (made) return made;
      /* Otherwise a serial collision, astronomically unlikely: try again. */
      if (attempt === 4) throw err;
    }
  }
  throw new Error("courseCertificate: could not allocate a serial");
}

/** "29 hours" */
export function hoursLabel(minutes: number): string {
  const h = Math.round(minutes / 60);
  return `${h} hour${h === 1 ? "" : "s"}`;
}

export const PRO_SUMMARY = `All ${PRO_MODULE_COUNT} modules of cyber security from first principles to job-ready: the foundations, how attacks happen, defence and the security operations centre, governance, scripting and the Linux command line, with a hands-on lab in every module.`;

/** The course's four acts, as the chips on the paper and the screen. */
export const PRO_CHIPS = ["FOUNDATIONS", "ATTACKS", "DEFENCE", "GET HIRED"];

const EXPLORERS_CASES = UNIT_COURSES.explorers.units;
export const EXPLORERS_SUMMARY = `All ${EXPLORERS_CASES} cases of Cyber Explorers, each one closed: spotting scams and fake messages, the tricks aimed at people, how the technology really works, and the long game behind an attack.`;
/** The four clearance blocks, as on the mission map. */
export const EXPLORERS_CHIPS = ["SIGNALS", "THE HUMAN FACTOR", "SYSTEMS", "THE LONG GAME"];

const OPS_MODULES = UNIT_COURSES.ops.units;
export const OPS_SUMMARY = `All ${OPS_MODULES} modules of Cyber Ops on a walled training range, with a finding filed for every one: reconnaissance, web attacks, cryptography, forensics, incident response, reporting and AI security.`;
/** The course's six phases, as on the posting. */
export const OPS_CHIPS = ["FOUNDATIONS", "WEB EXPLOITATION", "DATA AND SYSTEMS", "ROLE FLIP", "CAPSTONE", "AI FRONTIER"];

export const DESK_SUMMARY = `All ${DESK_MODULE_COUNT} modules on the practice computer, from the mouse and keyboard to email, spreadsheets, documents and files, the everyday office and getting the job, and the final task, Monday morning at the desk, passed.`;
/** The course's six parts. */
export const DESK_CHIPS = ["GETTING COMFORTABLE", "EMAIL", "SPREADSHEETS", "DOCUMENTS", "THE OFFICE", "THE JOB"];

/** What each course says on its paper and its screen. */
export const COURSE_CERTIFICATE_COPY: Record<CourseCertificateKey, { summary: string; chips: string[]; facts: (g: { completedAt: Date; serial: string }) => { label: string; value: string }[]; fine: string }> = {
  pro: {
    summary: PRO_SUMMARY,
    chips: PRO_CHIPS,
    facts: (g) => [
      { label: "Completed", value: fmtDate(g.completedAt) },
      { label: "Course length", value: hoursLabel(PRO_TOPIC_MINUTES) },
      { label: "Modules", value: `${PRO_MODULE_COUNT} of ${PRO_MODULE_COUNT}` },
      { label: "Serial", value: g.serial },
    ],
    fine: "Course length is the study time the lessons set out.",
  },
  explorers: {
    summary: EXPLORERS_SUMMARY,
    chips: EXPLORERS_CHIPS,
    facts: (g) => [
      { label: "Completed", value: fmtDate(g.completedAt) },
      { label: "Cases closed", value: `${EXPLORERS_CASES} of ${EXPLORERS_CASES}` },
      { label: "Serial", value: g.serial },
    ],
    fine: "Every case is played on practice data in a safe, made-up world.",
  },
  ops: {
    summary: OPS_SUMMARY,
    chips: OPS_CHIPS,
    facts: (g) => [
      { label: "Completed", value: fmtDate(g.completedAt) },
      { label: "Modules", value: `${OPS_MODULES} of ${OPS_MODULES}` },
      { label: "Serial", value: g.serial },
    ],
    fine: "Every module runs inside a walled training range on practice systems.",
  },
  "desk-ready": {
    summary: DESK_SUMMARY,
    chips: DESK_CHIPS,
    facts: (g) => [
      { label: "Completed", value: fmtDate(g.completedAt) },
      { label: "Modules", value: `${DESK_MODULE_COUNT} of ${DESK_MODULE_COUNT}` },
      { label: "Final task", value: "Passed" },
      { label: "Serial", value: g.serial },
    ],
    fine: "Every job is done on a practice computer, with made-up people and data.",
  },
};

/** The certificate for a granted course, on paper and on screen (both
 *  draw this sheet: certificateSheet.ts, NightCertificate.tsx). */
export function courseCertificateSheet(g: Extract<CourseCertificateGrant, { ok: true }>): CertificateSheet {
  const def = COURSE_CERTIFICATES[g.course];
  const copy = COURSE_CERTIFICATE_COPY[g.course];
  return {
    course: def.sheet,
    holder: g.holder,
    courseName: def.name,
    summary: copy.summary,
    chips: copy.chips,
    facts: copy.facts(g),
  };
}
