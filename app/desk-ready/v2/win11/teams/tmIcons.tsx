/* Line icons for the practice Teams, drawn in the style of Microsoft's
 * Fluent icons (thin strokes, rounded ends). Generic shapes only: no real
 * Microsoft artwork. Each takes a size and returns an inline SVG. */

import type { ReactElement } from "react";

type Icon = (size?: number, filled?: boolean) => ReactElement;

const s = (size: number, kids: ReactElement | ReactElement[], vb = "0 0 20 20") => (
  <svg width={size} height={size} viewBox={vb} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {kids}
  </svg>
);

export const TI: Record<string, Icon> = {
  activity: (z = 20, f) => s(z, <path d="M10 2.5a5 5 0 0 0-5 5v3.2L3.6 13.5h12.8L15 10.7V7.5a5 5 0 0 0-5-5zM8 15.5a2 2 0 0 0 4 0" fill={f ? "currentColor" : "none"} />),
  chat: (z = 20, f) => s(z, <path d="M10 3c4.1 0 7 2.6 7 6s-2.9 6-7 6c-.9 0-1.8-.1-2.6-.4L4 16l.9-3.1C3.7 11.8 3 10.5 3 9c0-3.4 2.9-6 7-6z" fill={f ? "currentColor" : "none"} />),
  teams: (z = 20, f) =>
    s(z, [
      <circle key="a" cx="8" cy="6.5" r="2.5" fill={f ? "currentColor" : "none"} />,
      <circle key="b" cx="14" cy="7" r="2" />,
      <path key="c" d="M3.5 15.5c0-2.6 2-4.2 4.5-4.2s4.5 1.6 4.5 4.2M12.8 11.6c2.1-.3 4 1 4 3.4" />,
    ]),
  calendar: (z = 20, f) =>
    s(z, [<rect key="a" x="3" y="4" width="14" height="13" rx="2" fill={f ? "currentColor" : "none"} fillOpacity={f ? 0.15 : 0} />, <path key="b" d="M3 8h14M7 2.5v3M13 2.5v3" />]),
  calls: (z = 20, f) => s(z, <path d="M6.5 3.5 8.4 7 7 8.6c.8 1.9 2.4 3.6 4.4 4.4L13 11.6l3.5 1.9-.6 2.6c-.2.6-.8 1-1.4.9C8.4 16.3 3.7 11.6 3 5.5c-.1-.6.3-1.2.9-1.4z" fill={f ? "currentColor" : "none"} />),
  onedrive: (z = 20, f) => s(z, <path d="M5.5 15.5h9.2a3.3 3.3 0 0 0 .4-6.6 4.6 4.6 0 0 0-8.8-1A3.8 3.8 0 0 0 5.5 15.5z" fill={f ? "currentColor" : "none"} />),
  apps: (z = 20) => s(z, [<rect key="a" x="3" y="3" width="6" height="6" rx="1.2" />, <rect key="b" x="11" y="3" width="6" height="6" rx="1.2" />, <rect key="c" x="3" y="11" width="6" height="6" rx="1.2" />, <path key="d" d="M14 11v6M11 14h6" />]),
  more: (z = 20) => s(z, [<circle key="a" cx="4.5" cy="10" r=".9" fill="currentColor" />, <circle key="b" cx="10" cy="10" r=".9" fill="currentColor" />, <circle key="c" cx="15.5" cy="10" r=".9" fill="currentColor" />]),
  search: (z = 16) => s(z, [<circle key="a" cx="8.5" cy="8.5" r="5" />, <path key="b" d="m12.3 12.3 4.2 4.2" />]),
  back: (z = 16) => s(z, <path d="M12.5 4 6.5 10l6 6" />),
  forward: (z = 16) => s(z, <path d="m7.5 4 6 6-6 6" />),
  compose: (z = 20) => s(z, [<path key="a" d="M14.2 3.3a1.6 1.6 0 0 1 2.3 2.3L9 13.1l-3 .8.8-3z" />, <path key="b" d="M4 6.5V16h9.5" />]),
  filter: (z = 20) => s(z, <path d="M3.5 5h13M6 10h8M8.5 15h3" />),
  send: (z = 20, f) => s(z, <path d="M3.3 3.8 17 10 3.3 16.2 5.2 10zM5.2 10h5.8" fill={f ? "currentColor" : "none"} />),
  attach: (z = 20) => s(z, <path d="m14.6 9.2-5.1 5.2a3.2 3.2 0 0 1-4.6-4.5l5.8-5.8a2.2 2.2 0 0 1 3.1 3.1L8 13a1.1 1.1 0 0 1-1.6-1.6L11.5 6.3" />),
  emoji: (z = 20) => s(z, [<circle key="a" cx="10" cy="10" r="7" />, <path key="b" d="M7.3 12a3.3 3.3 0 0 0 5.4 0" />, <circle key="c" cx="7.6" cy="8.2" r=".6" fill="currentColor" />, <circle key="d" cx="12.4" cy="8.2" r=".6" fill="currentColor" />]),
  format: (z = 20) => s(z, [<path key="a" d="M4 15.5 8.5 4.5h1L14 15.5M5.7 11.5h6.6" />, <path key="b" d="M15 13.5l2 2" />]),
  plus: (z = 20) => s(z, [<circle key="a" cx="10" cy="10" r="7" />, <path key="b" d="M10 6.8v6.4M6.8 10h6.4" />]),
  video: (z = 20, f) => s(z, [<rect key="a" x="2.5" y="5.5" width="10.5" height="9" rx="2" fill={f ? "currentColor" : "none"} />, <path key="b" d="m13 9 4.5-2.5v7L13 11" />]),
  videoOff: (z = 20) => s(z, [<path key="a" d="M13 9.2l4.5-2.7v7l-3-1.8M10.9 14.5H4.5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h1.3M8.6 5.5h2.4a2 2 0 0 1 2 2v2.4" />, <path key="b" d="M2.5 2.5l15 15" />]),
  mic: (z = 20, f) => s(z, [<rect key="a" x="7" y="2.5" width="6" height="10" rx="3" fill={f ? "currentColor" : "none"} />, <path key="b" d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />]),
  micOff: (z = 20) => s(z, [<path key="a" d="M13 9.7V5.5a3 3 0 0 0-5.8-1M7 7.3v2.2a3 3 0 0 0 4.7 2.5M15.5 9.5a5.4 5.4 0 0 1-.7 2.6M4.5 9.5a5.5 5.5 0 0 0 8.6 4.6M10 15v2.5" />, <path key="b" d="M2.5 2.5l15 15" />]),
  share: (z = 20) => s(z, [<rect key="a" x="2.5" y="4" width="15" height="11" rx="1.8" />, <path key="b" d="M10 12V7.2M7.6 9.4 10 7l2.4 2.4" />]),
  shareStop: (z = 20) => s(z, [<rect key="a" x="2.5" y="4" width="15" height="11" rx="1.8" />, <path key="b" d="m7.5 7 5 5m0-5-5 5" />]),
  people: (z = 20, f) => s(z, [<circle key="a" cx="10" cy="6.5" r="3" fill={f ? "currentColor" : "none"} />, <path key="b" d="M4.5 16.5c0-3 2.4-5 5.5-5s5.5 2 5.5 5" />]),
  hand: (z = 20, f) =>
    s(z, <path d="M7 10V4.5a1 1 0 0 1 2 0V9m0-5.5v-.6a1 1 0 0 1 2 0V9m0-5a1 1 0 0 1 2 0v5.5m0-3.5a1 1 0 0 1 2 0v6c0 3.3-2.3 5.5-5.2 5.5-2.2 0-3.6-1.1-4.6-2.9L3.6 10.6a1 1 0 0 1 1.6-1.2L7 11.3" fill={f ? "currentColor" : "none"} />),
  react: (z = 20) => s(z, [<circle key="a" cx="9" cy="10.5" r="6.5" />, <path key="b" d="M6.5 12.3a3 3 0 0 0 5 0" />, <circle key="c" cx="7" cy="9" r=".6" fill="currentColor" />, <circle key="d" cx="11" cy="9" r=".6" fill="currentColor" />, <path key="e" d="M15.5 2.5v4M13.5 4.5h4" />]),
  view: (z = 20) => s(z, [<rect key="a" x="2.5" y="3.5" width="15" height="13" rx="1.8" />, <path key="b" d="M10 3.5v13M2.5 10h15" />]),
  leave: (z = 20) => s(z, <path d="M3 11.2c3.9-3.3 10.1-3.3 14 0l-.3 1.7-3-.6-.4-2a8.4 8.4 0 0 0-6.6 0l-.4 2-3 .6z" fill="currentColor" stroke="none" />),
  chevron: (z = 12) => s(z, <path d="m5 7.5 5 5 5-5" />),
  close: (z = 16) => s(z, <path d="m5 5 10 10m0-10L5 15" />),
  gear: (z = 18) => s(z, [<circle key="a" cx="10" cy="10" r="2.5" />, <path key="b" d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />]),
  effects: (z = 18) => s(z, [<rect key="a" x="2.5" y="4" width="15" height="12" rx="2" />, <circle key="b" cx="10" cy="9" r="2.2" />, <path key="c" d="M6 16c.5-2.1 2-3.2 4-3.2s3.5 1.1 4 3.2" />]),
  computer: (z = 20) => s(z, [<rect key="a" x="2.5" y="3.5" width="15" height="10" rx="1.5" />, <path key="b" d="M7 17h6M10 13.5V17" />]),
  phone: (z = 20) => TI.calls(z),
  room: (z = 20) => s(z, [<rect key="a" x="3" y="5" width="14" height="8" rx="1.5" />, <path key="b" d="M6 16h8" />]),
  noAudio: (z = 20) => s(z, [<rect key="a" x="2.5" y="3.5" width="15" height="10" rx="1.5" />, <path key="b" d="M3 3l14 14" />]),
  speaker: (z = 18) => s(z, [<path key="a" d="M3 8v4h3l4 3.5v-11L6 8z" />, <path key="b" d="M13 7.5a3.5 3.5 0 0 1 0 5M15 5.5a6.5 6.5 0 0 1 0 9" />]),
  captions: (z = 18) => s(z, [<rect key="a" x="2.5" y="4.5" width="15" height="11" rx="2" />, <path key="b" d="M8.5 8.3a2 2 0 1 0 0 3.4M14 8.3a2 2 0 1 0 0 3.4" />]),
  info: (z = 18) => s(z, [<circle key="a" cx="10" cy="10" r="7" />, <path key="b" d="M10 9v4.5" />, <circle key="c" cx="10" cy="6.6" r=".7" fill="currentColor" />]),
  record: (z = 18) => s(z, [<circle key="a" cx="10" cy="10" r="7" />, <circle key="b" cx="10" cy="10" r="3" fill="currentColor" />]),
  pin: (z = 16) => s(z, <path d="M12.5 2.5 17.5 7.5l-3.2 1.1-3.5 3.5.4 3.4-1.5 1.5L6.5 13.8 3 17.3M6.5 13.8 3.6 10.9l1.5-1.5 3.4.4L12 6.3z" />),
  dots: (z = 16) => s(z, [<circle key="a" cx="7" cy="5" r=".9" fill="currentColor" />, <circle key="b" cx="13" cy="5" r=".9" fill="currentColor" />, <circle key="c" cx="7" cy="10" r=".9" fill="currentColor" />, <circle key="d" cx="13" cy="10" r=".9" fill="currentColor" />, <circle key="e" cx="7" cy="15" r=".9" fill="currentColor" />, <circle key="f" cx="13" cy="15" r=".9" fill="currentColor" />]),
  control: (z = 20) => s(z, [<rect key="a" x="2.5" y="3.5" width="15" height="10" rx="1.5" />, <path key="b" d="m9 7 5 2.2-2.2.8-.8 2.2z" />]),
  shareAudio: (z = 20) => s(z, [<rect key="a" x="2.5" y="3.5" width="15" height="10" rx="1.5" />, <path key="b" d="M7.5 7.5v2h1.8l2.2 1.8V5.7L9.3 7.5zM13 7a2.4 2.4 0 0 1 0 3" />]),
  edit: (z = 16) => s(z, <path d="M13.2 3.3a1.6 1.6 0 0 1 2.3 2.3L7 14.1l-3 .8.8-3z" />),
  trash: (z = 16) => s(z, <path d="M4 5.5h12M8 5.5V4h4v1.5M5.5 5.5l.8 11h7.4l.8-11" />),
  copy: (z = 16) => s(z, [<rect key="a" x="6.5" y="6.5" width="10" height="10" rx="1.5" />, <path key="b" d="M13.5 6.5v-2a1.5 1.5 0 0 0-1.5-1.5H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 13h1.5" />]),
  reply: (z = 16) => s(z, <path d="M8 5 3.5 9.5 8 14M3.5 9.5H12a4.5 4.5 0 0 1 4.5 4.5v1" />),
  file: (z = 20) => s(z, [<path key="a" d="M5 2.5h6.5L15.5 6.5V17.5H5z" />, <path key="b" d="M11.5 2.5v4h4" />]),
  folder: (z = 20) => s(z, <path d="M2.5 5.5a1.5 1.5 0 0 1 1.5-1.5h3.5l2 2H16a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5z" />),
  dialpad: (z = 20) => s(z, [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={5 + c * 5} cy={4 + r * 5} r="1.1" fill="currentColor" />))),
  clock: (z = 14) => s(z, [<circle key="a" cx="10" cy="10" r="7" />, <path key="b" d="M10 6v4.2l2.8 1.6" />]),
  tick: (z = 14) => s(z, <path d="m4 10.5 4 4 8-9" />),
  location: (z = 16) => s(z, [<path key="a" d="M10 17.5s5.5-5 5.5-9.2a5.5 5.5 0 0 0-11 0C4.5 12.5 10 17.5 10 17.5z" />, <circle key="b" cx="10" cy="8.3" r="2" />]),
  notes: (z = 16) => s(z, [<rect key="a" x="4" y="3" width="12" height="14" rx="1.5" />, <path key="b" d="M7 7h6M7 10h6M7 13h4" />]),
  meetNow: (z = 16) => s(z, [<rect key="a" x="2.5" y="5.5" width="10.5" height="9" rx="2" />, <path key="b" d="m13 9 4.5-2.5v7L13 11M7.7 8v4M5.7 10h4" />]),
};

/** The six chat reactions, drawn as small coloured glyphs (no emoji characters). */
export function ReactionGlyph({ kind, size = 16 }: { kind: string; size?: number }) {
  const face = (mouth: ReactElement, eyes?: ReactElement) => (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="#FFC83D" />
      {eyes ?? (
        <>
          <circle cx="7" cy="8" r="1.1" fill="#7A4A00" />
          <circle cx="13" cy="8" r="1.1" fill="#7A4A00" />
        </>
      )}
      {mouth}
    </svg>
  );
  switch (kind) {
    case "like":
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M6.5 9 9.3 3.2c1.2-.2 2.1.7 2 2L10.9 8h4.5a1.6 1.6 0 0 1 1.6 1.9l-1.1 5.6A1.8 1.8 0 0 1 14.1 17H6.5z" fill="#FFC83D" />
          <rect x="2.5" y="8.6" width="3.2" height="8.4" rx="1" fill="#E6A700" />
        </svg>
      );
    case "heart":
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M10 17s-7-4.2-7-9a3.8 3.8 0 0 1 7-2.1A3.8 3.8 0 0 1 17 8c0 4.8-7 9-7 9z" fill="#E8435A" />
        </svg>
      );
    case "laugh":
      return face(<path d="M5.5 11h9a4.5 4.5 0 0 1-9 0z" fill="#7A4A00" />, <path d="M5.5 8.2 7.5 7l2 1.2M10.5 8.2l2-1.2 2 1.2" stroke="#7A4A00" strokeWidth="1.2" fill="none" strokeLinecap="round" />);
    case "surprised":
    case "surprise":
      return face(<ellipse cx="10" cy="13.2" rx="2" ry="2.4" fill="#7A4A00" />);
    case "sad":
      return face(<path d="M6.8 14.2a4 4 0 0 1 6.4 0" stroke="#7A4A00" strokeWidth="1.3" fill="none" strokeLinecap="round" />);
    case "angry":
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8.5" fill="#F7894A" />
          <path d="M5.5 6.5 8.5 8M14.5 6.5 11.5 8" stroke="#6B2A00" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M6.8 14.2a4 4 0 0 1 6.4 0" stroke="#6B2A00" strokeWidth="1.3" fill="none" strokeLinecap="round" />
        </svg>
      );
    case "applause":
      return (
        <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
          <path d="M5 9.5 8.3 5a1.1 1.1 0 0 1 1.8 1.3L8.6 8.4l4-4.8a1.1 1.1 0 0 1 1.7 1.4l-3.4 4.1 3.6-3.6a1.1 1.1 0 0 1 1.6 1.6l-5 5.6c-1.9 2.1-5 2.4-6.6.4-1.1-1.4-.9-2.4.5-3.6z" fill="#FFC83D" stroke="#E6A700" strokeWidth=".6" />
          <path d="M3 4.5 4.3 6M2 8l1.8.3M6 2l.4 1.8" stroke="#E6A700" strokeWidth="1" strokeLinecap="round" />
        </svg>
      );
    default:
      return face(<path d="M6.8 12a4 4 0 0 0 6.4 0" stroke="#7A4A00" strokeWidth="1.3" fill="none" strokeLinecap="round" />);
  }
}

/** The practice Teams mark: a generic "T" tile in Teams purple (not the real logo). */
export function TeamsMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <rect x="1.5" y="3" width="13" height="14" rx="2.5" fill="#5B5FC7" />
      <path d="M5 7h6M8 7v7" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="6" r="2.4" fill="#7B83EB" />
    </svg>
  );
}
