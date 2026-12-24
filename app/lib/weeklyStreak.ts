/* The weekly streak maths, shared by every course that shows one (Cyber
 * Heroes, Cyber Explorers, Cyber Ops, Cyber Pro). Pure: no database, no
 * clock of its own, so the tests can pin "now" to any moment.
 *
 * These courses are built to be done once a week (a school lesson a week,
 * or a learner who can only log on once a week), so everything here is
 * counted in weeks. The days a learner finished something are recorded
 * (LearningDay) only to tell which weeks had learning in them.
 *
 * The rules (owner, 2026-12-24):
 *   - A day is a calendar day in the UK (Europe/London), so learning at
 *     half past midnight in summer counts for the day the learner sees on
 *     their clock, not the UTC one.
 *   - A week runs Monday to Sunday, and is lit when it has at least one
 *     active day.
 *   - "Weeks of learning" (the children's courses: Heroes, Explorers, Ops)
 *     is every lit week, ever. It only goes up, so a school holiday costs a
 *     child nothing. The children's display shows only weeks that were lit
 *     (earned), never an empty slot for a week that was not.
 *   - "Weeks in a row" (Cyber Pro) counts back through consecutive lit
 *     weeks. It starts from this week when this week is lit, and otherwise
 *     from last week, so the number holds until this week has ended.
 *
 * Days are handled as "YYYY-MM-DD" keys. Once an instant has been turned
 * into a UK key, every other step is plain calendar arithmetic on whole days
 * (counted in UTC, where every day is 24 hours long), so a week with a clock
 * change in it is still seven days. */

export const STREAK_TIME_ZONE = "Europe/London";

/** How many weeks the Cyber Pro display shows, this week included. */
export const STREAK_WEEKS_SHOWN = 6;

/** How many earned weeks before this one the children's display shows. */
export const EARNED_WEEKS_SHOWN = 6;

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const ukParts = new Intl.DateTimeFormat("en-GB", {
  timeZone: STREAK_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The UK calendar day an instant falls on, as "YYYY-MM-DD". */
export function ukDayKey(at: Date): string {
  let y = "", m = "", d = "";
  for (const p of ukParts.formatToParts(at)) {
    if (p.type === "year") y = p.value;
    else if (p.type === "month") m = p.value;
    else if (p.type === "day") d = p.value;
  }
  return `${y}-${m}-${d}`;
}

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Whole days since 1970-01-01 for a day key, or null when it is not one. */
function dayNumber(key: string): number | null {
  const m = KEY_RE.exec(key);
  if (!m) return null;
  const n = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / DAY_MS;
  return keyOf(n) === key ? n : null; // rejects "2026-02-30"
}

function keyOf(n: number): string {
  return new Date(n * DAY_MS).toISOString().slice(0, 10);
}

/** The Monday on or before a day, as a day number. */
function mondayOf(n: number): number {
  return n - ((new Date(n * DAY_MS).getUTCDay() + 6) % 7);
}

/** A day key as the value a Postgres DATE column stores (midnight UTC). */
export function dayKeyToDate(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

/** A Postgres DATE value read back through Prisma, as a day key. */
export function dateToDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** A day key as a short label, "7 Dec". */
export function shortDate(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]}`;
}

export interface StreakWeek {
  /** The week's Monday, as a day key. */
  monday: string;
  /** At least one active day in this week. */
  active: boolean;
  /** The current week (the last one). */
  thisWeek: boolean;
}

export interface WeeklyStreak {
  /** The last STREAK_WEEKS_SHOWN weeks, oldest first, this week last. */
  weeks: StreakWeek[];
  /** This week has at least one active day. */
  thisWeekDone: boolean;
  /** Children: the Mondays of the most recent lit weeks before this one,
   *  at most EARNED_WEEKS_SHOWN, oldest first. A week with nothing in it is
   *  simply not here. */
  earned: string[];
  /** Every week with learning in it, ever. Only goes up. */
  weeksOfLearning: number;
  /** Consecutive lit weeks, as described at the top of this file. */
  weeksInARow: number;
}

/**
 * The streak for one learner on one course, from the UK day keys on which
 * they finished a real step. Keys after today (a clock that ran ahead) and
 * anything that is not a day key are ignored.
 */
export function weeklyStreak(activeDays: Iterable<string>, now: Date): WeeklyStreak {
  const today = dayNumber(ukDayKey(now)) as number;
  const thisMonday = mondayOf(today);

  const lit = new Set<number>();
  for (const key of activeDays) {
    const n = dayNumber(key);
    if (n === null || n > today) continue;
    lit.add(mondayOf(n));
  }

  const weeks: StreakWeek[] = [];
  for (let i = STREAK_WEEKS_SHOWN - 1; i >= 0; i--) {
    const monday = thisMonday - 7 * i;
    weeks.push({ monday: keyOf(monday), active: lit.has(monday), thisWeek: i === 0 });
  }

  let start = lit.has(thisMonday) ? thisMonday : thisMonday - 7;
  let weeksInARow = 0;
  while (lit.has(start)) {
    weeksInARow++;
    start -= 7;
  }

  const earned = [...lit]
    .filter((m) => m < thisMonday)
    .sort((a, b) => b - a)
    .slice(0, EARNED_WEEKS_SHOWN)
    .reverse()
    .map(keyOf);

  return { weeks, earned, thisWeekDone: lit.has(thisMonday), weeksOfLearning: lit.size, weeksInARow };
}
