"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { COURSE_SLIDES, SLIDE_TIMING } from "./courseSlides";
import { reduced } from "./fx";
import "./course-slideshow.css";

/* What plays on the homepage laptop: our courses, one after another, quickly
 * (owner, 2027-01-02: "flick through them quickly, because people don't stay
 * on the website for long"). The whole screen is one link to the course being
 * shown.
 *
 * `load` lets the other seven pictures in; the first is asked for with the
 * page. `run` starts the clock. It stops while a mouse is over it, a finger is
 * on it, it has keyboard focus, or it is out of sight. */

const N = COURSE_SLIDES.length;

export default function CourseSlideshow({ load, run }: { load: boolean; run: boolean }) {
  const rootRef = useRef<HTMLAnchorElement>(null);
  const [at, setAt] = useState(0);
  const [moved, setMoved] = useState(false);
  /* the link follows once the move is over, so a tap made as the picture
     changes still opens the course the visitor was looking at */
  const [linkAt, setLinkAt] = useState(0);
  const [hover, setHover] = useState(false);
  const [press, setPress] = useState(false);
  const [focus, setFocus] = useState(false);
  const [seen, setSeen] = useState(true);
  const go = run && seen && !hover && !press && !focus;

  useEffect(() => {
    if (!go) return;
    const next = (at + 1) % N;
    let id = 0;
    const step = () => {
      /* never slide to a picture that has not arrived yet */
      const img = rootRef.current?.querySelectorAll("img")[next];
      if (img && !img.complete) { id = window.setTimeout(step, 120); return; }
      setMoved(true);
      setAt(next);
    };
    id = window.setTimeout(step, reduced() ? SLIDE_TIMING.reducedEvery : SLIDE_TIMING.every);
    return () => window.clearTimeout(id);
  }, [go, at]);

  useEffect(() => {
    const id = window.setTimeout(() => setLinkAt(at), SLIDE_TIMING.move);
    return () => window.clearTimeout(id);
  }, [at]);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let onScreen = true; /* at least half of the screen: on a small phone the laptop starts below the fold */
    const sync = () => setSeen(onScreen && !document.hidden);
    const io = new IntersectionObserver((ents) => { onScreen = ents[ents.length - 1].intersectionRatio >= 0.5; sync(); }, { threshold: [0, 0.5] });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); };
  }, []);

  const link = COURSE_SLIDES[linkAt];
  const prev = (at + N - 1) % N;

  return (
    <a
      ref={rootRef}
      className="cslides"
      href={link.href}
      aria-label={`${link.name}, ${link.who}, see the course`}
      draggable={false}
      style={{ "--move": `${SLIDE_TIMING.move}ms` } as React.CSSProperties}
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }}
      onPointerLeave={() => { setHover(false); setPress(false); }}
      onPointerDown={() => setPress(true)}
      onPointerUp={() => setPress(false)}
      onPointerCancel={() => setPress(false)}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setFocus(true); }}
      onBlur={() => setFocus(false)}
    >
      {COURSE_SLIDES.map((s, i) => (
        <span className="cslide" key={s.href} data-at={i === at ? "now" : moved && i === prev ? "gone" : "next"} style={{ "--a": s.accent } as React.CSSProperties}>
          <img src={i === 0 || load ? s.img : undefined} width={640} height={452} alt="" draggable={false} decoding="async" fetchPriority="low" />
          <span className="cslideText">
            <span className="cslideName">{s.family} <span>{s.label}</span></span>
            <span className="cslideWho">{s.who}</span>
          </span>
        </span>
      ))}
      <span className="cticks" aria-hidden="true">{COURSE_SLIDES.map((s, i) => <i key={s.href} data-on={i === at ? "" : undefined} />)}</span>
    </a>
  );
}
