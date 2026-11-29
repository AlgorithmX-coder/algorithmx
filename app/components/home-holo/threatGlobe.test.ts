import { describe, expect, it } from "vitest";
import { createThreatGlobe, HOLD, LOCK, LOOP, THREAT_KINDS } from "./threatGlobe";

const g = createThreatGlobe({ cx: 305, cy: 207, r: 108 });
const impacts = g.attacks.map((a) => a.off + a.flight).sort((x, y) => x - y);

describe("threat globe timeline", () => {
  it("lands every attack once per loop, so the counter climbs by the same amount each loop", () => {
    const n = g.attacks.length;
    expect(g.impactsUpTo(LOOP * 3 + 5) - g.impactsUpTo(LOOP * 2 + 5)).toBe(n);
    expect(g.hitsBetween(LOOP * 4, LOOP * 5)).toHaveLength(n);
  });

  it("never lets the counter go backwards", () => {
    let prev = -1;
    for (let t = 0; t < LOOP * 2; t += 0.05) { const v = g.impactsUpTo(t); expect(v).toBeGreaterThanOrEqual(prev); prev = v; }
  });

  it("names the kinds round-robin, so the feed and the type bars agree", () => {
    g.attacks.forEach((a, i) => expect(a.type).toBe(i % THREAT_KINDS));
    const hits = g.hitsBetween(0, LOOP);
    const counts = new Array(THREAT_KINDS).fill(0);
    hits.forEach(([, k]) => counts[k]++);
    expect(counts.every((c) => c === counts[0])).toBe(true);
  });

  it("lists the most recent blocks newest first", () => {
    const t = impacts[5] + 0.01;
    const latest = g.hitsBetween(t - 1, t).at(-1);
    expect(g.lastTypes(t, 3)[0]).toBe(latest?.[1]);
    expect(g.lastTypes(0.1, 6)).toHaveLength(6);
  });

  it("reads the console state from the same timeline as the globe", () => {
    const d = impacts[3];
    expect(g.status(d - LOCK / 2).state).toBe("found");
    expect(g.status(d + HOLD / 2).state).toBe("cleared");
    expect(g.status(d + HOLD / 2).type).toBe(g.status(d - LOCK / 2).type);
  });

  it("spends most of the loop scanning, with every attack seen as found then cleared", () => {
    let scanning = 0, samples = 0;
    const seen = new Set<string>();
    for (let t = 0; t < LOOP; t += 0.01) {
      const s = g.status(t); samples++;
      if (s.state === "scanning") scanning++; else seen.add(`${s.attack}:${s.state}`);
    }
    expect(scanning / samples).toBeGreaterThan(0.3);
    g.attacks.forEach((_, i) => { expect(seen.has(`${i}:found`)).toBe(true); expect(seen.has(`${i}:cleared`)).toBe(true); });
  });

  it("is seamless across the loop boundary", () => {
    for (const t of [0.3, 4.2, 9.9, 15.5]) {
      const a = g.status(t + LOOP), b = g.status(t);
      expect([a.state, a.attack, a.type]).toEqual([b.state, b.attack, b.type]);
      expect(a.dt).toBeCloseTo(b.dt, 6);
      g.bars(t + LOOP * 3).forEach((v, j) => expect(v).toBeCloseTo(g.bars(t + LOOP * 4)[j], 3));
    }
    const before = g.bars(LOOP * 3 - 1e-6), after = g.bars(LOOP * 3 + 1e-6);
    before.forEach((v, j) => expect(Math.abs(v - after[j])).toBeLessThan(0.002));
  });

  it("grows the matching bar a notch when an attack of that kind is blocked", () => {
    const i = 4, d = g.attacks[i].off + g.attacks[i].flight + LOOP * 2, k = g.attacks[i].type;
    expect(g.bars(d + 0.4)[k]).toBeGreaterThan(g.bars(d - 0.01)[k] + 0.05);
    g.bars(d).forEach((v) => { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(1); });
  });

  it("makes the reduced-motion still a busy moment: a block just landed", () => {
    expect(g.status(g.stillT).state).toBe("cleared");
  });
});
