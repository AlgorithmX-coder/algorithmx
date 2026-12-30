import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { invoicePdfFor } from "@/app/lib/enquiryInvoices";

/**
 * GET /api/admin/enquiries/invoices/pdf?id=<invoice id>: a sent invoice's
 * PDF, drawn again from our copy (invoicePdf.ts), with its status as it is
 * now (awaiting payment, paid or cancelled). Staff only.
 */
export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!id || id.length > 64) return Response.json({ error: "Which invoice?" }, { status: 400 });
  const found = await invoicePdfFor(id);
  if (!found) return Response.json({ error: "That invoice does not exist." }, { status: 404 });

  const name = `AlgorithmX invoice ${found.number}.pdf`.replace(/[^\w .-]/g, "");
  return new Response(found.pdf, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
