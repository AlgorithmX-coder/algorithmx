import { DB_TO_TRACK, firstNameOf, type EnrolmentWithOrg } from "@/app/lib/aiCleared";
import { enrolmentCertificateSheet } from "@/app/lib/aiClearedCertificate";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { certificateEditionOf } from "@/app/ai-fluent/library/editions";
import { COURSES, type CertifiedCourseSlug } from "@/app/ai-cleared/engine/courses";
import { TRACK_LABEL } from "@/app/ai-cleared/engine/types";
import type { CertificateSheet } from "@/app/lib/nightCertificate";

/* One company-course certificate, worked out once for both drawings: the
 * PDF route (app/api/ai-cleared/certificate) and the certificate screen
 * (app/ai-cleared/certificate/CertificateView.tsx) call this with the same
 * enrolment and the same issued certificate, so the paper and the screen
 * can never say different things. Server only. */

/** The name on the certificate: the account's, or its first name. */
export function enrolmentHolder(enrolment: Pick<EnrolmentWithOrg, "user">): string {
  return enrolment.user.name?.trim() || firstNameOf(enrolment.user.name, enrolment.user.email);
}

export function sheetForEnrolment(
  course: CertifiedCourseSlug,
  enrolment: Pick<EnrolmentWithOrg, "user" | "org" | "track" | "completedAt" | "edition" | "modules">,
  issued: { serial: string; issuedAt: Date; expiresAt: Date },
): CertificateSheet {
  /* a library certificate; edition 3 keeps the earlier course's, desk and all */
  const library = course === "ai-fluent" && certificateEditionOf(enrolment.edition) === 2;
  return enrolmentCertificateSheet({
    course,
    holder: enrolmentHolder(enrolment),
    /* an individual learner has no company to name */
    firm: isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name,
    /* the library (AI Fluent edition 2) has no desks */
    track: COURSES[course].deskPractice && !library ? TRACK_LABEL[DB_TO_TRACK[enrolment.track]] : null,
    completedAt: enrolment.completedAt,
    issuedAt: issued.issuedAt,
    expiresAt: issued.expiresAt,
    serial: issued.serial,
    /* the words: each course's own rule (certCopyFor) */
    edition: enrolment.edition,
    modules: enrolment.modules,
  });
}
