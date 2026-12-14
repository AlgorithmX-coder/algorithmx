import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { cleanPreferredName, firstNameOf, preferredNameProblem } from "@/app/lib/learnerName";

/* POST /api/account/preferred-name { preferredName }
 * Saves the name the workplace courses greet the signed-in learner by (the
 * "Not your name? Change it" control on the AI Fluent home). The account is
 * always the session's own, never one named in the body. Markup is
 * stripped; an empty value clears it, so the course falls back to the
 * first word of the full name after any title (app/lib/learnerName.ts). */

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ ok: false, error: "Sign in first." }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { preferredName?: unknown } | null;
  if (!body || typeof body !== "object" || !("preferredName" in body)) return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  const raw = body.preferredName;
  if (raw !== null && typeof raw !== "string") return Response.json({ ok: false, error: "Bad request." }, { status: 400 });
  const problem = preferredNameProblem(raw);
  if (problem) return Response.json({ ok: false, error: problem }, { status: 400 });

  const preferredName = cleanPreferredName(raw);
  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: { preferredName },
    select: { name: true, email: true, preferredName: true },
  });
  return Response.json({ ok: true, preferredName, calledBy: firstNameOf(user.name, user.email, user.preferredName) });
}
