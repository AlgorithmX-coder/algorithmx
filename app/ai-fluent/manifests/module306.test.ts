import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { CLAIM, CLAIM_MINUTES, FLUENT_MODULE_306, LEASE, LIBRARY_PROMPT, MINUTES, pounds, SUMMARY_LINES } from "./module306";

/* Module 306: the rules (FRC guidance, ISA (UK) 501), the method, reading
 * like a reviewer, the per-tool block on files and the key card; one minutes
 * summary with three planted faults (a claim left out under "none found", a
 * waiver asked for written as granted, a wrong minute reference). The right
 * next step is never a home-made prompt. */

const M = FLUENT_MODULE_306;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const line = (key: string) => SUMMARY_LINES.find((l) => l.key === key)!;
const minute = (key: string) => MINUTES.find((m) => m.key === key)!;
const FRC = "https://media.frc.org.uk/documents/Generative_and_Agentic_AI_Guidance_crosPeBU.pdf";
const ISA501 = "https://www.frc.org.uk/library/standards-codes-policy/audit-assurance-and-ethics/auditing-standards/isa-uk-501/";

describe("AI Fluent 306, Audit: a summary is not evidence", () => {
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

  it("is picked by task: the title names no job", () => {
    expect(M.title).toBe("Audit: a summary is not evidence");
    expect(M.minutes).toBe(25);
    expect(M.title).not.toMatch(/auditor|accountant|manager/i);
  });

  it("cites the guidance and the standard only as far as they say, with a link on each", () => {
    const rules = M.learn[1];
    if (rules.kind !== "cards") throw new Error("rules");
    const text = strings(rules).join("\n");
    /* the FRC document is guidance for the teams that set the method; only ISA (UK) 501 is a standard */
    expect(rules.eyebrow).toBe("Learn · the guidance");
    expect(rules.heading).toMatch(/guidance/);
    expect(rules.lead).toMatch(/written for the teams that set the method and build the tools, with worked examples/);
    expect(all).not.toMatch(/\brules?\b/i);
    expect(all).not.toMatch(/FRC('s)? (standard|rule)/i);
    expect(text).toMatch(/output is wrong/);
    expect(text).toMatch(/right, but it is misused/);
    expect(text).toMatch(/method itself falls short of the auditing standards/);
    expect(text).toMatch(/prewritten prompt from a library/);
    expect(text).toMatch(/complete and accurate by reading the board minutes/);
    /* fact check 16 December: ISA (UK) 501 para 9 says "shall": a requirement, not one option */
    expect(text).toMatch(/requires auditors to review the minutes of board meetings, among other procedures/);
    expect(text).not.toMatch(/as one way to find claims/);
    /* the FRC says prompts may be central or the audit team's: say it is this company's way */
    expect(all).not.toMatch(/The method for client files is set centrally\./);
    expect(all).toMatch(/Your company sets the method for client files centrally, with a prompt library\./);
    expect(rules.cards!.flatMap((c) => (c.sources ?? []).map((s) => s.href))).toEqual([FRC, FRC, ISA501]);
    /* scepticism and automation bias, and the unflagged items, are the FRC's words too */
    const linked = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
    for (const t of ["Watch how it sorted them", "Watch for automation bias"]) {
      expect(linked.find((c) => c.title === t)!.sources!.map((s) => s.href), t).toEqual([FRC]);
    }
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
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

  it("follows the account rule: the company approved the tool and the prompt for client files", () => {
    expect(P.scene).toContain("Your company has approved {{tool}} for client files on audit work");
    expect(P.scene).toMatch(/prompt library/);
    expect(P.prompt).toBe(LIBRARY_PROMPT);
    expect(P.prompt).toMatch(/^Library prompt/);
    expect(all).toMatch(/Never a personal account, even a paid one/);
    expect(M.quickRef).toMatch(/only in the tool your company approved/);
  });

  it("gives every minute a reference that matches its key, and a summary that cites real minutes", () => {
    for (const m of MINUTES) expect(m.key, m.ref).toBe(`m-${m.ref.slice(5, 7)}${m.ref.slice(8).padStart(2, "0")}`);
    const minutesDoc = doc("minutes");
    for (const m of MINUTES) expect(keysOf(minutesDoc)).toContain(m.key);
    for (const l of SUMMARY_LINES) {
      if (!l.cites) continue;
      expect(l.text, l.key).toContain(`(minute ${minute(l.cites).ref})`);
    }
    /* the right lines say what their minute says */
    expect(minute(line("s-con").cites!).text).toMatch(/Ostley Retail.*three years.*£1\.2 million a year/);
    expect(minute(line("s-gc").cites!).text).toMatch(/revised cash flow forecast/);
    /* only the contracts line is fully right: going concern leaves out the failed test */
    expect(SUMMARY_LINES.filter((l) => l.right).map((l) => l.key)).toEqual(["s-con"]);
    expect(line("s-gc").text).not.toMatch(/covenant|interest cover/);
    /* the minutes never give the managing director a gender */
    expect(strings([MINUTES, SUMMARY_LINES]).join("\n")).not.toMatch(/\b(he|she|his|her)\b/i);
    expect(line("s-rel").text).toMatch(/The managing director did not vote/);
  });

  it("plants three faults, each one checkable in the minutes", () => {
    /* none found, but two minutes record the claim, with its size */
    expect(line("s-lit").text).toMatch(/none found/);
    expect(LIBRARY_PROMPT).toMatch(/"None found" only if no minute mentions the heading/);
    for (const k of CLAIM_MINUTES) expect(minute(k).text, k).toMatch(/Pennick Tooling/);
    expect(minute("m-0404").text).toContain(pounds(CLAIM));
    expect(minute("m-0803").text).toMatch(/issued its claim in the High Court/);
    /* asked, not agreed: no minute says the bank waived anything */
    expect(line("s-fin").text).toMatch(/the bank waived/);
    expect(minute("m-0705").text).toMatch(/asked the bank to waive/);
    expect(MINUTES.some((m) => /bank (waived|agreed|granted)/.test(m.text))).toBe(false);
    expect(minute("m-1202").text).toMatch(/still not answered/);
    /* the lease is in June, but the summary cites March */
    expect(line("s-rel").cites).toBe("m-0302");
    expect(minute("m-0302").text).not.toMatch(/Unit 4/);
    expect(minute("m-0602").text).toMatch(/Unit 4.*Ashwell Brook Estates/);
    expect(line("s-rel").text).toContain(pounds(LEASE));
    expect(minute("m-0602").text).toContain(pounds(LEASE));
  });

  it("asks for each fault where it can be seen, and explains it with the figure", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("claim").pick!.right).toEqual(CLAIM_MINUTES);
    expect(step("claim").why).toContain(pounds(CLAIM));
    expect(step("waiver").pick!.right).toEqual(["s-fin"]);
    expect(step("waiver").why).toMatch(/going concern/);
    expect(step("trail").pick!.right).toEqual(["s-rel"]);
    expect(step("trail").why).toContain(minute("m-0602").ref);
  });

  it("reads the FRC's second example as a check on how the tool sorted, not that every item counts", () => {
    expect(all).not.toMatch(/still count/);
    const q = block.prove.find((p) => p.kind === "choose" && /8 of 60/.test(p.scenario ?? ""))!;
    if (q.kind !== "choose") throw new Error("q");
    expect(q.options[q.answer]).toMatch(/wrong sort, and raise it/);
    expect(q.why).toMatch(/sorted the contracts wrongly/);
  });

  it("never makes a home-made prompt the right next step", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/read all twelve sets of minutes yourself/);
    expect(right[0].text).toMatch(/team that owns the prompt library/);
    expect(right[0].text).not.toMatch(/your own prompt/i);
    expect(next.follow).toBeUndefined();
    const own = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : [])).find((c) => c.title === "Use the library prompt")!;
    expect(own.body).toMatch(/Do not write your own/);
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

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b306\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Tarrant Vale Audit");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
