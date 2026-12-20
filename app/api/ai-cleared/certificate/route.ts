import { NextRequest } from "next/server";
import { opsAlert } from "@/app/lib/opsAlert";
import { auth } from "@/app/lib/auth";
import { getEnrolment, firstNameOf, DB_TO_TRACK } from "@/app/lib/aiCleared";
import { editionOf } from "@/app/ai-fluent/library/editions";
import { emailCertificate, enrolmentCertificateSheet, issueCertificate } from "@/app/lib/aiClearedCertificate";
import { renderCertificatePdf } from "@/app/lib/certificateSheet";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { COURSES, type CertifiedCourseSlug } from "@/app/ai-cleared/engine/courses";
import { TRACK_LABEL } from "@/app/ai-cleared/engine/types";

/* GET  /api/ai-cleared/certificate?course=   the PDF, for the signed-in holder
 * POST /api/ai-cleared/certificate            the holder's certificate and, with
 *                                            { email: true, course? }, send the copy
 * The firm courses: the course picks the enrolment and the words on the
 * paper. Every course issues a certificate once the server has recorded
 * the enrolment complete (owner, 2026-12-08). Anyone without one is told
 * so. The paper is the shared template (certificateSheet.ts). */

/* What a learner with no certificate is told, by either verb. */
function noCertificate(reason: "not-complete" | "not-found" | "not-issued") {
  if (reason === "not-found") return Response.json({ error: "No enrolment." }, { status: 403 });
  if (reason === "not-complete") return Response.json({ error: "The certificate comes when every module is finished." }, { status: 404 });
  return Response.json({ error: "There is no certificate for this course. Every module you finish is on your record." }, { status: 404 });
}

function originOf(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "www.algorithmx.co.uk";
  return `${proto}://${host}`;
}

/* An unrecognised or absent value falls back to AI Cleared, as it always has. */
function courseOf(v: unknown): CertifiedCourseSlug {
  return v === "ai-fluent" ? "ai-fluent" : v === "cyber-awareness" ? "cyber-awareness" : "ai-cleared";
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { email?: boolean; course?: string };
  const course = courseOf(body.course);
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });

  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) return noCertificate(issued.reason);

  let emailed = false;
  let emailError: string | undefined;
  if (body.email && enrolment.user.email) {
    try {
      await emailCertificate({
        to: enrolment.user.email,
        holder: enrolment.user.name?.trim() || firstNameOf(enrolment.user.name, enrolment.user.email),
        firm: isIndividualLearnersOrg(enrolment.org) ? "" : enrolment.org.name,
        serial: issued.serial,
        expiresAt: issued.expiresAt,
        origin: originOf(req),
        course,
        edition: enrolment.edition,
      });
      emailed = true;
    } catch (err) {
      console.error("[ai-cleared/certificate] email failed", err instanceof Error ? err.message : err);
      await opsAlert({ what: "A certificate email did not send", detail: { serial: issued.serial, to: enrolment.user.email, firm: enrolment.org.name, course }, error: err });
      emailError = "The email could not be sent just now. The download still works.";
    }
  }
  return Response.json({ ok: true, serial: issued.serial, issuedAt: issued.issuedAt, expiresAt: issued.expiresAt, score: issued.score, emailed, emailError });
}

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  const course = courseOf(new URL(req.url).searchParams.get("course"));
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });
  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) return noCertificate(issued.reason);

  const c = COURSES[course];
  const holder = enrolment.user.name?.trim() || firstNameOf(enrolment.user.name, enrolment.user.email);
  const bytes = renderCertificatePdf(
    enrolmentCertificateSheet({
      course,
      holder,
      /* an individual learner has no firm to name */
      firm: isIndividualLearnersOrg(enrolment.org) ? null : enrolment.org.name,
      /* the library (AI Fluent edition 2) has no desks */
      track: c.deskPractice && !(course === "ai-fluent" && editionOf(enrolment.edition) === 2) ? TRACK_LABEL[DB_TO_TRACK[enrolment.track]] : null,
      completedAt: enrolment.completedAt,
      issuedAt: issued.issuedAt,
      expiresAt: issued.expiresAt,
      serial: issued.serial,
      /* the words: each course's own rule (certCopyFor) */
      edition: enrolment.edition,
      modules: enrolment.modules,
    }),
  );

  const safe = holder.replace(/[^a-zA-Z0-9-_]+/g, "_");
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${c.name.replace(/\s+/g, "-")}-${safe}-${issued.serial}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
