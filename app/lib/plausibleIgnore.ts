/* Plausible's own opt-out: its script counts nothing (page views or goals) in
 * a browser whose localStorage has plausible_ignore set to "true".
 *
 * Staff browsing is not customer traffic, so the staff console sets it
 * (app/admin/SkipStaffCounting.tsx) and the public pages are then not counted
 * in that browser either. It is kept per browser and per web address, and
 * stays after signing out. Nothing sets it for any other visitor.
 *
 * Client-safe: no imports. Never throws: storage can be blocked. */

const KEY = "plausible_ignore";

/** True when this browser has opted out of being counted. */
export function isCountingIgnored(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
}

/** Opt this browser out. Writes only when it is not already opted out. */
export function ignoreThisBrowser(): void {
  try {
    if (window.localStorage.getItem(KEY) !== "true") window.localStorage.setItem(KEY, "true");
  } catch {
    /* Storage blocked: this browser carries on being counted. */
  }
}
