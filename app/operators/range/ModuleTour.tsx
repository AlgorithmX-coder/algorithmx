"use client";

import { useMemo, useSyncExternalStore } from "react";
import GuidedTour, { useFirstVisitTour } from "@/app/components/guided-tour/GuidedTour";
import { OPS_TOUR, OPS_TOUR_NS, moduleTourSteps, type ModuleTourShape } from "./moduleTourRules";
import "./ops-tour.css";

/* The Cyber Ops first-visit tour of the module screen (moduleTourRules.ts says what
 * and when), in the range's own dark look (ops-tour.css, prefix opt).
 *
 * Engagement calls useModuleTour once, puts the overlay at the top level of
 * the screen (so it sits above the cheat sheet tab) and the replay button in
 * the header. The overlay is drawn in place rather than on document.body so
 * it keeps the range's fonts (set on the /operators layout). */

const noSubscribe = () => () => {};

export function useModuleTour(account: string | null, eligible: boolean) {
  /* True once the page is running in the browser, so the server and the first paint agree. */
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const tour = useFirstVisitTour(OPS_TOUR_NS, OPS_TOUR, account, ready, eligible);
  return { ...tour, open: ready && tour.open };
}

export function ModuleTourOverlay({ shape, onClose }: { shape: ModuleTourShape; onClose: () => void }) {
  const steps = useMemo(() => moduleTourSteps(shape), [shape]);
  return <GuidedTour steps={steps} label="A quick tour of the module screen" onClose={onClose} skin="opt" />;
}

/** The quiet "Show me round" button in the module header. */
export function ModuleTourReplay({ onClick, accent }: { onClick: () => void; accent: string }) {
  return (
    <button type="button" className="opt-replay co-btn" onClick={onClick} style={{ ["--opt-acc" as string]: accent }}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="6" cy="19" r="2.2" />
        <circle cx="18" cy="5" r="2.2" />
        <path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8" />
      </svg>
      <span className="opt-replay-text">Show me round</span>
    </button>
  );
}
