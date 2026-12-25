/* A practice that steps through its items inside one screen (Module 1's
 * six windows, Module 3's requests) starts each item with the coach at
 * the top, so the title, the request and the account it is in are in view
 * (UAT 12-24 row 11). The player does this for a new screen; a practice
 * calls it when its own item changes. It runs now and again on the next
 * frame, after the coach has its new words, and an instant scroll stops a
 * smooth one still on its way down to the last verdict. */

type Scroller = { scrollTo: (o: { top: number; behavior?: ScrollBehavior }) => void };
type Finder = { querySelector: (sel: string) => Scroller | null };

export const COACH_SCROLL = ".cv2-coach-scroll";

export function coachToTop(
  doc: Finder | undefined = typeof document === "undefined" ? undefined : document,
  nextFrame: ((run: () => void) => unknown) | undefined = typeof window === "undefined" ? undefined : (run) => window.requestAnimationFrame(run),
): void {
  if (!doc) return;
  const run = () => doc.querySelector(COACH_SCROLL)?.scrollTo({ top: 0, behavior: "instant" });
  run();
  nextFrame?.(run);
}
