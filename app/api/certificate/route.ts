import { NextRequest } from "next/server";
import { HEROES_WEEKS, MILESTONES } from "@/app/lib/certificates";
import { auth } from "@/app/lib/auth";
import { certificateFor } from "@/app/lib/certificateAccess";
import { renderCertificatePdf, type CertificateSheet } from "@/app/lib/certificateSheet";

/**
 * The Cyber Heroes milestone certificate, as a PDF.
 *
 * WHO IT NAMES IS NO LONGER UP TO THE CALLER. It used to take the child's
 * name, the week and the date as query parameters and print whatever it was
 * handed, so the document was a name-to-PDF service rather than a record of
 * anything: any signed-out stranger could mint one in any name, at any rank,
 * dated anything. A school being promised "a certificate for every pupil"
 * is being promised something that means something, so the name, the rank
 * and the date all come out of the database now, and the milestone has to
 * have actually been earned.
 *
 * `week` says which milestone. `childProfileId` is optional and is how a
 * teacher prints one for a pupil; without it the certificate is for the
 * caller's own active child, which is the pupil themselves or the parent's
 * current child. certificateAccess.ts holds the rule about who may ask for
 * whom.
 */

function sanitizeFilename(input: string): string {
  return input.replace(/[^a-zA-Z0-9-_]/g, "_");
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  /* `weekNumber` is still read as well as `week`: the two lesson players
     already link here with the older name, and a certificate button that
     stops working at the moment a child finishes week 20 is not a trade
     worth making for a tidier parameter. */
  const weekParam = url.searchParams.get("week") ?? url.searchParams.get("weekNumber");
  const weekNumber = weekParam ? parseInt(weekParam, 10) : NaN;
  const milestone = MILESTONES.find((m) => m.week === weekNumber);

  if (!milestone) {
    return new Response(
      JSON.stringify({
        error: "Certificates are available at weeks 5, 10, 15, and 20",
      }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }

  const session = await auth();
  if (!session?.user?.id) {
    return new Response(JSON.stringify({ error: "Sign in first." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const earned = await certificateFor({
    userId: session.user.id,
    week: milestone.week,
    childProfileId: url.searchParams.get("childProfileId"),
  });
  if (!earned.ok) {
    /* 404 for "not yours" as well as "not earned yet". Telling a caller
       which of the two it was tells them whether a child profile exists,
       and that is not a thing to confirm to somebody who is not entitled
       to it. */
    return new Response(JSON.stringify({ error: earned.error }), {
      status: earned.reason === "unauthenticated" ? 401 : 404,
      headers: { "Content-Type": "application/json" },
    });
  }
  const childName = earned.childName;

  /* The Night foil certificate (certificateSheet.ts), in Cyber Heroes'
     dress: the week's picture and gold medal, the rank, and the YLEA seal,
     on all four milestones (owner, 2026-12-23; it used to be week 20
     only). A milestone has no serial: nothing is stored when one is
     earned, and a number printed here would be one nobody could look up.

     There used to be a line here, "Aligned with CyberFirst & ASDAN
     frameworks": a claim about two third parties that nothing in this
     repository evidences. It stays out. */
  const sheet: CertificateSheet = {
    course: "cyber-heroes",
    holder: childName,
    courseName: "Cyber Heroes",
    heroes: { week: milestone.week, rank: milestone.title },
    summary: `${milestone.description}.`,
    facts: [
      ...(earned.completedDate ? [{ label: "Completed", value: earned.completedDate }] : []),
      { label: "Weeks", value: `${milestone.week} of ${HEROES_WEEKS}` },
    ],
  };

  const pdfBuffer = Buffer.from(renderCertificatePdf(sheet));
  const filename = `${sanitizeFilename(childName)}-${sanitizeFilename(milestone.title)}-Certificate.pdf`;

  return new Response(pdfBuffer, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
