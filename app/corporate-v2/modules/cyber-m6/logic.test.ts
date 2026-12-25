import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_6 } from "@/app/cyber-awareness/manifests/module6";
import { buildWorld, domainOf } from "./data";
import { arrivesOnPhone, asksFirst, bankParts, callTarget, checkTaken, digits, headline, isCyberM6Payments, judgedLine, NO_EVIDENCE, nextUndecided, NUM, paragraphs, requestMark, SAYS, SKIPPED_NOTE, summaryLine, tally, type Evidence } from "./logic";

const block = AWARENESS_MODULE_6.tracks.general!.practise;
const pq = (Array.isArray(block) ? block[0] : block) as PaymentsPractise;
const ctx = { addr: (i: number) => pq.requests[i].address, file: (i: number) => pq.requests[i].file, lauraAddress: "laura.benn@marlowfenwick.example" };
const ev = (p: Partial<Evidence>): Evidence => ({ ...NO_EVIDENCE, ...p });
const label = (d: string) => pq.decisions.find((x) => x.id === d)!.label;

describe("cyber m6 payments: the manifest it was built for", () => {
  it("recognises Module 6's practice", () => {
    expect(isCyberM6Payments(pq)).toBe(true);
    expect(isCyberM6Payments({ kind: "inbox" })).toBe(false);
  });
});

describe("marking is the live player's", () => {
  it("totals paid, stopped and lost", () => {
    const t = tally(pq, { 0: "pay", 1: "pay", 2: "hold", 3: "report", 4: "hold", 5: "report" });
    expect(t.done).toBe(true);
    expect(t.paid).toBeCloseTo(312.6);
    expect(t.lost).toBeCloseTo(24500);
    expect(t.stopped).toBeCloseTo(18750 + 6840 + 400);
    expect(t.rightCount).toBe(4);
    expect(summaryLine(t)).toContain("4 of 6 decided right. £25,990.00 stopped before it reached a criminal, and £24,500.00 sent to one.");
  });
  it("words the headline as the live player does", () => {
    expect(headline(pq, 1, "report", label).text).toBe("Correct.");
    expect(headline(pq, 1, "hold", label)).toEqual({ text: "That works too. Best: Report.", tone: "warn" });
    expect(headline(pq, 0, "hold", label)).toEqual({ text: "Not quite. Best: Pay.", tone: "crit" });
  });
  it("finishes only when all six are decided", () => {
    expect(tally(pq, { 0: "pay", 1: "report", 2: "pay", 3: "report", 4: "report" }).done).toBe(false);
    expect(nextUndecided(6, { 0: "pay", 1: "report", 2: "pay", 3: "report", 4: "report" }, 0)).toBe(5);
    expect(nextUndecided(6, { 0: "pay", 1: "pay", 2: "pay", 3: "pay", 4: "pay", 5: "pay" }, 2)).toBeNull();
  });
});

describe("a check is taken only by doing it on the screen", () => {
  it("nothing is taken at the start", () => {
    for (let r = 0; r < 6; r++) for (let c = 0; c < pq.requests[r].checks.length; c++) expect(checkTaken(r, c, NO_EVIDENCE, ctx)).toBe(false);
  });
  it("comparing bank details needs the record and the invoice (or the run)", () => {
    expect(checkTaken(0, 1, ev({ suppliers: ["ols"] }), ctx)).toBe(false);
    expect(checkTaken(0, 1, ev({ suppliers: ["ols"], pdfs: ["OLS-1182.pdf"] }), ctx)).toBe(true);
    expect(checkTaken(0, 1, ev({ suppliers: ["ols"], run: true }), ctx)).toBe(true);
  });
  it("reading Hamlin's address letter by letter needs the full card, not the hover card", () => {
    const a = pq.requests[3].address;
    expect(checkTaken(3, 0, ev({ cards: { [a]: "compact" } }), ctx)).toBe(false);
    expect(checkTaken(3, 0, ev({ cards: { [a]: "full" } }), ctx)).toBe(true);
  });
  it("the call counts only on the number on file", () => {
    expect(callTarget("01632960552")).toEqual({ req: 2, check: 1 });
    expect(callTarget("+44 7700 900712")).toEqual({ req: 5, check: 2 });
    expect(callTarget(pq.requests[5].address)).toBeNull();
    expect(checkTaken(4, 3, ev({ calls: [digits(NUM.ashby)] }), ctx)).toBe(true);
    expect(checkTaken(4, 3, ev({ calls: [digits(NUM.hamlin)] }), ctx)).toBe(false);
  });
  it("the Quillmere lookup is a search in the supplier list", () => {
    expect(checkTaken(1, 1, ev({ searches: ["Quillmere"] }), ctx)).toBe(true);
    expect(checkTaken(1, 1, ev({ searches: ["Orchard"] }), ctx)).toBe(false);
  });
});

describe("the screens' data comes from the manifest", () => {
  const w = buildWorld(pq, { firmName: "Marlow Fenwick LLP", learnerName: "Hannah", contactName: "Priya Nair", contactRole: "Head of IT and Security" });
  it("uses the approved inbox's mail domain", () => {
    expect(domainOf("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    expect(w.me.address).toBe("hannah@marlowfenwick.example");
    expect(w.lauraAddress).toBe(ctx.lauraAddress);
  });
  it("never shows the course's '(example details)' note on a screen", () => {
    expect(JSON.stringify(w)).not.toMatch(/example details/i);
  });
  it("puts the four supplier payments in the run, paying the accounts the requests give", () => {
    expect(w.run.items.map((x) => x.account)).toEqual(["00-00-00 0000 3104", "00-00-00 0000 5527", "00-00-00 0000 9041", "00-00-00 0000 7730"]);
    expect(bankParts(pq.requests[1].bank)).toEqual({ sortCode: "00-00-00", account: "0000 6618" });
  });
  it("keeps Brightwell's change note word for word", () => {
    expect(w.suppliers.find((s) => s.id === "bwc")!.changes![0].note).toBe("New details confirmed by phone with Raj Patel on 01632 960552, the number already on the record. Change approved by Tom Hale as second person.");
  });
  it("gives the genuine Hamlin thread the real domain and the request the lookalike", () => {
    expect(w.mail.find((m) => m.id === "h1")!.from.address).toBe("sian.morgan@hamlininteriors.example");
    expect(w.mail.find((m) => m.id === "r3")!.from.address).toBe("sian.morgan@harnlininteriors.example");
  });
  it("splits a sign-off on to its own lines", () => {
    expect(paragraphs(pq.requests[3].text).slice(-2)).toEqual(["Many thanks,", "Sian"]);
  });
  it("lists the mail newest first", () => {
    expect(w.mail.map((m) => m.id)).toEqual(["r4", "r3", "h3", "r2", "h2", "r1", "r0", "h1"]);
  });
});

/* On a phone the text request (Laura's gift cards) stayed on the
 * computer side. The side follows the request's own channel. */
describe("cyber m6 payments: the side a request arrives on", () => {
  it("is the iPhone for a text and the computer for anything else", () => {
    expect(arrivesOnPhone({ channel: "Text message" })).toBe(true);
    expect(arrivesOnPhone({ channel: " SMS " })).toBe(true);
    expect(arrivesOnPhone({ channel: "Email" })).toBe(false);
    expect(arrivesOnPhone({ channel: "Invoice by email" })).toBe(false);
    expect(arrivesOnPhone({ channel: "Textile invoice" })).toBe(false);
  });
  it("puts only Module 6's text on the iPhone", () => {
    expect(pq.requests.map((r, i) => (arrivesOnPhone(r) ? i : -1)).filter((i) => i >= 0)).toEqual([5]);
  });
  it("is how the practice picks its side, with no request number written in", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m6/Payments.tsx", "utf8");
    expect(s).toContain("const smsAt = R.findIndex(arrivesOnPhone);");
    expect(s).toMatch(/useDeskSwitch\(focus !== null && R\[focus\] && arrivesOnPhone\(R\[focus\]\) \? "phone" : "computer"/);
    expect(s).not.toMatch(/setFocus\(5\)|i === 5\b/);
  });
});

/* UAT 12-22, Module 6 practice: a decision with no checks said "Correct.";
 * opening the supplier page said MATCHES before any comparing; the
 * convincing letter said MATCHES in green, with no logo on it. */
describe("cyber m6 payments: honest about the checks", () => {
  it("does not call a decision with none of the checks taken a plain Correct", () => {
    /* The tester: Orchard Lane approved with 0 of 3 checks taken. */
    expect(headline(pq, 0, "pay", label, true)).toEqual({ text: "Right decision, but you took none of the checks.", tone: "warn" });
    /* Checks taken, right decision: still Correct. */
    expect(headline(pq, 0, "pay", label, false)).toEqual({ text: "Correct.", tone: "ok" });
    /* A wrong decision is still wrong, checks or none. */
    expect(headline(pq, 1, "pay", label, true)).toEqual({ text: "Not quite. Best: Report.", tone: "crit" });
    expect(SKIPPED_NOTE).toMatch(/take the checks before you decide/);
  });
  it("asks first only on the bank-detail comparisons", () => {
    const asking = pq.requests.flatMap((r, i) => r.checks.map((c, ci) => (asksFirst(c.action) ? `${i}:${ci}` : "")).filter(Boolean));
    expect(asking).toEqual(["0:1", "2:0", "4:2"]);
    expect(judgedLine("match", "match")).toBe("You said they match: right.");
    expect(judgedLine("match", "mismatch")).toBe("You said they match: not quite.");
    expect(judgedLine("mismatch", "mismatch")).toBe("You said they do not match: right.");
  });
  it("says the letter proves nothing, and draws the logo it mentions", () => {
    expect(pq.requests[4].checks[1].action).toBe("Open the letter");
    expect(SAYS["4:1"]).toBe("Proves nothing");
    expect(pq.requests[4].checks[1].found).toMatch(/usual logo/);
    const w = buildWorld(pq, { firmName: "Marlow Fenwick LLP", learnerName: "Hannah", contactName: "Priya Nair" });
    const head = w.pdfs[pq.requests[4].file!][0].blocks[0];
    expect(head.t === "letterhead" && head.logo).toMatch(/^data:image\/svg\+xml/);
  });
});

describe("requestMark", () => {
  it("ticks a right decision and crosses a wrong one", () => {
    expect(requestMark(true, true, false)).toBe("done");
    expect(requestMark(false, true, true)).toBe("done miss");
    expect(requestMark(false, false, true)).toBe("now");
    expect(requestMark(false, false, false)).toBe("");
  });
});
