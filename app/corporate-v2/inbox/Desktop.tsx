"use client";

/* The Windows 11 desktop the work apps run on: the Bloom wallpaper, one
 * maximised app window at a time, and the taskbar with Outlook and Teams
 * carrying their unread badges. Look copied from the Desk Ready simulator
 * (app/desk-ready/v2/win11), resized to the real pixels on screen. */

import "./desktop.css";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";
import { AppIcon, Caption, ExplorerIcon, Fl, Wallpaper, WindowsLogo } from "./icons";

export type DeskApp = "outlook" | "teams";

export function Desktop({
  app,
  onApp,
  badges,
  children,
}: {
  app: DeskApp;
  onApp: (a: DeskApp) => void;
  badges: Record<DeskApp, number>;
  children: ReactNode;
}) {
  const [date, setDate] = useState("");
  useEffect(() => setDate(new Date().toLocaleDateString("en-GB")), []);
  const tb = (a: DeskApp, label: string) => (
    <button
      type="button"
      className="ibw-tbb"
      data-running="true"
      data-active={app === a}
      title={badges[a] ? `${label} - ${badges[a]} unread` : label}
      aria-label={label}
      onClick={() => onApp(a)}
    >
      <span className="ibw-tbb-glyph">
        <AppIcon app={a} s={24} />
        {badges[a] > 0 && <span className="ibw-badge">{badges[a]}</span>}
      </span>
    </button>
  );
  return (
    <div className="ibw">
      <Wallpaper />
      <div className="ibw-stage">{children}</div>
      <div className="ibw-taskbar">
        <div className="ibw-tb-left">
          <span className="ibw-weather" aria-hidden="true" data-sim-label="Weather">
            <svg width="24" height="24" viewBox="0 0 48 48">
              <circle cx="20" cy="20" r="9" fill="#FFB900" />
              <path d="M17 38a7 7 0 0 1 1-14 9 9 0 0 1 17 2 6 6 0 0 1 0 12z" fill="#E6EEF7" stroke="#9FB3C8" />
            </svg>
            <span>
              9°C
              <small>Cloudy</small>
            </span>
          </span>
        </div>
        <div className="ibw-tb-centre">
          <span className="ibw-tbb" aria-hidden="true" data-sim-label="Start">
            <WindowsLogo s={22} />
          </span>
          <span className="ibw-tb-search" aria-hidden="true" data-sim-label="Search">
            <Fl n="search_20_regular" s={16} />
            Search
          </span>
          <span className="ibw-tbb" aria-hidden="true" data-sim-label="File Explorer">
            <ExplorerIcon s={24} />
          </span>
          <span className="ibw-tbb" aria-hidden="true" data-sim-label="Microsoft Edge">
            <AppIcon app="edge" s={24} />
          </span>
          {tb("outlook", "Outlook")}
          {tb("teams", "Microsoft Teams")}
        </div>
        <div className="ibw-tb-right" aria-hidden="true">
          <span className="ibw-tray" data-sim-label="Quick settings">
            <Fl n="chevron_down_12_regular" s={12} style={{ transform: "rotate(180deg)" }} />
          </span>
          <span className="ibw-tray" data-sim-label="Quick settings">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
              <path d="M2.5 8a11 11 0 0 1 15 0M5 10.8a7.2 7.2 0 0 1 10 0M7.5 13.5a3.5 3.5 0 0 1 5 0" />
              <path d="M10 16.2h.01" strokeWidth="2" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round">
              <path d="M3 7.5h3l4-3.5v12l-4-3.5H3zM13 7.5a3.5 3.5 0 0 1 0 5M15 5a7 7 0 0 1 0 10" />
            </svg>
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
              <rect x="1.5" y="6" width="15" height="8" rx="2" stroke="currentColor" strokeWidth="1.2" />
              <rect x="3.2" y="7.7" width="9" height="4.6" rx=".8" fill="currentColor" />
              <path d="M18 8.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </span>
          <span className="ibw-tray ibw-clock" data-sim-label="Calendar">
            <span>
              11:45
              <br />
              {date}
            </span>
          </span>
          <span className="ibw-tray" data-sim-label="Quick settings">
            <Fl n="alert_24_regular" s={16} />
          </span>
        </div>
      </div>
    </div>
  );
}

/** A maximised Windows 11 window: the app draws its own title bar and the
 * caption buttons sit at its right end. Drawn only, unless the caller
 * passes onMinimise or onClose: then that button works (UAT 12-22). */
export function WinCaps({ onMinimise, onClose }: { onMinimise?: () => void; onClose?: () => void } = {}) {
  const live = (label: string, fn?: () => void) =>
    fn
      ? {
          role: "button",
          tabIndex: 0,
          "aria-label": label,
          title: label,
          onClick: fn,
          onKeyDown: (e: KeyboardEvent<HTMLSpanElement>) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              fn();
            }
          },
        }
      : { "aria-hidden": true, "data-sim-label": label };
  if (!onMinimise && !onClose)
    return (
      <div className="ibw-caps" aria-hidden="true">
        <span className="ibw-cap" data-sim-label="Minimise">
          <Caption.min />
        </span>
        <span className="ibw-cap" data-sim-label="Maximise">
          <Caption.restore />
        </span>
        <span className="ibw-cap" data-cap="close" data-sim-label="Close">
          <Caption.close />
        </span>
      </div>
    );
  return (
    <div className="ibw-caps">
      <span className="ibw-cap" {...live("Minimise", onMinimise)}>
        <Caption.min />
      </span>
      <span className="ibw-cap" aria-hidden="true" data-sim-label="Maximise">
        <Caption.restore />
      </span>
      <span className="ibw-cap" data-cap="close" {...live("Close", onClose)}>
        <Caption.close />
      </span>
    </div>
  );
}
