/* Icons for the Outlook and Excel surfaces: Microsoft's Fluent System Icons,
 * from the approved inbox's set (inbox/fluent.ts) plus the extra ones these
 * surfaces need (fluentx.ts) and Copilot needs (fluentc.ts), all verbatim from @fluentui/svg-icons. */

import type { CSSProperties } from "react";
import { FL } from "@/app/corporate-v2/inbox/fluent";
import { FLX } from "./fluentx";
import { FLC } from "./fluentc";

export function Fx({ n, s = 20, className, style }: { n: string; s?: number; className?: string; style?: CSSProperties }) {
  const icon = FL[n] ?? FLX[n] ?? FLC[n];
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
