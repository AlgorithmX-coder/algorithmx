/* AI Fluent's earlier course (edition 1, the nine modules), as an edition 2
 * learner's saved prompts and notes name it. A learner moved to the library
 * on 2026-12-24 (switch.ts) keeps what they saved in Modules 1 to 9; in the
 * library "Module 4" is a place on their own map, so those are marked as
 * from the earlier course. The titles are FLUENT_MODULE_LIST's (a test keeps
 * them the same); kept here as data so the player can import it without
 * the module manifests. Client-safe. */

export const EARLIER_COURSE_TITLES: Readonly<Record<number, string>> = {
  1: "The loop",
  2: "Say what you want",
  3: "Fix the prompt, not the output",
  4: "Summarise",
  5: "Draft",
  6: "Analyse",
  7: "Research",
  8: "Verify and automate",
  9: "Your real task",
};

const MARK = " (earlier course)";

/* A note's group heading reads "Module 4: Summarise (earlier course)". */
export const earlierNoteTitles = (): Record<number, string> => Object.fromEntries(Object.entries(EARLIER_COURSE_TITLES).map(([n, t]) => [Number(n), `${t}${MARK}`]));

/* A saved prompt's line reads "Module 4 (earlier course)". */
export const earlierPromptLabels = (): Record<number, string> => Object.fromEntries(Object.keys(EARLIER_COURSE_TITLES).map((n) => [Number(n), `Module ${n}${MARK}`]));
