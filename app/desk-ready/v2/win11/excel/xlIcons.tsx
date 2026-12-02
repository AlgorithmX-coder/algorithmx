/* Icons for the practice Excel, drawn here in the Fluent style of the
 * 2024-2026 ribbon: thin dark-grey outlines with small coloured accents.
 * Our own drawings, not Microsoft's artwork. */

import type { ReactElement } from "react";

const G = "#424242";
const BLUE = "#1E6FD0";
const GREEN = "#107C41";
const RED = "#D13438";
const YEL = "#F2C811";

type El = ReactElement;
const svg = (s: number, body: El | El[], vb = 20) => (
  <svg width={s} height={s} viewBox={`0 0 ${vb} ${vb}`} aria-hidden="true" focusable="false" style={{ display: "block", flex: "none" }}>
    {body}
  </svg>
);
const st = { fill: "none", stroke: G, strokeWidth: 1.1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const P = (d: string, extra: Record<string, unknown> = {}, k?: string) => <path key={k ?? d} d={d} {...st} {...extra} />;

/** The app mark: a green tile with a sheet and an X. */
export function ExcelMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ display: "block", flex: "none" }}>
      <rect x="9" y="3" width="20" height="26" rx="2.5" fill="#21A366" />
      <path d="M9 9h20v7H9z" fill="#33C481" />
      <path d="M9 16h20v7H9z" fill="#107C41" />
      <path d="M19 3h7.5A2.5 2.5 0 0 1 29 5.5V9H19z" fill="#33C481" />
      <path d="M19 23h10v3.5a2.5 2.5 0 0 1-2.5 2.5H19z" fill="#185C37" />
      <rect x="2" y="8" width="16" height="16" rx="2" fill="#107C41" />
      <path d="M6.2 12h2.6l1.7 3 1.7-3h2.5l-2.9 4 3 4h-2.6l-1.8-3.1L8.6 20H6.1l3-4z" fill="#fff" />
    </svg>
  );
}

export const XI = {
  chevron: (s = 10) => svg(s, P("M5 8l5 5 5-5", { strokeWidth: 1.4 })),
  chevronUp: (s = 10) => svg(s, P("M5 12l5-5 5 5", { strokeWidth: 1.4 })),
  chevronRight: (s = 10) => svg(s, P("M8 5l5 5-5 5", { strokeWidth: 1.4 })),
  chevronLeft: (s = 10) => svg(s, P("M12 5l-5 5 5 5", { strokeWidth: 1.4 })),
  launcher: (s = 10) => svg(s, [P("M4 4h12v12", { strokeWidth: 1.2 }, "a"), P("M8 12l8-8M10 16h6v-6", { strokeWidth: 1.2 }, "b")]),
  undo: (s = 20) => svg(s, [P("M5 8h7.5a4 4 0 0 1 0 8H9", {}, "a"), P("M8 5L5 8l3 3", {}, "b")]),
  redo: (s = 20) => svg(s, [P("M15 8H7.5a4 4 0 0 0 0 8H11", {}, "a"), P("M12 5l3 3-3 3", {}, "b")]),
  save: (s = 20) => svg(s, [P("M4.5 3.5h9l3 3v10a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1z", {}, "a"), P("M7 3.5v4h6v-4M6.5 17.5v-5h7v5", {}, "b")]),
  search: (s = 16) => svg(s, [<circle key="c" cx="8.5" cy="8.5" r="5" {...st} />, P("M12.2 12.2L17 17", {}, "l")]),
  paste: (s = 32) =>
    svg(
      s,
      [
        <rect key="b" x="5" y="5" width="16" height="22" rx="1.5" fill="#E8C78F" stroke="#8A6A33" strokeWidth="1" />,
        <rect key="c" x="9" y="3" width="8" height="5" rx="1" fill="#fff" stroke={G} strokeWidth="1" />,
        <rect key="p" x="13" y="12" width="14" height="17" rx="1" fill="#fff" stroke={G} strokeWidth="1" />,
        <path key="l" d="M16 17h8M16 20h8M16 23h5" stroke="#8a8a8a" strokeWidth="1" />,
      ],
      32,
    ),
  cut: (s = 16) => svg(s, [<circle key="a" cx="6" cy="14.5" r="2.5" {...st} />, <circle key="b" cx="14" cy="14.5" r="2.5" {...st} />, P("M7.5 12.5L14 3M12.5 12.5L6 3", {}, "c")]),
  copy: (s = 16) => svg(s, [<rect key="a" x="7" y="6" width="9" height="11" rx="1.2" {...st} />, P("M13 6V4.5A1.2 1.2 0 0 0 11.8 3.3H5.2A1.2 1.2 0 0 0 4 4.5v9a1.2 1.2 0 0 0 1.2 1.2H7", {}, "b")]),
  painter: (s = 16) => svg(s, [<rect key="a" x="4" y="3" width="11" height="5" rx="1" fill="#FFD56B" stroke={G} strokeWidth="1.1" />, P("M15 5.5h1.5v4H10v2.5", {}, "b"), <rect key="c" x="8.8" y="12" width="2.4" height="5.5" rx="0.6" fill={G} />]),
  growFont: (s = 16) => svg(s, [<text key="t" x="1" y="16" fontSize="13" fontFamily="Segoe UI" fill={G}>A</text>, P("M13 6l2.5-3L18 6", {}, "c")]),
  shrinkFont: (s = 16) => svg(s, [<text key="t" x="1" y="16" fontSize="11" fontFamily="Segoe UI" fill={G}>A</text>, P("M12.5 3.5L15 6.5l2.5-3", {}, "c")]),
  bold: (s = 16) => svg(s, <text x="4.5" y="15.5" fontSize="14" fontWeight="700" fontFamily="Segoe UI" fill={G}>B</text>),
  italic: (s = 16) => svg(s, <text x="6" y="15.5" fontSize="14" fontStyle="italic" fontFamily="Georgia, serif" fill={G}>I</text>),
  underline: (s = 16) => svg(s, [<text key="t" x="4.5" y="13.5" fontSize="13" fontFamily="Segoe UI" fill={G}>U</text>, P("M4.5 16.5h11", {}, "u")]),
  borders: (s = 16) => svg(s, [<rect key="a" x="3.5" y="3.5" width="13" height="13" {...st} strokeDasharray="1.5 1.6" />, P("M3.5 16.5h13", { strokeWidth: 1.6 }, "b")]),
  fillColor: (color = YEL, s = 16) =>
    svg(s, [P("M4 9.5l5.5-5.5 5 5-5.5 5.5a1 1 0 0 1-1.4 0L4 10.9a1 1 0 0 1 0-1.4z", {}, "a"), P("M9.5 4L8 2.5", {}, "b"), P("M16 11.5s1.5 1.8 1.5 2.8a1.5 1.5 0 0 1-3 0c0-1 1.5-2.8 1.5-2.8z", { fill: G, strokeWidth: 0.6 }, "c"), <rect key="d" x="2" y="16.6" width="16" height="2.8" fill={color} />]),
  fontColor: (color = RED, s = 16) => svg(s, [P("M5.5 14L10 3l4.5 11M7.2 10h5.6", { strokeWidth: 1.3 }, "a"), <rect key="d" x="2" y="16.6" width="16" height="2.8" fill={color} />]),
  alignTop: (s = 16) => svg(s, [P("M3 3.5h14", {}, "a"), P("M6.5 6.5h7M6.5 9.5h7M6.5 12.5h7", { stroke: "#888" }, "b")]),
  alignMiddle: (s = 16) => svg(s, [P("M6.5 6.5h7M6.5 13.5h7", { stroke: "#888" }, "b"), P("M3 10h14", {}, "a")]),
  alignBottom: (s = 16) => svg(s, [P("M6.5 7.5h7M6.5 10.5h7M6.5 13.5h7", { stroke: "#888" }, "b"), P("M3 16.5h14", {}, "a")]),
  orientation: (s = 16) => svg(s, [<text key="t" x="2" y="14" fontSize="9" fontFamily="Segoe UI" fill={G} transform="rotate(-35 8 10)">ab</text>, P("M12 15l4-7M16 8l-3 .3M16 8l.6 2.9", {}, "a")]),
  wrap: (s = 16) => svg(s, [P("M3 4.5h14M3 8.5h11.5a2.5 2.5 0 0 1 0 5H10", {}, "a"), P("M11.5 11.5L9.5 13.5l2 2M3 12.5h4M3 16.5h4", {}, "b")]),
  alignLeft: (s = 16) => svg(s, P("M3 4.5h14M3 8.5h9M3 12.5h14M3 16.5h9")),
  alignCenter: (s = 16) => svg(s, P("M3 4.5h14M5.5 8.5h9M3 12.5h14M5.5 16.5h9")),
  alignRight: (s = 16) => svg(s, P("M3 4.5h14M8 8.5h9M3 12.5h14M8 16.5h9")),
  indentDec: (s = 16) => svg(s, [P("M3 4.5h14M9 8.5h8M9 12.5h8M3 16.5h14", {}, "a"), P("M6 8L3.5 10.5 6 13", { stroke: BLUE }, "b")]),
  indentInc: (s = 16) => svg(s, [P("M3 4.5h14M9 8.5h8M9 12.5h8M3 16.5h14", {}, "a"), P("M3.5 8L6 10.5 3.5 13", { stroke: BLUE }, "b")]),
  merge: (s = 16) => svg(s, [<rect key="a" x="2.5" y="5" width="15" height="10" {...st} />, P("M5.5 10h9M5.5 10l2-2M5.5 10l2 2M14.5 10l-2-2M14.5 10l-2 2", { stroke: BLUE }, "b")]),
  accounting: (s = 16) => svg(s, [<text key="t" x="4" y="14" fontSize="13" fontFamily="Segoe UI" fill={G}>£</text>, <rect key="r" x="2" y="15.5" width="12" height="2" rx="0.5" fill={GREEN} />]),
  percent: (s = 16) => svg(s, <text x="3" y="15" fontSize="14" fontFamily="Segoe UI" fill={G}>%</text>),
  comma: (s = 16) => svg(s, <text x="7" y="13" fontSize="18" fontWeight="700" fontFamily="Segoe UI" fill={G}>,</text>),
  incDec: (s = 16) => svg(s, [<text key="a" x="0" y="8" fontSize="7" fontFamily="Segoe UI" fill={G}>←.0</text>, <text key="b" x="4" y="17" fontSize="7" fontFamily="Segoe UI" fill={G}>.00</text>]),
  decDec: (s = 16) => svg(s, [<text key="a" x="0" y="8" fontSize="7" fontFamily="Segoe UI" fill={G}>.00</text>, <text key="b" x="4" y="17" fontSize="7" fontFamily="Segoe UI" fill={G}>→.0</text>]),
  autosum: (s = 16) => svg(s, P("M15 4.5H5l5 5.5-5 5.5h10", { strokeWidth: 1.4 })),
  fillDown: (s = 16) => svg(s, [<rect key="a" x="3" y="3" width="14" height="14" rx="1" {...st} />, P("M10 6v8M7 11l3 3 3-3", { stroke: BLUE }, "b")]),
  eraser: (s = 16) => svg(s, [P("M8.5 16.5h8M3.5 12l7-7.5a1.5 1.5 0 0 1 2.1 0l3 3a1.5 1.5 0 0 1 0 2.1L10 16.5H7.5z", {}, "a"), P("M6 9.5l5 5", { stroke: "#C239B3" }, "b")]),
  sortFilter: (s = 32) =>
    svg(
      s,
      [<text key="a" x="2" y="12" fontSize="9" fontFamily="Segoe UI" fill={BLUE}>A</text>, <text key="b" x="2" y="24" fontSize="9" fontFamily="Segoe UI" fill={G}>Z</text>, P("M12 5v20M9 22l3 3 3-3", { strokeWidth: 1.4 }, "c"), P("M17 7h12l-4.5 6v7l-3 2v-9z", { strokeWidth: 1.3 }, "d")],
      32,
    ),
  findSelect: (s = 32) => svg(s, [<circle key="a" cx="17" cy="13" r="7" {...st} strokeWidth={1.5} />, P("M12 18l-7 7", { strokeWidth: 2.2 }, "b")], 32),
  analyze: (s = 32) => svg(s, [<rect key="a" x="4" y="4" width="24" height="24" rx="2" {...st} strokeWidth={1.3} />, P("M9 22v-5M14 22v-9M19 22v-7", { stroke: BLUE, strokeWidth: 2.2 }, "b"), <circle key="c" cx="23" cy="10" r="3" {...st} />]),
  condFmt: (s = 32) =>
    svg(
      s,
      [
        <rect key="a" x="4" y="5" width="24" height="22" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />,
        <rect key="b" x="5" y="6" width="11" height="6" fill={RED} />,
        <rect key="c" x="16" y="12.5" width="11" height="6.5" fill="#5B9BD5" />,
        <rect key="d" x="5" y="19.5" width="11" height="6.5" fill={RED} opacity="0.7" />,
        P("M4 12h24M4 19h24M16 5v22", { strokeWidth: 1 }, "e"),
      ],
      32,
    ),
  formatTable: (s = 32) =>
    svg(
      s,
      [<rect key="a" x="4" y="5" width="24" height="22" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />, <rect key="b" x="4.5" y="5.5" width="23" height="5" fill="#156082" />, <rect key="c" x="4.5" y="15.5" width="23" height="5" fill="#C1E4F5" />, P("M4 10.5h24M4 15.5h24M4 20.5h24M12 5v22M20 5v22", { strokeWidth: 0.9 }, "d")],
      32,
    ),
  cellStyles: (s = 32) => svg(s, [<rect key="a" x="4" y="7" width="20" height="18" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />, <rect key="b" x="8" y="11" width="12" height="7" fill="#C6EFCE" stroke={GREEN} strokeWidth="1" />, P("M22 6l5 5-7 7-5-1 1-4z", { fill: "#FFD56B", stroke: G }, "c")], 32),
  insertCells: (s = 32) => svg(s, [<rect key="a" x="5" y="5" width="22" height="20" rx="1" {...st} strokeWidth={1.1} />, P("M5 11.7h22M5 18.3h22M12.3 5v20M19.7 5v20", { strokeWidth: 0.9 }, "b"), <rect key="c" x="12.8" y="12.2" width="6.4" height="5.6" fill={GREEN} opacity="0.75" />, P("M24 2v6M21 5h6", { stroke: GREEN, strokeWidth: 1.6 }, "d")], 32),
  deleteCells: (s = 32) => svg(s, [<rect key="a" x="5" y="5" width="22" height="20" rx="1" {...st} strokeWidth={1.1} />, P("M5 11.7h22M5 18.3h22M12.3 5v20M19.7 5v20", { strokeWidth: 0.9 }, "b"), <rect key="c" x="12.8" y="12.2" width="6.4" height="5.6" fill="#fff" />, P("M21.5 2.5l5 5M26.5 2.5l-5 5", { stroke: RED, strokeWidth: 1.6 }, "d")], 32),
  formatCells: (s = 32) => svg(s, [<rect key="a" x="5" y="5" width="22" height="20" rx="1" {...st} strokeWidth={1.1} />, P("M5 11.7h22M5 18.3h22M12.3 5v20M19.7 5v20", { strokeWidth: 0.9 }, "b"), <rect key="c" x="12.8" y="5.5" width="6.4" height="19" fill="#5B9BD5" opacity="0.55" />], 32),
  table: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="24" height="20" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />, <rect key="b" x="4.5" y="6.5" width="23" height="4.5" fill="#156082" />, P("M4 11h24M4 16h24M4 21h24M12 6v20M20 6v20", { strokeWidth: 0.9 }, "c")], 32),
  pivot: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="24" height="20" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />, P("M4 11h24M11 6v20", { strokeWidth: 1 }, "b"), P("M16 16h7M23 16l-2-2M23 16l-2 2", { stroke: BLUE, strokeWidth: 1.3 }, "c")], 32),
  recCharts: (s = 32) => svg(s, [<rect key="a" x="3" y="4" width="26" height="24" rx="2" fill="#fff" stroke={G} strokeWidth="1.1" />, P("M8 23v-6M13 23v-10M18 23v-7M23 23v-12", { stroke: BLUE, strokeWidth: 3 }, "b"), P("M23 4.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.3 1.3.4-2.6-1.9-1.8 2.6-.4z", { fill: YEL, stroke: "#B58900", strokeWidth: 0.7 }, "c")], 32),
  colChart: (s = 20) => svg(s, [P("M3 17h14", {}, "a"), <rect key="b" x="4.5" y="9" width="3" height="8" fill={BLUE} />, <rect key="c" x="8.7" y="5" width="3" height="12" fill={BLUE} />, <rect key="d" x="12.9" y="11" width="3" height="6" fill={BLUE} />]),
  barChart: (s = 20) => svg(s, [P("M3 3v14", {}, "a"), <rect key="b" x="3" y="4.5" width="9" height="3" fill={BLUE} />, <rect key="c" x="3" y="8.7" width="13" height="3" fill={BLUE} />, <rect key="d" x="3" y="12.9" width="6" height="3" fill={BLUE} />]),
  lineChart: (s = 20) => svg(s, [P("M3 3v14h14", {}, "a"), P("M4.5 13l4-5 3.5 3 5-6", { stroke: BLUE, strokeWidth: 1.6 }, "b")]),
  pieChart: (s = 20) => svg(s, [<circle key="a" cx="10" cy="10" r="7" fill="#C1E4F5" stroke={G} strokeWidth="1" />, P("M10 10V3a7 7 0 0 1 6.6 9.3z", { fill: BLUE, stroke: G, strokeWidth: 1 }, "b")]),
  otherChart: (s = 20) => svg(s, [P("M3 17h14", {}, "a"), <circle key="b" cx="7" cy="12" r="2" fill={BLUE} />, <circle key="c" cx="12" cy="8" r="2.5" fill={GREEN} />, <circle key="d" cx="15" cy="13" r="1.5" fill={RED} />]),
  picture: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="24" height="20" rx="2" fill="#fff" stroke={G} strokeWidth="1.1" />, P("M4 22l7-7 5 5 4-4 8 8", { stroke: GREEN, strokeWidth: 1.4 }, "b"), <circle key="c" cx="21" cy="12" r="2.5" fill={YEL} />], 32),
  shapes: (s = 32) => svg(s, [<circle key="a" cx="12" cy="13" r="7" fill="#C1E4F5" stroke={G} strokeWidth="1" />, <rect key="b" x="14" y="14" width="13" height="12" fill="#fff" stroke={G} strokeWidth="1" />], 32),
  comment: (s = 32) => svg(s, P("M6 7h20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H14l-6 5v-5H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z", { strokeWidth: 1.3 }), 32),
  link: (s = 32) => svg(s, [P("M14 18l4-4", { strokeWidth: 1.5 }, "a"), P("M12 14l-3 3a3.5 3.5 0 0 0 5 5l3-3M20 18l3-3a3.5 3.5 0 0 0-5-5l-3 3", { strokeWidth: 1.5 }, "b")], 32),
  textBox: (s = 32) => svg(s, [<rect key="a" x="5" y="6" width="22" height="20" {...st} strokeWidth={1.1} />, <text key="t" x="10" y="21" fontSize="13" fontFamily="Segoe UI" fill={G}>A</text>], 32),
  symbol: (s = 32) => svg(s, <text x="7" y="24" fontSize="20" fontFamily="Segoe UI" fill={G}>Ω</text>, 32),
  fx: (s = 32) => svg(s, <text x="5" y="22" fontSize="16" fontStyle="italic" fontFamily="Cambria, Georgia, serif" fill={G}>fx</text>, 32),
  fxSmall: (s = 16) => svg(s, <text x="2" y="14.5" fontSize="12" fontStyle="italic" fontFamily="Cambria, Georgia, serif" fill={G}>fx</text>),
  book: (s = 32) => svg(s, [P("M6 6h8a2 2 0 0 1 2 2v17a2 2 0 0 0-2-2H6zM26 6h-8a2 2 0 0 0-2 2v17a2 2 0 0 1 2-2h8z", { strokeWidth: 1.2 }, "a")], 32),
  money: (s = 32) => svg(s, [<rect key="a" x="4" y="9" width="24" height="15" rx="2" {...st} strokeWidth={1.2} />, <text key="t" x="12.5" y="21" fontSize="11" fontFamily="Segoe UI" fill={GREEN}>£</text>], 32),
  logic: (s = 32) => svg(s, [<text key="t" x="7" y="22" fontSize="14" fontWeight="600" fontFamily="Segoe UI" fill={BLUE}>?</text>, <rect key="a" x="4" y="6" width="24" height="20" rx="2" {...st} strokeWidth={1.1} />], 32),
  textFn: (s = 32) => svg(s, [<text key="t" x="6" y="22" fontSize="13" fontFamily="Segoe UI" fill={G}>Aa</text>, <rect key="a" x="4" y="6" width="24" height="20" rx="2" {...st} strokeWidth={1.1} />], 32),
  clock: (s = 32) => svg(s, [<circle key="a" cx="16" cy="16" r="10" {...st} strokeWidth={1.2} />, P("M16 10v6l4 3", { strokeWidth: 1.3 }, "b")], 32),
  lookup: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="17" height="20" rx="1.5" {...st} strokeWidth={1.1} />, <circle key="b" cx="21" cy="18" r="5" {...st} fill="#fff" strokeWidth={1.3} />, P("M24.5 21.5l4 4", { strokeWidth: 2 }, "c")], 32),
  math: (s = 32) => svg(s, <text x="5" y="23" fontSize="16" fontFamily="Cambria, Georgia, serif" fill={G}>θ</text>, 32),
  more: (s = 32) => svg(s, [<circle key="a" cx="9" cy="16" r="2" fill={G} />, <circle key="b" cx="16" cy="16" r="2" fill={G} />, <circle key="c" cx="23" cy="16" r="2" fill={G} />], 32),
  showFormulas: (s = 20) => svg(s, [<text key="t" x="2" y="15" fontSize="11" fontStyle="italic" fontFamily="Cambria, Georgia, serif" fill={G}>fx</text>, <rect key="a" x="12" y="5" width="6" height="11" {...st} />]),
  freeze: (s = 32) => svg(s, [<rect key="a" x="4" y="5" width="24" height="22" rx="1" fill="#fff" stroke={G} strokeWidth="1.1" />, <rect key="b" x="4.5" y="5.5" width="23" height="5" fill="#C1E4F5" />, <rect key="c" x="4.5" y="5.5" width="6" height="21" fill="#C1E4F5" />, P("M4 10.5h24M10.5 5v22", { stroke: BLUE, strokeWidth: 1.4 }, "d")], 32),
  zoom: (s = 32) => svg(s, [<circle key="a" cx="14" cy="14" r="8" {...st} strokeWidth={1.4} />, P("M20 20l7 7M10 14h8M14 10v8", { strokeWidth: 1.6 }, "b")], 32),
  zoom100: (s = 32) => svg(s, [<rect key="a" x="4" y="7" width="24" height="18" rx="2" {...st} strokeWidth={1.1} />, <text key="t" x="7" y="20" fontSize="9" fontFamily="Segoe UI" fill={G}>100</text>], 32),
  gridView: (s = 32) => svg(s, [<rect key="a" x="5" y="5" width="22" height="22" {...st} strokeWidth={1.1} />, P("M5 12.3h22M5 19.7h22M12.3 5v22M19.7 5v22", { strokeWidth: 0.9 }, "b")], 32),
  pageLayoutView: (s = 32) => svg(s, [<rect key="a" x="7" y="4" width="18" height="24" rx="1" {...st} strokeWidth={1.1} />, P("M10 9h12M10 13h12M10 17h12", { stroke: "#999" }, "b")], 32),
  pageBreak: (s = 32) => svg(s, [<rect key="a" x="7" y="4" width="18" height="24" rx="1" {...st} strokeWidth={1.1} />, P("M5 16h22", { stroke: BLUE, strokeDasharray: "2 2" }, "b")], 32),
  window: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="24" height="20" rx="2" {...st} strokeWidth={1.1} />, P("M4 11h24", {}, "b")], 32),
  spell: (s = 32) => svg(s, [<text key="t" x="4" y="17" fontSize="11" fontFamily="Segoe UI" fill={G}>abc</text>, P("M8 22l4 4 10-10", { stroke: BLUE, strokeWidth: 1.6 }, "b")], 32),
  lock: (s = 32) => svg(s, [<rect key="a" x="8" y="14" width="16" height="12" rx="2" {...st} strokeWidth={1.2} />, P("M11 14v-3a5 5 0 0 1 10 0v3", { strokeWidth: 1.2 }, "b")], 32),
  help: (s = 32) => svg(s, [<circle key="a" cx="16" cy="16" r="11" {...st} strokeWidth={1.2} />, <text key="t" x="12" y="21" fontSize="14" fontFamily="Segoe UI" fill={BLUE}>?</text>], 32),
  pen: (s = 32) => svg(s, P("M7 25l2-6 12-12 4 4-12 12zM19 9l4 4", { strokeWidth: 1.3 }), 32),
  theme: (s = 32) => svg(s, [<rect key="a" x="5" y="6" width="22" height="20" rx="2" {...st} strokeWidth={1.1} />, <rect key="b" x="8" y="9" width="7" height="7" fill={BLUE} />, <rect key="c" x="17" y="9" width="7" height="7" fill={GREEN} />, <rect key="d" x="8" y="18" width="7" height="5" fill={YEL} />], 32),
  margins: (s = 32) => svg(s, [<rect key="a" x="7" y="4" width="18" height="24" rx="1" {...st} strokeWidth={1.1} />, P("M7 9h18M7 23h18M11 4v24M21 4v24", { stroke: BLUE, strokeWidth: 0.8 }, "b")], 32),
  orient: (s = 32) => svg(s, [<rect key="a" x="5" y="9" width="22" height="16" rx="1" {...st} strokeWidth={1.1} />, <rect key="b" x="10" y="4" width="12" height="16" rx="1" {...st} fill="#fff" strokeWidth={1.1} />], 32),
  printArea: (s = 32) => svg(s, [<rect key="a" x="7" y="4" width="18" height="24" rx="1" {...st} strokeWidth={1.1} />, <rect key="b" x="10" y="8" width="12" height="10" fill="none" stroke={BLUE} strokeDasharray="2 1.5" />], 32),
  dataGet: (s = 32) => svg(s, [<rect key="a" x="4" y="9" width="18" height="17" rx="1" {...st} strokeWidth={1.1} />, P("M22 8h6v6M28 8l-8 8", { stroke: GREEN, strokeWidth: 1.5 }, "b")], 32),
  refresh: (s = 32) => svg(s, [P("M24 11a9 9 0 1 0 1.5 8", { strokeWidth: 1.4 }, "a"), P("M25 5v6h-6", { strokeWidth: 1.4 }, "b")], 32),
  sortAZ: (s = 20) => svg(s, [<text key="a" x="1" y="8" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>A</text>, <text key="b" x="1" y="17" fontSize="7" fontFamily="Segoe UI" fill={G}>Z</text>, P("M13 3.5v13M10.5 14l2.5 2.5 2.5-2.5", { strokeWidth: 1.2 }, "c")]),
  sortZA: (s = 20) => svg(s, [<text key="a" x="1" y="8" fontSize="7" fontFamily="Segoe UI" fill={G}>Z</text>, <text key="b" x="1" y="17" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>A</text>, P("M13 3.5v13M10.5 14l2.5 2.5 2.5-2.5", { strokeWidth: 1.2 }, "c")]),
  sortBig: (s = 32) => svg(s, [<rect key="a" x="4" y="6" width="16" height="20" rx="1" {...st} strokeWidth={1.1} />, <text key="t" x="7" y="14" fontSize="7" fontFamily="Segoe UI" fill={BLUE}>A Z</text>, <text key="u" x="7" y="23" fontSize="7" fontFamily="Segoe UI" fill={G}>Z A</text>, P("M25 7v18M22 22l3 3 3-3", { strokeWidth: 1.3 }, "c")], 32),
  filter: (s = 32) => svg(s, P("M6 7h20l-7.5 9.5v8l-5 3v-11z", { strokeWidth: 1.4 }), 32),
  filterSmall: (s = 16) => svg(s, P("M3.5 4h13l-5 6v5l-3 1.8V10z", { strokeWidth: 1.2 })),
  clearFilter: (s = 16) => svg(s, [P("M3.5 4h13l-5 6v5l-3 1.8V10z", { strokeWidth: 1.2 }, "a"), P("M13 13l4 4M17 13l-4 4", { stroke: RED, strokeWidth: 1.3 }, "b")]),
  textToCols: (s = 32) => svg(s, [<rect key="a" x="4" y="7" width="11" height="18" {...st} strokeWidth={1.1} />, <rect key="b" x="17" y="7" width="11" height="18" {...st} strokeWidth={1.1} />, P("M12 16h8M18 14l2 2-2 2", { stroke: BLUE, strokeWidth: 1.3 }, "c")], 32),
  flash: (s = 20) => svg(s, P("M11 2L5 11h4.5L8 18l7-10h-4.5z", { fill: YEL, stroke: "#B58900", strokeWidth: 0.8 })),
  dup: (s = 20) => svg(s, [<rect key="a" x="3" y="3" width="10" height="11" {...st} />, <rect key="b" x="7" y="6" width="10" height="11" {...st} fill="#fff" />, P("M10 10l4 4M14 10l-4 4", { stroke: RED, strokeWidth: 1.2 }, "c")]),
  validate: (s = 20) => svg(s, [<rect key="a" x="3" y="4" width="14" height="12" {...st} />, P("M6 10l2.5 2.5L14 7", { stroke: GREEN, strokeWidth: 1.5 }, "b")]),
  consolidate: (s = 20) => svg(s, [<rect key="a" x="3" y="3" width="6" height="6" {...st} />, <rect key="b" x="3" y="11" width="6" height="6" {...st} />, P("M10 6h3v8h-3M13 10h4", { stroke: BLUE }, "c")]),
  close: (s = 12) => svg(s, P("M5 5l10 10M15 5L5 15", { strokeWidth: 1.4 })),
  cross: (s = 16) => svg(s, P("M5 5l10 10M15 5L5 15", { strokeWidth: 1.6, stroke: "#616161" })),
  tick: (s = 16) => svg(s, P("M4 10.5l4 4 8-9", { strokeWidth: 1.6, stroke: "#616161" })),
  plus: (s = 16) => svg(s, P("M10 4v12M4 10h12", { strokeWidth: 1.4 })),
  minus: (s = 12) => svg(s, P("M4 10h12", { strokeWidth: 1.6 })),
  dropdown: (s = 10) => svg(s, <path d="M5 7.5h10L10 13z" fill={G} />),
  filterBtn: (s = 12) => svg(s, <path d="M5 7.5h10L10 13z" fill="#505050" />),
  filterOn: (s = 12) => svg(s, [<path key="a" d="M3 4h10l-4 5v4l-2 1V9z" fill="#505050" />, <path key="b" d="M13 11l2.5 2.5L18 11" stroke="#505050" fill="none" strokeWidth="1.2" />]),
  sortedUp: (s = 12) => svg(s, [<path key="a" d="M4 8h8l-4 5z" fill="#505050" />, P("M15 15V5M13 7l2-2 2 2", { stroke: "#505050" }, "b")]),
  normalView: (s = 16) => svg(s, [<rect key="a" x="3" y="3.5" width="14" height="13" {...st} />, P("M3 8h14M3 12.5h14M8 3.5v13M12.5 3.5v13", { strokeWidth: 0.8 }, "b")]),
  layoutView: (s = 16) => svg(s, [<rect key="a" x="4.5" y="2.5" width="11" height="15" {...st} />, P("M7 6h6M7 9h6", { strokeWidth: 0.9 }, "b")]),
  breakView: (s = 16) => svg(s, [<rect key="a" x="4.5" y="2.5" width="11" height="15" {...st} />, P("M3 10h14", { stroke: BLUE, strokeDasharray: "1.5 1.5" }, "b")]),
  display: (s = 16) => svg(s, [<rect key="a" x="2.5" y="4" width="15" height="10" rx="1" {...st} />, P("M7 17h6M10 14v3", {}, "b")]),
  access: (s = 16) => svg(s, [<circle key="a" cx="10" cy="4" r="1.6" fill={G} />, P("M4 7.5l6 1.2 6-1.2M10 8.7v4l-3 4.8M10 12.7l3 4.8", { strokeWidth: 1.2 }, "b")]),
  comments: (s = 16) => svg(s, P("M3.5 4.5h13a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H9l-4 3v-3H3.5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1z")),
  share: (s = 16) => svg(s, [P("M8 12.5l9-8M17 4.5h-5M17 4.5v5", { stroke: "#fff", strokeWidth: 1.3 }, "a"), P("M14 12v3.5a1 1 0 0 1-1 1H4.5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1H8", { stroke: "#fff", strokeWidth: 1.3 }, "b")]),
  diamond: (s = 18) => svg(s, P("M10 3l7 7-7 7-7-7z", { stroke: "#fff", strokeWidth: 1.3 })),
  newDoc: (s = 32) => svg(s, [P("M8 4h11l6 6v18H8z", { strokeWidth: 1.2 }, "a"), P("M19 4v6h6", { strokeWidth: 1.2 }, "b")], 32),
  folder: (s = 24) => svg(s, [<path key="a" d="M2.5 5.5h6l2 2h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-16a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1z" fill="#FFCA28" stroke="#C99400" strokeWidth="0.8" />], 22),
  back: (s = 32) => svg(s, [<circle key="a" cx="16" cy="16" r="13" fill="none" stroke="#fff" strokeWidth="1.4" />, P("M18 10l-6 6 6 6", { stroke: "#fff", strokeWidth: 1.8 }, "b")], 32),
  home: (s = 20) => svg(s, P("M3.5 9.5L10 4l6.5 5.5V16a1 1 0 0 1-1 1H12v-4.5H8V17H4.5a1 1 0 0 1-1-1z")),
  file: (s = 20) => svg(s, [P("M5 2.5h7l4 4v11H5z", {}, "a"), P("M12 2.5v4h4", {}, "b")]),
  open: (s = 20) => svg(s, P("M2.5 5h5l2 2h7v2.5M2.5 5v11l2.5-6.5h13L15.5 16H2.5")),
  info: (s = 20) => svg(s, [<circle key="a" cx="10" cy="10" r="7.5" {...st} />, P("M10 9v5M10 6.5v.2", { strokeWidth: 1.5 }, "b")]),
  printer: (s = 20) => svg(s, [P("M6 7V3h8v4M6 14H3.5V8a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v6H14", {}, "a"), <rect key="b" x="6" y="11" width="8" height="6" {...st} />]),
  shareOut: (s = 20) => svg(s, [P("M8 12l8-8M16 4h-4.5M16 4v4.5", {}, "a"), P("M13 11.5V16H4V7h4.5", {}, "b")]),
  exportIco: (s = 20) => svg(s, [P("M5 2.5h7l4 4v11H5z", {}, "a"), P("M10.5 8v6M8 11.5l2.5 2.5 2.5-2.5", { stroke: BLUE }, "b")]),
  closeDoc: (s = 20) => svg(s, [P("M5 2.5h7l4 4v11H5z", {}, "a"), P("M8 10l4 4M12 10l-4 4", { stroke: RED }, "b")]),
  warn: (s = 32) => svg(s, [<path key="a" d="M16 4L29 27H3z" fill={YEL} stroke="#B58900" strokeWidth="1" />, <path key="b" d="M16 12v7M16 22.5v.5" stroke="#000" strokeWidth="2" strokeLinecap="round" />], 32),
  errorIco: (s = 32) => svg(s, [<circle key="a" cx="16" cy="16" r="13" fill="#C42B1C" />, <path key="b" d="M11 11l10 10M21 11L11 21" stroke="#fff" strokeWidth="2" strokeLinecap="round" />], 32),
  infoIco: (s = 32) => svg(s, [<circle key="a" cx="16" cy="16" r="13" fill="#0F6CBD" />, <path key="b" d="M16 14v8M16 9.5v.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />], 32),
  shield: (s = 18) => svg(s, P("M10 2.5l6 2.5v4.5c0 4-2.6 6.6-6 8-3.4-1.4-6-4-6-8V5z", { stroke: "#835C00", strokeWidth: 1.3 })),
  copilot: (s = 20) =>
    svg(s, [<path key="a" d="M7 3h6a3 3 0 0 1 3 3v4h-3l-2 7H7a3 3 0 0 1-3-3v-4h3z" fill="url(#cpg)" />, <defs key="d"><linearGradient id="cpg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2BB0F2" /><stop offset="0.5" stopColor="#7B61FF" /><stop offset="1" stopColor="#E94C9E" /></linearGradient></defs>]),
};

export type XIName = keyof typeof XI;
