import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { getEnrolment } from "@/app/lib/aiCleared";
import { certCopyFor, issueCertificate } from "@/app/lib/aiClearedCertificate";
import { enrolmentHolder, sheetForEnrolment } from "@/app/lib/enrolmentCertificate";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { accreditationsFor } from "@/app/lib/accreditation";
import { sheetAccreditation } from "@/app/lib/nightCertificate";
import { COURSES, type CertifiedCourseSlug } from "../engine/courses";
import { courseNoteFor } from "../engine/courseNote";
import { certificateEditionOf } from "@/app/ai-fluent/library/editions";
import { libraryCertificateFor, librarySheet } from "@/app/lib/fluentLibraryCertificate";
import LightTable, { type LightTableLook } from "./LightTable";

const LOOK: Record<CertifiedCourseSlug, LightTableLook> = { "ai-cleared": "cleared", "ai-fluent": "fluent", "cyber-awareness": "awareness" };

/* The certificate screen for a firm course, with the download.
 *
 * A learner whose enrolment the server has recorded as complete gets theirs
 * here, on every course (owner, 2026-12-08); the course home and the final
 * result screen link here once the course is complete. Anyone without a
 * certificate goes back to their course.
 *
 * The page is the round 6 "Light Table" (LightTable.tsx) with the Night
 * foil certificate on it, drawn from the same sheet as the PDF
 * (sheetForEnrolment); the gates, the lookups and the facts are the
 * database's.
 *
 * AI Fluent edition 3 (finished the earlier course, moved to the library)
 * can hold two: the earlier course's, and the library's once that is
 * finished too (fluentLibraryCertificate.ts). Both are offered, each by
 * its label; the library's shows unless `which` is "earlier". */
export default async function CertificateView({ course, which }: { course: CertifiedCourseSlug; which?: string }) {
  const c = COURSES[course];
  const session = await auth();
  if (!session?.user?.id) redirect(`/login?callbackUrl=${encodeURIComponent(`${c.base}/certificate`)}`);
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) redirect(c.home);

  const holder = enrolmentHolder(enrolment);

  /* Made on the first visit once the course is complete, or found if made
   * before. Without one there is nothing to show: back to
   * the course, where completion is shown module by module. */
  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) redirect(c.home);

  const libraryCert = course === "ai-fluent" ? await libraryCertificateFor({ userId: session.user.id, edition: enrolment.edition, modules: enrolment.modules }) : null;
  const earlierAsked = which === "earlier";
  const switcher = libraryCert
    ? [
        { label: c.name, href: `${c.base}/certificate`, current: !earlierAsked },
        { label: `${c.name} (earlier course)`, href: `${c.base}/certificate?c=earlier`, current: earlierAsked },
      ]
    : undefined;
  if (libraryCert && !earlierAsked) {
    const libFirm = isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name;
    const libSheet = librarySheet(enrolment, holder, libraryCert);
    const libCopy = certCopyFor("ai-fluent", { edition: 2, completedAt: libraryCert.completedAt, issuedAt: libraryCert.issuedAt, modules: enrolment.modules });
    return (
      <LightTable
        look={LOOK[course]}
        name={c.name}
        brand={c.brand}
        doneName={c.doneName}
        base={c.home}
        holder={holder}
        firm={libFirm}
        email={enrolment.user.email}
        facts={libSheet.facts}
        serial={libraryCert.serial}
        valid={libraryCert.expiresAt > new Date()}
        sheet={{ ...libSheet, accreditation: sheetAccreditation(accreditationsFor(course)) }}
        listed={libSheet.listed?.items}
        lead="The core, your chosen modules and the final assessment, all passed. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download."
        note={`Valid for twelve months from the day it was issued.${libFirm ? " Every module you finished is on your record." : ""}`}
        download={`/api/ai-cleared/certificate?course=${course}&c=library`}
        emailPost={{ url: "/api/ai-cleared/certificate", body: { course, c: "library" } }}
        foot={[courseNoteFor(true)]}
        ask={{ label: "Questions about your seat:", address: "admissions@algorithmx.co.uk" }}
        fine={[libCopy.fine]}
        switcher={switcher}
      />
    );
  }

  const valid = issued.expiresAt > new Date();
  /* Each course's own rule (certCopyFor): AI Fluent's edition 2 names the
   * modules passed, AI Cleared says five or seven by what was done by the
   * completion date, everything else the course's own words. */
  const copy = certCopyFor(course, { edition: enrolment.edition, completedAt: enrolment.completedAt, issuedAt: issued.issuedAt, modules: enrolment.modules });
  /* a library certificate; edition 3 keeps the earlier course's */
  const library = course === "ai-fluent" && certificateEditionOf(enrolment.edition) === 2;
  const firm = isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name;
  /* the certificate, exactly as the PDF draws it, and its facts in the card */
  const sheet = sheetForEnrolment(course, enrolment, issued);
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
      facts={sheet.facts}
      serial={issued.serial}
      valid={valid}
      sheet={{ ...sheet, accreditation: sheetAccreditation(accreditationsFor(course)) }}
      listed={sheet.listed?.items}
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
      foot={[courseNoteFor(library)]}
      ask={{ label: "Questions about your seat:", address: "admissions@algorithmx.co.uk" }}
      fine={[copy.fine]}
      switcher={switcher}
    />
  );
}
