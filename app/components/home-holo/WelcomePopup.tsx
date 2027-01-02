"use client";

import { useEffect, useRef } from "react";
import { trackGoal } from "@/app/lib/plausible";
import { ICONS } from "./fx";
import "./welcome-popup.css";

/* The homepage's welcome pop-up (owner, 2027-01-02: "as soon as they land on
 * the page, I want something to pop up" that gets people to the courses). It
 * takes the place of the hero's "See the courses" button.
 *
 * All of its wording is here. No prices: those live on the course pages. */
export const POPUP_COPY = {
  heading: "View the courses at the launch price",
  line: "Cyber and AI courses for children, adults and teams",
  button: "View the courses",
  close: "Close",
};

const DELAY_MS = 1000;
const SEEN_KEY = "home-welcome-popup";

/* Storage can be blocked (some in-app browsers): then it simply shows. */
const seen = () => { try { return sessionStorage.getItem(SEEN_KEY) !== null; } catch { return false; } };
const markSeen = () => { try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* nothing to do */ } };

/* A native modal <dialog>: the browser keeps focus inside it, makes the page
 * behind it inert, closes it on Escape and hands focus back afterwards. The
 * page can still be scrolled behind it. */
export default function WelcomePopup() {
  const ref = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const used = useRef(false);

  useEffect(() => {
    /* the homepage only, once a session, and not for a link that already
       points at a part of the page */
    if (window.location.pathname !== "/" || window.location.hash || seen()) return;
    const id = window.setTimeout(() => {
      const el = ref.current;
      if (!el || el.open || window.location.hash) return;
      markSeen();
      el.showModal();
      headingRef.current?.focus({ preventScroll: true });
    }, DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <dialog
      ref={ref}
      className="wpop"
      aria-modal="true"
      aria-labelledby="wpop-heading"
      aria-describedby="wpop-line"
      /* the card fills the dialog, so a press on the dialog itself is a press outside */
      onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
      onClose={() => { if (!used.current) trackGoal("Popup Closed"); }}
    >
      <div className="wpopCard">
        <h2 id="wpop-heading" ref={headingRef} tabIndex={-1}>{POPUP_COPY.heading}</h2>
        <p id="wpop-line">{POPUP_COPY.line}</p>
        {/* a plain link to the courses section: the browser does the scrolling once the dialog is shut */}
        <a className="cta" href="#subjects" onClick={() => { used.current = true; trackGoal("Popup View Courses"); ref.current?.close(); }}>
          <span>{POPUP_COPY.button}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS.arrow} /></svg>
        </a>
        <button type="button" className="wpopX" aria-label={POPUP_COPY.close} onClick={() => ref.current?.close()}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
    </dialog>
  );
}
