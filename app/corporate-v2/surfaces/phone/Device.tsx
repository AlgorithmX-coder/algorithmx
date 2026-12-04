"use client";

/* The iPhone itself: the same handset, status bar, Dynamic Island and home
 * indicator as the approved inbox phone (app/corporate-v2/inbox/Phone.tsx,
 * whose phone.css this imports and does not change). Drawn at the inbox
 * phone's own size, 250px wide, and scaled as a whole to whatever width its
 * container gives it, so the beside-the-monitor phone and the centre-stage
 * phone are the same drawing. */

import "../../inbox/phone.css";
import "./phone.css";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** The width every iPhone surface is drawn at before scaling. */
export const PHONE_BASE_W = 250;

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type StatusTone = "dark" | "light";

export function StatusBar({ time, tone = "dark", left }: { time?: string; tone?: StatusTone; left?: ReactNode }) {
  return (
    <div className="ibp-status iph-status" data-tone={tone} aria-hidden="true">
      <span className="ibp-clock">{left ?? time}</span>
      <span className="ibp-icons">
        <svg width="17" height="11" viewBox="0 0 17 11">
          <rect x="0" y="7" width="3" height="4" rx=".8" fill="currentColor" />
          <rect x="4.6" y="5" width="3" height="6" rx=".8" fill="currentColor" />
          <rect x="9.2" y="2.6" width="3" height="8.4" rx=".8" fill="currentColor" />
          <rect x="13.8" y="0" width="3" height="11" rx=".8" fill="currentColor" />
        </svg>
        <svg width="15" height="11" viewBox="0 0 15 11">
          <path d="M7.5 2.3c2.1 0 4 .8 5.5 2.1l1.1-1.2A9.6 9.6 0 0 0 7.5.6 9.6 9.6 0 0 0 .9 3.2L2 4.4a8 8 0 0 1 5.5-2.1z" fill="currentColor" />
          <path d="M7.5 5.6c1.2 0 2.3.4 3.2 1.2l1.1-1.2a6.4 6.4 0 0 0-8.6 0l1.1 1.2c.9-.8 2-1.2 3.2-1.2z" fill="currentColor" />
          <path d="M7.5 8.4c.5 0 .9.2 1.3.5L7.5 10.4 6.2 8.9c.4-.3.8-.5 1.3-.5z" fill="currentColor" />
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12">
          <rect x=".5" y=".5" width="21" height="11" rx="3.4" fill="none" stroke="currentColor" strokeOpacity=".4" />
          <rect x="2" y="2" width="15" height="8" rx="2" fill="currentColor" />
          <path d="M23 4v4a2 2 0 0 0 0-4z" fill="currentColor" fillOpacity=".45" />
        </svg>
      </span>
    </div>
  );
}

export function IPhone({
  time = "09:41",
  tone = "dark",
  statusLeft,
  hideStatus,
  buzz = 0,
  screenBg,
  label = "iPhone",
  children,
}: {
  /** The clock in the status bar. */
  time?: string;
  /** "light" = white status bar and home indicator, for dark screens. */
  tone?: StatusTone;
  /** Replaces the clock on the left of the status bar (the lock screen
   * shows the carrier there, because the big clock is on the screen). */
  statusLeft?: ReactNode;
  hideStatus?: boolean;
  /** Change this number to make the phone buzz once. */
  buzz?: number;
  screenBg?: string;
  label?: string;
  children: ReactNode;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);

  useIsoLayout(() => {
    const el = outer.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (w > 0) setK(w / PHONE_BASE_W);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!buzz || !frame.current?.animate) return;
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    frame.current.animate(
      [
        { transform: "translateX(0)" },
        { transform: "translateX(-2.5px) rotate(-0.6deg)" },
        { transform: "translateX(2.5px) rotate(0.6deg)" },
        { transform: "translateX(-2px) rotate(-0.4deg)" },
        { transform: "translateX(2px) rotate(0.4deg)" },
        { transform: "translateX(0)" },
      ],
      { duration: 420, easing: "ease-in-out" },
    );
  }, [buzz]);

  return (
    <div className="iph" ref={outer} aria-label={label}>
      <div className="ibp iph-zoom" style={{ zoom: k }}>
        <div className="ibp-frame" ref={frame}>
          <span className="ibp-btn ibp-btn-action" />
          <span className="ibp-btn ibp-btn-up" />
          <span className="ibp-btn ibp-btn-down" />
          <span className="ibp-btn ibp-btn-side" />
          <div className="ibp-screen iph-screen" data-tone={tone} style={screenBg ? { background: screenBg } : undefined}>
            <div className="iph-body">{children}</div>
            {!hideStatus && <StatusBar time={time} tone={tone} left={statusLeft} />}
            <span className="ibp-island" />
            <span className="ibp-home iph-home" data-tone={tone} />
          </div>
        </div>
      </div>
    </div>
  );
}
