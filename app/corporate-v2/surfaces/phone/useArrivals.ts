"use client";

import { useEffect, useState } from "react";

/** Lets a list arrive one item at a time, as prompts do when someone is
 * prompt bombing: returns how many of `total` have arrived so far. Starts
 * again whenever `runKey` changes. Calls onArrive after each arrival (use
 * it to make the phone buzz). */
export function useArrivals(total: number, everyMs: number, runKey: unknown, onArrive?: (n: number) => void): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    if (total <= 0) return;
    let i = 0;
    const tick = () => {
      i += 1;
      setN(i);
      onArrive?.(i);
      if (i < total) t = setTimeout(tick, everyMs);
    };
    let t = setTimeout(tick, 350);
    return () => clearTimeout(t);
    // onArrive is deliberately left out: a new callback each render must not restart the run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [total, everyMs, runKey]);
  return n;
}
