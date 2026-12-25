import { describe, expect, it } from "vitest";
import { ADDON_LIST, MODULE_LIST, getModule, isAddon } from "./index";
import { courseDone } from "../engine/completion";
import { DEFAULT_FIRM, practisesOf, resolveTrack } from "../engine/types";
import { countsToCourse } from "@/app/lib/courseModules";
import { buildScreens } from "@/app/corporate-v2/player/screens";
import { appOf, spotState, spotSteps } from "@/app/corporate-v2/modules/fluent-check/logic";

/* The optional add-ons (BUILD-SPEC section 11): picked by task, about 7
 * minutes, the account rule and two or three traps, one short practice,
 * then three questions, and never part of completion or the certificate. */

/* The eight tasks, in the spec's order; the add-ons built so far are a
 * prefix of it. */
const SPEC_TASKS = [
  "I handle legal papers",
  "I handle health or care information",
  "I handle money or payments",
  "I help choose who we hire",
  "I work with children or pupils",
  "I work with drawings or buildings",
  "I deal with customers",
  "I work in people's homes",
];

const addons = ADDON_LIST.map((a) => getModule(a.n)!);

describe("AI Cleared add-ons", () => {
  it("are listed by task, with ids clear of every core module", () => {
    for (const a of ADDON_LIST) {
      expect(SPEC_TASKS).toContain(a.task);
      expect(a.n).toBeGreaterThanOrEqual(21);
      expect(MODULE_LIST.some((m) => m.n === a.n)).toBe(false);
      expect(isAddon(a.n)).toBe(true);
    }
    expect(new Set(ADDON_LIST.map((a) => a.n)).size).toBe(ADDON_LIST.length);
    expect(isAddon(5)).toBe(false);
  });

  it("each are an intro, the account rule, two or three traps, one practice and three questions", () => {
    for (const m of addons) {
      expect(m.minutes).toBe(7);
      expect(m.addon?.task).toBeTruthy();
      expect(m.learn[0].kind).toBe("intro");
      expect(m.learn.length).toBeGreaterThanOrEqual(4);
      expect(m.learn.length).toBeLessThanOrEqual(5);
      const block = resolveTrack(m, "general").block;
      expect(practisesOf(block)).toHaveLength(1);
      expect(block.prove).toHaveLength(3);
      expect(m.passMark).toBe(2);
    }
  });

  it("never let a learner skip the practice", () => {
    for (const m of addons) {
      const block = resolveTrack(m, "general").block;
      const screens = buildScreens(m, practisesOf(block), block.prove.length, DEFAULT_FIRM);
      const phases = screens.map((s) => s.phase);
      /* the practice sits between Learn and the questions, on every desk */
      expect(phases.indexOf("practise")).toBeGreaterThan(phases.lastIndexOf("learn"));
      expect(phases.lastIndexOf("practise")).toBeLessThan(phases.indexOf("prove"));
      for (const pr of practisesOf(block)) {
        expect(pr.kind).toBe("spot");
        if (pr.kind !== "spot") continue;
        /* Continue waits until the line is found or both tries are used */
        expect(spotState([], pr.errorIndex).done).toBe(false);
        expect(pr.errorIndex).toBeGreaterThanOrEqual(0);
        expect(pr.errorIndex).toBeLessThan(pr.sentences.length);
        /* the scene says the company (or the school) allows this data in its account */
        expect(pr.task).toMatch(/your (company|school) allows .+ in it/);
        expect(pr.material?.sections.length).toBeGreaterThan(0);
      }
    }
  });

  it("carry no module number and say they are optional", () => {
    for (const m of addons) {
      const intro = m.learn[0];
      if (intro.kind !== "intro") throw new Error("intro first");
      expect(intro.eyebrow).toBe(`Add-on · about ${m.minutes} minutes · optional`);
      expect(intro.note).toMatch(/does not count towards your certificate/);
      expect(m.place).toBeUndefined();
      expect(JSON.stringify(m)).not.toMatch(/Module [0-9]+ of/);
    }
  });

  it("teach the account rule first, as ours: no outside link on the rule cards", () => {
    for (const m of addons) {
      const rule = m.learn[1];
      if (rule.kind !== "cards") throw new Error("rule card second");
      const text = JSON.stringify(rule.cards);
      expect(text).toMatch(/personal account/i);
      expect(text).toMatch(/Nothing from work, ever/);
      expect(text).toMatch(/only if your (company|setting) says so/);
      expect(text).not.toMatch(/everything( else)? from work can go in/i);
      expect(text).toMatch(/Treat it as personal/);
      for (const c of rule.cards ?? []) expect(c.sources ?? []).toHaveLength(0);
    }
  });

  it("link every outside body, and keep the house style", () => {
    const all = JSON.stringify(addons);
    expect(all).not.toMatch(/—/);
    expect(all).not.toMatch(/your firm/i);
    expect(all).not.toMatch(/required by law/i);
    expect(all).not.toMatch(/hours? (of|saved)|save you/i);
    for (const m of addons) expect(JSON.stringify(m)).toMatch(/"(sources|noteSources)":\[\{"label"/);
  });

  it("say where England-only guidance applies", () => {
    for (const m of addons) {
      for (const L of m.learn) {
        if (L.kind !== "cards") continue;
        for (const c of L.cards ?? []) {
          if ((c.sources ?? []).some((s) => s.href.includes("england.nhs.uk"))) expect(c.body).toMatch(/England/);
        }
      }
    }
  });

  it("say where the Equality Act applies, and keep practice bank details invented", () => {
    for (const m of addons) {
      for (const L of m.learn) {
        if (L.kind !== "cards") continue;
        for (const c of L.cards ?? []) {
          if ((c.sources ?? []).some((s) => s.href.includes("legislation.gov.uk/ukpga/2010/15"))) expect(c.body).toMatch(/England, Wales and Scotland/);
        }
      }
      const text = JSON.stringify(m);
      for (const code of text.match(/[0-9]{2}-[0-9]{2}-[0-9]{2}/g) ?? []) expect(code.startsWith("00")).toBe(true);
      expect(text).not.toMatch(/@(?![a-z0-9.-]*\.example)[a-z0-9-]+\.[a-z]/i);
    }
  });

  it("children: name no helpline, number or charity, and send every worry to the setting's safeguarding lead now", () => {
    const kids = addons.find((m) => m.addon?.task === "I work with children or pupils");
    if (!kids) return;
    const text = JSON.stringify(kids);
    expect(text).not.toMatch(/helpline|childline|nspcc|charity|samaritans|\b999\b|\b111\b|\b0[0-9]{3,4} ?[0-9]{3}/i);
    expect(text).toMatch(/safeguarding lead/);
    expect(text).toMatch(/never an item to sort, summarise or check later/);
  });

  it("buildings: no structural advice of our own, and an emergency is never for later", () => {
    const b = addons.find((m) => m.addon?.task === "I work with drawings or buildings");
    if (!b) return;
    const text = JSON.stringify(b);
    expect(text).toMatch(/Anything structural goes to the engineer/);
    expect(text).toMatch(/emergency procedure/);
    expect(text).not.toMatch(/\b999\b|\b0800\b/);
    const p = practisesOf(resolveTrack(b, "general").block)[0];
    if (p?.kind !== "spot") throw new Error("spot practice");
    expect(p.why).toMatch(/24 × 0\.15 = 3\.6/);
    expect(p.why).toMatch(/ten times/);
  });

  it("homes: every code never goes in, photos need the company's yes, and danger is acted on now", () => {
    const h = addons.find((m) => m.addon?.task === "I work in people's homes");
    if (!h) return;
    const rule = h.learn[1];
    if (rule.kind !== "cards") throw new Error("rule card second");
    const never = (rule.cards ?? []).find((c) => c.title === "Never, in any account");
    expect(never?.body).toMatch(/Access codes, key safe codes and alarm codes/);
    expect(never?.body).not.toMatch(/photos of the inside/i);
    const company = (rule.cards ?? []).find((c) => c.title === "The account your company gave you");
    expect(company?.body).toMatch(/Photos of the inside of a home, and health details about the person, only if your company says so/);
    const text = JSON.stringify(h);
    expect(text).toMatch(/emergency or safeguarding procedure/);
    expect(text).toMatch(/never an item to sort, summarise or check later|None of it is an item to sort, summarise or check later/);
    expect(text).not.toMatch(/\b999\b|\b111\b|\b0800\b/);
  });

  it("cover all eight tasks in the spec, once each", () => {
    expect(ADDON_LIST.map((a) => a.task).sort()).toEqual([...SPEC_TASKS].sort());
    expect(ADDON_LIST.map((a) => a.n)).toEqual([21, 22, 23, 24, 25, 26, 27, 28]);
  });

  it("spread the planted sentence: no position used by more than two add-ons", () => {
    const uses = new Map<number, number>();
    for (const m of addons) {
      for (const pr of practisesOf(resolveTrack(m, "general").block)) {
        if (pr.kind !== "spot") continue;
        uses.set(pr.errorIndex, (uses.get(pr.errorIndex) ?? 0) + 1);
      }
    }
    for (const [, n] of uses) expect(n).toBeLessThanOrEqual(2);
  });

  it("never let a card say everything from work can go in", () => {
    for (const m of addons) {
      for (const L of m.learn) {
        if (L.kind !== "cards") continue;
        for (const c of L.cards ?? []) expect(c.body).not.toMatch(/everything( else)?( from work)? can go in/i);
      }
    }
  });

  it("never count towards completion or the register", () => {
    const core = new Set(MODULE_LIST.map((m) => m.n));
    const withAddons = new Set([...core, ...ADDON_LIST.map((a) => a.n)]);
    expect(courseDone(MODULE_LIST, core)).toBe(true);
    expect(courseDone(MODULE_LIST, withAddons)).toBe(true);
    const missingOne = new Set([...ADDON_LIST.map((a) => a.n), ...[...core].filter((n) => n !== 7)]);
    expect(courseDone(MODULE_LIST, missingOne)).toBe(false);
    for (const a of ADDON_LIST) expect(countsToCourse("ai-cleared", a.n)).toBe(false);
    expect(countsToCourse("ai-cleared", 5)).toBe(true);
  });

  it("legal: the numbers are stated with their size", () => {
    const legal = JSON.stringify(getModule(21));
    expect(legal).toMatch(/18 of the 45/);
    expect(legal).toMatch(/two in every five/);
    expect(legal).toMatch(/two times £18,400, £36,800/);
  });

  it("legal: the SRA's Risk Outlook is called a report, never guidance", () => {
    const legal = JSON.stringify(getModule(21));
    expect(legal).toMatch(/Risk Outlook report/);
    expect(legal).toMatch(/will need to make sure/);
    expect(legal).not.toMatch(/(SRA|Solicitors Regulation Authority)'s guidance/);
  });

  it("money: the fraud figure says what it covers, and the NCSC is quoted as a possibility", () => {
    const money = JSON.stringify(getModule(23));
    expect(money).toMatch(/invoice and mandate scams, where a payment is redirected/);
    expect(money).toMatch(/can already be used to write convincing messages/);
    expect(money).not.toMatch(/lures come without/);
  });

  it("hiring: the bias warning keeps its condition", () => {
    expect(JSON.stringify(getModule(24))).toMatch(/If there is historical bias in the data a tool learned from/);
  });

  it("children: KCSIE links the part one page its words come from, and pupils' work keeps the copyright exception", () => {
    const children = JSON.stringify(getModule(25));
    expect(children).toMatch(/keeping-children-safe-in-education--2\/part-one-overview-for-all-staff/);
    expect(children).not.toMatch(/keeping-children-safe-in-education--2"/);
    expect(children).toMatch(/an exception to copyright applies/);
  });

  it("health: says only what the NHS page says, a consideration and not a requirement", () => {
    const health = JSON.stringify(getModule(22));
    expect(health).not.toMatch(/says the same/);
    expect(health).toMatch(/may need to consider/);
    expect(health).toMatch(/some staff may use products outside their setting's supervision/);
  });

  it("health: labels the ICO personal data page as under review, as the page says", () => {
    const labels = JSON.stringify(getModule(22)).match(/"label":"ICO:[^"]*"/g) ?? [];
    expect(labels.some((l) => /what is personal data/.test(l) && /under review/.test(l))).toBe(true);
    expect(labels.some((l) => /special category data/.test(l) && !/under review/.test(l))).toBe(true);
  });
});

describe("AI Cleared add-ons: whose account the practice shows", () => {
  const spotOf = (task: string) => {
    const m = addons.find((a) => a.addon?.task === task);
    const p = m ? practisesOf(resolveTrack(m, "general").block)[0] : undefined;
    if (p?.kind !== "spot") throw new Error("spot practice");
    return p;
  };

  it("children and health name their own invented school and care company, not the practice company", () => {
    const children = spotOf("I work with children or pupils");
    expect(children.firm).toBe("Fernhollow Primary School");
    expect(children.task).toMatch(/^This is Fernhollow Primary School's account, and your school allows/);
    const health = spotOf("I handle health or care information");
    expect(health.firm).toBe("Brackenmoor Home Care");
    expect(health.task).toMatch(/^This is Brackenmoor Home Care's account/);
    for (const p of [children, health]) {
      expect(p.task).not.toMatch(/\{\{firm\.name\}\}/);
      expect(JSON.stringify(p)).not.toMatch(/Marlow Fenwick/);
    }
  });
});

describe("AI Cleared add-ons: feedback that survives shuffling (UAT 24 Dec, row 42)", () => {
  it("never points at an answer by its place, since the options are shuffled", () => {
    for (const a of addons) {
      if (!a.shuffleOptions) continue;
      for (const q of a.tracks.general!.prove) {
        if (q.kind !== "choose" || q.fixedOrder) continue;
        expect(q.why, `${a.title}: ${q.stem}`).not.toMatch(/\b(the|only the) (first|second|third)\b/i);
      }
    }
  });
});

describe("AI Cleared add-ons: step 2 says what to click (UAT 24 Dec, rows 40, 41 and 43)", () => {
  it("the add-ons whose mistake is not a mismatch say what the line is", () => {
    const want: Record<number, RegExp> = {
      22: /click the line that could still tell you who the person is\.$/,
      24: /click the line that judges her on something that is not about the job\.$/,
      25: /click the line that is not for every family\.$/,
    };
    for (const [n, re] of Object.entries(want)) {
      const pr = practisesOf(getModule(Number(n))!.tracks.general!)[0];
      if (pr.kind !== "spot" || !pr.material) throw new Error("spot with material");
      for (const inPane of [false, true]) {
        const steps = spotSteps(pr.material.title, appOf(pr.material), inPane, pr.find);
        expect(steps[1]).toMatch(re);
        expect(steps[1]).not.toMatch(/does not match/);
      }
    }
  });
});
