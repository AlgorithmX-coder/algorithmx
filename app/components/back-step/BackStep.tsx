"use client";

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
  if (!showsBackHome(pathname)) return null;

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
