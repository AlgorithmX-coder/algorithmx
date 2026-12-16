"use client";

/* A photo of handwriting in the check-it practice (module 211): a
 * whiteboard drawn in CSS and SVG, never a picture file. The board sits a
 * little tilted on a dark wall, with a metal frame, a glare at the top and
 * shade at the bottom, the way a phone photo of a board looks. Each line is
 * written in a handwriting face (Caveat, self-hosted under the Open Font
 * Licence in public/fonts/caveat) in a marker colour.
 *
 * Two marks in a line's text draw what handwriting does to a reader: "{7}"
 * is a seven whose top stroke is short and faint, so at a glance it passes
 * for a one; zoomed in, the stroke is plain. "{smear}" is a rubbed-out
 * patch with a ghost of writing under it that nobody can read.
 *
 * On the file a check is about, every line is a button, read by its own
 * label, so keyboard and screen reader users pick the same lines. "Zoom
 * in" draws the board twice the size inside its own scrolling box, so a
 * phone can pan across it while the page never scrolls sideways. */

import "./photo.css";
import { useState } from "react";
import type { CheckRunPhoto, CheckRunPhotoLine } from "@/app/ai-cleared/engine/types";

/* A line's text, split into plain runs and the two drawn marks. */
export function photoRuns(text: string): { t: "text" | "7" | "smear"; v: string }[] {
  return text
    .split(/(\{7\}|\{smear\})/)
    .filter((x) => x !== "")
    .map((x) => (x === "{7}" ? { t: "7" as const, v: "7" } : x === "{smear}" ? { t: "smear" as const, v: "" } : { t: "text" as const, v: x }));
}

/* What the line says once the marks are read the way a careful reader
 * would: the seven as 7, the smear as nothing. For tests and search. */
export function photoPlain(text: string): string {
  return photoRuns(text)
    .map((r) => (r.t === "smear" ? "" : r.v))
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

function Seven() {
  /* a long, nearly upright stem and a short, faint top stroke */
  return (
    <svg className="fck-ph-7" viewBox="0 0 50 100" aria-hidden="true" focusable="false">
      <path d="M17 17 L33 13" className="fck-ph-7-top" />
      <path d="M33 13 C 31 40, 29 68, 27 92" className="fck-ph-7-stem" />
    </svg>
  );
}

function Smear() {
  return (
    <span className="fck-ph-smear" aria-hidden="true">
      {/* the ghost of a word or two, wiped across: no letters survive */}
      <svg className="fck-ph-ghost" viewBox="0 0 200 60" focusable="false">
        <path d="M6 38 C 14 14, 22 50, 30 30 S 44 18, 52 36 S 66 46, 72 26 M84 40 C 90 20, 98 22, 104 38 S 118 44, 124 24 S 140 20, 146 40 M158 36 C 164 22, 172 24, 178 38 S 190 40, 196 28" />
      </svg>
    </span>
  );
}

function Ink({ line, fill }: { line: CheckRunPhotoLine; fill: (x: string) => string }) {
  return (
    <span className="fck-ph-ink" aria-hidden="true">
      {photoRuns(fill(line.text)).map((r, i) => (r.t === "7" ? <Seven key={i} /> : r.t === "smear" ? <Smear key={i} /> : <span key={i}>{r.v}</span>))}
    </span>
  );
}

export function Photo({ photo, fill, live, marks, onPick }: { photo: CheckRunPhoto; fill: (x: string) => string; live: boolean; marks: Record<string, string>; onPick: (k: string) => void }) {
  const [zoom, setZoom] = useState(false);
  const main = photo.lines.filter((l) => !l.corner);
  const corner = photo.lines.filter((l) => l.corner);
  const line = (l: CheckRunPhotoLine) => {
    const state = marks[l.key] ?? "";
    const props = { className: "fck-ph-l", "data-ink": l.ink ?? "black", "data-corner": l.corner ? "1" : undefined, "data-state": state };
    return live ? (
      <button key={l.key} type="button" {...props} disabled={!!state} aria-label={fill(l.label)} onClick={() => onPick(l.key)}>
        <Ink line={l} fill={fill} />
      </button>
    ) : (
      <span key={l.key} {...props} role="img" aria-label={fill(l.label)}>
        <Ink line={l} fill={fill} />
      </span>
    );
  };
  return (
    <figure className="fck-ph" data-zoom={zoom ? "1" : "0"}>
      <div className="fck-ph-bar">
        <button type="button" className="fck-ph-zoom" aria-pressed={zoom} onClick={() => setZoom((z) => !z)}>
          {zoom ? "Fit to screen" : "Zoom in"}
        </button>
        {zoom && <span className="fck-ph-tip">Scroll to move around the photo.</span>}
      </div>
      <div className="fck-ph-box" role="group" aria-label={fill(photo.alt)}>
        <div className="fck-ph-board" data-surface={photo.surface}>
          <div className="fck-ph-lines">{main.map(line)}</div>
          {corner.length > 0 && <div className="fck-ph-corner">{corner.map(line)}</div>}
          <span className="fck-ph-tray" aria-hidden="true" />
        </div>
      </div>
    </figure>
  );
}
