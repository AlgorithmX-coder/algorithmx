"use client";

import { useEffect } from "react";
import { ignoreThisBrowser } from "@/app/lib/plausibleIgnore";

/* Renders nothing. The admin layout shows it to signed-in staff only, and it
 * keeps their own visits to the public pages out of the traffic figures
 * (see app/lib/plausibleIgnore.ts). */
export default function SkipStaffCounting() {
  useEffect(() => {
    ignoreThisBrowser();
  }, []);
  return null;
}
