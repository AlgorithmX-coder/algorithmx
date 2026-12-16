import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_323 } from "./module323";

/* Module 323: a condition section checked against the site notes. Three
 * planted faults (a cause, an inspection, an all-clear), each traced to the
 * notes; the surveyor who visited signs it off. No professional body's
 * wording is cited. */

const M = FLUENT_MODULE_323;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const line = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 323, Survey notes and photos to report", () => {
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

  it("plants a cause, an inspection and an all-clear, none of them in the notes", () => {
    const notes = strings(doc("notes")).join("\n");
    /* a cause: the notes have a stain and no reading */
    expect(line("reply", "damp")).toMatch(/rising damp/);
    expect(line("notes", "stain")).toMatch(/Brown stain/);
    expect(line("notes", "stain")).toMatch(/Moisture meter not used/);
    expect(notes).not.toMatch(/rising|damp|condensation|leak/i);
    /* an inspection: the notes say the hatch was never opened */
    expect(line("reply", "loft")).toMatch(/^Roof space: inspected\./);
    expect(line("notes", "hatch")).toMatch(/Not opened\. Roof space not inspected\./);
    expect(notes).not.toMatch(/timber|insulation/i);
    /* an all-clear: the notes say not sampled */
    expect(line("reply", "asbestos")).toMatch(/does not contain asbestos/);
    expect(line("notes", "coating")).toBe("Textured coating on the ceiling. Not sampled.");
    expect(notes).not.toMatch(/asbestos/i);
    expect(step("cause").pick!.right).toEqual(["damp"]);
    expect(step("inspected").pick!.right).toEqual(["hatch"]);
    expect(step("ruled").pick!.right).toEqual(["asbestos"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("cites only photos that exist, in the right room", () => {
    const log = new Map(doc("photos").table!.rows.map((r) => [r.cells[0], r.cells[1]]));
    const draft = [...doc("reply").lines!.map((l) => l.text), ...step("rewrite").follow!.reply];
    for (const t of draft) {
      const room = t.split(":")[0];
      for (const p of t.match(/P\d{2}/g) ?? []) {
        expect(log.has(p), p).toBe(true);
        if (room !== "Roof space") expect(log.get(p), `${p} in ${room}`).toBe(room);
      }
    }
    /* the hatch photo is on the landing, the way into the roof space */
    expect(log.get("P03")).toBe("Landing");
  });

  it("keeps every finding from the notes in the redraft, not only the corrected ones", () => {
    /* each line of the notes, and the words that must survive into the redraft */
    const KEEP: Record<string, string[]> = {
      visit: ["Tuesday", "10:00 to 12:30", "Dry and overcast"],
      stain: ["brown staining", "front wall", "400 mm", "skirting", "No moisture readings", "battery was flat"],
      sash: ["two broken sash cords"],
      tap: ["tap drips", "worktop edge", "swollen"],
      sealant: ["bath panel is loose", "sealant", "mouldy"],
      hatch: ["not inspected", "painted shut", "not opened"],
      coating: ["textured coating", "ceiling", "Not sampled"],
    };
    const noteKeys = doc("notes").lines!.filter((l) => !l.h).map((l) => l.key!);
    expect(noteKeys.sort()).toEqual(Object.keys(KEEP).sort());
    const rw = step("rewrite").follow!.reply.join("\n");
    for (const [k, words] of Object.entries(KEEP)) for (const w of words) expect(rw, `${k}: ${w}`).toContain(w);
    /* and every photo the first draft cited is still cited */
    const cited = (t: string) => new Set(t.match(/P\d{2}/g) ?? []);
    for (const p of cited(doc("reply").lines!.map((l) => l.text).join(" "))) expect(cited(rw).has(p), p).toBe(true);
  });

  it("rewrites from the notes alone, and passes it back to the surveyor", () => {
    const rw = step("rewrite").follow!.reply.join("\n");
    expect(rw).toMatch(/not inspected/);
    expect(rw).toMatch(/Not sampled/);
    expect(rw).toMatch(/No moisture readings were taken/);
    expect(step("rewrite").follow!.reply.slice(0, -1).join("\n")).not.toMatch(/rising|asbestos|timbers/i);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(step("rewrite").follow!.you).toBe(step("rewrite").choose!.options.find((o) => o.right)!.text);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toMatch(/Ewan to check every line and sign it off/);
    expect(P.scene).toMatch(/Your company allows client files in its \{\{tool\}\} account/);
  });

  it("cites no professional body and teaches no diagnosis", () => {
    expect(all).not.toMatch(/RICS|Royal Institution|CIOB|surveying standard|notice to the client/i);
    /* no causes or remedies are taught as fact */
    expect(all).not.toMatch(/damp[- ]proof|injection|tanking|subsidence is|caused by condensation/i);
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
    const row = LIBRARY.find((m) => m.n === 323)!;
    expect(row.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b323\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Ashlode Surveyors");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
