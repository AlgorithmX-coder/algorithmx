import { describe, expect, it } from "vitest";
import { ADDON_LIST, MODULE_LIST, getModule, isAddon } from "./index";
import { courseDone } from "../engine/completion";
import { practisesOf, resolveTrack } from "../engine/types";
import { countsToCourse } from "@/app/lib/courseModules";

/* The optional add-ons (BUILD-SPEC section 11): picked by task, about 10
 * minutes, the account rule and two or three traps, then three questions,
 * and never part of completion or the certificate. */

const addons = ADDON_LIST.map((a) => getModule(a.n)!);

describe("AI Cleared add-ons", () => {
  it("are listed by task, with ids clear of every core module", () => {
    expect(ADDON_LIST.map((a) => a.task)).toEqual(["I handle legal papers", "I handle health or care information"]);
    for (const a of ADDON_LIST) {
      expect(a.n).toBeGreaterThanOrEqual(21);
      expect(MODULE_LIST.some((m) => m.n === a.n)).toBe(false);
      expect(isAddon(a.n)).toBe(true);
    }
    expect(isAddon(5)).toBe(false);
  });

  it("each take about 10 minutes: an intro, the account rule, two or three traps, three questions, no practice", () => {
    for (const m of addons) {
      expect(m.minutes).toBe(10);
      expect(m.addon?.task).toBeTruthy();
      expect(m.learn[0].kind).toBe("intro");
      expect(m.learn.length).toBeGreaterThanOrEqual(4);
      expect(m.learn.length).toBeLessThanOrEqual(5);
      const block = resolveTrack(m, "general").block;
      expect(practisesOf(block)).toHaveLength(0);
      expect(block.prove).toHaveLength(3);
      expect(m.passMark).toBe(2);
    }
  });

  it("carry no module number and say they are optional", () => {
    for (const m of addons) {
      const intro = m.learn[0];
      if (intro.kind !== "intro") throw new Error("intro first");
      expect(intro.eyebrow).toMatch(/^Add-on · about 10 minutes · optional$/);
      expect(intro.note).toMatch(/does not count towards your certificate/);
      expect(m.place).toBeUndefined();
      expect(JSON.stringify(m)).not.toMatch(/Module [0-9]+ of/);
    }
  });

  it("teach the account rule first: personal never, company with the company's yes", () => {
    for (const m of addons) {
      const rule = m.learn[1];
      if (rule.kind !== "cards") throw new Error("rule card second");
      const text = JSON.stringify(rule);
      expect(text).toMatch(/personal account/i);
      expect(text).toMatch(/Nothing from work, ever/);
      expect(text).toMatch(/only if your company says so/);
      expect(text).toMatch(/Treat it as personal/);
    }
  });

  it("name every source, and keep the house style", () => {
    const all = JSON.stringify(addons);
    expect(all).not.toMatch(/—/);
    expect(all).not.toMatch(/your firm/i);
    expect(all).not.toMatch(/required by law/i);
    for (const m of addons) expect(JSON.stringify(m)).toMatch(/"sources":\[\{"label"/);
  });

  it("never count towards completion or the register", () => {
    const core = new Set(MODULE_LIST.map((m) => m.n));
    const withAddons = new Set([...core, ...ADDON_LIST.map((a) => a.n)]);
    expect(courseDone(MODULE_LIST, core)).toBe(true);
    expect(courseDone(MODULE_LIST, withAddons)).toBe(true);
    /* add-ons alone, or in place of a core module, finish nothing */
    const missingOne = new Set([...ADDON_LIST.map((a) => a.n), ...[...core].filter((n) => n !== 7)]);
    expect(courseDone(MODULE_LIST, missingOne)).toBe(false);
    for (const a of ADDON_LIST) expect(countsToCourse("ai-cleared", a.n)).toBe(false);
    expect(countsToCourse("ai-cleared", 5)).toBe(true);
  });

  it("legal: the High Court numbers are stated with their size", () => {
    const legal = JSON.stringify(getModule(21));
    expect(legal).toMatch(/18 of the 45/);
    expect(legal).toMatch(/two in every five/);
  });
});
