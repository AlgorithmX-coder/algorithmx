/* Icons for the Windows 11 and Teams call surfaces. Line icons are
 * Microsoft's own Fluent System Icons (fx.ts, verbatim). The Company Portal
 * mark is drawn from Microsoft's own Store listing image (a tile grid in
 * five blues with a person in front), sampled colour by colour. The
 * Settings gear and the VPN shield are drawn here: the VPN is a generic
 * corporate client, so it carries no vendor's mark. */

import type { CSSProperties } from "react";
import { FX } from "./fx";

export function Fx({ n, s = 20, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  const icon = FX[n];
  if (!icon) return null;
  return (
    <svg
      width={s}
      height={s}
      viewBox={icon[0]}
      fill="currentColor"
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: icon[1] }}
    />
  );
}

/** Intune Company Portal's app mark. */
export function CompanyPortalIcon({ s = 24 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 307 307" aria-hidden="true">
      <defs>
        <clipPath id="wx-cp-clip">
          <rect x="42" y="60" width="223" height="158" rx="9" />
        </clipPath>
        <linearGradient id="wx-cp-person" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#47d8fa" />
          <stop offset="1" stopColor="#2bb4ec" />
        </linearGradient>
      </defs>
      <g clipPath="url(#wx-cp-clip)">
        <rect x="42" y="60" width="76" height="79" fill="#0766b7" />
        <rect x="118" y="60" width="73" height="79" fill="#0f8cdc" />
        <rect x="191" y="60" width="74" height="79" fill="#35c1f0" />
        <rect x="42" y="139" width="76" height="79" fill="#134583" />
        <rect x="118" y="139" width="73" height="79" fill="#153e78" />
        <rect x="191" y="139" width="74" height="52" fill="#1da0e4" />
        <rect x="191" y="191" width="74" height="27" fill="#0680d7" />
      </g>
      <circle cx="124" cy="126" r="44" fill="url(#wx-cp-person)" />
      <path d="M54 262v-24c0-38 31-61 70-61s70 23 70 61v24z" fill="url(#wx-cp-person)" />
    </svg>
  );
}

/** The Windows 11 Settings app's gear. */
export function SettingsIcon({ s = 24 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
      <defs>
        <linearGradient id="wx-set-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a8a8a" />
          <stop offset="1" stopColor="#4d4d4d" />
        </linearGradient>
      </defs>
      <path
        d="M27.6 4.6l1 5.1a15 15 0 0 1 3.8 2.2l4.9-1.7 3.6 6.2-3.9 3.4a15 15 0 0 1 0 4.4l3.9 3.4-3.6 6.2-4.9-1.7a15 15 0 0 1-3.8 2.2l-1 5.1h-7.2l-1-5.1a15 15 0 0 1-3.8-2.2l-4.9 1.7-3.6-6.2 3.9-3.4a15 15 0 0 1 0-4.4l-3.9-3.4 3.6-6.2 4.9 1.7a15 15 0 0 1 3.8-2.2l1-5.1z"
        fill="url(#wx-set-g)"
      />
      <circle cx="24" cy="24" r="7" fill="#0f6cbd" />
      <circle cx="24" cy="24" r="3.6" fill="#e8f2fb" />
    </svg>
  );
}

export type VpnState = "connected" | "connecting" | "disconnected";

/** A generic corporate VPN client's tray mark: a shield holding a globe.
 * Green when connected, grey with a red cross when not. */
export function VpnIcon({ state, s = 16 }: { state: VpnState; s?: number }) {
  const fill = state === "connected" ? "#107c10" : state === "connecting" ? "#9d5d00" : "#6e6e6e";
  return (
    <svg width={s} height={s} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 1.4l7 2.7v5.2c0 4.3-2.9 7.6-7 9.3-4.1-1.7-7-5-7-9.3V4.1z" fill={fill} />
      <circle cx="10" cy="9.6" r="4.3" fill="none" stroke="#fff" strokeWidth="1.1" />
      <ellipse cx="10" cy="9.6" rx="1.8" ry="4.3" fill="none" stroke="#fff" strokeWidth="1" />
      <path d="M5.9 8.2h8.2M5.9 11h8.2" stroke="#fff" strokeWidth="1" />
      {state === "disconnected" && (
        <g>
          <circle cx="15.2" cy="15.2" r="4.2" fill="#c42b1c" stroke="#fff" strokeWidth="1" />
          <path d="M13.6 13.6l3.2 3.2M16.8 13.6l-3.2 3.2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** A plain app tile for apps with no mark of their own in a list. */
export function GenericAppIcon({ s = 32 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="4" fill="#e6e6e6" />
      <path d="M9 9h7v7H9zM16 9h7v14h-7zM9 16h7v7H9z" fill="none" stroke="#7a7a7a" strokeWidth="1.3" />
    </svg>
  );
}

/** Windows 11's network, volume and battery glyphs, as the inbox desktop
 * draws them. */
export function TrayGlyphs() {
  return (
    <>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
        <path d="M2.5 8a11 11 0 0 1 15 0M5 10.8a7.2 7.2 0 0 1 10 0M7.5 13.5a3.5 3.5 0 0 1 5 0" />
        <path d="M10 16.2h.01" strokeWidth="2" />
      </svg>
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
        <path d="M3 7.5h3l4-3.5v12l-4-3.5H3zM13 7.5a3.5 3.5 0 0 1 0 5M15 5a7 7 0 0 1 0 10" />
      </svg>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="1.5" y="6" width="15" height="8" rx="2" stroke="currentColor" strokeWidth="1.2" />
        <rect x="3.2" y="7.7" width="9" height="4.6" rx=".8" fill="currentColor" />
        <path d="M18 8.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    </>
  );
}
