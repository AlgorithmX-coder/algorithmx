"use client";

/* The Windows 11 desktop with the extras a working laptop shows: any set of
 * taskbar apps, the system tray with a corporate VPN client's icon and its
 * flyout, the clock, the notification count, and a layer for toasts and
 * dialogs. It reuses the approved inbox desktop's taskbar, wallpaper and
 * caption buttons (app/corporate-v2/inbox/Desktop.tsx and desktop.css), so
 * both read as the same PC. Everything shown comes in through props. */

import "@/app/corporate-v2/inbox/desktop.css";
import "./windows.css";
import { useState, type ReactNode } from "react";
import { AppIcon, ExplorerIcon, Fl, Wallpaper, WindowsLogo } from "@/app/corporate-v2/inbox/icons";
import { CompanyPortalIcon, Fx, SettingsIcon, TrayGlyphs, VpnIcon, type VpnState } from "./icons";

export type TaskbarApp = {
  id: string;
  label: string;
  icon: ReactNode;
  running?: boolean;
  active?: boolean;
  badge?: number;
  /** Flashes orange, as Windows does for a window asking for attention. */
  attention?: boolean;
  onClick?: () => void;
};

/** The taskbar marks for the apps these surfaces use. */
export const TB_ICON = {
  explorer: <ExplorerIcon s={24} />,
  edge: <AppIcon app="edge" s={24} />,
  outlook: <AppIcon app="outlook" s={24} />,
  teams: <AppIcon app="teams" s={24} />,
  settings: <SettingsIcon s={24} />,
  companyPortal: <CompanyPortalIcon s={26} />,
};

export type VpnInfo = {
  /** The client's name, as it shows in its tooltip and flyout. */
  name: string;
  state: VpnState;
  /** Where it is connected to, for example "London". */
  gateway?: string;
  /** How long it has been connected, for example "00:42:13". */
  duration?: string;
  address?: string;
};

export function WinDesk({
  apps,
  time,
  date,
  vpn,
  vpnOpen,
  onVpn,
  onVpnAction,
  notifications = 0,
  overlay,
  children,
}: {
  /** Taskbar apps after Start and Search, in order. */
  apps: TaskbarApp[];
  time: string;
  date: string;
  /** The VPN client in the tray; leave out for a laptop without one. */
  vpn?: VpnInfo | null;
  /** Controlled flyout; leave undefined to let the desktop handle it. */
  vpnOpen?: boolean;
  onVpn?: () => void;
  onVpnAction?: (a: "connect" | "disconnect") => void;
  /** Unread notifications: shows Windows' count in place of the bell. */
  notifications?: number;
  /** Toasts, dialogs and anything else floating over the desktop. */
  overlay?: ReactNode;
  children?: ReactNode;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const [tip, setTip] = useState(false);
  const open = vpnOpen ?? ownOpen;
  const toggle = () => {
    setTip(false);
    if (onVpn) onVpn();
    if (vpnOpen === undefined) setOwnOpen(!ownOpen);
  };
  return (
    <div className="ibw wx">
      <Wallpaper />
      <div className="ibw-stage">{children}</div>
      {overlay && <div className="wx-overlay">{overlay}</div>}
      {vpn && open && <VpnFlyout vpn={vpn} onAction={onVpnAction} onClose={() => (vpnOpen === undefined ? setOwnOpen(false) : onVpn?.())} />}
      <div className="ibw-taskbar">
        <div className="ibw-tb-left">
          <span className="ibw-weather" aria-hidden="true">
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
          <span className="ibw-tbb" aria-hidden="true">
            <WindowsLogo s={22} />
          </span>
          <span className="ibw-tb-search" aria-hidden="true">
            <Fl n="search_20_regular" s={16} />
            Search
          </span>
          {apps.map((a) => (
            <button
              type="button"
              key={a.id}
              className="ibw-tbb wx-tbb"
              data-running={!!a.running}
              data-active={!!a.active}
              data-attention={!!a.attention}
              title={a.badge ? `${a.label} - ${a.badge} new notifications` : a.label}
              aria-label={a.label}
              onClick={a.onClick}
            >
              <span className="ibw-tbb-glyph">
                {a.icon}
                {!!a.badge && <span className="ibw-badge">{a.badge}</span>}
              </span>
            </button>
          ))}
        </div>
        <div className="ibw-tb-right">
          <span className="ibw-tray" aria-hidden="true">
            <Fl n="chevron_down_12_regular" s={12} style={{ transform: "rotate(180deg)" }} />
          </span>
          {vpn && (
            <span className="wx-tray-wrap">
              <button
                type="button"
                className="ibw-tray wx-tray-btn"
                data-open={open}
                aria-label={`${vpn.name} - ${STATE_WORD[vpn.state]}`}
                onClick={toggle}
                onPointerEnter={() => setTip(true)}
                onPointerLeave={() => setTip(false)}
              >
                <VpnIcon state={vpn.state} s={16} />
              </button>
              {tip && !open && (
                <span className="wx-tip" role="tooltip">
                  {vpn.name}
                  <br />
                  {STATE_WORD[vpn.state]}
                </span>
              )}
            </span>
          )}
          <span className="ibw-tray" aria-hidden="true">
            <TrayGlyphs />
          </span>
          <span className="ibw-tray ibw-clock" aria-hidden="true">
            <span>
              {time}
              <br />
              {date}
            </span>
          </span>
          <span className="ibw-tray" aria-hidden="true">
            {notifications > 0 ? <span className="wx-count">{notifications}</span> : <Fl n="alert_24_regular" s={16} />}
          </span>
        </div>
      </div>
    </div>
  );
}

const STATE_WORD: Record<VpnState, string> = { connected: "Connected", connecting: "Connecting...", disconnected: "Disconnected" };

function VpnFlyout({ vpn, onAction, onClose }: { vpn: VpnInfo; onAction?: (a: "connect" | "disconnect") => void; onClose: () => void }) {
  const on = vpn.state === "connected";
  return (
    <div className="wx-vpn" role="dialog" aria-label={vpn.name}>
      <div className="wx-vpn-head">
        <VpnIcon state={vpn.state} s={20} />
        <b>{vpn.name}</b>
        <button type="button" className="wx-ib" aria-label="Settings">
          <Fx n="settings_20_regular" s={16} />
        </button>
        <button type="button" className="wx-ib" aria-label="Close" onClick={onClose}>
          <Fx n="dismiss_16_regular" s={14} />
        </button>
      </div>
      <div className="wx-vpn-state" data-state={vpn.state}>
        <span className="wx-vpn-big">
          <VpnIcon state={vpn.state} s={40} />
        </span>
        <span>
          <b>{STATE_WORD[vpn.state]}</b>
          <small>{on ? "Your connection is secure" : vpn.state === "connecting" ? "Signing you in" : "Not protected"}</small>
        </span>
      </div>
      {on && (
        <dl className="wx-vpn-rows">
          {vpn.gateway && (
            <>
              <dt>Gateway</dt>
              <dd>{vpn.gateway}</dd>
            </>
          )}
          {vpn.duration && (
            <>
              <dt>Connected for</dt>
              <dd>{vpn.duration}</dd>
            </>
          )}
          {vpn.address && (
            <>
              <dt>IP address</dt>
              <dd>{vpn.address}</dd>
            </>
          )}
        </dl>
      )}
      <div className="wx-vpn-foot">
        <button type="button" className="wx-btn" data-primary={!on} onClick={() => onAction?.(on ? "disconnect" : "connect")}>
          {on ? "Disconnect" : "Connect"}
        </button>
      </div>
    </div>
  );
}
