/* The weekly streak maths, shared by every course that shows one (Cyber
 * Heroes, Cyber Explorers, Cyber Ops, Cyber Pro). Pure: no database, no
 * clock of its own, so the tests can pin "now" to any moment.
 *
 * The rules (design brief, 2026-12-24):
 *   - A day is a calendar day in the UK (Europe/London), so learning at
 *     half past midnight in summer counts for the day the learner sees on
 *     their clock, not the UTC one.
 *   - A week runs Monday to Sunday.
 *   - "Weeks in a row" counts back through consecutive weeks with at least
 *     one active day. It starts from this week when this week has one, and
 *     otherwise from last week, so the number does not drop to nothing on a
 *     Monday morning before the learner has had a chance to start.
 *
 * Days are handled as "YYYY-MM-DD" keys. Once an instant has been turned
 * into a UK key, every other step is plain calendar arithmetic on whole days
 * (counted in UTC, where every day is 24 hours long), so a week with a clock
 * change in it is still seven days. */

export const STREAK_TIME_ZONE = "Europe/London";

const DAY_MS = 86_400_000;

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

export const WEEKDAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export const WEEKDAY_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export interface StreakDay {
  key: string;
  /** 0 for Monday to 6 for Sunday. */
  index: number;
  active: boolean;
  today: boolean;
  /** Later this week than today. */
  future: boolean;
}

export interface WeeklyStreak {
  /** Monday to Sunday of the current UK week. */
  days: StreakDay[];
  /** Active days so far this week. */
  daysThisWeek: number;
  /** Consecutive weeks with learning, as described at the top of this file. */
  weeksInARow: number;
  /** Any active day at all has been recorded. False for a brand-new learner. */
  everActive: boolean;
  /** This week is active, last week was not, and there was learning before
   *  that: the learner has come back after a break. */
  welcomeBack: boolean;
}

/**
 * The streak for one learner on one course, from the UK day keys on which
 * they finished a real step. Keys after today (a clock that ran ahead) and
 * anything that is not a day key are ignored.
 */
export function weeklyStreak(activeDays: Iterable<string>, now: Date): WeeklyStreak {
  const today = dayNumber(ukDayKey(now)) as number;
  const thisMonday = mondayOf(today);

  const days = new Set<number>();
  const weeks = new Set<number>();
  for (const key of activeDays) {
    const n = dayNumber(key);
    if (n === null || n > today) continue;
    days.add(n);
    weeks.add(mondayOf(n));
  }

  const week: StreakDay[] = WEEKDAY_SHORT.map((_, i) => {
    const n = thisMonday + i;
    return { key: keyOf(n), index: i, active: days.has(n), today: n === today, future: n > today };
  });

  let start = weeks.has(thisMonday) ? thisMonday : thisMonday - 7;
  let weeksInARow = 0;
  while (weeks.has(start)) {
    weeksInARow++;
    start -= 7;
  }

  let earlier = false;
  for (const w of weeks) if (w < thisMonday - 7) { earlier = true; break; }

  return {
    days: week,
    daysThisWeek: week.filter((d) => d.active).length,
    weeksInARow,
    everActive: days.size > 0,
    welcomeBack: weeks.has(thisMonday) && !weeks.has(thisMonday - 7) && earlier,
  };
}
