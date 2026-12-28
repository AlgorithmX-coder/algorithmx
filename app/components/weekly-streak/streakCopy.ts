import type { WeeklyStreak } from "@/app/lib/weeklyStreak";

/* The words of the weekly streak, per course look. Kept apart from the
 * component so every state's wording is tested and easy to review.
 *
 * The courses are built for once a week, so a week with something in it is
 * all a learner needs, and the words say so ("This week is done"). Nothing
 * ever asks for more than that, and nothing mentions a week that was missed.
 *
 * The children's courses (Heroes, Explorers, Ops) count weeks of learning,
 * which only goes up, so a school holiday costs a child nothing. There is no
 * "in a row" for children. Cyber Pro counts weeks in a row; after a missed
 * week it quietly starts again. A number only shows once it is at least 1.
 *
 * "N weeks of learning", not "N weeks learned": the course pages already say
 * "2 of 20 weeks done", and the two must not read as the same count.
 *
 * Cyber Heroes words it differently (UAT 2026-12-27): "1 week of learning"
 * and "This week is done. See you next week!" read to a young child, and to
 * a teacher, as "Week 1 is finished, stop now", right beside a "Carry on
 * Week 1" button. So Heroes says "My learning weeks: 1" and "You have
 * learned this week. Well done!" The count itself is unchanged, and the
 * children's words still never say "streak": it never resets, so nothing
 * can be lost. */

export type StreakLook = "pro" | "heroes" | "explorers" | "ops";

/** The children's looks: earned weeks only, never an empty slot. */
export const CHILD_LOOKS: readonly StreakLook[] = ["heroes", "explorers", "ops"];
export const isChildLook = (look: StreakLook) => CHILD_LOOKS.includes(look);

export interface StreakCopy {
  /** The heading over the weeks. On the children's courses it is the number of weeks of learning. */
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

export function weeksOfLearningLabel(weeks: number): string | null {
  return weeks >= 1 ? `${plural(weeks, "week", "weeks")} of learning` : null;
}

/** Cyber Heroes' heading: "My learning weeks: 3", never readable as lesson Week 3. */
export function heroesWeeksLabel(weeks: number): string | null {
  return weeks >= 1 ? `My learning weeks: ${weeks}` : null;
}

export function weeksInARowLabel(weeks: number): string | null {
  return weeks >= 1 ? `${plural(weeks, "week", "weeks")} in a row` : null;
}

/** The children's lines per course: brand new, this week done, this week still open. */
const CHILD_LINES: Record<"heroes" | "explorers" | "ops", { empty: string; fresh: string; done: string; open: string }> = {
  // primary school: warm, one exclamation at most
  heroes: {
    empty: "My learning weeks",
    fresh: "Play your first mission and this week lights up!",
    done: "You have learned this week. Well done!",
    open: "This week's mission is ready when you are.",
  },
  // ages 10 to 13: the narrator's voice on the case board
  explorers: {
    empty: "Your learning weeks",
    fresh: "Open your first case and this week lights up.",
    done: "This week's case work is done. See you next week, Agent.",
    open: "Your next case is ready when you are, Agent.",
  },
  // teens: plain, no fuss
  ops: {
    empty: "Your learning weeks",
    fresh: "Start a module and this week lights up.",
    done: "This week is done. See you next week.",
    open: "Your next module is ready when you are.",
  },
};

export function streakCopy(s: WeeklyStreak, look: StreakLook): StreakCopy {
  if (look !== "pro") {
    const words = CHILD_LINES[look];
    const title = (look === "heroes" ? heroesWeeksLabel : weeksOfLearningLabel)(s.weeksOfLearning) ?? words.empty;
    const line = s.weeksOfLearning === 0 ? words.fresh : s.thisWeekDone ? words.done : words.open;
    return { title, badge: null, line, sentence: joined(title, line) };
  }

  const title = "Your learning weeks";
  const badge = weeksInARowLabel(s.weeksInARow);
  const line = s.weeksOfLearning === 0
    ? "Finish your first topic and this week lights up."
    : s.thisWeekDone
      ? "This week is done."
      : "Finish a topic this week and it lights up.";
  return { title, badge, line, sentence: joined(badge ?? title, line) };
}
