import type { BinsPractise, BinsRequest } from "@/app/ai-cleared/engine/types";

/* The AI Fluent library's sorting practice (`bins`): the pure parts. One
 * pick per request, final once made, marked at once. Nothing is scored on
 * the record: sorting only unlocks the next practice, as the Cleared sort
 * does. */

export type BinPicks = Record<string, string>;

export type BinTone = "ok" | "warn" | "crit";

export function binLabel(p: Pick<BinsPractise, "bins">, id: string): string {
  return p.bins.find((b) => b.id === id)?.label ?? id;
}

/* The verdict on one pick: the heading says exactly what was right or
 * what it really is, the body is the request's own reason. A trap picked
 * wrongly says what it looked like. A wrong pick that would let the AI
 * decide something it must not ("not a job for AI" missed) is crit. */
export function binVerdict(p: Pick<BinsPractise, "bins">, r: BinsRequest, pick: string): { tone: BinTone; title: string; body: string } {
  const right = binLabel(p, r.bin);
  if (pick === r.bin) return { tone: "ok", title: `Right: ${right}.`, body: r.why };
  const mine = binLabel(p, pick);
  const tone: BinTone = r.bin === "not" ? "crit" : "warn";
  const title = r.trap ? `It looks like “${mine}”, but it is “${right}”.` : `Not “${mine}”. This one is “${right}”.`;
  return { tone, title, body: r.why };
}

/* How the sort went: how many are sorted, how many right, and the traps
 * that caught the learner. */
export function binsScore(p: Pick<BinsPractise, "requests">, picks: BinPicks): { sorted: number; right: number; total: number; trapsMissed: BinsRequest[] } {
  const total = p.requests.length;
  let sorted = 0;
  let right = 0;
  const trapsMissed: BinsRequest[] = [];
  for (const r of p.requests) {
    const k = picks[r.id];
    if (k === undefined) continue;
    sorted++;
    if (k === r.bin) right++;
    else if (r.trap) trapsMissed.push(r);
  }
  return { sorted, right, total, trapsMissed };
}

/* The coach's Next on request i of n. */
export function binsNextLabel(i: number, n: number, after: string): string {
  return i >= n - 1 ? after : "Next request";
}

/* One state per dot on the strip: not yet, right, or wrong. */
export function binDot(p: Pick<BinsPractise, "requests">, picks: BinPicks, i: number): "todo" | "ok" | "no" {
  const r = p.requests[i];
  const k = r ? picks[r.id] : undefined;
  if (k === undefined) return "todo";
  return k === r.bin ? "ok" : "no";
}
