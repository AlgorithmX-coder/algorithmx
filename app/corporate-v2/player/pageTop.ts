/* A new screen starts at the top of the page. On a laptop the player's own
 * boxes scroll (.cv2-coach-scroll and .cvp-page), and Player.tsx sets them
 * back to the top on every move. On a phone the coach sits under the screen
 * and the page itself scrolls, so without this a new screen opened wherever
 * the last one was left: after Next at the foot of the coach, a Prove item's
 * question sat above the fold. AI Cleared and AI Fluent, which share this
 * phone layout; Cyber Awareness keeps its own. */
type Scroller = { scrollY: number; scrollTo: (o: { top: number }) => void };

export const PAGE_TOP_COURSES: readonly string[] = ["ai-cleared", "ai-fluent"];

export function pageToTop(course: string, win: Scroller | undefined = typeof window === "undefined" ? undefined : window): boolean {
  if (!PAGE_TOP_COURSES.includes(course) || !win || win.scrollY <= 0) return false;
  win.scrollTo({ top: 0 });
  return true;
}
