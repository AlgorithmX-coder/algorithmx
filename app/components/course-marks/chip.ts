import type { CSSProperties } from "react";

/* Shared geometry for the course chips (DeskClick, FluentSpark,
 * AwarenessRadar, ClearedChip), drawn the way SecuredShield is: a rounded
 * chip whose corner is 11/38 of its size, with the art in a 72x72 box at
 * 78% of the chip. At 20px and under each mark draws a heavier, simpler
 * version of itself so it still reads. */

export const SMALL_CHIP = 20;

export function isSmallChip(size: number) {
  return size <= SMALL_CHIP;
}

export function chipBox(size: number, style?: CSSProperties): CSSProperties {
  return { width: size, height: size, borderRadius: Math.round(size * (11 / 38)), ...style };
}

export function chipArt(size: number) {
  return Math.round(size * 0.78);
}
