import { after } from "next/server";
import { auth } from "@/app/lib/auth";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { tooManyResponse } from "@/app/lib/rateLimit";
import { REPORT_COPY, UA_MAX, cleanLine, isChildCourse, parseReport } from "@/app/lib/problemReport";
import { alertSupport, readReporter, reportAllowed, reporterLine, saveReport } from "@/app/lib/problemReport.server";

/**
 * POST /api/problem-report: a learner pressed "Report a problem".
 *
 * Signed in, any account (a school pupil signs in with pictures but holds
 * an ordinary session, so they come through here too). The account always
 * comes from the session, never from the body; on a children's course the
 * child is the account's active child, resolved here, and any note is
 * dropped (problemReport.ts parseReport).
 *
 * Body: { course, kind, place, path, note?, device? }  (strict; problemReport.ts)
 *   200 { ok: true }            saved (the email to support is best-effort)
 *   400 { ok: false }           not a report
 *   401 { ok: false }           signed out
 *   429 { error, rateLimited }  5 an hour, 20 a day per account
 *   500 { ok: false }           not saved
 */

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ ok: false }, { status: 403, headers: NO_STORE });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return Response.json({ ok: false }, { status: 401, headers: NO_STORE });

  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > 8_000) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });
  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    body = null;
  }
  const report = parseReport(body);
  if (!report) return Response.json({ ok: false }, { status: 400, headers: NO_STORE });

  const verdict = await reportAllowed(userId);
  if (!verdict.ok) return tooManyResponse(verdict, REPORT_COPY.limited);

  const userAgent = cleanLine(req.headers.get("user-agent") ?? "", UA_MAX) || null;
  const buildId = process.env.VERCEL_GIT_COMMIT_SHA?.trim() || null;
  let childProfileId: string | null = null;
  let saved: { id: string };
  try {
    childProfileId = isChildCourse(report.course) ? await resolveActiveChildProfileId(userId) : null;
    saved = await saveReport({ userId, childProfileId, report, userAgent, buildId });
  } catch (err) {
    console.error("[problem-report] save failed", err instanceof Error ? err.message : err);
    return Response.json({ ok: false }, { status: 500, headers: NO_STORE });
  }

  /* After the answer has gone: the learner never waits on the email. */
  after(async () => {
    try {
      const who = reporterLine(await readReporter(userId, childProfileId));
      await alertSupport({ ...report, id: saved.id, userId, who, userAgent, buildId });
    } catch (err) {
      console.error("[problem-report] alert skipped", err instanceof Error ? err.message : err);
    }
  });

  return Response.json({ ok: true }, { headers: NO_STORE });
}
