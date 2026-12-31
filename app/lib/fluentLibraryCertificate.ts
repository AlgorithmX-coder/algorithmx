import { prisma } from "@/app/lib/prisma";
import { holdsCourse } from "@/app/lib/courseHolder";
import { CERTIFICATE_MONTHS, enrolmentCertificateSheet, makeSerial } from "@/app/lib/aiClearedCertificate";
import { editionTwoComplete, hasEarlierCourseCertificate } from "@/app/ai-fluent/library/editions";
import { FINISH_MODULE, libraryModule } from "@/app/ai-fluent/library/catalogue";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import type { CertificateSheet } from "@/app/lib/nightCertificate";

/* AI Fluent's second certificate, for a learner on edition 3: they finished
 * (or were certified on) the earlier nine-module course, were moved to the
 * library on 2026-12-24, and have now finished the library too (owner,
 * 2026-12-24). Their earlier certificate (the Certificate row on their
 * enrolment) stays exactly as it was; this one is a second certificate
 * with the library's words, its own serial and the day they finished the
 * library.
 *
 * Kept in CourseCertificate under its own course key, LIBRARY_CERT_COURSE,
 * which no other course uses and no other code reads (courseCertificate.ts
 * only ever asks for its own four keys). No schema change: the score and
 * the expiry are worked out the same way every time, from the finish
 * module's saved score and from the day it was issued.
 *
 * Earned, never minted: made the first time it is asked for, once the
 * server's module rows show the library complete (editionTwoComplete), and
 * from then on the same serial and date on every view. It never touches
 * the enrolment's completedAt or finalScore, nor the earlier certificate.
 * An edition 2 learner never has one: their one certificate is already the
 * library's. Server only. */

export const LIBRARY_CERT_COURSE = "ai-fluent-library";
/* The AI Fluent prefix, so the staff lookup by serial knows the course. */
export const LIBRARY_CERT_PREFIX = "AXF";

type Row = { module: number; completedAt: Date | null; proveScore?: number | null; proveTotal?: number | null };

/** The day the library was finished: the moment the passed library modules
 *  first met the completion rule (editionTwoComplete), going through them
 *  in the order they were passed. Null while it is not finished. The nine
 *  earlier modules never count. */
export function libraryFinishedOn(rows: readonly Row[]): Date | null {
  const passed = rows
    .filter((r): r is Row & { completedAt: Date } => !!r.completedAt && !!libraryModule(r.module))
    .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());
  const done: number[] = [];
  for (const r of passed) {
    done.push(r.module);
    if (editionTwoComplete(done)) return r.completedAt;
  }
  return null;
}

/** The final assessment score, as a percentage: the finish module's Prove. */
export function libraryFinalScore(rows: readonly Row[]): number {
  const fin = rows.find((r) => r.module === FINISH_MODULE);
  return fin?.proveScore != null && fin.proveTotal ? Math.round((fin.proveScore / fin.proveTotal) * 100) : 0;
}

/** Valid for the same twelve months as every company certificate, from the
 *  day it was issued (issueCertificate). */
export function libraryExpiresAt(issuedAt: Date): Date {
  const at = new Date(issuedAt);
  at.setMonth(at.getMonth() + CERTIFICATE_MONTHS);
  return at;
}

export type LibraryCertificate = { serial: string; completedAt: Date; issuedAt: Date; expiresAt: Date; score: number };

type LibraryEnrolment = { userId: string; edition: number | null | undefined; modules: readonly Row[] };

const asCertificate = (c: { serial: string; completedAt: Date; issuedAt: Date }, rows: readonly Row[]): LibraryCertificate => ({
  serial: c.serial,
  completedAt: c.completedAt,
  issuedAt: c.issuedAt,
  expiresAt: libraryExpiresAt(c.issuedAt),
  score: libraryFinalScore(rows),
});

/** The learner's library certificate: found if made before, made now if
 *  the library is finished, null otherwise (and always null off edition 3). */
export async function libraryCertificateFor(e: LibraryEnrolment): Promise<LibraryCertificate | null> {
  if (!hasEarlierCourseCertificate(e.edition)) return null;
  const key = { userId_course: { userId: e.userId, course: LIBRARY_CERT_COURSE } };
  const made = await prisma.courseCertificate.findUnique({ where: key });
  if (made) return asCertificate(made, e.modules);
  const finishedAt = libraryFinishedOn(e.modules);
  if (!finishedAt) return null;
  /* The first issue is for someone who holds the course; one already made always opens. */
  if (!(await holdsCourse(e.userId, "ai-fluent"))) return null;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const c = await prisma.courseCertificate.create({ data: { userId: e.userId, course: LIBRARY_CERT_COURSE, serial: makeSerial(LIBRARY_CERT_PREFIX), completedAt: finishedAt } });
      return asCertificate(c, e.modules);
    } catch (err) {
      /* Two first views at once: the other one made it, so use that. */
      const other = await prisma.courseCertificate.findUnique({ where: key });
      if (other) return asCertificate(other, e.modules);
      /* Otherwise a serial collision, astronomically unlikely: try again. */
      if (attempt === 4) throw err;
    }
  }
  throw new Error("fluentLibraryCertificate: could not allocate a serial");
}

/** The certificate, on paper and on screen: the same company sheet as an
 *  edition 2 library certificate (sheetForEnrolment), listing the library
 *  modules passed by the day the library was finished. */
export function librarySheet(
  e: { org: { name: string; slug: string }; modules: readonly Row[] },
  holder: string,
  cert: LibraryCertificate,
): CertificateSheet {
  return enrolmentCertificateSheet({
    course: "ai-fluent",
    holder,
    /* an individual learner has no company to name */
    firm: isIndividualLearnersOrg(e.org) ? null : e.org.name,
    /* the library has no desks */
    track: null,
    completedAt: cert.completedAt,
    issuedAt: cert.issuedAt,
    expiresAt: cert.expiresAt,
    serial: cert.serial,
    /* the words: the library's (edition 2), by what was passed by that day */
    edition: 2,
    modules: e.modules,
  });
}

/** For the staff lookup by serial: a library certificate and whose it is. */
export async function libraryCertificateBySerial(serial: string) {
  const c = await prisma.courseCertificate.findUnique({ where: { serial } });
  if (!c || c.course !== LIBRARY_CERT_COURSE) return null;
  const enrolment = await prisma.enrolment.findFirst({
    where: { userId: c.userId, product: { slug: "ai-fluent" } },
    include: { org: true, user: true, modules: true },
  });
  if (!enrolment) return null;
  return { cert: asCertificate(c, enrolment.modules), enrolment };
}
