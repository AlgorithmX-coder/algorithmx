import { NextResponse } from "next/server";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import {
  resetWeekProgress,
  resolveActiveChildProfileId,
  upsertProgress,
} from "@/app/lib/progressService";
import { isFinishedStep, parseSaveBody } from "@/app/lib/heroesSave";
import { recordLearningDay } from "@/app/lib/learningDays";
import { heroesWeekChangedSince } from "@/app/lib/heroesContentChanged";

/**
 * /api/heroes-progress: where the Cyber Heroes lesson saves.
 *
 * A plain route rather than a server action, on purpose. A server action is
 * found by an id baked into the page's JavaScript, so a child who has the
 * lesson open while a new version goes live gets "Failed to find Server
 * Action" on every save until they reload, and never knows. A route's address
 * does not change between deploys, and navigator.sendBeacon can reach it as
 * the page closes. The child is always the account's active child, resolved
 * here from the session: the body names only the week, never a child.
 *
 * Only for an account that holds Cyber Heroes, as the lesson page asks
 * (courseHolder.ts); without it the answer is 403, which the lesson drops.
 *
 * POST  { week, screen, stars, xp, completed }  saves (every value is
 *       max-merged, so a repeat or an older save can never lower anything)
 *       and answers with the week's saved place. The lesson's opening call
 *       is the same POST with zeros: it makes the row if there is none and
 *       reads back where the child got to. One exception to the merge: when
 *       the week's content changed after the row was last saved
 *       (heroesContentChanged.ts), the stored screen is out of date and the
 *       incoming one replaces it, so the opening call answers screen 0 and
 *       the child starts the week from the top. Stars, XP and completion
 *       are kept.
 * DELETE ?week=N  "Start this week again": wipes that week's save only.
 */

const PRODUCT_SLUG = "cyber-heroes";

const NO_STORE = { "Cache-Control": "no-store" };

async function activeChild(request: Request): Promise<{ userId: string; childProfileId: string } | NextResponse> {
  // Only the lesson's own pages save. The session cookie is already
  // SameSite=Lax; this turns away a cross-site request outright as well.
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403, headers: NO_STORE });
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  if (!(await holdsCourse(userId, PRODUCT_SLUG))) return NextResponse.json({ error: NOT_YOUR_COURSE }, { status: 403, headers: NO_STORE });
  const childProfileId = await resolveActiveChildProfileId(userId);
  if (!childProfileId) return NextResponse.json({ error: "No child profile" }, { status: 404, headers: NO_STORE });
  return { userId, childProfileId };
}

export async function POST(request: Request) {
  // sendBeacon posts a Blob, so read text and parse it ourselves rather than
  // trusting the content type.
  const raw = await request.text().catch(() => "");
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  const save = parseSaveBody(parsed);
  if (!save) return NextResponse.json({ error: "A whole week number is required" }, { status: 400, headers: NO_STORE });

  const who = await activeChild(request);
  if (who instanceof NextResponse) return who;

  const result = await upsertProgress({
    userId: who.userId,
    childProfileId: who.childProfileId,
    productSlug: PRODUCT_SLUG,
    week: save.week,
    screen: save.screen,
    stars: save.stars,
    xp: save.xp,
    completed: save.completed,
    // The child was resolved from this session's own profiles just above.
    skipOwnershipCheck: true,
    // A week changed since its place was saved starts from the top.
    placeOutdated: (savedAt) => heroesWeekChangedSince(save.week, savedAt),
  });
  if (!result.ok) {
    const status = result.error.kind === "invalid_stars" ? 400 : 404;
    return NextResponse.json({ error: result.error.kind }, { status, headers: NO_STORE });
  }

  // A finished screen, boss or week counts today for the weekly streak,
  // against this child. Opening a week (the all-zero call) does not.
  if (isFinishedStep(save)) await recordLearningDay(who.userId, "heroes", who.childProfileId);

  const row = result.row;
  return NextResponse.json(
    { week: row.week, screen: row.screen, stars: row.stars, xp: row.xp, completed: row.completedAt !== null },
    { headers: NO_STORE },
  );
}

export async function DELETE(request: Request) {
  const week = Number(new URL(request.url).searchParams.get("week"));
  if (!Number.isInteger(week) || week < 1 || week > 200) {
    return NextResponse.json({ error: "A whole week number is required" }, { status: 400, headers: NO_STORE });
  }
  const who = await activeChild(request);
  if (who instanceof NextResponse) return who;

  const result = await resetWeekProgress({
    userId: who.userId,
    childProfileId: who.childProfileId,
    productSlug: PRODUCT_SLUG,
    week,
  });
  if (!result.ok) return NextResponse.json({ error: result.error.kind }, { status: 404, headers: NO_STORE });
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
