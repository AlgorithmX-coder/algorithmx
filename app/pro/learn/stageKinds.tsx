import { T } from "./tokens";
import type { LessonPhase } from "./types";

/* The Theory and Interactive labels on a lesson's four stages: Learn and See
 * are reading (theory), Try and Check are doing (interactive). Shown in the
 * contents rail and sheet, the phone stage strip, the topic intro's step
 * cards, and on each topic row of a module page. */

type StageKey = Exclude<LessonPhase, "intro" | "done">;
export type StageKind = "theory" | "interactive";

export const STAGE_KIND: Record<StageKey, StageKind> = { learn: "theory", see: "theory", try: "interactive", check: "interactive" };
export const KIND_LABEL: Record<StageKind, string> = { theory: "Theory", interactive: "Interactive" };

/* A page with lines for Theory; a pointer for Interactive. */
export function KindIcon({ kind, size = 12 }: { kind: StageKind; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, style: { display: "inline-block", flexShrink: 0 } };
  if (kind === "theory") return <svg {...common}><path d="M6 3.5h8.5L19 8v12.5H6z" /><path d="M9.5 11.5h6M9.5 15h6M9.5 8h2.5" /></svg>;
  return <svg {...common}><path d="M6 3.5l12.5 6.6-5.4 1.7-2.4 5.3z" /><path d="M13.2 11.8l5 5.4" /></svg>;
}

/* The chip: light text on a strong tint with a bright edge. `compact` is the
 * phone stage strip's size. `text` replaces the word (e.g. "2 theory"). */
export function KindChip({ kind, compact, text }: { kind: StageKind; compact?: boolean; text?: string }) {
  const ink = kind === "theory" ? T.theoryInk : T.doInk;
  const fill = kind === "theory" ? T.theoryFill : T.doFill;
  const edge = kind === "theory" ? T.theoryEdge : T.doEdge;
  return (
    <span className="pro-kind" data-kind={kind} style={{ display: "inline-flex", alignItems: "center", gap: 4, flexShrink: 0, fontFamily: T.mono, fontSize: compact ? 9.5 : 10, fontWeight: 700, letterSpacing: compact ? "0.04em" : "0.07em", textTransform: "uppercase", lineHeight: 1.2, whiteSpace: "nowrap", color: ink, background: fill, border: `1px solid ${edge}`, borderRadius: 5, padding: compact ? "2px 5px" : "2px 6px" }}>
      <KindIcon kind={kind} size={11} />
      {text ?? KIND_LABEL[kind]}
    </span>
  );
}

/* "2 theory · 2 interactive" for a topic row on the module page. Every topic
 * has the same four stages, so the counts come from STAGE_KIND. */
export function KindCounts() {
  const n = (k: StageKind) => Object.values(STAGE_KIND).filter((v) => v === k).length;
  return (
    <span className="pro-topic-kinds" style={{ display: "inline-flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
      <KindChip kind="theory" text={`${n("theory")} theory`} />
      <KindChip kind="interactive" text={`${n("interactive")} interactive`} />
    </span>
  );
}
