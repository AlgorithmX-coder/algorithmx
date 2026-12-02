"use client";

/* A chart drawn the way Excel for Microsoft 365 draws its default charts
 * (Office 2023 theme colours, light grey gridlines, title on top, legend at
 * the bottom), straight from the data it points at. */

import type { ChartData } from "./workbook";
import type { ChartKind } from "./workbook";

export const SERIES_COLOURS = ["#156082", "#E97132", "#196B24", "#0F9ED5", "#A02B93", "#4EA72E", "#7F7F7F", "#D9A40B"];

function nice(max: number, min: number): { lo: number; hi: number; step: number } {
  const lo0 = Math.min(0, min);
  const span = Math.max(1e-9, max - lo0);
  const raw = span / 6;
  const p = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => span / s <= 8) ?? 10 * p;
  const hi = Math.ceil(max / step) * step || step;
  const lo = Math.floor(lo0 / step) * step;
  return { lo, hi, step };
}

const fmtTick = (v: number, money: boolean) => {
  const s = Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-GB") : String(Math.round(v * 100) / 100);
  return money ? (v < 0 ? `-£${s.replace("-", "")}` : `£${s}`) : s;
};

export function ChartView({ kind, data, title, w, h, legend, money }: { kind: ChartKind; data: ChartData; title: string; w: number; h: number; legend: "right" | "bottom" | "top" | "none"; money?: boolean }) {
  const font = '"Aptos", "Segoe UI", system-ui, sans-serif';
  const titleH = title ? 34 : 10;
  const legendH = legend === "bottom" && (data.series.length > 1 || kind === "pie") ? 24 : legend === "bottom" ? 22 : 0;
  const legendW = legend === "right" ? 110 : 0;
  const plot = { x: 0, y: titleH, w: w - legendW, h: h - titleH - legendH };
  const items = kind === "pie" ? data.categories.map((c, i) => ({ name: c, colour: SERIES_COLOURS[i % SERIES_COLOURS.length] })) : data.series.map((s, i) => ({ name: s.name, colour: SERIES_COLOURS[i % SERIES_COLOURS.length] }));
  let body: React.ReactNode = null;

  if (kind === "pie") {
    const vals = (data.series[0]?.values ?? []).map((v) => Math.max(0, v));
    const total = vals.reduce((a, b) => a + b, 0) || 1;
    const r = Math.max(10, Math.min(plot.w, plot.h) / 2 - 12);
    const cx = plot.x + plot.w / 2;
    const cy = plot.y + plot.h / 2;
    let a0 = -Math.PI / 2;
    body = vals.map((v, i) => {
      const a1 = a0 + (v / total) * Math.PI * 2;
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
      const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
      const d = vals.length === 1 || v === total ? `M${cx - r},${cy}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0` : `M${cx},${cy}L${p0[0]},${p0[1]}A${r},${r} 0 ${large} 1 ${p1[0]},${p1[1]}z`;
      a0 = a1;
      return <path key={i} d={d} fill={SERIES_COLOURS[i % SERIES_COLOURS.length]} stroke="#fff" strokeWidth="1.5" />;
    });
  } else {
    const all = data.series.flatMap((s) => s.values);
    const { lo, hi, step } = nice(Math.max(0, ...all), Math.min(0, ...all));
    const horizontal = kind === "bar";
    const labW = horizontal ? Math.min(110, 8 + Math.max(...data.categories.map((c) => c.length), 1) * 6.2) : Math.max(28, 10 + fmtTick(hi, !!money).length * 6.6);
    const area = { x: plot.x + labW + 6, y: plot.y + 4, w: plot.w - labW - 18, h: plot.h - (horizontal ? 22 : 24) };
    const ticks: number[] = [];
    for (let v = lo; v <= hi + step / 2; v += step) ticks.push(Math.round(v * 1e6) / 1e6);
    const n = Math.max(1, data.categories.length);
    const scale = (v: number) => (v - lo) / (hi - lo || 1);
    const grid = ticks.map((t, i) => {
      if (horizontal) {
        const x = area.x + scale(t) * area.w;
        return (
          <g key={i}>
            <line x1={x} x2={x} y1={area.y} y2={area.y + area.h} stroke="#D9D9D9" strokeWidth="0.8" />
            <text x={x} y={area.y + area.h + 15} fontSize="11" textAnchor="middle" fill="#595959">
              {fmtTick(t, !!money)}
            </text>
          </g>
        );
      }
      const y = area.y + area.h - scale(t) * area.h;
      return (
        <g key={i}>
          <line x1={area.x} x2={area.x + area.w} y1={y} y2={y} stroke="#D9D9D9" strokeWidth="0.8" />
          <text x={area.x - 6} y={y + 4} fontSize="11" textAnchor="end" fill="#595959">
            {fmtTick(t, !!money)}
          </text>
        </g>
      );
    });
    const band = (horizontal ? area.h : area.w) / n;
    const labels = data.categories.map((c, i) => {
      const mid = (horizontal ? area.y : area.x) + band * (i + 0.5);
      const short = c.length > Math.max(4, Math.floor(band / 6.4)) && !horizontal ? `${c.slice(0, Math.max(3, Math.floor(band / 6.4) - 1))}…` : c;
      return horizontal ? (
        <text key={i} x={area.x - 6} y={area.y + area.h - band * (i + 0.5) + 4} fontSize="11" textAnchor="end" fill="#595959">
          {c.length > 18 ? `${c.slice(0, 17)}…` : c}
        </text>
      ) : (
        <text key={i} x={mid} y={area.y + area.h + 16} fontSize="11" textAnchor="middle" fill="#595959">
          {short}
        </text>
      );
    });
    let marks: React.ReactNode[] = [];
    const k = data.series.length || 1;
    if (kind === "line") {
      marks = data.series.map((s, si) => {
        const pts = s.values.map((v, i) => `${area.x + band * (i + 0.5)},${area.y + area.h - scale(v) * area.h}`);
        return <polyline key={si} points={pts.join(" ")} fill="none" stroke={SERIES_COLOURS[si % SERIES_COLOURS.length]} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round" />;
      });
    } else {
      const gap = band * 0.219;
      const bw = (band - gap * 2) / k;
      marks = data.series.flatMap((s, si) =>
        s.values.map((v, i) => {
          const a = scale(Math.max(lo, Math.min(v, 0)));
          const b = scale(Math.max(v, 0));
          if (horizontal) {
            const y = area.y + area.h - band * (i + 1) + gap + bw * (k - 1 - si);
            return <rect key={`${si}-${i}`} x={area.x + a * area.w} y={y} width={Math.max(0, (b - a) * area.w)} height={Math.max(1, bw)} fill={SERIES_COLOURS[si % SERIES_COLOURS.length]} />;
          }
          const x = area.x + band * i + gap + bw * si;
          return <rect key={`${si}-${i}`} x={x} y={area.y + area.h - b * area.h} width={Math.max(1, bw)} height={Math.max(0, (b - a) * area.h)} fill={SERIES_COLOURS[si % SERIES_COLOURS.length]} />;
        }),
      );
    }
    body = (
      <>
        {grid}
        {horizontal ? <line x1={area.x} x2={area.x} y1={area.y} y2={area.y + area.h} stroke="#BFBFBF" /> : <line x1={area.x} x2={area.x + area.w} y1={area.y + area.h - scale(0) * area.h} y2={area.y + area.h - scale(0) * area.h} stroke="#BFBFBF" />}
        {marks}
        {labels}
      </>
    );
  }

  const showLegend = legend !== "none" && (kind === "pie" || data.series.length > 1 || legend === "right");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", fontFamily: font }} aria-label={title || "Chart"}>
      <rect x="0" y="0" width={w} height={h} fill="#fff" />
      {title && (
        <text x={w / 2} y={24} fontSize="15.5" textAnchor="middle" fill="#595959" data-chart-title="true">
          {title}
        </text>
      )}
      {body}
      {showLegend && legend === "right" && (
        <g>
          {items.map((it, i) => (
            <g key={i} transform={`translate(${w - legendW + 6}, ${titleH + 12 + i * 18})`}>
              <rect width="8" height="8" y="-7" fill={it.colour} />
              <text x="13" y="0.5" fontSize="11" fill="#595959">
                {it.name.length > 14 ? `${it.name.slice(0, 13)}…` : it.name}
              </text>
            </g>
          ))}
        </g>
      )}
      {showLegend && legend !== "right" && (
        <g transform={`translate(0, ${legend === "top" ? titleH - 4 : h - 8})`}>
          {(() => {
            const widths = items.map((it) => 18 + Math.min(it.name.length, 16) * 6.2 + 10);
            const total = widths.reduce((a, b) => a + b, 0);
            let x = Math.max(4, (w - total) / 2);
            return items.map((it, i) => {
              const at = x;
              x += widths[i];
              return (
                <g key={i} transform={`translate(${at}, 0)`}>
                  <rect width="8" height="8" y="-7" fill={it.colour} />
                  <text x="13" y="0.5" fontSize="11" fill="#595959">
                    {it.name.length > 16 ? `${it.name.slice(0, 15)}…` : it.name}
                  </text>
                </g>
              );
            });
          })()}
        </g>
      )}
    </svg>
  );
}
