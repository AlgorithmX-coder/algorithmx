import type { ScenePractise, SceneSpot } from "@/app/ai-cleared/engine/types";

/* Cyber Awareness Module 4, "spot the risk": the marking and the progress,
 * exactly as the live player has them (app/ai-cleared/engine/ClearedPlayer.tsx,
 * the `scene` screen, from line 2003). Spots are numbered across every view,
 * 1 to N, so "spot 5" means one place. A call is made once and kept. The
 * practice is finished when every spot has a call, right or wrong: that is
 * when the live player enables "Continue to Prove". */

export type Call = "risk" | "fine";
export type Calls = Record<number, Call>;

export type FlatSpot = { s: SceneSpot; vi: number; si: number; g: number };

export function flatten(sp: ScenePractise): FlatSpot[] {
  let g = 0;
  return sp.views.flatMap((v, vi) => v.spots.map((s, si) => ({ s, vi, si, g: g++ })));
}

export function isRight(spot: SceneSpot, call: Call | undefined): boolean {
  return !!call && (call === "risk") === spot.risk;
}

/* The next spot with no call yet, going round from the one open (ClearedPlayer
 * line 2021). From nothing open, the first one without a call. */
export function nextUncalled(from: number | null, calls: Calls, total: number): number | null {
  for (let k = from === null ? 0 : 1; k <= total; k++) {
    const g = ((from ?? 0) + k) % total;
    if (!calls[g]) return g;
  }
  return null;
}

export type Tally = { total: number; called: number; right: number; risks: number; done: boolean };

export function tally(flat: FlatSpot[], calls: Calls): Tally {
  const called = flat.filter((f) => calls[f.g]).length;
  return {
    total: flat.length,
    called,
    right: flat.filter((f) => isRight(f.s, calls[f.g])).length,
    risks: flat.filter((f) => f.s.risk).length,
    done: flat.length > 0 && called === flat.length,
  };
}

/* The verdict's heading and tone. Headings word for word from the live
 * player (ClearedPlayer line 2115); the body is the spot's own `why`. */
export function verdictOf(spot: SceneSpot, call: Call): { tone: "ok" | "warn" | "crit"; title: string } {
  if (call === "risk") return spot.risk ? { tone: "ok", title: "Right, this needs fixing." } : { tone: "warn", title: "Fine as it is, in fact. Checking cost nothing." };
  return spot.risk ? { tone: "crit", title: "Not quite: this needs fixing." } : { tone: "ok", title: "Right, this one is fine." };
}

/* The line beside the coach's buttons (ClearedPlayer line 2129). */
export function hintOf(t: Tally): string {
  return t.done ? `All ${t.total} checked: ${t.risks} needed fixing. You called ${t.right} of ${t.total} right.` : `${t.called} of ${t.total} checked`;
}

/* The label of the button that moves on to `next` (ClearedPlayer line 2119). */
export function nextLabel(flat: FlatSpot[], open: number, next: number, viewLabel: (vi: number) => string): string {
  return flat[next].vi !== flat[open].vi ? `Next: ${viewLabel(flat[next].vi)}` : "Next spot";
}

/* ---- the laptop ---- */

/* The six things on the laptop, in the manifest's order of its "Your
 * screen" spots. The test checks each against its spot's label. */
export const LAPTOP_THINGS = ["popup", "download", "chat", "portal", "restart", "vpn"] as const;
export type Thing = (typeof LAPTOP_THINGS)[number];

export function thingOf(f: FlatSpot, sp: ScenePractise): Thing | null {
  return sp.views[f.vi]?.art === "laptop" ? (LAPTOP_THINGS[f.si] ?? null) : null;
}

export function spotOfThing(flat: FlatSpot[], sp: ScenePractise, thing: Thing): number | null {
  return flat.find((f) => thingOf(f, sp) === thing)?.g ?? null;
}

/* The pop-up notices on the laptop (Leah's Teams message, the Windows
 * restart) go away once their spot has a call and the learner has moved
 * on, as a real toast would. Coming back to the spot brings it back. */
export const TOAST_THINGS: readonly Thing[] = ["chat", "restart"];

export function settledToasts(flat: FlatSpot[], sp: ScenePractise, calls: Calls, open: number | null): Thing[] {
  return TOAST_THINGS.filter((t) => {
    const g = spotOfThing(flat, sp, t);
    return g !== null && !!calls[g] && open !== g;
  });
}
