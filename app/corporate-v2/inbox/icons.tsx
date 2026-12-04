/* Icons for the inbox showpiece. Line icons are Microsoft's own Fluent
 * System Icons (fluent.ts). App icons are the official marks, served from
 * public/corporate-v2/inbox: Outlook and Teams (the 2025 refresh), Edge,
 * Messages. The Windows logo is the four-pane mark, drawn from its
 * published geometry. */

import type { CSSProperties } from "react";
import { FL } from "./fluent";

export function Fl({ n, s = 20, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  const icon = FL[n];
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

const SRC = {
  outlook: "/corporate-v2/inbox/outlook.svg",
  teams: "/corporate-v2/inbox/teams.svg",
  edge: "/corporate-v2/inbox/edge.svg",
  messages: "/corporate-v2/inbox/messages.svg",
};

export function AppIcon({ app, s = 24 }: { app: keyof typeof SRC; s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={SRC[app]} width={s} height={s} alt="" draggable={false} style={{ width: s, height: s, objectFit: "contain", display: "block" }} />;
}

export function Emoji({ name, s = 20 }: { name: "thumbs_up_flat_default" | "red_heart_flat" | "grinning_squinting_face_flat" | "face_with_open_mouth_flat"; s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/corporate-v2/inbox/${name}.svg`} width={s} height={s} alt="" draggable={false} style={{ display: "block" }} />;
}

/** The Windows 11 Start button mark: four panes with Windows 11's own blue
 * gradient. */
export function WindowsLogo({ s = 24 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="ibw-start" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1A9AF3" />
          <stop offset="1" stopColor="#0064D2" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="9.6" height="9.6" rx=".6" fill="url(#ibw-start)" />
      <rect x="12.4" y="2" width="9.6" height="9.6" rx=".6" fill="url(#ibw-start)" />
      <rect x="2" y="12.4" width="9.6" height="9.6" rx=".6" fill="url(#ibw-start)" />
      <rect x="12.4" y="12.4" width="9.6" height="9.6" rx=".6" fill="url(#ibw-start)" />
    </svg>
  );
}

/** File Explorer's yellow folder with the blue band. */
export function ExplorerIcon({ s = 24 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 48 48" aria-hidden="true">
      <path d="M4 10.5C4 9.1 5.1 8 6.5 8h11.3c.8 0 1.5.3 2 .9l2.6 2.8c.5.5 1.1.8 1.8.8H41.5c1.4 0 2.5 1.1 2.5 2.5V37.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#F2A71B" />
      <path d="M4 17.5C4 16.1 5.1 15 6.5 15h35c1.4 0 2.5 1.1 2.5 2.5v20c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#FFD04D" />
      <path d="M4 30h40v7.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#1A7FD9" />
    </svg>
  );
}

/** A Word document icon, as Teams and Outlook draw a .docx file. */
export function WordFile({ s = 32 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 3h13l7 7v17a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#fff" stroke="#c8c8c8" />
      <path d="M22 3v5.5a1.5 1.5 0 0 0 1.5 1.5H29" fill="#f3f3f3" stroke="#c8c8c8" />
      <path d="M12 15h12M12 18.5h12M12 22h9" stroke="#9fb6d8" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="2" y="12" width="13" height="13" rx="2" fill="#185ABD" />
      <path d="M4.6 15.2l1.4 6.6 1.6-4.9 1.6 4.9 1.4-6.6" fill="none" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

/** A PDF file icon in Microsoft's file-type style. */
export function PdfFile({ s = 32 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 3h13l7 7v17a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#fff" stroke="#c8c8c8" />
      <path d="M22 3v5.5a1.5 1.5 0 0 0 1.5 1.5H29" fill="#f3f3f3" stroke="#c8c8c8" />
      <rect x="2" y="13" width="16" height="11" rx="2" fill="#D13438" />
      <text x="10" y="21" textAnchor="middle" fontSize="6.6" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">PDF</text>
    </svg>
  );
}

/** Windows 11's default "Bloom" wallpaper, light theme, drawn as a soft
 * bloom of petals (our own drawing of the look, not the Microsoft file). */
export function Wallpaper() {
  const petals = [
    { r: -62, s: 1.0, o: 0.9 },
    { r: -30, s: 1.12, o: 0.95 },
    { r: 0, s: 1.18, o: 1 },
    { r: 30, s: 1.12, o: 0.95 },
    { r: 62, s: 1.0, o: 0.9 },
    { r: 95, s: 0.86, o: 0.8 },
    { r: -95, s: 0.86, o: 0.8 },
  ];
  return (
    <svg className="ibw-wallpaper" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="ibw-bg" cx="50%" cy="60%" r="75%">
          <stop offset="0" stopColor="#e3eef8" />
          <stop offset=".55" stopColor="#c3d9ee" />
          <stop offset="1" stopColor="#9cbbe0" />
        </radialGradient>
        <linearGradient id="ibw-pet" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#0a3fbf" />
          <stop offset=".45" stopColor="#1f6fe6" />
          <stop offset="1" stopColor="#7cc0ff" />
        </linearGradient>
        <linearGradient id="ibw-pet2" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#0b2f9a" />
          <stop offset=".6" stopColor="#2a7ff0" />
          <stop offset="1" stopColor="#a9d6ff" />
        </linearGradient>
        <filter id="ibw-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.2" />
        </filter>
        <filter id="ibw-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="40" />
        </filter>
      </defs>
      <rect width="1280" height="720" fill="url(#ibw-bg)" />
      <ellipse cx="640" cy="560" rx="360" ry="200" fill="#2f7cf0" opacity=".35" filter="url(#ibw-glow)" />
      <g transform="translate(640 640)" filter="url(#ibw-soft)">
        {petals.map((p, i) => (
          <path
            key={i}
            d="M0 0 C -120 -110 -150 -300 0 -430 C 150 -300 120 -110 0 0 Z"
            fill={i % 2 ? "url(#ibw-pet2)" : "url(#ibw-pet)"}
            opacity={p.o}
            stroke="#cfe6ff"
            strokeOpacity=".35"
            strokeWidth="1.5"
            transform={`rotate(${p.r}) scale(${p.s})`}
          />
        ))}
        <path d="M0 0 C -70 -80 -90 -220 0 -330 C 90 -220 70 -80 0 0 Z" fill="#9fd0ff" opacity=".35" transform="rotate(-8)" />
      </g>
    </svg>
  );
}

/* Windows 11 caption buttons (Segoe Fluent Icons geometry, 10px). */
export const Caption = {
  min: () => (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M0 5h10" stroke="currentColor" strokeWidth="1" />
    </svg>
  ),
  restore: () => (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <rect x=".5" y="2.5" width="7" height="7" rx="1.3" fill="none" stroke="currentColor" strokeWidth="1" />
      <path d="M2.5 2.5V1.8A1.3 1.3 0 0 1 3.8.5h4.4A1.3 1.3 0 0 1 9.5 1.8v4.4a1.3 1.3 0 0 1-1.3 1.3h-.7" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  ),
  close: () => (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path d="M.5.5l9 9M9.5.5l-9 9" stroke="currentColor" strokeWidth="1" />
    </svg>
  ),
};
