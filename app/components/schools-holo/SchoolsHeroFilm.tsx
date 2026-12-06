"use client";

import { useEffect, useRef } from "react";
import "./schools-hero-film.css";

/* The /schools hero's classroom (owner 2026-12-06: "the kids on the
 * left-hand side... slightly phased out... the globe nice and clear on the
 * right"; then "make the earth a little smaller and stretch out the film").
 * The classroom loop sits behind the words only, under a pale veil so every
 * line reads, and dissolves into the page before the globe begins: the
 * globe stays on the clean page, untouched, a fifth smaller.
 *
 * `motion` is the page's Pause button (the film stops with the globe);
 * `filmMay` turns true once the page has read the visitor's choice and
 * reduced motion, so a reduced-motion visitor sees the poster and the film
 * never starts (it has no autoplay attribute for that reason).
 * Styles: schools-hero-film.css, scoped under .shf. */

const POSTER = "/schools/classroom.jpg";
const FILM = "/schools/classroom.mp4";

export default function SchoolsHeroFilm({ motion, filmMay }: { motion: boolean; filmMay: boolean }) {
  const filmRef = useRef<HTMLVideoElement>(null);
  const play = motion && filmMay;

  useEffect(() => {
    const v = filmRef.current;
    if (!v) return;
    if (play) v.play().catch(() => {});
    else v.pause();
  }, [play]);

  return (
    <div className="shf" aria-hidden="true">
      <div className="shf-film">
        <video ref={filmRef} poster={POSTER} src={FILM} muted loop playsInline preload="metadata" />
        <i className="shf-veil" />
      </div>
    </div>
  );
}
