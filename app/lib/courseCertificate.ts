import { prisma } from "@/app/lib/prisma";
import { makeSerial, fmtDate } from "@/app/lib/aiClearedCertificate";
import { firstNameOf } from "@/app/lib/aiCleared";
import { maySeeClass } from "@/app/lib/schoolClasses";
import { PRO_MODULE_COUNT, PRO_TOPIC_IDS, PRO_TOPIC_MINUTES } from "@/app/pro/learn/proCourse";
import type { CertificateSheet } from "@/app/lib/certificateSheet";

/* Certificates of completion for the courses a person finishes on their own
 * account (Cyber Pro today), as opposed to the firm courses, whose
 * certificates hang off their Enrolment (aiClearedCertificate.ts).
 *
 * EARNED, NEVER MINTED. Nothing about the holder comes from the caller: the
 * name is the account's, the date is the day the course's own progress
 * records say it was finished, and the certificate exists only once those
 * records show the whole course done. The first time a finished course is
 * asked for its certificate a CourseCertificate row is made with a serial,
 * and from then on that row is the certificate: the same serial and the
 * same date on every download.
 *
 * WHO MAY ASK. The learner, for themselves; and a member of staff at the
 * school whose class the learner sits in (the same rule as the Cyber Heroes
 * certificate, certificateAccess.ts), which is how a teacher prints one for
 * a pupil. Anybody else, and anybody asking for a certificate that is not
 * earned, gets the same refusal, so the answer never says whether a pupil
 * exists. Server only. */

export type CourseCertificateKey = "pro";

export const COURSE_CERTIFICATES: Record<CourseCertificateKey, { name: string; prefix: string; page: string; home: string }> = {
  pro: { name: "Cyber Pro", prefix: "AXP", page: "/pro/certificate", home: "/pro/course" },
};

export function isCourseCertificateKey(v: unknown): v is CourseCertificateKey {
  return v === "pro";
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

/** The name a certificate carries. A school pupil's account is named with
 *  their first name only and so is their certificate, as on everything a
 *  pupil sees (pupilName.ts: a family name never goes on a child's screen
 *  or a card). Anyone else: the name on their account. */
async function holderName(user: { id: string; name: string | null; email: string; role: string }): Promise<string> {
  if (user.role === "pupil") {
    const own = await prisma.childProfile.findFirst({ where: { userId: user.id, classId: { not: null } }, select: { name: true } });
    if (own?.name?.trim()) return own.name.trim();
  }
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
    const finishedOn = await proFinishedOn(learnerId);
    if (!finishedOn) return REFUSED;
    cert = await issue(learnerId, args.course, finishedOn);
  }

  return {
    ok: true,
    course: args.course,
    learnerId,
    holder: await holderName(user),
    email: user.role === "pupil" ? null : user.email,
    serial: cert.serial,
    completedAt: cert.completedAt,
    issuedAt: cert.issuedAt,
    forPupil,
  };
}

async function issue(userId: string, course: CourseCertificateKey, completedAt: Date) {
  const prefix = COURSE_CERTIFICATES[course].prefix;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await prisma.courseCertificate.create({ data: { userId, course, serial: makeSerial(prefix), completedAt } });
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

/** The paper for a granted certificate. */
export function courseCertificateSheet(g: Extract<CourseCertificateGrant, { ok: true }>): CertificateSheet {
  return {
    course: "cyber-pro",
    holder: g.holder,
    courseName: COURSE_CERTIFICATES[g.course].name,
    summary: PRO_SUMMARY,
    chips: PRO_CHIPS.map((label) => ({ label, colour: "#b4470f" })),
    facts: [
      { label: "Completed", value: fmtDate(g.completedAt) },
      { label: "Course length", value: hoursLabel(PRO_TOPIC_MINUTES) },
      { label: "Modules", value: `${PRO_MODULE_COUNT} of ${PRO_MODULE_COUNT}` },
      { label: "Serial", value: g.serial },
    ],
    fine: ["Course length is the study time the lessons set out.", "AlgorithmX  ·  algorithmx.io"],
  };
}
