/* Which practice computer "Do it for me" and the checks talk to. Pure, so
 * it can be tested.
 *
 * A step with its own seed starts a fresh practice computer, and the old
 * one leaves the page. Anything the old one had set going can still fire
 * a moment later: after a sign-in is approved, its Edge tab moves to the
 * HR home page 1.4 seconds on. That event used to arrive with the old
 * computer's handle, and Do it for me then worked on a computer no longer
 * on the page: it did nothing, and said it could not finish, until the new
 * computer sent an event of its own (UAT 26 Dec, Module 11 Lesson 3 Step 3:
 * pressed before the sign-in request reached the phone). Events from a
 * computer that has left are ignored, and its handle is never taken again. */

export interface SimHandles<H extends object> {
  /** The simulator handing over its handle (h), or taking it back (null) as it leaves the page. */
  take(h: H | null): void;
  /** An event came from h: false when h has left the page (ignore the event). */
  fromEvent(h: H): boolean;
  /** The handle to use now. */
  current(): H | null;
}

export function simHandles<H extends object>(): SimHandles<H> {
  let cur: H | null = null;
  let live: H | null = null;
  const gone = new WeakSet<H>();
  return {
    take(h) {
      if (h) {
        /* React may hand the same one back (development mode mounts twice) */
        gone.delete(h);
        live = h;
        cur = h;
        return;
      }
      if (live) gone.add(live);
      if (cur) gone.add(cur);
      live = null;
      cur = null;
    },
    fromEvent(h) {
      if (gone.has(h)) return false;
      cur = h;
      return true;
    },
    current: () => cur,
  };
}
