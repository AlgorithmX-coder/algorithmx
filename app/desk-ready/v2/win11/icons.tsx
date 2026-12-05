/* Fluent-style icons for the Windows 11 simulator, drawn from scratch as
 * inline SVG. No Microsoft artwork is copied: these are generic glyphs in the
 * familiar colours (yellow folders, a blue notepad, four flat squares). */

import type { ReactElement } from "react";
import { extOf } from "./fs";

type P = { size?: number; className?: string };

const svg = (size: number, vb: string, children: ReactElement | ReactElement[], className?: string) => (
  <svg width={size} height={size} viewBox={vb} className={className} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/* ---------- app icons ---------- */

export const StartGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 24 24", [
    <defs key="d">
      <linearGradient id="w11sg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0A8BF0" />
        <stop offset="1" stopColor="#0064D2" />
      </linearGradient>
    </defs>,
    <rect key="a" x="2" y="2" width="9.5" height="9.5" rx="1" fill="url(#w11sg)" />,
    <rect key="b" x="12.5" y="2" width="9.5" height="9.5" rx="1" fill="url(#w11sg)" />,
    <rect key="c" x="2" y="12.5" width="9.5" height="9.5" rx="1" fill="url(#w11sg)" />,
    <rect key="e" x="12.5" y="12.5" width="9.5" height="9.5" rx="1" fill="url(#w11sg)" />,
  ]);

export const FolderGlyph = ({ size = 24, open = false }: P & { open?: boolean }) =>
  svg(size, "0 0 48 48", [
    <defs key="d">
      <linearGradient id="w11fb" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFCB45" />
        <stop offset="1" stopColor="#F3A81B" />
      </linearGradient>
      <linearGradient id="w11ff" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#FFE58A" />
        <stop offset="1" stopColor="#FFC83A" />
      </linearGradient>
    </defs>,
    <path key="b" d="M4 10.5C4 9.1 5.1 8 6.5 8h11.3c.8 0 1.5.3 2 .9l2.6 2.8c.5.5 1.1.8 1.8.8H41.5c1.4 0 2.5 1.1 2.5 2.5V37.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="url(#w11fb)" />,
    <path key="f" d={open ? "M2.6 19.5c-.2-1.3.8-2.5 2.1-2.5h38.6c1.3 0 2.3 1.2 2.1 2.5l-2.6 18.2c-.2 1.3-1.3 2.3-2.6 2.3H7.8c-1.3 0-2.4-1-2.6-2.3z" : "M4 17.5C4 16.1 5.1 15 6.5 15h35c1.4 0 2.5 1.1 2.5 2.5v20c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z"} fill="url(#w11ff)" />,
  ]);

export const ExplorerGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <path key="b" d="M4 10.5C4 9.1 5.1 8 6.5 8h11.3c.8 0 1.5.3 2 .9l2.6 2.8c.5.5 1.1.8 1.8.8H41.5c1.4 0 2.5 1.1 2.5 2.5V37.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#F2A71B" />,
    <path key="f" d="M4 17.5C4 16.1 5.1 15 6.5 15h35c1.4 0 2.5 1.1 2.5 2.5v20c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#FFD04D" />,
    <path key="s" d="M4 30h40v7.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#1A7FD9" />,
  ]);

export const NotepadGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <rect key="p" x="9" y="7" width="30" height="36" rx="3.5" fill="#E9F2FC" stroke="#2C7BD3" strokeWidth="1.6" />,
    <rect key="h" x="9" y="7" width="30" height="8" rx="3.5" fill="#2F86E0" />,
    <rect key="h2" x="9" y="11" width="30" height="4" fill="#2F86E0" />,
    <path key="l" d="M15 22h18M15 27.5h18M15 33h12" stroke="#5B8EC4" strokeWidth="1.8" strokeLinecap="round" />,
    <circle key="r1" cx="16" cy="7" r="2.2" fill="#fff" stroke="#1F5FA8" strokeWidth="1.3" />,
    <circle key="r2" cx="24" cy="7" r="2.2" fill="#fff" stroke="#1F5FA8" strokeWidth="1.3" />,
    <circle key="r3" cx="32" cy="7" r="2.2" fill="#fff" stroke="#1F5FA8" strokeWidth="1.3" />,
  ]);

/** A generic browser glyph: a blue-green wave ring, not any real logo. */
export const BrowserGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <defs key="d">
      <linearGradient id="w11br" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#36C6A8" />
        <stop offset=".55" stopColor="#1C8EE6" />
        <stop offset="1" stopColor="#1559C5" />
      </linearGradient>
    </defs>,
    <circle key="c" cx="24" cy="24" r="19" fill="url(#w11br)" />,
    <path key="w" d="M9 27c5-9 15-11 22-6 3 2 5 6 3 9-2 3-7 3-10 1" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".95" />,
    <circle key="g" cx="24" cy="24" r="19" fill="none" stroke="#0E4FA8" strokeOpacity=".25" />,
  ]);

/** The practice Copilot mark: a white four-point sparkle on a teal-to-violet
 * disc. A neutral stand-in, not the real app's artwork. */
export const CopilotGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <defs key="d">
      <linearGradient id="w11cp" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2BB8C9" />
        <stop offset=".5" stopColor="#4C6FE0" />
        <stop offset="1" stopColor="#9A4FD6" />
      </linearGradient>
    </defs>,
    <circle key="c" cx="24" cy="24" r="19" fill="url(#w11cp)" />,
    <path key="s" d="M24 11c1.2 7.4 5.6 11.8 13 13-7.4 1.2-11.8 5.6-13 13-1.2-7.4-5.6-11.8-13-13 7.4-1.2 11.8-5.6 13-13z" fill="#fff" />,
  ]);

const tile = (size: number, bg: string, inner: ReactElement | ReactElement[], fg2?: string) =>
  svg(size, "0 0 48 48", [<rect key="bg" x="5" y="5" width="38" height="38" rx="8" fill={bg} />, ...(Array.isArray(inner) ? inner : [inner]), ...(fg2 ? [] : [])]);

const docTile = (size: number, colour: string, dark: string) =>
  svg(size, "0 0 48 48", [
    <path key="p" d="M14 5h15l11 11v25a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" fill="#fff" stroke={dark} strokeOpacity=".35" />,
    <path key="f" d="M29 5v9a2 2 0 0 0 2 2h9" fill={colour} fillOpacity=".25" stroke={dark} strokeOpacity=".35" />,
    <rect key="b" x="6" y="19" width="20" height="18" rx="2.5" fill={colour} />,
    <path key="l" d="M11 24h10M11 28h10M11 32h7" stroke="#fff" strokeWidth="2" strokeLinecap="round" />,
  ]);

export const AppGlyph = ({ app, size = 24 }: P & { app: string }): ReactElement => {
  switch (app) {
    case "explorer":
      return <ExplorerGlyph size={size} />;
    case "notepad":
      return <NotepadGlyph size={size} />;
    case "browser":
    case "edge":
      return <BrowserGlyph size={size} />;
    case "copilot":
      return <CopilotGlyph size={size} />;
    case "word":
      return docTile(size, "#1B5EBE", "#123E80");
    case "excel":
      return docTile(size, "#17804A", "#0F5A33");
    case "powerpoint":
      return docTile(size, "#C9462C", "#8A2E1C");
    case "outlook":
      return <OutlookMark size={size} />;
    case "store":
      return svg(size, "0 0 48 48", [
        <path key="h" d="M17 15v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#3A3A3A" strokeWidth="2.4" />,
        <rect key="b" x="7" y="14" width="34" height="28" rx="4" fill="#2B2B2B" />,
        <path key="1" d="M16 27h16l-2 9H18z" fill="#3AA0F2" />,
        <path key="2" d="M19 24h10" stroke="#3AA0F2" strokeWidth="2" strokeLinecap="round" />,
      ]);
    case "settings":
      return svg(size, "0 0 48 48", [
        <circle key="o" cx="24" cy="24" r="15" fill="#6E7884" />,
        <circle key="i" cx="24" cy="24" r="10" fill="#D4D9DF" />,
        <circle key="c" cx="24" cy="24" r="5" fill="#6E7884" />,
        ...[0, 45, 90, 135, 180, 225, 270, 315].map((r) => <rect key={`t${r}`} x="21" y="5" width="6" height="7" rx="1.5" fill="#6E7884" transform={`rotate(${r} 24 24)`} />),
      ]);
    case "photos":
      return tile(size, "#1A86D9", [
        <circle key="s" cx="31" cy="16" r="4" fill="#FFE07A" />,
        <path key="m" d="M5 35l12-13 9 9 5-5 12 12v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#7BD3FF" />,
      ]);
    case "calculator":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="10" y="5" width="28" height="38" rx="4" fill="#4B4F57" />,
        <rect key="s" x="14" y="9" width="20" height="8" rx="1.5" fill="#C9E3F5" />,
        ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`k${r}${c}`} x={14 + c * 7} y={21 + r * 7} width="5.5" height="5" rx="1" fill={c === 2 && r === 2 ? "#1A7FD9" : "#9AA0A8"} />)),
      ]);
    case "clock":
      return svg(size, "0 0 48 48", [
        <circle key="o" cx="24" cy="25" r="17" fill="#2F2F2F" />,
        <circle key="i" cx="24" cy="25" r="14" fill="#fff" />,
        <path key="h" d="M24 25V15M24 25l7 4" stroke="#1A7FD9" strokeWidth="2.6" strokeLinecap="round" />,
      ]);
    case "paint":
      return svg(size, "0 0 48 48", [
        <path key="p" d="M24 6C13 6 5 14 5 23c0 8 6 12 11 12 3 0 4 2 4 4 0 2 2 3 4 3 11 0 19-8 19-18S35 6 24 6z" fill="#F4E7D4" stroke="#B9895B" />,
        <circle key="1" cx="15" cy="20" r="3.4" fill="#E84A3B" />,
        <circle key="2" cx="22" cy="13" r="3.4" fill="#F7B500" />,
        <circle key="3" cx="31" cy="14" r="3.4" fill="#2FA84F" />,
        <circle key="4" cx="36" cy="22" r="3.4" fill="#1A7FD9" />,
      ]);
    case "snipping":
      return svg(size, "0 0 48 48", [
        <rect key="f" x="6" y="8" width="36" height="28" rx="3" fill="#E8F1FB" stroke="#2C7BD3" strokeDasharray="4 3" strokeWidth="1.8" />,
        <circle key="a" cx="18" cy="37" r="5" fill="none" stroke="#C93B6D" strokeWidth="2.6" />,
        <circle key="b" cx="30" cy="37" r="5" fill="none" stroke="#C93B6D" strokeWidth="2.6" />,
        <path key="c" d="M21 33l12-17M27 33L15 16" stroke="#555" strokeWidth="2.4" strokeLinecap="round" />,
      ]);
    case "mail":
      return tile(size, "#1A7FD9", [<path key="e" d="M11 15h26v18H11z" fill="#fff" />, <path key="f" d="M11 15l13 10 13-10" fill="none" stroke="#1A7FD9" strokeWidth="2" />]);
    case "calendar":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="7" y="9" width="34" height="32" rx="4" fill="#fff" stroke="#9AA0A8" />,
        <rect key="h" x="7" y="9" width="34" height="9" rx="4" fill="#1A7FD9" />,
        <rect key="h2" x="7" y="14" width="34" height="4" fill="#1A7FD9" />,
        ...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((c) => <rect key={`d${r}${c}`} x={12 + c * 7} y={22 + r * 6} width="4" height="3.4" rx=".8" fill="#8FA9C6" />)),
      ]);
    case "camera":
      return tile(size, "#3D3D3D", [<circle key="l" cx="24" cy="25" r="8" fill="#1A7FD9" stroke="#fff" strokeWidth="2.4" />]);
    case "teams":
      return tile(size, "#5B5FC7", [<circle key="h" cx="24" cy="18" r="5" fill="#fff" />, <path key="b" d="M14 36c0-6 4-9 10-9s10 3 10 9z" fill="#fff" />]);
    case "todo":
      return tile(size, "#2564CF", [<path key="t" d="M15 24l6 6 12-13" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />]);
    case "weather":
      return svg(size, "0 0 48 48", [
        <circle key="s" cx="20" cy="20" r="9" fill="#FFB900" />,
        <path key="c" d="M17 38a7 7 0 0 1 1-14 9 9 0 0 1 17 2 6 6 0 0 1 0 12z" fill="#E6EEF7" stroke="#9FB3C8" />,
      ]);
    case "media":
      return tile(size, "#E8462A", [<path key="p" d="M19 15l14 9-14 9z" fill="#fff" />]);
    default:
      return tile(size, "#6B7280", [<rect key="x" x="15" y="15" width="18" height="18" rx="3" fill="#fff" />]);
  }
};

/* ---------- known folders and files ---------- */

export const KnownFolderGlyph = ({ name, size = 24 }: P & { name: string }): ReactElement => {
  const badge = (inner: ReactElement[]) =>
    svg(size, "0 0 48 48", [
      <path key="b" d="M4 10.5C4 9.1 5.1 8 6.5 8h11.3c.8 0 1.5.3 2 .9l2.6 2.8c.5.5 1.1.8 1.8.8H41.5c1.4 0 2.5 1.1 2.5 2.5V37.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#F2A71B" />,
      <path key="f" d="M4 17.5C4 16.1 5.1 15 6.5 15h35c1.4 0 2.5 1.1 2.5 2.5v20c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#FFD04D" />,
      ...inner,
    ]);
  switch (name) {
    case "Desktop":
      return svg(size, "0 0 48 48", [
        <rect key="m" x="5" y="9" width="38" height="26" rx="2.5" fill="#1F88E5" />,
        <rect key="s" x="7.5" y="11.5" width="33" height="21" rx="1" fill="#6EC1FF" />,
        <rect key="t" x="18" y="36" width="12" height="3" fill="#7A8692" />,
        <rect key="b" x="13" y="39" width="22" height="2.5" rx="1" fill="#9AA3AD" />,
      ]);
    case "Downloads":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="6" y="6" width="36" height="36" rx="5" fill="#1E9E6A" />,
        <path key="a" d="M24 13v17M16 23l8 8 8-8M15 36h18" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />,
      ]);
    case "Documents":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="6" y="8" width="36" height="33" rx="3" fill="#6C88A6" />,
        <rect key="p" x="11" y="5" width="26" height="30" rx="2" fill="#fff" stroke="#A9B8C8" />,
        <path key="l" d="M15 12h18M15 17h18M15 22h12" stroke="#8FA4BA" strokeWidth="2" strokeLinecap="round" />,
        <rect key="f" x="6" y="26" width="36" height="15" rx="3" fill="#8AA6C4" />,
      ]);
    case "Pictures":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="5" y="8" width="38" height="32" rx="4" fill="#2A8DEB" />,
        <circle key="s" cx="33" cy="17" r="4" fill="#FFE07A" />,
        <path key="m" d="M5 34l12-12 9 9 6-6 11 11v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" fill="#9EDBFF" />,
      ]);
    case "Music":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="5" y="8" width="38" height="32" rx="4" fill="#F06A3B" />,
        <path key="n" d="M21 32V15l12-3v17" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinejoin="round" />,
        <circle key="a" cx="18" cy="32" r="3.5" fill="#fff" />,
        <circle key="c" cx="30" cy="29" r="3.5" fill="#fff" />,
      ]);
    case "Videos":
      return svg(size, "0 0 48 48", [
        <rect key="b" x="5" y="8" width="38" height="32" rx="4" fill="#8A4DD8" />,
        <path key="p" d="M20 17l12 7-12 7z" fill="#fff" />,
      ]);
    case "Local Disk (C:)":
      return <DriveGlyph size={size} />;
    case "OneDrive - Northfield Supplies":
      return <CloudGlyph size={size} />;
    case "Northfield Supplies":
      return <OrgGlyph size={size} />;
    default:
      return badge([]);
  }
};

/** OneDrive's cloud, in one flat blue (not the brand artwork). */
export const CloudGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [<path key="c" d="M14 38h22.5a8.5 8.5 0 0 0 1.6-16.8A12 12 0 0 0 15.4 18 10 10 0 0 0 14 38z" fill="#0F6CBD" />, <path key="h" d="M16.5 19.5a12 12 0 0 1 21.6 1.7" fill="none" stroke="#5CA8EC" strokeWidth="2.4" strokeLinecap="round" />]);

/** A synced organisation's libraries: a building. */
export const OrgGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <rect key="a" x="8" y="8" width="20" height="33" rx="2" fill="#1F6FB2" />,
    <rect key="b" x="28" y="19" width="13" height="22" rx="2" fill="#4A9AD8" />,
    ...[13, 20].flatMap((x) => [13, 20, 27].map((y) => <rect key={`w${x}${y}`} x={x} y={y} width="4" height="4" rx=".6" fill="#CFE6FA" />)),
    <rect key="d" x="15" y="34" width="6" height="7" fill="#CFE6FA" />,
  ]);

/** OneDrive's status on a file: online-only, on this device, always kept, or going up. */
export const SyncGlyph = ({ state, size = 16 }: P & { state: "online" | "local" | "always" | "syncing" }) => {
  if (state === "online") return svg(size, "0 0 16 16", [<path key="c" d="M4.6 12.5h7.2a2.8 2.8 0 0 0 .5-5.6 4 4 0 0 0-7.4-1A3.3 3.3 0 0 0 4.6 12.5z" fill="none" stroke="#0F6CBD" strokeWidth="1.2" strokeLinejoin="round" />]);
  if (state === "syncing")
    return svg(size, "0 0 16 16", [
      <path key="a" d="M3.2 7.2A4.9 4.9 0 0 1 12 5.1M12.8 8.8A4.9 4.9 0 0 1 4 10.9" fill="none" stroke="#0F6CBD" strokeWidth="1.3" strokeLinecap="round" />,
      <path key="b" d="M12.4 2.6v2.8H9.6M3.6 13.4v-2.8h2.8" fill="none" stroke="#0F6CBD" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />,
    ]);
  if (state === "always") return svg(size, "0 0 16 16", [<circle key="o" cx="8" cy="8" r="6.2" fill="#107C10" />, <path key="t" d="M5 8.2l2 2 4-4.2" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />]);
  return svg(size, "0 0 16 16", [<circle key="o" cx="8" cy="8" r="5.8" fill="#fff" stroke="#107C10" strokeWidth="1.2" />, <path key="t" d="M5.2 8.2l1.9 1.9 3.8-4" fill="none" stroke="#107C10" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />]);
};

/** "Shared" in the Status column: two people. */
export const SharedGlyph = ({ size = 16 }: P) =>
  svg(size, "0 0 16 16", [<circle key="a" cx="6" cy="5.5" r="2.2" fill="none" stroke="#424242" strokeWidth="1.1" />, <path key="b" d="M2 13c.3-2.2 1.9-3.4 4-3.4s3.7 1.2 4 3.4" fill="none" stroke="#424242" strokeWidth="1.1" strokeLinecap="round" />, <circle key="c" cx="11" cy="6" r="1.8" fill="none" stroke="#424242" strokeWidth="1.1" />, <path key="d" d="M11 9.6c1.6 0 2.8 1 3 2.8" fill="none" stroke="#424242" strokeWidth="1.1" strokeLinecap="round" />]);

export const DriveGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <rect key="b" x="4" y="16" width="40" height="18" rx="3" fill="#C9CED6" stroke="#8D949E" />,
    <rect key="t" x="4" y="16" width="40" height="7" rx="3" fill="#E4E8ED" />,
    <circle key="l" cx="37" cy="29" r="1.8" fill="#2FA84F" />,
    <rect key="w1" x="9" y="7" width="7" height="7" fill="#0A8BF0" />,
    <rect key="w2" x="17" y="7" width="7" height="7" fill="#0A8BF0" />,
  ]);

export const ThisPcGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 48 48", [
    <rect key="m" x="5" y="8" width="38" height="26" rx="2.5" fill="#3C4B5D" />,
    <rect key="s" x="7.5" y="10.5" width="33" height="21" rx="1" fill="#5EB3F6" />,
    <rect key="t" x="20" y="35" width="8" height="4" fill="#7A8692" />,
    <rect key="b" x="14" y="39" width="20" height="2.5" rx="1" fill="#9AA3AD" />,
  ]);

export const HomeGlyph = ({ size = 16 }: P) =>
  svg(size, "0 0 20 20", [
    <path key="h" d="M3 9l7-6 7 6v8a1 1 0 0 1-1 1h-4v-5H8v5H4a1 1 0 0 1-1-1z" fill="#F7B036" stroke="#C17B0D" strokeWidth=".9" strokeLinejoin="round" />,
    <rect key="d" x="8" y="13" width="4" height="5" fill="#fff" />,
  ]);

export const GalleryGlyph = ({ size = 16 }: P) =>
  svg(size, "0 0 20 20", [
    <rect key="b" x="2" y="4" width="16" height="12" rx="2" fill="#2A8DEB" />,
    <circle key="s" cx="13.5" cy="8" r="1.8" fill="#FFE07A" />,
    <path key="m" d="M2 14l5-5 4 4 2-2 5 5v.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15.5z" fill="#9EDBFF" />,
  ]);

export const BinGlyph = ({ size = 48, full = false }: P & { full?: boolean }) =>
  svg(size, "0 0 48 48", [
    <defs key="d">
      <linearGradient id="w11bin" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#DDE8F3" stopOpacity=".95" />
        <stop offset=".5" stopColor="#FFFFFF" stopOpacity=".9" />
        <stop offset="1" stopColor="#C4D3E3" stopOpacity=".95" />
      </linearGradient>
    </defs>,
    ...(full
      ? [
          <rect key="p1" x="14" y="5" width="12" height="14" rx="1" fill="#fff" stroke="#9AA9BA" transform="rotate(-12 20 12)" />,
          <rect key="p2" x="22" y="4" width="12" height="15" rx="1" fill="#F2F6FA" stroke="#9AA9BA" transform="rotate(10 28 12)" />,
        ]
      : []),
    <path key="b" d="M9 14h30l-3.2 28.5a2 2 0 0 1-2 1.5H14.2a2 2 0 0 1-2-1.5z" fill="url(#w11bin)" stroke="#7F93A8" strokeWidth="1.2" />,
    <path key="r" d="M18 19l1 20M24 19v20M30 19l-1 20" stroke="#A7B6C6" strokeWidth="1.2" />,
    <ellipse key="t" cx="24" cy="14" rx="15" ry="2.6" fill="#EEF3F8" stroke="#7F93A8" strokeWidth="1.2" />,
  ]);

const page = (size: number, band: string, mark?: ReactElement) =>
  svg(size, "0 0 48 48", [
    <path key="p" d="M11 4h18l10 10v28a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" fill="#fff" stroke="#9AA3AD" />,
    <path key="f" d="M29 4v8a2 2 0 0 0 2 2h8" fill="#EEF1F4" stroke="#9AA3AD" />,
    ...(mark ? [mark] : []),
    ...(band ? [<rect key="b" x="9" y="36" width="30" height="0" fill={band} />] : []),
  ]);

export const FileGlyph = ({ name, size = 24 }: P & { name: string }): ReactElement => {
  const e = extOf(name);
  switch (e) {
    case "txt":
      return page(size, "", <path key="l" d="M15 20h18M15 25h18M15 30h18M15 35h11" stroke="#7B8592" strokeWidth="1.8" strokeLinecap="round" />);
    case "docx":
      return page(size, "", <g key="m"><rect x="5" y="20" width="18" height="16" rx="2.5" fill="#1B5EBE" /><path d="M9 24.5l2 7 2.4-5.5 2.4 5.5 2-7" fill="none" stroke="#fff" strokeWidth="1.4" strokeLinejoin="round" /><path d="M27 22h8M27 27h8M27 32h8" stroke="#8FA4BA" strokeWidth="1.6" strokeLinecap="round" /></g>);
    case "xlsx":
    case "csv":
      return page(size, "", <g key="m"><rect x="5" y="20" width="18" height="16" rx="2.5" fill="#17804A" /><path d="M10 24l8 8M18 24l-8 8" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" /><path d="M26 21h10v14H26zM26 28h10M31 21v14" fill="none" stroke="#7DB596" strokeWidth="1.3" /></g>);
    case "pptx":
      return page(size, "", <rect key="m" x="5" y="20" width="18" height="16" rx="2.5" fill="#C9462C" />);
    case "pdf":
      return page(size, "", <g key="m"><rect x="5" y="22" width="24" height="12" rx="2" fill="#D13438" /><text x="17" y="31" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">PDF</text></g>);
    case "jpg":
    case "jpeg":
    case "png":
      return page(size, "", <g key="m"><rect x="13" y="19" width="22" height="17" rx="1.5" fill="#2A8DEB" /><circle cx="29" cy="24" r="2.4" fill="#FFE07A" /><path d="M13 33l6-6 5 5 3-3 8 7v-.5H13z" fill="#9EDBFF" /></g>);
    case "mp3":
      return page(size, "", <g key="m"><path d="M21 34V22l10-2.5v12" fill="none" stroke="#F06A3B" strokeWidth="2.2" /><circle cx="18.5" cy="34" r="2.8" fill="#F06A3B" /><circle cx="28.5" cy="31.5" r="2.8" fill="#F06A3B" /></g>);
    case "mp4":
      return page(size, "", <g key="m"><rect x="13" y="20" width="22" height="16" rx="2" fill="#8A4DD8" /><path d="M21 24l7 4-7 4z" fill="#fff" /></g>);
    case "zip":
      return svg(size, "0 0 48 48", [
        <path key="b" d="M4 10.5C4 9.1 5.1 8 6.5 8h11.3c.8 0 1.5.3 2 .9l2.6 2.8c.5.5 1.1.8 1.8.8H41.5c1.4 0 2.5 1.1 2.5 2.5V37.5c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#F2A71B" />,
        <path key="f" d="M4 17.5C4 16.1 5.1 15 6.5 15h35c1.4 0 2.5 1.1 2.5 2.5v20c0 1.4-1.1 2.5-2.5 2.5h-35C5.1 40 4 38.9 4 37.5z" fill="#FFD04D" />,
        <path key="z" d="M24 15v25" stroke="#5B5B5B" strokeWidth="3" strokeDasharray="2 2" />,
      ]);
    default:
      return page(size, "");
  }
};

/* ---------- small line icons (Fluent System style, 16-20px) ---------- */

const line = (d: string | string[], size = 16, opts: { fill?: string; stroke?: string; sw?: number; vb?: string } = {}) =>
  svg(
    size,
    opts.vb ?? "0 0 20 20",
    (Array.isArray(d) ? d : [d]).map((p, i) => (
      <path key={i} d={p} fill={opts.fill ?? "none"} stroke={opts.stroke ?? "currentColor"} strokeWidth={opts.sw ?? 1.2} strokeLinecap="round" strokeLinejoin="round" />
    )),
  );

export const Ico = {
  back: (s = 16) => line("M16 10H4M9 5l-5 5 5 5", s),
  forward: (s = 16) => line("M4 10h12M11 5l5 5-5 5", s),
  up: (s = 16) => line("M10 16V4M5 9l5-5 5 5", s),
  refresh: (s = 16) => line(["M15.5 10a5.5 5.5 0 1 1-1.6-3.9", "M14.5 3v3.5H11"], s),
  chevronRight: (s = 12) => line("M7.5 4.5L13 10l-5.5 5.5", s),
  chevronDown: (s = 12) => line("M4.5 7.5L10 13l5.5-5.5", s),
  chevronUp: (s = 12) => line("M4.5 12.5L10 7l5.5 5.5", s),
  search: (s = 16) => line(["M12.5 12.5L17 17", "M8.5 14a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z"], s),
  plus: (s = 16) => line(["M10 4v12M4 10h12"], s),
  newItem: (s = 16) =>
    svg(s, "0 0 20 20", [
      <circle key="c" cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.2" />,
      <path key="p" d="M10 6.5v7M6.5 10h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />,
    ]),
  cut: (s = 16) => line(["M7 13.5L14.5 3", "M13 13.5L5.5 3", "M5.5 17.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M14.5 17.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"], s),
  copy: (s = 16) => line(["M7 6.5V4.5A1.5 1.5 0 0 1 8.5 3h7A1.5 1.5 0 0 1 17 4.5v9a1.5 1.5 0 0 1-1.5 1.5H13", "M4.5 6.5h7A1.5 1.5 0 0 1 13 8v8.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 16.5V8a1.5 1.5 0 0 1 1.5-1.5z"], s),
  paste: (s = 16) => line(["M7 4H5.5A1.5 1.5 0 0 0 4 5.5v11A1.5 1.5 0 0 0 5.5 18h9a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 14.5 4H13", "M7.5 2.5h5a.5.5 0 0 1 .5.5v1.5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5z", "M8 10h6M8 13h4"], s),
  rename: (s = 16) => line(["M3.5 6h9A1.5 1.5 0 0 1 14 7.5v5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 2 12.5v-5A1.5 1.5 0 0 1 3.5 6z", "M16.5 3.5v13M15 3.5h3M15 16.5h3", "M5 12l1.8-4.5L8.6 12M5.6 10.6h2.4"], s),
  share: (s = 16) => line(["M13 3l4 4-4 4", "M17 7h-5.5A5.5 5.5 0 0 0 6 12.5V13", "M14 13.5V16a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 3 16V8a1.5 1.5 0 0 1 1.5-1.5H6"], s),
  delete: (s = 16) => line(["M3.5 5.5h13", "M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5", "M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5", "M8.5 8.5v6M11.5 8.5v6"], s),
  sort: (s = 16) => line(["M6 3.5v13M3 13.5l3 3 3-3", "M14 16.5v-13M11 6.5l3-3 3 3"], s),
  view: (s = 16) => line(["M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h14"], s),
  more: (s = 16) =>
    svg(s, "0 0 20 20", [<circle key="a" cx="4.5" cy="10" r="1.3" fill="currentColor" />, <circle key="b" cx="10" cy="10" r="1.3" fill="currentColor" />, <circle key="c" cx="15.5" cy="10" r="1.3" fill="currentColor" />]),
  details: (s = 16) => line(["M4 3.5h12A1.5 1.5 0 0 1 17.5 5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 15V5A1.5 1.5 0 0 1 4 3.5z", "M12.5 3.5v13"], s),
  pin: (s = 12) => line(["M12.5 2.5l5 5-3 1-3.5 3.5.5 3.5-1.5 1.5L4.5 11.5 6 10l3.5.5L13 7z", "M7 13l-4.5 4.5"], s),
  open: (s = 16) => line(["M11 3.5h5.5V9", "M16.5 3.5L9 11", "M14.5 12v3.5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5H8"], s),
  openWith: (s = 16) => line(["M3 4h6v6H3z", "M11 5h6M11 8h4", "M3 13h6M3 16h4", "M14 11v6M11 14l3 3 3-3"], s),
  properties: (s = 16) => line(["M13.5 3a3.5 3.5 0 0 0-3.3 4.6L3.6 14.2a1.5 1.5 0 0 0 2.2 2.2l6.6-6.6A3.5 3.5 0 0 0 17 6.5l-2.3 2.3-2.6-.9-.9-2.6L13.5 3z"], s),
  copyPath: (s = 16) => line(["M3.5 4.5h13A1.5 1.5 0 0 1 18 6v8a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14V6a1.5 1.5 0 0 1 1.5-1.5z", "M6 13l3-6M9 13l3-6", "M14 12.5h.01M16 12.5h.01"], s),
  zip: (s = 16) => line(["M5 2.5h7l4 4v11H5z", "M9 2.5v2M9 6v2M9 9.5v2", "M8 13h2v2.5H8z"], s),
  moreOptions: (s = 16) => line(["M4 3.5h12A1.5 1.5 0 0 1 17.5 5v10a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 15V5A1.5 1.5 0 0 1 4 3.5z", "M11 7.5h3.5V11", "M14.5 7.5L9 13"], s),
  undo: (s = 16) => line(["M4 8h8.5a4.5 4.5 0 0 1 0 9H9", "M7.5 4.5L4 8l3.5 3.5"], s),
  restoreItem: (s = 16) => line(["M3 10a7 7 0 1 0 2-5", "M3 3.5v4h4", "M10 6.5V10l2.5 2"], s),
  emptyBin: (s = 16) => line(["M3.5 5.5h13", "M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5", "M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5"], s),
  check: (s = 16) => line("M4 10.5l4 4 8-9", s),
  view2: (s = 16) => line(["M3 3.5h5v5H3zM12 3.5h5v5h-5zM3 11.5h5v5H3zM12 11.5h5v5h-5z"], s),
  sortBy: (s = 16) => line(["M6 3.5v13M3 13.5l3 3 3-3", "M11 5h6M11 9h5M11 13h4"], s),
  groupBy: (s = 16) => line(["M3 4h14M3 8h9M3 12h14M3 16h9"], s),
  refreshMenu: (s = 16) => line(["M15.5 10a5.5 5.5 0 1 1-1.6-3.9", "M14.5 3v3.5H11"], s),
  display: (s = 16) => line(["M3 4h14v9H3z", "M8 16.5h4M10 13v3.5"], s),
  personalise: (s = 16) => line(["M10 3a7 7 0 1 0 0 14c1 0 1.5-.7 1.5-1.5 0-1.2-1-1.5-1-2.5S11.3 11.5 12.5 11.5H14A3 3 0 0 0 17 8.5C17 5.5 14 3 10 3z", "M6.5 9.5h.01M8.5 6.5h.01M12 6.5h.01"], s),
  folderLine: (s = 16) => line(["M2.5 5.5A1.5 1.5 0 0 1 4 4h3.5l2 2H16a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z"], s),
  textDoc: (s = 16) => line(["M5 2.5h7l4 4v11H5z", "M12 2.5v4h4", "M7.5 10h6M7.5 13h6"], s),
  help: (s = 16) => line(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M8 8a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5", "M10 14h.01"], s),
  wifi: (s = 16) => line(["M2.5 8a11 11 0 0 1 15 0", "M5 10.8a7.2 7.2 0 0 1 10 0", "M7.5 13.5a3.5 3.5 0 0 1 5 0", "M10 16.2h.01"], s, { sw: 1.4 }),
  volume: (s = 16) => line(["M3 7.5h3l4-3.5v12l-4-3.5H3z", "M13 7.5a3.5 3.5 0 0 1 0 5", "M15 5a7 7 0 0 1 0 10"], s, { sw: 1.3 }),
  muted: (s = 16) => line(["M3 7.5h3l4-3.5v12l-4-3.5H3z", "M13 8l4 4M17 8l-4 4"], s, { sw: 1.3 }),
  battery: (s = 16) =>
    svg(s, "0 0 20 20", [
      <rect key="b" x="1.5" y="6" width="15" height="8" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />,
      <rect key="f" x="3.2" y="7.7" width="9" height="4.6" rx=".8" fill="currentColor" />,
      <path key="n" d="M18 8.5v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />,
    ]),
  bell: (s = 16) => line(["M10 2.5a5 5 0 0 0-5 5v3.5L3.5 14h13L15 11V7.5a5 5 0 0 0-5-5z", "M8 16a2 2 0 0 0 4 0"], s),
  power: (s = 16) => line(["M10 2.5V10", "M6 4.8a6.5 6.5 0 1 0 8 0"], s, { sw: 1.3 }),
  lock: (s = 16) => line(["M5.5 9h9A1.5 1.5 0 0 1 16 10.5v5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-5A1.5 1.5 0 0 1 5.5 9z", "M7 9V6.5a3 3 0 0 1 6 0V9"], s),
  sleep: (s = 16) => line("M15.5 12.5A6.5 6.5 0 0 1 7.5 4.5a6.5 6.5 0 1 0 8 8z", s),
  restart: (s = 16) => line(["M16 10a6 6 0 1 1-1.8-4.3", "M15 3v3.5h-3.5"], s, { sw: 1.3 }),
  signIn: (s = 16) => line(["M8 6.5V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 8 15v-1.5", "M3 10h9M9.5 7.5L12 10l-2.5 2.5"], s),
  settingsLine: (s = 16) => line(["M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M8.6 2.6l-.4 1.8-1.6.9-1.8-.6-1.4 2.4 1.4 1.3v1.8l-1.4 1.3 1.4 2.4 1.8-.6 1.6.9.4 1.8h2.8l.4-1.8 1.6-.9 1.8.6 1.4-2.4-1.4-1.3V9.1l1.4-1.3-1.4-2.4-1.8.6-1.6-.9-.4-1.8z"], s),
  bluetooth: (s = 16) => line("M6 6.5l8 7-4 3.5v-14l4 3.5-8 7", s),
  airplane: (s = 16) => line("M17 9.5L11 7V3.5a1 1 0 0 0-2 0V7L3 9.5v1.5l6-1.5V14l-2 1.5v1l3-.8 3 .8v-1L11 14v-4.5l6 1.5z", s),
  leaf: (s = 16) => line(["M4 16C4 9 8 4 16 4c0 8-5 12-12 12z", "M4 16l6-6"], s),
  accessibility: (s = 16) => line(["M10 5.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z", "M4 7.5l6 1 6-1", "M10 8.5v3.5l-3 5M10 12l3 5"], s),
  sun: (s = 16) => line(["M10 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M10 2v1.5M10 16.5V18M2 10h1.5M16.5 10H18M4.3 4.3l1 1M14.7 14.7l1 1M4.3 15.7l1-1M14.7 5.3l1-1"], s),
  edit: (s = 16) => line(["M13 3.5l3.5 3.5L7 16.5H3.5V13z", "M11 5.5l3.5 3.5"], s),
  close: (s = 10) => line("M3 3l14 14M17 3L3 17", s, { sw: 1.4 }),
  warning: (s = 32) =>
    svg(s, "0 0 32 32", [
      <path key="t" d="M14.3 4.2a2 2 0 0 1 3.4 0l11.6 20.6a2 2 0 0 1-1.7 3H4.4a2 2 0 0 1-1.7-3z" fill="#F7C325" />,
      <path key="x" d="M16 11v8" stroke="#1B1B1B" strokeWidth="2.4" strokeLinecap="round" />,
      <circle key="d" cx="16" cy="23.3" r="1.5" fill="#1B1B1B" />,
    ]),
  info: (s = 32) =>
    svg(s, "0 0 32 32", [
      <circle key="c" cx="16" cy="16" r="13" fill="#0067C0" />,
      <path key="i" d="M16 14v9" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />,
      <circle key="d" cx="16" cy="10" r="1.6" fill="#fff" />,
    ]),
  errorIcon: (s = 32) =>
    svg(s, "0 0 32 32", [
      <circle key="c" cx="16" cy="16" r="13" fill="#C42B1C" />,
      <path key="x" d="M11.5 11.5l9 9M20.5 11.5l-9 9" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />,
    ]),
  question: (s = 32) =>
    svg(s, "0 0 32 32", [
      <circle key="c" cx="16" cy="16" r="13" fill="#0067C0" />,
      <path key="q" d="M12.5 12.5a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3v.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />,
      <circle key="d" cx="16" cy="22.5" r="1.5" fill="#fff" />,
    ]),
};

/* ---------- caption buttons (Segoe Fluent style, 10px) ---------- */

export const Caption = {
  min: () => svg(10, "0 0 10 10", <path d="M0 5h10" stroke="currentColor" strokeWidth="1" />),
  max: () => svg(10, "0 0 10 10", <rect x=".5" y=".5" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1" />),
  restore: () =>
    svg(10, "0 0 10 10", [
      <rect key="a" x=".5" y="2.5" width="7" height="7" rx="1.3" fill="none" stroke="currentColor" strokeWidth="1" />,
      <path key="b" d="M2.5 2.5V1.8A1.3 1.3 0 0 1 3.8.5h4.4A1.3 1.3 0 0 1 9.5 1.8v4.4a1.3 1.3 0 0 1-1.3 1.3h-.7" fill="none" stroke="currentColor" strokeWidth="1" />,
    ]),
  close: () => svg(10, "0 0 10 10", <path d="M.5.5l9 9M9.5.5l-9 9" stroke="currentColor" strokeWidth="1" />),
};

export const TaskViewGlyph = ({ size = 24 }: P) =>
  svg(size, "0 0 24 24", [
    <rect key="a" x="3" y="5" width="12" height="14" rx="1.5" fill="#2B2B2B" />,
    <rect key="b" x="10" y="3" width="11" height="13" rx="1.5" fill="#fff" stroke="#2B2B2B" strokeWidth="1.2" />,
  ]);

export const Avatar = ({ size = 32 }: P) =>
  svg(size, "0 0 32 32", [
    <circle key="c" cx="16" cy="16" r="16" fill="#C5D3E2" />,
    <circle key="h" cx="16" cy="12.5" r="5.2" fill="#6B7F96" />,
    <path key="b" d="M6.5 27.5c1.5-5 5-7.2 9.5-7.2s8 2.2 9.5 7.2A15.9 15.9 0 0 1 16 32a15.9 15.9 0 0 1-9.5-4.5z" fill="#6B7F96" />,
  ]);

/** The icon for any file-system item. */
export function NodeGlyph({ node, size = 24 }: { node: { kind: string; name: string; system?: boolean; parent?: string | null }; size?: number }) {
  if (node.kind === "folder") {
    if (node.parent === "root") return <KnownFolderGlyph name={node.name} size={size} />;
    return <FolderGlyph size={size} />;
  }
  return <FileGlyph name={node.name} size={size} />;
}

/** Our own drawing of an Outlook-style app mark: a blue envelope behind a
 * darker tile with a ring. Not Microsoft's artwork. */
export function OutlookMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="olkm-a" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3FB0F5" />
          <stop offset="1" stopColor="#1167D3" />
        </linearGradient>
        <linearGradient id="olkm-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1A73E0" />
          <stop offset="1" stopColor="#0B4FAE" />
        </linearGradient>
      </defs>
      <rect x="15" y="10" width="29" height="28" rx="5" fill="url(#olkm-a)" />
      <path d="M15.5 14.5L29.5 25 43.5 14.5" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="4" y="15" width="21" height="21" rx="4.5" fill="url(#olkm-b)" />
      <circle cx="14.5" cy="25.5" r="5.4" fill="none" stroke="#fff" strokeWidth="2.8" />
    </svg>
  );
}
