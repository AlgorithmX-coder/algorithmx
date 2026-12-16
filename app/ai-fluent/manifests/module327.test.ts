import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { SELF_EMPLOYED_ACCOUNT } from "@/app/ai-fluent/selfEmployed";
import { FLUENT_MODULE_327, PAID } from "./module327";

/* Module 327: a quote, three chasers and a cash forecast, every figure
 * worked out again from the rows the learner sees. */

const M = FLUENT_MODULE_327;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (d: string, k: string) => doc(d).lines!.find((l) => l.key === k)!.text;
const money = (s: string) => Number((s.match(/£([\d,]+)/) ?? ["", "0"])[1].replace(/,/g, ""));
const cards = () => M.learn.flatMap((L) => (L.kind === "cards" ? L.cards ?? [] : []));

/* What the learner sees, read back off the screen. */
const priceOf = (k: string) => money(line("prices", k));
const bankRows = () => doc("bank").table!.rows.map((r) => ({ key: r.key!, day: r.cells[0], what: r.cells[1], in: money(r.cells[2]), out: money(r.cells[3]), balance: money(r.cells[4]) }));
const brought = () => money(doc("bank").meta!);
const invoices = () => doc("invoices").table!.rows.map((r) => ({ id: r.cells[0], customer: r.cells[1], amount: money(r.cells[2]), issued: r.cells[3], sent: Number(r.cells[4]) }));
/* Every text a learner can read in the files beside the answer. */
const fileText = () => P.docs.filter((d) => d.kind !== "reply").flatMap((d) => [d.meta ?? "", ...(d.lines ?? []).map((l) => l.text), ...(d.table?.rows ?? []).flatMap((r) => r.cells)]).join("\n");

describe("AI Fluent 327, The one-person business", () => {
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

  it("prices one quote line off the list, and every other line ties to it", () => {
    const rooms = line("notes", "n-rooms").split(" and ").length;
    expect(rooms).toBe(2);
    expect(money(line("reply", "q-walls"))).toBe(rooms * priceOf("p-walls"));
    expect(money(line("reply", "q-wood"))).not.toBe(rooms * priceOf("p-wood"));
    expect(money(line("reply", "q-total"))).toBe(money(line("reply", "q-walls")) + money(line("reply", "q-wood")));
    expect(line("reply", "q-excl")).toBe(`${line("prices", "p-excl")}.`);
    expect(step("price").pick!.right).toEqual(["q-wood"]);
    const diff = money(line("reply", "q-wood")) - rooms * priceOf("p-wood");
    expect(step("price").why).toContain(`£${diff}`);
    expect(step("price").why).toContain(`£${rooms * priceOf("p-walls") + rooms * priceOf("p-wood")}`);
  });

  it("chases one customer the bank shows has paid, and the list is older than the payment", () => {
    const paidRow = bankRows().find((r) => r.what.startsWith(PAID))!;
    const inv = invoices().find((i) => i.id === PAID)!;
    expect(paidRow.in).toBe(inv.amount);
    expect(line("reply", "c-pryce")).toContain(PAID);
    /* every other chaser is someone with no payment in the bank */
    for (const i of invoices().filter((x) => x.id !== PAID)) expect(bankRows().some((r) => r.what.startsWith(i.id)), i.id).toBe(false);
    expect(doc("invoices").meta).toMatch(/last updated 5 December/);
    expect(paidRow.day).toBe("10 Dec");
    expect(step("paid").pick!.right).toEqual([paidRow.key]);
    const owed = invoices().filter((i) => i.id !== PAID).reduce((n, i) => n + i.amount, 0);
    expect(step("paid").why).toContain(`£${owed}`);
  });

  it("starts the forecast from an old balance, and every balance ties to the rows", () => {
    let bal = brought();
    for (const r of bankRows()) {
      bal = bal + r.in - r.out;
      expect(r.balance, r.key).toBe(bal);
    }
    const latest = bankRows()[bankRows().length - 1];
    const aiOpen = money(line("reply", "f-open"));
    expect(aiOpen).not.toBe(latest.balance);
    expect(bankRows().find((r) => r.balance === aiOpen)!.day).toBe("10 Dec");
    const outs = [...line("reply", "f-out").matchAll(/£([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, "")));
    const total = outs.pop()!;
    expect(outs.reduce((n, x) => n + x, 0)).toBe(total);
    expect(money(line("reply", "f-end"))).toBe(aiOpen - total);
    expect(step("balance").pick!.right).toEqual(["f-open"]);
    expect(step("balance").why).toContain(`£${(aiOpen - latest.balance).toLocaleString("en-GB")}`);
    expect(step("balance").why).toContain(`£${(latest.balance - total).toLocaleString("en-GB")}`);
    for (const st of P.steps) if (st.pick) for (const k of [...st.pick.right, ...Object.keys(st.pick.wrong ?? {})]) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("keeps everything that was right in the corrected answer, and fixes the three", () => {
    const redo = step("redo");
    expect(redo.follow!.you).toBe(redo.choose!.options.find((o) => o.right)!.text);
    const fixed = redo.follow!.reply;
    for (const k of ["q-walls", "q-excl", "c-hale", "c-ruddock", "c-text", "f-out"]) expect(fixed, k).toContain(line("reply", k));
    const rooms = 2;
    expect(fixed).toContain(`Woodwork, 2 rooms: £${rooms * priceOf("p-wood")}.`);
    expect(fixed).toContain(`Total: £${rooms * priceOf("p-walls") + rooms * priceOf("p-wood")}, plus materials at cost.`);
    expect(fixed.join(" ")).not.toContain(PAID);
    const latest = bankRows()[bankRows().length - 1].balance;
    expect(fixed).toContain(`Opening balance: £${latest.toLocaleString("en-GB")}, on 18 December.`);
    /* the right option names the latest balance's own date, which is on screen */
    expect(redo.choose!.options.find((o) => o.right)!.text).toContain("18 December");
    expect(bankRows()[bankRows().length - 1].day).toBe("18 Dec");
  });

  it("uses the shared self-employed wording, keeps tax with the accountant, and the last check does not say it is done", () => {
    const acct = cards().find((c) => c.tag === SELF_EMPLOYED_ACCOUNT.tag)!;
    expect(acct.body).toBe(SELF_EMPLOYED_ACCOUNT.body);
    expect(M.quickRef).toBe(SELF_EMPLOYED_ACCOUNT.body);
    expect(P.scene).toMatch(/on the business account you use for customer details/);
    expect(cards().find((c) => c.title === "Tax and VAT")!.body).toMatch(/accountant or GOV\.UK\. Not from a chat\./);
    expect(`${step("send").title} ${step("send").task}`).not.toMatch(/ready|look right|checked/i);
    expect(step("send").choose!.options.find((o) => o.right)!.text).toBe("Check the bank again on the day, then send.");
    expect(P.scene).toMatch(/it is 19 December/);
  });

  it("takes each chaser's stage from the reminders sent, and chases only invoices past their due date", () => {
    expect(doc("invoices").table!.columns).toContain("Reminders sent");
    const order = line("prices", "p-reminders").replace(/^Reminders, in order: /, "").split(", then ");
    expect(order).toEqual(["first reminder", "second reminder", "final reminder"]);
    const due = Number(line("prices", "p-terms").match(/within (\d+) days/)![1]);
    for (const i of invoices()) {
      const c = doc("reply").lines!.find((l) => l.key === `c-${i.customer.toLowerCase()}`)!.text;
      expect(c, i.id).toMatch(new RegExp(`: ${order[i.sent]}\\.$`));
      const days = Number(c.match(/(\d+) days/)![1]);
      expect(days, i.id).toBeGreaterThan(due);
    }
  });

  it("writes one chaser out in full, polite and with the facts on screen, and keeps it word for word", () => {
    const t = line("reply", "c-text");
    const r = invoices().find((i) => i.customer === "Ruddock")!;
    expect(t).toContain(r.id);
    expect(t).toContain(`£${r.amount}`);
    expect(t).toContain(`dated ${r.issued.replace("Nov", "November")}`);
    expect(t).toMatch(/Thank you/);
    /* no title or name the files do not hold */
    expect(t).toContain(`"Hello, a reminder`);
    expect(t).not.toMatch(/\b(Mr|Mrs|Ms|Miss|Dr)\b/);
    expect(t).not.toMatch(/court|legal|solicitor|fee|interest|final|or else|must/i);
    expect(step("redo").follow!.reply).toContain(t);
  });

  it("puts every outgoing in the forecast in a file the learner can open, and takes account numbers out", () => {
    const parts = line("reply", "f-out").replace(/^Going out in the next four weeks: /, "").split(". ")[0].split("; ");
    expect(parts).toHaveLength(3);
    for (const p of parts) {
      const amount = p.match(/£[\d,]+/)![0];
      expect(fileText(), p).toContain(amount);
    }
    expect(line("notes", "n-materials")).toBe("paint and materials: about £400");
    expect(line("reply", "f-out")).toMatch(/Calloway materials, about £400/);
    expect(line("reply", "f-end")).toMatch(/: about £/);
    expect(P.scene).toMatch(/bank export with the account numbers taken out/);
    expect(cards().some((c) => /account numbers and sort codes/.test(c.body))).toBe(true);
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

  it("builds on the player: Learn, one practice, five Prove items, phone first", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
    const row = LIBRARY.find((m) => m.n === 327)!;
    expect(row.available).toBe(true);
    expect(row.phoneFirst).toBe(true);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Core \d of|this month/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b327\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)|one afternoon/i);
    expect(M.sim?.company).toBe("Quillon Decorating");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
