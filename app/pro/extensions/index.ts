import type { ExtensionManifest } from "./types";
import module01 from "./module01";
import module02 from "./module02";
import module03 from "./module03";
import module04 from "./module04";
import module05 from "./module05";
import module06 from "./module06";
import module07 from "./module07";
import module08 from "./module08";
import module09 from "./module09";
import module10 from "./module10";
import module11 from "./module11";
import module12 from "./module12";
import module13 from "./module13";
import module14 from "./module14";
import module15 from "./module15";
import module16 from "./module16";
import module17 from "./module17";
import module18 from "./module18";
import module19 from "./module19";
import module20 from "./module20";
import module21 from "./module21";
import module22 from "./module22";
import { withOpeningRules } from "./openingRules";

/* Every Cyber Pro module Extension, by module number. Adding the next one is
 * one data file (module02.ts ...) and one line here: the course home strip,
 * the module page row, the module-finished choice, the route
 * /pro/extension/<n>, the save, the completion record and the staff view all
 * read from this list.
 *
 * Pure data (no React, no Prisma), so the client player, the server route
 * and the school progress view can all import it. */

const ALL: readonly ExtensionManifest[] = [module01, module02, module03, module04, module05, module06, module07, module08, module09, module10, module11, module12, module13, module14, module15, module16, module17, module18, module19, module20, module21, module22].map(withOpeningRules);

export const EXTENSIONS: ReadonlyMap<number, ExtensionManifest> = new Map(ALL.map((e) => [e.module, e]));

/** The record key for a finished extension: CourseUnitCompletion.course. Never
 *  ProProgress, so readiness and the certificate cannot move. */
export const PRO_EXT_COURSE = "pro-ext";

export function extensionFor(moduleN: number): ExtensionManifest | null {
  return EXTENSIONS.get(moduleN) ?? null;
}

export function extensionHref(moduleN: number): string {
  return `/pro/extension/${moduleN}`;
}

/** The module number for a module manifest id: "module-04" is 4, and
 *  "week-01" is Module 3 (its content predates the module numbering). */
export function moduleNumberForId(id: string): number | null {
  if (id === "week-01") return 3;
  const m = /^module-(\d{2})$/.exec(id);
  return m ? Number(m[1]) : null;
}

/** Where a module lives: /pro/moduleNN, or the Code Lab for Module 18. */
export function moduleHref(n: number): string {
  return n === 18 ? "/pro/code" : `/pro/module${String(n).padStart(2, "0")}`;
}
