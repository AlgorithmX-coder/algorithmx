/**
 * The buy page in each course's own look (owner, 2026-12-31: "they look far
 * too childish. You need to design each one appropriate for its age group").
 *
 * Every course's buy page now wears the same frame as that course's sign-up
 * page, the step just before it: the Night Console for six courses, the
 * daylight door for AI Fluent and Cyber Awareness. The words are written for
 * whoever pays: a parent or carer for the two children's courses, a teenager
 * or their parent for Cyber Ops, the learner for everything 18+.
 *
 * Every figure here is one the course's own landing already states.
 * Client-safe: no Prisma, no Stripe.
 */
import type { CourseAuthKey } from "@/app/components/course-auth/content";
import { clearedModuleCount } from "@/app/ai-cleared/salesFacts";

export type BuySkin = "night" | "door";

export interface BuyTheme {
  /** The course's auth key: picks the palette, lockup and backdrop. */
  key: CourseAuthKey;
  skin: BuySkin;
  /** The heading over the order, written for the person paying. */
  title: string;
  /** Who it is for, as the small label over the list. */
  who: string;
  /** What the payment buys, one line each. */
  points: readonly string[];
  /** The accreditation the certificate carries, and its seal. */
  seal: { label: string; src: string };
}

const YLEA = { label: "YLEA accredited", src: "/certificates/night/seal-ylea.png" };
const CPD = { label: "CPD accredited", src: "/certificates/night/seal-cpd.png" };

export const BUY_THEME: Record<string, BuyTheme> = {
  "cyber-heroes": {
    key: "cyberheroes",
    skin: "night",
    title: "Cyber Heroes for your child",
    who: "For children aged 6 to 9",
    points: ["20 weekly missions with Adam and Layla", "About 45 minutes a week", "A certificate at weeks 5, 10, 15 and 20", "Lifetime access for your child"],
    seal: YLEA,
  },
  cyberexplorers: {
    key: "cyberexplorers",
    skin: "night",
    title: "Cyber Explorers for your child",
    who: "For children aged 10 to 13",
    points: ["20 narrated cases to crack", "About 60 minutes a week", "A certificate when they finish", "Lifetime access for your child"],
    seal: YLEA,
  },
  cyberstart: {
    key: "ops",
    skin: "night",
    title: "Your Cyber Ops place",
    who: "For ages 14 to 17",
    points: ["20 hands-on modules on the range", "About 60 minutes a week", "A certificate when you finish", "Lifetime access"],
    seal: YLEA,
  },
  "cyberstart-pro": {
    key: "pro",
    skin: "night",
    title: "Checkout",
    who: "For adults, 18+",
    points: ["22 modules of career-grade cyber", "About 2 hours a week", "A certificate when you finish", "Lifetime access"],
    seal: CPD,
  },
  "desk-ready": {
    key: "desk",
    skin: "night",
    title: "Buy Desk Ready",
    who: "For adults",
    points: ["14 short modules", "About 15 hours in all", "A certificate when you finish", "Lifetime access"],
    seal: CPD,
  },
  "ai-cleared": {
    key: "cleared",
    skin: "night",
    title: "Buy AI Cleared",
    who: "For working adults",
    points: [`${clearedModuleCount} modules with a live AI sandbox`, "About 90 minutes in all", "A certificate when you finish", "Lifetime access"],
    seal: CPD,
  },
  "ai-fluent": {
    key: "fluent",
    skin: "door",
    title: "Buy AI Fluent",
    who: "For working adults",
    points: [],
    seal: CPD,
  },
  "cyber-awareness": {
    key: "awareness",
    skin: "door",
    title: "Buy Cyber Awareness",
    who: "For working adults",
    points: [],
    seal: CPD,
  },
};

/** The look for a consumer course slug. Every slug in CONSUMER_CATALOGUE has one. */
export function buyTheme(slug: string): BuyTheme {
  return BUY_THEME[slug] ?? BUY_THEME["desk-ready"];
}
