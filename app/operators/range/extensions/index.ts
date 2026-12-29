/* Registry of BUILT Cyber Ops extensions, keyed by module number.
 *
 * Pure data (no React), so the server pages, the finish action and the
 * client player all read the same list. To add a module's extension: write
 * extNN.ts (see types.ts and ext01.ts) and add one line below. Nothing else
 * changes: the course home clip, the module-finished choice, the route and
 * the staff view all follow this list. */

import type { ExtensionDef } from "./types";
import { EXT01 } from "./ext01";
import { EXT02 } from "./ext02";
import { EXT03 } from "./ext03";
import { EXT04 } from "./ext04";
import { EXT05 } from "./ext05";
import { EXT06 } from "./ext06";
import { EXT07 } from "./ext07";
import { EXT08 } from "./ext08";
import { EXT09 } from "./ext09";
import { EXT10 } from "./ext10";
import { EXT11 } from "./ext11";
import { EXT12 } from "./ext12";
import { EXT13 } from "./ext13";
import { EXT14 } from "./ext14";
import { EXT15 } from "./ext15";
import { EXT16 } from "./ext16";
import { EXT17 } from "./ext17";
import { EXT18 } from "./ext18";
import { EXT19 } from "./ext19";
import { EXT20 } from "./ext20";

export const EXTENSIONS: Record<number, ExtensionDef> = {
  1: EXT01,
  2: EXT02,
  3: EXT03,
  4: EXT04,
  5: EXT05,
  6: EXT06,
  7: EXT07,
  8: EXT08,
  9: EXT09,
  10: EXT10,
  11: EXT11,
  12: EXT12,
  13: EXT13,
  14: EXT14,
  15: EXT15,
  16: EXT16,
  17: EXT17,
  18: EXT18,
  19: EXT19,
  20: EXT20,
};

export function extensionFor(moduleNo: number): ExtensionDef | null {
  return Number.isInteger(moduleNo) ? EXTENSIONS[moduleNo] ?? null : null;
}

/** The module numbers that have an extension, lowest first. */
export const EXTENSION_MODULES: number[] = Object.keys(EXTENSIONS)
  .map(Number)
  .sort((a, b) => a - b);

/** "M01+", the extension's short code. */
export function extensionCode(moduleNo: number): string {
  return `M${String(moduleNo).padStart(2, "0")}+`;
}

/** Where an extension is played. */
export function extensionHref(moduleNo: number): string {
  return `/operators/extension/${moduleNo}`;
}

/** About how long the reflection and the debrief take, for the stages overview.
 *  An extension's `minutes` is its stages' minutes plus these two. */
export const REFLECT_MINUTES = 5;
export const DEBRIEF_MINUTES = 3;
