import type { CSSProperties } from "react";

/* Shared geometry for the homepage subject marks (owner picks 2026-12-07),
 * drawn the way the course chips and the Cyber Secured shield are: a rounded
 * chip whose corner is 11/38 of its size, with the art in a 72x72 box at 78%
 * of the chip. */

export function markBox(size: number, style?: CSSProperties): CSSProperties {
  return { width: size, height: size, borderRadius: Math.round(size * (11 / 38)), ...style };
}

export function markArt(size: number) {
  return Math.round(size * 0.78);
}

/* A gradient or clip id that is unique per instance, from React's useId. */
export function idMaker(raw: string, prefix: string) {
  const uid = raw.replace(/[^a-zA-Z0-9_-]/g, "");
  return (n: string) => `${prefix}${uid}${n}`;
}

/* A four-point spark centred on 0,0 with arms of length r. */
export function sparkPath(r: number) {
  const k = r * 0.16;
  return `M0 ${-r} Q${k} ${-k} ${r} 0 Q${k} ${k} 0 ${r} Q${-k} ${k} ${-r} 0 Q${-k} ${-k} 0 ${-r} Z`;
}
