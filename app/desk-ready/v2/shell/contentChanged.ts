import { changedSince, type StampFile } from "@/app/lib/contentStamps/stamps";
import deskStamps from "@/app/lib/contentStamps/desk-ready.json";
import { resumeBeat } from "./beats";

/* Desk Ready's content stamps (app/lib/contentStamps): when each rebuilt
 * module's files last changed. The module's place is its beat, saved with
 * the time it was saved (desk2:<id>:at, this browser's clock, merged with
 * the account's copy). A module whose content changed after that opens at
 * its first beat; how far the learner had reached, and the finished list,
 * are kept. A place saved before the time was kept has no time: it opens
 * where it was, as before.
 *
 * Any bulk write to the saved-place rows (ResumePoint, OpsResume, the desk2
 * places) moves their saved time and silently cancels a restart still due. */

const STAMPS = deskStamps as StampFile;

export function deskModuleChangedSince(id: string, savedAt: number | null | undefined): boolean {
  return changedSince(STAMPS[id], savedAt);
}

/* The beat a module opens on: the saved one (resumeBeat), or the first
 * when the module changed since the place was saved. */
export function openingBeat(id: string, saved: number | null, reached: number | null, count: number, savedAt: number | null): number {
  if (deskModuleChangedSince(id, savedAt)) return 0;
  return resumeBeat(saved, reached, count);
}
