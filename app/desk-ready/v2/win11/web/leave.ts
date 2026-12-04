/* Holiday on Northfield's HR site: working days, bank holidays, what is
 * left to book, and who else is off. Dates are "YYYY-MM-DD". Pure and
 * unit-tested; the HR page and the checks both use it. */

import type { LeaveRequest, TeamLeave } from "./webState";

/** Bank holidays in England and Wales. */
export const BANK_HOLIDAYS: Record<string, string> = {
  "2026-01-01": "New Year's Day",
  "2026-04-03": "Good Friday",
  "2026-04-06": "Easter Monday",
  "2026-05-04": "Early May bank holiday",
  "2026-05-25": "Spring bank holiday",
  "2026-08-31": "Summer bank holiday",
  "2026-12-25": "Christmas Day",
  "2026-12-28": "Boxing Day (substitute day)",
  "2027-01-01": "New Year's Day",
  "2027-03-26": "Good Friday",
  "2027-03-29": "Easter Monday",
  "2027-05-03": "Early May bank holiday",
  "2027-05-31": "Spring bank holiday",
  "2027-08-30": "Summer bank holiday",
  "2027-12-27": "Christmas Day (substitute day)",
  "2027-12-28": "Boxing Day (substitute day)",
};

const pad = (n: number) => String(n).padStart(2, "0");
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOf = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = dateOf(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
};

export const isWeekend = (s: string) => [0, 6].includes(dateOf(s).getDay());
export const isWorkingDay = (s: string) => !isWeekend(s) && !BANK_HOLIDAYS[s];

/** Every date from `from` to `to`, both included. */
export function daysBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** The working days from `from` to `to` (no weekends, no bank holidays). */
export const workingDays = (from: string, to: string) => daysBetween(from, to).filter(isWorkingDay);

/** "Wed 16 Dec" */
export const shortDay = (s: string) => dateOf(s).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
/** "Wednesday 16 December" */
export const longDay = (s: string) => dateOf(s).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** Days still to book: the balance less every request not cancelled. */
export const leftToBook = (balance: number, leave: LeaveRequest[]) => balance - leave.filter((l) => l.status !== "cancelled").reduce((a, l) => a + l.days, 0);

export interface Clash {
  who: string;
  days: string[];
}

/** Who else is off on the working days asked for. */
export function clashesFor(from: string, to: string, team: TeamLeave[]): Clash[] {
  const mine = new Set(workingDays(from, to));
  const out: Clash[] = [];
  for (const t of team) {
    const days = workingDays(t.from, t.to).filter((d) => mine.has(d));
    if (!days.length) continue;
    const had = out.find((c) => c.who === t.who);
    if (had) had.days.push(...days);
    else out.push({ who: t.who, days });
  }
  return out;
}

/** "16, 17 and 18 December" */
export function dayList(days: string[]): string {
  if (!days.length) return "";
  const nums = days.map((d) => String(dateOf(d).getDate()));
  const month = dateOf(days[days.length - 1]).toLocaleDateString("en-GB", { month: "long" });
  const list = nums.length === 1 ? nums[0] : `${nums.slice(0, -1).join(", ")} and ${nums[nums.length - 1]}`;
  return `${list} ${month}`;
}

/** The Monday of the week a date is in. */
export function mondayOf(s: string): string {
  const d = dateOf(s);
  const back = (d.getDay() + 6) % 7;
  return addDays(s, -back);
}

/** The grid for a month view: weeks Monday to Sunday, with the days of the
 *  months either side as null. */
export function monthGrid(month: string): (string | null)[][] {
  const [y, m] = month.split("-").map(Number);
  const first = `${y}-${pad(m)}-01`;
  const last = ymd(new Date(y, m, 0));
  const weeks: (string | null)[][] = [];
  let week: (string | null)[] = [];
  for (let d = mondayOf(first); d <= last || week.length; d = addDays(d, 1)) {
    week.push(d.slice(0, 7) === month ? d : null);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
      if (d >= last) break;
    }
  }
  return weeks;
}

export const monthLabel = (month: string) => dateOf(`${month}-01`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
export const shiftMonth = (month: string, n: number) => {
  const d = dateOf(`${month}-01`);
  d.setMonth(d.getMonth() + n);
  return ymd(d).slice(0, 7);
};
