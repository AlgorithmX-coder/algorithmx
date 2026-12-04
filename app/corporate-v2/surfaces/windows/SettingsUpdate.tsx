"use client";

/* Windows 11 Settings, open on Windows Update, maximised. The status card
 * at the top shows one of three states (restart required, updates paused,
 * up to date) with Windows' own wording; below it are the pending updates
 * and the "More options" cards. Pausing follows Microsoft's current
 * support article ("Pause updates in Windows": the Pause updates control
 * offers Pick a date). */

import "./windows.css";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { initials } from "@/app/corporate-v2/inbox/data";
import { Fx, SettingsIcon } from "./icons";

export type UpdateRow = { name: string; status: string };

export type SettingsUpdateProps = {
  user: { name: string; email: string };
  state: "restart" | "paused" | "uptodate";
  /** Restart state: the line under "Restart required". */
  restartNote?: string;
  /** Paused state: the date updates resume, as Windows writes it. */
  pausedUntil?: string;
  /** Up-to-date state: for example "Today, 09:12". */
  lastChecked?: string;
  updates?: UpdateRow[];
  /** Shows Windows' note that the organisation manages some settings. */
  managed?: boolean;
  onRestartNow?: () => void;
  onResume?: () => void;
  onCheck?: () => void;
  onPause?: () => void;
};

const NAV: { label: string; icon: string; colour?: boolean }[] = [
  { label: "Home", icon: "home_24_color", colour: true },
  { label: "System", icon: "laptop_24_color", colour: true },
  { label: "Bluetooth & devices", icon: "bluetooth_20_regular" },
  { label: "Network & internet", icon: "wifi_24_color", colour: true },
  { label: "Personalisation", icon: "paint_brush_24_color", colour: true },
  { label: "Apps", icon: "apps_list_24_color", colour: true },
  { label: "Accounts", icon: "person_24_color", colour: true },
  { label: "Time & language", icon: "globe_24_color", colour: true },
  { label: "Gaming", icon: "games_20_regular" },
  { label: "Accessibility", icon: "accessibility_20_regular" },
  { label: "Privacy & security", icon: "lock_shield_24_color", colour: true },
  { label: "Windows Update", icon: "arrow_sync_20_regular" },
];

export function SettingsUpdate({ user, state, restartNote, pausedUntil, lastChecked, updates = [], managed, onRestartNow, onResume, onCheck, onPause }: SettingsUpdateProps) {
  return (
    <div className="wxs">
      <div className="wxs-title">
        <span className="wx-ib" aria-hidden="true">
          <Fx n="arrow_left_20_regular" s={16} />
        </span>
        <SettingsIcon s={16} />
        <span>Settings</span>
        <span className="wxs-title-fill" />
        <WinCaps />
      </div>
      <div className="wxs-body">
        <nav className="wxs-nav" aria-label="Settings">
          <div className="wxs-user">
            <span className="wxs-user-av">{initials(user.name)}</span>
            <span>
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>
          </div>
          <div className="wxs-find" aria-hidden="true">
            <span>Find a setting</span>
            <Fx n="search_16_regular" s={14} />
          </div>
          {NAV.map((n) => (
            <span key={n.label} className="wxs-nav-item" data-active={n.label === "Windows Update"}>
              <span className="wxs-nav-ico" data-mono={!n.colour}>
                <Fx n={n.icon} s={n.colour ? 18 : 16} />
              </span>
              {n.label}
            </span>
          ))}
        </nav>
        <main className="wxs-page">
          <h1>Windows Update</h1>
          {managed && (
            <p className="wxs-managed">
              *Some of these settings are managed by your organisation
              <span className="wxs-link">View configured update policies</span>
            </p>
          )}
          <section className="wxs-hero">
            <span className="wxs-hero-ico" data-state={state}>
              <Fx n="arrow_sync_24_regular" s={60} />
              {state === "paused" && (
                <i>
                  <Fx n="pause_20_regular" s={14} />
                </i>
              )}
            </span>
            <span className="wxs-hero-text">
              {state === "restart" && (
                <>
                  <b>Restart required</b>
                  <small>{restartNote ?? "Your device will restart outside of active hours."}</small>
                </>
              )}
              {state === "paused" && (
                <>
                  <b>Updates paused</b>
                  <small>Updates will resume on {pausedUntil}</small>
                </>
              )}
              {state === "uptodate" && (
                <>
                  <b>You&apos;re up to date</b>
                  <small>Last checked: {lastChecked}</small>
                </>
              )}
            </span>
            {state === "restart" && (
              <button type="button" className="wx-btn" data-primary="true" onClick={onRestartNow}>
                Restart now
              </button>
            )}
            {state === "paused" && (
              <button type="button" className="wx-btn" data-primary="true" onClick={onResume}>
                Resume updates
              </button>
            )}
            {state === "uptodate" && (
              <button type="button" className="wx-btn" data-primary="true" onClick={onCheck}>
                Check for updates
              </button>
            )}
          </section>
          {updates.length > 0 && (
            <div className="wxs-updates">
              {updates.map((u) => (
                <div key={u.name} className="wxs-update">
                  <span>{u.name}</span>
                  <small>{u.status}</small>
                </div>
              ))}
            </div>
          )}
          <h2>More options</h2>
          <div className="wxs-cards">
            <div className="wxs-card">
              <Fx n="status_20_regular" s={20} />
              <span className="wxs-card-text">
                <b>Get the latest updates as soon as they&apos;re available</b>
                <small>Be among the first to get the latest non-security updates, fixes, and improvements as they roll out.</small>
              </span>
              <span className="wxs-toggle-wrap">
                Off
                <span className="wxs-toggle" />
              </span>
            </div>
            <div className="wxs-card">
              <Fx n="pause_20_regular" s={20} />
              <span className="wxs-card-text">
                <b>Pause updates</b>
              </span>
              <button type="button" className="wxs-combo" onClick={onPause}>
                Pick a date
                <Fx n="calendar_ltr_20_regular" s={16} />
              </button>
            </div>
            <div className="wxs-card" data-link="true">
              <Fx n="history_20_regular" s={20} />
              <span className="wxs-card-text">
                <b>Update history</b>
              </span>
              <Fx n="chevron_right_20_regular" s={16} />
            </div>
            <div className="wxs-card" data-link="true">
              <Fx n="settings_20_regular" s={20} />
              <span className="wxs-card-text">
                <b>Advanced options</b>
                <small>Delivery Optimisation, optional updates, active hours, other update settings</small>
              </span>
              <Fx n="chevron_right_20_regular" s={16} />
            </div>
            <div className="wxs-card" data-link="true">
              <Fx n="people_community_20_regular" s={20} />
              <span className="wxs-card-text">
                <b>Windows Insider Programme</b>
                <small>Get preview builds of Windows to share feedback on new features and updates</small>
              </span>
              <Fx n="chevron_right_20_regular" s={16} />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
