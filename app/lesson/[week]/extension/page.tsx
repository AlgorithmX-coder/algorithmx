import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCourse } from "@/app/lib/courseAccess";
import { isStaffUser } from "@/app/lib/aiClearedStaff";
import { heroesExtensionFinishAndSave, heroesExtensionsDoneFor, heroesWeekFinished } from "@/app/lib/heroesExtensions";
import { extensionFor } from "@/app/lesson/extensions";
import { WEEK_THEMES } from "@/app/lesson/weekContent/weekThemes";
import { MISSION_MAP_HREF } from "@/app/lib/lessonLeave";
import ExtensionPlayer from "./ExtensionPlayer";
import { saveIsFromBeforeFinish } from "./resumeState";
import "./extension.css";

export const metadata: Metadata = {
  title: "Cyber Heroes · Power-Up",
  robots: { index: false, follow: false },
};

/**
 * /lesson/[week]/extension: the optional extension ("Power-Up") for one Cyber
 * Heroes week.
 *
 * Gated like the week itself (requireCourse on the Cyber Heroes entitlement),
 * so every account with Cyber Heroes, family or school, old or new, can open
 * it. It opens once the child has finished the week (their own Progress row),
 * or when they have played it before; AlgorithmX staff can always open it to
 * check it. Before that, this page says which week opens it. Finishing it is
 * kept under its own key (app/lib/heroesExtensions.ts) and never counts.
 */
export default async function HeroesExtensionPage({ params }: { params: Promise<{ week: string }> }) {
  const { week } = await params;
  const n = Number(week);
  const w = Number.isInteger(n) && n > 0 ? n : 0;
  const ext = extensionFor(w);
  if (!ext) notFound();

  const { session } = await requireCourse("cyber-heroes", `/lesson/${w}/extension`);
  const userId = session.user.id;
  const [finished, done, staff, times] = await Promise.all([
    heroesWeekFinished(userId, w).catch(() => false),
    heroesExtensionsDoneFor(userId).catch(() => new Set<number>()),
    isStaffUser(userId).catch(() => false),
    heroesExtensionFinishAndSave(userId, w).catch(() => ({ finishedAt: null, savedAt: null })),
  ]);

  if (!finished && !done.has(w) && !staff) {
    const theme = WEEK_THEMES[w] ?? null;
    return (
      <div className="hxt" style={{ background: theme?.deepBg ?? "#05061a", ["--hxt-acc" as string]: theme?.accent ?? "#7df0ff" }}>
        <div className="hxt-locked">
          <div className="k">{ext.shortTitle} · Bonus</div>
          <h1>This Power-Up opens after Week {w}</h1>
          <p>Finish Week {w} first, Cyber Hero. Then come back for this bonus round.</p>
          <div className="row">
            <Link className="hxt-btn" data-kind="primary" href={`/lesson/${w}`}>
              Go to Week {w}
            </Link>
            <Link className="hxt-btn" data-kind="ghost" href={MISSION_MAP_HREF}>
              Back to my map
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // A Power-Up finished before (even before this build) reopens on its finish
  // view; a saved place left over from that finished play never beats it.
  const finishedBefore = done.has(w);
  const staleSave = finishedBefore && saveIsFromBeforeFinish(times.savedAt, times.finishedAt);
  return <ExtensionPlayer week={w} finishedBefore={finishedBefore} staleSave={staleSave} />;
}
