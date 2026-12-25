/*
 * Sentry privacy scrub, shared by the client, server and edge bootstraps.
 *
 * On @sentry/nextjs 10.x the server SDK attaches the incoming request to
 * every event: body (up to 10 KB by default), cookies, headers and the
 * query string. Only the IP address waits on `sendDefaultPii`. An uncaught
 * error in a practice-chat route would therefore send the learner's prompt
 * to Sentry, which contradicts "Practice chats are never stored".
 *
 * The server config stops the body being read in the first place
 * (httpIntegration maxIncomingRequestBodySize "none", requestDataIntegration
 * include.data false). This function is the second line: it runs as
 * beforeSend / beforeSendTransaction and removes whatever request data
 * survived, so a future SDK default cannot quietly put it back.
 *
 * Page addresses are grouped by route the same way as analytics
 * (app/lib/analyticsPath.ts): the request address, the transaction name,
 * span and breadcrumb addresses (fetches and navigations) and the Referer
 * header keep their route and lose the query, so a link with a code or an
 * id in it is reported as its route.
 *
 * It never drops an event. Error reporting keeps working; only the
 * learner's words, their cookies and their credentials are taken out.
 */

import { analyticsPath } from "./analyticsPath";

/** Routes where a learner's own words travel in the request. */
const PRIVATE_TEXT_ROUTES = [
  "/api/ai-cleared/reply",
  "/api/ai-cleared/grade",
  "/api/ai-fluent/reply",
  "/api/ai-fluent/grade",
  "/api/pro/tutor",
  "/api/pro/summarise",
  "/api/cyber-awareness/summarise",
  "/api/ops/eval",
  "/api/desk/office",
];

/** Headers that carry a session or a credential. Compared lower-case. */
const SECRET_HEADERS = new Set([
  "cookie",
  "set-cookie",
  "authorization",
  "proxy-authorization",
  "x-api-key",
]);

/** Span attributes that hold only the query string. */
const QUERY_ONLY_ATTRS = ["url.query", "http.query"];
/**
 * Span and breadcrumb attributes that hold an address or a path. ("url" is
 * the fetch / http breadcrumb's key; "from" and "to" the navigation's.)
 */
const URL_ATTRS = ["url.full", "http.url", "http.target", "url.path", "url", "from", "to"];

type Attributes = Record<string, unknown>;

/** The parts of a Sentry event this scrub touches. */
export type ScrubbableEvent = {
  request?: {
    url?: string;
    data?: unknown;
    cookies?: unknown;
    query_string?: unknown;
    headers?: Record<string, string>;
  };
  transaction?: string;
  contexts?: Record<string, unknown>;
  spans?: Array<{ data?: Attributes; description?: string }>;
  breadcrumbs?: Array<{ data?: Attributes }>;
};

/** True when the URL, path or transaction name points at a private-text
 *  route. (The scrub now removes every query; this stays as a check.) */
export function isPrivateTextRoute(value: unknown): boolean {
  if (typeof value !== "string" || value === "") return false;
  return PRIVATE_TEXT_ROUTES.some((route) => {
    const at = value.indexOf(route);
    if (at === -1) return false;
    // "/api/pro/tutor" must not match "/api/pro/tutorial".
    const next = value.charAt(at + route.length);
    return next === "" || next === "?" || next === "/" || next === "#" || next === " ";
  });
}

/**
 * An address, path or "METHOD /path" with its path grouped by route and
 * its query and hash removed. Anything else is returned as it is.
 */
export function groupAddress(value: string): string {
  try {
    const method = /^([A-Z]+) (\/.*)$/.exec(value);
    if (method) return `${method[1]} ${groupAddress(method[2])}`;
    if (value.startsWith("/")) return analyticsPath(value);
    if (/^https?:\/\//i.test(value)) {
      const url = new URL(value);
      return url.origin + analyticsPath(url.pathname);
    }
    return value;
  } catch {
    const cut = value.search(/[?#]/);
    return cut === -1 ? value : value.slice(0, cut);
  }
}

function scrubAddressAttributes(data: Attributes | undefined): void {
  if (!data) return;
  for (const key of QUERY_ONLY_ATTRS) delete data[key];
  for (const key of URL_ATTRS) {
    const value = data[key];
    if (typeof value === "string") data[key] = groupAddress(value);
  }
}

/**
 * Remove request bodies, cookies, credential headers and query strings
 * from a Sentry event, and group its addresses by route. Mutates and
 * returns the same event, so it can be passed straight to beforeSend.
 */
export function scrubSentryEvent<T extends ScrubbableEvent>(event: T): T {
  const contexts = event.contexts as
    | { nextjs?: { request_path?: unknown }; trace?: { data?: Attributes } }
    | undefined;

  const request = event.request;

  if (request) {
    delete request.data;
    delete request.cookies;
    delete request.query_string;
    if (typeof request.url === "string") request.url = groupAddress(request.url);

    if (request.headers) {
      for (const name of Object.keys(request.headers)) {
        const value = request.headers[name];
        if (SECRET_HEADERS.has(name.toLowerCase())) delete request.headers[name];
        // Referer and any other header that carries one of our addresses.
        else if (typeof value === "string" && /^(\/|https?:\/\/)/i.test(value)) {
          request.headers[name] = groupAddress(value);
        }
      }
    }
  }

  if (typeof event.transaction === "string") event.transaction = groupAddress(event.transaction);
  const nextjs = contexts?.nextjs;
  if (nextjs && typeof nextjs.request_path === "string") {
    nextjs.request_path = groupAddress(nextjs.request_path);
  }

  scrubAddressAttributes(contexts?.trace?.data);
  for (const span of event.spans ?? []) {
    scrubAddressAttributes(span.data);
    if (typeof span.description === "string") span.description = groupAddress(span.description);
  }
  for (const crumb of event.breadcrumbs ?? []) scrubAddressAttributes(crumb.data);

  return event;
}
