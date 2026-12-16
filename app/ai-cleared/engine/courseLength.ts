/* How long a course is, worked out from its own module list, so the course
 * home, its side card and the course's own facts say the same thing and
 * cannot fall behind when a module is added. Under two hours it is said in
 * minutes ("about 66 minutes"); from two hours, in hours to the nearest
 * half hour ("about two and a half hours"). Client-safe: no imports. */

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

/** "about 66 minutes", "about two hours", "about two and a half hours". */
export function aboutLength(minutes: number): string {
  if (minutes < 120) return `about ${minutes} minutes`;
  const halves = Math.round(minutes / 30);
  const hours = Math.floor(halves / 2);
  return `about ${countWord(hours)}${halves % 2 ? " and a half" : ""} hours`;
}

/** "Seven modules, about two and a half hours" */
export function courseLengthLine(list: readonly { minutes: number }[]): string {
  return `${CountWord(list.length)} modules, ${aboutLength(totalMinutes(list))}`;
}
