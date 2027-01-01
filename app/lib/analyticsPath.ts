/* Page addresses for analytics and error reports, grouped by route.
 *
 * Counts are wanted per route, not per visitor's own link, so an address is
 * reduced to its route before it leaves the browser:
 *
 *  - A route whose dynamic part is a course, module or product name keeps
 *    the value, because the value is the useful part (/lesson/4).
 *  - Every other dynamic route is sent as a fixed label
 *    (/ai-cleared/join/invite), so it still counts as one row.
 *  - An address that matches no known route has any segment that looks
 *    like a code, a long id or an email address replaced by ":value".
 *  - The query keeps only the campaign keys Plausible reads (ref, source,
 *    utm_*). The hash is dropped.
 *
 * analyticsPath.test.ts walks the app folder and fails when a dynamic route
 * is missing from DYNAMIC_ROUTES, so a new route is never sent as-is.
 *
 * Client-safe: no imports. Never throws. */

/** Every dynamic route in the app folder (pages and route handlers).
 *  null keeps the values (catalogue names); a string is the label sent. */
export const DYNAMIC_ROUTES: Record<string, string | null> = {
  "/admin/enquiries/[id]": "/admin/enquiries/enquiry",
  "/admin/individuals/[id]": "/admin/individuals/person",
  "/admin/organisations/[slug]": "/admin/organisations/organisation",
  "/admin/schools/[slug]": "/admin/schools/school",
  "/ai-cleared/join/[token]": "/ai-cleared/join/invite",
  "/ai-cleared/m/[n]": null,
  "/ai-cleared/ops/[slug]": "/ai-cleared/ops/organisation",
  "/ai-fluent/m/[n]": null,
  "/api/auth/[...nextauth]": null,
  "/api/desk/office/[job]": null,
  "/c/[code]": "/c/code",
  "/cyber-awareness/m/[n]": null,
  "/desk-ready/office/[job]": null,
  "/desk-ready/v2/[module]": null,
  "/lesson/[week]": null,
  "/lesson/[week]/extension": null,
  "/operators/extension/[module]": null,
  "/operators/play/[module]": null,
  "/pro/extension/[module]": null,
  "/purchase/[slug]": null,
  "/schools/classes/[id]": "/schools/classes/class",
  "/schools/classes/[id]/cards": "/schools/classes/class/cards",
  "/schools/classes/[id]/report": "/schools/classes/class/report",
  "/schools/classes/[id]/report/[pupil]": "/schools/classes/class/report/pupil",
  "/schools/join/[token]": "/schools/join/invite",
  "/schools/packs/[course]/[n]": null,
  "/schools/packs/[course]/[n]/document": null,
};

/** Query keys Plausible uses for sources and campaigns. Everything else goes. */
const KEPT_QUERY_KEYS = new Set([
  "ref",
  "source",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
]);

/** Our own hosts, so a referrer from one of our pages is grouped too. */
const OWN_HOSTS = new Set([
  "algorithmx.io",
  "www.algorithmx.io",
  "algorithmx.co.uk",
  "www.algorithmx.co.uk",
]);

/** Placeholder for a segment that looks like a code, an id or an address. */
export const VALUE_PLACEHOLDER = ":value";

const PATTERNS = Object.keys(DYNAMIC_ROUTES).map((pattern) => ({
  pattern,
  label: DYNAMIC_ROUTES[pattern],
  parts: pattern.split("/").filter(Boolean),
}));

const isDynamic = (part: string) => part.startsWith("[") && part.endsWith("]");
const isCatchAll = (part: string) => part.startsWith("[...");

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/** True for a segment that looks like a code, a token, a long id or an email. */
export function looksPrivate(segment: string): boolean {
  const s = decode(segment);
  if (s.includes("@")) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return true;
  if (/^\d{6,}$/.test(s)) return true;
  if (/^[A-Za-z0-9_-]{16,}$/.test(s) && /\d/.test(s)) return true;
  if (/^[A-Za-z0-9_.~-]{32,}$/.test(s)) return true;
  if (!/^[A-Za-z0-9_.~-]*$/.test(s)) return true;
  return false;
}

/** A catalogue value is kept only while it looks like one. */
function catalogueValue(segment: string): boolean {
  return /^[A-Za-z0-9-]{1,40}$/.test(segment) && !looksPrivate(segment);
}

function matches(parts: string[], segs: string[]): boolean {
  const last = parts[parts.length - 1];
  if (last && isCatchAll(last)) {
    if (segs.length < parts.length) return false;
  } else if (segs.length !== parts.length) {
    return false;
  }
  for (let i = 0; i < parts.length; i++) {
    if (isCatchAll(parts[i])) return true;
    if (isDynamic(parts[i])) continue;
    if (parts[i] !== segs[i]) return false;
  }
  return true;
}

/** The route of a pathname, as sent to analytics. Query and hash are dropped. */
export function analyticsPath(pathname: string): string {
  try {
    const path = String(pathname ?? "").split(/[?#]/)[0] || "/";
    const segs = path.split("/").filter(Boolean);
    if (segs.length === 0) return "/";
    const trailing = path.length > 1 && path.endsWith("/") ? "/" : "";

    for (const route of PATTERNS) {
      if (!matches(route.parts, segs)) continue;
      if (route.label) return route.label;
      /* Catalogue route: keep static parts, keep each value while it looks
         like a catalogue name, otherwise send the pattern for that part. */
      const out: string[] = [];
      for (let i = 0; i < segs.length; i++) {
        const part = route.parts[Math.min(i, route.parts.length - 1)];
        if (!isDynamic(part)) out.push(segs[i]);
        else out.push(catalogueValue(segs[i]) ? segs[i] : part);
      }
      return "/" + out.join("/") + trailing;
    }

    return "/" + segs.map((s) => (looksPrivate(s) ? VALUE_PLACEHOLDER : s)).join("/") + trailing;
  } catch {
    return "/";
  }
}

function keptQuery(search: URLSearchParams): string {
  const kept = new URLSearchParams();
  search.forEach((value, key) => {
    if (KEPT_QUERY_KEYS.has(key.toLowerCase())) kept.append(key, value);
  });
  const q = kept.toString();
  return q ? `?${q}` : "";
}

/** A full or relative address with its path grouped and its query filtered.
 *  A full address keeps its origin. */
export function analyticsUrl(href: string): string {
  try {
    const raw = String(href ?? "");
    const absolute = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw);
    const url = new URL(raw, "http://relative.invalid");
    const rest = analyticsPath(url.pathname) + keptQuery(url.searchParams);
    return absolute ? url.origin + rest : rest;
  } catch {
    return "/";
  }
}

/** True for the staff console and its sign-in page. Those are our own visits,
 *  not a customer's, so nothing about them is sent to analytics. */
export function isStaffAddress(href: string): boolean {
  try {
    const { pathname } = new URL(String(href ?? ""), "http://relative.invalid");
    return /^\/(admin|admin-login)(\/|$)/.test(pathname);
  } catch {
    return false;
  }
}

/** True when the host is one of ours (or the one the page is on). */
export function isOwnHost(host: string, currentHost?: string): boolean {
  const h = host.toLowerCase();
  return OWN_HOSTS.has(h) || (!!currentHost && h === currentHost.toLowerCase());
}

/** A referrer with our own addresses grouped. Other sites' referrers are
 *  left alone: Plausible keeps only the source they name. Null when empty
 *  or unreadable. */
export function analyticsReferrer(referrer: string | null | undefined, currentHost?: string): string | null {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    if (!isOwnHost(url.host, currentHost)) return referrer;
    return analyticsUrl(url.href);
  } catch {
    return null;
  }
}
