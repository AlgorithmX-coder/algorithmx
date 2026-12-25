import { SCREEN_KIND_LABEL, type ScreenKind } from "./screenKind";

/* The Theory / Interactive chip beside the coach's eyebrow (screenKind.ts
 * decides which). A page with lines for Theory, a pointer for Interactive, as
 * Cyber Pro draws them; the look is the player's own (player.css, .cvp-kind). */

export function ScreenKindChip({ kind }: { kind: ScreenKind }) {
  const common = { width: 11, height: 11, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  return (
    <span className="cvp-kind" data-kind={kind}>
      {kind === "theory" ? (
        <svg {...common}>
          <path d="M6 3.5h8.5L19 8v12.5H6z" />
          <path d="M9.5 11.5h6M9.5 15h6M9.5 8h2.5" />
        </svg>
      ) : (
        <svg {...common}>
          <path d="M6 3.5l12.5 6.6-5.4 1.7-2.4 5.3z" />
          <path d="M13.2 11.8l5 5.4" />
        </svg>
      )}
      <span className="cvp-kind-sep">, </span>
      {SCREEN_KIND_LABEL[kind]}
    </span>
  );
}
