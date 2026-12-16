import type { ModuleManifest } from "../engine/types";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";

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
  { n: 1, title: "What happens to what you type", minutes: 20, available: true },
  { n: 2, title: "The paste test", minutes: 22, available: true },
  { n: 3, title: "Get the answer without the data", minutes: 20, available: true },
  { n: 4, title: "Trust but verify", minutes: 24, available: true },
  { n: 6, title: "When AI acts for you", minutes: 20, available: true },
  { n: 7, title: "Meetings, voices and fakes", minutes: 20, available: true },
  { n: 5, title: "Shadow AI and when to ask", minutes: 20, available: true },
];

/* Where module `n` runs in a course's list, counted from 1; its id when it
 * is not in the list. */
export function placeOf(n: number, list: ModuleSummary[] = MODULE_LIST): number {
  const i = list.findIndex((m) => m.n === n);
  return i < 0 ? n : i + 1;
}

const MANIFESTS: Partial<Record<number, ModuleManifest>> = {
  1: MODULE_1,
  2: MODULE_2,
  3: MODULE_3,
  4: MODULE_4,
  5: MODULE_5,
  6: MODULE_6,
  7: MODULE_7,
};

/* A manifest as the learner meets it: its place from the list, and the
 * intro's eyebrow ("Module 5 of 7 · about 20 minutes") built from the list,
 * so the running order is written down once. Made once per module, so the
 * same object comes back every time. */
const PLACED = new Map<number, ModuleManifest>();
function placed(m: ModuleManifest): ModuleManifest {
  const hit = PLACED.get(m.n);
  if (hit) return hit;
  const place = placeOf(m.n);
  const row = MODULE_LIST.find((x) => x.n === m.n);
  const eyebrow = `Module ${place} of ${MODULE_LIST.length} · about ${row?.minutes ?? m.minutes} minutes`;
  const learn = m.learn.map((L, i) => (i === 0 && L.kind === "intro" ? { ...L, eyebrow } : L));
  const out: ModuleManifest = { ...m, place, learn };
  PLACED.set(m.n, out);
  return out;
}

export function getModule(n: number): ModuleManifest | null {
  const m = MANIFESTS[n];
  return m ? placed(m) : null;
}
