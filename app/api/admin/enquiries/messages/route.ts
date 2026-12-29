import { NextRequest } from "next/server";
import { z } from "zod";
import { auth } from "@/app/lib/auth";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { BODY_MAX, SUBJECT_MAX, addTheirReply, sendEnquiryReply } from "@/app/lib/enquiryThread";

/**
 * POST /api/admin/enquiries/messages: the conversation on one enquiry.
 *
 * mode "send" emails a reply to the enquirer and keeps it on the thread.
 * mode "log" puts the enquirer's emailed answer on the thread; nothing is
 * sent. Staff only, like everything else under /api/admin.
 */
const Body = z.object({
  id: z.string().min(1),
  mode: z.enum(["send", "log"]),
  subject: z.string().max(SUBJECT_MAX).optional(),
  body: z.string().max(BODY_MAX + 500),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Sign in first." }, { status: 401 });
  if (!(await isStaffUser(session.user.id))) return Response.json({ error: "Staff only." }, { status: 403 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Write a message first." }, { status: 400 });
  const { id, mode, subject, body } = parsed.data;

  const result =
    mode === "send"
      ? await sendEnquiryReply({ id, subject: subject ?? "", body, staffId: session.user.id })
      : await addTheirReply({ id, body, staffId: session.user.id });
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status });
  return Response.json({ ok: true, message: result.message });
}
