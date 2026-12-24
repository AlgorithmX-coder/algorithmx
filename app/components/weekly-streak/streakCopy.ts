import type { WeeklyStreak } from "@/app/lib/weeklyStreak";

/* The words of the weekly streak, per course look. Kept apart from the
 * component so every state's wording is tested and easy to review.
 *
 * The courses are built for once a week, so a week with something in it is
 * all a learner needs, and the words say so ("This week is done"). Nothing
 * ever asks for more than that, and nothing mentions a week that was missed.
 *
 * Children's courses (Heroes; later Explorers and Ops) count weeks learned,
 * which only goes up, so a school holiday costs a child nothing. There is no
 * "in a row" for children. Cyber Pro counts weeks in a row; after a missed
 * week it quietly starts again. A number only shows once it is at least 1. */

export type StreakLook = "pro" | "heroes";

export interface StreakCopy {
  /** The heading over the weeks. On Heroes it is the number of weeks learned. */
  title: string;
  /** Pro only: "3 weeks in a row", or null when there is no run to show. */
  badge: string | null;
  /** The line under the weeks. */
  line: string;
  /** Everything above as one sentence for a screen reader. */
  sentence: string;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A heading and a line as one sentence: a full stop after the heading unless it has its own. */
const joined = (title: string, line: string) => `${/[.!?]$/.test(title) ? title : `${title}.`} ${line}`;

export function weeksLearnedLabel(weeks: number): string | null {
  return weeks >= 1 ? `${plural(weeks, "week", "weeks")} learned` : null;
}

export function weeksInARowLabel(weeks: number): string | null {
  return weeks >= 1 ? `${plural(weeks, "week", "weeks")} in a row` : null;
}

export function streakCopy(s: WeeklyStreak, look: StreakLook): StreakCopy {
  if (look === "heroes") {
    const title = weeksLearnedLabel(s.weeksLearned) ?? "My learning weeks";
    const line = s.weeksLearned === 0
      ? "Play your first mission and this week lights up!"
      : s.thisWeekDone
        ? "This week is done. See you next week!"
        : "This week's mission is ready when you are.";
    return { title, badge: null, line, sentence: joined(title, line) };
  }

  const title = "Your learning weeks";
  const badge = weeksInARowLabel(s.weeksInARow);
  const line = s.weeksLearned === 0
    ? "Finish your first topic and this week lights up."
    : s.thisWeekDone
      ? "This week is done."
      : "Finish a topic this week and it lights up.";
  return { title, badge, line, sentence: joined(badge ?? title, line) };
}
