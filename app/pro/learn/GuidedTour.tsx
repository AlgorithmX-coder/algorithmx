"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./guided-tour.css";

/* A short first-visit tour: a small card that points at one real part of the
 * screen at a time, with Next, Back, Skip tour and a step count. The page
 * behind is dimmed, the part being pointed at stays bright, and the card is
 * placed beside it rather than on top of it. Esc and Skip tour always close
 * it; focus moves to each card and goes back where it was afterwards.
 *
 * "Seen" is remembered on this device for the signed-in account (the opaque
 * account tag from /api/pro/progress), so a second learner on the same
 * computer still gets the tour once. It counts as seen once it is closed,
 * skipped, or left part-way (another page, or the tab closed), so it is
 * never sprung on the learner twice; "Show me around" replays it.
 *
 * Reduced motion: the tour still starts once, with a simple fade; the page
 * jumps to each part rather than scrolling smoothly, and the bright window
 * jumps rather than glides (guided-tour.css). */

const prefersReducedMotion = () => typeof window !== "undefined" && !!window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export type TourStep = {
  /** CSS selectors for the part to point at; the first one that is visible is used. */
  target: string[];
  title: string;
  body: string;
};

export type Rect = { left: number; top: number; width: number; height: number };
export type Placement = { left: number; top: number; side: "below" | "above" | "right" | "left" | "over" };

/** The storage key that remembers a tour as seen for one account on this device. */
export const tourSeenKey = (tour: string, account: string) => `pro:tour:${tour}:${account}`;

export function tourSeen(tour: string, account: string): boolean {
  try { return localStorage.getItem(tourSeenKey(tour, account)) === "1"; } catch { return true; }
}
export function markTourSeen(tour: string, account: string) {
  try { localStorage.setItem(tourSeenKey(tour, account), "1"); } catch { /* private mode: the tour may show again */ }
}

/** Whether a tour starts by itself: the account is known, the page is ready,
 * the learner is one it is meant for, and it has not been seen on this device. */
export function tourAutoStarts(seen: boolean, account: string | null, ready: boolean, eligible: boolean): boolean {
  return !!account && ready && eligible && !seen;
}

/** Opens a tour the first time it is ready for an account, and lets a link replay it.
 * `eligible` false keeps it from starting by itself (the replay link still works). */
export function useFirstVisitTour(tour: string, account: string | null, ready: boolean, eligible = true) {
  const [closed, setClosed] = useState(false);
  const [replaying, setReplaying] = useState(false);
  /* Read once per account, so marking it seen while the tour is up does not close it. */
  const seenBefore = useMemo(() => (account ? tourSeen(tour, account) : false), [account, tour]);
  const open = replaying || (!closed && tourAutoStarts(seenBefore, account, ready, eligible));
  /* Leaving part-way counts as seen: another page in the app, or the tab closing. */
  useEffect(() => {
    if (!open || !account) return;
    const seen = () => markTourSeen(tour, account);
    window.addEventListener("pagehide", seen);
    return () => { window.removeEventListener("pagehide", seen); seen(); };
  }, [open, account, tour]);
  const close = useCallback(() => {
    if (account) markTourSeen(tour, account);
    setClosed(true);
    setReplaying(false);
  }, [account, tour]);
  const replay = useCallback(() => setReplaying(true), []);
  return { open, close, replay };
}

/** Where the card goes: below, above, right or left of the target, the first
 * side where it fits whole without covering it. Kept inside the screen. */
export function placeCard(t: Rect, card: { width: number; height: number }, view: { width: number; height: number }, gap = 14, margin = 12): Placement {
  const clampX = (x: number) => Math.max(margin, Math.min(x, view.width - margin - card.width));
  const clampY = (y: number) => Math.max(margin, Math.min(y, view.height - margin - card.height));
  const midX = clampX(t.left + t.width / 2 - card.width / 2);
  const midY = clampY(t.top + t.height / 2 - card.height / 2);
  const bottom = t.top + t.height, right = t.left + t.width;
  if (bottom + gap + card.height <= view.height - margin) return { left: midX, top: bottom + gap, side: "below" };
  if (t.top - gap - card.height >= margin) return { left: midX, top: t.top - gap - card.height, side: "above" };
  if (right + gap + card.width <= view.width - margin) return { left: right + gap, top: midY, side: "right" };
  if (t.left - gap - card.width >= margin) return { left: t.left - gap - card.width, top: midY, side: "left" };
  // Nowhere it fits whole: use the roomier of below and above, inside the screen.
  const roomBelow = view.height - bottom, roomAbove = t.top;
  return { left: midX, top: clampY(roomBelow >= roomAbove ? bottom + gap : t.top - gap - card.height), side: "over" };
}

function findTarget(selectors: string[]): HTMLElement | null {
  for (const s of selectors) {
    for (const el of Array.from(document.querySelectorAll<HTMLElement>(s))) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
  }
  return null;
}

const PAD = 6;

export default function GuidedTour({ steps, label, onClose }: { steps: TourStep[]; label: string; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const [place, setPlace] = useState<Placement | null>(null);
  const card = useRef<HTMLDivElement | null>(null);
  const heading = useRef<HTMLHeadingElement | null>(null);
  const back = useRef<Element | null>(null);
  const step = steps[i];

  /* Remember where focus was, and give it back when the tour closes. */
  useEffect(() => {
    back.current = document.activeElement;
    return () => { (back.current as HTMLElement | null)?.focus?.({ preventScroll: true }); };
  }, []);

  /* Bring each step's target into view, then move focus to the card. */
  useEffect(() => {
    const el = findTarget(step.target);
    if (el && getComputedStyle(el).position !== "fixed") el.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    heading.current?.focus({ preventScroll: true });
  }, [step]);

  /* Follow the target while the page scrolls or resizes (one read per frame). */
  useLayoutEffect(() => {
    let raf = 0;
    let last = "";
    const tick = () => {
      const el = findTarget(step.target);
      const r = el?.getBoundingClientRect();
      const next: Rect | null = r ? { left: r.left - PAD, top: r.top - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 } : null;
      const c = card.current;
      const view = { width: window.innerWidth, height: window.innerHeight };
      const cw = c?.offsetWidth ?? 320, ch = c?.offsetHeight ?? 180;
      const key = JSON.stringify([next, cw, ch, view]);
      if (key !== last) {
        last = key;
        setRect(next);
        setPlace(next ? placeCard(next, { width: cw, height: ch }, view) : { left: Math.max(12, (view.width - cw) / 2), top: Math.max(12, (view.height - ch) / 2), side: "over" });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [step]);

  const close = useCallback(() => onClose(), [onClose]);
  const last = i === steps.length - 1;

  /* Esc closes from anywhere; Tab stays inside the card (and comes back to it
   * if a click on the dimmed page moved focus away). */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab" || !card.current) return;
      const items = Array.from(card.current.querySelectorAll<HTMLElement>("button"));
      if (!items.length) return;
      const first = items[0], end = items[items.length - 1];
      const a = document.activeElement;
      if (!card.current.contains(a)) { e.preventDefault(); (e.shiftKey ? end : first).focus(); }
      else if (e.shiftKey && (a === first || a === heading.current)) { e.preventDefault(); end.focus(); }
      else if (!e.shiftKey && a === end) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [close]);

  return (
    <div className="pro-tour">
      {/* Catches clicks on the dimmed page so nothing behind is pressed by accident. */}
      <div className="pro-tour-catch" aria-hidden="true" />
      {rect && <div className="pro-tour-spot" aria-hidden="true" style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }} />}
      {!rect && <div className="pro-tour-dim" aria-hidden="true" />}
      <div
        ref={card}
        className="pro-tour-card"
        role="dialog"
        aria-modal="true"
        aria-label={label}
        aria-describedby="pro-tour-body"
        data-side={place?.side}
        style={{ left: place?.left ?? -9999, top: place?.top ?? 0 }}
      >
        <div className="pro-tour-count">Step {i + 1} of {steps.length}</div>
        <h2 ref={heading} tabIndex={-1} className="pro-tour-title">{step.title}</h2>
        <p id="pro-tour-body" className="pro-tour-body">{step.body}</p>
        <div className="pro-tour-row">
          <button type="button" className="pro-tour-skip" onClick={close}>Skip tour</button>
          <span className="pro-tour-nav">
            {i > 0 && <button type="button" className="pro-tour-btn ghost" onClick={() => setI(i - 1)}>Back</button>}
            <button type="button" className="pro-tour-btn" onClick={() => (last ? close() : setI(i + 1))}>{last ? "Done" : "Next"}</button>
          </span>
        </div>
      </div>
    </div>
  );
}
