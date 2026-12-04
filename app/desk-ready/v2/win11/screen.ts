/* The windows on the screen as a check sees them: which app, its title,
 * whether it is snapped, maximised or minimised, and for Edge the address
 * of the tab showing. Pure, from the simulator's state. */

import type { SimState } from "./types";
import type { EdgeState } from "./edge/state";

export interface ScreenWin {
  id: string;
  app: string;
  title: string;
  snap?: "left" | "right";
  maximised: boolean;
  minimised: boolean;
  /** Edge: the address of the tab in front, and of every tab. */
  url?: string;
  urls?: string[];
}

export function screenOf(s: Pick<SimState, "wm" | "apps">): ScreenWin[] {
  return [...s.wm.wins]
    .sort((a, b) => b.z - a.z)
    .map((w) => {
      const e = s.apps[w.id] as EdgeState | undefined;
      const urls = e?.kind === "edge" ? e.tabs.map((t) => t.history[t.index]) : undefined;
      return {
        id: w.id,
        app: w.app,
        title: w.title,
        ...(w.snap ? { snap: w.snap } : {}),
        maximised: w.maximised,
        minimised: w.minimised,
        ...(urls && e ? { url: urls[e.active], urls } : {}),
      };
    });
}
