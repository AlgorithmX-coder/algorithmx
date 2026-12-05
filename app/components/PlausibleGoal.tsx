"use client";

import { useEffect, useRef } from "react";
import { trackGoal, trackOnce, type PlausibleProps } from "@/app/lib/plausible";

/* Fires one Plausible goal when it mounts and renders nothing. Use it in a
 * server component to count a page that confirms something happened (a
 * purchase, say). `once` is a dedupe key: with it, a refresh in the same
 * tab does not count again. Does nothing unless Plausible is configured
 * (see app/lib/plausible.ts). */
export default function PlausibleGoal({
  name,
  props,
  revenuePence,
  once,
}: {
  name: string;
  props?: PlausibleProps;
  revenuePence?: number;
  once?: string;
}) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    const opts = {
      props,
      revenue: typeof revenuePence === "number" ? { currency: "GBP" as const, amount: revenuePence / 100 } : undefined,
    };
    if (once) trackOnce(once, name, opts);
    else trackGoal(name, opts);
    // Mount only: the goal is about arriving on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
