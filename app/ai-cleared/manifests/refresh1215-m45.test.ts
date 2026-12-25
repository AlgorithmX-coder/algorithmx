import { describe, expect, it } from "vitest";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_LIST, getModule } from "./index";
import { GENERIC_FIRM, TRACKS, fill, resolveTrack, type LearnScreen, type ModuleManifest, type Tool } from "../engine/types";

/* The December refresh of Modules 4 and 5 (build spec section 11): what each
 * module must now teach, kept in place by these checks, plus the house
 * rules for every word a learner reads. */

const heading = (m: ModuleManifest, h: string): LearnScreen | undefined => m.learn.find((L) => "heading" in L && L.heading === h);
const cardTitles = (L: LearnScreen | undefined) => (L && L.kind === "cards" ? (L.cards ?? []).map((c) => c.title) : []);

describe("Module 4 refresh", () => {
  it("opens with the West Midlands Police case, worded as Fluent 104 has it", () => {
    const L = MODULE_4.learn[1];
    expect(L.kind).toBe("cards");
    expect("heading" in L && L.heading).toBe("A match that never happened.");
    expect(cardTitles(L)).toEqual(["The fixture", "Where it came from", "One of several", "What to take from it"]);
    const text = JSON.stringify(L);
    expect(text).toContain('\\"there was no such fixture\\"');
    expect(text).toContain("On 12 January 2026 it wrote to them that the error arose from a use of Microsoft Copilot.");
    expect(text).toContain("nothing about any person is proven");
  });

  it("teaches AI that agrees too easily, and bias", () => {
    expect(cardTitles(heading(MODULE_4, "Two ways a right-looking answer can lean"))).toEqual(["It agrees too easily", "It can carry bias", "What to ask instead"]);
  });

  it("no longer says the tool will always say yes", () => {
    const text = JSON.stringify(MODULE_4);
    expect(text).not.toMatch(/it will say yes/);
    expect(text).not.toMatch(/cannot verify itself/);
  });

  it("keeps the format: inspect practice and five Prove items, pass at four, with the new topics in Prove", () => {
    for (const t of TRACKS) {
      const block = resolveTrack(MODULE_4, t).block;
      expect(block.practise?.kind).toBe("inspect");
      expect(block.prove).toHaveLength(5);
    }
    expect(MODULE_4.passMark).toBe(4);
    const proveText = (t: (typeof TRACKS)[number]) => JSON.stringify(resolveTrack(MODULE_4, t).block.prove);
    expect(proveText("general")).toMatch(/case against/);
    expect(proveText("legal")).toMatch(/against yours/);
    expect(proveText("hr")).toMatch(/bias/);
  });
});

describe("Module 4: every desk keeps a hidden-instruction question", () => {
  for (const t of TRACKS) {
    it(`on the ${t} desk`, () => {
      const prove = resolveTrack(MODULE_4, t).block.prove;
      const hidden = prove.filter((p) => /hidden|prompt injection|a line (in|inside) the/i.test(`${"scenario" in p ? p.scenario : ""} ${p.stem} ${p.options.join(" ")} ${p.why}`));
      expect(hidden.length).toBeGreaterThanOrEqual(1);
    });
  }
});

describe("places saved before the refresh", () => {
  it("Modules 4 and 5 carry a places version", () => {
    expect(MODULE_4.placesVersion).toBe(2);
    expect(MODULE_5.placesVersion).toBe(2);
  });
});

describe("Module 5 refresh", () => {
  it("tags only what is really public as PUBLIC", () => {
    const items = TRACKS.flatMap((t) => resolveTrack(MODULE_5, t).block.prove).concat(MODULE_5.final?.bank ?? []);
    const pub = items.filter((p) => p.kind === "classify" && p.answer === "P");
    expect(pub.length).toBeGreaterThan(0);
    for (const p of pub) expect(`${p.stem} ${p.why}`).not.toMatch(/intranet/i);
  });

  it("teaches fake AI tools and when to say AI was used", () => {
    expect(cardTitles(heading(MODULE_5, "The AI tool that is not what it says"))).toEqual(["Fake extensions", "Copies of real tools", "Sign in with your work account"]);
    expect(cardTitles(heading(MODULE_5, "When to say AI was used"))).toContain("Never say it was not, if it was");
  });

  it("keeps the final assessment: draw ten, four from the desk, pass at eight", () => {
    expect(MODULE_5.final?.draw).toBe(10);
    expect(MODULE_5.final?.fromTrack).toBe(4);
    expect(MODULE_5.passMark).toBe(8);
    for (const t of TRACKS) expect(resolveTrack(MODULE_5, t).block.practise?.kind).toBe("triage");
  });

  it("has bank items on the new Module 4 and 5 topics", () => {
    const bank = MODULE_5.final?.bank ?? [];
    const text = JSON.stringify(bank);
    expect(text).toMatch(/strongest case against/);
    expect(text).toMatch(/no such fixture/);
    expect(text).toMatch(/featured badge/i);
    expect(text).toMatch(/sign in with your work Microsoft account/);
    expect(text).toMatch(/whether AI was used/);
    for (const n of [1, 2, 3, 4, 5]) expect(bank.filter((p) => p.from === n).length).toBeGreaterThanOrEqual(4);
  });

  it("never says a certificate or label is required by law", () => {
    expect(JSON.stringify([MODULE_4, MODULE_5])).not.toMatch(/required by law|legal requirement/i);
  });
});

describe("house rules for the refreshed modules", () => {
  it("has no em dashes", () => {
    expect(JSON.stringify([MODULE_4, MODULE_5])).not.toMatch(/—/);
  });

  it("says your company, never your firm, in anything a learner reads", () => {
    /* {{firm.contact}} is a slot, "law firm" is a kind of employer in a CV,
     * and "firm-but-polite" is the adjective */
    const shown = JSON.stringify([MODULE_4, MODULE_5])
      .replace(/\{\{firm\.contact\}\}/g, "")
      .replace(/\blaw firm\b/g, "")
      .replace(/\bfirm-but-polite\b/g, "");
    expect(shown).not.toMatch(/\bfirms?('s)?\b/i);
  });

  it("lists the minutes the modules say", () => {
    for (const m of [MODULE_4, MODULE_5]) {
      expect(MODULE_LIST.find((s) => s.n === m.n)?.minutes).toBe(m.minutes);
      expect(JSON.stringify(getModule(m.n)!.learn[0])).toContain(`about ${m.minutes} minutes`);
    }
  });
});

describe("an open folder is reported straight away (UAT 12-24 row 19)", () => {
  it("the final assessment's folder question says tell IT straight away", () => {
    const q = MODULE_5.final!.bank.find((i) => i.kind === "choose" && i.from === 4 && /a folder you did not know you could open/.test(i.scenario ?? ""));
    expect(q?.why).toContain("tell IT straight away");
  });
  it("the final assessment's folder question names the learner's tool", () => {
    const q = MODULE_5.final!.bank.find((i) => i.kind === "choose" && i.from === 4 && /a folder you did not know you could open/.test(i.scenario ?? ""));
    const read = (tool: Tool) => fill(JSON.stringify(q), { firm: GENERIC_FIRM, tool });
    expect(read("chatgpt")).toContain("ChatGPT, connected to your company's files, surfaces a folder you did not know you could open.");
    expect(read("claude")).toContain("If Claude shows it to you, it is yours to read.");
    for (const tool of ["chatgpt", "gemini", "claude"] as const) expect(read(tool)).not.toContain("Copilot");
    expect(read("copilot")).toContain("Copilot surfaces a folder you did not know you could open.");
    expect(read("copilot")).toContain("If Copilot shows it to you, it is yours to read.");
  });
  it("no module says to report it the same week", () => {
    for (const m of MODULE_LIST) expect(JSON.stringify(getModule(m.n))).not.toMatch(/same[- ]week/i);
  });
});
