import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getEnrolment, firstNameOf, DB_TO_TRACK } from "@/app/lib/aiCleared";
import { CERT_COPY, fmtDate, issueCertificate } from "@/app/lib/aiClearedCertificate";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { accreditationLine, accreditationsFor } from "@/app/lib/accreditation";
import { COURSES, type CertifiedCourseSlug } from "../engine/courses";
import { TRACK_LABEL } from "../engine/types";
import LightTable, { type LightTableLook } from "./LightTable";

const LOOK: Record<CertifiedCourseSlug, LightTableLook> = { "ai-cleared": "cleared", "ai-fluent": "fluent", "cyber-awareness": "awareness" };

/* The certificate screen for a firm course, with the download.
 *
 * Cyber Awareness: a learner who has finished every module gets theirs here
 * (owner, 2026-12-08); the course home links here once the course is
 * complete. AI Cleared and AI Fluent: no new certificate issues
 * (2026-11-09), so this only shows one issued before then. Anyone without
 * a certificate goes back to their course.
 *
 * The page is the round 6 "Light Table" (LightTable.tsx); the gates, the
 * lookups and the facts are the database's. */
export default async function CertificateView({ course }: { course: CertifiedCourseSlug }) {
  const c = COURSES[course];
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${c.base}/certificate`)}`);
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) redirect(c.home);

  const holder = enrolment.user.name?.trim() || firstNameOf(enrolment.user.name, enrolment.user.email);

  /* Made on the first visit once the course is complete (Cyber Awareness),
   * or found if made before. Without one there is nothing to show: back to
   * the course, where completion is shown module by module. */
  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) redirect(c.home);

  const valid = issued.expiresAt > new Date();
  const copy = CERT_COPY[course];
  const firm = isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name;
  const facts = [
    ...(c.deskPractice ? [{ label: "Track", value: TRACK_LABEL[DB_TO_TRACK[enrolment.track]] }] : []),
    { label: "Completed", value: fmtDate(enrolment.completedAt ?? issued.issuedAt) },
    { label: "Valid until", value: fmtDate(issued.expiresAt) },
    { label: "Serial", value: issued.serial },
  ];
  return (
    <LightTable
      look={LOOK[course]}
      name={c.name}
      brand={c.brand}
      doneName={c.doneName}
      base={c.home}
      holder={holder}
      firm={firm}
      email={enrolment.user.email}
      facts={facts}
      serial={issued.serial}
      valid={valid}
      completed={copy.completed}
      chips={copy.chips}
      lead={c.certificate
        ? "Every module done. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download."
        : "Every module done and the final assessment passed. The certificate was issued to you and is yours to download; it carries its own serial."}
      note={c.certificate
        ? `Valid for twelve months from the day it was issued.${firm ? " Every module you finished is on your firm's training register." : ""}`
        : "Valid for twelve months from the day it was issued. The course no longer issues new certificates; every module you finish stays on your firm's training register."}
      download={`/api/ai-cleared/certificate?course=${course}`}
      emailPost={{ url: "/api/ai-cleared/certificate", body: { course } }}
      accreditation={accreditationsFor(course).map(accreditationLine)}
      foot={["Nothing in the course is real data, and practice chats are never stored."]}
      ask={{ label: "Questions about your seat:", address: "admissions@algorithmx.co.uk" }}
      fine={[copy.fine, "AlgorithmX · algorithmx.io · admissions@algorithmx.co.uk"]}
    />
  );
}
