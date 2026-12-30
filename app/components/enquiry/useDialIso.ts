"use client";

import { useState, useSyncExternalStore } from "react";
import { DEFAULT_DIAL_ISO, guessDialIso } from "@/app/lib/dialCodes";

/* The browser's settings do not change while the page is open, so there is
   nothing to subscribe to. */
const noSubscribe = () => () => {};

let cached: string | null = null;
function browserGuess(): string {
  if (cached) return cached;
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language];
  cached = guessDialIso({ timeZone, languages });
  return cached;
}

/**
 * The dial-code picker's country (an ISO code such as "GB").
 *
 * The server renders the United Kingdom, and so does the first client render
 * during hydration (useSyncExternalStore's server snapshot), so the markup
 * always matches. Straight after, React re-renders with the browser's guess.
 * Once the visitor picks a country themselves, that choice wins.
 */
export function useDialIso(): [string, (iso: string) => void] {
  const guessed = useSyncExternalStore(noSubscribe, browserGuess, () => DEFAULT_DIAL_ISO);
  const [picked, setPicked] = useState<string | null>(null);
  return [picked ?? guessed, setPicked];
}
