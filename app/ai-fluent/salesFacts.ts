/* AI Fluent as the sales pages describe it, in one place, like AI Cleared's
 * (app/ai-cleared/salesFacts.ts): how many modules, which ones everyone
 * takes, how many more a learner picks, and the least time the course
 * takes. Every number comes from the library catalogue, so none can drift
 * from the course: nothing here is typed by hand.
 *
 * The length is the least a learner needs to finish: the five core
 * modules, the finish, and the shortest modules they could pick to make up
 * the four. Sales pages say it is "at least" that.
 *
 * Client-safe: plain data from the catalogue, which has no server imports. */

import { CORE_MODULES, FINISH_MODULE, LIBRARY, MIN_CHOSEN_PASSED } from "./library/catalogue";

const OPEN = LIBRARY.filter((m) => m.available);
const minutesOf = (n: number) => LIBRARY.find((m) => m.n === n)?.minutes ?? 0;
const CHOOSABLE = OPEN.filter((m) => m.group !== "core" && m.group !== "finish");
const SHORTEST_PICKS = CHOOSABLE.map((m) => m.minutes).sort((a, b) => a - b).slice(0, MIN_CHOSEN_PASSED);
const ALL_MINUTES = OPEN.map((m) => m.minutes);

export const FLUENT_SALES = {
  /** Every module a learner can open. */
  modules: OPEN.length,
  /** The core everyone takes, in order. */
  core: CORE_MODULES,
  /** The last module everyone takes. */
  finish: FINISH_MODULE,
  /** The fewest more modules a learner passes to finish. */
  pick: MIN_CHOSEN_PASSED,
  /** The modules they pick from (skills and jobs). */
  choosable: CHOOSABLE.length,
  /** The least time the course takes, in minutes. */
  leastMinutes: CORE_MODULES.reduce((a, n) => a + minutesOf(n), 0) + minutesOf(FINISH_MODULE) + SHORTEST_PICKS.reduce((a, m) => a + m, 0),
  /** The shortest and the longest module, in minutes. */
  shortest: Math.min(...ALL_MINUTES),
  longest: Math.max(...ALL_MINUTES),
};

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const word = (n: number) => WORDS[n] ?? String(n);

/** "3 hours 15 minutes", "3 hours", "45 minutes". */
export function hoursAndMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hs = h ? `${h} ${h === 1 ? "hour" : "hours"}` : "";
  const ms = m ? `${m} minutes` : "";
  return [hs, ms].filter(Boolean).join(" ") || "0 minutes";
}

/** 73: every module, as digits (a sales page writes it at the start of a sentence too). */
export const fluentModuleCount = FLUENT_SALES.modules;
/** "five": the core modules. */
export const fluentCoreWord = word(FLUENT_SALES.core.length);
/** "four": the fewest more a learner picks. */
export const fluentPickWord = word(FLUENT_SALES.pick);
/** "at least 3 hours 15 minutes". */
export const fluentLeastLength = `at least ${hoursAndMinutes(FLUENT_SALES.leastMinutes)}`;
/** "At least 3 hours 15 minutes", for the start of a sentence. */
export const FluentLeastLength = fluentLeastLength.charAt(0).toUpperCase() + fluentLeastLength.slice(1);
/** "15 to 30": how long one module takes. Followed by "minutes". */
export const fluentModuleRange = FLUENT_SALES.shortest === FLUENT_SALES.longest ? String(FLUENT_SALES.longest) : `${FLUENT_SALES.shortest} to ${FLUENT_SALES.longest}`;
