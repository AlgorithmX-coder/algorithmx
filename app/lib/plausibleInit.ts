/* Plausible set-up in the browser, run from instrumentation-client.ts before
 * the app hydrates. PlausibleScript.tsx loads the script tag itself.
 *
 * Every address Plausible receives goes through analyticsUrl() first, so
 * counts are grouped by route (see analyticsPath.ts):
 *
 *  - Per-site script (NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID): Plausible's own
 *    snippet, with the documented init option transformRequest, which runs
 *    for every event (page views and goals) and rewrites payload.u (the
 *    address) and payload.r (the referrer) before sending.
 *  - Older script (NEXT_PUBLIC_PLAUSIBLE_DOMAIN only): script.manual.js,
 *    which sends nothing by itself. Page views are sent from here with the
 *    url option, on load and on every app navigation.
 *
 * Nothing here ever throws. */

import { analyticsReferrer, analyticsUrl } from "./analyticsPath";

type Payload = { u?: unknown; r?: unknown; [key: string]: unknown };
type PlausibleStub = ((...args: unknown[]) => void) & {
  q?: unknown[][];
  o?: unknown;
  init?: (options?: unknown) => void;
};
type PlausibleWindow = { plausible?: PlausibleStub };

export type PlausibleMode = "script-id" | "domain" | null;

/** Which script PlausibleScript.tsx renders, from the same variables. */
export function plausibleMode(
  scriptId = process.env.NEXT_PUBLIC_PLAUSIBLE_SCRIPT_ID,
  domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN,
): PlausibleMode {
  if (scriptId && /^pa-[A-Za-z0-9_-]+$/.test(scriptId)) return "script-id";
  if (domain) return "domain";
  return null;
}

/** Plausible's documented transformRequest: group the address and our own
 *  referrers, leave the rest of the payload as it is. */
export function transformRequest<T extends Payload>(payload: T, currentHost?: string): T {
  try {
    if (typeof payload.u === "string") payload.u = analyticsUrl(payload.u);
    if (typeof payload.r === "string") payload.r = analyticsReferrer(payload.r, currentHost);
  } catch {
    /* Never block an event. */
  }
  return payload;
}

/** The address of the current page, grouped. */
export function currentAnalyticsUrl(): string {
  return analyticsUrl(window.location.href);
}

let started: PlausibleMode = null;

/** Install the queue stub and the options before the script arrives. */
export function startPlausible(mode: PlausibleMode = plausibleMode()): void {
  try {
    if (typeof window === "undefined" || !mode || started) return;
    started = mode;
    const w = window as unknown as PlausibleWindow;
    const stub: PlausibleStub =
      w.plausible ||
      function (...args: unknown[]) {
        (stub.q = stub.q || []).push(args);
      };
    w.plausible = stub;

    if (mode === "script-id") {
      const host = window.location.host;
      stub.init =
        stub.init ||
        function (options?: unknown) {
          stub.o = options || {};
        };
      stub.init({ transformRequest: (payload: Payload) => transformRequest(payload, host) });
      return;
    }

    /* script.manual.js: the first page view is ours to send. */
    stub("pageview", { u: currentAnalyticsUrl() });
  } catch {
    /* Never break the page for analytics. */
  }
}

/** For the older script only: one page view per app navigation. The
 *  per-site script records navigations itself. */
export function plausibleNavigation(url: string, navigationType: string): void {
  try {
    if (started !== "domain" || navigationType === "replace") return;
    const w = window as unknown as PlausibleWindow;
    if (typeof w.plausible !== "function") return;
    const target = new URL(url, window.location.href).href;
    w.plausible("pageview", { u: analyticsUrl(target) });
  } catch {
    /* Never break navigation for analytics. */
  }
}

/** Test hook. */
export function resetPlausibleForTests(): void {
  started = null;
}
