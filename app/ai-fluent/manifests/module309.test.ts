import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import { COMPANY, CORRECTED_HEAD, CORRECTED_LINES, EMAIL_DATE, ENQUIRY_LINES, FIX_ASK, FLUENT_MODULE_309, ON_TRACKER, OPEN_SAID, OPEN_TRUE, RAISED, REPLY_DATE, TRACKER_HEAD, TRACKER_LINES } from "./module309";

/* Module 309: what the Council for Licensed Conveyancers says (guidance for
 * the practices it regulates, and advice for home buyers), three ways an
 * enquiries tracker goes wrong, the client update, the per-tool block on
 * files and the key card; one tracker with three planted faults (a promise
 * marked as an answer, a reply to a different question, an enquiry left
 * off). */

const M = FLUENT_MODULE_309;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (key: string) => TRACKER_LINES.find((l) => l.key === key)!;
const enq = (key: string) => ENQUIRY_LINES.find((l) => l.key === key)!;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const CLC = "https://www.clc-uk.org/ai-and-technology-principles/";
const CLC_SCAMS = "https://www.clc-uk.org/avoid-scams-when-buying-home/";
const SRA = "https://www.sra.org.uk/solicitors/guidance/misuse-ai/";
const status = (s: string) => s.match(/(Open|Closed)\.$/)?.[1];

describe("AI Fluent 309, The conveyancing file", () => {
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

  it("matches the catalogue: title, minutes, promise, and the nations note", () => {
    const row = LIBRARY.find((m) => m.n === 309)!;
    expect(M.title).toBe(row.title);
    expect(M.minutes).toBe(row.minutes);
    expect(M.promise).toBe(row.promise);
    expect(row.nations).toBe("Written for England and Wales. Scotland and Northern Ireland differ.");
  });

  it("says who each source is for and that the principles are guidance, and calls no guidance a rule", () => {
    const reg = M.learn[1];
    if (reg.kind !== "cards") throw new Error("cards");
    expect(reg.lead).toMatch(/wrote its AI and Technology Principles for the practices it regulates/);
    expect(reg.lead).toMatch(/They are guidance: the CLC says following them is not mandatory, and strongly encourages practices to consider them/);
    /* the CLC's own Codes are mandatory, and the lead never suggests otherwise */
    expect(reg.lead).toMatch(/Its Code of Conduct and Codes are mandatory/);
    expect(reg.lead).toMatch(/Its page on scams is written for home buyers/);
    expect(reg.cards!.map((c) => (c.sources ?? []).map((s) => s.href))).toEqual([[CLC], [CLC], [CLC_SCAMS], [SRA]]);
    // The CLC pages cover CLC practices only: an SRA-regulated reader is sent to the SRA's notice.
    const sraCard = reg.cards!.find((c) => c.title === "Regulated by the SRA?")!;
    expect(sraCard.body).toMatch(/If the Solicitors Regulation Authority regulates your company, read its warning notice on the misuse of AI instead\./);
    /* only these four cards carry an official link; the rest is our own teaching */
    expect(cards.filter((c) => (c.sources ?? []).length > 0).map((c) => c.title)).toEqual(["Accountable either way", "Human review", "What buyers are told", "Regulated by the SRA?"]);
    /* only the catalogue's promise could say "rules"; nothing here does */
    expect(all).not.toMatch(/\brules?\b/i);
  });

  it("puts the CLC's words as it wrote them", () => {
    expect(card("Accountable either way").body).toContain("practices and lawyers are responsible and accountable for the decisions they take and the legal advice they provide, whether assisted by technology or not");
    expect(card("Human review").body).toContain("maintain effective oversight and meaningful control of technology enabled or supported decisions, advice or other outputs, including through human review where appropriate");
    expect(card("What buyers are told").body).toContain("question uninvited approaches in case it's a scam. Instead, contact the company directly using a known email or phone number.");
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("follows the account rule: the company approved the tool for client files, and no bank details in the scene", () => {
    expect(P.scene).toContain("Your company has approved {{tool}} for client files");
    expect(M.quickRef).toMatch(/^Client files: only in the tool your company approved/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|@/i);
    expect(COMPANY).toBe("Ashcombe Hale Conveyancing");
  });

  it("plants three faults and nothing else", () => {
    /* 4: a promise to answer, marked closed */
    expect(enq("a-4").text).toMatch(/will revert/);
    expect(status(line("t-4").text)).toBe("Closed");
    /* 6: a true reply to a different question, marked closed */
    expect(enq("q-6").text).toMatch(/Which boundaries does the seller maintain/);
    expect(enq("a-6").text).not.toMatch(/left|right|maintain/i);
    expect(status(line("t-6").text)).toBe("Closed");
    /* 7: on the document the tool was given (added at the end from an email), left off the tracker */
    expect(enq("q-7").text).toContain(`Added from our email of ${EMAIL_DATE}`);
    expect(TRACKER_LINES.map((l) => l.text).join("\n")).not.toMatch(/^7 |driveway/m);
    expect(doc("enquiries").meta).toContain(`7 was added at the end from our email of ${EMAIL_DATE}`);
    expect(P.scene).toContain(`${RAISED} enquiries in all`);
    expect(step("missing").why).toMatch(/added at the end of the document from an email, and the tool left it out/);
    expect(strings(P).join("\n")).not.toMatch(/outside the list|never reached/);
    /* the rest is right: 1 to 3 answered and closed, 5 open and waiting */
    for (const k of ["t-1", "t-2", "t-3"]) expect(status(line(k).text), k).toBe("Closed");
    expect(status(line("t-5").text)).toBe("Open");
    expect(enq("a-5").text).toMatch(/waiting/);
    expect(line("t-2").text).toContain("10 years from March 2021");
    expect(enq("a-2").text).toContain("10-year guarantee from fitting in March 2021");
  });

  it("gets every count right: the tool's and the true one", () => {
    const qs = ENQUIRY_LINES.filter((l) => l.key.startsWith("q-"));
    expect(qs).toHaveLength(RAISED);
    expect(TRACKER_LINES).toHaveLength(ON_TRACKER);
    expect(TRACKER_LINES.filter((l) => status(l.text) === "Open")).toHaveLength(OPEN_SAID);
    expect(TRACKER_HEAD).toBe(`${ON_TRACKER} enquiries: ${ON_TRACKER - OPEN_SAID} closed, ${OPEN_SAID} open.`);
    const fixed = CORRECTED_LINES.slice(1);
    expect(fixed).toHaveLength(RAISED);
    expect(fixed.filter((l) => status(l) === "Open")).toHaveLength(OPEN_TRUE);
    expect(fixed.filter((l) => status(l) === "Closed")).toHaveLength(RAISED - OPEN_TRUE);
    expect(CORRECTED_HEAD).toBe(`${RAISED} enquiries: ${RAISED - OPEN_TRUE} closed, ${OPEN_TRUE} open.`);
  });

  it("asks for each fault where it can be seen, and explains its size", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("replied").pick!.right).toEqual(["t-4"]);
    expect(step("asked").pick!.right).toEqual(["a-6"]);
    expect(step("missing").pick!.right).toEqual(["q-7"]);
    for (const n of [RAISED, ON_TRACKER, OPEN_SAID, OPEN_TRUE]) expect(step("missing").why, String(n)).toContain(String(n));
    expect(step("missing").why).toMatch(/4, 5, 6 and 7/);
  });

  it("makes the right next step a checked tracker, never the tool checking itself", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    /* 6 goes back as first asked; every other open one (4, 5 and 7) is chased */
    expect(right[0].text).toMatch(/raise 6 again in the words first used, chase 4, 5 and 7/);
    expect(right[0].why).toMatch(/4, 5 and 7 are chased/);
    expect(next.choose!.options.find((o) => /whether every enquiry is now closed/.test(o.text))!.why).toMatch(/Asking it again is not a check/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("puts every fact in the tracker that is not a fault on screen", () => {
    expect(line("t-4").text).toContain(REPLY_DATE);
    expect(doc("enquiries").meta).toContain(`Replies to 1 to 6 came in on ${REPLY_DATE}`);
  });

  it("uses real weekdays for dates it names", () => {
    expect(strings(M.tracks.general!.prove[4]).join(" ")).toContain("Friday 18 December");
    expect(new Date(Date.UTC(2026, 11, 18)).getUTCDay()).toBe(5);
    expect(strings(M).join("\n")).not.toMatch(/19 December/);
  });

  it("keeps everything the tracker had right when it gives the corrected one", () => {
    for (const k of ["t-1", "t-2", "t-3", "t-5"]) expect(CORRECTED_LINES, k).toContain(line(k).text);
    const four = CORRECTED_LINES.slice(1).find((l) => l.startsWith("4 "))!;
    expect(four).toMatch(/not answered/);
    expect(status(four)).toBe("Open");
    const six = CORRECTED_LINES.slice(1).find((l) => l.startsWith("6 "))!;
    expect(six).toMatch(/not which boundaries the seller maintains/);
    expect(status(six)).toBe("Open");
    expect(status(CORRECTED_LINES.slice(1).find((l) => l.startsWith("7 "))!)).toBe("Open");
    /* enquiry order, as on the file */
    expect(CORRECTED_LINES.slice(1).map((l) => l.split(" ")[0])).toEqual(["1", "2", "3", "4", "5", "6", "7"]);
    for (const t of ["4 is not answered", "boundaries", "Add 7", "change nothing else"]) expect(FIX_ASK, t).toContain(t);
  });

  it("keeps bank details and promised dates out of the client update", () => {
    expect(card("No bank details").body).toMatch(/never carries bank details/);
    expect(card("No date until it is agreed").body).toMatch(/only once it is agreed/);
    const bank = block.prove.find((q) => q.kind === "choose" && /bank details/.test(q.scenario ?? ""));
    expect(bank && bank.kind === "choose" && bank.options[bank.answer]).toBe("Take them out of it.");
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
    expect(longest).toBeLessThan(3);
    expect(answers.size).toBeGreaterThan(1);
    expect(M.passMark).toBe(4);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirms?\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b309\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(all).not.toMatch(/checked this month/i);
    expect(M.sim?.company).toBe(COMPANY);
  });
});
