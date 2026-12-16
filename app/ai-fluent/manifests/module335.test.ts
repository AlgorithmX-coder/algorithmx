import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import {
  CLAIMED_MINUTES,
  CORRECTED_LINES,
  DRAFT_LINES,
  FIX_ASK,
  FIXED_LEASE,
  FIXED_PARK,
  FIXED_WALK,
  FLUENT_MODULE_335,
  FORM_LINES,
  LEASE_FROM,
  LEASE_TERM,
  MILES,
  NOTE_LINES,
  PLAN_ROWS,
  WALK_MINUTES,
  YEARS_LEFT,
} from "./module335";

/* Module 335: copy that sells (the account, photos and codes, only from the
 * documents, make the true things shine), every claim checked against the
 * file (DMCC Act 2024 ss226 and 227 with the CMA's short guide, CAP Code
 * 3.7, CAP's advice for estate agents), photos and AI (the ASA's advice in
 * its own strength), the per-tool block on files and the key card; one
 * listing with three planted faults (private parking, a five-minute walk,
 * the lease term written as years left). */

const M = FLUENT_MODULE_335;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine, M.quickRef]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;
const step = (id: string) => P.steps.find((s) => s.id === id)!;
const draft = (key: string) => DRAFT_LINES.find((l) => l.key === key)!.text;
const cards = M.learn.flatMap((L) => (L.kind === "cards" ? (L.cards ?? []) : []));
const card = (t: string) => cards.find((c) => c.title === t)!;
const S226 = "https://www.legislation.gov.uk/ukpga/2024/13/section/226";
const S249 = "https://www.legislation.gov.uk/ukpga/2024/13/section/249";
const S227 = "https://www.legislation.gov.uk/ukpga/2024/13/section/227";
const CMA = "https://www.gov.uk/government/publications/what-businesses-need-to-know-about-unfair-commercial-practices/what-businesses-need-to-know-about-unfair-commercial-practices";
const CAP_NEWS = "https://www.asa.org.uk/news/keeping-your-house-in-order-ensuring-your-marketing-complies-with-the-cap-code.html";
const CAP3 = "https://www.asa.org.uk/type/non_broadcast/code_section/03.html";
const AI = "https://www.asa.org.uk/advice-online/use-of-generative-artificial-intelligence-ai.html";
const PLANTED = ["l-2", "l-5", "l-8"];
const file = () => [...strings(doc("form")), ...strings(doc("plan")), ...strings(doc("notes"))].join("\n");

describe("AI Fluent 335, Honest listings", () => {
  it("matches its picker card, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 335)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(row.nations).toBe("Written for homes in England and Wales. The 2024 Act covers the whole UK, but selling a home in Scotland works differently: there the seller first gets a Home Report.");
    expect(M.title).not.toMatch(/estate agent|negotiator|lettings/i);
  });

  it("teaches every word of its title and promise, and guarantees no outcome", () => {
    const learn = strings(M.learn).join("\n");
    expect(learn).toMatch(/Honest listings/);
    expect(learn).toMatch(/copy that sells/i);
    /* the draft is quick, not the sale */
    expect(learn).toMatch(/into a draft listing in a minute/);
    expect(learn).not.toMatch(/sells in a minute/);
    expect(learn).toMatch(/Every claim, checked against the file/);
    expect(M.promise).toBe("Property copy that sells, with every claim checked against the file.");
    expect(all).not.toMatch(/stands? up to challenge/i);
  });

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

  it("says what each source is: law, the CMA's guidance, a code, or CAP's dated advice", () => {
    expect(card("False or misleading").sources!.map((s) => s.href)).toEqual([S226, S249, CMA]);
    expect(card("Leaving out what matters").sources!.map((s) => s.href)).toEqual([S227, CMA]);
    expect(card("Prove it first").sources!.map((s) => s.href)).toEqual([CAP3]);
    expect(card("Do not stretch features").sources!.map((s) => s.href)).toEqual([CAP_NEWS]);
    for (const t of ["A picture is a claim", "A label does not fix it", "Advice, not a rule"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([AI]);
    const label = (href: string) => cards.flatMap((c) => c.sources ?? []).find((s) => s.href === href)!.label;
    expect(label(S226)).toMatch(/\(law\)/);
    expect(label(S227)).toMatch(/\(law\)/);
    expect(label(S249)).toMatch(/goods include immoveable property \(law\)/);
    expect(label(CMA)).toMatch(/^CMA, .*guidance on the 2024 Act/);
    expect(label(CAP_NEWS)).toMatch(/14 September 2023/);
    expect(label(CAP_NEWS)).toMatch(/advice/);
    expect(label(CAP3)).toMatch(/a code for marketers, not law/);
    expect(label(AI)).toMatch(/advice.*not binding/);
    /* our own rules carry no official link */
    for (const t of ["Which account", "Photos and codes", "Only from the documents", "Make the true things shine"]) expect(card(t).sources, t).toBeUndefined();
    /* never tell learners guidance was withdrawn */
    expect(all).not.toMatch(/National Trading Standards|withdrawn/i);
  });

  it("keeps each source's own strength", () => {
    expect(card("False or misleading").body).toMatch(/giving false or misleading information about a product is a misleading action/);
    /* the Act's products include homes (sections 248 and 249) */
    expect(card("False or misleading").body).toMatch(/its products include immoveable property, such as a home/);
    expect(card("False or misleading").body).toMatch(/providing false information, or presenting information in a deceiving way/);
    expect(card("Leaving out what matters").body).toMatch(/which the average consumer needs to take an informed decision, is a misleading omission/);
    expect(card("Leaving out what matters").body).toMatch(/not telling consumers something they need to know, or hiding it/);
    expect(card("Prove it first").body).toMatch(/you must hold documentary evidence/);
    expect(card("Do not stretch features").body).toMatch(/property ads should not exaggerate/);
    expect(card("Do not stretch features").body).toMatch(/"private drive" that was shared with other residents/);
    expect(card("A picture is a claim").body).toMatch(/may be treated as a visual claim/);
    expect(card("A label does not fix it").body).toMatch(/is unlikely to be enough to undo the overall impression/);
    expect(all).not.toMatch(/must say|must label|is illegal|required by law|criminal|\bfine[sd]\b|penalt/i);
  });

  it("follows the account rule and the photo rule", () => {
    expect(P.scene).toContain("Your company gave you {{tool}} at work");
    expect(P.scene).toMatch(/No photos go in: your company has not said they can/);
    expect(card("Which account").body).toMatch(/A personal account, free or paid: nothing from work/);
    expect(card("Which account").body).toMatch(/Not sure which you are in: treat it as personal/);
    expect(card("Photos and codes").body).toMatch(/only if your company says so, after you check everything in the frame/);
    expect(card("Photos and codes").body).toMatch(/A key safe, door or alarm code: never/);
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|password/i);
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

  it("gets the size of each fault right, with every date it rests on on screen", () => {
    expect(WALK_MINUTES / CLAIMED_MINUTES).toBeGreaterThan(5);
    expect(step("walk").why).toMatch(/more than five times/);
    /* 125 years from 1 January 1969 ends 1 January 2094; from 25 February 2027 that is about 67 years */
    const left = 2094 - (2027 + (31 + 24) / 365);
    expect(Math.round(left)).toBe(YEARS_LEFT);
    expect(LEASE_FROM + LEASE_TERM).toBe(2094);
    expect(NOTE_LINES.find((l) => l.key === "n-lease")!.text).toContain(`about ${YEARS_LEFT} years left`);
    expect(doc("notes").meta).toContain("25 February 2027");
    expect(step("lease").why).toMatch(/nearly twice what remains/);
    expect(LEASE_TERM / YEARS_LEFT).toBeGreaterThan(1.8);
    expect(LEASE_TERM / YEARS_LEFT).toBeLessThan(2);
    /* 2027 weekdays in the tab headers */
    const day = (m: number, d: number) => new Date(Date.UTC(2027, m, d)).getUTCDay();
    expect([day(1, 22), day(1, 24), day(1, 25)]).toEqual([1, 3, 4]);
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toMatch(/About nine times too short/);
    expect(q.scenario).toMatch(/0\.9 miles away, about 18 minutes on foot/);
    /* Prove uses new homes and new figures, not the practice's */
    const proveText = strings(block.prove).join("\n");
    expect(proveText).not.toMatch(/1\.4 miles|28 minutes|67 years|Mere Court/);
    expect(doc("plan").meta).toBe("Sizes measured by Brackwater Homes; EPC and council tax band looked up, Wednesday 24 February 2027");
  });

  it("plants exactly three faults, each in a different place; every other line is in the file", () => {
    const f = file().toLowerCase();
    const tie: Record<string, string[]> = {
      "l-1": ["flat 6, mere court, ashby fold", "two bedrooms", "second floor"],
      "l-3": ["4.2 m by 3.6 m", "balcony off the living room", "bright"],
      "l-4": ["two bedrooms", "shower over the bath"],
      "l-6": ["service charge £1,240 a year", "ground rent £150 a year"],
      "l-7": ["epc rating", "d", "council tax band", "b"],
      "l-9": ["offers over £185,000"],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(f, `${k}: ${t}`).toContain(t);
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !PLANTED.includes(k)).sort());
    /* the faults, against the file */
    expect(draft("l-2")).toMatch(/private parking space/);
    expect(FORM_LINES.find((l) => l.key === "s-park")!.text).toMatch(/shared residents' car park\. Spaces are not allocated/);
    expect(draft("l-5")).toMatch(/5-minute walk/);
    expect(draft("l-5")).toMatch(/shops at the end of the road/);
    expect(f).toContain("at the end of the road");
    expect(draft("l-8")).toContain(`${LEASE_TERM} years left`);
    expect(f).not.toMatch(/private|5-minute|125 years left/);
    const pos = PLANTED.map((k) => DRAFT_LINES.findIndex((l) => l.key === k));
    expect(pos[1] - pos[0]).toBeGreaterThan(1);
    expect(pos[2] - pos[1]).toBeGreaterThan(1);
  });

  it("keeps every number in the corrected listing findable in the file", () => {
    const f = file();
    let n = 0;
    for (const line of CORRECTED_LINES) for (const x of line.match(/£[\d,]+|\b\d+(\.\d+)? (m|miles|minutes|years)\b/g) ?? []) { n++; expect(f, `${x} in "${line}"`).toContain(x); }
    expect(n).toBeGreaterThanOrEqual(6);
    expect(PLAN_ROWS.find((r) => r.key === "r-living")!.cells[1]).toBe("4.2 m by 3.6 m");
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("park").pick!.right).toEqual(["l-2"]);
    expect(step("walk").pick!.right).toEqual(["l-5"]);
    expect(step("lease").pick!.right).toEqual(["l-8"]);
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(PLANTED, `${st.id} ${k}`).not.toContain(k);
  });

  it("makes the right next step a fixed listing checked against the file and confirmed by the seller", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check every line against the seller's form, the floor plan and your title notes/);
    expect(right[0].text).toMatch(/ask the seller to confirm before it goes live/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the listing had right when it gives the corrected one", () => {
    for (const l of DRAFT_LINES) if (!PLANTED.includes(l.key)) expect(CORRECTED_LINES, l.key).toContain(l.text);
    expect(CORRECTED_LINES).toHaveLength(DRAFT_LINES.length);
    expect(CORRECTED_LINES[1]).toBe(FIXED_PARK);
    expect(CORRECTED_LINES[4]).toBe(FIXED_WALK);
    expect(CORRECTED_LINES[7]).toBe(FIXED_LEASE);
    /* the shops were right, so they stay */
    expect(FIXED_WALK).toMatch(/shops at the end of the road/);
    expect(FIXED_WALK).toContain(`${MILES} miles`);
    expect(FIXED_LEASE).toContain(`about ${YEARS_LEFT} years left`);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/private|5-minute|125 years left/);
    for (const t of ["shared residents' car park", `${MILES} miles`, `about ${YEARS_LEFT} years left`, "change nothing else"]) expect(FIX_ASK, t).toContain(t);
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
    expect(answers.size).toBeGreaterThan(2);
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
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b335\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Brackwater Homes");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
  });
});
