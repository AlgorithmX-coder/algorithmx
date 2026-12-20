import { clearedLength } from "@/app/ai-cleared/salesFacts";
import { fluentLeastLength } from "@/app/ai-fluent/salesFacts";
/* Cyber Secured: the one thing a firm buys. A seat is one person, and that
 * person may take every track below, in any order, whenever suits. There
 * is no certificate and no track waits on another (owner, 2026-11-09).
 *
 * Data only: no Prisma, so the portal, the invite emails and the claim all
 * read the same list. A track is real once its Product row exists; until
 * then the claim simply has nothing to enrol on for it, and enrolMissing
 * picks it up the next time the person opens the portal. */

export const CYBER_SECURED_NAME = "Cyber Secured";
export const CYBER_SECURED_BRAND = "CYBER SECURED";

export type SecuredTrackSlug = "ai-cleared" | "ai-fluent" | "cyber-awareness";

export interface SecuredTrack {
  slug: SecuredTrackSlug;
  name: string;
  /* Where the track is played. */
  base: string;
  /* The course home inside it (base is the course landing). */
  home: string;
  /* One line for an invite: what it is and how long. */
  line: string;
  /* False until the track is built. A track that is not live is left out
   * of the emails, never promised. */
  live: boolean;
}

export const SECURED_TRACKS: readonly SecuredTrack[] = [
  { slug: "ai-cleared", name: "AI Cleared", base: "/ai-cleared", home: "/ai-cleared/course", line: `using AI tools safely at work, ${clearedLength}`, live: true },
  { slug: "ai-fluent", name: "AI Fluent", base: "/ai-fluent", home: "/ai-fluent/course", line: `getting real work out of them, ${fluentLeastLength}`, live: true },
  { slug: "cyber-awareness", name: "Cyber Awareness", base: "/cyber-awareness", home: "/cyber-awareness/course", line: "spotting the attacks aimed at staff, about two hours", live: true },
];

export const SECURED_TRACK_SLUGS: readonly SecuredTrackSlug[] = SECURED_TRACKS.map((t) => t.slug);

/* Product slugs only a firm can buy: every track, built or not, plus
 * "cyber-secured" itself should it ever get a Product row of its own.
 * The consumer checkout (/purchase/[slug]) refuses these and sends the
 * buyer to /corporate, so a signed-in individual can never take a free
 * entitlement to a firm course. Consumer slugs are not on this list. */
export const FIRM_PRODUCT_SLUGS: readonly string[] = [...SECURED_TRACK_SLUGS, "cyber-secured"];

/* Where a would-be buyer of a firm product is sent instead. */
export const FIRM_BUY_PATH = "/corporate";

export function isFirmProduct(slug: string | null | undefined): boolean {
  return !!slug && FIRM_PRODUCT_SLUGS.includes(slug.trim().toLowerCase());
}

/* A firm's seats, one per person. Someone invited before Cyber Secured may
 * hold an old Cleared seat and an old Fluent seat; they are one person and
 * one seat of the licence, shown on whichever seat they claimed (else the
 * first they were sent). Claimed people first, in the order they claimed,
 * then the unclaimed in the order they were asked. Addresses are stored
 * lower-cased, so the email is the person. */
export function onePerPerson<T extends { email: string; claimedAt: Date | null; invitedAt: Date }>(seats: readonly T[]): T[] {
  const byEmail = new Map<string, T>();
  for (const s of [...seats].sort((a, b) => a.invitedAt.getTime() - b.invitedAt.getTime())) {
    const prev = byEmail.get(s.email);
    if (!prev || (!prev.claimedAt && s.claimedAt)) byEmail.set(s.email, s);
  }
  const at = (d: Date | null) => d?.getTime() ?? Infinity;
  return [...byEmail.values()].sort((a, b) => at(a.claimedAt) - at(b.claimedAt) || a.invitedAt.getTime() - b.invitedAt.getTime());
}

/* The live tracks as one phrase: "AI Cleared and AI Fluent". */
export function liveTrackNames(): string {
  const names = SECURED_TRACKS.filter((t) => t.live).map((t) => t.name);
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] ?? "";
}

/* The organisation an INDIVIDUAL buyer of AI Cleared, AI Fluent or Cyber
 * Awareness is enrolled under (owner, 2026-11-26: one person can now buy
 * one of these for themselves). Every enrolment on these courses belongs to
 * an organisation, so individuals share this one house record. It is not a
 * firm: it holds no seats and no members, FIRM_ORG (aiCleared.ts) leaves it
 * out, and the admin console does not list it. Its name stands in for "your
 * firm" in the lessons, so it is written to read inside a sentence. */
export const INDIVIDUAL_LEARNERS_ORG_SLUG = "algorithmx-individual-learners";
export const INDIVIDUAL_LEARNERS_ORG_NAME = "your workplace";

export function isIndividualLearnersOrg(org: { slug: string } | null | undefined): boolean {
  return org?.slug === INDIVIDUAL_LEARNERS_ORG_SLUG;
}
