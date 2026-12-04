/* Icons for the Word surface. Line icons are Microsoft's Fluent System
 * Icons (fluentw.ts, verbatim). The Word mark is Microsoft's October 2025
 * app icon (assets/word.svg, public domain on Wikimedia Commons); the
 * Copilot mark is the one the AI tools already use
 * (public/corporate-v2/brand/copilot.png). */

import type { CSSProperties } from "react";
import { FLWD } from "./fluentw";
import { assetSrc } from "../web/Icon";
import wordSvg from "./assets/word.svg";

export function Wx({ n, s = 20, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  const icon = FLWD[n];
  if (!icon) return null;
  return (
    <svg
      width={s}
      height={s}
      viewBox={icon[0]}
      fill="currentColor"
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: icon[1] }}
    />
  );
}

export const WORD_ICON = assetSrc(wordSvg);

export function WordMark({ s = 20 }: { s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={WORD_ICON} width={s} height={s} alt="" draggable={false} style={{ width: s, height: s, display: "block", objectFit: "contain" }} />;
}

export function CopilotMark({ s = 20 }: { s?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/corporate-v2/brand/copilot.png" width={s} height={s} alt="" draggable={false} style={{ width: s, height: s, display: "block", objectFit: "contain" }} />;
}

/** The ribbon's "Increase/Decrease Font Size": an A with a small caret,
 * drawn as Word draws it (the Fluent set has no matching glyph). */
export function FontSizeGlyph({ up, s = 20 }: { up: boolean; s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path d="M3 16 7.3 4.6h1.2L12.8 16M4.6 12.2h6.6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
      <path d={up ? "M13.6 6.2 15.6 3.8 17.6 6.2" : "M13.6 3.8 15.6 6.2 17.6 3.8"} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The voice button in the Copilot composer: three bars of a waveform. */
export function WaveGlyph({ s = 20 }: { s?: number }) {
  return (
    <svg width={s} height={s} viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      {[
        [4, 8, 12],
        [7, 5, 15],
        [10, 3, 17],
        [13, 6, 14],
        [16, 8.5, 11.5],
      ].map(([x, a, b]) => (
        <path key={x} d={`M${x} ${a}v${b - a}`} stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      ))}
    </svg>
  );
}
