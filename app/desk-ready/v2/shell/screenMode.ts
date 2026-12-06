/* How big a screen the practice computer has to work with.
 *
 * The course teaches a Windows desktop with a mouse and keyboard. Below
 * 600px of room (a phone) its buttons are too small to press, so the slot
 * says so kindly and offers to show it anyway. From 600px to 899px on a
 * window taller than it is wide (a tablet held upright) it works, just
 * small, so a slim tip suggests turning the tablet sideways. Anything else
 * is left exactly as it is. */

export type ScreenMode = "phone" | "tabletPortrait" | "normal";

/** The widths that matter, in CSS px. */
export const PHONE_MAX = 600;
export const TABLET_MAX = 900;

/**
 * @param box  the practice screen slot's own width (0 before it is measured)
 * @param winW the window's inner width
 * @param winH the window's inner height
 */
export function screenMode(box: number, winW: number, winH: number): ScreenMode {
  if (!(box > 0)) return "normal";
  if (box < PHONE_MAX) return "phone";
  if (box < TABLET_MAX && winH > winW) return "tabletPortrait";
  return "normal";
}

/** Session keys, under the desk2 prefix: "Show it anyway" and the closed tip. */
export const SMALL_KEY = {
  showAnyway: "desk2:small:show",
  tipClosed: "desk2:small:tip",
};

export function readSession(key: string): boolean {
  try {
    return window.sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export function writeSession(key: string, on: boolean): void {
  try {
    if (on) window.sessionStorage.setItem(key, "1");
    else window.sessionStorage.removeItem(key);
  } catch {
    /* storage blocked: the choice lasts until the page is left */
  }
}
