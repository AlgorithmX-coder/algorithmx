import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { BATCH, CREDIT, EMAIL_PHONE, FLUENT_MODULE_303, gbp, grossOf, INVOICE_LINES, LIMIT, LIMIT_TEXT, NEAR_LIMIT, NEW_BANK, PO_LINES, RECEIVED, SUPPLIER, subtotal, vatOf } from "./module303";

/* Module 303: the warning signs (ICAEW, March 2026), the three-way match,
 * where AI helps and where it never decides, the phone rule for new bank
 * details, the per-tool invoices block and the key card; one payment run
 * with three planted faults (a short delivery billed in full, new bank
 * details from the real address, an amount just under the approval
 * limit). Every figure in the files must agree, except where a fault is
 * planted. */

const M = FLUENT_MODULE_303;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const pence = (s: string) => Math.round(Number(s.replace(/[^0-9.]/g, "")) * 100);
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const tailText = (id: string, key: string) => doc(id).tail!.find((l) => l.key === key)!.text;

describe("AI Fluent 303, Match it, query it, do not pay it yet", () => {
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

  it("is picked by task: the title names no job, and the promise is the spec's", () => {
    expect(M.title).toBe("Match it, query it, do not pay it yet");
    expect(M.promise).toBe("Match and query invoices with AI, and check any change of bank details before anything is paid.");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/accounts payable|clerk|bookkeeper|accountant|assistant/i);
  });

  it("tells the warning signs only as ICAEW gives them, with the source on every card", () => {
    const signs = M.learn[1];
    if (signs.kind !== "cards") throw new Error("signs");
    const text = strings(signs).join("\n");
    expect(text).toMatch(/genuine email address/);
    expect(text).toMatch(/just under an approval limit/);
    expect(text).toMatch(/email chain/);
    expect(text).toMatch(/Cloned voices/);
    for (const c of signs.cards!) expect(c.sources?.[0].href, c.title).toBe("https://www.icaew.com/insights/viewpoints-on-the-news/2026/mar-2026/how-to-spot-a-fake-ai-generated-invoice");
    /* the ICAEW piece does not give the phone rule: that is sourced to the bank's page */
    const phone = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("new bank details"));
    if (!phone || phone.kind !== "cards") throw new Error("phone");
    expect(phone.cards![0].title).toBe("A number you already hold");
    expect(phone.cards![0].sources?.[0].href).toBe("https://www.natwest.com/business/security/invoice-redirection.html");
  });

  it("never lets AI approve, pay or change bank details, and the phone rule is never a better prompt", () => {
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key");
    expect(key.cards![1].body).toMatch(/Approving a payment\. Changing bank details\./);
    expect(key.cards![2].body).toMatch(/call to a number you already hold/);
    expect(all).toMatch(/never a better prompt/);
    expect(all).not.toMatch(/AI (can|will) (approve|verify the bank)/i);
  });

  it("keeps button steps in the per-tool block, one or more lines for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["invoices"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["invoices"]).length, t).toBeGreaterThanOrEqual(1);
    /* Copilot's finance features depend on the plan or a preview: each says so */
    for (const f of factsFor("copilot", ["invoices"])) expect(f.detail, f.feature).toMatch(/you may not have this yet/);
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

  it("adds up the order and the invoice the same way, line by line", () => {
    for (const [id, lines] of [
      ["po", PO_LINES],
      ["inv", INVOICE_LINES],
    ] as const) {
      const rows = doc(id).table!.rows;
      expect(rows).toHaveLength(lines.length);
      rows.forEach((r, i) => {
        const l = lines[i];
        expect(r.cells[0]).toBe(l.item);
        expect(Number(r.cells[1])).toBe(l.qty);
        expect(pence(r.cells[2])).toBe(l.pence);
        expect(pence(r.cells[3])).toBe(l.qty * l.pence);
      });
      const sub = rows.reduce((a, r) => a + pence(r.cells[3]), 0);
      expect(pence(tailText(id, `${id}-sub`))).toBe(sub);
      expect(pence(tailText(id, `${id}-vat`).replace("VAT at 20%", ""))).toBe(Math.round(sub * 0.2));
      expect(pence(tailText(id, `${id}-total`))).toBe(sub + Math.round(sub * 0.2));
    }
    /* the invoice bills exactly what was ordered */
    expect(INVOICE_LINES).toEqual(PO_LINES);
    expect(grossOf(INVOICE_LINES)).toBe(grossOf(PO_LINES));
  });

  it("plants one short delivery, and the query asks for exactly the difference", () => {
    const dn = doc("dn").table!.rows;
    const short = PO_LINES.filter((l) => RECEIVED[l.id] < l.qty);
    expect(short.map((l) => l.id)).toEqual(["small"]);
    for (const l of PO_LINES) {
      const row = dn.find((r) => r.key === `dn-${l.id}`)!;
      expect(Number(row.cells[1])).toBe(l.qty);
      expect(parseInt(row.cells[2], 10)).toBe(RECEIVED[l.id]);
    }
    expect(step("match").pick!.right).toEqual(["dn-small"]);
    const s = short[0];
    expect(CREDIT).toBe((s.qty - RECEIVED.small) * s.pence);
    const q = step("query");
    expect(q.follow!.you).toBe(q.choose!.options.find((o) => o.right)!.text);
    const reply = q.follow!.reply.join("\n");
    expect(reply).toContain(`bills ${s.qty} small boxes`);
    expect(reply).toContain(`${RECEIVED.small} received and ${s.qty - RECEIVED.small} to follow`);
    expect(reply).toContain(`${gbp(CREDIT)} plus VAT, ${gbp(CREDIT + vatOf(CREDIT))} in all`);
    expect(step("match").why).toContain(`${gbp(CREDIT)} plus VAT`);
  });

  it("plants new bank details from the real address, and the only right call is to the number on record", () => {
    const inv = tailText("inv", "inv-bank");
    const rec = doc("supplier").lines!.find((l) => l.key === "sup-bank")!.text;
    expect(inv).toContain(NEW_BANK);
    expect(rec).toContain(SUPPLIER.bank);
    expect(NEW_BANK).not.toBe(SUPPLIER.bank);
    /* sort codes no real bank uses */
    for (const b of [NEW_BANK, SUPPLIER.bank]) expect(b).toMatch(/^sort code 00-\d\d-\d\d, account \d{8}$/);
    expect(all).not.toMatch(/sort code (?!00-)\d\d-/);
    /* the email comes from the genuine address on record, with a different phone number */
    expect(doc("email").meta).toContain(SUPPLIER.email);
    expect(doc("supplier").lines!.find((l) => l.key === "sup-email")!.text).toContain(SUPPLIER.email);
    expect(doc("email").lines!.find((l) => l.key === "em-phone")!.text).toContain(EMAIL_PHONE);
    expect(EMAIL_PHONE).not.toBe(SUPPLIER.phone);
    /* the drama ranges Ofcom keeps free */
    expect(SUPPLIER.phone).toMatch(/^01632 960\d{3}$/);
    expect(EMAIL_PHONE).toMatch(/^020 7946 0\d{3}$/);
    const ph = step("phone");
    const right = ph.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/number already on your supplier record/);
    expect(ph.choose!.options.find((o) => /number in the email/.test(o.text))?.right).toBeFalsy();
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
  });

  it("totals the batch, and only the planted invoice sits just under the limit with no order", () => {
    const answer = doc("reply");
    const rows = answer.table!.rows;
    const total = rows.reduce((a, r) => a + pence(r.cells[2]), 0);
    expect(total).toBe(BATCH.reduce((a, b) => a + b.pence, 0));
    expect(answer.lines!.find((l) => l.key === "count")!.text).toContain(`${rows.length} invoices`);
    expect(answer.lines!.find((l) => l.key === "count")!.text).toContain(gbp(total));
    /* the Pellacott line is the invoice's own total */
    expect(pence(rows.find((r) => r.cells[0] === "INV-20577")!.cells[2])).toBe(grossOf(INVOICE_LINES));
    /* every invoice is under the limit, so the answer's line is true; one sits within 1% of it */
    for (const r of rows) expect(pence(r.cells[2])).toBeLessThan(LIMIT);
    const near = rows.filter((r) => pence(r.cells[2]) >= LIMIT * 0.99);
    expect(near.map((r) => r.cells[0])).toEqual([NEAR_LIMIT]);
    expect(near[0].cells[3]).toMatch(/no order/i);
    expect(LIMIT_TEXT).toBe(gbp(LIMIT).replace(".00", ""));
    expect(step("limit").pick!.right).toEqual([`a-${NEAR_LIMIT}`]);
    expect(step("limit").why).toContain(gbp(LIMIT - pence(near[0].cells[2])));
    expect(subtotal(PO_LINES)).toBeGreaterThan(0);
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
  });

  it("never sends the email before the invoice it names, and never pays before the invoice is corrected (fact check 16 December)", () => {
    const dayOf = (meta: string) => Number(/(\d+) November 2026/.exec(meta)![1]);
    expect(dayOf(doc("email").meta!)).toBeGreaterThanOrEqual(dayOf(P.docs.find((d) => d.tab === "INV-20577.pdf")!.meta!));
    const prove = block.prove.find((q) => q.kind === "choose" && /45 received/.test(q.scenario ?? ""));
    if (!prove || prove.kind !== "choose") throw new Error("prove");
    expect(prove.options[prove.answer]).toBe("Query it, and pay once it is corrected.");
    expect(prove.why).toContain("Do not pay until the invoice is corrected.");
    const practise = strings(P.steps).join("\n");
    expect(practise).not.toMatch(/Pay for what came|pay only for what arrived/i);
    expect(practise).toContain("Do not pay until the invoice is corrected");
  });

  it("says the company allows bank details before the learner attaches them (the account rule)", () => {
    expect(P.scene).toContain("Your company has said supplier bank details can go into its {{tool}} account.");
    const help = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("where AI helps"));
    if (!help || help.kind !== "cards") throw new Error("help");
    expect(help.note).toMatch(/check your company allows bank details/);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b303\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Tarnwick Foods");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
