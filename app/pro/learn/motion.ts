"use client";

import { useSyncExternalStore } from "react";

/* Shared motion settings for Cyber Pro: the typing pace used by the terminal
 * demos and "Type it for me", and the learner's reduced-motion setting. */

/** Milliseconds per typed character: quick enough to feel live, slow enough to read. */
export const TYPE_MS = 55;

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

/** True when the learner has asked their device for less motion. False on the server. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => (typeof window !== "undefined" && !!window.matchMedia && window.matchMedia(QUERY).matches),
    () => false,
  );
}
