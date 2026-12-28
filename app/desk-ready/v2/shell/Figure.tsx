"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";

/* The v2 whole-picture figure (spec section 5): a drawn copy of the real
 * thing with numbered parts. The numbers sit OUTSIDE the picture, in a tidy
 * column or row, each with the part's name beside it, and a thin leader line
 * with an arrowhead runs from the number to the exact part. A caption names
 * the real product. Under the picture, a legend says what each part does;
 * tapping a row lights that part.
 *
 * The picture is drawn at a fixed design size and the whole figure (picture,
 * labels and lines together, so they always line up) scales to the space it
 * has. When it gets small (a phone) the side labels shrink to just their
 * numbers and the legend carries the names. */

export type Side = "left" | "right" | "top" | "bottom";

export interface FigPart {
  k: string;
  n: number;
  name: string;
  what: string;
  /** Where the arrow points, in picture pixels. */
  at: [number, number];
  side: Side;
  /** The box lit when this part is the subject, in picture pixels. */
  box: [number, number, number, number];
  /** Points the line passes on its way in (picture pixels), when the
   *  straight way in would cross words. With route "elbow" the line leaves
   *  the gutter level with the first point (sides) or straight above or
   *  below it (top and bottom), then runs through each in turn. */
  via?: [number, number][];
  /** This part's own way in, when it differs from the figure's (an elbow
   *  along a gap in a picture whose other lines come in straight). */
  route?: "straight" | "elbow";
}

export const GUT_WIDE = { side: 176, top: 46 };
/* Numbers only (no names): room for the 26px number and, when its part is
 * lit, the 5px ring round it (dr2.css .dr2-fig-label[data-lit]), so no ring
 * is cut off at the edge of the figure. */
export const GUT_TIGHT = { side: 46, top: 46 };
const MIN_GAP_SIDE = 34;

type Placed = FigPart & { lx: number; ly: number; ax: number; ay: number };

/**
 * The leader line as points, from the label to the part. "straight" is one
 * segment. "elbow" never runs slantwise across the picture: it travels in
 * the empty gutter to the picture's edge, level with (or straight above or
 * below) the way in, then goes in square on (through any via points), so
 * the only part inside the picture is the lane the figure chose for it:
 * along a gridline or a gap, never across words.
 */
export function leaderPoints(p: Placed, route: "straight" | "elbow", pic: { x0: number; y0: number; x1: number; y1: number }): [number, number][] {
  const sx = p.side === "left" ? p.lx + 2 : p.side === "right" ? p.lx - 2 : p.lx;
  const end: [number, number] = [p.ax, p.ay];
  if (route === "straight") return [[sx, p.side === "top" ? p.ly + 12 : p.side === "bottom" ? p.ly - 12 : p.ly], end];
  /* an elbow starts right at the label */
  const sy = p.side === "top" ? p.ly + 1 : p.side === "bottom" ? p.ly - 1 : p.ly;
  const via = (p.via ?? []).map(([x, y]) => [x + pic.x0, y + pic.y0] as [number, number]);
  const first = via[0] ?? end;
  const pts: [number, number][] = [[sx, sy]];
  if (p.side === "left" || p.side === "right") {
    const ex = p.side === "left" ? pic.x0 - 6 : pic.x1 + 6;
    pts.push([ex, sy], [ex, first[1]]);
  } else {
    const ey = p.side === "top" ? pic.y0 - 6 : pic.y1 + 6;
    pts.push([sx, ey], [first[0], ey]);
  }
  pts.push(...via, end);
  /* drop points that add nothing (a label already level with its way in) */
  return pts.filter((q, i) => i === 0 || q[0] !== pts[i - 1][0] || q[1] !== pts[i - 1][1]);
}

/** How far short of its part an arrow's tip stops, in picture pixels. */
export const TIP_GAP = 7;

/**
 * Pull the arrow's tip back so it stops TIP_GAP short of what it points to:
 * the edge of the part's box where the last stretch of line enters it, or
 * the point itself when the line never reaches the box. Points in a
 * straight line are merged first, so a short last stretch can still pull
 * back; the last stretch always keeps a few pixels for the arrowhead.
 */
export function withTipGap(pts: [number, number][], box: [number, number, number, number], gap = TIP_GAP): [number, number][] {
  const q: [number, number][] = [];
  for (const p of pts) {
    if (q.length >= 2) {
      const [a, b] = [q[q.length - 2], q[q.length - 1]];
      const cross = (b[0] - a[0]) * (p[1] - b[1]) - (b[1] - a[1]) * (p[0] - b[0]);
      const ahead = (b[0] - a[0]) * (p[0] - b[0]) + (b[1] - a[1]) * (p[1] - b[1]) >= 0;
      if (Math.abs(cross) < 1e-6 && ahead) q.pop();
    }
    q.push(p);
  }
  if (q.length < 2) return q;
  const [ax, ay] = q[q.length - 2];
  const [bx, by] = q[q.length - 1];
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (!len) return q;
  /* where the stretch enters the box (Liang-Barsky clipping) */
  const [x, y, w, h] = box;
  let t0 = 0;
  let t1 = 1;
  let meets = true;
  for (const [p, d] of [
    [-dx, ax - x],
    [dx, x + w - ax],
    [-dy, ay - y],
    [dy, y + h - ay],
  ] as [number, number][]) {
    if (p === 0) {
      if (d < 0) meets = false;
    } else if (p < 0) t0 = Math.max(t0, d / p);
    else t1 = Math.min(t1, d / p);
  }
  if (t0 > t1) meets = false;
  /* starts inside the box, or never reaches it: measure to the point */
  const reach = meets && t0 > 0 ? t0 * len : len;
  const stop = Math.max(reach - gap, Math.min(reach, 4));
  q[q.length - 1] = [ax + (dx / len) * stop, ay + (dy / len) * stop];
  return q;
}

/** Spread labels along one side so none overlap, as close to their part as possible. */
export function spread(wants: number[], min: number, lo: number, hi: number, sizes?: { of: number[]; from: number; to: number }): number[] {
  const order = wants.map((w, i) => ({ w, i })).sort((a, b) => a.w - b.w);
  /* with sizes (labels centred on their spot), a label also stays wholly
   * inside from..to, and two neighbours are far enough apart never to touch */
  const half = (j: number) => (sizes ? sizes.of[order[j].i] / 2 : 0);
  const loOf = (j: number) => (sizes ? Math.max(lo, sizes.from + half(j)) : lo);
  const hiOf = (j: number) => (sizes ? Math.min(hi, sizes.to - half(j)) : hi);
  const gap = (j: number) => (sizes ? Math.max(min, half(j - 1) + half(j) + 12) : min);
  const pos = order.map((o, j) => Math.max(loOf(j), Math.min(hiOf(j), o.w)));
  for (let i = 1; i < pos.length; i++) pos[i] = Math.max(pos[i], pos[i - 1] + gap(i));
  /* pushed past the end: slide the run back */
  const last = pos.length - 1;
  if (pos.length && pos[last] > hiOf(last)) {
    pos[last] = hiOf(last);
    for (let i = last - 1; i >= 0; i--) pos[i] = Math.min(pos[i], pos[i + 1] - gap(i + 1));
  }
  const out = new Array<number>(wants.length);
  order.forEach((o, j) => (out[o.i] = pos[j]));
  return out;
}

/** About how wide a label above or below the picture is: the number disc,
 *  the gap, and the bold name (15px, roughly 8.4px a letter). */
export const labelWidth = (name: string) => 26 + 7 + 6 + Math.ceil(name.length * 8.4);

export function Figure({
  caption,
  width,
  height,
  parts,
  focus,
  children,
  label = "Picture",
  route = "straight",
}: {
  caption: string;
  width: number;
  height: number;
  parts: FigPart[];
  focus?: string[];
  children: ReactNode;
  label?: string;
  /** How leader lines reach their parts (see leaderPoints). */
  route?: "straight" | "elbow";
}) {
  const host = useRef<HTMLDivElement>(null);
  const [cw, setCw] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [tapped, setTapped] = useState<string | null>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const measure = () => {
      setCw(el.clientWidth);
      setNarrow(window.innerWidth < 720);
    };
    measure();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const has = (s: Side) => parts.some((p) => p.side === s);
  const wideW = width + (has("left") ? GUT_WIDE.side : 0) + (has("right") ? GUT_WIDE.side : 0) + 8;
  const tight = cw > 0 && cw / wideW < 0.68;
  const gut = tight ? GUT_TIGHT : GUT_WIDE;
  const padL = has("left") ? gut.side : 4;
  const padR = has("right") ? gut.side : 4;
  const padT = has("top") ? gut.top : 6;
  const padB = has("bottom") ? gut.top : 6;
  const W = width + padL + padR;
  const H = height + padT + padB;
  /* On a phone the picture never drops below 0.7 of its size: if it would,
   * it keeps that size and slides sideways instead (with a hint). */
  const fitScale = cw > 0 ? Math.min(1.15, cw / W) : 1;
  const MIN_PHONE = 0.7;
  const slides = narrow && fitScale < MIN_PHONE;
  const scale = slides ? MIN_PHONE : fitScale;

  const placed: Placed[] = useMemo(() => {
    const out: Placed[] = [];
    for (const s of ["left", "right", "top", "bottom"] as Side[]) {
      const ps = parts.filter((p) => p.side === s);
      if (!ps.length) continue;
      if (s === "left" || s === "right") {
        const ys = spread(ps.map((p) => ((p.route ?? route) === "elbow" && p.via?.length ? p.via[0][1] : p.at[1]) + padT), MIN_GAP_SIDE, padT + 14, padT + height - 14);
        ps.forEach((p, i) => out.push({ ...p, lx: s === "left" ? padL - 10 : padL + width + 10, ly: ys[i], ax: p.at[0] + padL, ay: p.at[1] + padT }));
      } else {
        const min = tight ? 32 : 150;
        const edge = tight ? 16 : 64;
        /* long names (shown only when there is room) are spaced by their width */
        const sizes = tight ? undefined : { of: ps.map((p) => labelWidth(p.name)), from: 4, to: padL + width + padR - 4 };
        const xs = spread(ps.map((p) => ((p.route ?? route) === "elbow" && p.via?.length ? p.via[0][0] : p.at[0]) + padL), min, padL + edge, padL + width - edge, sizes);
        ps.forEach((p, i) => out.push({ ...p, lx: xs[i], ly: s === "top" ? padT - 12 : padT + height + 12, ax: p.at[0] + padL, ay: p.at[1] + padT }));
      }
    }
    return out;
  }, [parts, padL, padR, padT, width, height, tight, route]);

  /* a tapped row lights just its own part, even in a picture that already
   * lights a few (or tapping one of those would change nothing) */
  const lit = new Set<string>(tapped ? [tapped] : (focus ?? []));
  const whole = !focus || focus.length === 0;
  const legend = (whole ? parts : parts.filter((p) => focus!.includes(p.k))).slice().sort((a, b) => a.n - b.n);
  const litBoxes = parts.filter((p) => lit.has(p.k));
  const maskId = "fm" + useId().replace(/[^a-zA-Z0-9]/g, "");

  return (
    <figure className="dr2-fig" aria-label={label}>
      <div ref={host} className="dr2-fig-host" data-slides={slides ? "" : undefined} style={{ height: cw ? H * scale + (slides ? 10 : 0) : undefined }}>
        <div className="dr2-fig-sizer" style={{ width: slides ? W * scale : "100%", height: H * scale }}>
        <div className="dr2-fig-canvas" style={{ width: W, height: H, transform: `scale(${scale})`, visibility: cw ? "visible" : "hidden" }}>
          <div className="dr2-fig-pic" style={{ left: padL, top: padT, width, height }}>
            {children}
          </div>
          <svg className="dr2-fig-lines" width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden>
            <defs>
              <marker id={`${maskId}-arr`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                <path d="M0 0 L10 5 L0 10 Z" fill="var(--dr2-a)" />
              </marker>
              <mask id={maskId}>
                <rect x="0" y="0" width={W} height={H} fill="white" />
                {litBoxes.map((p) => (
                  <rect key={p.k} x={p.box[0] + padL - 4} y={p.box[1] + padT - 4} width={p.box[2] + 8} height={p.box[3] + 8} rx="7" fill="black" />
                ))}
              </mask>
            </defs>
            {litBoxes.length > 0 && <rect x={padL} y={padT} width={width} height={height} fill="rgba(251,250,247,0.8)" mask={`url(#${maskId})`} />}
            {litBoxes.map((p) => (
              <rect key={p.k} className="dr2-fig-litbox" x={p.box[0] + padL - 4} y={p.box[1] + padT - 4} width={p.box[2] + 8} height={p.box[3] + 8} rx="7" />
            ))}
            {placed.map((p) => {
              const dim = lit.size > 0 && !lit.has(p.k);
              /* the line leaves the label on the side facing the picture,
               * and its tip stops a little short of the part */
              const box: [number, number, number, number] = [p.box[0] + padL, p.box[1] + padT, p.box[2], p.box[3]];
              const pts = withTipGap(leaderPoints(p, p.route ?? route, { x0: padL, y0: padT, x1: padL + width, y1: padT + height }), box)
                .map(([x, y]) => `${x},${y}`)
                .join(" ");
              return (
                <g key={p.k} opacity={dim ? 0.28 : 1}>
                  <polyline points={pts} fill="none" stroke="#fff" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
                  <polyline points={pts} fill="none" stroke="var(--dr2-a)" strokeWidth={1.8} strokeLinejoin="round" markerEnd={`url(#${maskId}-arr)`} />
                </g>
              );
            })}
          </svg>
          {placed.map((p) => {
            const dim = lit.size > 0 && !lit.has(p.k);
            const style: React.CSSProperties =
              p.side === "left"
                ? { right: W - p.lx, top: p.ly, transform: "translateY(-50%)", flexDirection: "row-reverse" }
                : p.side === "right"
                  ? { left: p.lx, top: p.ly, transform: "translateY(-50%)" }
                  : p.side === "top"
                    ? { left: p.lx, bottom: H - p.ly, transform: "translateX(-50%)" }
                    : { left: p.lx, top: p.ly, transform: "translateX(-50%)" };
            return (
              <span key={p.k} className="dr2-fig-label" data-side={p.side} data-dim={dim ? "" : undefined} data-lit={lit.has(p.k) ? "" : undefined} style={style}>
                <span className="dr2-fig-num">{p.n}</span>
                {!tight && <span className="dr2-fig-name">{p.name}</span>}
              </span>
            );
          })}
        </div>
        </div>
      </div>
      {slides && <p className="dr2-fig-slide">Slide the picture sideways to see all of it.</p>}
      <figcaption className="dr2-fig-cap">
        <span className="dr2-fig-capicon" aria-hidden>
          <svg width="16" height="16" viewBox="0 0 16 16">
            <rect x="1.5" y="2.5" width="13" height="9" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M5.5 14 H10.5 M8 11.5 V14" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        </span>
        {caption}
      </figcaption>
      <ol className="dr2-legend" data-cols={legend.length > 4 ? "2" : "1"}>
        {legend.map((p) => (
          <li key={p.k}>
            <button type="button" className="dr2-legend-row" data-on={tapped === p.k ? "" : undefined} aria-pressed={tapped === p.k} onClick={() => setTapped((t) => (t === p.k ? null : p.k))}>
              <span className="dr2-fig-num">{p.n}</span>
              <span>
                <b>{p.name}.</b> {p.what}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="dr2-legend-hint">Tap a row to light that part up in the picture.</p>
    </figure>
  );
}
