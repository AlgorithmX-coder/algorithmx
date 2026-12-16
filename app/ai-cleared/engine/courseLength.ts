/* How long a course is, worked out from its own module list, so the course
 * home and its side card say the same thing and cannot fall behind when a
 * module is added. Client-safe: no imports. */

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** "seven"; the digits past twelve. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}

/** "Seven"; the digits past twelve. */
export function CountWord(n: number): string {
  const w = countWord(n);
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/** The whole course in minutes: every module's own minutes added up. */
export function totalMinutes(list: readonly { minutes: number }[]): number {
  return list.reduce((a, m) => a + m.minutes, 0);
}

/** "Seven modules, about 146 minutes" */
export function courseLengthLine(list: readonly { minutes: number }[]): string {
  return `${CountWord(list.length)} modules, about ${totalMinutes(list)} minutes`;
}
