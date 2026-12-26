import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { REPORT_STATUSES, STAFF_NOTE_MAX } from "@/app/lib/problemReport";
import { updateReport } from "@/app/lib/problemReport.server";

/**
 * PATCH /api/admin/problems: set where staff have got to with a reported
 * problem, and keep a note on it.
 *
 * Staff only, like everything else under /api/admin. Nothing is deleted:
 * a report marked "Not a problem" is still the record that somebody saw
 * something on that screen.
 */
const Body = z
  .object({
    id: z.string().min(1).max(40),
    status: z.enum(REPORT_STATUSES).optional(),
    staffNote: z.string().max(STAFF_NOTE_MAX).nullable().optional(),
  })
  .strict()
  .refine((b) => b.status !== undefined || b.staffNote !== undefined);

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Name the report and what to change." }, { status: 400 });

  const note = parsed.data.staffNote;
  const done = await updateReport(parsed.data.id, {
    status: parsed.data.status,
    staffNote: note === undefined ? undefined : note === null ? null : note.trim() || null,
  });
  if (!done) return Response.json({ error: "That report does not exist." }, { status: 404 });
  return Response.json({ ok: true });
}
