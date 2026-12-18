"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Choices made on the page itself. The schools landing writes the phase and
 * course a visitor picks into the address (?phase=secondary&course=explorers)
 * so the link can be shared, and the pupil cards switch between all cards
 * and new ones (?who=new). Neither is going to a new page, so neither may
 * throw the visitor back to the top (owner, 2026-12-18).
 */
const IN_PAGE = ["phase", "course", "who"];

/**
 * Every school page opens at its top (UAT 2026-12-10).
 *
 * Next keeps the scroll position on a navigation whenever the new page is
 * already in view, which on these pages meant a teacher who pressed
 * something low down (Hand over, Move everyone, Report) arrived half way
 * down the next page, underneath the message saying how it went.
 *
 * So: when the address changes, go to the top. Four things are left alone.
 * A link to a place on a page (#add) still goes to that place. Back and
 * Forward still return to where the teacher was, as a browser does. The
 * first load is the browser's own business. And a choice made on the page
 * (IN_PAGE above) keeps the page where it is.
 *
 * The rest of the query string counts as a change on purpose: the outcome
 * of a form comes back as one (?handed=yes, ?move=spent) and its banner is
 * at the top.
 */
export default function OpenAtTop() {
  const pathname = usePathname();
  const params = useSearchParams();
  const kept = new URLSearchParams(params.toString());
  IN_PAGE.forEach((k) => kept.delete(k));
  const address = `${pathname}?${kept.toString()}`;
  const shown = useRef(address);
  const history = useRef(false);

  useEffect(() => {
    const onPop = () => {
      history.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (shown.current === address) return;
    shown.current = address;
    if (history.current) {
      history.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [address]);

  return null;
}
