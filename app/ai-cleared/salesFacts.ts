/* AI Cleared as the sales pages describe it, in one place: which modules the
 * landing lists, in what order, and the length quoted on every sales page
 * (the /ai-cleared landing, /corporate and its holo version, the corporate
 * product line, and the EU AI Act and UK GDPR pages).
 *
 * The course itself can be ahead of these. BUILD-SPEC section 11: course
 * length and module counts on sales pages change only when the new modules
 * go live, so the landing lists only the modules named here, and no sales
 * page names a module that is not.
 *
 * At go-live, change the three values together:
 *   shown: [1, 2, 3, 4, 6, 7, 5]   (the running order; ids never change)
 *   minutes: the new total, in minutes
 *   moduleMinutes: about how long one module takes
 * salesFacts.test.ts keeps `shown` in step with the course's own modules.
 *
 * Client-safe: plain data, and the length helper, which has no imports. */

import { aboutLength } from "./engine/courseLength";

export const CLEARED_SALES = {
  /** Module ids the landing lists, in the order it lists them. */
  shown: [1, 2, 3, 4, 6, 7, 5] as readonly number[],
  /** The whole course, in minutes, as the sales pages say it. */
  minutes: 146,
  /** One module, in minutes, as the sales pages say it. */
  moduleMinutes: 20,
};

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** How many modules the sales pages quote. */
export const clearedModuleCount = CLEARED_SALES.shown.length;

/** "five", or the digits past twelve. */
export const clearedCountWord = WORDS[clearedModuleCount] ?? String(clearedModuleCount);

/** "Five", for the start of a sentence. */
export const ClearedCountWord = clearedCountWord.charAt(0).toUpperCase() + clearedCountWord.slice(1);

/** "about two and a half hours", said as the course home says it (engine/courseLength.ts). */
export const clearedLength = aboutLength(CLEARED_SALES.minutes);

/** "About two and a half hours", for the start of a sentence. */
export const ClearedLength = clearedLength.charAt(0).toUpperCase() + clearedLength.slice(1);

/** "twenty" for the module length in words, or the digits. */
const MINUTE_WORDS: Record<number, string> = { 10: "ten", 15: "fifteen", 20: "twenty", 25: "twenty-five", 30: "thirty" };
export const clearedModuleMinutesWord = MINUTE_WORDS[CLEARED_SALES.moduleMinutes] ?? String(CLEARED_SALES.moduleMinutes);
