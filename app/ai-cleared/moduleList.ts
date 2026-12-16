/* AI Cleared's module list: titles, minutes and running order. Light on
 * purpose (no manifest imports), so the sales pages and the homepage can
 * read the titles without shipping the course. manifests/index.ts
 * re-exports it. */

import { CLEARED_MODULE_MINUTES } from "./moduleMinutes";

/* The course map the rail shows. Modules without a manifest yet are listed
 * so the learner sees the whole journey; they open when their phase ships.
 *
 * The list's order is the running order, and a module's place in it is the
 * number the learner reads ("Module 5 of 7"). Ids never change: Module 5,
 * Shadow AI and the final assessment, keeps id 5 and runs last, after the
 * two modules added in December 2026 (ids 6 and 7). Saved progress, resume
 * points, certificates and the register all use the id. */
export interface ModuleSummary {
  n: number;
  title: string;
  minutes: number;
  available: boolean;
}

export const MODULE_LIST: ModuleSummary[] = [
  { n: 1, title: "What happens to what you type", minutes: CLEARED_MODULE_MINUTES[1], available: true },
  { n: 2, title: "The paste test", minutes: CLEARED_MODULE_MINUTES[2], available: true },
  { n: 3, title: "Get the answer without the data", minutes: CLEARED_MODULE_MINUTES[3], available: true },
  { n: 4, title: "Trust but verify", minutes: CLEARED_MODULE_MINUTES[4], available: true },
  { n: 6, title: "When AI acts for you", minutes: CLEARED_MODULE_MINUTES[6], available: true },
  { n: 7, title: "Meetings, voices and fakes", minutes: CLEARED_MODULE_MINUTES[7], available: true },
  { n: 5, title: "Shadow AI and when to ask", minutes: CLEARED_MODULE_MINUTES[5], available: true },
];

/* Where module `n` runs in a course's list, counted from 1; its id when it
 * is not in the list. */
export function placeOf(n: number, list: ModuleSummary[] = MODULE_LIST): number {
  const i = list.findIndex((m) => m.n === n);
  return i < 0 ? n : i + 1;
}
