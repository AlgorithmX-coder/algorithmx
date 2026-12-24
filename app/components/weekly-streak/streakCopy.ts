import type { WeeklyStreak } from "@/app/lib/weeklyStreak";

/* The words of the weekly streak, per course look. Kept apart from the
 * component so every state's wording is tested and easy to review.
 *
 * Children's courses are gentle by rule: nothing about losing or breaking a
 * streak, no countdowns, no pressure. A week with nothing in it just reads as
 * a new week, and a learner coming back after a break is welcomed, never told
 * what they missed. The number of weeks only shows once it is at least 1. */

export type StreakLook = "pro" | "heroes";

export interface StreakCopy {
  /** The small heading over the seven days. */
  title: string;
  /** The line under the days. */
  line: string;
  /** "2 weeks in a row", or null when there is no run to show. */
  badge: string | null;
  /** Everything above as one sentence for a screen reader. */
  sentence: string;
}

/** A heading and a line as one sentence: a full stop after the heading unless it has its own. */
const joined = (title: string, line: string) => `${/[.!?]$/.test(title) ? title : `${title}.`} ${line}`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function weeksBadge(weeks: number): string | null {
  return weeks >= 1 ? `${plural(weeks, "week", "weeks")} in a row` : null;
}

export function streakCopy(s: WeeklyStreak, look: StreakLook): StreakCopy {
  const badge = weeksBadge(s.weeksInARow);
  const days = plural(s.daysThisWeek, "day", "days");

  if (look === "heroes") {
    const title = s.welcomeBack ? "Great to see you, Cyber Hero!" : "My hero week";
    if (!s.everActive) {
      const line = "Play any mission and today lights up!";
      return { title, line, badge: null, sentence: joined(title, line) };
    }
    if (s.daysThisWeek === 0) {
      const line = "A brand new week! Play any mission and today lights up.";
      return {
        title, line, badge,
        sentence: badge ? `A brand new week, ${badge} so far. Play any mission and today lights up.` : joined(title, line),
      };
    }
    const line = `You learnt on ${days} this week!`;
    return {
      title, line, badge,
      sentence: `${s.welcomeBack ? `${title} ` : ""}${days} this week${badge ? `, ${badge}` : ""}.`,
    };
  }

  const title = "Your learning week";
  if (!s.everActive) {
    const line = "Finish a topic on any day and that day lights up here.";
    return { title, line, badge: null, sentence: joined(title, line) };
  }
  if (s.daysThisWeek === 0) {
    const line = "A new week. Finish a topic and today lights up.";
    return {
      title, line, badge,
      sentence: badge ? `A new week, ${badge} so far. Finish a topic and today lights up.` : joined(title, line),
    };
  }
  return { title, line: `${days} this week`, badge, sentence: `${days} this week${badge ? `, ${badge}` : ""}.` };
}
