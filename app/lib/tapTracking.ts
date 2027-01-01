/* Which links and buttons visitors tap on the public marketing pages.
 *
 * One Plausible event, "Tap", with four short text props:
 *
 *   label  the element's data-track name, else its aria-label, else its words
 *   to     where a link goes, grouped by route; "(button)" for a button
 *   area   the part of the page it sits in
 *   page   the page it was tapped on, grouped by route
 *
 * Only the pages in TAP_PAGES and the buy pages are counted. Never a course,
 * a lesson, a dashboard, the school portal, admin, or a sign-in or sign-up
 * page. Nothing typed is ever read, choices made inside a form are left out,
 * and nothing is stored in the browser.
 *
 * To name a link in the results, give it data-track; to name a part of a
 * page, give its wrapper data-track-area. Neither changes how a page looks.
 *
 * components/TapTracking.tsx listens; everything here is plain logic over a
 * small slice of the DOM, so it is unit tested without a browser. Nothing
 * here ever throws. */

import { analyticsPath, isOwnHost } from "./analyticsPath";
import { trackGoal } from "./plausible";

/** The Plausible event (goal) name. The dashboard goal must match exactly. */
export const TAP_EVENT = "Tap";

/** Every public marketing page that is counted. A new landing page goes here. */
export const TAP_PAGES: ReadonlySet<string> = new Set([
  "/",
  "/cybersecurity",
  "/workplace-skills",
  "/cyberheroes",
  "/cyberexplorers",
  "/ops",
  "/pro",
  "/desk-ready",
  "/ai-cleared",
  "/ai-fluent",
  "/cyber-awareness",
  "/schools",
  "/organisations/buy",
  "/corporate",
  "/corporate/buy",
  "/corporate/security",
  "/corporate/uk-gdpr",
  "/corporate/eu-ai-act",
]);

const MAX_LABEL = 50;
const MAX_PROP = 60;

export type TapProps = { label: string; to: string; area: string; page: string };

/** The slice of a DOM node this file reads. */
export type TapNode = {
  nodeType: number;
  nodeValue: string | null;
  childNodes: ArrayLike<TapNode>;
};
export type TapElement = TapNode & {
  tagName: string;
  id: string;
  parentElement: TapElement | null;
  getAttribute(name: string): string | null;
};

const ELEMENT = 1;
const TEXT = 3;

const tag = (el: TapElement) => el.tagName.toLowerCase();
const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const cut = (s: string, max: number) => (s.length > max ? s.slice(0, max).trim() : s);

/** True on a page whose taps are counted. */
export function countsTaps(pathname: string): boolean {
  const raw = String(pathname ?? "").split(/[?#]/)[0] || "/";
  const path = raw.length > 1 ? raw.replace(/\/+$/, "") || "/" : raw;
  return TAP_PAGES.has(path) || /^\/purchase\/[^/]+$/.test(path);
}

/** The nearest link or button around what was tapped, or null. */
export function tappable(target: TapElement | null): TapElement | null {
  for (let el = target; el; el = el.parentElement) {
    const t = tag(el);
    if (t === "a" && el.getAttribute("href") !== null) return el;
    if (t === "button" || el.getAttribute("role") === "button") return el;
  }
  return null;
}

/** A button inside a form that is not its submit button is an answer being
 *  chosen (the school phase on the enquiry form), so it is left out. */
function isFormChoice(el: TapElement): boolean {
  if (tag(el) === "a") return false;
  const type = el.getAttribute("type");
  if (tag(el) === "button" && (type === null || type.toLowerCase() === "submit")) return false;
  for (let p = el.parentElement; p; p = p.parentElement) if (tag(p) === "form") return true;
  return false;
}

/** The words inside an element, with a space between separate pieces.
 *  Decoration (aria-hidden) and anything typed or chosen is skipped. */
function words(node: TapNode): string {
  let out = "";
  for (let i = 0; i < node.childNodes.length; i++) {
    const child = node.childNodes[i];
    if (child.nodeType === TEXT) out += ` ${child.nodeValue ?? ""}`;
    if (child.nodeType !== ELEMENT) continue;
    const el = child as TapElement;
    if (el.getAttribute("aria-hidden") === "true") continue;
    const t = tag(el);
    if (t === "input" || t === "textarea" || t === "select" || t === "style" || t === "script") continue;
    if (t === "img") out += ` ${el.getAttribute("alt") ?? ""}`;
    else out += ` ${words(el)}`;
  }
  return out;
}

export function tapLabel(el: TapElement): string {
  const own = oneLine(el.getAttribute("data-track") ?? "") || oneLine(el.getAttribute("aria-label") ?? "");
  const label = (own || oneLine(words(el))).replace(/\S+@\S+/g, "(email)");
  return cut(label, MAX_LABEL) || "(no label)";
}

export function tapDestination(el: TapElement, currentHref: string): string {
  const href = tag(el) === "a" ? el.getAttribute("href") : null;
  if (href === null) return "(button)";
  try {
    const here = new URL(currentHref);
    const url = new URL(href, here);
    if (url.protocol !== "http:" && url.protocol !== "https:") return cut(url.protocol.replace(":", ""), MAX_PROP);
    if (!isOwnHost(url.host, here.host)) return cut(url.hostname, MAX_PROP);
    if (url.pathname === here.pathname && /^#[\w-]+$/.test(url.hash)) return cut(url.hash, MAX_PROP);
    return cut(analyticsPath(url.pathname), MAX_PROP);
  } catch {
    return "(link)";
  }
}

export function tapArea(el: TapElement): string {
  for (let p: TapElement | null = el; p; p = p.parentElement) {
    const named = oneLine(p.getAttribute("data-track-area") ?? "");
    if (named) return cut(named, MAX_PROP);
  }
  let nav = false;
  let header = false;
  let section = "";
  for (let p = el.parentElement; p; p = p.parentElement) {
    const t = tag(p);
    /* A footer's own <nav> is still the footer. */
    if (t === "footer") return "footer";
    if (t === "nav") nav = true;
    if (t === "header") header = true;
    /* A card or a section can have a <header> of its own: not the site's. */
    if (t === "section" || t === "article" || t === "main") header = false;
    if (t === "section" && p.id && !section) section = p.id;
  }
  if (nav || header) return "nav";
  return cut(section, MAX_PROP) || "page";
}

/** The props for a tap, or null when it is not one we count. */
export function describeTap(target: TapElement | null, currentHref: string): TapProps | null {
  try {
    const { pathname } = new URL(currentHref);
    if (!countsTaps(pathname)) return null;
    const el = tappable(target);
    if (!el || isFormChoice(el)) return null;
    return {
      label: tapLabel(el),
      to: tapDestination(el, currentHref),
      area: tapArea(el),
      page: cut(analyticsPath(pathname), MAX_PROP),
    };
  } catch {
    return null;
  }
}

/** The click listener. Reads, sends, returns; never stops the click. */
export function onTap(event: { target: unknown; isTrusted?: boolean }): void {
  try {
    /* A click made by a script (a demo playing itself) is not a visitor. */
    if (event.isTrusted === false) return;
    const props = describeTap(event.target as TapElement | null, window.location.href);
    if (props) trackGoal(TAP_EVENT, { props });
  } catch {
    /* Never break a tap for analytics. */
  }
}
