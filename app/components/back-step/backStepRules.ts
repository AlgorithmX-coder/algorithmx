/**
 * The "back a step" button on the public pages (owner, 2026-12-06: "no
 * matter what page you're on, there should be a little [button] saying go
 * back to previous page ... so they stay on the website for longer and they
 * browse around").
 *
 * Pure logic, no React, so it is unit tested: which pages show the button,
 * what each page is called on it, where it goes when there is no earlier page
 * on the site to go back to, and the trail of pages this tab has seen.
 *
 * Only the pages people BROWSE get it: the homepage, the course and
 * segment landings, the corporate pages and the legal pages. Never the
 * signed-in areas (a lesson, a game, a course module, a portal), where a
 * stray "back" could cost a child their place, and never the sign-in pages,
 * which already have their own way back.
 */

/** Every page that shows the button, with the name it goes by on it. */
export const BROWSE_PAGES: Readonly<Record<string, string>> = {
  "/": "home",
  "/landing-v2": "home",
  "/corporate": "Corporate",
  "/corporate/buy": "Buy seats",
  "/corporate/security": "Security and data",
  "/corporate/uk-gdpr": "UK GDPR",
  "/corporate/eu-ai-act": "EU AI Act",
  "/schools": "Schools",
  /* /organisations itself only redirects here, so it is not listed. */
  "/organisations/buy": "Buy places",
  "/cybersecurity": "Cybersecurity",
  "/workplace-skills": "Workplace Skills",
  "/cyberheroes": "Cyber Heroes",
  "/cyberexplorers": "Cyber Explorers",
  "/ops": "Cyber Ops",
  "/pro": "Cyber Pro",
  "/cyberstart-pro": "Cyber Pro",
  "/desk-ready": "Desk Ready",
  "/ai-cleared": "AI Cleared",
  "/ai-fluent": "AI Fluent",
  "/cyber-awareness": "Cyber Awareness",
  "/cyber-secured": "Cyber Secured",
  "/privacy": "Privacy",
  "/terms": "Terms",
};

export type BackStep = {
  href: string;
  label: string;
  /** True when this is a real step back through this tab's own history. */
  history: boolean;
};

/** "/corporate/" and "/corporate?x=1" read as "/corporate"; "/" stays "/". */
export function tidy(pathname: string): string {
  const p = pathname.split(/[?#]/)[0] || "/";
  return p.length > 1 ? p.replace(/\/+$/, "") || "/" : p;
}

export function isBrowsePage(pathname: string): boolean {
  return tidy(pathname) in BROWSE_PAGES;
}

function labelFor(path: string): string {
  const name = BROWSE_PAGES[path];
  return name ? `Back to ${name}` : "Back to previous page";
}

/** Where the button goes for somebody who landed straight on this page. */
function parentOf(path: string): string | null {
  if (path === "/" || path === "/landing-v2") return null;
  if (path.startsWith("/corporate/")) return "/corporate";
  return "/";
}

/** The trail is capped so a long visit cannot grow it without end. */
export const TRAIL_MAX = 30;

/**
 * The tab's trail after arriving on `pathname`. Arriving on the page before
 * the current one is a step back (the button, or the browser's own back), so
 * it pops; the same page again (a reload) changes nothing; anything else is
 * a step forward.
 */
export function nextTrail(trail: readonly string[], pathname: string): string[] {
  const path = tidy(pathname);
  const n = trail.length;
  if (n > 0 && trail[n - 1] === path) return [...trail];
  if (n > 1 && trail[n - 2] === path) return trail.slice(0, -1);
  return [...trail, path].slice(-TRAIL_MAX);
}

/**
 * What the button on `pathname` offers, or null for no button. The page
 * before this one in the tab's trail wins; with none, the page's parent
 * (the homepage, or the corporate page for a corporate sub-page).
 */
export function backStep(pathname: string, trail: readonly string[]): BackStep | null {
  const path = tidy(pathname);
  if (!(path in BROWSE_PAGES)) return null;
  const n = trail.length;
  if (n > 1 && trail[n - 1] === path) {
    const prev = trail[n - 2];
    return { href: prev, label: labelFor(prev), history: true };
  }
  const parent = parentOf(path);
  return parent ? { href: parent, label: labelFor(parent), history: false } : null;
}
