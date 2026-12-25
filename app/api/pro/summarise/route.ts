import { NextRequest } from "next/server";
import { hasEntitlement } from "@/app/lib/entitlements";
import { summariseRequest } from "@/app/lib/summariseRoute";

/* POST /api/pro/summarise
 * The Cyber Pro note maker: the learner highlights a passage in the lesson
 * and this condenses it into a short revision note, in plain English for a
 * non-technical adult. Streamed back as chunked plain text (the client shows
 * a note that fills in live).
 *
 * Auth-gated and counted against the per-person daily model allowance, the
 * same as the tutor route. When the model key is missing it falls back to
 * the highlighted text itself (tidied), so a note is always captured; when
 * the allowance is spent the client keeps the raw highlight locally instead.
 * Nothing is stored server-side. The note maker itself is shared with
 * Cyber Awareness (app/lib/summariseRoute.ts). */

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  return summariseRequest(req, {
    /* The tutor and notes are part of Cyber Pro, and every call costs money,
       so only an account holding the course may use them. */
    hasAccess: (userId) => hasEntitlement(userId, "cyberstart-pro"),
    noAccess: "Cyber Pro is not on your account.",
    course: "CYBER_PRO",
    logTag: "[pro/summarise]",
  });
}
