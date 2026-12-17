"use client";

import { useEffect, useState } from "react";
import { PHONE_LAYOUT, replyOutOfView, replyScrollTop } from "./seeNew";
import { scrollBehaviorFor } from "./logic";

/* A button in the verdict, on a phone only and only while the new reply is
 * out of view: it scrolls up to the reply and moves the focus there, so a
 * screen reader reads it next. The verdict and Continue stay where they
 * are until it is pressed. Nothing on a laptop. */
function find(selector: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(selector);
}

function inset(): number {
  const nav = document.querySelector<HTMLElement>(".cv2-coach .cv2-nav");
  return nav && getComputedStyle(nav).position === "sticky" ? nav.getBoundingClientRect().height : 0;
}

function hidden(selector: string): boolean {
  if (typeof window.matchMedia !== "function" || !window.matchMedia(PHONE_LAYOUT).matches) return false;
  const el = find(selector);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const box = el.closest<HTMLElement>(".fph-panel, .fck-panel")?.getBoundingClientRect();
  return replyOutOfView({ top: r.top, bottom: r.bottom, viewHeight: window.innerHeight, clip: box ? { top: box.top, bottom: box.bottom } : undefined, inset: inset() });
}

export function SeeNewReply({ selector }: { selector: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setShow(hidden(selector)));
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [selector]);
  const go = () => {
    const el = find(selector);
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: replyScrollTop({ top: el.getBoundingClientRect().top, scrollY: window.scrollY }), behavior: scrollBehaviorFor(reduced) });
    el.focus({ preventScroll: true });
  };
  return (
    /* always drawn, hidden when not needed: the coach brings a verdict into
     * view when its words change, and showing or hiding this must not count */
    <button type="button" className="fck-seenew" hidden={!show} onClick={go}>
      See the new reply
    </button>
  );
}
