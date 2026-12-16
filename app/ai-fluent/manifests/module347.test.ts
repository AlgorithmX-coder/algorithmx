import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { ALLERGEN_XC, FLUENT_MODULE_347, PPDS_FSA, PPDS_FSS } from "./module347";

/* Module 347: a prep list, an order and a specials board, each figure
 * worked out again from what the learner sees. */

const M = FLUENT_MODULE_347;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const num = (s: string) => Number(s.match(/(\d+)\.?$/)![1]);

/* What the learner sees, read back off the screen. */
const orders = () => doc("orders").table!.rows.map((r) => ({ key: r.key!, who: r.cells[0], item: r.cells[1], n: Number(r.cells[2]) }));
const stock = () => doc("stock").table!.rows.map((r) => ({ key: r.key!, item: r.cells[0], have: Number(r.cells[1]), keep: Number(r.cells[2]) }));
const ordered = (item: string) => orders().filter((o) => o.item === item).reduce((n, o) => n + o.n, 0);
const fileText = () =>
  [P.prompt, ...P.docs.filter((d) => d.kind !== "reply").flatMap((d) => [d.title, d.meta ?? "", ...(d.lines ?? []).map((l) => l.text), ...(d.table?.rows ?? []).flatMap((r) => r.cells)])].join("\n");
/* The 14 allergens' short names, as a label would emphasise them. */
const CAPS = ["CELERY", "WHEAT", "BARLEY", "RYE", "OATS", "CRUSTACEANS", "EGG", "FISH", "LUPIN", "MILK", "MOLLUSCS", "MUSTARD", "PEANUTS", "SESAME", "SOYA", "SULPHITES", "NUTS"];

describe("AI Fluent 347, Kitchen and counter", () => {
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
    for (const w of ["prep list", "order", "menu wording", "phone", "allergen", "today's label", "kitchen", "counter"]) expect(learn, w).toContain(w);
  });

  it("copies last week's prep for one sandwich, and the other ties to the orders", () => {
    expect(num(line("reply", "p-chicken"))).not.toBe(ordered("Coronation chicken"));
    expect(line("notes", "n-lastprep")).toContain(`coronation chicken ${num(line("reply", "p-chicken"))}`);
    expect(num(line("reply", "p-cheese"))).toBe(ordered("Cheese salad"));
    expect(step("prep").pick!.right).toEqual(["p-chicken"]);
    expect(step("prep").why).toContain(`make ${ordered("Coronation chicken")}`);
    expect(step("prep").why).toContain(`${ordered("Coronation chicken") - num(line("reply", "p-chicken"))} short`);
  });

  it("orders what you keep for one item without taking off the shelf, and the rest tie", () => {
    const want = (k: string) => {
      const s = stock().find((x) => x.key === k)!;
      return s.keep - s.have;
    };
    expect(num(line("reply", "q-chicken"))).toBe(want("s-chicken"));
    expect(num(line("reply", "q-bread"))).toBe(want("s-bread"));
    const mayo = stock().find((x) => x.key === "s-mayo")!;
    expect(num(line("reply", "q-mayo"))).toBe(mayo.keep);
    expect(num(line("reply", "q-mayo"))).not.toBe(want("s-mayo"));
    expect(step("stock").pick!.right).toEqual(["s-mayo"]);
    expect(step("stock").why).toContain(`order ${want("s-mayo")}, not ${mayo.keep}`);
    expect(step("stock").why).toContain(`leaves ${mayo.have + mayo.keep} tubs`);
  });

  it("misses an allergen on today's label, and lists every other one the dish's labels show", () => {
    const recipe = line("notes", "n-recipe").toLowerCase();
    const dishLabels = doc("labels").lines!.filter((l) => ["mayonnaise", "wholemeal", "curry", "chicken"].some((w) => l.text.toLowerCase().startsWith(w) || l.text.toLowerCase().includes(w + " ")));
    expect(dishLabels.length).toBe(4);
    for (const w of ["chicken", "mayonnaise", "curry", "wholemeal"]) expect(recipe, w).toContain(w);
    const onLabels = new Set(doc("labels").lines!.flatMap((l) => CAPS.filter((c) => l.text.includes(c))));
    expect([...onLabels].sort()).toEqual(["EGG", "MUSTARD", "WHEAT"]);
    const board = line("reply", "b-allergens").toLowerCase();
    expect(board).toContain("egg");
    expect(board).toContain("wheat");
    expect(board).not.toContain("mustard");
    expect(line("labels", "l-mayo")).toMatch(/new supplier from 15 December/);
    expect(line("notes", "n-lastboard")).toContain(line("reply", "b-allergens"));
    expect(step("label").pick!.right).toEqual(["l-mayo"]);
  });

  it("tells the learner what the AI was not given, and what the tabs cover", () => {
    expect(P.scene).toContain("You did not give it today's labels.");
    expect(doc("labels").meta).toBe("Photos of today's labels, for the coronation chicken");
    const mayo = stock().find((x) => x.key === "s-mayo")!;
    expect(line("labels", "l-mayo")).toContain(`All ${mayo.have} tubs in stock are the new supplier's.`);
    expect(line("notes", "n-delivery")).toBe("Supplier: order by 20:00 for delivery at 07:00 next day.");
  });

  it("uses one name for the chicken in the stock, the order and the label", () => {
    expect(stock().find((x) => x.key === "s-chicken")!.item).toMatch(/^Cooked chicken breast/);
    expect(line("reply", "q-chicken")).toMatch(/^Cooked chicken breast/);
    expect(line("labels", "l-chicken")).toMatch(/^Cooked chicken breast/);
    expect(all).not.toMatch(/(^|[^d] )Chicken breast/);
  });

  it("proves with new figures, not the practice's own", () => {
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    const nums = ((q.scenario ?? "").match(/\d+/g) ?? []).map(Number);
    expect(nums).not.toContain(36);
    expect(nums).not.toContain(48);
    expect(q.options[q.answer]).toContain(String(14 + 9 + 15));
  });

  it("takes every fact that is not a planted fault from a file on screen", () => {
    expect(fileText()).toContain(line("reply", "b-name"));
    expect(line("notes", "n-lastboard")).toContain(line("reply", "b-desc"));
    expect(fileText()).toContain("Cooked chicken breast, 5 kg bag");
    expect(fileText()).toContain("Mayonnaise, 2.5 litre tub");
    expect(fileText()).toContain("Wholemeal loaf");
    expect(fileText()).toContain("Cheese salad");
  });

  it("has every pick key in its file, one right choice per choose, and the faults in different files", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["reply", "stock", "labels"]);
  });

  it("keeps everything that was right in the corrected answer, fixes the two figures, and leaves allergens to the person", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["p-cheese", "q-chicken", "q-bread", "b-name", "b-desc"]) expect(fixed, k).toContain(line("reply", k));
    expect(fixed).toContain(`Coronation chicken sandwiches: ${ordered("Coronation chicken")}.`);
    const mayo = stock().find((x) => x.key === "s-mayo")!;
    expect(fixed).toContain(`Mayonnaise, 2.5 litre tubs: ${mayo.keep - mayo.have}.`);
    /* the AI never writes the final allergen list */
    expect(fixed.join(" ")).not.toMatch(/Allergens: (egg|cereals|wheat|mustard|milk)/i);
    expect(fixed).toContain("Allergens: left for you to add from today's labels.");
  });

  it("ends on who writes the allergen line, and never says it is ready", () => {
    const last = step("board");
    expect(P.steps[P.steps.length - 1].id).toBe("board");
    expect(last.choose!.options.find((o) => o.right)!.text).toBe("You, from today's label on each ingredient.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
    const key = cards().find((c) => c.title === "Allergens from today's label")!;
    expect(key.body).toMatch(/A changed supplier or ingredient means a new check\./);
    expect(key.body).toMatch(/Never let the AI write the final allergen list\./);
    /* the labels are not the whole answer: may contain, and your own kitchen */
    expect(key.body).toMatch(/"may contain"/);
    expect(key.body).toMatch(/shared boards, knives, fryer oil/);
    expect(key.sources).toEqual([ALLERGEN_XC]);
    expect(ALLERGEN_XC.href).toMatch(/#avoiding-allergen-cross-contamination$/);
    expect(last.choose!.options.find((o) => o.right)!.why).toMatch(/"may contain".*shared boards, knives and fryer oil/);
  });

  it("quotes the labelling rule at its strength, links both sources and carries a nation note", () => {
    const c = cards().find((x) => x.title === "Labels on packed food")!;
    expect(c.body).toMatch(/needs to show the name of the food, an ingredients list, and any of the 14 allergens emphasised in it/);
    expect(c.body).toMatch(/Food Standards Scotland says it "must be fully labelled with any of the 14 allergens emphasised on the list of ingredients"\./);
    expect(c.body).not.toMatch(/says the same/);
    expect(c.sources).toEqual([PPDS_FSA, PPDS_FSS]);
    expect(PPDS_FSA.href).toMatch(/^https:\/\/www\.gov\.uk\//);
    expect(PPDS_FSS.href).toMatch(/^https:\/\/www\.foodstandards\.gov\.scot\//);
    expect(LIBRARY.find((m) => m.n === 347)!.nations).toMatch(/England, Wales and Northern Ireland.*Scotland/);
    /* no nut-free claim repeated from another module, and no number to ring */
    expect(all).not.toMatch(/nut-free|\b999\b|\b111\b/i);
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
    const row = LIBRARY.find((m) => m.n === 347)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b347\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Ollerby Deli");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
