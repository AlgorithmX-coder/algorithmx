import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { courseSignInUrl } from "@/app/lib/courseAccess";
import { accreditationsFor } from "@/app/lib/accreditation";
import { sheetAccreditation } from "@/app/lib/nightCertificate";
import { COURSE_CERTIFICATES, courseCertificateFor, courseCertificateSheet } from "@/app/lib/courseCertificate";
import LightTable from "@/app/ai-cleared/certificate/LightTable";

/**
 * /pro/certificate: the Cyber Pro certificate of completion, for a learner
 * whose account shows every module finished. The facts are the database's
 * (courseCertificate.ts); anyone without a certificate goes back to the
 * course hub. The screen is the shared "Light Table" in Cyber Pro's ember
 * on graphite, carrying the Night foil certificate from the same sheet the
 * PDF draws (courseCertificateSheet).
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your certificate | Cyber Pro",
  robots: { index: false, follow: false },
};

export default async function ProCertificatePage() {
  const session = await auth();
  if (!session?.user?.id) redirect(courseSignInUrl("cyberstart-pro", "/pro/certificate"));
  const grant = await courseCertificateFor({ userId: session.user.id, course: "pro" });
  if (!grant.ok) redirect(COURSE_CERTIFICATES.pro.home);
  const sheet = courseCertificateSheet(grant);

  return (
    <LightTable
      look="pro"
      name="Cyber Pro"
      brand="CYBER PRO"
      doneName="job-ready"
      base={COURSE_CERTIFICATES.pro.home}
      holder={grant.holder}
      firm={null}
      email={grant.email}
      facts={sheet.facts}
      serial={grant.serial}
      valid
      sheet={{ ...sheet, accreditation: sheetAccreditation(accreditationsFor("cyber-pro")) }}
      lead="Every module done. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download."
      note="Course length is the study time the lessons set out. The certificate stays on your account, so you can download it again at any time."
      download="/api/course-certificate?course=pro"
      emailPost={{ url: "/api/course-certificate", body: { course: "pro" } }}
      foot={["Cyber Pro by AlgorithmX. Every lab runs in your browser on practice data."]}
      ask={{ label: "Questions about your certificate:", address: "support@algorithmx.co.uk" }}
      /* the note above already says what the course length is */
      fine={[]}
    />
  );
}
