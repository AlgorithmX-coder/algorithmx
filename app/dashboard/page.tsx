import { logoutDestinationFor } from "@/app/lib/courseLandings";
import { requireCourse } from "@/app/lib/courseAccess";
import { prisma } from "@/app/lib/prisma";
import { redirect } from "next/navigation";
import { getAge } from "@/app/lib/entitlements";
import { resolveActiveChildProfileId } from "@/app/lib/progressService";
import { isSchoolPupil } from "@/app/lib/pupilAuth";
import DashboardView, { type WeekItem, type WeekState } from "./DashboardView";
import PlayDashboardAmbientOnMount from "@/app/components/PlayDashboardAmbientOnMount";
import { BADGE_CATALOGUE } from "@/app/lib/badges-data";
import { heroColour, inkOn } from "@/app/lib/heroColours";
import { carryOnScreenNumber, hasResumablePlace } from "@/app/lib/heroesSave";
import { heroesSavedScreen } from "@/app/lib/heroesContentChanged";
import { readWeeklyStreak } from "@/app/lib/learningDays";
import { heroesExtensionsDoneFor } from "@/app/lib/heroesExtensions";
import { extensionFor, extensionHref } from "@/app/lesson/extensions";

const PRODUCT_SLUG = "cyber-heroes";

export default async function DashboardPage() {
  // ── GATE ─────────────────────────────────────────────────────────
  const { userId, session } = await requireCourse(PRODUCT_SLUG, "/dashboard");

  // ── DATA ─────────────────────────────────────────────────────────

  const childProfiles = await prisma.childProfile.findMany({
    where: { userId },
    select: { id: true, name: true, dateOfBirth: true, favouriteColour: true, classId: true, welcomedAt: true },
    orderBy: { createdAt: "desc" },
  });
  if (childProfiles.length === 0) redirect("/onboarding");

  const activeChildId = (await resolveActiveChildProfileId(userId)) ?? childProfiles[0].id;
  const activeChild = childProfiles.find((c) => c.id === activeChildId) ?? childProfiles[0];

  const product = await prisma.product.findUnique({
    where: { slug: PRODUCT_SLUG },
    include: { courseContents: { orderBy: { week: "asc" } } },
  });

  const courseContents = product?.courseContents ?? [];

  const progressRows = product
    ? await prisma.progress.findMany({
        where: { childProfileId: activeChild.id, productId: product.id },
        select: { week: true, screen: true, stars: true, completedAt: true, updatedAt: true },
      })
    : [];

  /* A school pupil who has not started yet answers the welcome questions
     first, the same as a family child (owner, 2026-12-04). A pupil already
     part way through the course is not stopped to be asked. */
  if (activeChild.classId && !activeChild.welcomedAt && progressRows.length === 0) redirect("/onboarding");

  const progressByWeek = new Map(progressRows.map((p) => [p.week, p]));

  const completedCount = progressRows.filter((p) => p.completedAt !== null).length;
  const totalWeeks = courseContents.length;
  const progressPct = totalWeeks > 0 ? (completedCount / totalWeeks) * 100 : 0;
  const remaining = Math.max(0, totalWeeks - completedCount);

  // First non-completed week is "current" (the one to play next).
  let nextWeek: number | null = null;
  for (const cc of courseContents) {
    const p = progressByWeek.get(cc.week);
    if (!p || !p.completedAt) {
      nextWeek = cc.week;
      break;
    }
  }

  /* A school pupil reaches this page too, and signing out used to drop
     them on the Cyber Heroes sales page: a marketing page with a parent's
     log-in on it, in front of a seven year old on a classroom machine,
     with their own way back in nowhere on it. They go to the school door
     instead, which is where whoever is next will come through. */
  const pupil = await isSchoolPupil(userId);
  const logoutTo = logoutDestinationFor({ slug: PRODUCT_SLUG, pupil });
  const childAge = getAge(activeChild.dateOfBirth);
  const userName = activeChild.name ?? session.user.name ?? "Cyber Hero";
  const raccoonPower = Math.round(100 - progressPct);
  const colour = heroColour(activeChild.favouriteColour);

  /* The medal art of the latest badges, which are earned week by week the
     same way the Cyber HQ badge case counts them: a week completed. */
  const completedWeeks = new Set(progressRows.filter((p) => p.completedAt !== null).map((p) => p.week));
  const medals = BADGE_CATALOGUE.filter((b) => completedWeeks.has(b.week) && b.art)
    .slice(-3)
    .map((b) => ({ src: b.art as string, alt: b.name }));

  // Per-week presentation state. Every week is open/startable once entitled;
  // the "current" (next-to-play) week is just visually highlighted.
  //
  // "In progress" means there is a saved place the lesson will offer to carry
  // on from (hasResumablePlace, the same rule the lesson uses). Opening a week
  // makes an empty row at screen 0, and a child who left during the opening
  // film has nothing to carry on from: that week still reads as not started,
  // so the dashboard never says "You left off part way through" and then
  // opens the week at the top.
  /* The optional week extensions this child has finished (never counted in
     anything above: they are their own record, app/lib/heroesExtensions.ts). */
  const extsDone = await heroesExtensionsDoneFor(userId, activeChild.id).catch(() => new Set<number>());

  const weeks: WeekItem[] = courseContents.map((cc) => {
    const p = progressByWeek.get(cc.week);
    const isCompleted = !!p?.completedAt;
    // The place as the lesson will honour it: none when the week changed since.
    const savedScreen = p ? heroesSavedScreen(p) : 0;
    const isInProgress = !!p && hasResumablePlace({ screen: savedScreen, completed: isCompleted });
    const isCurrent = cc.week === nextWeek;
    const state: WeekState = isCompleted
      ? "completed"
      : isInProgress
        ? "inProgress"
        : isCurrent
          ? "current"
          : "available";
    return {
      id: cc.id,
      week: cc.week,
      title: cc.title,
      description: cc.description,
      state,
      stars: p?.stars ?? 0,
      // The screen Carry on lands on, counted from 1.
      screen: isInProgress ? carryOnScreenNumber(savedScreen) : null,
      href: `/lesson/${cc.week}`,
      extension: extensionFor(cc.week)
        ? { href: extensionHref(cc.week), label: extensionFor(cc.week)!.shortTitle, done: extsDone.has(cc.week) }
        : null,
    };
  });

  /* Logging out of Cyber Heroes lands on Cyber Heroes, not the AlgorithmX
   * home page (owner, 2026-10-16). A parent who signs out of their child's
   * course wants that course's page in front of them, with its own log-in on
   * it - not the top of a multi-product company site they then have to
   * navigate back down. The route comes from the shared landing map rather
   * than a literal, so it cannot drift from the card that links there. */
  /* The weekly streak is this child's own: the days they finished a screen,
   * keyed on their child profile (app/lib/learningDays.ts). */
  const streak = await readWeeklyStreak(userId, "heroes", activeChild.id);

  async function handleLogout() {
    "use server";
    const { signOut } = await import("@/app/lib/auth");
    await signOut({ redirectTo: logoutTo });
  }

  return (
    <>
      {/* Faint Week-1 ambient bed (honors the global audio mute). */}
      <PlayDashboardAmbientOnMount />
      <DashboardView
      userName={userName}
      childAge={childAge}
      kid={{ hex: colour.hex, ink: inkOn(colour.hex) }}
      medals={medals}
      completedCount={completedCount}
      totalWeeks={totalWeeks}
      progressPct={progressPct}
      remaining={remaining}
      raccoonPower={raccoonPower}
      product={product ? { name: product.name, ageRange: product.ageRange, weeksCount: product.weeksCount, duration: product.duration } : null}
      weeks={weeks}
      heroCtaHref={`/lesson/${nextWeek ?? 1}`}
      streak={streak}
      onLogout={handleLogout}
      />
    </>
  );
}
