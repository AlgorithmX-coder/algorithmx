/* What the homepage laptop flicks through once its lid is open: our eight
 * courses, one picture each. Links, age ranges and accents come from the
 * course cards further down the same page, so the two can never disagree.
 * No prices here: those live on each course's own page. */
import { AX } from "./content";

/** The pace, in milliseconds. Tune the slideshow here and nowhere else. */
export const SLIDE_TIMING = {
  /** from one course arriving to the next one arriving */
  every: 1100,
  /** how long the sideways move takes, inside the time above */
  move: 250,
  /** reduced motion: a plain swap, this far apart */
  reducedEvery: 4000,
};

const C = AX.streams.cyber.tracks, W = AX.streams.workplace;
const CARDS = [...C, W.live, ...W.firm];

/* label on the course card, picture, and the audience line for the adult
 * courses (the same words as their buy pages). Order is the order shown. */
const ORDER: ReadonlyArray<readonly [label: string, pic: string, who?: string]> = [
  ["Heroes", "cyber-heroes"],
  ["Explorers", "cyber-explorers"],
  ["Ops", "cyber-ops"],
  ["Pro", "cyber-pro"],
  ["Fluent", "ai-fluent", "For working adults"],
  ["Cleared", "ai-cleared", "For working adults"],
  ["Awareness", "cyber-awareness", "For working adults"],
  ["Ready", "desk-ready", "For adults"],
];

export type CourseSlide = { family: string; label: string; name: string; who: string; href: string; accent: string; img: string };

export const COURSE_SLIDES: ReadonlyArray<CourseSlide> = ORDER.map(([label, pic, who]) => {
  const card = CARDS.find((c) => c.label === label);
  if (!card) throw new Error(`No course card called ${label}`);
  return {
    family: card.family,
    label: card.label,
    name: `${card.family} ${card.label}`,
    /* "AGES 6 TO 9" on the card, "Ages 6 to 9" here */
    who: who ?? card.ages.charAt(0) + card.ages.slice(1).toLowerCase(),
    href: card.href,
    accent: card.accent,
    img: `/home-bg/slides/${pic}.webp`,
  };
});
