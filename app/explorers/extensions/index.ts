/* Registry of BUILT Cyber Explorers extensions, keyed by case number.
 *
 * Pure data (no React), so the case board, the end-of-case choice, the
 * finish action and the staff class view all read the same list. To add a
 * case's extension: write caseNN.ts (see types.ts and case01.ts) and add one
 * line below. content.test.ts then checks its shape. Nothing else changes. */

import type { ExplorersExtension } from "./types";
import { CASE01_EXTENSION } from "./case01";
import { CASE02_EXTENSION } from "./case02";
import { CASE03_EXTENSION } from "./case03";
import { CASE04_EXTENSION } from "./case04";
import { CASE05_EXTENSION } from "./case05";
import { CASE06_EXTENSION } from "./case06";
import { CASE07_EXTENSION } from "./case07";
import { CASE08_EXTENSION } from "./case08";
import { CASE09_EXTENSION } from "./case09";
import { CASE10_EXTENSION } from "./case10";
import { CASE11_EXTENSION } from "./case11";
import { CASE12_EXTENSION } from "./case12";
import { CASE13_EXTENSION } from "./case13";
import { CASE14_EXTENSION } from "./case14";
import { CASE15_EXTENSION } from "./case15";
import { CASE16_EXTENSION } from "./case16";
import { CASE17_EXTENSION } from "./case17";
import { CASE18_EXTENSION } from "./case18";
import { CASE19_EXTENSION } from "./case19";
import { CASE20_EXTENSION } from "./case20";

export const EXPLORERS_EXTENSIONS: Record<number, ExplorersExtension> = {
  1: CASE01_EXTENSION,
  2: CASE02_EXTENSION,
  3: CASE03_EXTENSION,
  4: CASE04_EXTENSION,
  5: CASE05_EXTENSION,
  6: CASE06_EXTENSION,
  7: CASE07_EXTENSION,
  8: CASE08_EXTENSION,
  9: CASE09_EXTENSION,
  10: CASE10_EXTENSION,
  11: CASE11_EXTENSION,
  12: CASE12_EXTENSION,
  13: CASE13_EXTENSION,
  14: CASE14_EXTENSION,
  15: CASE15_EXTENSION,
  16: CASE16_EXTENSION,
  17: CASE17_EXTENSION,
  18: CASE18_EXTENSION,
  19: CASE19_EXTENSION,
  20: CASE20_EXTENSION,
};

export function extensionForCase(caseNo: number): ExplorersExtension | null {
  return Number.isInteger(caseNo) ? EXPLORERS_EXTENSIONS[caseNo] ?? null : null;
}

/** The case numbers that have an extension, lowest first. */
export const EXTENSION_CASES: number[] = Object.keys(EXPLORERS_EXTENSIONS)
  .map(Number)
  .sort((a, b) => a - b);

/** "Case 001", as the case board and staff views write a case. */
export function caseLabel(caseNo: number): string {
  return `Case ${String(caseNo).padStart(3, "0")}`;
}

/** "Case 001 Extension: The Copycat". */
export function extensionFullTitle(ext: ExplorersExtension): string {
  return `${caseLabel(ext.caseNo)} Extension: ${ext.title}`;
}

/** The ResumePoint unit an extension's place is saved under (course
 *  "explorers"). Not a case id, so the case board never takes it for a case
 *  in progress, and the content stamps never restart a case because of it. */
export function extensionUnit(caseNo: number): string {
  return `explorers-m${String(caseNo).padStart(2, "0")}-ext`;
}
