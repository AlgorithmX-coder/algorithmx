"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ToolGlyph } from "./types";

/* Small shared pieces of the v2 shell. Styling lives in dr2.css under the
 * .dr2 prefix; state is carried in data-* attributes. */

export function Btn({ children, onClick, tone = "primary", disabled, size, type = "button", ...rest }: { children: ReactNode; onClick?: () => void; tone?: "primary" | "ghost" | "quiet" | "good"; disabled?: boolean; size?: "lg"; type?: "button" | "submit"; "aria-label"?: string }) {
  return (
    <button type={type} className="dr2-btn" data-tone={tone} data-size={size} disabled={disabled} onClick={onClick} {...rest}>
      {children}
    </button>
  );
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="dr2-eyebrow">{children}</div>;
}

/** "Ctrl + C" drawn as key-caps; anything that is not a key reads as plain words. */
export function KeyCaps({ code }: { code: string }) {
  const parts = code.split(" + ");
  if (parts.length === 1 && code.length > 14) return <span className="dr2-action">{code}</span>;
  return (
    <span className="dr2-keys">
      {parts.map((p, i) => (
        <span key={i} className="dr2-keys-item">
          {i > 0 && <span className="dr2-keys-plus" aria-hidden>+</span>}
          <kbd className="dr2-kbd">{p}</kbd>
        </span>
      ))}
    </span>
  );
}

export function Tick({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="dr2-ico">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M5.5 10.4 L8.6 13.3 L14.6 6.9" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Cross({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden className="dr2-ico">
      <circle cx="10" cy="10" r="10" fill="currentColor" />
      <path d="M6.5 6.5 L13.5 13.5 M13.5 6.5 L6.5 13.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Arrow({ dir = "right" }: { dir?: "right" | "left" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="dr2-ico" style={{ transform: dir === "left" ? "scaleX(-1)" : undefined }}>
      <path d="M2 8 H13 M9 4 L13 8 L9 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Generic, topic-fitting glyphs for the tools showcase. No real logo artwork:
 *  the four-squares Start glyph is drawn in ONE flat colour, as the spec allows. */
export function ToolIcon({ glyph, color }: { glyph: ToolGlyph; color: string }) {
  const s = { display: "block" } as const;
  switch (glyph) {
    case "windows":
      return (
        <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden style={s}>
          <rect x="3" y="3" width="13" height="13" rx="1.5" fill={color} />
          <rect x="18" y="3" width="13" height="13" rx="1.5" fill={color} />
          <rect x="3" y="18" width="13" height="13" rx="1.5" fill={color} />
          <rect x="18" y="18" width="13" height="13" rx="1.5" fill={color} />
        </svg>
      );
    case "folder":
      return (
        <svg width="36" height="32" viewBox="0 0 36 32" aria-hidden style={s}>
          <path d="M2 6 C2 4.3 3.3 3 5 3 H13 L16.5 6.5 H31 C32.7 6.5 34 7.8 34 9.5 V26 C34 27.7 32.7 29 31 29 H5 C3.3 29 2 27.7 2 26 Z" fill={color} />
          <path d="M2 11 H34 V26 C34 27.7 32.7 29 31 29 H5 C3.3 29 2 27.7 2 26 Z" fill="#fff" opacity="0.28" />
        </svg>
      );
    case "notepad":
      return (
        <svg width="30" height="34" viewBox="0 0 30 34" aria-hidden style={s}>
          <rect x="3" y="4" width="24" height="28" rx="3" fill={color} />
          <rect x="7" y="2" width="3" height="6" rx="1.5" fill="#fff" stroke={color} strokeWidth="1.2" />
          <rect x="13.5" y="2" width="3" height="6" rx="1.5" fill="#fff" stroke={color} strokeWidth="1.2" />
          <rect x="20" y="2" width="3" height="6" rx="1.5" fill="#fff" stroke={color} strokeWidth="1.2" />
          <rect x="8" y="13" width="14" height="2.2" rx="1.1" fill="#fff" />
          <rect x="8" y="18.5" width="14" height="2.2" rx="1.1" fill="#fff" />
          <rect x="8" y="24" width="9" height="2.2" rx="1.1" fill="#fff" />
        </svg>
      );
    case "keyboard":
      return (
        <svg width="40" height="28" viewBox="0 0 40 28" aria-hidden style={s}>
          <rect x="1.5" y="3" width="37" height="22" rx="4" fill="none" stroke={color} strokeWidth="2" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`a${i}`} x={6 + i * 5} y="8" width="3" height="3" rx="0.8" fill={color} />
          ))}
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={`b${i}`} x={6 + i * 5} y="13" width="3" height="3" rx="0.8" fill={color} />
          ))}
          <rect x="11" y="18.5" width="18" height="3" rx="1" fill={color} />
        </svg>
      );
    case "mouse":
      return (
        <svg width="26" height="36" viewBox="0 0 26 36" aria-hidden style={s}>
          <rect x="2" y="2" width="22" height="32" rx="11" fill="none" stroke={color} strokeWidth="2" />
          <path d="M13 2 V14 M2 14 H24" stroke={color} strokeWidth="2" />
          <rect x="11" y="6" width="4" height="6" rx="2" fill={color} />
        </svg>
      );
    case "mail":
      return (
        <svg width="38" height="30" viewBox="0 0 38 30" aria-hidden style={s}>
          <rect x="2" y="3" width="34" height="24" rx="3.5" fill={color} />
          <path d="M4 6 L19 17 L34 6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );
    case "doc":
      /* a sheet of paper with lines of print, a corner folded */
      return (
        <svg width="30" height="36" viewBox="0 0 30 36" aria-hidden style={s}>
          <path d="M3 2 H20 L27 9 V34 H3 Z" fill="#fff" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M20 2 V9 H27" fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          <path d="M8 15 H22 M8 20 H22 M8 25 H17" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "sheet":
      /* a generic grid of cells with a heading row: never the real Excel logo */
      return (
        <svg width="36" height="32" viewBox="0 0 36 32" aria-hidden style={s}>
          <rect x="2" y="2" width="32" height="28" rx="3.5" fill="#fff" stroke={color} strokeWidth="2" />
          <path d="M2 9.5 H34" stroke={color} strokeWidth="7" />
          <path d="M2 16.5 H34 M2 23.5 H34 M12.5 6 V30 M23.5 6 V30" stroke={color} strokeWidth="1.6" />
        </svg>
      );
    default:
      return (
        <svg width="34" height="30" viewBox="0 0 34 30" aria-hidden style={s}>
          <rect x="2" y="2" width="30" height="26" rx="4" fill="none" stroke={color} strokeWidth="2" />
          <path d="M2 9 H32" stroke={color} strokeWidth="2" />
        </svg>
      );
  }
}

/** Shuffle once, on the client, after mount (no server/client mismatch). */
export function useShuffled<T>(items: T[], enabled = true): T[] {
  const [arr, setArr] = useState(items);
  useEffect(() => {
    if (!enabled) return;
    setArr((prev) => {
      const a = [...prev];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      /* never hand back the right order for an order puzzle */
      if (a.length > 1 && a.every((x, i) => x === prev[i])) [a[0], a[1]] = [a[1], a[0]];
      return a;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return arr;
}
