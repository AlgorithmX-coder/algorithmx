/* Plausible custom events (goals). Client-safe, no React.
 *
 * PlausibleScript.tsx loads https://plausible.io/js/script.js only when
 * NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. With the variable unset nothing
 * here does anything: no queue, no call, no storage write.
 *
 * With it set, a goal can fire before the script has finished loading
 * (a goal on page mount runs straight after hydration, while the script
 * loads afterInteractive). Plausible's documented answer is a queue stub:
 * calls push onto window.plausible.q, and script.js replays the queue when
 * it arrives. We install that stub only when the domain is set.
 *
 * Nothing here ever throws: analytics must never break a page. */

export type PlausibleProps = Record<string, string | number | boolean>;

export type PlausibleOptions = {
  props?: PlausibleProps;
  revenue?: { currency: string; amount: number };
};

type PlausibleFn = ((event: string, opts?: PlausibleOptions) => void) & { q?: unknown[] };

/* app/lib/analytics.ts already declares window.plausible globally with a
 * narrower type (props only). A second global declaration would clash, so
 * this module reads the same property through its own wider view. */
type PlausibleWindow = { plausible?: PlausibleFn };
const view = () => window as unknown as PlausibleWindow;

export type GoalOptions = {
  props?: PlausibleProps;
  revenue?: { currency: "GBP"; amount: number };
};

/** The Plausible function, installing the official queue stub when the
 *  script is configured but not loaded yet. Null when Plausible is off. */
function plausibleFn(): PlausibleFn | null {
  if (typeof window === "undefined") return null;
  const w = view();
  if (typeof w.plausible === "function") return w.plausible;
  /* Literal access so Next inlines it into the client bundle. */
  if (!process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN) return null;
  const stub: PlausibleFn = function (...args: unknown[]) {
    (stub.q = stub.q || []).push(args);
  };
  w.plausible = stub;
  return stub;
}

/** Fire the goal; true when it was handed to Plausible (or its queue). */
function fire(name: string, opts?: GoalOptions): boolean {
  try {
    const fn = plausibleFn();
    if (!fn) return false;
    if (opts && (opts.props || opts.revenue)) fn(name, opts);
    else fn(name);
    return true;
  } catch {
    return false;
  }
}

/** Send a Plausible goal. A silent no-op on the server, when Plausible is
 *  not configured, or if anything goes wrong. */
export function trackGoal(name: string, opts?: GoalOptions): void {
  fire(name, opts);
}

/** Send a goal at most once per browser tab session, so a refresh of a
 *  success page does not count the same purchase twice. The key is
 *  stored as `plausible:<key>` in sessionStorage. */
export function trackOnce(key: string, name: string, opts?: GoalOptions): void {
  const storageKey = `plausible:${key}`;
  try {
    if (typeof window === "undefined") return;
    try {
      if (window.sessionStorage.getItem(storageKey)) return;
    } catch {
      /* Storage blocked: fall through and fire; a rare double count beats a lost one. */
    }
    if (!fire(name, opts)) return;
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      /* Storage blocked or full: nothing to do. */
    }
  } catch {
    /* Never throw from analytics. */
  }
}
