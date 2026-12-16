import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_338, MISREAD, MOVED, ORDER } from "./module338";

/* Module 338: the day shift's actions and the five biggest stock gaps,
 * every gap worked out again from the rows the learner sees. */

const M = FLUENT_MODULE_338;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));

/* What the learner sees, read back off the screen. */
const count = () => doc("count").table!.rows.map((r) => ({ code: r.cells[0], item: r.cells[1], n: Number(r.cells[2]), unit: r.cells[3] }));
const system = () => doc("system").table!.rows.map((r) => ({ code: r.cells[0], item: r.cells[1], n: Number(r.cells[2]), unit: r.cells[3] }));
const packOf = () => Number(line("delivery", "n-tom").match(/cases of (\d+) tins/)![1]);
/* The real gap: the count in the system's unit, minus the system. */
const realGap = (code: string) => {
  const c = count().find((r) => r.code === code)!;
  const s = system().find((r) => r.code === code)!;
  return (c.unit.startsWith("case") ? c.n * packOf() : c.n) - s.n;
};
/* The gap as the answer took it: the count as written. */
const rawGap = (code: string) => count().find((r) => r.code === code)!.n - system().find((r) => r.code === code)!.n;
const top5 = (gap: (c: string) => number) =>
  count()
    .map((r) => r.code)
    .filter((c) => gap(c) !== 0)
    .sort((a, b) => Math.abs(gap(b)) - Math.abs(gap(a)))
    .slice(0, 5);
const gapLines = () => doc("reply").lines!.filter((l) => l.key?.startsWith("d-"));
const firstNumber = (s: string) => Number(s.match(/\): (\d+) /)![1]);

describe("AI Fluent 338, Keep it moving", () => {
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
    for (const w of ["handover", "action", "late order", "stock gap", "delivery note", "count", "moving"]) expect(learn, w).toContain(w);
  });

  it("moves one date off the handover, and the other actions tie to their sources", () => {
    expect(line("handover", "h-order")).toContain(ORDER.due);
    expect(line("reply", "a-order")).toContain(ORDER.aiDue);
    expect(line("reply", "a-order")).not.toContain(ORDER.due);
    expect(line("handover", "h-printer")).toContain("Thursday morning");
    expect(line("reply", "a-printer")).toContain("Thursday morning");
    expect(line("handover", "h-printer")).toMatch(/label printer at the packing bench/);
    expect(line("delivery", "n-signed")).toMatch(/1 case of olive oil damaged, kept aside/);
    expect(line("reply", "a-claim")).toMatch(/1 case of olive oil damaged on delivery, kept aside/);
    expect(step("date").pick!.right).toEqual(["a-order"]);
    /* the reason relies on the event day, which is on screen */
    expect(line("handover", "h-order")).toMatch(/event is on the Friday/);
  });

  it("lists the five biggest gaps as the answer took them, with one unit read as a gap", () => {
    const listed = gapLines().map((l) => l.key!.slice(2));
    expect(listed).toEqual(top5(rawGap));
    for (const l of gapLines()) expect(firstNumber(l.text), l.key).toBe(Math.abs(rawGap(l.key!.slice(2))));
    expect(count().find((r) => r.code === MISREAD)!.unit).toMatch(/^case of \d+$/);
    expect(system().find((r) => r.code === MISREAD)!.unit).toBe("tin");
    expect(count().filter((r) => r.unit.startsWith("case"))).toHaveLength(1);
    expect(realGap(MISREAD)).toBe(0);
    expect(step("units").pick!.right).toEqual([`d-${MISREAD}`]);
    const c = count().find((r) => r.code === MISREAD)!;
    expect(step("units").why).toContain(`${c.n * packOf()} tins`);
    /* the true fifth gap is named in the reason */
    expect(top5(realGap)).not.toContain(MISREAD);
    expect(step("units").why).toMatch(/cooking foil, 1 roll short/);
    expect(top5(realGap)[4]).toBe("30809");
  });

  it("puts one gap down to theft when the handover records the move", () => {
    expect(line("reply", `d-${MOVED.code}`)).toMatch(/theft/i);
    expect(-rawGap(MOVED.code)).toBe(MOVED.boxes);
    expect(line("handover", "h-move")).toContain(`${MOVED.boxes} boxes`);
    expect(step("cause").pick!.right).toEqual(["h-move"]);
    expect(step("cause").why).toMatch(/A count gap never shows who or why/);
    /* no other answer line guesses a cause about people */
    for (const l of doc("reply").lines!.filter((x) => x.key && x.key !== `d-${MOVED.code}`)) expect(l.text, l.key).not.toMatch(/theft|stole|who was on/i);
    /* the olive oil gap is the damaged case on the delivery note */
    expect(-realGap("30205")).toBe(6);
    expect(line("delivery", "n-oil")).toMatch(/cases of 6 bottles/);
  });

  it("has every pick key in its file, and one right choice per choose", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    /* the three planted faults sit in different places */
    const places = P.steps.filter((s) => s.pick).map((s) => `${s.pick!.doc}:${s.pick!.right[0]}`);
    expect(new Set(places).size).toBe(3);
    expect(places.filter((p) => p.startsWith("reply:"))).toHaveLength(2);
  });

  it("keeps everything that was right in the corrected answer, and fixes the three", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["a-printer", "a-claim", "d-30533", "d-30205", "d-30647"]) expect(fixed, k).toContain(line("reply", k));
    expect(fixed).toContain(`${ORDER.customer}, ${ORDER.po}: goes out ${ORDER.due}.`);
    expect(fixed.join(" ")).not.toContain(ORDER.aiDue);
    expect(fixed.join(" ")).not.toMatch(/tomatoes|theft|camera/i);
    expect(fixed.some((l) => /blue roll out to returns/.test(l))).toBe(true);
    expect(fixed).toContain("Cooking foil (30809): 1 roll short.");
    /* the right option uses only what is on screen */
    const right = redo.choose!.options.find((o) => o.right)!.text;
    expect(right).toContain(ORDER.po);
    expect(right).toContain(`cases of ${packOf()}`);
  });

  it("ends on the gap nobody can explain: the manager, not a chat, and never a hidden change", () => {
    const rice = step("rice");
    expect(rice.title).toContain(`${-realGap("30533")} bags short`);
    expect(rice.choose!.options.find((o) => o.right)!.text).toMatch(/manager/);
    expect(rice.choose!.options.some((o) => o.text.includes(String(count().find((r) => r.code === "30533")!.n)))).toBe(true);
    expect(`${rice.title} ${rice.task}`).not.toMatch(/ready|look right|checked|matches/i);
    expect(P.steps[P.steps.length - 1].id).toBe("rice");
  });

  it("keeps danger out of any list, and work files on the work account", () => {
    const danger = cards().find((c) => c.title === "Danger first")!;
    expect(danger.tint).toBe("crit");
    expect(danger.body).toMatch(/stop, keep people clear and follow your site's procedure now\. It never goes on a list\./);
    const q = block.prove.find((x) => x.kind === "choose" && /forklift/.test(x.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("danger item");
    expect(q.options[q.answer]).toMatch(/^Stop, keep people clear/);
    /* no answer line or action puts danger on the list */
    expect(strings(P.docs).join(" ")).not.toMatch(/rack|spill|blocked exit|sensor|dock door/i);
    /* the delivery came before the count began, and the export after it ended */
    expect(line("delivery", "n-signed")).toMatch(/04:15/);
    expect(doc("count").meta).toMatch(/04:30 to 05:15/);
    expect(doc("system").meta).toMatch(/05:30/);
    expect(P.scene).toMatch(/on the work account your company gave you/);
    const acct = block.prove.find((x) => x.kind === "choose" && x.stem === "Which account?")!;
    if (acct.kind !== "choose") throw new Error("account item");
    expect(acct.options[acct.answer]).toBe("The account your company gave you.");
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

  it("builds on the player: Learn, one practice, five Prove items, not phone first", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 338)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst ?? false).toBe(false);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b338\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|in minutes/i);
    expect(M.sim?.company).toBe("Kestowe Foodservice");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
