"use client";

/* Cyber Awareness Module 4, "The café": the existing drawing
 * (app/cyber-awareness/scenes/SceneArt.tsx, not redrawn) at full size in
 * the screen area, with its numbered spots where the manifest puts them.
 * A café is not software, so the spots stay as they are in the live
 * player: a number until called, then a tick or a mark. */

import "./cyber-m4.css";
import SceneArtView from "@/app/cyber-awareness/scenes/SceneArt";
import type { SceneView } from "@/app/ai-cleared/engine/types";
import { isRight, type Calls } from "./scene";

export default function Cafe({
  view,
  base,
  calls,
  open,
  alt,
  label,
  onSpot,
}: {
  view: SceneView;
  /* The first spot's number across every view, less one. */
  base: number;
  calls: Calls;
  open: number | null;
  alt: string;
  /* A spot's name for a screen reader, filled. */
  label: (si: number) => string;
  onSpot: (g: number) => void;
}) {
  return (
    <div className="cm4-cafe">
      <div className="cm4-pic">
        <SceneArtView art={view.art} label={alt} />
        {view.spots.map((s, si) => {
          const g = base + si;
          const c = calls[g];
          const ok = isRight(s, c);
          return (
            <button
              key={g}
              type="button"
              className="cm4-spot"
              data-state={c ? (ok ? "right" : "wrong") : "open-to-call"}
              data-open={open === g}
              style={{ left: `${s.x}%`, top: `${s.y}%` }}
              aria-pressed={open === g}
              aria-label={`Spot ${g + 1}: ${label(si)}`}
              onClick={() => onSpot(g)}
            >
              {c ? (
                <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
                  {ok ? (
                    <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                  ) : (
                    <path d="M8 3v6.2M8 12.6v.4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
                  )}
                </svg>
              ) : (
                g + 1
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
