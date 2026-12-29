"use client";

/* The right-hand "The job, step by step" panel can be hidden (UAT 12-28: it
 * was always open and took a lot of the page).
 *
 * Wide screens: the panel sits beside the job, open by default. Hiding it
 * gives the job the freed width, and the choice is remembered for the rest of
 * the browser session (sessionStorage), on every stage and on a reload.
 * Narrow screens (the panel never fitted there): it opens on request as a
 * sheet over the page and closes again; that is not remembered, so a phone
 * never opens on a sheet covering the job. */

import { useCallback, useSyncExternalStore } from "react";

export const SIDE_HIDDEN_KEY = "oxt-side-hidden";
/** Below this width the panel is a sheet (matches extension.css). */
export const NARROW_QUERY = "(max-width: 1179px)";

const listeners = new Set<() => void>();
/* The narrow-screen sheet: page memory only, shared by every reader. */
let sheetOpen = false;
const readSheet = () => sheetOpen;
function writeSheet(open: boolean) {
  sheetOpen = open;
  for (const fn of listeners) fn();
}

function readHidden(): boolean {
  try {
    return window.sessionStorage.getItem(SIDE_HIDDEN_KEY) === "1";
  } catch {
    return false;
  }
}

function writeHidden(hidden: boolean) {
  try {
    if (hidden) window.sessionStorage.setItem(SIDE_HIDDEN_KEY, "1");
    else window.sessionStorage.removeItem(SIDE_HIDDEN_KEY);
  } catch {
    /* storage blocked: it still hides for this page */
  }
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function subscribeNarrow(fn: () => void) {
  const m = window.matchMedia(NARROW_QUERY);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
}

const readNarrow = () => window.matchMedia(NARROW_QUERY).matches;

/** Whether the panel is open now, and the switch for it. */
export function useSidePanel(): { open: boolean; narrow: boolean; setOpen: (open: boolean) => void } {
  const hidden = useSyncExternalStore(subscribe, readHidden, () => false);
  const sheet = useSyncExternalStore(subscribe, readSheet, () => false);
  const narrow = useSyncExternalStore(subscribeNarrow, readNarrow, () => false);
  const setOpen = useCallback(
    (open: boolean) => {
      if (narrow) writeSheet(open);
      else writeHidden(!open);
    },
    [narrow],
  );
  return { open: narrow ? sheet : !hidden, narrow, setOpen };
}
