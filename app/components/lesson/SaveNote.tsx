"use client";

import { useEffect, useState } from "react";
import type { SaveState } from "@/app/lib/heroesSave";

/**
 * A small, calm note for when a save has not got through yet.
 *
 * The lesson saves the child's place every time they move on. If the
 * network drops, the save waits and is tried again by itself, and play
 * carries on. While one is waiting, this says so in a sentence a child can
 * read without worrying; once it gets through, a short "Saved!" replaces it
 * and then goes. It never takes a click (pointer-events: none) and never
 * covers the middle of the screen.
 */
export const SAVE_NOTE_WAITING = "Not saved yet. Keep going, we'll try again.";
export const SAVE_NOTE_SAVED = "Saved! Your place is safe.";

export default function SaveNote({ state }: { state: SaveState }) {
  const [showSaved, setShowSaved] = useState(false);
  const [wasUnsaved, setWasUnsaved] = useState(false);
  const [prevState, setPrevState] = useState(state);

  // Follow the save state as it changes, during render (React's pattern for
  // state that tracks a prop), so no effect has to set state.
  if (state !== prevState) {
    setPrevState(state);
    if (state === "unsaved") {
      setWasUnsaved(true);
      setShowSaved(false);
    } else if (state === "saved" && wasUnsaved) {
      setWasUnsaved(false);
      setShowSaved(true);
    }
  }

  // "Saved!" shows for a moment, then goes.
  useEffect(() => {
    if (!showSaved) return;
    const t = window.setTimeout(() => setShowSaved(false), 2500);
    return () => window.clearTimeout(t);
  }, [showSaved]);

  const text = state === "unsaved" ? SAVE_NOTE_WAITING : showSaved ? SAVE_NOTE_SAVED : null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-save-note={state === "unsaved" ? "waiting" : showSaved ? "saved" : "hidden"}
      style={{
        position: "fixed",
        left: 16,
        bottom: 16,
        zIndex: 10000,
        pointerEvents: "none",
        maxWidth: "min(360px, calc(100vw - 32px))",
        opacity: text ? 1 : 0,
        transform: text ? "translateY(0)" : "translateY(8px)",
        transition: "opacity 240ms ease, transform 240ms ease",
      }}
    >
      {text ? (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 14px",
            borderRadius: 999,
            background: "rgba(15, 23, 42, 0.88)",
            border: `1px solid ${state === "unsaved" ? "rgba(251, 191, 36, 0.55)" : "rgba(74, 222, 128, 0.55)"}`,
            color: "#f8fafc",
            font: "600 14px/1.3 system-ui, -apple-system, 'Segoe UI', sans-serif",
            boxShadow: "0 6px 18px rgba(0, 0, 0, 0.35)",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              flex: "0 0 auto",
              background: state === "unsaved" ? "#fbbf24" : "#4ade80",
            }}
          />
          {text}
        </span>
      ) : null}
    </div>
  );
}
