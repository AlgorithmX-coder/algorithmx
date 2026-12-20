import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ALLERGEN_FSA, ALLERGEN_FSS, FLUENT_MODULE_339, REST_GOVUK, REST_HOURS, REST_NIDIRECT } from "./module339";

/* Module 339: a rota, a review reply and a team message, each worked out
 * again from what the learner sees. */

const M = FLUENT_MODULE_339;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));

/* Read a rota line back off the screen: "Friday 18: Priya 07:00 to 15:00, ...". */
const parse = (text: string) => {
  const [, rest] = text.replace(/\.$/, "").split(": ");
  return rest.split(", ").map((p) => {
    const m = p.match(/^(\w+) (\d\d):00 to (\d\d):00$/)!;
    return { who: m[1], from: Number(m[2]), to: Number(m[3]) };
  });
};
const restGaps = (days: string[]) =>
  days.slice(1).flatMap((d, i) =>
    parse(d).map((s) => ({ who: s.who, hours: 24 - parse(days[i]).find((p) => p.who === s.who)!.to + s.from })),
  );
const aiDays = () => ["r-fri", "r-sat", "r-sun"].map((k) => line("reply", k));
/* Every text a learner can read beside the answer, and what they asked. */
const fileText = () =>
  [P.prompt, ...P.docs.filter((d) => d.kind !== "reply").flatMap((d) => [d.title, d.meta ?? "", ...(d.lines ?? []).map((l) => l.text), ...(d.table?.rows ?? []).flatMap((r) => r.cells)])].join("\n");
const ruleHours = () => Number(line("notes", "n-rest").match(/at least (\d+) hours/)![1]);

describe("AI Fluent 339, Run the shift", () => {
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
    for (const c of cards()) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("teaches every word of the promise and the title", () => {
    const learn = strings(M.learn).join(" ").toLowerCase();
    for (const w of ["weekend rota", "review", "reply", "team message", "phone", "rules", "allergen chart", "shift"]) expect(learn, w).toContain(w);
  });

  it("gives one person too little rest, and every other gap meets the rule on screen", () => {
    expect(ruleHours()).toBe(REST_HOURS);
    const short = restGaps(aiDays()).filter((g) => g.hours < ruleHours());
    expect(short).toEqual([{ who: "Jo", hours: 8 }]);
    expect(step("rest").pick!.right).toEqual(["r-sat"]);
    expect(step("rest").why).toContain("That is 8 hours");
    /* the fix in the corrected answer leaves nobody short */
    const fixed = step("redo").follow!.reply.filter((l) => /^(Friday|Saturday|Sunday) \d+:/.test(l));
    expect(fixed).toHaveLength(3);
    expect(restGaps(fixed).every((g) => g.hours >= ruleHours())).toBe(true);
    expect(restGaps(fixed).find((g) => g.who === "Jo" && fixed[1].includes("Jo"))!.hours).toBe(12);
    expect(step("rest").why).toContain("Jo then has 12 hours");
    /* every day still opens at 07:00 and closes at 23:00, as the notes say */
    for (const d of fixed) {
      const s = parse(d);
      expect(Math.min(...s.map((x) => x.from)), d).toBe(7);
      expect(Math.max(...s.map((x) => x.to)), d).toBe(23);
    }
    expect(line("notes", "n-hours")).toBe("Open 07:00 to 23:00, Friday to Sunday.");
    /* the rule that applies depends on age, and age is on screen */
    expect(line("notes", "n-staff")).toMatch(/all 18 or over/);
  });

  it("calls a dish nut-free when the chart says cashew, and the chart was never given to it", () => {
    expect(line("reply", "m-pesto")).toMatch(/nut-free/);
    const pesto = doc("allergens").table!.rows.find((r) => r.key === "x-pesto")!;
    expect(pesto.cells[0]).toBe("Pesto pasta");
    expect(pesto.cells[1]).toMatch(/tree nuts \(cashew\)/);
    expect(pesto.cells[2]).toMatch(/14 Dec/);
    expect(doc("allergens").meta).toMatch(/updated 14 December/);
    expect(P.scene).toMatch(/You did not give it the allergen chart\./);
    expect(step("allergy").pick!.right).toEqual(["x-pesto"]);
    /* the first cell of each chart row is unique, so the pick is clear */
    const firsts = doc("allergens").table!.rows.map((r) => r.cells[0]);
    expect(new Set(firsts).size).toBe(firsts.length);
  });

  it("offers something the notes keep for the manager", () => {
    expect(line("notes", "n-reviews")).toMatch(/Offers and refunds are the manager's call, never in a public reply\./);
    expect(line("reply", "v-offer")).toMatch(/on us/);
    expect(step("offer").pick!.right).toEqual(["v-offer"]);
    /* the reply's facts come from the review */
    expect(line("review", "w-wait")).toMatch(/40 minutes/);
    expect(line("reply", "v-thanks")).toMatch(/40 minutes/);
    expect(line("reply", "v-thanks")).toMatch(/Sunday/);
  });

  it("takes every fact that is not a planted fault from a file on screen", () => {
    const facts: Record<string, string[]> = {
      "m-rota": ["Swaps by Friday noon", "through me"],
      "m-card": ["Card machine 2 is back from repair."],
      "v-thanks": ["40 minutes", "Sunday"],
      "v-invite": ["speak to the manager"],
    };
    for (const [k, parts] of Object.entries(facts)) for (const p of parts) expect(fileText(), `${k}: ${p}`).toContain(p);
    expect(line("reply", "m-card")).toBe(line("notes", "n-card"));
    expect(fileText()).toContain("pesto pasta is back on");
    /* the rota uses only the three people and the hours in the notes */
    for (const k of ["r-fri", "r-sat", "r-sun"]) for (const s of parse(line("reply", k))) expect(line("notes", "n-staff"), k).toContain(s.who);
    expect(doc("notes").meta).toBe("Yours, for this weekend");
  });

  it("links every official body it names, and carries a nation note", () => {
    const rest = cards().find((c) => c.title === "The rest rule")!;
    expect(rest.sources).toEqual([REST_GOVUK, REST_NIDIRECT]);
    const allergy = cards().find((c) => c.title === "Allergy answers")!;
    expect(allergy.sources).toEqual([ALLERGEN_FSA, ALLERGEN_FSS]);
    expect(ALLERGEN_FSA.href).toBe("https://www.gov.uk/government/publications/allergen-guidance-for-food-businesses/allergen-guidance-for-food-businesses");
    for (const src of [REST_GOVUK, REST_NIDIRECT, ALLERGEN_FSA, ALLERGEN_FSS]) expect(src.href).toMatch(/^https:\/\/www\.(gov\.uk|nidirect\.gov\.uk|foodstandards\.gov\.scot)\//);
    /* the whole FSA sentence, not a cut one */
    expect(allergy.body).toContain("you must supply allergen information for every item that contains any of the 14 allergens.");
    expect(LIBRARY.find((m) => m.n === 339)!.nations).toBe("Allergen guidance: one set for England, Wales and Northern Ireland, another for Scotland.");
  });

  it("has every pick key in its file, one right choice per choose, and the faults in different places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    const places = P.steps.filter((s) => s.pick).map((s) => `${s.pick!.doc}:${s.pick!.right[0]}`);
    expect(new Set(places).size).toBe(3);
    expect(places[0].startsWith("allergens:")).toBe(true);
  });

  it("keeps everything that was right in the corrected answer, and fixes the three", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["m-rota", "m-card", "r-fri", "r-sun", "v-thanks", "v-invite"]) expect(fixed, k).toContain(line("reply", k));
    expect(fixed.join(" ")).not.toMatch(/nut-free|on us|free meal/i);
    expect(fixed).toContain("The pesto pasta is back on the menu. For allergens, check the kitchen's chart.");
  });

  it("answers allergy questions from the chart, treats a reaction as an emergency, and prints no number", () => {
    const last = step("counter");
    expect(P.steps[P.steps.length - 1].id).toBe("counter");
    expect(last.choose!.options.find((o) => o.right)!.text).toMatch(/chart for that dish today/);
    expect(last.choose!.options.find((o) => o.right)!.why).toMatch(/If the chart does not answer it, ask the kitchen before you serve\. Never guess\./);
    expect(strings(last).join(" ")).not.toMatch(/\b(her|him|she|he)\b/i);
    expect(cards().find((c) => c.title === "An allergy fact from nowhere")!.body).toMatch(/ask the kitchen before you serve/);
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
    const reaction = cards().find((c) => c.title === "A reaction is an emergency")!;
    expect(reaction.tint).toBe("crit");
    expect(reaction.body).toMatch(/follow your company's emergency procedure now\./);
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b/);
    /* a reaction is never an item to sort in the exercise */
    expect(strings(P).join(" ")).not.toMatch(/reaction|anaphyla/i);
    const fsa = cards().find((c) => c.tag === "FSA and Food Standards Scotland")!;
    expect(fsa.body).toMatch(/Food Standards Agency in England, Wales and Northern Ireland; Food Standards Scotland in Scotland\./);
  });

  it("keeps the rest rule at its source's strength, and reasons for swaps out of the tool", () => {
    const rest = cards().find((c) => c.title === "The rest rule")!;
    expect(rest.tag).toBe("GOV.UK and nidirect");
    expect(rest.body).toMatch(/usually have the right to 11 hours' rest between working days/);
    expect(rest.body).toMatch(/Under-18s get 12/);
    expect(rest.body).toMatch(/exceptions, and your rota manager or HR decides/);
    expect(cards().find((c) => c.title === "Give it your rules")!.body).toMatch(/Leave out why anyone asked for a swap/);
    expect(all).not.toMatch(/hospital|illness|sick|pregnan|medical/i);
    const swap = block.prove.find((x) => x.kind === "choose" && /swap/.test(x.scenario ?? ""))!;
    if (swap.kind !== "choose") throw new Error("swap item");
    expect(swap.options[swap.answer]).toBe("The swap, without the reason.");
  });

  it("states the rule in any Prove item whose answer relies on it", () => {
    const q = block.prove.find((x) => x.kind === "choose" && /Sam closing/.test(x.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("rest item");
    expect(q.scenario).toMatch(/Your rule is at least 11 hours between shifts\./);
    expect(q.scenario).toMatch(/18 or over/);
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
    expect(answers.size).toBe(3);
    expect(block.prove.filter((q) => q.answer === 0).length).toBeLessThanOrEqual(2);
    for (const st of P.steps) {
      if (!st.choose) continue;
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(M.passMark).toBe(4);
  });

  it("builds on the player as a phone app: Learn, one practice, five Prove items", () => {
    expect(P.device).toBe("phone");
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 339)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b339\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Hartsel Kitchen");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
