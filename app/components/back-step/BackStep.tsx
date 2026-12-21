"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackGoal } from "@/app/lib/plausible";
import { analyticsPath } from "@/app/lib/analyticsPath";
import { HOME, showsBackHome } from "./backStepRules";
import "./back-step.css";

/**
 * A small "Back to home" button, bottom right, on every public page (the
 * list is in ./backStepRules.ts). Mounted once, in the root layout, so a new
 * public page only has to be added to that list.
 */
export default function BackStep() {
  const pathname = usePathname() || "/";
  const shows = showsBackHome(pathname);

  /* On a phone a fixed button always sits on something, and on these pages
     that was body copy and even the Purchase button. So while the visitor
     scrolls DOWN, reading, <html data-axb-away> is set and the phone styles
     slide the button (and the landing's pause button) off the bottom edge.
     Scrolling up, the top of the page and the end of the page bring them
     back. Desktop has no rule for the attribute, so nothing changes there. */
  useEffect(() => {
    if (!shows) return;
    const root = document.documentElement;
    let lastY = window.scrollY;
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const atTop = y < 160;
      const atEnd = y + window.innerHeight >= root.scrollHeight - 120;
      if (atTop || atEnd || y < lastY - 8) {
        delete root.dataset.axbAway;
        lastY = y;
      } else if (y > lastY + 8) {
        root.dataset.axbAway = "";
        lastY = y;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      delete root.dataset.axbAway;
    };
  }, [shows, pathname]);

  if (!shows) return null;

  return (
    <Link
      key={pathname}
      className="axb"
      href={HOME.href}
      onClick={() => trackGoal("Back step", { props: { from: analyticsPath(pathname) } })}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{HOME.label}</span>
    </Link>
  );
}
