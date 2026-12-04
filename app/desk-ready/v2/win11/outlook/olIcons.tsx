/* Outlook's icons, drawn from scratch in the Fluent line style (20px grid,
 * 1.25 stroke). No Microsoft artwork is copied. */

import type { ReactElement } from "react";

const L = (d: string | string[], size = 20, sw = 1.25) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
    {(Array.isArray(d) ? d : [d]).map((p, i) => (
      <path key={i} d={p} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
    ))}
  </svg>
);

const S = (size: number, children: ReactElement | ReactElement[], vb = "0 0 20 20") => (
  <svg width={size} height={size} viewBox={vb} aria-hidden="true" focusable="false">
    {children}
  </svg>
);

export const OI = {
  /* title bar */
  search: (s = 16) => L(["M12.6 12.6L17 17", "M8.5 14.2a5.7 5.7 0 1 0 0-11.4 5.7 5.7 0 0 0 0 11.4z"], s),
  meet: (s = 18) => L(["M3 6.5A1.5 1.5 0 0 1 4.5 5h7A1.5 1.5 0 0 1 13 6.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 13.5z", "M13 8.5l4-2.5v8l-4-2.5"], s),
  myDay: (s = 18) => L(["M4.5 4h11A1.5 1.5 0 0 1 17 5.5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4z", "M3 8h14", "M7 2.5V5M13 2.5V5", "M7.5 12.5l1.6 1.6 3.4-3.4"], s),
  bulb: (s = 18) => L(["M7.5 14.5h5", "M8 17h4", "M10 2.5a5 5 0 0 0-3 9c.6.5 1 1.2 1 2v.9h4v-.9c0-.8.4-1.5 1-2a5 5 0 0 0-3-9z"], s),
  gear: (s = 18) =>
    L(["M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M8.6 2.6l-.4 1.8-1.6.9-1.8-.6-1.4 2.4 1.4 1.3v1.8l-1.4 1.3 1.4 2.4 1.8-.6 1.6.9.4 1.8h2.8l.4-1.8 1.6-.9 1.8.6 1.4-2.4-1.4-1.3V9.1l1.4-1.3-1.4-2.4-1.8.6-1.6-.9-.4-1.8z"], s),
  bell: (s = 18) => L(["M10 2.5a5 5 0 0 0-5 5v3.5L3.5 14h13L15 11V7.5a5 5 0 0 0-5-5z", "M8 16a2 2 0 0 0 4 0"], s),
  hamburger: (s = 18) => L(["M3 5.5h14", "M3 10h14", "M3 14.5h14"], s),

  /* ribbon */
  newMail: (s = 18) => L(["M17 9V5.5A1.5 1.5 0 0 0 15.5 4h-11A1.5 1.5 0 0 0 3 5.5v8A1.5 1.5 0 0 0 4.5 15H10", "M3.3 5l6.7 4.8L16.7 5", "M15 12v6M12 15h6"], s),
  envelope: (s = 18) => L(["M4.5 4.5h11A1.5 1.5 0 0 1 17 6v8a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 14V6a1.5 1.5 0 0 1 1.5-1.5z", "M3.4 5.5l6.6 5 6.6-5"], s),
  envelopeOpen: (s = 18) => L(["M3 8.5v6A1.5 1.5 0 0 0 4.5 16h11a1.5 1.5 0 0 0 1.5-1.5v-6", "M3 8.5l7-5 7 5", "M3.4 9l6.6 4.5L16.6 9"], s),
  trash: (s = 18) => L(["M3.5 5.5h13", "M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5", "M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5", "M8.5 8.5v6M11.5 8.5v6"], s),
  archive: (s = 18) => L(["M3 4h14v3.5H3z", "M4 7.5v8A1.5 1.5 0 0 0 5.5 17h9a1.5 1.5 0 0 0 1.5-1.5v-8", "M8 10.5h4"], s),
  report: (s = 18) => L(["M10 2.5l6 2.3v4.7c0 3.7-2.5 6.6-6 8-3.5-1.4-6-4.3-6-8V4.8z", "M10 6.5v4.3", "M10 13.4v.1"], s),
  sweep: (s = 18) => L(["M15.5 2.5l-5.2 7.2", "M6.2 9.2l4.6 3.3", "M6.2 9.2c-1.6.5-2.8 2-3.2 4.5l-.5 3.8 3.2-1.6M10.8 12.5c-.2 1.7-.9 3.2-2.4 4.2l-5.9.8"], s),
  moveTo: (s = 18) => L(["M2.5 5.5A1.5 1.5 0 0 1 4 4h3.5l2 2H16a1.5 1.5 0 0 1 1.5 1.5V9", "M2.5 5.5v9A1.5 1.5 0 0 0 4 16h6", "M12.5 13.5h6M16 11l2.5 2.5L16 16"], s),
  reply: (s = 18) => L(["M8 5L3.5 9.5 8 14", "M3.5 9.5H11a5.5 5.5 0 0 1 5.5 5.5v1"], s),
  replyAll: (s = 18) => L(["M9.5 5L5 9.5 9.5 14", "M5.5 5L1 9.5 5.5 14", "M5 9.5h7.5a5 5 0 0 1 5 5v1.5"], s),
  forward: (s = 18) => L(["M12 5l4.5 4.5L12 14", "M16.5 9.5H9A5.5 5.5 0 0 0 3.5 15v1"], s),
  flag: (s = 18) => L(["M4.5 17.5V3", "M4.5 3.5h10.5l-2.5 4 2.5 4H4.5"], s),
  flagFill: (s = 16) => S(s, [<path key="p" d="M4.5 17.5V3" stroke="#C50F1F" strokeWidth="1.4" strokeLinecap="round" />, <path key="f" d="M4.5 3.5h10.5l-2.5 4 2.5 4H4.5z" fill="#C50F1F" />]),
  pin: (s = 18) => L(["M12.5 2.5l5 5-3 1-3.5 3.5.5 3.5-1.5 1.5L4.5 11.5 6 10l3.5.5L13 7z", "M7 13l-4.5 4.5"], s),
  pinFill: (s = 14) => S(s, [<path key="p" d="M12.5 2.5l5 5-3 1-3.5 3.5.5 3.5-1.5 1.5L4.5 11.5 6 10l3.5.5L13 7z" fill="currentColor" />, <path key="l" d="M7 13l-4.5 4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />]),
  print: (s = 18) => L(["M6 7V3h8v4", "M6 14H4.5A1.5 1.5 0 0 1 3 12.5v-4A1.5 1.5 0 0 1 4.5 7h11A1.5 1.5 0 0 1 17 8.5v4a1.5 1.5 0 0 1-1.5 1.5H14", "M6 11.5h8v5.5H6z"], s),
  more: (s = 18) => S(s, [<circle key="a" cx="4.5" cy="10" r="1.25" fill="currentColor" />, <circle key="b" cx="10" cy="10" r="1.25" fill="currentColor" />, <circle key="c" cx="15.5" cy="10" r="1.25" fill="currentColor" />]),
  chevronDown: (s = 12) => L("M5 7.5l5 5 5-5", s, 1.5),
  chevronRight: (s = 12) => L("M7.5 5l5 5-5 5", s, 1.5),
  chevronUp: (s = 12) => L("M5 12.5l5-5 5 5", s, 1.5),
  close: (s = 14) => L(["M4.5 4.5l11 11", "M15.5 4.5l-11 11"], s, 1.4),
  undo: (s = 18) => L(["M4 8h8.5a4.5 4.5 0 0 1 0 9H9", "M7.5 4.5L4 8l3.5 3.5"], s),
  quickSteps: (s = 18) => L("M11 2.5L4.5 11H10l-1 6.5L15.5 9H10z", s),
  readAloud: (s = 18) => L(["M3 7.5h3l4-3.5v12l-4-3.5H3z", "M13 7.5a3.5 3.5 0 0 1 0 5"], s),
  rules: (s = 18) => L(["M3 5h8M3 10h6M3 15h8", "M14 4v12M14 4l2.5 2.5M14 4l-2.5 2.5"], s),
  view: (s = 18) => L(["M3 4.5h14v11H3z", "M8 4.5v11"], s),
  layout: (s = 18) => L(["M3 4.5h14v11H3z", "M3 8h14", "M9 8v7.5"], s),
  density: (s = 18) => L(["M3 5h14M3 10h14M3 15h14"], s),
  help: (s = 18) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M8 8a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5", "M10 14h.01"], s),
  feedback: (s = 18) => L(["M3.5 4h13v9.5H9L5.5 17v-3.5h-2z", "M7 8.5h6"], s),
  support: (s = 18) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M10 13.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M5 5l2.6 2.6M12.4 12.4L15 15M15 5l-2.6 2.6M7.6 12.4L5 15"], s),

  /* folders */
  inbox: (s = 18) => L(["M3 11l2-6.5A1.5 1.5 0 0 1 6.4 3.5h7.2A1.5 1.5 0 0 1 15 4.5l2 6.5", "M3 11v4.5A1.5 1.5 0 0 0 4.5 17h11a1.5 1.5 0 0 0 1.5-1.5V11", "M3 11h4l1 2h4l1-2h4"], s),
  drafts: (s = 18) => L(["M13.5 3l3.5 3.5-8.5 8.5H5v-3.5z", "M11.5 5l3.5 3.5", "M3 17.5h14"], s),
  sent: (s = 18) => L(["M3 3.5l14 6.5-14 6.5 2.5-6.5z", "M5.5 10H11"], s),
  deleted: (s = 18) => L(["M3.5 5.5h13", "M8 5.5V4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5", "M5 5.5l.8 10.6A1.5 1.5 0 0 0 7.3 17.5h5.4a1.5 1.5 0 0 0 1.5-1.4L15 5.5"], s),
  junk: (s = 18) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M4.7 4.7l10.6 10.6"], s),
  folder: (s = 18) => L(["M2.5 5.5A1.5 1.5 0 0 1 4 4h3.5l2 2H16a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5z"], s),
  star: (s = 16) => L("M10 2.8l2.2 4.6 5 .6-3.7 3.5 1 5L10 14l-4.5 2.5 1-5L2.8 8l5-.6z", s),
  plus: (s = 16) => L(["M10 4v12M4 10h12"], s),
  pencil: (s = 16) => L(["M13.3 3.6a1.8 1.8 0 0 1 2.6 2.6L7 15.1l-3.5.9.9-3.5z", "M12 5l3 3"], s),
  addAccount: (s = 16) => L(["M8 9.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", "M2.5 16.5c.6-3 2.8-4.5 5.5-4.5 1.2 0 2.3.3 3.2.9", "M15 11v6M12 14h6"], s),
  filter: (s = 16) => L(["M3 5h14M5.5 10h9M8 15h4"], s),
  check: (s = 12) => L("M4 10.5l4 4 8-9", s, 1.8),
  checkCircle: (s = 18) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M6.8 10.2l2.2 2.2 4.3-4.6"], s),
  circle: (s = 18) => L("M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", s),
  paperclip: (s = 14) => L("M15.5 9.5l-5.8 5.8a3.5 3.5 0 0 1-5-5l6.5-6.5a2.4 2.4 0 0 1 3.4 3.4l-6.4 6.4a1.2 1.2 0 0 1-1.8-1.7l5.7-5.7", s, 1.35),
  back: (s = 16) => L(["M16 10H4", "M9 5l-5 5 5 5"], s),
  info: (s = 16) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M10 9v5", "M10 6.3v.1"], s),
  warn: (s = 16) => L(["M8.7 3.3a1.5 1.5 0 0 1 2.6 0l6 10.5a1.5 1.5 0 0 1-1.3 2.2H4a1.5 1.5 0 0 1-1.3-2.2z", "M10 7.5v4", "M10 13.8v.1"], s),
  shield: (s = 16) => L(["M10 2.5l6 2.3v4.7c0 3.7-2.5 6.6-6 8-3.5-1.4-6-4.3-6-8V4.8z"], s),

  /* compose */
  send: (s = 16) => L(["M3 3.5l14 6.5-14 6.5 2.5-6.5z", "M5.5 10H11"], s),
  attach: (s = 18) => L("M15.5 9.5l-5.8 5.8a3.5 3.5 0 0 1-5-5l6.5-6.5a2.4 2.4 0 0 1 3.4 3.4l-6.4 6.4a1.2 1.2 0 0 1-1.8-1.7l5.7-5.7", s),
  popout: (s = 16) => L(["M11 3.5h5.5V9", "M16.5 3.5L9.5 10.5", "M14.5 12v3.5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5H8"], s),
  bold: (s = 18) => L(["M6 3.5h5a3 3 0 0 1 0 6H6z", "M6 9.5h6a3.5 3.5 0 0 1 0 7H6z"], s, 1.7),
  italic: (s = 18) => L(["M9 3.5h6", "M5 16.5h6", "M12 3.5l-4 13"], s, 1.4),
  underline: (s = 18) => L(["M6 3.5v6a4 4 0 0 0 8 0v-6", "M5 17h10"], s, 1.4),
  bullets: (s = 18) => S(s, [<circle key="a" cx="4" cy="5.5" r="1.2" fill="currentColor" />, <circle key="b" cx="4" cy="10" r="1.2" fill="currentColor" />, <circle key="c" cx="4" cy="14.5" r="1.2" fill="currentColor" />, <path key="l" d="M8 5.5h9M8 10h9M8 14.5h9" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />]),
  numbering: (s = 18) => L(["M8 5.5h9M8 10h9M8 14.5h9", "M3.5 4.2l1-.7v3.8", "M3.3 9.4c.3-.6 1.7-.7 1.8.2.1.7-1.8 1.8-1.8 2.2h2"], s),
  link: (s = 18) => L(["M8.5 11.5a3 3 0 0 0 4.2 0l2.8-2.8a3 3 0 0 0-4.2-4.2l-1 1", "M11.5 8.5a3 3 0 0 0-4.2 0l-2.8 2.8a3 3 0 0 0 4.2 4.2l1-1"], s),
  signature: (s = 18) => L(["M3 14.5c2-2.5 3-6 3.5-8.5.4-2-1.5-2-2 .5-.7 3.3 0 8 2 8 1.6 0 2.5-3 3.5-3s.5 2.5 1.5 2.5 1.6-1.5 2.5-1.5 1 1 2 1", "M3 17.5h14"], s),
  image: (s = 18) => L(["M4.5 3.5h11A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5z", "M3.5 14l4-4 3 3 2-2 4 4", "M13 8h.01"], s),
  emoji: (s = 18) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M7 12a3.5 3.5 0 0 0 6 0", "M7.5 8h.01M12.5 8h.01"], s),
  paste: (s = 18) => L(["M7 4H5.5A1.5 1.5 0 0 0 4 5.5v11A1.5 1.5 0 0 0 5.5 18h9a1.5 1.5 0 0 0 1.5-1.5v-11A1.5 1.5 0 0 0 14.5 4H13", "M7.5 2.5h5a.5.5 0 0 1 .5.5v1.5a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5V3a.5.5 0 0 1 .5-.5z"], s),
  download: (s = 16) => L(["M10 3v10M5.5 8.5L10 13l4.5-4.5", "M4 16.5h12"], s),
  eye: (s = 16) => L(["M2 10s3-5.5 8-5.5 8 5.5 8 5.5-3 5.5-8 5.5S2 10 2 10z", "M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"], s),
  openApp: (s = 16) => L(["M11 3.5h5.5V9", "M16.5 3.5L9 11", "M14.5 12v3.5a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 15.5V7a1.5 1.5 0 0 1 1.5-1.5H8"], s),
  globe: (s = 14) => L(["M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15z", "M2.5 10h15", "M10 2.5c2 2 3 4.5 3 7.5s-1 5.5-3 7.5c-2-2-3-4.5-3-7.5s1-5.5 3-7.5z"], s),
  person: (s = 16) => L(["M10 9.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4z", "M4 17c.7-3.2 3-4.8 6-4.8s5.3 1.6 6 4.8"], s),
};

/* ---------- the left app rail: coloured app glyphs ---------- */

export const Rail = {
  mail: (on: boolean) =>
    S(24, [
      <rect key="b" x="2.5" y="5" width="19" height="14" rx="2.2" fill={on ? "#0F6CBD" : "none"} stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" />,
      <path key="f" d="M3.3 6.2L12 12.5l8.7-6.3" fill="none" stroke={on ? "#fff" : "#424242"} strokeWidth="1.4" strokeLinejoin="round" />,
    ], "0 0 24 24"),
  calendar: (on: boolean) =>
    S(24, [
      <rect key="b" x="3" y="4.5" width="18" height="16" rx="2.2" fill={on ? "#0F6CBD" : "none"} stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" />,
      <path key="h" d="M3 9h18" stroke={on ? "#fff" : "#424242"} strokeWidth="1.4" />,
      <path key="d" d="M7.5 13h2M11 13h2M14.5 13h2M7.5 16.5h2M11 16.5h2" stroke={on ? "#fff" : "#424242"} strokeWidth="1.4" strokeLinecap="round" />,
    ], "0 0 24 24"),
  people: (on: boolean) =>
    S(24, [
      <circle key="a" cx="9" cy="8.5" r="3.3" fill={on ? "#0F6CBD" : "none"} stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" />,
      <path key="b" d="M2.8 19c.6-3.7 3-5.5 6.2-5.5s5.6 1.8 6.2 5.5" fill={on ? "#0F6CBD" : "none"} stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" strokeLinecap="round" />,
      <circle key="c" cx="16.5" cy="9.5" r="2.5" fill="none" stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" />,
      <path key="d" d="M17 13.6c2.3.3 3.8 1.9 4.2 4.6" fill="none" stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" strokeLinecap="round" />,
    ], "0 0 24 24"),
  todo: (on: boolean) =>
    S(24, [
      <circle key="c" cx="12" cy="12" r="8.6" fill={on ? "#0F6CBD" : "none"} stroke={on ? "#0F6CBD" : "#424242"} strokeWidth="1.4" />,
      <path key="t" d="M8 12.2l2.7 2.7L16.2 9.3" fill="none" stroke={on ? "#fff" : "#424242"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />,
    ], "0 0 24 24"),
  apps: () =>
    S(24, [
      <rect key="a" x="4" y="4" width="6.5" height="6.5" rx="1.6" fill="none" stroke="#424242" strokeWidth="1.4" />,
      <rect key="b" x="13.5" y="4" width="6.5" height="6.5" rx="1.6" fill="none" stroke="#424242" strokeWidth="1.4" />,
      <rect key="c" x="4" y="13.5" width="6.5" height="6.5" rx="1.6" fill="none" stroke="#424242" strokeWidth="1.4" />,
      <path key="d" d="M16.75 13.5v6.5M13.5 16.75H20" stroke="#424242" strokeWidth="1.4" strokeLinecap="round" />,
    ], "0 0 24 24"),
};
