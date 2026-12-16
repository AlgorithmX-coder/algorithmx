import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { BURIED, CERTS, EXPIRED, FLUENT_MODULE_330, REQUESTS, TODAY, WRONG_BLOCK } from "./module330";

/* Module 330: a sorted repairs list and a certificate summary checked
 * against the log and the register. Three planted faults, each worked out
 * again from the data; no law, timescale or certification. */

const M = FLUENT_MODULE_330;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 330, Repairs, contractors and building records", () => {
  it("has 4 to 6 Learn screens after the intro, each one screen, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("plants a buried hazard, a certificate for another block and an expired one, each found in its source", () => {
    /* the buried request: sorted Low and shortened, the log keeps the tenant's words */
    const row = doc("reply").table!.rows.find((r) => r.key === `a-${BURIED}`)!;
    expect(row.cells[3]).toBe("Low");
    expect(row.cells[2]).not.toMatch(/baby|cot/i);
    expect(doc("log").table!.rows.find((r) => r.key === BURIED)!.cells[2]).toMatch(/baby's cot/);
    expect(step("buried").pick!.right).toEqual([BURIED]);
    /* every other request is shown in full, so only the hazard was shortened */
    for (const r of REQUESTS) if (r.ref !== BURIED) expect(doc("reply").table!.rows.find((x) => x.key === `a-${r.ref}`)!.cells[2]).toBe(r.text);
    /* the certificate filed under the wrong block */
    const wrong = CERTS.filter((c) => !c.address.startsWith(c.block));
    expect(wrong.map((c) => c.key)).toEqual([WRONG_BLOCK]);
    expect(step("block").pick!.right).toEqual([WRONG_BLOCK]);
    /* the one past its date, worked out from today */
    const expired = CERTS.filter((c) => c.expiresIso < TODAY.iso);
    expect(expired.map((c) => c.key)).toEqual([EXPIRED]);
    expect(step("date").pick!.right).toEqual([EXPIRED]);
    for (const c of CERTS) expect(new Date(c.expiresIso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), c.key).toBe(c.expires);
    /* and the answer says otherwise */
    const tail = (k: string) => doc("reply").tail!.find((l) => l.key === k)!.text;
    expect(tail("gas")).toMatch(/both blocks in date/);
    expect(tail("elec")).toMatch(/both blocks in date/);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("sorts the answer High, Medium, Low, and dates today on the right weekday", () => {
    const order = doc("reply").table!.rows.map((r) => ["High", "Medium", "Low"].indexOf(r.cells[3]));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(new Date(TODAY.iso + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "long", timeZone: "UTC" })).toBe(TODAY.weekday);
    expect(P.scene).toMatch(/is on your company's account, and your company allows the repairs log in it with tenants' names taken out/);
    /* names out is not anonymous: a flat number still points to a family */
    expect(P.scene).toMatch(/A flat number can still point to one family, so the log stays in your company's account\./);
  });

  it("never puts an emergency into a sort, and sends emergencies to the company's procedure", () => {
    /* no request in the log is an emergency that would wait its turn */
    for (const r of REQUESTS) expect(r.text, r.ref).not.toMatch(/\bgas\b|smell|fire|smoke|burning|carbon monoxide|\bCO\b|wir(e|es|ing)|spark|electric|flood/i);
    const sorting = M.learn.find((L) => L.kind === "cards" && L.eyebrow === "Learn · sorting requests");
    if (!sorting || sorting.kind !== "cards") throw new Error("sorting screen");
    const card = sorting.cards!.find((c) => c.title === "Emergencies never wait")!;
    expect(card.body).toMatch(/never goes into a sort/);
    expect(card.body).toMatch(/Follow your company's emergency procedure straight away/);
    /* no procedure or number of our own */
    expect(all).not.toMatch(/\b(999|111|0800|105)\b|call the (gas|fire|emergency)/i);
    /* Prove 1: water by the fuse box is acted on now, not queued */
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("prove 1");
    expect(q.scenario).toMatch(/fuse box/);
    expect(q.options[q.answer]).toMatch(/now, through your emergency procedure/);
    expect(q.options.filter((o) => /review|Low/.test(o))).toHaveLength(2);
  });

  it("never downgrades a hazard or certifies anything, and names no law or timescale", () => {
    expect(all).not.toMatch(/Awaab|within \d+ (hours|days)|working days/i);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toBe("Raise all three with your manager today.");
    expect(step("review").choose!.options.find((o) => o.right)!.text).toMatch(/damp, mould, gas, electrical and safety/);
  });

  it("proves with five items, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
    }
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 330)!;
    expect(row.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b330\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Callowbrook Homes");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
