import { NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { holdsCourse, RESUME_COURSE_PRODUCT } from "@/app/lib/courseHolder";
import { isResumeCourse, MAX_STATE_CHARS } from "@/app/lib/resumePoint";
import { writeResumePoint } from "@/app/lib/resumePoint.server";
import { recordResumeStep } from "@/app/lib/learningDays";

/**
 * The last-moment save. useResumePoint fires this with `keepalive` as the tab
 * is hidden or closed, carrying the newest place the learner reached, so a
 * click made a second before closing is not lost. A server action cannot be
 * relied on while a page unloads; a keepalive request can.
 *
 * A place is saved only for someone who holds the course (courseHolder.ts).
 */
export async function POST(req: Request) {
  const session = await auth();
  const uid = session?.user?.id;
  if (!uid) return NextResponse.json({ ok: false }, { status: 401 });
  const text = await req.text().catch(() => "");
  if (!text || text.length > MAX_STATE_CHARS + 2_000) return NextResponse.json({ ok: false }, { status: 400 });
  let body: { course?: unknown; unit?: unknown; state?: unknown; label?: unknown; at?: unknown; sid?: unknown; legacy?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  try {
    if (isResumeCourse(body.course) && !(await holdsCourse(uid, RESUME_COURSE_PRODUCT[body.course]))) return NextResponse.json({ ok: false }, { status: 403 });
    const ok = await writeResumePoint(uid, body.course, body.unit, body.state, body.label ?? null, body.at, body.sid);
    // A move on Explorers or Ops counts this week for the weekly streak.
    if (ok) await recordResumeStep(uid, body.course, body.legacy);
    return NextResponse.json({ ok });
  } catch (e) {
    console.error("[resume-point] save failed", e);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
