import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_325, HSE } from "./module325";

/* Module 325: a template risk assessment checked against the site visit,
 * the bookings and the crew. Three planted gaps, HSE quoted word for word,
 * and no control taught: the competent person decides and signs. */

const M = FLUENT_MODULE_325;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const line = (id: string, key: string) => doc(id).lines!.find((l) => l.key === key)!.text;
const step = (id: string) => P.steps.find((s) => s.id === id)!;

describe("AI Fluent 325, Risk assessments and toolbox talks", () => {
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

  it("plants a missed power line, a missed school and the wrong access, each found in its source", () => {
    const draft = strings(doc("reply")).join("\n");
    expect(line("notes", "line")).toMatch(/Overhead power line/);
    expect(draft).not.toMatch(/power|overhead|cable/i);
    expect(line("notes", "school")).toMatch(/Primary school next door/);
    expect(draft).not.toMatch(/school|children/i);
    expect(line("notes", "scaffold")).toMatch(/Scaffold booked/);
    expect(line("reply", "access")).toMatch(/ladders/);
    expect(draft).not.toMatch(/scaffold/i);
    expect(step("line").pick!.right).toEqual(["line"]);
    expect(step("access").pick!.right).toEqual(["access"]);
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    /* the crew's question about the boards matches the notes' missing register */
    expect(line("notes", "register")).toMatch(/none held/);
    expect(line("crew", "boards")).toMatch(/no\. 3/);
  });

  it("leaves every control to the competent person, and teaches none", () => {
    expect(all).not.toMatch(/\b\d+(\.\d+)?\s?(m|metres?)\s+(from|away|clear)\b|\b(safe distance|exclusion zone|isolat\w*|barriers?|banksman|hi-?vis|harness|PPE|edge protection|guard ?rails?|permit to work)\b/i);
    expect(all).not.toMatch(/rule of thumb/i);
    expect(step("sign").choose!.options.find((o) => o.right)!.text).toBe("Take your findings to Ruth to write it with the crew.");
    expect(P.task).toMatch(/Ruth, who your company names as competent: she writes the assessment with the crew/);
    const stops = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("where it stops"));
    if (!stops || stops.kind !== "cards") throw new Error("missing");
    expect(stops.cards!.map((c) => c.title)).toEqual(["Yes: find gaps", "Yes: draft the toolbox talk", "No: write the assessment", "No: say it is safe or sign it"]);
  });

  it("stops the work for a safety gap, and never treats a checked draft as the assessment", () => {
    expect(step("line").why).toMatch(/stops the work: take it to Ruth, and nothing goes ahead until she has dealt with it/);
    for (const id of ["school", "crew"]) expect(step(id).choose!.options.find((o) => o.right)!.text, id).toMatch(/^Stop, and take/);
    /* "add a line" is never the answer to a safety gap */
    for (const st of P.steps) for (const o of st.choose?.options ?? []) if (o.right) expect(o.text, st.id).not.toMatch(/^Add\b/);
    /* the only mention of a safe method statement says a checked draft is not one */
    for (const m of all.match(/[^.\n]*safe method statement[^.\n]*/gi) ?? []) expect(m, m).toMatch(/is not a safe method statement/);
    expect(all).toMatch(/writes or rewrites it with the crew/);
    expect(all).toMatch(/comments are part of the assessment/);
  });

  it("quotes HSE word for word, with its page, date and the day read", () => {
    const hse = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("what HSE says"));
    if (!hse || hse.kind !== "cards") throw new Error("missing");
    const card = hse.cards![0];
    expect(card.body).toBe(`HSE's example risk assessments come with this warning: "${HSE.quote}." Page last updated ${HSE.updated}; read ${HSE.read}.`);
    /* the whole sentence, and the next: the safety reason is never cut off */
    expect(HSE.quote).toBe("Do not just copy an example and put your company name to it as that would not satisfy the law and would not protect your employees. You must think about the specific hazards and controls your business needs");
    expect(JSON.stringify(M)).not.toMatch(/satisfy the law(\.|\\")/);
    /* HSE regulates in Great Britain: the catalogue row says so, and names HSENI */
    expect(LIBRARY.find((m) => m.n === 325)!.nations).toBe("HSE regulates health and safety in Great Britain. In Northern Ireland, HSENI does.");
    expect(card.sources![0].href).toBe("https://www.hse.gov.uk/simple-health-safety/risk/risk-assessment-template-and-examples.htm");
    expect(hse.lead).toMatch(/HSE, Britain's national regulator for workplace health and safety,/);
    expect(all).not.toMatch(/regulates workplaces/);
    expect(hse.lead).toMatch(/publishes example risk assessments/);
    /* our reading is marked as ours */
    expect(hse.cards![1].title).toBe("An AI draft is no different");
    expect(hse.cards![1].tag).toBe("Our reading, not HSE's");
    expect(hse.cards![1].body).toMatch(/^HSE's warning is about its own examples\. We read/);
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
    const row = LIBRARY.find((m) => m.n === 325)!;
    expect(row.available).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b325\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Hendra Roofline");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
