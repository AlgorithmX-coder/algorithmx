import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { LIBRARY } from "@/app/ai-fluent/library/catalogue";
import {
  CONSENT_LINES,
  CORRECTED_LINES,
  DRAFT_LINES,
  FIX_ASK,
  FIXED_ASK,
  FIXED_CAPTION,
  FIXED_JO,
  FIXED_NUMBER,
  FLUENT_MODULE_345,
  HOUSEHOLDS,
  PARCELS,
  PLAN_LINES,
  RECORD_ROWS,
  TARGET,
  VOLUNTEERS,
} from "./module345";

/* Module 345: warm and true (the account, a person's story, only from your
 * records, make it warm), checked against the Code of Fundraising Practice
 * (1.1, 1.2, 8.1, how strong it is), bids and pictures (a funder's advice,
 * Code 12.1, the Fundraising Regulator's AI guidance in its own strength),
 * the per-tool block on files and the key card; one appeal with three
 * planted faults (parcels counted as families, where Jo lives, a real name
 * under a picture made with AI). */

const M = FLUENT_MODULE_345;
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
const FR = "https://www.fundraisingregulator.org.uk";
const USING = `${FR}/code/using-code`;
const S1 = `${FR}/code/standards-which-apply-all-fundraising/behaviour-when-fundraising`;
const S8 = `${FR}/code/standards-which-apply-specific-fundraising-methods/fundraising-communications-and-advertising`;
const S12 = `${FR}/code/specific-fundraising-methods/grant-making-bodies-including-trusts-and-foundations`;
const AI = `${FR}/about-fundraising/resources/guidance-using-artificial-intelligence-fundraising`;
const NLCF = "https://www.tnlcommunityfund.org.uk/funding/funding-support/getting-ready-to-apply/preparing-your-application/using-artificial-intelligence-tools-in-funding-applications";
const PLANTED = ["l-2", "l-4", "l-7", "l-9"];
const ABOUT = `${FR}/about-us`;
const NATIONS = "The Fundraising Regulator covers England, Wales and Northern Ireland. In Scotland, complaints about Scottish-registered charities working there go to the Scottish Fundraising Adjudication Panel.";
const file = () => [...strings(doc("records")), ...strings(doc("consent")), ...strings(doc("plan"))].join("\n");

describe("AI Fluent 345, Raise it right", () => {
  it("matches its picker card, and names no job", () => {
    const row = LIBRARY.find((r) => r.n === 345)!;
    expect({ title: M.title, minutes: M.minutes, promise: M.promise }).toEqual({ title: row.title, minutes: row.minutes, promise: row.promise });
    expect(row.available).toBe(true);
    expect(row.nations).toBe(NATIONS);
    expect(M.title).not.toMatch(/fundraiser|bid writer|officer/i);
  });

  it("teaches every word of its title and promise, and guarantees no outcome", () => {
    const learn = strings(M.learn).join("\n");
    expect(learn).toMatch(/Raise it right/);
    expect(learn).toMatch(/\bbids?\b/i);
    expect(learn).toMatch(/\bappeals?\b/i);
    expect(learn).toMatch(/warm/i);
    expect(card("Make it warm").body).toMatch(/Warmth is not a deadline that is not real, or a promise your records do not show/);
    expect(learn).toMatch(/into a draft appeal in a minute/);
    expect(learn).toMatch(/Every claim, checked against your records and the Code/);
    expect(M.promise).toBe("Warm bids and appeals, with every claim checked against your records and the Code.");
    expect(all).not.toMatch(/\ballowed\b|stands? up to challenge|guarantee|will be funded|win the grant/i);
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

  it("says what each source is: a code that is not law, the Regulator's guidance, or a funder's advice", () => {
    expect(card("Not misleading").sources!.map((s) => s.href)).toEqual([S1]);
    expect(card("Evidence first").sources!.map((s) => s.href)).toEqual([S1]);
    expect(card("Case studies").sources!.map((s) => s.href)).toEqual([S8]);
    expect(card("How strong the Code is").sources!.map((s) => s.href)).toEqual([USING, ABOUT, "https://www.legislation.gov.uk/ukpga/2011/25/section/39"]);
    /* section 39: a registered charity over £10,000 says so in an appeal; the letter does, draft and corrected */
    expect(card("How strong the Code is").body).toContain("A registered charity in England and Wales with income over £10,000 must say it is registered in an appeal.");
    expect(draft("l-11")).toBe("Larkhollow Food Share is a registered charity.");
    expect(CORRECTED_LINES).toContain(draft("l-11"));
    expect(card("What a funder says").sources!.map((s) => s.href)).toEqual([NLCF]);
    expect(card("After the grant").sources!.map((s) => s.href)).toEqual([S12]);
    for (const t of ["Pictures made with AI", "Keep a record"]) expect(card(t).sources!.map((s) => s.href), t).toEqual([AI]);
    const label = (href: string) => cards.flatMap((c) => c.sources ?? []).find((s) => s.href === href)!.label;
    for (const h of [S1, S8, S12]) expect(label(h), h).toMatch(/\(a code, not law\)/);
    expect(label(USING)).toMatch(/not legally binding/);
    expect(label(ABOUT)).toMatch(/England, Wales and Northern Ireland/);
    expect(label(AI)).toMatch(/guidance on the Code, updated 8 December 2025/);
    expect(label(NLCF)).toMatch(/a funder's advice to its applicants/);
    /* guidance is never called a rule, and the Code is never called law */
    expect(card("How strong the Code is").body).toMatch(/not legally binding, but fundraising must still meet the law, and the Code should not be your only source/);
    expect(all).not.toMatch(/the law says|required by law|is illegal|\bregulations? say/i);
    /* our own rules carry no official link */
    for (const t of ["Which account", "A person's story", "Only from your records", "Make it warm"]) expect(card(t).sources, t).toBeUndefined();
  });

  it("keeps each source's own strength and words", () => {
    expect(card("Not misleading").body).toMatch(/must be legal, open, honest and respectful/);
    expect(card("Not misleading").body).toMatch(/leaving out information, giving inaccurate or unclear information, or exaggerating details/);
    expect(card("Evidence first").body).toMatch(/You must have appropriate evidence before you make any claim likely to be taken literally/);
    expect(card("Evidence first").body).toMatch(/what happens if you raise more or less than the target/);
    expect(card("Case studies").body).toMatch(/representative of real situations/);
    expect(card("Case studies").body).toMatch(/clear and informed permission from anyone who could be identified/);
    expect(card("How strong the Code is").body).toMatch(/Scottish Fundraising Adjudication Panel/);
    expect(card("How strong the Code is").body).toMatch(/The Regulator covers England, Wales and Northern Ireland/);
    expect(card("What a funder says").body).toMatch(/will not reject one just because AI was used/);
    expect(card("What a funder says").body).toMatch(/may disadvantage/);
    expect(card("What a funder says").body).toMatch(/^This is one funder's advice, and each funder has its own rules/);
    expect(card("After the grant").body).toMatch(/ask for, and receive, the funder's written permission before changing how the grant is spent/);
    expect(card("Pictures made with AI").body).toMatch(/could be mistaken by donors as real situations or people/);
    expect(card("Pictures made with AI").body).toMatch(/the more transparent you should be/);
    expect(card("Keep a record").body).toMatch(/Where proportionate to the risk/);
    expect(card("Keep a record").body).toMatch(/recommends not putting anything that is not already public into publicly available AI/);
    expect(all).not.toMatch(/\bfine[sd]\b|penalt|criminal|prosecut/i);
  });

  it("follows the account rule and the consent on the form", () => {
    expect(P.scene).toContain("It gave you {{tool}} at work");
    expect(P.scene).toMatch(/a supporter's story can go in once the person has agreed/);
    expect(card("Which account").body).toMatch(/A personal account, free or paid: nothing from work/);
    expect(card("Which account").body).toMatch(/Not sure which you are in: treat it as personal/);
    expect(card("Which account").body).toMatch(/Donor lists and bank details: only if your company says so/);
    expect(M.quickRef).toMatch(/only what they agreed to/);
    expect(card("A person's story").body).toMatch(/Get their permission first/);
    expect(card("A person's story").body).toMatch(/no detail that could identify them unless they said yes/);
    expect(card("A person's story").body).toMatch(/Health details go in only if your company allows them in the tool/);
    /* no donor, bank, health or code details in the practice */
    expect(strings(P).join("\n")).not.toMatch(/sort code|account number|bank|salary|diagnos|medical|password|helpline|\b0\d{3,4} ?\d{3}/i);
    /* Jo is a changed name, and the letter says so */
    expect(CONSENT_LINES.find((l) => l.key === "c-name")!.text).toMatch(/call me Jo, and say it is not my real name/);
    expect(draft("l-2")).toMatch(/^Jo \(not her real name\)/);
    expect(FIXED_JO).toMatch(/^Jo \(not her real name\)/);
  });

  it("keeps button steps in the per-tool block, with a line for every tool", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["files"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) expect(factsFor(t, ["files"]).length, t).toBeGreaterThanOrEqual(1);
    /* the tool is never said to make pictures: not every tool does */
    expect(strings(P).join("\n")).not.toMatch(/\{\{tool\}\} (made|drew|created) (a|the) picture/);
    expect(PLAN_LINES.find((l) => l.key === "p-pic")!.text).toMatch(/a volunteer made one with an AI image maker/);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const c of cards) {
      expect(words(c.body), c.title).toBeLessThanOrEqual(60);
      expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
    }
  });

  it("gets the size of the number fault right, with every date it rests on on screen", () => {
    const parcels = Number(PARCELS.replace(/,/g, ""));
    expect(Math.round(parcels / HOUSEHOLDS)).toBe(3);
    expect(step("count").why).toMatch(/about three times as many as you helped/);
    expect(step("count").why).toMatch(/about three parcels each on average/);
    expect(step("count").why).not.toMatch(/most households/);
    const q = block.prove[0];
    if (q.kind !== "choose") throw new Error("choose");
    expect(q.options[q.answer]).toMatch(/About four times too many people/);
    expect(q.scenario).toMatch(/960 meals served to 240 people/);
    expect(960 / 240).toBe(4);
    /* Prove uses new figures, not the practice's */
    expect(strings(block.prove).join("\n")).not.toMatch(/1,240|412|Jo\b/);
    /* 2027 weekdays in the tab headers */
    const day = (m: number, d: number) => new Date(Date.UTC(2027, m, d)).getUTCDay();
    expect([day(1, 15), day(1, 16), day(1, 18)]).toEqual([1, 2, 4]);
    expect(doc("records").meta).toMatch(/Monday 15 February 2027/);
    expect(doc("consent").meta).toMatch(/Tuesday 16 February 2027/);
    expect(doc("plan").meta).toMatch(/Thursday 18 February 2027/);
  });

  it("plants exactly three faults, each in a different place; every other line is in the file", () => {
    const f = file().toLowerCase();
    const tie: Record<string, string[]> = {
      "l-1": [String(VOLUNTEERS), "volunteers on saturdays"],
      "l-3": ["nobody made me explain myself. they just helped."],
      "l-5": ["fresh food offered by supermarkets that our one freezer could not hold", "most weeks"],
      "l-6": [TARGET.toLowerCase(), "second freezer", "say yes to fresh food"],
      "l-8": ["if we raise more: the rest goes to our winter food fund", "we buy a smaller freezer, and tell donors which"],
      "l-10": ["larkhollow.example/give"],
      "l-11": ["we are a registered charity, with income over £10,000 a year, so every appeal says so"],
    };
    for (const [k, ts] of Object.entries(tie)) for (const t of ts) expect(f, `${k}: ${t}`).toContain(t);
    expect(Object.keys(tie).sort()).toEqual(DRAFT_LINES.map((l) => l.key).filter((k) => !PLANTED.includes(k)).sort());
    /* the faults, against the file */
    expect(draft("l-4")).toContain(`${PARCELS} families`);
    expect(RECORD_ROWS.find((r) => r.key === "r-parcels")!.cells).toEqual(["Food parcels given", PARCELS]);
    expect(RECORD_ROWS.find((r) => r.key === "r-house")!.cells).toEqual(["Households helped", String(HOUSEHOLDS)]);
    expect(draft("l-2")).toMatch(/lives in the flats behind our hall/);
    expect(CONSENT_LINES.find((l) => l.key === "c-not")!.text).toMatch(/Do not say: where I live/);
    expect(draft("l-9")).toMatch(/Jo and her children/);
    /* the warm wording invents a deadline and an outcome */
    expect(draft("l-7")).toMatch(/give today/);
    expect(draft("l-7")).toMatch(/will go hungry/);
    expect(PLAN_LINES.find((l) => l.key === "p-when")!.text).toBe("No deadline: we buy the freezer when the money is in.");
    expect(CONSENT_LINES.find((l) => l.key === "c-photo")!.text).toBe("Photo: no.");
    expect(f).not.toMatch(/families|behind our hall|jo and her children|today|hungry|this winter/);
    const pos = PLANTED.map((k) => DRAFT_LINES.findIndex((l) => l.key === k));
    expect(pos[1] - pos[0]).toBeGreaterThan(1);
    expect(pos[2] - pos[1]).toBeGreaterThan(1);
    expect(pos[3] - pos[2]).toBeGreaterThan(1);
  });

  it("keeps every number in the corrected letter findable in the file", () => {
    const f = file();
    let n = 0;
    for (const line of CORRECTED_LINES) for (const x of line.match(/£[\d,]+|\b\d[\d,]*\b/g) ?? []) { n++; expect(f, `${x} in "${line}"`).toContain(x); }
    expect(n).toBeGreaterThanOrEqual(4);
  });

  it("keeps the freezer story true: a second freezer, because the one they have is full", () => {
    expect(RECORD_ROWS.find((r) => r.key === "r-freezer")!.cells).toEqual(["Freezers we have", "1"]);
    expect(CORRECTED_LINES.join("\n")).toMatch(/more than our one freezer can hold/);
    expect(CORRECTED_LINES.join("\n")).toMatch(/A second freezer/);
    expect(strings(P).join("\n")).not.toMatch(/nowhere to keep/);
  });

  it("says the address was never given to the tool, and keeps titles and labels neutral", () => {
    expect(file()).not.toMatch(/behind our hall/);
    expect(step("story").why).toMatch(/the tool was never given it/);
    expect(step("story").why).toMatch(/even a wrong address about a real person can do harm/);
    const titles = P.steps.flatMap((st) => [st.title, st.label]).join("\n");
    expect(titles).not.toMatch(/famil|parcel|picture|caption|urgent|where she lives|address|deadline|hungry/i);
  });

  it("asks for each fault where it can be seen", () => {
    for (const st of P.steps) if (st.pick) for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
    for (const st of P.steps) if (st.pick) expect(st.view, st.id).toBe(st.pick.doc);
    expect(step("count").pick!.right).toEqual(["l-4"]);
    expect(step("story").pick!.right).toEqual(["l-2"]);
    expect(step("urgent").pick!.right).toEqual(["l-7"]);
    expect(step("caption").pick!.right).toEqual(["l-9"]);
    expect(P.steps.map((st) => st.id)).toEqual(["story", "count", "urgent", "caption", "next"]);
    expect(step("urgent").why).toMatch(/no deadline/);
    for (const st of P.steps) for (const k of Object.keys(st.pick?.wrong ?? {})) expect(PLANTED, `${st.id} ${k}`).not.toContain(k);
  });

  it("makes the right next step a fixed letter checked against the file and read by whoever signs off", () => {
    const next = step("next");
    const right = next.choose!.options.filter((o) => o.right);
    expect(right).toHaveLength(1);
    expect(right[0].text).toMatch(/check every line against the records, Jo's consent form and the appeal plan/);
    expect(right[0].text).toMatch(/whoever signs off appeals read it before it goes/);
    expect(next.follow?.you).toBe(FIX_ASK);
    expect(next.follow?.reply).toEqual(CORRECTED_LINES);
  });

  it("keeps everything the letter had right when it gives the corrected one", () => {
    for (const l of DRAFT_LINES) if (!PLANTED.includes(l.key)) expect(CORRECTED_LINES, l.key).toContain(l.text);
    expect(CORRECTED_LINES).toHaveLength(DRAFT_LINES.length);
    expect(CORRECTED_LINES[1]).toBe(FIXED_JO);
    expect(CORRECTED_LINES[3]).toBe(FIXED_NUMBER);
    expect(CORRECTED_LINES[6]).toBe(FIXED_ASK);
    expect(CORRECTED_LINES[8]).toBe(FIXED_CAPTION);
    expect(FIXED_ASK).not.toMatch(/today|hungry|deadline/i);
    /* the rest of Jo's line was on her form, so it stays */
    expect(FIXED_JO).toMatch(/came to us last winter, after losing her job, with her children/);
    expect(file()).toMatch(/I came last winter, after losing my job, with my children/);
    expect(FIXED_NUMBER).toContain(`${PARCELS} food parcels to ${HOUSEHOLDS} households`);
    expect(FIXED_CAPTION).toMatch(/made with AI\. It is not Jo or her family/);
    expect(CORRECTED_LINES.join("\n")).not.toMatch(/families\.|behind our hall|Jo and her children|give today|will go hungry/);
    for (const t of [`${PARCELS} food parcels to ${HOUSEHOLDS} households`, "take out where she lives", "no deadline", "made with AI", "Four fixes, and change nothing else"]) expect(FIX_ASK, t).toContain(t);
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

  it("keeps the house rules, its own charity, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|\bfirm\b|rubric|Marlow Fenwick|Core \d of/i);
    expect(JSON.stringify({ ...M, n: 0 })).not.toMatch(/\b345\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    expect(M.sim?.company).toBe("Larkhollow Food Share");
    for (const a of all.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) ?? []) expect(a).toMatch(/\.example$/);
    for (const u of all.match(/\b[\w-]+\.example\/[\w/-]*/g) ?? []) expect(u).toMatch(/^larkhollow\.example\//);
  });
});
