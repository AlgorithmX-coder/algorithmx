/* AI Cleared as the sales pages describe it, in one place: which modules the
 * landing lists, in what order, and the length quoted on every sales page
 * (the /ai-cleared landing, /corporate and its holo version, the corporate
 * product line, the Cyber Secured invite line, and the EU AI Act and UK
 * GDPR pages).
 *
 * The course itself can be ahead of these. BUILD-SPEC section 11: course
 * length and module counts on sales pages change only when the new modules
 * go live, so the landing lists only the modules named in `shown`, and no
 * sales page names a module that is not. The minutes are never typed here:
 * the total and the range come from the shown modules' own minutes
 * (moduleMinutes.ts), so they cannot drift from the course.
 *
 * salesFacts.test.ts keeps `shown` in step with the course's own modules.
 *
 * Client-safe: plain data, and the length helper, which has no imports. */

import { aboutLength } from "./engine/courseLength";
import { CLEARED_MODULE_MINUTES } from "./moduleMinutes";
import { MODULE_LIST } from "./moduleList";

/** Module ids the landing lists, in the order it lists them. */
const SHOWN: readonly number[] = [1, 2, 3, 4, 6, 7, 5];

const SHOWN_MINUTES = SHOWN.map((n) => CLEARED_MODULE_MINUTES[n] ?? 0);

export const CLEARED_SALES = {
  /** Module ids the landing lists, in the order it lists them. */
  shown: SHOWN,
  /** The whole course, in minutes: the shown modules added up. */
  minutes: SHOWN_MINUTES.reduce((a, m) => a + m, 0),
  /** The shortest and the longest module, in minutes. */
  shortest: Math.min(...SHOWN_MINUTES),
  longest: Math.max(...SHOWN_MINUTES),
};

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** The modules the sales pages list, in their order: the place a learner
 *  reads ("Module 3") and the title, from the course's own list. */
export const clearedSalesModules: ReadonlyArray<{ place: number; title: string }> = SHOWN.map((n, i) => ({
  place: i + 1,
  title: MODULE_LIST.find((m) => m.n === n)?.title ?? "",
}));

/** How many modules the sales pages quote. */
export const clearedModuleCount = CLEARED_SALES.shown.length;

/** "seven", or the digits past twelve. */
export const clearedCountWord = WORDS[clearedModuleCount] ?? String(clearedModuleCount);

/** "Seven", for the start of a sentence. */
export const ClearedCountWord = clearedCountWord.charAt(0).toUpperCase() + clearedCountWord.slice(1);

/** "about two hours", said as the course home says it (engine/courseLength.ts). */
export const clearedLength = aboutLength(CLEARED_SALES.minutes);

/** "About two hours", for the start of a sentence. */
export const ClearedLength = clearedLength.charAt(0).toUpperCase() + clearedLength.slice(1);

/** "10 to 30": how long one module takes, from the shortest to the longest
 *  ("15" when they are all the same). Followed by "minutes". */
export const clearedModuleRange =
  CLEARED_SALES.shortest === CLEARED_SALES.longest ? String(CLEARED_SALES.longest) : `${CLEARED_SALES.shortest} to ${CLEARED_SALES.longest}`;
