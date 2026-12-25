/* Leaving a Cyber Heroes lesson for the mission map, part-way through a week.
 *
 * The week saves the screen a child is on as they move (useLessonProgress),
 * so they always come back to that screen. What is NOT saved is the inside
 * of a game or the boss while it is being played: coming back, that screen
 * starts again from its beginning. So leaving from a screen that is only
 * read, watched or tapped through loses nothing and needs no question,
 * while leaving a game or the boss part-way gets one gentle check first.
 * Pure, so it is tested on its own (lessonLeave.test.ts). */

/** Screens with nothing to lose by leaving: watching, reading, the briefing,
 *  the recap and the end-of-week wrap-up. Every other screen is something
 *  the child plays. */
const NOTHING_TO_LOSE = new Set([
  "video",
  "alert",
  "weekIntro",
  "mission",
  "info",
  "recap",
  "missionDebrief",
  "stickerUnlock",
  "completion",
]);

/** True when leaving now would restart what the child is playing, so ask first. */
export function leavingRestartsScreen(screenType: string | undefined, inBoss: boolean): boolean {
  if (inBoss) return true;
  if (!screenType) return false;
  return !NOTHING_TO_LOSE.has(screenType);
}

/** The words, kept together so they are reviewed and tested in one place. */
export const LEAVE_COPY = {
  button: "My missions",
  label: "Back to my missions",
  title: "Leave this mission?",
  body: "Your place is saved. This game starts again from the beginning when you come back.",
  stay: "Keep playing",
  leave: "Leave",
} as const;

export const MISSION_MAP_HREF = "/dashboard";
