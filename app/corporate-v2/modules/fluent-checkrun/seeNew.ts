/* "See the new reply": after a follow-up, the corrected reply arrives in the
 * practice screen. On a laptop it is beside the coach and in view. On a
 * phone the screen sits above the coach, so the learner, reading the verdict
 * and Continue, may not see it. The verdict then offers a button that goes
 * up to the reply. Pure helpers here; SeeNewReply.tsx is the button. */

/* The phone layout: the player stacks the screen over the coach below this
 * width (v2.css), and the page scrolls. */
export const PHONE_LAYOUT = "(max-width: 1080px)";

/* Where the newest follow-up is, in each practice. */
export const NEW_REPLY = { phone: ".fph-follow:last-child", browser: ".fck-follow:last-child" } as const;

/** Whether the reply is out of view: less of it shows than a line or two
 *  (`enough`), or than the whole of a short reply, or its start is cut off
 *  above and less than half of it shows (only its tail in sight). `top` and `bottom` are
 *  its box in the window; `clip` is the box it scrolls in (the phone's
 *  thread, the answer's panel), which hides what lies outside it; `inset`
 *  is a Next bar pinned to the foot. */
export function replyOutOfView(a: { top: number; bottom: number; viewHeight: number; clip?: { top: number; bottom: number }; inset?: number; enough?: number }): boolean {
  const viewTop = Math.max(0, a.clip?.top ?? 0);
  const viewBottom = Math.min(a.viewHeight - (a.inset ?? 0), a.clip?.bottom ?? Infinity);
  const shown = Math.min(a.bottom, viewBottom) - Math.max(a.top, viewTop);
  const height = a.bottom - a.top;
  if (shown < Math.min(height, a.enough ?? 60)) return true;
  return a.top < viewTop && shown < height / 2;
}

/** Where the page scrolls to put the reply's top just under the top edge. */
export function replyScrollTop(a: { top: number; scrollY: number; pad?: number }): number {
  return Math.max(0, Math.round(a.scrollY + a.top - (a.pad ?? 12)));
}
