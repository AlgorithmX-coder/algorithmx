"use client";

/* Keeping the next thing to do in view (extension standard, rules 17 and 18).
 *
 * A stage opens its parts one at a time, and the reflection its questions:
 * each new one appears below the last. When one more opens, it is brought
 * into view, so nobody has to scroll to find it. Coming back part-way (a
 * reload, or "carry on"), the screen opens on the newest open one rather than
 * the top. A fresh start (only the first one open) is left at the top. */

import { useEffect, useRef, type RefObject } from "react";

/** `count`: how many items are open now; the newest is the container's
 *  child number `count - 1`. */
export function useFollowNewest(container: RefObject<HTMLElement | null>, count: number) {
  const prev = useRef<number | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = count;
    const mount = before === null;
    if (mount ? count <= 1 : count <= before) return;
    // Two frames: after the new item has laid out, and after the shell's own
    // scroll to the top when a stage opens.
    let inner = 0;
    let done = false;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => {
        done = true;
        const el = container.current?.children[count - 1] as HTMLElement | undefined;
        if (!el) return;
        const reduce = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollIntoView({ block: mount ? "start" : "nearest", behavior: mount || reduce ? "auto" : "smooth" });
      });
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
      // Cancelled before it scrolled (React runs a new effect twice in
      // development): the next run should still scroll.
      if (!done) prev.current = before;
    };
  }, [container, count]);
}
