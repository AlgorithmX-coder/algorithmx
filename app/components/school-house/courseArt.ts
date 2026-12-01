import type { LockupId } from "@/app/components/CourseLockup";

/**
 * How a course looks on a school's cards: the same art, lockup and colours
 * the landing pages give it (home-holo/HomeHolo.tsx, schools/phases.ts).
 * Keyed by product slug, which for two of them is not the course's name.
 */
export interface CourseLook {
  lockup: LockupId;
  art: string;
  /** object-position that keeps the subject in frame */
  pos: string;
  accent: string;
  accent2: string;
}

const LOOK: Record<string, CourseLook> = {
  "cyber-heroes": { lockup: "heroes", art: "/characters/cyberheroes-card.jpg", pos: "70% 38%", accent: "#8a5400", accent2: "#a5117f" },
  cyberexplorers: { lockup: "explorers", art: "/explorers/scenes/explorers-card-v4.jpg", pos: "68% 40%", accent: "#0a6675", accent2: "#0a9cc0" },
  cyberstart: { lockup: "ops", art: "/operators/cyberops-card-v2.jpg", pos: "62% 40%", accent: "#5744c9", accent2: "#a5117f" },
  "cyberstart-pro": { lockup: "pro", art: "/characters/cyberpro-card.jpg", pos: "62% 42%", accent: "#a63a08", accent2: "#8a5400" },
};

export function courseLook(slug: string): CourseLook {
  return LOOK[slug] ?? LOOK["cyber-heroes"];
}
