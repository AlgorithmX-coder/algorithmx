import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getEnrolment, firstNameOf, DB_TO_TRACK } from "@/app/lib/aiCleared";
import { certCopyFor, fmtDate, issueCertificate } from "@/app/lib/aiClearedCertificate";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { accreditationShown, accreditationsFor } from "@/app/lib/accreditation";
import { COURSES, type CertifiedCourseSlug } from "../engine/courses";
import { courseNoteFor } from "../engine/courseNote";
import { editionOf } from "@/app/ai-fluent/library/editions";
import { TRACK_LABEL } from "../engine/types";
import LightTable, { type LightTableLook } from "./LightTable";

const LOOK: Record<CertifiedCourseSlug, LightTableLook> = { "ai-cleared": "cleared", "ai-fluent": "fluent", "cyber-awareness": "awareness" };

/* The certificate screen for a firm course, with the download.
 *
 * A learner whose enrolment the server has recorded as complete gets theirs
 * here, on every course (owner, 2026-12-08); the course home and the final
 * result screen link here once the course is complete. Anyone without a
 * certificate goes back to their course.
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

  /* Made on the first visit once the course is complete, or found if made
   * before. Without one there is nothing to show: back to
   * the course, where completion is shown module by module. */
  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) redirect(c.home);

  const valid = issued.expiresAt > new Date();
  /* Each course's own rule (certCopyFor): AI Fluent's edition 2 names the
   * modules passed, AI Cleared says five or seven by what was done by the
   * completion date, everything else the course's own words. */
  const copy = certCopyFor(course, { edition: enrolment.edition, completedAt: enrolment.completedAt, issuedAt: issued.issuedAt, modules: enrolment.modules });
  const library = course === "ai-fluent" && editionOf(enrolment.edition) === 2;
  const firm = isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name;
  const facts = [
    /* the library (AI Fluent edition 2) has no desks; it gives the study time instead */
    ...(c.deskPractice && !library ? [{ label: "Track", value: TRACK_LABEL[DB_TO_TRACK[enrolment.track]] }] : []),
    ...(library ? [{ label: "Study time", value: copy.length }] : []),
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
      listed={copy.listed}
      lead={library
        ? "The core, your chosen modules and the final assessment, all passed. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download."
        : c.certificate
        ? "Every module done. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download."
        : "Every module done and the final assessment passed. The certificate was issued to you and is yours to download; it carries its own serial."}
      note={c.certificate
        ? `Valid for twelve months from the day it was issued.${firm ? " Every module you finished is on your record." : ""}`
        : "Valid for twelve months from the day it was issued. The course no longer issues new certificates; every module you finish stays on your record."}
      download={`/api/ai-cleared/certificate?course=${course}`}
      emailPost={{ url: "/api/ai-cleared/certificate", body: { course } }}
      accreditation={accreditationsFor(course).map(accreditationShown)}
      foot={[courseNoteFor(library)]}
      ask={{ label: "Questions about your seat:", address: "admissions@algorithmx.co.uk" }}
      fine={[copy.fine, "AlgorithmX · algorithmx.io · admissions@algorithmx.co.uk"]}
    />
  );
}
