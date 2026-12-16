import type { ModuleManifest } from "../engine/types";
import { CLEARED_MODULE_MINUTES } from "../moduleMinutes";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";
import { ADDON_LEGAL } from "./addonLegal";
import { ADDON_HEALTH } from "./addonHealth";
import { ADDON_MONEY } from "./addonMoney";
import { ADDON_HIRING } from "./addonHiring";
import { ADDON_CHILDREN } from "./addonChildren";
import { ADDON_BUILDINGS } from "./addonBuildings";
import { ADDON_CUSTOMERS } from "./addonCustomers";
import { ADDON_HOMES } from "./addonHomes";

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

/* The optional add-ons (BUILD-SPEC section 11): about 7 minutes each,
 * picked by the task they cover, not the job. They sit outside the running
 * order and never count towards completion or the certificate, because
 * completion reads MODULE_LIST only (engine/completion.ts). Ids from 21 up,
 * so they can never meet a core module's id. Built two at a time; the rest
 * of the eight follow. */
export interface AddonSummary {
  n: number;
  task: string;
  title: string;
  minutes: number;
}

export const ADDON_LIST: AddonSummary[] = [ADDON_LEGAL, ADDON_HEALTH, ADDON_MONEY, ADDON_HIRING, ADDON_CHILDREN, ADDON_BUILDINGS, ADDON_CUSTOMERS, ADDON_HOMES].map((m) => ({ n: m.n, task: m.addon?.task ?? m.title, title: m.title, minutes: m.minutes }));

export function isAddon(n: number): boolean {
  return ADDON_LIST.some((a) => a.n === n);
}

const MANIFESTS: Partial<Record<number, ModuleManifest>> = {
  1: MODULE_1,
  2: MODULE_2,
  3: MODULE_3,
  4: MODULE_4,
  5: MODULE_5,
  6: MODULE_6,
  7: MODULE_7,
  21: ADDON_LEGAL,
  22: ADDON_HEALTH,
  23: ADDON_MONEY,
  24: ADDON_HIRING,
  25: ADDON_CHILDREN,
  26: ADDON_BUILDINGS,
  27: ADDON_CUSTOMERS,
  28: ADDON_HOMES,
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
  if (!m) return null;
  /* An add-on keeps its own "Add-on · about 7 minutes" eyebrow. */
  return m.addon ? m : placed(m);
}
