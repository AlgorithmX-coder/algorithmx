"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { trackGoal } from "@/app/lib/plausible";
import { backStep, nextTrail, type BackStep as Step } from "./backStepRules";
import "./back-step.css";

/**
 * A small "Back to <page>" button, bottom right, on every public page
 * (the list and the rules are in ./backStepRules.ts). Mounted once, in the root
 * layout, so a new public page only has to be added to that list.
 *
 * The tab's trail of pages lives in sessionStorage, so it survives the
 * full page loads some landing pages still do between each other. Where
 * the page before really is the browser's previous entry (a step inside
 * this document), the button is a real browser back, which keeps the
 * scroll position people left it at; otherwise it opens that page.
 */

const KEY = "ax:back-trail";

/* The page this document showed before the current one, if it moved here
   without a full load. Module scope: it lasts exactly as long as the
   document does, which is what it describes. */
let shownBefore: string | null = null;
let shownNow: string | null = null;

function readTrail(): string[] {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeTrail(trail: string[]): void {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(trail));
  } catch {
    /* Storage blocked: the button still offers the page's parent. */
  }
}

export default function BackStep() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [step, setStep] = useState<Step | null>(null);

  useEffect(() => {
    shownBefore = shownNow;
    shownNow = pathname;
    const trail = nextTrail(readTrail(), pathname);
    writeTrail(trail);
    setStep(backStep(pathname, trail));
  }, [pathname]);

  if (!step) return null;

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    /* A new tab or window from a modified click is the browser's job. */
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    trackGoal("Back step", { props: { from: pathname, to: step.href } });
    if (step.history && shownBefore === step.href) router.back();
    else router.push(step.href);
  };

  return (
    <a key={pathname} className="axb" href={step.href} onClick={onClick}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{step.label}</span>
    </a>
  );
}
