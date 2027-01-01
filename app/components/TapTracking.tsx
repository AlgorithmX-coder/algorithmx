"use client";

import { useEffect } from "react";
import { plausibleMode } from "@/app/lib/plausibleInit";
import { onTap } from "@/app/lib/tapTracking";

/**
 * Counts taps on links and buttons on the public marketing pages, as the
 * Plausible event "Tap". Mounted once, in the root layout; which pages and
 * what is sent live in app/lib/tapTracking.ts.
 *
 * One listener for the whole document. It runs in the capture phase, so it
 * sees the tap before a link changes the page, and it is passive, so it
 * cannot hold the tap up. With Plausible not configured nothing is added.
 */
export default function TapTracking() {
  useEffect(() => {
    if (!plausibleMode()) return;
    const options = { capture: true, passive: true };
    document.addEventListener("click", onTap, options);
    return () => document.removeEventListener("click", onTap, options);
  }, []);

  return null;
}
