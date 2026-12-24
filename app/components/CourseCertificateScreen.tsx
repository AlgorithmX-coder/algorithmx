import { redirect } from "next/navigation";
import { auth } from "@/app/lib/auth";
import { courseSignInUrl, type ConsumerCourseSlug } from "@/app/lib/courseAccess";
import { accreditationsFor } from "@/app/lib/accreditation";
import { sheetAccreditation } from "@/app/lib/nightCertificate";
import { COURSE_CERTIFICATES, COURSE_CERTIFICATE_COPY, courseCertificateFor, courseCertificateSheet, type CourseCertificateKey } from "@/app/lib/courseCertificate";
import LightTable, { type LightTableLook } from "@/app/ai-cleared/certificate/LightTable";

/* The certificate page for Cyber Explorers, Cyber Ops and Desk Ready: the
 * shared "Light Table" in the course's own night palette, carrying the
 * Night foil certificate from the same sheet the PDF draws
 * (courseCertificateSheet), with the PDF and the email copy. Everything on it is the database's (courseCertificate.ts);
 * the certificate is made on the first visit once the server holds the
 * whole course finished, and anyone without one goes back to the course
 * home. Cyber Pro keeps its own page (app/pro/certificate). */

const SCREEN: Record<Exclude<CourseCertificateKey, "pro">, { look: LightTableLook; brand: string; doneName: string; signIn: ConsumerCourseSlug; lead: string; foot: string }> = {
  explorers: {
    look: "explorers",
    brand: "CYBER EXPLORERS",
    doneName: "a Cyber Explorer",
    signIn: "cyberexplorers",
    lead: "Every case closed. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download.",
    foot: "Cyber Explorers by AlgorithmX. Every case is played on practice data.",
  },
  ops: {
    look: "ops",
    brand: "CYBER OPS",
    doneName: "a Cyber Operator",
    signIn: "cyberstart",
    lead: "Every module cleared and a finding filed for each. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download.",
    foot: "Cyber Ops by AlgorithmX. Every module runs inside a walled training range.",
  },
  "desk-ready": {
    look: "desk",
    brand: "DESK READY",
    doneName: "Desk Ready",
    signIn: "desk-ready",
    lead: "Every module done and the final task passed. Your certificate carries your name, the day you finished and its own serial number, and it is yours to download.",
    foot: "Desk Ready by AlgorithmX. Every job is done on a practice computer.",
  },
};

export default async function CourseCertificateScreen({ course }: { course: Exclude<CourseCertificateKey, "pro"> }) {
  const def = COURSE_CERTIFICATES[course];
  const screen = SCREEN[course];
  const session = await auth();
  if (!session?.user?.id) redirect(courseSignInUrl(screen.signIn, def.page));
  const grant = await courseCertificateFor({ userId: session.user.id, course });
  if (!grant.ok) redirect(def.home);

  const copy = COURSE_CERTIFICATE_COPY[course];
  const sheet = courseCertificateSheet(grant);
  return (
    <LightTable
      look={screen.look}
      name={def.name}
      brand={screen.brand}
      doneName={screen.doneName}
      base={def.home}
      holder={grant.holder}
      firm={null}
      email={grant.email}
      facts={sheet.facts}
      serial={grant.serial}
      valid
      sheet={{ ...sheet, accreditation: sheetAccreditation(accreditationsFor(def.sheet)) }}
      lead={screen.lead}
      note="The certificate stays on your account, so you can download it again at any time."
      download={`/api/course-certificate?course=${course}`}
      emailPost={{ url: "/api/course-certificate", body: { course } }}
      foot={[screen.foot]}
      ask={{ label: "Questions about your certificate:", address: "support@algorithmx.co.uk" }}
      fine={[copy.fine]}
    />
  );
}
