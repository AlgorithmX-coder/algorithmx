/* How long each AI Cleared module takes, by module id, in minutes: the one
 * place these numbers are set. The module list (manifests/index.ts), each
 * module's own intro, the course home, the join page and every sales page
 * (salesFacts.ts) read them from here. Client-safe: plain data.
 *
 * Measured December 2026 from the words a learner reads (every screen,
 * card and option, the explanation of the option picked, Prove at five
 * items and the final at ten, the longest desk's text) at 175 words a
 * minute, plus about 4 seconds a tap and 12 a decision, plus writing the
 * Module 2 prompt and listening to the Module 7 call; each rounded to the
 * nearest five. 120 in all: "about two hours". */
export const CLEARED_MODULE_MINUTES: Readonly<Record<number, number>> = {
  1: 15,
  2: 15,
  3: 30,
  4: 20,
  6: 10,
  7: 15,
  5: 15,
};
