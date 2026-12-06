/* The module flow as a flat list of beats, and how the progress bar groups
 * them (spec section 2). Pure, so it is unit-tested. */

export type Beat = { kind: "welcome" } | { kind: "brief" } | { kind: "learn" | "do" | "check"; lesson: number } | { kind: "wrap" };

export interface BeatGroup {
  label: string;
  short: string;
  beats: { index: number; label: string }[];
}

export function buildBeats(lessonCount: number): Beat[] {
  const out: Beat[] = [{ kind: "welcome" }, { kind: "brief" }];
  for (let l = 0; l < lessonCount; l++) out.push({ kind: "learn", lesson: l }, { kind: "do", lesson: l }, { kind: "check", lesson: l });
  out.push({ kind: "wrap" });
  return out;
}

const NAME: Record<Beat["kind"], string> = { welcome: "Welcome", brief: "Your job today", learn: "Learn", do: "Do it", check: "Quick check", wrap: "Wrap up" };

export function beatName(b: Beat): string {
  return NAME[b.kind];
}

export function groupBeats(beats: Beat[], lessonShort: string[]): BeatGroup[] {
  const groups: BeatGroup[] = [{ label: "Start", short: "Start", beats: [] }];
  beats.forEach((b, index) => {
    if (b.kind === "welcome" || b.kind === "brief") groups[0].beats.push({ index, label: beatName(b) });
    else if (b.kind === "wrap") groups.push({ label: "Wrap up", short: "End", beats: [{ index, label: beatName(b) }] });
    else {
      const name = `${b.lesson + 1}. ${lessonShort[b.lesson] ?? ""}`;
      let g = groups.find((x) => x.label === name);
      if (!g) {
        g = { label: name, short: String(b.lesson + 1), beats: [] };
        groups.push(g);
      }
      g.beats.push({ index, label: `${beatName(b)}: ${lessonShort[b.lesson] ?? ""}` });
    }
  });
  return groups;
}

/** A saved beat is only trusted if it is in range and already reached. */
export function resumeBeat(saved: number | null, reached: number | null, count: number): number {
  if (saved === null || saved < 0 || saved >= count) return 0;
  if (reached !== null && saved > reached) return Math.min(reached, count - 1);
  return saved;
}

/** The Learn beat of lesson N (from 1), for a "?lesson=N" link from the
 *  final task's scorecard; null when the query names no such lesson. */
export function lessonLinkBeat(search: string, beats: Beat[]): number | null {
  const m = /[?&]lesson=(\d{1,2})(?:&|$)/.exec(search);
  if (!m) return null;
  const n = Number(m[1]) - 1;
  const i = beats.findIndex((b) => b.kind === "learn" && b.lesson === n);
  return i < 0 ? null : i;
}
