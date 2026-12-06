/**
 * The "Back to home" button on the public pages (owner, 2026-12-06: "keep
 * it simple ... a button on all the pages where it just takes you back to
 * the main landing page").
 *
 * Pure logic, no React, so it is unit tested: which pages show the button.
 *
 * Only the pages people BROWSE get it: the course and segment landings, the
 * corporate pages and the legal pages. Not the homepage itself, never the
 * signed-in areas (a lesson, a game, a course module, a portal), where a
 * stray tap could cost a child their place, and never the sign-in pages,
 * which already have their own way back.
 */

/** Every page that shows the button. A new landing page goes here. */
export const BROWSE_PAGES: ReadonlySet<string> = new Set([
  "/corporate",
  "/corporate/buy",
  "/corporate/security",
  "/corporate/uk-gdpr",
  "/corporate/eu-ai-act",
  "/schools",
  /* /organisations itself only redirects to /schools, so it is not listed. */
  "/organisations/buy",
  "/cybersecurity",
  "/workplace-skills",
  "/cyberheroes",
  "/cyberexplorers",
  "/ops",
  "/pro",
  "/cyberstart-pro",
  "/desk-ready",
  "/ai-cleared",
  "/ai-fluent",
  "/cyber-awareness",
  "/cyber-secured",
  "/privacy",
  "/terms",
]);

export const HOME = { href: "/", label: "Back to home" } as const;

/** "/corporate/" and "/corporate?x=1" read as "/corporate"; "/" stays "/". */
export function tidy(pathname: string): string {
  const p = pathname.split(/[?#]/)[0] || "/";
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

export function showsBackHome(pathname: string): boolean {
  return BROWSE_PAGES.has(tidy(pathname));
}
