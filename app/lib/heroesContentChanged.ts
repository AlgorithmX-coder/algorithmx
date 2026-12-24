import { changedSince, type StampFile } from "@/app/lib/contentStamps/stamps";
import heroesStamps from "@/app/lib/contentStamps/cyber-heroes.json";

/* Cyber Heroes' content stamps (app/lib/contentStamps): when each week's
 * content last changed. Server only (the save route and the dashboards).
 *
 * The saved place is Progress.screen, written with every save; the row's
 * updatedAt is when it was last written. A week whose content changed
 * after that has screens that may have moved, so the place is out of
 * date: the child starts the week again from the top. Stars, XP and the
 * week's completion are kept; only the place goes.
 *
 * Any bulk write to Progress (a backfill, a migration touching every row)
 * bumps updatedAt and silently cancels a restart still due for those rows. */

const STAMPS = heroesStamps as StampFile;

export function heroesWeekChangedSince(week: number, savedAt: Date | null | undefined): boolean {
  return changedSince(STAMPS[String(week)], savedAt);
}

/* The saved screen as the lesson will honour it: 0 (nothing to carry on
 * from) when the week changed after it was saved. The dashboards read the
 * place through this, so they never offer a Carry on the lesson will not. */
export function heroesSavedScreen(row: { week: number; screen: number; updatedAt: Date | null | undefined }): number {
  return heroesWeekChangedSince(row.week, row.updatedAt) ? 0 : row.screen;
}
