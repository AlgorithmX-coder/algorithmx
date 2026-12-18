import type { DoStep } from "./types";

/* A step that tells the learner to press Ctrl+S. While one is on screen,
 * Ctrl+S anywhere on the page belongs to the practice computer: the browser's
 * own "Save page" box must never open in its place. */
export function asksForSave(step: DoStep): boolean {
  if (step.kind !== "sim") return false;
  return /ctrl\s*\+\s*s\b/i.test([step.say, ...step.hints].join(" "));
}

/** The key itself: Ctrl+S (Cmd+S on a Mac), nothing else held. */
export function isSaveKey(e: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): boolean {
  return (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "s";
}

/* Small boxes inside the practice Excel that keep their keys to themselves
 * (the Name Box, Search, the font boxes): Ctrl+S typed in one goes to Excel. */
export const KEEP_TO_SELF = ".xl-namebox, .xl-search, .xl-combo";
