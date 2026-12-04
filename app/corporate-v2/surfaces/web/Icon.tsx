import type { CSSProperties } from "react";
import { FLW } from "./fluent";

/* One Fluent System Icon by name (fluent.ts), drawn in currentColor. */
export function Ic({ n, s = 20, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  const icon = FLW[n];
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

/** A static asset import, whichever shape the bundler gives it. */
export function assetSrc(a: unknown): string {
  if (typeof a === "string") return a;
  if (a && typeof a === "object" && "src" in a) return String((a as { src: string }).src);
  return "";
}
