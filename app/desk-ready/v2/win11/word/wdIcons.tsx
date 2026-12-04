/* Icons for the practice Word, drawn in the same Fluent style as the
 * practice Excel's (thin dark-grey outlines, small coloured accents). Our
 * own drawings, not Microsoft's artwork. Excel's set (XI) covers the
 * shared ones: undo, paste, bold, align and so on. */

import type { ReactElement } from "react";

const G = "#424242";
const BLUE = "#185ABD";
const RED = "#D13438";
const GREEN = "#107C41";

type El = ReactElement;
const svg = (s: number, body: El | El[], vb = 20) => (
  <svg width={s} height={s} viewBox={`0 0 ${vb} ${vb}`} aria-hidden="true" focusable="false" style={{ display: "block", flex: "none" }}>
    {body}
  </svg>
);
const st = { fill: "none", stroke: G, strokeWidth: 1.1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const P = (d: string, extra: Record<string, unknown> = {}, k?: string) => <path key={k ?? d} d={d} {...st} {...extra} />;
const page = (k = "pg") => P("M5 2.5h7l3.5 3.5v11.5H5z M12 2.5V6h3.5", {}, k);

/** The app mark: a blue tile with a page and a W. */
export function WordMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ display: "block", flex: "none" }}>
      <rect x="9" y="3" width="20" height="26" rx="2.5" fill="#fff" stroke="#c8c8c8" />
      {[9, 13, 17, 21].map((y) => (
        <rect key={y} x="17" y={y} width="9" height="2" rx="1" fill="#41A5EE" />
      ))}
      <rect x="2" y="8" width="17" height="17" rx="2.5" fill={BLUE} />
      <path d="M5.2 12h2.1l1.1 5.3 1.3-5.3h1.7l1.3 5.3 1.1-5.3H16l-2.1 9h-1.8l-1.4-5.4-1.4 5.4H7.4z" fill="#fff" />
    </svg>
  );
}

export const WI = {
  bullets: (s = 16) =>
    svg(s, [
      <circle key="a" cx="4" cy="5" r="1.3" fill={G} />,
      <circle key="b" cx="4" cy="10" r="1.3" fill={G} />,
      <circle key="c" cx="4" cy="15" r="1.3" fill={G} />,
      P("M8 5h9M8 10h9M8 15h9", {}, "l"),
    ]),
  numbering: (s = 16) =>
    svg(s, [
      <text key="1" x="1.5" y="7" fontSize="5.5" fontFamily="Segoe UI" fill={G}>
        1
      </text>,
      <text key="2" x="1.5" y="12" fontSize="5.5" fontFamily="Segoe UI" fill={G}>
        2
      </text>,
      <text key="3" x="1.5" y="17" fontSize="5.5" fontFamily="Segoe UI" fill={G}>
        3
      </text>,
      P("M8 5h9M8 10h9M8 15h9", {}, "l"),
    ]),
  multilevel: (s = 16) => svg(s, [P("M3 4.5h2M7 4.5h10M5 10h2M9 10h8M7 15.5h2M11 15.5h6")]),
  justify: (s = 16) => svg(s, [P("M3 4h14M3 8h14M3 12h14M3 16h14")]),
  lineSpacing: (s = 16) => svg(s, [P("M9 4h9M9 8h9M9 12h9M9 16h9"), P("M4 3v14M2 5l2-2 2 2M2 15l2 2 2-2", {}, "a")]),
  shading: (s = 16) => svg(s, [P("M4 12l6-8 6 8-6 4z"), <rect key="b" x="3" y="17" width="14" height="2" fill="#FFFF00" />]),
  highlight: (c = "#FFFF00", s = 16) => svg(s, [P("M5 13l7-9 3 2.5-6 9.5H5z M8 15.5l-2 1.5"), <rect key="b" x="3" y="17" width="14" height="2.4" fill={c} />]),
  clearFmt: (s = 16) => svg(s, [<text key="a" x="2" y="13" fontSize="11" fontFamily="Segoe UI" fill={G}>A</text>, P("M10 16l6-7 2.5 2-6 7z", { stroke: "#C239B3" }, "e")]),
  strike: (s = 16) => svg(s, [<text key="a" x="3.5" y="15" fontSize="13" fontFamily="Segoe UI" fill={G}>ab</text>, P("M2 10.5h16", { stroke: G }, "s")], 20),
  sub: (s = 16) => svg(s, [<text key="a" x="2" y="13" fontSize="12" fontFamily="Segoe UI" fill={G}>x</text>, <text key="b" x="10" y="17" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>2</text>]),
  sup: (s = 16) => svg(s, [<text key="a" x="2" y="15" fontSize="12" fontFamily="Segoe UI" fill={G}>x</text>, <text key="b" x="10" y="8" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>2</text>]),
  changeCase: (s = 16) => svg(s, [<text key="a" x="1" y="15" fontSize="11" fontFamily="Segoe UI" fill={G}>Aa</text>]),
  find: (s = 16) => svg(s, [<circle key="c" cx="8" cy="8" r="5" {...st} />, P("M12 12l5 5")]),
  replace: (s = 16) => svg(s, [<text key="a" x="1" y="9" fontSize="7" fontFamily="Segoe UI" fill={G}>ab</text>, <text key="b" x="9" y="18" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>ac</text>, P("M10 4h5v4M15 8l-2-2", {}, "r")]),
  select: (s = 16) => svg(s, [P("M6 3l9 8-4 1 2.5 5-1.8.8L9.3 13 6 16z")]),
  styles: (s = 32) =>
    svg(s, [<rect key="b" x="3" y="3" width="26" height="26" rx="2" fill="#fff" stroke="#8a8a8a" />, <text key="a" x="7" y="18" fontSize="13" fontFamily="Segoe UI" fill={BLUE}>Aa</text>, P("M7 23h18", { stroke: "#8a8a8a" }, "u")], 32),
  dictate: (s = 32) => svg(s, [<rect key="m" x="12" y="5" width="8" height="14" rx="4" {...st} />, P("M8 15a8 8 0 0 0 16 0M16 23v4M12 27h8")], 32),
  editor: (s = 32) => svg(s, [P("M6 24l13-13 3 3-13 13H6z M17 13l3 3", { strokeWidth: 1.4 }), P("M20 5l1.2 2.6L24 9l-2.8 1.2L20 13l-1.2-2.8L16 9l2.8-1.4z", { stroke: BLUE }, "s")], 32),
  addins: (s = 32) => svg(s, [<rect key="a" x="5" y="5" width="9" height="9" {...st} />, <rect key="b" x="18" y="5" width="9" height="9" {...st} />, <rect key="c" x="5" y="18" width="9" height="9" {...st} />, P("M22.5 17v11M17 22.5h11", { stroke: BLUE }, "p")], 32),
  copilot: (s = 32) => svg(s, [<path key="c" d="M9 23c-4-1-4-8 1-9l5-6c2-2 6-2 7 1l3 9c1 4-2 6-5 6z" fill="#8661C5" opacity="0.85" />, <path key="d" d="M14 25c3 1 7 1 9-2" stroke="#2BAADF" strokeWidth="2.2" fill="none" />], 32),
  coverPage: (s = 32) => svg(s, [P("M8 4h16v24H8z"), <rect key="b" x="8" y="4" width="16" height="9" fill={BLUE} opacity="0.85" />], 32),
  blankPage: (s = 32) => svg(s, [P("M8 4h12l4 4v20H8z M20 4v4h4")], 32),
  pageBreak: (s = 32) => svg(s, [P("M8 4h16v9H8zM8 19h16v9H8z"), P("M4 16h4M11 16h2M16 16h2M21 16h2M25 16h3", { stroke: BLUE }, "d")], 32),
  table: (s = 32) => svg(s, [<rect key="b" x="4" y="6" width="24" height="20" rx="1.5" {...st} />, <rect key="h" x="4.5" y="6.5" width="23" height="5" fill={BLUE} opacity="0.75" />, P("M4 16h24M4 21h24M12 6v20M20 6v20")], 32),
  picture: (s = 32) => svg(s, [<rect key="b" x="4" y="6" width="24" height="20" rx="2" {...st} />, <circle key="s" cx="21" cy="12" r="2.4" fill="#F2C811" />, <path key="m" d="M5 24l7-8 5 5 3-3 7 7" stroke={GREEN} strokeWidth="1.4" fill="none" />], 32),
  shapes: (s = 32) => svg(s, [<circle key="c" cx="12" cy="12" r="6" {...st} />, <rect key="r" x="14" y="15" width="12" height="11" {...st} stroke={BLUE} />], 32),
  link: (s = 32) => svg(s, [P("M13 19l6-6M11 15l-3 3a4 4 0 0 0 6 6l3-3M21 17l3-3a4 4 0 0 0-6-6l-3 3")], 32),
  comment: (s = 32) => svg(s, [P("M5 7h22v14H15l-6 5v-5H5z"), P("M10 12h12M10 16h8", { stroke: BLUE }, "l")], 32),
  header: (s = 32) => svg(s, [P("M8 4h16v24H8z"), <rect key="h" x="9" y="5" width="14" height="5" fill={BLUE} opacity="0.75" />], 32),
  footer: (s = 32) => svg(s, [P("M8 4h16v24H8z"), <rect key="f" x="9" y="22" width="14" height="5" fill={BLUE} opacity="0.75" />], 32),
  pageNumber: (s = 32) => svg(s, [P("M8 4h16v24H8z"), <text key="n" x="13.5" y="26" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>#</text>], 32),
  textBox: (s = 32) => svg(s, [<rect key="b" x="5" y="7" width="22" height="18" {...st} strokeDasharray="2 1.5" />, <text key="a" x="11" y="21" fontSize="11" fontFamily="Segoe UI" fill={BLUE}>A</text>], 32),
  dateTime: (s = 32) => svg(s, [<rect key="b" x="5" y="7" width="22" height="19" rx="2" {...st} />, P("M5 12h22M11 4v5M21 4v5"), <circle key="c" cx="22" cy="22" r="5" fill="#fff" stroke={BLUE} />, P("M22 19.5V22l1.6 1", { stroke: BLUE }, "h")], 32),
  symbol: (s = 32) => svg(s, [<text key="a" x="9" y="23" fontSize="17" fontFamily="Segoe UI" fill={G}>&#937;</text>], 32),
  margins: (s = 32) => svg(s, [P("M7 4h18v24H7z"), P("M11 4v24M21 4v24M7 8h18M7 24h18", { stroke: BLUE, strokeDasharray: "1.5 1.5" }, "m")], 32),
  orientation: (s = 32) => svg(s, [P("M9 4h11v16H9z"), P("M12 14h16v13H12z", { stroke: BLUE }, "l")], 32),
  size: (s = 32) => svg(s, [P("M8 4h16v24H8z"), P("M11 8h10M11 12h10", { stroke: BLUE }, "s")], 32),
  columns: (s = 32) => svg(s, [P("M5 8h9M5 12h9M5 16h9M5 20h9M18 8h9M18 12h9M18 16h9M18 20h9")], 32),
  spelling: (s = 32) => svg(s, [<text key="a" x="3" y="15" fontSize="10" fontFamily="Segoe UI" fill={G}>ABC</text>, P("M8 22l4 4 10-10", { stroke: GREEN, strokeWidth: 1.8 }, "t")], 32),
  thesaurus: (s = 32) => svg(s, [P("M6 6h9a3 3 0 0 1 3 3v17a2 2 0 0 0-2-2H6zM26 6h-6"), P("M20 6v18", { stroke: BLUE }, "b")], 32),
  wordCount: (s = 32) => svg(s, [<text key="a" x="4" y="14" fontSize="8" fontFamily="Segoe UI" fill={G}>ABC</text>, <text key="b" x="8" y="26" fontSize="8" fontFamily="Segoe UI" fill={BLUE}>123</text>], 32),
  track: (s = 32) => svg(s, [P("M8 4h12l4 4v20H8z"), P("M11 13h10M11 17h6", { stroke: RED }, "a"), P("M19 21l3 3 5-8", { stroke: BLUE, strokeWidth: 1.4 }, "p")], 32),
  markup: (s = 16) => svg(s, [P("M5 3h8l3 3v11H5z"), P("M7 9h7M7 12h5", { stroke: RED }, "m")]),
  showMarkup: (s = 16) => svg(s, [P("M3 5h14v10H3z"), P("M6 8h8M6 11h5", { stroke: BLUE }, "m")]),
  reviewPane: (s = 16) => svg(s, [P("M3 3h14v14H3zM8 3v14"), P("M10 7h5M10 10h5", { stroke: BLUE }, "m")]),
  accept: (s = 32) => svg(s, [page(), P("M8 10h6M8 13h5", { stroke: RED }, "t"), P("M14 21l4 4 9-10", { stroke: GREEN, strokeWidth: 1.8 }, "c")], 20),
  reject: (s = 32) => svg(s, [page(), P("M8 10h6M8 13h5", { stroke: RED }, "t"), P("M13 14l6 6M19 14l-6 6", { stroke: RED, strokeWidth: 1.6 }, "x")], 20),
  prevChange: (s = 16) => svg(s, [page(), P("M2 13h7M2 13l2-2M2 13l2 2", { stroke: BLUE }, "a")]),
  nextChange: (s = 16) => svg(s, [page(), P("M10 13h8M18 13l-2-2M18 13l-2 2", { stroke: BLUE }, "a")]),
  newComment: (s = 32) => svg(s, [P("M4 6h20v13H13l-5 5v-5H4z"), P("M25 20v8M21 24h8", { stroke: BLUE, strokeWidth: 1.5 }, "p")], 32),
  deleteComment: (s = 16) => svg(s, [P("M3 4h12v8H9l-3 3v-3H3z"), P("M12 12l5 5M17 12l-5 5", { stroke: RED }, "x")]),
  prevComment: (s = 16) => svg(s, [P("M5 4h12v8h-6l-3 3v-3H5z"), P("M1 9h4M1 9l1.5-1.5M1 9l1.5 1.5", { stroke: BLUE }, "a")]),
  nextComment: (s = 16) => svg(s, [P("M3 4h12v8H9l-3 3v-3H3z"), P("M15 9h4M19 9l-1.5-1.5M19 9l-1.5 1.5", { stroke: BLUE }, "a")]),
  showComments: (s = 32) => svg(s, [P("M5 6h17v12H12l-5 4v-4H5z"), P("M15 12h12v10h-3v3l-3-3h-6z", { stroke: BLUE }, "b")], 32),
  compare: (s = 32) => svg(s, [P("M4 6h10v20H4zM18 6h10v20H18z"), P("M14 16h4", { stroke: BLUE }, "c")], 32),
  protect: (s = 32) => svg(s, [<rect key="b" x="8" y="14" width="16" height="13" rx="2" {...st} />, P("M11 14v-4a5 5 0 0 1 10 0v4")], 32),
  readMode: (s = 16) => svg(s, [P("M2 4h7v12H2zM11 4h7v12h-7z")]),
  printLayout: (s = 16) => svg(s, [P("M5 2h10v16H5z"), P("M7 6h6M7 9h6M7 12h4", { stroke: BLUE }, "l")]),
  webLayout: (s = 16) => svg(s, [<circle key="c" cx="10" cy="10" r="7" {...st} />, P("M3 10h14M10 3c3 3 3 11 0 14M10 3c-3 3-3 11 0 14")]),
  focus: (s = 16) => svg(s, [P("M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4")]),
  ruler: (s = 16) => svg(s, [<rect key="r" x="2" y="7" width="16" height="6" {...st} />, P("M5 7v2M8 7v3M11 7v2M14 7v3")]),
  navPane: (s = 16) => svg(s, [P("M2 3h16v14H2zM7 3v14"), P("M3.5 6h2M3.5 9h2M3.5 12h2", { stroke: BLUE }, "n")]),
  check: (s = 12) => svg(s, [P("M4 10l4 4 8-9", { strokeWidth: 1.6 })]),
  more: (s = 16) => svg(s, [<circle key="a" cx="4" cy="10" r="1.3" fill={G} />, <circle key="b" cx="10" cy="10" r="1.3" fill={G} />, <circle key="c" cx="16" cy="10" r="1.3" fill={G} />]),
  send: (s = 16) => svg(s, [<path key="s" d="M3 3l15 7-15 7 2.5-7z" fill="#fff" stroke="#fff" strokeWidth="0.6" />]),
  calendar: (s = 14) => svg(s, [<rect key="b" x="3" y="4" width="14" height="13" rx="1.5" {...st} />, P("M3 8h14M7 2.5v3M13 2.5v3")]),
  pdf: (s = 32) =>
    svg(s, [<path key="p" d="M8 3h12l6 6v20H8z" fill="#fff" stroke="#8a8a8a" />, <rect key="b" x="4" y="14" width="16" height="10" rx="1.5" fill="#D13438" />, <text key="t" x="6.2" y="21.8" fontSize="6.6" fontWeight="700" fontFamily="Segoe UI" fill="#fff">PDF</text>], 32),
  docFile: (s = 26) =>
    svg(s, [<path key="p" d="M8 3h12l7 7v19H8z" fill="#fff" stroke="#8a8a8a" />, <rect key="b" x="3" y="12" width="14" height="14" rx="2" fill={BLUE} />, <path key="w" d="M5.4 15.5h1.6l.8 3.9 1-3.9h1.3l1 3.9.8-3.9h1.6l-1.6 6.7h-1.4l-1-4-1.1 4H7z" fill="#fff" />], 32),
  templateFile: (s = 26) =>
    svg(s, [<path key="p" d="M8 3h12l7 7v19H8z" fill="#fff" stroke="#8a8a8a" strokeDasharray="2 1.2" />, <rect key="b" x="3" y="12" width="14" height="14" rx="2" fill={BLUE} />, <path key="w" d="M5.4 15.5h1.6l.8 3.9 1-3.9h1.3l1 3.9.8-3.9h1.6l-1.6 6.7h-1.4l-1-4-1.1 4H7z" fill="#fff" />], 32),
};
