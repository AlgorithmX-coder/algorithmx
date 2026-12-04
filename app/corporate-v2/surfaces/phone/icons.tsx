/* App icons and SF Symbol style glyphs for the iPhone surfaces.
 *
 * Microsoft Authenticator, WhatsApp, Outlook and Teams are the publishers'
 * own App Store icons (apps.apple.com, captured 2026-12-04), imported as
 * static files. Apple's own icons (Phone, Messages, Safari) and every
 * glyph are drawn here after SF Symbols. */

import type { CSSProperties } from "react";
import authenticatorPng from "./img/authenticator.png";
import whatsappPng from "./img/whatsapp.png";
import outlookPng from "./img/outlook.png";
import teamsPng from "./img/teams.png";
import type { PhoneAppId } from "./logic";

const PNG: Partial<Record<PhoneAppId, { src: string }>> = {
  authenticator: authenticatorPng,
  whatsapp: whatsappPng,
  outlook: outlookPng,
  teams: teamsPng,
};

export const APP_NAMES: Record<PhoneAppId, string> = {
  authenticator: "Authenticator",
  whatsapp: "WhatsApp",
  messages: "Messages",
  phone: "Phone",
  outlook: "Outlook",
  teams: "Teams",
  safari: "Safari",
};

export function AppIcon({ app, s = 24, style }: { app: PhoneAppId; s?: number; style?: CSSProperties }) {
  const png = PNG[app];
  const r = s * 0.225;
  if (png) {
    /* eslint-disable-next-line @next/next/no-img-element */
    return <img src={png.src} width={s} height={s} alt="" className="iph-appicon" style={{ borderRadius: r, ...style }} draggable={false} />;
  }
  const green = (id: string) => (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#5BF675" />
      <stop offset="1" stopColor="#0CBD2A" />
    </linearGradient>
  );
  return (
    <svg width={s} height={s} viewBox="0 0 60 60" className="iph-appicon" style={{ borderRadius: r, ...style }} aria-hidden="true">
      {app === "phone" && (
        <>
          <defs>{green("iph-g-phone")}</defs>
          <rect width="60" height="60" fill="url(#iph-g-phone)" />
          <path d="M22.3 14.6c1-.3 2 .1 2.6 1l3.3 5.3c.6 1 .4 2.2-.4 3l-2.4 2.2c1.5 3.4 4.6 6.6 8 8.1l2.3-2.4c.8-.8 2-1 3-.4l5.3 3.3c.9.6 1.3 1.6 1 2.6l-1 3.3c-.4 1.3-1.6 2.2-3 2.2C27.6 42.6 17.4 32.4 17.2 19.1c0-1.4.9-2.6 2.2-3z" fill="#fff" />
        </>
      )}
      {app === "messages" && (
        <>
          <defs>{green("iph-g-msg")}</defs>
          <rect width="60" height="60" fill="url(#iph-g-msg)" />
          <path d="M30 13.5c10.5 0 19 6.9 19 15.4S40.5 44.3 30 44.3c-2 0-3.9-.2-5.7-.7-2.3 1.9-5.6 3.2-9.3 3.4 1.6-1.6 2.6-3.5 2.9-5.6-4.3-2.8-6.9-7-6.9-12.5 0-8.5 8.5-15.4 19-15.4z" fill="#fff" />
        </>
      )}
      {app === "safari" && (
        <>
          <rect width="60" height="60" fill="#fff" />
          <defs>
            <linearGradient id="iph-g-saf" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#19D7FF" />
              <stop offset="1" stopColor="#1E64F0" />
            </linearGradient>
          </defs>
          <circle cx="30" cy="30" r="23" fill="url(#iph-g-saf)" />
          <path d="M41 19L33 33 19 41l8-14z" fill="#fff" />
          <path d="M41 19L27 27l6 6z" fill="#FF3B30" />
        </>
      )}
    </svg>
  );
}

/* ---------- glyphs ---------- */

type G = { s?: number; c?: string; style?: CSSProperties };
const sv = (s: number, vb: string, children: React.ReactNode, style?: CSSProperties, fill = "currentColor") => (
  <svg width={s} height={s} viewBox={vb} fill={fill} aria-hidden="true" style={style}>
    {children}
  </svg>
);
const stroke = { fill: "none", stroke: "currentColor", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const Glyph = {
  chevronLeft: ({ s = 14, style }: G) => sv(s, "0 0 16 16", <path d="M10.5 2.5L5 8l5.5 5.5" {...stroke} strokeWidth="2.1" />, style),
  chevronRight: ({ s = 10, style }: G) => sv(s, "0 0 16 16", <path d="M5.5 2.5L11 8l-5.5 5.5" {...stroke} strokeWidth="2.1" />, style),
  info: ({ s = 16, style }: G) =>
    sv(
      s,
      "0 0 20 20",
      <>
        <circle cx="10" cy="10" r="8.4" {...stroke} strokeWidth="1.5" />
        <circle cx="10" cy="6.1" r="1.15" />
        <path d="M10 9v5.5" {...stroke} strokeWidth="1.8" />
      </>,
      style,
    ),
  handset: ({ s = 20, style }: G) => sv(s, "0 0 24 24", <path d="M6.6 2.9c.7-.2 1.4.1 1.8.7l2.2 3.6c.4.7.3 1.5-.3 2l-1.6 1.5c1 2.3 3.1 4.5 5.4 5.5l1.6-1.6c.5-.6 1.4-.7 2-.3l3.6 2.2c.6.4.9 1.1.7 1.8l-.7 2.2c-.3.9-1.1 1.5-2 1.5C10.3 21.8 2.2 13.7 2 4.7c0-.9.6-1.7 1.5-2z" />, style),
  handsetDown: ({ s = 24, style }: G) =>
    sv(s, "0 0 24 24", <path d="M12 8.6c3.6 0 7 1 9.3 2.8.6.5.8 1.2.7 1.9l-.4 2.3c-.1.8-.9 1.4-1.7 1.3l-3.6-.5c-.8-.1-1.4-.8-1.4-1.6v-2.1c-1-.4-1.9-.5-2.9-.5s-1.9.1-2.9.5v2.1c0 .8-.6 1.5-1.4 1.6l-3.6.5c-.8.1-1.6-.5-1.7-1.3L2 13.3c-.1-.7.1-1.4.7-1.9C5 9.6 8.4 8.6 12 8.6z" />, style),
  video: ({ s = 20, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <rect x="1.8" y="5.5" width="14" height="13" rx="3.2" />
        <path d="M17.3 10.4l4.2-2.9c.5-.3 1 0 1 .6v7.8c0 .6-.5.9-1 .6l-4.2-2.9z" />
      </>,
      style,
    ),
  videoOutline: ({ s = 20, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <rect x="2" y="6" width="13.5" height="12" rx="3" {...stroke} strokeWidth="1.6" />
        <path d="M15.5 10.5l5.5-3.5v10l-5.5-3.5" {...stroke} strokeWidth="1.6" />
      </>,
      style,
    ),
  phoneOutline: ({ s = 20, style }: G) => sv(s, "0 0 24 24", <path d="M6.6 3.2c.6-.2 1.2.1 1.5.6l2 3.3c.3.6.2 1.3-.3 1.8L8.4 10.2c1 2.3 3.1 4.4 5.4 5.4l1.3-1.4c.5-.5 1.2-.6 1.8-.3l3.3 2c.5.3.8.9.6 1.5l-.6 2c-.3.8-1 1.3-1.8 1.3C10.3 20.6 3.4 13.7 3.3 5.6c0-.8.5-1.5 1.3-1.8z" {...stroke} strokeWidth="1.6" />, style),
  micSlash: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5" {...stroke} strokeWidth="1.8" />
        <path d="M3.5 3.5l17 17" {...stroke} strokeWidth="1.9" />
      </>,
      style,
    ),
  mic: ({ s = 16, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <rect x="8.5" y="2.5" width="7" height="12" rx="3.5" />
        <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5v3.5" {...stroke} strokeWidth="1.8" />
      </>,
      style,
    ),
  speaker: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <path d="M3 9.2h3.6L11.5 5c.5-.4 1.2 0 1.2.6v12.8c0 .6-.7 1-1.2.6l-4.9-4.2H3a1 1 0 0 1-1-1V10.2a1 1 0 0 1 1-1z" />
        <path d="M15.6 8.6a4.8 4.8 0 0 1 0 6.8M18.3 6a8.6 8.6 0 0 1 0 12" {...stroke} strokeWidth="1.7" />
      </>,
      style,
    ),
  personAdd: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="9.5" cy="7.5" r="4" />
        <path d="M2 20.5c.4-4.4 3.4-7 7.5-7s7.1 2.6 7.5 7z" />
        <path d="M19.5 6.5v6M16.5 9.5h6" {...stroke} strokeWidth="1.8" />
      </>,
      style,
    ),
  keypad: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        {[4.5, 12, 19.5].flatMap((y) => [5, 12, 19].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" />))}
      </>,
      style,
    ),
  message: ({ s = 18, style }: G) => sv(s, "0 0 24 24", <path d="M12 3.2c5.2 0 9.5 3.5 9.5 7.8s-4.3 7.8-9.5 7.8c-.9 0-1.8-.1-2.7-.3-1.2 1-2.9 1.6-4.8 1.8.8-.8 1.3-1.8 1.5-2.8C3.9 16 2.5 13.7 2.5 11c0-4.3 4.3-7.8 9.5-7.8z" />, style),
  alarm: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="12" cy="13" r="7.5" {...stroke} strokeWidth="1.8" />
        <path d="M12 9v4.3l2.6 1.6M3.8 6.2l3-2.6M20.2 6.2l-3-2.6" {...stroke} strokeWidth="1.8" />
      </>,
      style,
    ),
  mail: ({ s = 18, style }: G) => sv(s, "0 0 24 24", <path d="M3 6.5A1.8 1.8 0 0 1 4.8 4.7h14.4A1.8 1.8 0 0 1 21 6.5v11a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 17.5zm1.9.4L12 12.4l7.1-5.5z" />, style),
  star: ({ s = 22, style }: G) => sv(s, "0 0 24 24", <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />, style),
  clock: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M12 6.5V12l3.6 2.2" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" />
      </>,
      style,
    ),
  personCircle: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="12" cy="12" r="9.5" />
        <circle cx="12" cy="9.6" r="3.4" fill="#fff" />
        <path d="M5.8 18.4c1.3-2.3 3.5-3.6 6.2-3.6s4.9 1.3 6.2 3.6A9.4 9.4 0 0 1 12 21.5a9.4 9.4 0 0 1-6.2-3.1z" fill="#fff" />
      </>,
      style,
    ),
  voicemail: ({ s = 24, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="6.5" cy="12" r="4.2" {...stroke} strokeWidth="2.2" />
        <circle cx="17.5" cy="12" r="4.2" {...stroke} strokeWidth="2.2" />
        <path d="M6.5 16.2h11" {...stroke} strokeWidth="2.2" />
      </>,
      style,
    ),
  search: ({ s = 14, style }: G) =>
    sv(
      s,
      "0 0 16 16",
      <>
        <circle cx="7" cy="7" r="4.8" {...stroke} strokeWidth="1.8" />
        <path d="M10.6 10.6L14 14" {...stroke} strokeWidth="1.8" />
      </>,
      style,
    ),
  plus: ({ s = 14, style }: G) => sv(s, "0 0 14 14", <path d="M7 1.5v11M1.5 7h11" {...stroke} strokeWidth="1.8" />, style),
  lock: ({ s = 12, style }: G) =>
    sv(
      s,
      "0 0 12 14",
      <>
        <path d="M3.2 6V4.3a2.8 2.8 0 0 1 5.6 0V6" {...stroke} strokeWidth="1.4" />
        <rect x="1.5" y="6" width="9" height="7" rx="1.6" />
      </>,
      style,
    ),
  flashlight: ({ s = 16, style }: G) =>
    sv(
      s,
      "0 0 16 20",
      <>
        <path d="M3 1.5h10v3.2L10.6 8.3V18a.9.9 0 0 1-.9.9H6.3a.9.9 0 0 1-.9-.9V8.3L3 4.7z" />
        <circle cx="8" cy="11.5" r="1.1" fill="#000" fillOpacity=".55" />
      </>,
      style,
    ),
  camera: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 20",
      <>
        <path d="M8.3 2.5h7.4l1.6 2.2h3a2.2 2.2 0 0 1 2.2 2.2v9.4a2.2 2.2 0 0 1-2.2 2.2H3.7a2.2 2.2 0 0 1-2.2-2.2V6.9a2.2 2.2 0 0 1 2.2-2.2h3z" />
        <circle cx="12" cy="11.4" r="4" fill="#000" fillOpacity=".55" />
      </>,
      style,
    ),
  cameraOutline: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 20",
      <>
        <path d="M8.3 2.5h7.4l1.6 2.2h3a2.2 2.2 0 0 1 2.2 2.2v9.4a2.2 2.2 0 0 1-2.2 2.2H3.7a2.2 2.2 0 0 1-2.2-2.2V6.9a2.2 2.2 0 0 1 2.2-2.2h3z" {...stroke} strokeWidth="1.6" />
        <circle cx="12" cy="11.4" r="3.8" {...stroke} strokeWidth="1.6" />
      </>,
      style,
    ),
  xmark: ({ s = 10, style }: G) => sv(s, "0 0 12 12", <path d="M2 2l8 8M10 2l-8 8" {...stroke} strokeWidth="2" />, style),
  check: ({ s = 14, style }: G) => sv(s, "0 0 16 16", <path d="M2.5 8.5l3.5 3.5 7.5-8" {...stroke} strokeWidth="2.2" />, style),
  ellipsis: ({ s = 16, style }: G) =>
    sv(
      s,
      "0 0 20 20",
      <>
        <circle cx="4" cy="10" r="1.8" />
        <circle cx="10" cy="10" r="1.8" />
        <circle cx="16" cy="10" r="1.8" />
      </>,
      style,
    ),
  backspace: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 26 20",
      <>
        <path d="M8.2 2.5h14.3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8.2a1.6 1.6 0 0 1-1.2-.6L1.6 10l5.4-6.9a1.6 1.6 0 0 1 1.2-.6z" {...stroke} strokeWidth="1.6" />
        <path d="M11.5 6.5l7 7M18.5 6.5l-7 7" {...stroke} strokeWidth="1.6" />
      </>,
      style,
    ),
  backspaceFill: ({ s = 22, style }: G) =>
    sv(
      s,
      "0 0 26 20",
      <>
        <path d="M8.2 2.5h14.3a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8.2a1.6 1.6 0 0 1-1.2-.6L1.6 10l5.4-6.9a1.6 1.6 0 0 1 1.2-.6z" />
        <path d="M11.5 6.5l7 7M18.5 6.5l-7 7" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </>,
      style,
    ),
  hamburger: ({ s = 18, style }: G) => sv(s, "0 0 20 20", <path d="M2.5 5h15M2.5 10h15M2.5 15h15" {...stroke} strokeWidth="1.6" />, style),
  house: ({ s = 18, style }: G) => sv(s, "0 0 24 24", <path d="M12 3.2l8.8 7.3v9.3a1.2 1.2 0 0 1-1.2 1.2h-4.8v-6.2H9.2V21H4.4a1.2 1.2 0 0 1-1.2-1.2v-9.3z" />, style),
  idCard: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <rect x="2.5" y="5" width="19" height="14" rx="2" {...stroke} strokeWidth="1.5" />
        <circle cx="8.3" cy="10.5" r="2" {...stroke} strokeWidth="1.4" />
        <path d="M5 16c.5-1.7 1.7-2.6 3.3-2.6s2.8.9 3.3 2.6M14 10h5M14 13.5h4" {...stroke} strokeWidth="1.4" />
      </>,
      style,
    ),
  personOutline: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <circle cx="12" cy="8.5" r="4" {...stroke} strokeWidth="1.5" />
        <path d="M4.5 20.5c.6-4 3.6-6.5 7.5-6.5s6.9 2.5 7.5 6.5" {...stroke} strokeWidth="1.5" />
      </>,
      style,
    ),
  sticker: ({ s = 18, style }: G) =>
    sv(
      s,
      "0 0 24 24",
      <>
        <path d="M20.5 13.2V6.8a3.3 3.3 0 0 0-3.3-3.3H6.8a3.3 3.3 0 0 0-3.3 3.3v10.4a3.3 3.3 0 0 0 3.3 3.3h6.4z" {...stroke} strokeWidth="1.6" />
        <path d="M13.2 20.5v-4a3.3 3.3 0 0 1 3.3-3.3h4" {...stroke} strokeWidth="1.6" />
      </>,
      style,
    ),
  passkey: ({ s = 34, style }: G) =>
    sv(
      s,
      "0 0 40 40",
      <>
        <circle cx="15" cy="12.5" r="6.5" />
        <path d="M2.5 33c.7-7.6 5.5-12 12.5-12 2.6 0 4.9.6 6.8 1.8V33z" />
        <circle cx="29.5" cy="17" r="5.5" />
        <path d="M27.4 21.5h4.2v4.3l1.8 1.8-1.8 1.8 1.8 1.8-3.4 3.3-2.6-2.6z" />
        <circle cx="29.5" cy="15.6" r="1.7" fill="#fff" />
      </>,
      style,
    ),
  faceId: ({ s = 44, style }: G) =>
    sv(
      s,
      "0 0 48 48",
      <>
        <path d="M4 15V9a5 5 0 0 1 5-5h6M33 4h6a5 5 0 0 1 5 5v6M44 33v6a5 5 0 0 1-5 5h-6M15 44H9a5 5 0 0 1-5-5v-6" {...stroke} strokeWidth="3" />
        <path d="M16 17v4M32 17v4M24 17v9.5h-2.5M17.5 33a10 10 0 0 0 13 0" {...stroke} strokeWidth="3" />
      </>,
      style,
    ),
  reload: ({ s = 13, style }: G) =>
    sv(
      s,
      "0 0 16 16",
      <>
        <path d="M13.3 8.2A5.3 5.3 0 1 1 11.6 4" {...stroke} strokeWidth="1.6" />
        <path d="M12.2 1.4v3.2H9" {...stroke} strokeWidth="1.6" />
      </>,
      style,
    ),
  pageFormat: ({ s = 14, style }: G) =>
    sv(
      s,
      "0 0 18 16",
      <>
        <rect x="1.5" y="2" width="15" height="12" rx="2.4" {...stroke} strokeWidth="1.5" />
        <path d="M5 6h8M5 9.5h5" {...stroke} strokeWidth="1.5" />
      </>,
      style,
    ),
  minimize: ({ s = 14, style }: G) => sv(s, "0 0 16 16", <path d="M3.5 6l4.5 4.5L12.5 6" {...stroke} strokeWidth="1.8" />, style),
  pause: ({ s = 14, style }: G) =>
    sv(
      s,
      "0 0 16 16",
      <>
        <rect x="3.5" y="2.5" width="3" height="11" rx="1" />
        <rect x="9.5" y="2.5" width="3" height="11" rx="1" />
      </>,
      style,
    ),
  expand: ({ s = 13, style }: G) => sv(s, "0 0 16 16", <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9" {...stroke} strokeWidth="1.6" />, style),
  waveform: ({ s = 14, style }: G) => sv(s, "0 0 16 16", <path d="M2 7v2M5 4.5v7M8 2v12M11 5v6M14 6.5v3" {...stroke} strokeWidth="1.6" />, style),
};

/* The default iOS contact picture for a number with no contact. */
export function NoContact({ s, dark }: { s: number; dark?: boolean }) {
  return (
    <span className="iph-av" data-dark={dark ? "true" : undefined} style={{ width: s, height: s }} aria-hidden="true">
      <svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24" fill="#fff">
        <circle cx="12" cy="8.2" r="4.6" />
        <path d="M3.2 21.5c.9-4.6 4.4-7.2 8.8-7.2s7.9 2.6 8.8 7.2z" />
      </svg>
    </span>
  );
}

export function Monogram({ text, s, dark }: { text: string; s: number; dark?: boolean }) {
  if (!text) return <NoContact s={s} dark={dark} />;
  return (
    <span className="iph-av" data-dark={dark ? "true" : undefined} style={{ width: s, height: s, fontSize: Math.round(s * 0.42) }} aria-hidden="true">
      {text}
    </span>
  );
}
