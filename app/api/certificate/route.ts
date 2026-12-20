import { NextRequest } from "next/server";
import { jsPDF } from "jspdf";
import { MILESTONES } from "@/app/lib/certificates";
import { auth } from "@/app/lib/auth";
import { CERTIFICATE_PAPER_JPEG, FREDOKA_SEMIBOLD_TTF } from "@/app/lib/certificatePaper";
import { certificateFor } from "@/app/lib/certificateAccess";
import { accreditationsFor } from "@/app/lib/accreditation";
import { drawAccreditation } from "@/app/lib/certificateSheet";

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
  const completedDate = earned.completedDate;

  // Landscape A4: 297mm x 210mm
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = 297;
  const H = 210;

  /* The paper: the art, the lockup, the frame and the words that never
     change, drawn once (app/lib/certificatePaper.ts). What is this child's
     own goes on top, in the course's own face. */
  doc.addImage(CERTIFICATE_PAPER_JPEG, "JPEG", 0, 0, W, H, undefined, "FAST");
  doc.addFileToVFS("Fredoka-SemiBold.ttf", FREDOKA_SEMIBOLD_TTF);
  doc.addFont("Fredoka-SemiBold.ttf", "Fredoka", "normal");
  doc.setFont("Fredoka", "normal");
  const CX = 215.5;
  /* Never smaller than 24 point, and a name too long even for that wraps. */
  const fit = (text: string, size: number, room: number, least: number) => {
    doc.setFontSize(size);
    const wide = doc.getTextWidth(text);
    doc.setFontSize(wide > room ? Math.max(least, (size * room) / wide) : size);
  };

  doc.setTextColor("#8a5400");
  fit(childName, 50, 120, 24);
  const nameLines: string[] = doc.splitTextToSize(childName, 122);
  doc.text(nameLines, CX, nameLines.length > 1 ? 93 : 100, { align: "center", lineHeightFactor: 1.02 });

  doc.setTextColor("#0b1020");
  fit(milestone.title, 34, 120, 20);
  doc.text(milestone.title, CX, 133, { align: "center" });

  doc.setFontSize(13);
  doc.setTextColor("#6b5a3c");
  doc.text(doc.splitTextToSize(milestone.description, 108), CX, 144, { align: "center", lineHeightFactor: 1.35 });

  /* This line used to read "Aligned with CyberFirst & ASDAN frameworks".
     CyberFirst is the NCSC's programme and ASDAN is an awarding
     organisation, so that is a claim about two third parties printed on a
     document handed to a child and shown to their parents. Nothing in this
     repository evidences either agreement, and the certificate was until
     now effectively unreachable, so the claim had never been made in
     public. Wiring the certificate up would have published it.

     Saying less is the only safe direction for a claim like that, so it
     says what we can stand behind: which course it is and how many weeks
     it took. If the agreements exist, put the line back. */
  doc.setFontSize(11);
  doc.setTextColor("#8a5400");
  if (completedDate) doc.text(`Date: ${completedDate}`, 146, 190);
  doc.text(`${milestone.week} of 20 weeks`, 283, 190, { align: "right" });
  doc.setFontSize(10);
  doc.setTextColor("#6b5a3c");
  doc.setDrawColor("#e8c88d");
  doc.setLineWidth(0.4);
  doc.line(CX - 30, 178, CX + 30, 178);
  doc.text("Programme Director", CX, 183.5, { align: "center" });
  doc.text("algorithmx.io", CX, 190, { align: "center" });

  /* The accreditation slot (app/lib/accreditation.ts), on the week 20
     certificate only: that one is the course completed, the others are
     milestones on the way. The line, and the YLEA seal on the right above
     the week count. Nothing at all while the switch is off. */
  if (milestone.week === 20) {
    drawAccreditation(doc, accreditationsFor("cyber-heroes"), { x: CX, y: 166, colour: "#8a5400", align: "center", size: 10, logosRight: 283, logosTop: 158 });
  }

  // PDF metadata
  doc.setProperties({
    title: `${childName} - ${milestone.title} Certificate`,
    subject: `Cyber Heroes - Week ${weekNumber} milestone`,
    creator: "AlgorithmX",
    author: "AlgorithmX",
  });

  const pdfBuffer = Buffer.from(doc.output("arraybuffer"));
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
