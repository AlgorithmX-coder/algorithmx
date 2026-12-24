import { NextRequest } from "next/server";
import { opsAlert } from "@/app/lib/opsAlert";
import { auth } from "@/app/lib/auth";
import { getEnrolment } from "@/app/lib/aiCleared";
import { emailCertificate, issueCertificate } from "@/app/lib/aiClearedCertificate";
import { renderCertificatePdf } from "@/app/lib/certificateSheet";
import { enrolmentHolder, sheetForEnrolment } from "@/app/lib/enrolmentCertificate";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { COURSES, type CertifiedCourseSlug } from "@/app/ai-cleared/engine/courses";
import { libraryCertificateFor, librarySheet } from "@/app/lib/fluentLibraryCertificate";

/* GET  /api/ai-cleared/certificate?course=   the PDF, for the signed-in holder
 * POST /api/ai-cleared/certificate            the holder's certificate and, with
 *                                            { email: true, course? }, send the copy
 * The firm courses: the course picks the enrolment and the words on the
 * paper. Every course issues a certificate once the server has recorded
 * the enrolment complete (owner, 2026-12-08). Anyone without one is told
 * so. The paper is the Night foil certificate (certificateSheet.ts), from
 * the same sheet the certificate screen shows (enrolmentCertificate.ts).
 * `c=library` (AI Fluent only): the learner's second certificate, the
 * library's, for edition 3 (fluentLibraryCertificate.ts). */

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
  const body = (await req.json().catch(() => ({}))) as { email?: boolean; course?: string; c?: string };
  const course = courseOf(body.course);
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });

  if (course === "ai-fluent" && body.c === "library") {
    const lib = await libraryCertificateFor({ userId: session.user.id, edition: enrolment.edition, modules: enrolment.modules });
    if (!lib) return noCertificate("not-complete");
    let emailed = false;
    let emailError: string | undefined;
    if (body.email && enrolment.user.email) {
      try {
        await emailCertificate({
          to: enrolment.user.email,
          holder: enrolmentHolder(enrolment),
          firm: isIndividualLearnersOrg(enrolment.org) ? "" : enrolment.org.name,
          serial: lib.serial,
          expiresAt: lib.expiresAt,
          origin: originOf(req),
          course,
          /* the library's words */
          edition: 2,
        });
        emailed = true;
      } catch (err) {
        console.error("[ai-cleared/certificate] library email failed", err instanceof Error ? err.message : err);
        await opsAlert({ what: "A certificate email did not send", detail: { serial: lib.serial, to: enrolment.user.email, firm: enrolment.org.name, course }, error: err });
        emailError = "The email could not be sent just now. The download still works.";
      }
    }
    return Response.json({ ok: true, serial: lib.serial, issuedAt: lib.issuedAt, expiresAt: lib.expiresAt, score: lib.score, emailed, emailError });
  }

  const issued = await issueCertificate(enrolment.id);
  if (!issued.ok) return noCertificate(issued.reason);

  let emailed = false;
  let emailError: string | undefined;
  if (body.email && enrolment.user.email) {
    try {
      await emailCertificate({
        to: enrolment.user.email,
        holder: enrolmentHolder(enrolment),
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
  const params = new URL(req.url).searchParams;
  const course = courseOf(params.get("course"));
  const enrolment = await getEnrolment(session.user.id, course);
  if (!enrolment) return Response.json({ error: "No enrolment." }, { status: 403 });

  const c = COURSES[course];
  const holder = enrolmentHolder(enrolment);
  let bytes: ReturnType<typeof renderCertificatePdf>;
  let serial: string;
  if (course === "ai-fluent" && params.get("c") === "library") {
    const lib = await libraryCertificateFor({ userId: session.user.id, edition: enrolment.edition, modules: enrolment.modules });
    if (!lib) return noCertificate("not-complete");
    bytes = renderCertificatePdf(librarySheet(enrolment, holder, lib));
    serial = lib.serial;
  } else {
    const issued = await issueCertificate(enrolment.id);
    if (!issued.ok) return noCertificate(issued.reason);
    bytes = renderCertificatePdf(sheetForEnrolment(course, enrolment, issued));
    serial = issued.serial;
  }

  const safe = holder.replace(/[^a-zA-Z0-9-_]+/g, "_");
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${c.name.replace(/\s+/g, "-")}-${safe}-${serial}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
