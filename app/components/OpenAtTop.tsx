"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * Every page on the site opens at its top (owner, 2026-12-17: "whenever
 * they land on any page of algorithmx, especially all the courses, they
 * need to land at the top of the page, not the middle").
 *
 * Next keeps the scroll position on a navigation whenever the new page is
 * already in view (node_modules/next/dist/docs, Link `scroll`), so a link
 * pressed far down one page (a footer link, Back to home, a course card)
 * opened the next page just as far down.
 *
 * So: when the page changes, go to the top. Three things are left alone.
 * A link to a place on a page (#faq) still goes to that place. Back and
 * Forward still return to where the visitor was, as a browser does. And
 * the first load is the browser's own business (a reload keeps its place).
 *
 * Only the path counts here, not the query string, so filters and pills
 * that only change `?range=` and the like stay where they are. School
 * pages also treat a query change as a new page (app/schools/OpenAtTop).
 */
export default function OpenAtTop() {
  const pathname = usePathname();
  /* The page this was last run for. Comparing the path, not a "first run"
     flag, means running twice for the same page (React does in development)
     never counts as a new page. */
  const shown = useRef(pathname);
  const history = useRef(false);

  useEffect(() => {
    const onPop = () => {
      history.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    if (history.current) {
      history.current = false;
      return;
    }
    if (window.location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return null;
}
