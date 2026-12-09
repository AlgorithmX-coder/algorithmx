import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { opsAlert } from "@/app/lib/opsAlert";
import { renderCertificatePdf } from "@/app/lib/certificateSheet";
import { sendCertificateEmail } from "@/app/lib/aiClearedCertificate";
import { COURSE_CERTIFICATES, courseCertificateFor, courseCertificateSheet, isCourseCertificateKey } from "@/app/lib/courseCertificate";

/* GET  /api/course-certificate?course=<key>[&childProfileId=] the PDF
 * POST /api/course-certificate { course, email: true }          email the
 *                                                              learner a link
 *
 * The certificate of completion for a course finished on the learner's own
 * account (pro, explorers, ops, desk-ready). Nothing about the holder comes from the
 * request: the name, the date and the serial are the database's, and the
 * certificate exists only once the course's own progress records show the
 * whole course finished (courseCertificate.ts). `childProfileId` is how a
 * teacher prints a pupil's; left out, it is the caller's own. */

export const runtime = "nodejs";

function refuse(status: number, error: string) {
  return Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

function originOf(req: NextRequest): string {
  const proto = req.headers.get("x-forwarded-proto") ?? "https";
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "algorithmx.io";
  return `${proto}://${host}`;
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const course = url.searchParams.get("course");
  if (!isCourseCertificateKey(course)) return refuse(404, "There is no certificate here for you.");

  const session = await auth();
  if (!session?.user?.id) return refuse(401, "Sign in first.");

  const grant = await courseCertificateFor({ userId: session.user.id, course, childProfileId: url.searchParams.get("childProfileId") });
  /* 404 for "not yours" and "not earned" alike: which of the two it was
     would tell a stranger whether a pupil exists. */
  if (!grant.ok) return refuse(grant.reason === "unauthenticated" ? 401 : 404, grant.error);

  const bytes = renderCertificatePdf(courseCertificateSheet(grant));
  const safe = grant.holder.replace(/[^a-zA-Z0-9-_]+/g, "_");
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${COURSE_CERTIFICATES[course].name.replace(/\s+/g, "-")}-${safe}-${grant.serial}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return refuse(401, "Sign in first.");
  const body = (await req.json().catch(() => ({}))) as { course?: string; email?: boolean };
  const course = body.course;
  if (!isCourseCertificateKey(course)) return refuse(404, "There is no certificate here for you.");

  /* Only ever the caller's own: a teacher prints, they do not email. */
  const grant = await courseCertificateFor({ userId: session.user.id, course });
  if (!grant.ok) return refuse(grant.reason === "unauthenticated" ? 401 : 404, grant.error);

  let emailed = false;
  let emailError: string | undefined;
  if (body.email && grant.email) {
    const c = COURSE_CERTIFICATES[course];
    try {
      await sendCertificateEmail({
        to: grant.email,
        brand: c.name.toUpperCase(),
        courseName: c.name,
        doneName: c.name,
        heading: `You finished ${c.name}, ${grant.holder}.`,
        holder: grant.holder,
        serial: grant.serial,
        page: `${originOf(req)}${c.page}`,
      });
      emailed = true;
    } catch (err) {
      console.error("[course-certificate] email failed", err instanceof Error ? err.message : err);
      await opsAlert({ what: "A certificate email did not send", detail: { serial: grant.serial, to: grant.email, course }, error: err });
      emailError = "The email could not be sent just now. The download still works.";
    }
  }
  return Response.json({ ok: true, serial: grant.serial, emailed, emailError });
}
