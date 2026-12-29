import type { HeroesExtension } from "./types";
import { WEEK_1_EXTENSION } from "./week1";
import { WEEK_2_EXTENSION } from "./week2";
import { WEEK_3_EXTENSION } from "./week3";
import { WEEK_4_EXTENSION } from "./week4";
import { WEEK_5_EXTENSION } from "./week5";
import { WEEK_6_EXTENSION } from "./week6";
import { WEEK_7_EXTENSION } from "./week7";
import { WEEK_8_EXTENSION } from "./week8";
import { WEEK_9_EXTENSION } from "./week9";
import { WEEK_10_EXTENSION } from "./week10";
import { WEEK_11_EXTENSION } from "./week11";
import { WEEK_12_EXTENSION } from "./week12";
import { WEEK_13_EXTENSION } from "./week13";
import { WEEK_14_EXTENSION } from "./week14";
import { WEEK_15_EXTENSION } from "./week15";
import { WEEK_16_EXTENSION } from "./week16";
import { WEEK_17_EXTENSION } from "./week17";
import { WEEK_18_EXTENSION } from "./week18";
import { WEEK_19_EXTENSION } from "./week19";
import { WEEK_20_EXTENSION } from "./week20";

/**
 * Cyber Heroes week extensions ("Power-Ups"): one optional extension per
 * week, offered when the week is finished. They never count towards stars,
 * badges, stickers, unlocks or progress; finishing one only records
 * "Week N extension done" (see app/lib/heroesExtensions.ts).
 *
 * Adding Week N: write app/lesson/extensions/weekN.ts (the shape is enforced
 * by content.test.ts) and add one line here. The narration recorder and the
 * spoken-verdict audit pick the new file up on their own.
 */
export const EXTENSIONS: Record<number, HeroesExtension> = {
  1: WEEK_1_EXTENSION,
  2: WEEK_2_EXTENSION,
  3: WEEK_3_EXTENSION,
  4: WEEK_4_EXTENSION,
  5: WEEK_5_EXTENSION,
  6: WEEK_6_EXTENSION,
  7: WEEK_7_EXTENSION,
  8: WEEK_8_EXTENSION,
  9: WEEK_9_EXTENSION,
  10: WEEK_10_EXTENSION,
  11: WEEK_11_EXTENSION,
  12: WEEK_12_EXTENSION,
  13: WEEK_13_EXTENSION,
  14: WEEK_14_EXTENSION,
  15: WEEK_15_EXTENSION,
  16: WEEK_16_EXTENSION,
  17: WEEK_17_EXTENSION,
  18: WEEK_18_EXTENSION,
  19: WEEK_19_EXTENSION,
  20: WEEK_20_EXTENSION,
};

/** Weeks that have an extension, in order. */
export const EXTENSION_WEEKS: number[] = Object.keys(EXTENSIONS)
  .map(Number)
  .sort((a, b) => a - b);

export function extensionFor(week: number): HeroesExtension | null {
  return EXTENSIONS[week] ?? null;
}

export function extensionHref(week: number): string {
  return `/lesson/${week}/extension`;
}

/** Name for staff screens and reports, e.g. "Week 1: The Raccoon's Rematch". */
export function extensionStaffName(week: number): string {
  const ext = EXTENSIONS[week];
  if (!ext) return `Week ${week}`;
  const tail = ext.title.includes(":") ? ext.title.split(":").slice(1).join(":").trim() : ext.title;
  return `Week ${week}: ${tail}`;
}

/** Resume unit for a week's extension (ResumePoint course "heroes"). */
export function extensionResumeUnit(week: number): string {
  return `ext-${week}`;
}
