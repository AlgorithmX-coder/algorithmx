"use client";

import { useEffect, useState, type ReactNode } from "react";
import { getProgressionState, getRank, RANKS } from "@/app/lib/progression";
import { CyberIconOrEmoji } from "@/app/components/CyberIcon";
import AnimatedCounter from "@/app/components/AnimatedCounter";
import type { CaseMeta } from "@/app/lib/caseTitles";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";

export interface LessonHUDProps {
  /** Optional - legacy single-character name (unused now, both heroes are shown). */
  characterName?: "ADAM" | "LAYLA";
  /** Optional - legacy single-character image (ignored; Adam + Layla idle sprites are used). */
  characterImage?: string;
  weekNumber: number;
  weekTitle: string;
  currentScreen: number;
  totalScreens: number;
  xpEarned: number;
  /** Case-chip meta for the current screen, derived from its actual type. */
  caseMeta?: CaseMeta | null;
  onMuteToggle?: () => void;
  muted?: boolean;
  /** Optional per-week accent (hex) that tints the bar edge/glow + progress. */
  accent?: string;
  /** The way back to the mission map (LessonHomeButton), at the right end. */
  homeSlot?: ReactNode;
  /** "Report a problem" beside the sound button; `place` names the screen
   * when the child sends. `lifted` keeps it above the narration guard. */
  report?: { place: () => string; lifted?: boolean } | null;
}

/** "#ff3cb4" → "255, 60, 180" (for rgba tints). Falls back to cyan. */
function hexToRgb(hex?: string): string {
  if (!hex) return "0, 229, 255";
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return "0, 229, 255";
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

export default function LessonHUD({
  weekNumber,
  weekTitle,
  currentScreen,
  totalScreens,
  xpEarned,
  caseMeta,
  onMuteToggle,
  muted = false,
  accent,
  homeSlot,
  report,
}: LessonHUDProps) {
  const accRGB = hexToRgb(accent);
  const [totalXP, setTotalXP] = useState<number>(0);
  // The rank the player has already been shown. It floors the displayed
  // rank, so re-scaling the ladder can never demote a child mid-course.
  const [savedRank, setSavedRank] = useState<string | null>(null);
  const [xpPulseKey, setXpPulseKey] = useState(0);

  // Sync rank info from localStorage on mount and whenever lesson XP shifts.
  useEffect(() => {
    const st = getProgressionState();
    setTotalXP(st.totalXP);
    setSavedRank(st.currentRank);
  }, [xpEarned]);

  useEffect(() => {
    setXpPulseKey((k) => k + 1);
  }, [xpEarned]);

  const rank = getRank(totalXP, savedRank);
  const rankFillPct = rank.progressPct * 100;
  const lessonFillPct = totalScreens > 0
    ? Math.max(0, Math.min(1, currentScreen / totalScreens)) * 100
    : 0;
  const rankLabel = rank.next
    ? `${totalXP} / ${rank.next.minXP} XP`
    : `${totalXP} XP - MAX`;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 64,
        zIndex: 50,
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        background:
          "linear-gradient(180deg, rgba(8, 10, 22, 0.92) 0%, rgba(15, 21, 48, 0.88) 100%)",
        borderBottom: `1px solid rgba(${accRGB}, 0.22)`,
        boxShadow: `inset 0 -1px 0 rgba(${accRGB}, 0.32), 0 0 24px rgba(${accRGB}, 0.08)`,
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: "0 18px",
        fontFamily: "'DM Sans', sans-serif",
        color: "#fff7e6",
      }}
    >
      {/* LEFT group — flex:1 so the centre title sits at the true middle of the
          whole bar (owner 2026-09-09), balanced against the flex:1 right group. */}
      <div className="hud-left" style={{ flex: 1, display: "flex", alignItems: "center", gap: 18, minWidth: 0 }}>
      {/* Characters - Adam + Layla overlapping avatars */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "2px solid #00e5ff",
              boxShadow: "0 0 14px rgba(0, 229, 255, 0.7), 0 0 28px rgba(0, 229, 255, 0.35)",
              overflow: "hidden",
              background: "#0f1530",
              flexShrink: 0,
              zIndex: 2,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/game/characters/adam-head.png"
              alt="Adam"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 22%",
                pointerEvents: "none",
              }}
            />
          </div>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: "50%",
              border: "2px solid #ff5fb3",
              boxShadow: "0 0 14px rgba(255, 95, 179, 0.7), 0 0 28px rgba(124, 92, 255, 0.35)",
              overflow: "hidden",
              background: "#0f1530",
              flexShrink: 0,
              marginLeft: -12,
              zIndex: 1,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/game/characters/layla-head.png"
              alt="Layla"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 22%",
                pointerEvents: "none",
              }}
            />
          </div>
        </div>
        <span
          className="hud-duo-label"
          style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            fontSize: 12,
            letterSpacing: "0.06em",
            color: "#fff7e6",
          }}
        >
          ADAM & LAYLA
        </span>
      </div>

      {/* Rank badge + rank progress */}
      <div className="hud-rank" style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 12,
              color: rank.current.colour,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            <CyberIconOrEmoji
              emoji={rank.current.icon}
              size={18}
              accent="cyan"
              glow={false}
            />
            <span style={{ textShadow: `0 0 8px ${rank.current.colour}60` }}>
              {rank.current.name}
            </span>
          </div>
          <div
            className="hud-xp-bar"
            title={rankLabel}
            style={{
              position: "relative",
              width: 120,
              height: 10,
              background: "rgba(15,23,42,0.8)",
              border: "1px solid rgba(148,163,184,0.2)",
              borderRadius: 5,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                height: "100%",
                width: `${rankFillPct}%`,
                background: `linear-gradient(90deg, ${rank.current.colour}, ${
                  rank.next?.colour ?? rank.current.colour
                })`,
                transition: "width 0.5s ease-out",
                boxShadow: `0 0 6px ${rank.current.colour}80`,
              }}
            />
            <span
              className="hud-xp-text"
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: "'JetBrains Mono', monospace",
                fontSize: 9,
                letterSpacing: "0.04em",
                color: "#f8fafc",
                textShadow: "0 1px 2px rgba(0,0,0,0.6)",
                pointerEvents: "none",
              }}
            >
              {rankLabel}
            </span>
          </div>
        </div>
      </div>
      </div>

      {/* Lesson progress — centre column (fixed-ish width, centred between the
          two flex:1 side groups so it lands in the true middle of the bar). */}
      <div
        className="hud-centre"
        style={{
          flexShrink: 0,
          maxWidth: "min(48vw, 560px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          minWidth: 0,
        }}
      >
        <div
          className="hud-title-row"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <div
            className="hud-title"
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontWeight: 600,
              fontSize: 13,
              color: "#f8fafc",
              letterSpacing: "0.02em",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            Week {weekNumber}: {weekTitle}
          </div>
          {caseMeta && (
              <span
                key={`hud-case-${currentScreen}`}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "2px 10px",
                  borderRadius: 999,
                  background:
                    "linear-gradient(90deg, rgba(0,229,255,0.18), rgba(124,92,255,0.16))",
                  border: "1px solid rgba(0,229,255,0.4)",
                  color: "#7df0ff",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10,
                  fontWeight: 800,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                  whiteSpace: "nowrap",
                  animation:
                    "hudCaseChipIn 360ms cubic-bezier(0.16,1,0.3,1) both",
                }}
              >
                <span style={{ opacity: 0.7 }}>{caseMeta.label}</span>
                <span aria-hidden style={{ opacity: 0.5 }}>·</span>
                <span style={{ color: "#fff7e6" }}>{caseMeta.title}</span>
              </span>
          )}
        </div>
        <div
          style={{
            width: 160,
            height: 4,
            background: "rgba(15,23,42,0.8)",
            borderRadius: 2,
            overflow: "hidden",
            border: "1px solid rgba(148,163,184,0.15)",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${lessonFillPct}%`,
              background: accent
                ? `linear-gradient(90deg, rgba(${accRGB},0.8), ${accent})`
                : "linear-gradient(90deg, #00e5ff, #7c5cff)",
              transition: "width 0.4s ease-out",
              boxShadow: "0 0 10px rgba(0, 229, 255, 0.8), 0 0 20px rgba(124, 92, 255, 0.45)",
            }}
          />
        </div>
      </div>

      {/* RIGHT group — flex:1 balances the left group so the centre is true. */}
      <div className="hud-right" style={{ flex: 1, display: "flex", justifyContent: "flex-end", alignItems: "center" }}>
      {/* Lesson XP + mute */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexShrink: 0 }}>
        <div
          key={xpPulseKey}
          style={{
            fontFamily: "'DM Sans', sans-serif",
            fontWeight: 700,
            fontSize: 14,
            color: "#ffd158",
            textShadow: "0 0 10px rgba(255,209,88,0.55)",
            letterSpacing: "0.02em",
            animation: "hudXpPulse 0.45s ease-out",
          }}
        >
          <AnimatedCounter value={xpEarned} prefix="+" suffix=" XP" />
        </div>
        {report && <ReportProblem course="heroes" look="heroes" accent={accent} compact="always" lifted={report.lifted} place={report.place} />}
        {onMuteToggle && (
          <button
            type="button"
            onClick={onMuteToggle}
            aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            title={muted ? "Unmute" : "Mute"}
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: "rgba(15, 21, 48, 0.55)",
              border: "1px solid rgba(125, 240, 255, 0.32)",
              color: "#fff7e6",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
              {muted ? (
                <>
                  <line x1="23" y1="9" x2="17" y2="15" />
                  <line x1="17" y1="9" x2="23" y2="15" />
                </>
              ) : (
                <>
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                </>
              )}
            </svg>
          </button>
        )}
        {homeSlot}
      </div>
      </div>

      <style>{`
        @keyframes hudXpPulse {
          0% { transform: scale(1); text-shadow: 0 0 10px rgba(251,191,36,0.55); }
          40% { transform: scale(1.2); text-shadow: 0 0 22px rgba(251,191,36,0.95), 0 0 44px rgba(249,115,22,0.45); }
          100% { transform: scale(1); text-shadow: 0 0 10px rgba(251,191,36,0.55); }
        }
        @keyframes hudCaseChipIn {
          0% { opacity: 0; transform: translateX(-6px) scale(0.92); }
          60% { opacity: 1; transform: translateX(2px) scale(1.04); }
          100% { opacity: 1; transform: translateX(0) scale(1); }
        }
        /* Monitors (UAT 2026-12-27): the rank bar is 10px tall with 9px
           numbers inside it. A monitor at 100% scale draws that on whole
           pixels, so "0 / 600 XP" filled the bar edge to edge and read as
           squashed. From 1440px wide the bar and its numbers get room;
           narrower screens keep the bar exactly as it was. */
        @media (min-width: 1440px) {
          .hud-xp-bar { width: 150px !important; height: 16px !important; border-radius: 8px !important; }
          .hud-xp-text { font-size: 11px !important; }
        }
        /* Narrow screens (owner UAT 2026-09-17): the left group's children
           cannot shrink, so below these widths they spilled under the week
           title and the XP counter, and the title itself never truncated
           (a flex item's default min-width). Drop the secondary rank block
           first, then the ADAM & LAYLA label (the avatars stay), and let the
           title truncate with its ellipsis. Thresholds measured against the
           longest week title; 900px and wider is untouched. */
        @media (max-width: 899px) {
          .hud-rank { display: none !important; }
        }
        @media (max-width: 760px) {
          .hud-duo-label { display: none !important; }
          .hud-title { min-width: 0 !important; }
          /* The title row is centred in its column, and a centred flex item
             keeps its full natural width; cap it so the title can shrink. */
          .hud-title-row { max-width: 100% !important; }
          /* The way back to the mission map sits beside the XP: keep both
             side groups at their full width and let only the centre column
             give way, so the title truncates instead of running into the
             avatars or the XP counter. */
          .hud-left, .hud-right { min-width: max-content !important; }
          .hud-centre { flex-shrink: 1 !important; }
        }
      `}</style>
    </div>
  );
}

// Re-export RANKS for convenience if consumers need it.
export { RANKS };
