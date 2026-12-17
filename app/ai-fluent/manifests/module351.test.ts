import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { FLUENT_MODULE_351, HSE_PESTICIDES, HSE_SUD, VMD_RECORDS, VMR_REG19 } from "./module351";

/* Module 351: a spray record, a medicine record and a plan, every figure
 * read back off the tank sheet, the labels and the notes on screen. */

const M = FLUENT_MODULE_351;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));
const card = (title: string) => cards().find((c) => c.title === title)!;
const tank = () => {
  const r = doc("tank").table!.rows.find((x) => x.cells[0].endsWith(", today"))!;
  return { key: r.key!, field: r.cells[0].replace(/, today$/, ""), ha: Number(r.cells[1]), rate: Number(r.cells[2]), used: Number(r.cells[3]) };
};
const num = (s: string) => Number(s.match(/(\d+(\.\d+)?)/)![1]);
const fileText = () => P.docs.filter((d) => d.kind !== "reply").flatMap((d) => [d.title, d.meta ?? "", ...(d.lines ?? []).map((l) => l.text), ...(d.table?.rows ?? []).flatMap((r) => r.cells)]).join("\n");

describe("AI Fluent 351, Land, plants and animals", () => {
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
    for (const w of ["spray record", "medicine record", "plan", "phone", "label", "notes", "land", "plants", "animals"]) expect(learn, w).toContain(w);
  });

  it("puts the label's maximum in the spray record, not the dose the tank sheet shows", () => {
    const t = tank();
    expect(Math.round(t.ha * t.rate * 10) / 10).toBe(t.used);
    const recorded = num(line("reply", "s-dose"));
    expect(recorded).not.toBe(t.rate);
    expect(line("spraylabel", "l-dose")).toContain(`${recorded.toFixed(1)} litres per hectare`);
    expect(step("dose").pick!.right).toEqual([t.key]);
    /* yesterday is another field on the same sheet; with two rows there is one try */
    expect(doc("tank").table!.rows.map((r) => r.cells[0])).toEqual(["Skelbrook Field, yesterday", "Hollin Piece, today"]);
    expect(step("dose").pick!.tries).toBe(1);
    expect(step("dose").pick!.wrong!["t-barn"]).toMatch(/yesterday, on Skelbrook Field/);
    expect(step("dose").why).toContain(`${t.rate.toFixed(1)} litres per hectare over ${t.ha.toFixed(1)} hectares: ${t.used.toFixed(1)} litres`);
  });

  it("writes a withdrawal period that is not the label's", () => {
    const label = num(line("medlabel", "v-withdrawal"));
    const written = num(line("reply", "m-withdrawal"));
    expect(written).not.toBe(label);
    expect(step("withdrawal").pick!.right).toEqual(["v-withdrawal"]);
    expect(P.scene).toContain("You did not give it either label.");
  });

  it("books a spray nobody asked for, which the label does not allow", () => {
    expect(line("reply", "p-spray")).toMatch(/^Second spray of Hollin Piece/);
    expect(line("notes", "n-tomorrow")).not.toMatch(/spray (Hollin Piece|again)|second spray/i);
    expect(line("spraylabel", "l-treat")).toBe("Maximum number of treatments: 1 per crop.");
    expect(step("plan").pick!.right).toEqual(["p-spray"]);
  });

  it("takes every other fact in the answer from a file on screen", () => {
    const files = fileText();
    expect(files).toContain("15 December");
    expect(files).toContain("10:40 to 11:50");
    expect(files).toContain(`${tank().field}, winter wheat`);
    expect(files).toContain(tank().ha.toFixed(1));
    expect(files).toContain("Corvane 200");
    expect(files).toContain("D. Ashby");
    expect(files).toContain("Flockeryl LA, 10 ml each");
    expect(files).toContain("12 ewes, tags 0412 to 0423");
    expect(files).toContain("To be given by you on 15 December.");
    expect(files).toContain("gave Flockeryl LA, 10 ml each, to the 12 ewes, tags 0412 to 0423, as the vet directed");
    expect(files).toContain("Operator: me, D. Ashby.");
    expect(line("notes", "n-tomorrow")).toBe(`Tomorrow: ${line("reply", "p-wash").toLowerCase().replace(/\.$/, ".")} ${line("reply", "p-check")}`);
  });

  it("has every pick key in its file, one right choice per choose, and the faults in three different places", () => {
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) {
      if (!st.choose) continue;
      expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
      const lens = st.choose.options.map((o) => o.text.length);
      expect(Math.max(...lens) / Math.min(...lens), st.id).toBeLessThan(1.45);
    }
    expect(P.steps.filter((s) => s.pick).map((s) => s.pick!.doc)).toEqual(["tank", "medlabel", "reply"]);
  });

  it("keeps everything that was right in the corrected answer, and fixes the three faults", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["s-date", "s-field", "s-product", "s-operator", "m-product", "m-animals", "m-date", "p-wash", "p-check"]) expect(fixed, k).toContain(line("reply", k));
    expect(fixed).toContain(`Dose: ${tank().rate.toFixed(1)} litres per hectare.`);
    expect(fixed).toContain(line("medlabel", "v-withdrawal"));
    expect(fixed.join(" ")).not.toMatch(/second spray/i);
  });

  it("ends on who decides the next spray, and never says the answer is ready", () => {
    const last = P.steps[P.steps.length - 1];
    expect(last.id).toBe("decide");
    expect(last.choose!.options.find((o) => o.right)!.text).toBe("The certificate holder or your farm's crop adviser, from the label.");
    expect(`${last.title} ${last.task}`).not.toMatch(/ready|look right|checked|matches/i);
  });

  it("quotes each source at its own strength and scope, beside its own period and nation", () => {
    const read = card("Read the label");
    expect(read.body).toContain('"Always read and make sure you understand the instructions on the label ..."');
    expect(read.body).toContain('"Failure to follow these instructions may be an offence and may lead to prosecution."');
    expect(read.sources).toEqual([HSE_PESTICIDES]);
    const rec = card("Keep a record");
    expect(rec.body).toContain('"You must keep a record of all pesticide use."');
    expect(rec.body).toMatch(/which talks about Great Britain, gives 3 years for professional users/);
    expect(rec.sources).toEqual([HSE_PESTICIDES, HSE_SUD]);
    expect(card("The certificate").body).toContain('"Users of professional products will continue to be required to hold a certificate ..."');
    expect(card("The certificate").tag).toBe("Professional users");
    const vmr = card("At the time");
    expect(vmr.tag).toBe("Veterinary Medicines Regulations, UK law");
    expect(vmr.body).toMatch(/^When you give a medicine to a food-producing animal, the keeper must record at the time/);
    /* the exception is stated, never cut: and the story fits it, because the learner gives the medicine */
    expect(vmr.body).toContain("That is unless a vet gives it, when a different rule applies.");
    expect(line("reply", "m-date")).toBe("Given: 15 December, by D. Ashby, as the vet directed.");
    expect(P.scene).toMatch(/^You are D\. Ashby/);
    for (const c of cards()) expect(c.body, c.title).not.toMatch(/\.\.\.\s*(unless|except|if)\b/i);
    expect(vmr.body).toContain('"the withdrawal period"');
    expect(vmr.sources).toEqual([VMR_REG19]);
    const keep = card("Keep them");
    expect(keep.tag).toBe("VMD guidance, UK");
    expect(keep.body).toContain('"Medicines records must be kept for food producing animals for at least 5 years in accordance with the VMR."');
    expect(keep.sources).toEqual([VMD_RECORDS]);
    /* each period sits only beside the page that states it */
    for (const c of cards()) {
      if (/3 years/.test(c.body)) expect(c.sources, c.title).toContain(HSE_SUD);
      if (/5 years/.test(c.body)) expect(c.sources, c.title).toContain(VMD_RECORDS);
    }
    expect(LIBRARY.find((m) => m.n === 351)!.nations).toMatch(/Great Britain.*Northern Ireland.*UK/);
  });

  it("says once that both products are invented, and uses one name for who decides", () => {
    expect(P.scene).toContain("Both products and their labels are invented for practice: never copy a figure from them.");
    expect(all.match(/invented for practice/g)).toHaveLength(1);
    /* "Operator:" is the record's own field name; keys like s-operator are not shown */
    expect(all).not.toMatch(/(?<![-\w])operator\b(?!: )/i);
    expect(step("plan").task).toMatch(/^Read your notes for tomorrow\. Then click/);
  });

  it("puts a splash or spill first, with no number to ring", () => {
    expect(card("A splash or a spill").body).toMatch(/follow your company's emergency procedure now\. The records come after\./);
    expect(all).not.toMatch(/\b999\b|\b111\b|\b112\b/);
    const q = block.prove.find((x) => x.kind === "choose" && /splashed/.test(x.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toBe("Your emergency procedure, now.");
  });

  it("names the crop adviser beside the certificate holder, and the vet's written period beside the label's", () => {
    expect(card("Who signs it off").body).toContain("the certificate holder or your farm's crop adviser");
    expect(card("Withdrawal period from the label").body).toContain("unless your vet gave you a different one in writing");
    const q = block.prove.find((x) => x.kind === "choose" && /withdrawal: 7 days/.test(x.scenario ?? ""))!;
    expect(q.why).toContain("unless your vet gave you a different one in writing");
    for (const x of block.prove) if (x.kind === "choose") expect(x.why).not.toMatch(/The certificate holder decides/);
  });

  it("never lets the AI choose a product, a dose or a time between treatments", () => {
    expect(card("Never trust it with").body).toMatch(/A product, a dose or a date between treatments\. A withdrawal period\./);
    const right = [...block.prove.flatMap((q) => (q.kind === "choose" ? [q.options[q.answer]] : [])), ...P.steps.flatMap((s) => s.choose?.options.filter((o) => o.right).map((o) => o.text) ?? [])];
    for (const r of right) expect(r).not.toMatch(/^The AI/);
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
    /* prove figures are not the practice's own */
    const p1 = block.prove[0];
    if (p1.kind !== "choose") throw new Error("choose");
    expect(p1.scenario).not.toContain(tank().rate.toFixed(1));
    expect(M.passMark).toBe(4);
  });

  it("builds on the player as a phone app: Learn, one practice, five Prove items", () => {
    expect(P.device).toBe("phone");
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 351)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
    expect(row.promise).toBe(M.promise);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b351\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Wrennacott Farm");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
