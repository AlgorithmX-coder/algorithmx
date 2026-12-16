import type { ModuleManifest } from "../engine/types";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";

/* The course map the rail shows. Modules without a manifest yet are listed
 * so the learner sees the whole journey; they open when their phase ships. */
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
  { n: 5, title: "Shadow AI and when to ask", minutes: 20, available: true },
  { n: 6, title: "When AI acts for you", minutes: 20, available: true },
  { n: 7, title: "Meetings, voices and fakes", minutes: 20, available: true },
];

const MANIFESTS: Partial<Record<number, ModuleManifest>> = {
  1: MODULE_1,
  2: MODULE_2,
  3: MODULE_3,
  4: MODULE_4,
  5: MODULE_5,
  6: MODULE_6,
  7: MODULE_7,
};

export function getModule(n: number): ModuleManifest | null {
  return MANIFESTS[n] ?? null;
}
