"use client";

import { useId, type ReactElement } from "react";
import { BRAND } from "./tokens";
import type { Screen } from "./homeRoute";

/* The practice laptop on the course home's Carry on card. Simple shapes in
 * the approved mockup's style; its screen shows the app of the module Carry
 * on opens (route.ts screenFor). Decorative: the card's words say it all. */

const W = "#fff";
const SOFT = "#DDE4F7";
const SOFT2 = "#C8D2EE";

function Window({ x, y, w, h, bar }: { x: number; y: number; w: number; h: number; bar: string }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx="8" fill={W} />
      <rect x={x} y={y} width={w} height="18" rx="8" fill={bar} />
      <rect x={x} y={y + 10} width={w} height="8" fill={bar} />
    </>
  );
}

function Lines({ x, y, widths, gap = 12, fill = SOFT }: { x: number; y: number; widths: number[]; gap?: number; fill?: string }) {
  return (
    <>
      {widths.map((w, i) => (
        <rect key={i} x={x} y={y + i * gap} width={w} height="6" rx="3" fill={fill} />
      ))}
    </>
  );
}

function Desktop() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="40" y={30 + i * 30} width="18" height="15" rx="3" fill={i === 0 ? BRAND.explorer : "rgba(255,255,255,.9)"} />
          <rect x="36" y={49 + i * 30} width="26" height="4" rx="2" fill="rgba(255,255,255,.75)" />
        </g>
      ))}
      <rect x="96" y="40" width="136" height="104" rx="10" fill="rgba(255,255,255,.95)" />
      <rect x="108" y="52" width="112" height="12" rx="6" fill={SOFT} />
      {[0, 1, 2, 3].map((c) =>
        [0, 1].map((r) => <rect key={`${c}${r}`} x={110 + c * 28} y={74 + r * 30} width="18" height="18" rx="4" fill={["#2457D6", BRAND.explorer, BRAND.edge, "#6B46C1"][(c + r) % 4]} opacity=".85" />),
      )}
      <rect x="108" y="132" width="40" height="5" rx="2.5" fill={SOFT2} />
    </>
  );
}

function Mail() {
  return (
    <>
      <Window x={44} y={30} w={212} h={118} bar={BRAND.outlook} />
      <rect x="44" y="48" width="46" height="100" fill="#F3F6FC" />
      <Lines x={52} y={58} widths={[30, 24, 28, 20]} gap={14} fill={SOFT2} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="96" y={54 + i * 23} width="70" height="19" rx="4" fill={i === 0 ? "#E6EEFB" : W} />
          <circle cx="105" cy={63.5 + i * 23} r="5" fill={["#9DB1F5", "#BCA6F2", "#A6EBDD", "#F5C6A5"][i]} />
          <rect x="114" y={57 + i * 23} width="44" height="5" rx="2.5" fill={i === 0 ? BRAND.outlook : SOFT2} />
          <rect x="114" y={66 + i * 23} width="34" height="4" rx="2" fill={SOFT} />
        </g>
      ))}
      <Lines x={176} y={58} widths={[56, 70, 64, 70, 40]} gap={12} />
      <rect x="176" y="124" width="34" height="12" rx="6" fill={BRAND.outlook} />
    </>
  );
}

function Teams() {
  return (
    <>
      <Window x={52} y={34} w={150} h={100} bar={BRAND.teams} />
      <rect x="62" y="60" width="62" height="40" rx="5" fill="#E6ECFF" />
      <circle cx="93" cy="77" r="9" fill="#9DB1F5" />
      <rect x="130" y="60" width="62" height="40" rx="5" fill="#EFE8FF" />
      <circle cx="161" cy="77" r="9" fill="#BCA6F2" />
      <rect x="88" y="110" width="78" height="14" rx="7" fill="#0E1630" />
      <circle cx="108" cy="117" r="3.5" fill={W} />
      <circle cx="127" cy="117" r="3.5" fill={W} />
      <circle cx="146" cy="117" r="3.5" fill="#E5484D" />
      <rect x="176" y="70" width="84" height="74" rx="8" fill={W} opacity=".96" />
      <Lines x={186} y={82} widths={[52, 64, 40]} gap={14} />
      <rect x="186" y="126" width="30" height="10" rx="5" fill="#2457D6" />
    </>
  );
}

function Excel() {
  const cols = [0, 1, 2, 3, 4];
  const rows = [0, 1, 2, 3, 4, 5];
  const heights = [22, 34, 16, 40];
  return (
    <>
      <Window x={40} y={28} w={220} h={120} bar={BRAND.excel} />
      <rect x="48" y="52" width="60" height="8" rx="3" fill="#E3F2EC" />
      {rows.map((r) =>
        cols.map((c) => (
          <rect key={`${r}${c}`} x={48 + c * 26} y={64 + r * 12} width="25" height="11" fill={r === 0 ? "#E3F2EC" : r === 3 && c === 2 ? "#CDEBD9" : "#F4F7F5"} stroke={r === 3 && c === 2 ? BRAND.excel : "none"} strokeWidth="1.5" />
        )),
      )}
      <rect x="186" y="58" width="64" height="80" rx="6" fill="#F4F7F5" />
      {heights.map((h, i) => (
        <rect key={i} x={194 + i * 13} y={130 - h} width="9" height={h} rx="2" fill={i === 3 ? BRAND.excel : "#9FD3B5"} />
      ))}
    </>
  );
}

function Word() {
  return (
    <>
      <Window x={40} y={28} w={220} h={120} bar={BRAND.word} />
      <rect x="40" y="46" width="220" height="102" fill="#EEF1F6" />
      <rect x="40" y="140" width="220" height="8" rx="4" fill="#EEF1F6" />
      <rect x="96" y="52" width="108" height="92" rx="3" fill={W} />
      <rect x="106" y="62" width="58" height="8" rx="3" fill={BRAND.word} />
      <Lines x={106} y={78} widths={[88, 80, 86, 60]} gap={10} />
      <Lines x={106} y={122} widths={[84, 50]} gap={10} />
    </>
  );
}

function Files() {
  return (
    <>
      <Window x={40} y={28} w={176} h={118} bar="#E9EEF8" />
      <rect x="40" y="46" width="44" height="100" fill="#F5F7FB" />
      <Lines x={48} y={56} widths={[28, 22, 30, 24]} gap={14} fill={SOFT2} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M92 ${56 + i * 20} h7 l2.5 2.5 h8 v9 h-17.5 z`} fill={i < 2 ? BRAND.explorer : SOFT2} />
          <rect x="116" y={59 + i * 20} width={[62, 48, 70, 54][i]} height="5" rx="2.5" fill={i === 1 ? BRAND.word : SOFT2} />
        </g>
      ))}
      <rect x="168" y="72" width="94" height="72" rx="8" fill={W} />
      <rect x="178" y="82" width="46" height="6" rx="3" fill={SOFT2} />
      <circle cx="184" cy="100" r="5" fill="#9DB1F5" />
      <rect x="194" y="97" width="44" height="6" rx="3" fill={SOFT} />
      <circle cx="184" cy="116" r="5" fill="#A6EBDD" />
      <rect x="194" y="113" width="36" height="6" rx="3" fill={SOFT} />
      <rect x="178" y="128" width="34" height="10" rx="5" fill="#2457D6" />
    </>
  );
}

function Office() {
  return (
    <>
      <Window x={40} y={30} w={130} h={92} bar={BRAND.outlook} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx="54" cy={62 + i * 18} r="5" fill={["#9DB1F5", "#F5C6A5", "#A6EBDD"][i]} />
          <rect x="64" y={59 + i * 18} width={[70, 56, 64][i]} height="6" rx="3" fill={i === 0 ? SOFT2 : SOFT} />
        </g>
      ))}
      <rect x="150" y="56" width="110" height="90" rx="8" fill={W} />
      <rect x="162" y="66" width="56" height="7" rx="3" fill={SOFT2} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx="168" cy={88 + i * 17} r="5.5" fill={i < 2 ? "#1F8A4C" : SOFT} />
          {i < 2 && <path d={`M165.5 ${88 + i * 17} l2 2 l3.5 -3.8`} stroke={W} strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="180" y={85 + i * 17} width={[64, 52, 60][i]} height="6" rx="3" fill={SOFT} />
        </g>
      ))}
    </>
  );
}

const SCREENS: Record<Screen, () => ReactElement> = { desktop: Desktop, mail: Mail, teams: Teams, excel: Excel, word: Word, files: Files, office: Office };

export default function HomeLaptop({ screen }: { screen: Screen }) {
  const wall = `dr2h-wall-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const Inside = SCREENS[screen];
  return (
    <svg className="dr2h-laptop" viewBox="0 0 300 220" fill="none" aria-hidden data-screen={screen}>
      <defs>
        <linearGradient id={wall} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3B6BF0" />
          <stop offset=".6" stopColor="#7C5CF0" />
          <stop offset="1" stopColor="#4FD1C5" />
        </linearGradient>
      </defs>
      <rect x="18" y="8" width="264" height="170" rx="14" fill="#0E1630" />
      <rect x="26" y="16" width="248" height="154" rx="8" fill={`url(#${wall})`} />
      <Inside />
      <rect x="90" y="152" width="120" height="12" rx="6" fill="rgba(255,255,255,.85)" />
      <rect x="104" y="155.5" width="6" height="6" rx="1.5" fill="#2457D6" />
      <rect x="118" y="155.5" width="6" height="6" rx="1.5" fill="#0E7A5F" />
      <rect x="132" y="155.5" width="6" height="6" rx="1.5" fill="#5B5FC7" />
      <rect x="146" y="155.5" width="6" height="6" rx="1.5" fill="#B4532A" />
      <path d="M4 186h292l-14 18a8 8 0 0 1-6 3H24a8 8 0 0 1-6-3z" fill="#C9D3EC" />
      <rect x="120" y="190" width="60" height="5" rx="2.5" fill="#AEBBDD" />
    </svg>
  );
}
