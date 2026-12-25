import type { TourStep } from "@/app/components/guided-tour/GuidedTour";
import type { OpsPhase } from "./opsResume";

/* The Cyber Ops first-visit tour of the module screen: what it points at,
 * what it says, and when it starts by itself. Pure, so it is tested without a
 * browser (moduleTourRules.test.ts); ModuleTour.tsx draws it with the shared tour
 * (app/components/guided-tour).
 *
 * Seen once per device for the signed-in account, across every module (not
 * once per module): `ops:tour:module:<tag>`. A quiet "Show me round" button
 * in the header replays it. */

export const OPS_TOUR_NS = "ops";
export const OPS_TOUR = "module";

/** The parts of the module screen the tour points at (data-ops-tour="..."). */
export const TOUR_TARGET = {
  stages: '[data-ops-tour="stages"]',
  portfolio: '[data-ops-tour="portfolio"]',
  cheatsheet: '[data-ops-tour="cheatsheet"]',
  stuck: '[data-ops-tour="stuck"]',
  hint: '[data-ops-tour="hint"]',
  /* The "Hands-on" caption over the bar; on a phone the captions are hidden,
     so the first hands-on segment instead. */
  handsOn: ['[data-ops-tour="stages"] .co-stg-group[data-kind="hands-on"]', '[data-ops-tour="stages"] .co-stg-item[data-kind="hands-on"]'],
} as const;

export interface ModuleTourShape {
  /** The Portfolio button is on the screen (the live module, not a preview). */
  portfolio: boolean;
  /** The module has a cheat sheet tab. */
  cheatsheet: boolean;
  /** The hands-on part has the "Not clicking yet?" step-by-step map. */
  stuckMap: boolean;
}

/** The tour's steps, in order: the stages, Portfolio, the cheat sheet, the
 *  help, and where the hands-on part starts. A part the module does not have
 *  is left out. */
export function moduleTourSteps(m: ModuleTourShape): TourStep[] {
  const steps: TourStep[] = [
    {
      target: [TOUR_TARGET.stages],
      title: "Your stages",
      body: "Every module runs through these stages in order. The bright one is where you are now, and a tick means a stage is done.",
    },
  ];
  if (m.portfolio) {
    steps.push({
      target: [TOUR_TARGET.portfolio],
      title: "Take a break any time",
      body: "Portfolio takes you out. Your place is saved as you go, so you can carry on later from the same spot.",
    });
  }
  if (m.cheatsheet) {
    steps.push({
      target: [TOUR_TARGET.cheatsheet],
      title: "Your cheat sheet",
      body: "Open this tab whenever you like for the key words and examples. There is nothing to memorise.",
    });
  }
  steps.push({
    target: [TOUR_TARGET.stuck, TOUR_TARGET.hint],
    title: "Help is built in",
    body: m.stuckMap
      ? "In the hands-on part, Need a hint? gives you a nudge, and Not clicking yet? shows the whole job one small step at a time."
      : "In the hands-on part, Need a hint? gives you a nudge whenever you want one.",
  });
  steps.push({
    target: [...TOUR_TARGET.handsOn],
    title: "Hands-on starts here",
    body: "From this stage you do the work yourself, in a safe practice range. You can see this tour again with Show me round.",
  });
  return steps;
}

/** Whether the tour may start by itself on this screen: only in the live
 *  module (an account to remember it for, and a Portfolio way out), never
 *  while the cheat sheet is open, and never on the finished report. The shared
 *  rule (tourAutoStarts) adds "not seen on this device yet". */
export function moduleTourEligible(s: { live: boolean; phase: OpsPhase; cheatOpen: boolean }): boolean {
  return s.live && !s.cheatOpen && s.phase !== "report";
}
