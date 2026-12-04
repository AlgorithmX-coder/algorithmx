/* Who is on the stage of a call, and the gallery grid they sit in. Pure. */

import { ME } from "../outlook/mail";
import { SCRIPTS } from "./scripts";
import type { MeetingRun } from "./tmMeeting";

/** Everyone in the call besides Jordan: the script's people, then anyone
 * else the invitation asked (they join, camera on, and stay quiet). */
export function callPeople(run: MeetingRun, ev: { organiser: { address: string }; required: { address: string }[] } | undefined): string[] {
  const script = run.script ? SCRIPTS[run.script] : undefined;
  const all = [...(script?.people ?? []), ...(ev ? [ev.organiser.address, ...ev.required.map((p) => p.address)] : [])];
  return all.filter((a, i) => a.toLowerCase() !== ME.address && all.findIndex((x) => x.toLowerCase() === a.toLowerCase()) === i);
}

/** The gallery's grid for a number of people: 2 across up to 4, then 3 across. */
export function galleryGrid(n: number): { cols: number; rows: number } {
  if (n <= 1) return { cols: 1, rows: 1 };
  if (n === 2) return { cols: 2, rows: 1 };
  if (n <= 4) return { cols: 2, rows: 2 };
  if (n <= 6) return { cols: 3, rows: 2 };
  return { cols: 3, rows: Math.ceil(n / 3) };
}
