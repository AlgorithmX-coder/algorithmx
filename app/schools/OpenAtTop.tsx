"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Every school page opens at its top (UAT 2026-12-10).
 *
 * Next keeps the scroll position on a navigation whenever the new page is
 * already in view, which on these pages meant a teacher who pressed
 * something low down (Hand over, Move everyone, Report) arrived half way
 * down the next page, underneath the message saying how it went.
 *
 * So: when the address changes, go to the top. Three things are left alone.
 * A link to a place on a page (#add) still goes to that place. Back and
 * Forward still return to where the teacher was, as a browser does. And the
 * first load is the browser's own business.
 *
 * The query string counts as a change on purpose: the outcome of a form
 * comes back as one (?handed=yes, ?move=spent) and its banner is at the top.
 */
export default function OpenAtTop() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const first = useRef(true);
  const history = useRef(false);

  useEffect(() => {
    const onPop = () => {
      history.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (history.current) {
      history.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);

  return null;
}
