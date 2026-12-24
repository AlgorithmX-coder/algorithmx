"use client";

import Tour, * as shared from "@/app/components/guided-tour/GuidedTour";
import type { TourStep } from "@/app/components/guided-tour/GuidedTour";
import "./guided-tour.css";

/* Cyber Pro's first-visit tours: the shared tour (app/components/guided-tour)
 * in Cyber Pro's own look (guided-tour.css, prefix pro-tour) and its own
 * storage namespace, so "seen" stays `pro:tour:<tour>:<account>` on this
 * device, as it always was. The account is the opaque tag from
 * /api/pro/progress. */

export type { TourStep, Rect, Placement } from "@/app/components/guided-tour/GuidedTour";
export { placeCard, tourAutoStarts } from "@/app/components/guided-tour/GuidedTour";

const NS = "pro";

/** The storage key that remembers a tour as seen for one account on this device. */
export const tourSeenKey = (tour: string, account: string) => shared.tourSeenKey(NS, tour, account);
export const tourSeen = (tour: string, account: string) => shared.tourSeen(NS, tour, account);
export const markTourSeen = (tour: string, account: string) => shared.markTourSeen(NS, tour, account);

/** Opens a tour the first time it is ready for an account, and lets a link replay it.
 * `eligible` false keeps it from starting by itself (the replay link still works). */
export function useFirstVisitTour(tour: string, account: string | null, ready: boolean, eligible = true) {
  return shared.useFirstVisitTour(NS, tour, account, ready, eligible);
}

export default function GuidedTour({ steps, label, onClose }: { steps: TourStep[]; label: string; onClose: () => void }) {
  return <Tour steps={steps} label={label} onClose={onClose} skin="pro-tour" />;
}
