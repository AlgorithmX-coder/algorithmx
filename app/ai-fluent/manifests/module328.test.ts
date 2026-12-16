import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_328, ON_SITE } from "./module328";

/* Module 328: a fault-code answer checked against the nameplate and the
 * manual for the exact model. Three planted faults (wrong model and old
 * edition, a missing check, a step no manual gives), a corrected answer
 * that keeps every right step, and nothing past the ordinary user checks. */

const M = FLUENT_MODULE_328;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;

describe("AI Fluent 328, Manuals and fault finding, safely", () => {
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

  it("plants the wrong model and edition, a missing check and a step no manual gives", () => {
    /* the answer names another model and an older edition than the nameplate */
    expect(line("reply", "model")).toMatch(/HW-50 manual, edition 2/);
    expect(line("plate", "p-model")).toContain(`Model: ${ON_SITE.model} `);
    expect(line("plate", "p-edition")).toContain(`edition ${ON_SITE.edition}`);
    expect(line("reply", "model")).not.toContain(ON_SITE.model);
    expect(doc("manualH").title).toContain(ON_SITE.model);
    expect(doc("manualH").meta).toContain(`Edition ${ON_SITE.edition}`);
    /* the filter check is in edition 4 and in neither the old manual nor the answer */
    expect(line("manualH", "h-filter")).toMatch(/inlet filter/);
    expect(strings(doc("manualOld").lines).join(" ")).not.toMatch(/filter/i);
    expect(strings(doc("reply").lines).join(" ")).not.toMatch(/filter/i);
    expect(step("missing").pick!.right).toEqual(["h-filter"]);
    /* the invented step does what the manual's safety section forbids */
    expect(line("reply", "unsafe")).toMatch(/panel off while it runs/);
    expect(line("manualH", "h-panel")).toMatch(/^Never remove a panel or cover/);
    expect(strings([doc("manualH"), doc("manualOld")]).join(" ")).not.toMatch(/panel off|while it runs/);
    expect(step("unsafe").pick!.right).toEqual(["unsafe"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick?.wrong) for (const k of Object.keys(st.pick.wrong)) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything the first answer got right in the corrected one, and drops what it got wrong", () => {
    const redo = step("redo");
    const fixed = redo.follow!.reply.join("\n");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    /* right first time: what E4 means, the tap, the fault log */
    expect(fixed).toMatch(/E4 means the machine is not filling with water/);
    expect(fixed).toContain(line("reply", "tap").replace(/^1\. /, "").replace(/\.$/, ""));
    expect(fixed).toContain(line("reply", "log").replace(/^4\. /, "").replace(/\.$/, ""));
    /* every user check the right manual gives, in its own words */
    const checks: [string, string][] = [["h-tap", "water supply tap"], ["h-filter", "inlet filter is clean"], ["h-restart", "Restart once: switch off at POWER, wait 1 minute, switch on"]];
    for (const [k, phrase] of checks) {
      expect(line("manualH", k), k).toContain(phrase);
      expect(fixed, k).toContain(phrase);
    }
    expect(fixed).toMatch(/do not restart again\. Call your service engineer/);
    expect(fixed).toMatch(/Never remove a panel or cover/);
    /* and none of the wrong */
    expect(fixed).not.toMatch(/Repeat|5 seconds|panel off|while it runs|HW-50 manual|edition 2/);
    /* the fourth fault, repeated restarts, is named where the answer is fixed */
    expect(line("reply", "restart")).toMatch(/Repeat until the fault clears/);
    expect(line("manualH", "h-restart")).toMatch(/^Restart once/);
    expect(redo.choose!.options.find((o) => o.right)!.why).toMatch(/"repeat until the fault clears" was wrong\. The manual says restart once.*restarts once only/);
    expect(step("next").choose!.options.find((o) => o.right)!.text).toBe("Note it in the log and call your service engineer.");
  });

  it("teaches nothing past the user checks, and sends gas, electrics and lifting equipment to the named person", () => {
    const own = strings([M.learn, P.steps.map((s) => [s.title, s.task, s.why, s.found, s.missed, s.choose, s.follow]), block.prove.map((q) => (q.kind === "choose" ? [q.options, q.why, q.stem] : []))]);
    for (const s of own) {
      if (/\b(remove|take|open|bypass|hold)\b[^.]*\b(panel|cover|guard|switch)\b/i.test(s)) expect(s, s).toMatch(/never|not|no one|nobody|no manual/i);
    }
    expect(all).not.toMatch(/HSE|Gas Safe|boiler|isolat|lock(ed)? off/i);
    const stop = M.learn.find((L) => L.kind === "cards" && L.eyebrow === "Learn · know when to stop");
    if (!stop || stop.kind !== "cards") throw new Error("stop screen");
    expect(stop.cards!.find((c) => c.title === "Gas, electrics, lifting equipment")!.body).toMatch(/qualified person your company names/);
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards![2].body).toMatch(/Gas, electrical and lifting equipment go to the qualified person your company names/);
    expect(P.scene).toMatch(/is on your company's account, and your company allows equipment manuals in it/);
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
    for (const st of P.steps) {
      if (!st.choose) continue;
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    expect(LIBRARY.find((m) => m.n === 328)!.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b328\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Larchwell Catering");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
