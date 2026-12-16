import { revealBehavior, revealScrollTop } from "@/app/corporate-v2/shell/reveal";

/* Between the checks of one practice. On a laptop the coach scrolls in its
 * own box, which goes back to the top for each check. On a phone the coach
 * sits under the screen and the page scrolls, so after Continue at the foot
 * of the coach the next check's heading could sit above the view. This
 * brings the heading and its task into view, and leaves the page alone when
 * they already are. */

/** Where the page should scroll so the heading (eyebrow to task) is in
 *  view, `pad` inside its edges; null when it already is. A Next bar pinned
 *  to the foot of the screen takes `inset` off the view. */
export function stepHeadScrollTop(a: { viewHeight: number; inset?: number; scrollY: number; headTop: number; headBottom: number; pad?: number }): number | null {
  return revealScrollTop({ viewTop: 0, viewHeight: a.viewHeight - (a.inset ?? 0), scrollTop: a.scrollY, elTop: a.headTop, elBottom: a.headBottom, pad: a.pad });
}

/** Browser only. Returns whether the page moved. */
export function revealStepHead(): boolean {
  const scroller = document.querySelector<HTMLElement>(".cv2-coach-scroll");
  if (!scroller) return false;
  /* a laptop: the coach's own box scrolls, and is already at its top */
  if (scroller.scrollHeight > scroller.clientHeight + 1 && getComputedStyle(scroller).overflowY !== "visible") return false;
  const first = scroller.querySelector<HTMLElement>(".cv2-eyebrow") ?? scroller.querySelector<HTMLElement>(".cv2-title");
  const last = scroller.querySelector<HTMLElement>(".cv2-task") ?? scroller.querySelector<HTMLElement>(".cv2-title");
  if (!first || !last) return false;
  const nav = scroller.closest(".cv2-coach")?.querySelector<HTMLElement>(".cv2-nav");
  const inset = nav && getComputedStyle(nav).position === "sticky" ? nav.getBoundingClientRect().height : 0;
  const top = stepHeadScrollTop({ viewHeight: window.innerHeight, inset, scrollY: window.scrollY, headTop: first.getBoundingClientRect().top, headBottom: last.getBoundingClientRect().bottom });
  if (top === null) return false;
  const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top, behavior: revealBehavior(reduced) });
  return true;
}
