/* The coach strip's width in the Workstation, set by dragging the handle
 * between the screen and the coach (UAT 12-14). Pure helpers, so the
 * clamp, the keyboard steps and the stored value are tested on their own;
 * Workstation.tsx wires them to the handle. One width per browser, shared
 * by every course on the player. */

export const COACH_MIN = 300;
export const COACH_MAX = 560;
export const COACH_DEFAULT = 348;
/* never wider than this share of the window */
export const COACH_MAX_SHARE = 0.45;
/* one arrow key press */
export const COACH_STEP = 16;
/* below this window width the coach drops under the screen (v2.css) and
 * the handle is off */
export const STACK_BELOW = 1081;
export const COACH_WIDTH_KEY = "cv2:coach-width";

/* The widest the coach may be in a window this wide. */
export function coachMaxFor(viewport: number): number {
  return Math.max(COACH_MIN, Math.min(COACH_MAX, Math.floor(viewport * COACH_MAX_SHARE)));
}

/* A width held inside the limits, as a whole number of pixels. */
export function clampCoach(width: number, viewport: number): number {
  if (!Number.isFinite(width)) return Math.min(COACH_DEFAULT, coachMaxFor(viewport));
  return Math.round(Math.min(Math.max(width, COACH_MIN), coachMaxFor(viewport)));
}

/* The width a key press moves to, or null for a key the handle ignores.
 * The coach sits on the right, so the handle moving left widens it. */
export function coachKeyStep(key: string, width: number, viewport: number): number | null {
  switch (key) {
    case "ArrowLeft":
      return clampCoach(width + COACH_STEP, viewport);
    case "ArrowRight":
      return clampCoach(width - COACH_STEP, viewport);
    case "Home":
      return COACH_MIN;
    case "End":
      return coachMaxFor(viewport);
    default:
      return null;
  }
}

/* The width a drag has reached: the start width plus how far the pointer
 * has moved left since the drag began. */
export function coachDragWidth(startWidth: number, startX: number, x: number, viewport: number): number {
  return clampCoach(startWidth + (startX - x), viewport);
}

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/* The stored width, or null when none is stored or it is not a sensible
 * number. Never throws: a browser that blocks storage keeps the default. */
export function readCoachWidth(store: Store | null | undefined): number | null {
  try {
    const raw = store?.getItem(COACH_WIDTH_KEY);
    if (!raw) return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < COACH_MIN || n > COACH_MAX) return null;
    return Math.round(n);
  } catch {
    return null;
  }
}

/* Keep a width; the default (or null) clears the stored value. */
export function writeCoachWidth(store: Store | null | undefined, width: number | null): void {
  try {
    if (width === null || width === COACH_DEFAULT) store?.removeItem(COACH_WIDTH_KEY);
    else store?.setItem(COACH_WIDTH_KEY, String(Math.round(width)));
  } catch {
    /* storage full or blocked: the width lasts for this page only */
  }
}
