/* Bringing the coach's verdict into view the moment it appears, by itself.
 * The same approach as AI Fluent's phone thread (fluent-checkrun, #1516):
 * the offset is worked out here from the boxes' positions, the scroll is
 * smooth unless the learner has asked for less motion, and only the box
 * that actually scrolls is moved. On a laptop that is the coach's own
 * scroll area; on a phone the coach sits under the screen and the page
 * scrolls, so the page is moved there. */

/** Where a scroller should scroll to so a box is wholly in view, `pad`
 *  inside its edges; null when it already is. A box that fits is brought
 *  up to just above the bottom edge (so what comes next, the coach's Next
 *  button, is right below it); one taller than the view is lined up with
 *  the top. Never below zero. */
export function revealScrollTop(a: { viewTop: number; viewHeight: number; scrollTop: number; elTop: number; elBottom: number; pad?: number }): number | null {
  const pad = a.pad ?? 12;
  const top = a.viewTop + pad;
  const bottom = a.viewTop + a.viewHeight - pad;
  if (a.elTop >= top && a.elBottom <= bottom) return null;
  const tall = a.elBottom - a.elTop > bottom - top;
  const delta = tall || a.elTop < top ? a.elTop - top : a.elBottom - bottom;
  return Math.max(0, Math.round(a.scrollTop + delta));
}

/** Whether the coach's verdict should be brought into view now: its text
 *  is new since the last paint (it has just appeared, or its words changed,
 *  as with a second wrong pick under the same title). `was` is undefined
 *  before the first paint, which never scrolls. */
export function shouldReveal(was: string | null | undefined, now: string | null): boolean {
  return was !== undefined && !!now && now !== was;
}

/* Smooth, unless the learner has asked for less motion. */
export const revealBehavior = (reducedMotion: boolean): ScrollBehavior => (reducedMotion ? "auto" : "smooth");

/** Scrolls whichever box holds the coach's verdict so the verdict is in
 *  view. With pageStays (the screen shows its own copy where the learner
 *  tapped), only the coach's own scroll box may move, never the page.
 *  Browser only. */
export function revealInCoach(el: HTMLElement, opts: { pageStays?: boolean } = {}) {
  const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = revealBehavior(reduced);
  const box = el.getBoundingClientRect();
  const scroller = el.closest<HTMLElement>(".cv2-coach-scroll");
  if (scroller && scroller.scrollHeight > scroller.clientHeight + 1 && getComputedStyle(scroller).overflowY !== "visible") {
    const view = scroller.getBoundingClientRect();
    const top = revealScrollTop({ viewTop: view.top + scroller.clientTop, viewHeight: scroller.clientHeight, scrollTop: scroller.scrollTop, elTop: box.top, elBottom: box.bottom });
    if (top !== null) scroller.scrollTo({ top, behavior });
    return;
  }
  if (opts.pageStays) return;
  /* The page scrolls (a phone). A Next bar pinned to the foot of the
   * screen takes its height off the view. */
  const nav = el.closest(".cv2-coach")?.querySelector<HTMLElement>(".cv2-nav");
  const inset = nav && getComputedStyle(nav).position === "sticky" ? nav.getBoundingClientRect().height : 0;
  const top = revealScrollTop({ viewTop: 0, viewHeight: window.innerHeight - inset, scrollTop: window.scrollY, elTop: box.top, elBottom: box.bottom });
  if (top !== null) window.scrollTo({ top, behavior });
}
