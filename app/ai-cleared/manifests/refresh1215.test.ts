import { describe, expect, it } from "vitest";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_5 } from "./module5";
import { MODULE_LIST, getModule } from "./index";
import { TRACKS, resolveTrack, type LearnScreen, type ModuleManifest } from "../engine/types";

/* The December refresh of Modules 1 to 3 (build spec section 11): what each
 * module must now teach, kept in place by these checks, plus the house
 * rules for every word a learner reads. */

const heading = (m: ModuleManifest, h: string): LearnScreen | undefined => m.learn.find((L) => "heading" in L && L.heading === h);
const cardTitles = (L: LearnScreen | undefined) => (L && L.kind === "cards" ? (L.cards ?? []).map((c) => c.title) : []);

describe("Module 1 refresh", () => {
  it("shows how to tell a work account from a personal one in each of the four tools", () => {
    expect(cardTitles(heading(MODULE_1, "How to tell, in each tool"))).toEqual(["Copilot", "ChatGPT", "Claude", "Gemini"]);
  });

  it("teaches memory, shared links and the thumbs buttons", () => {
    expect(cardTitles(heading(MODULE_1, "Three more ways your words leave the chat"))).toEqual(["Memory", "Shared links", "The thumbs buttons"]);
  });

  it("keeps the thumbs card short, with the per-maker detail in its sources", () => {
    const L = heading(MODULE_1, "Three more ways your words leave the chat");
    const card = L && L.kind === "cards" ? L.cards?.find((c) => c.title === "The thumbs buttons") : undefined;
    expect(card?.detail?.length ?? 0).toBeLessThan(200);
    expect(card?.sources?.map((s) => new URL(s.href).hostname)).toEqual(["help.openai.com", "privacy.claude.com", "support.google.com"]);
  });

  it("says a client's admin may be able to see what you type, never that they can", () => {
    const text = JSON.stringify([MODULE_1, MODULE_2, MODULE_3, MODULE_5]);
    expect(text).not.toMatch(/admin can see what you type/);
  });

  it("keeps the format: the sort practice and five Prove items, pass at four", () => {
    const block = resolveTrack(MODULE_1, "general").block;
    expect(block.practise?.kind).toBe("sort");
    expect(block.prove).toHaveLength(5);
    expect(MODULE_1.passMark).toBe(4);
  });

  it("asks about the thumbs and shared links in Prove", () => {
    const stems = resolveTrack(MODULE_1, "general").block.prove.map((p) => ("scenario" in p ? `${p.scenario} ${p.stem}` : p.stem)).join(" ");
    expect(stems).toMatch(/thumbs down/);
    expect(stems).toMatch(/pass it on/);
  });
});

describe("Module 2 refresh", () => {
  it("applies the same test to connecting, sharing a screen and photos", () => {
    expect(cardTitles(heading(MODULE_2, "The same test, for more than pasting"))).toEqual(["Connecting a mailbox or a folder", "Sharing your screen or a tab", "Photos"]);
  });

  it("keeps five classify items, pass at four, on every desk", () => {
    for (const t of TRACKS) {
      const prove = resolveTrack(MODULE_2, t).block.prove;
      expect(prove).toHaveLength(5);
      expect(prove.every((p) => p.kind === "classify")).toBe(true);
      expect(prove.some((p) => /photo|screen/i.test(p.stem))).toBe(true);
    }
    expect(MODULE_2.passMark).toBe(4);
  });

  it("still ends Learn on the compare screen before the paste test", () => {
    expect(MODULE_2.learn[MODULE_2.learn.length - 1].kind).toBe("compare");
  });
});

describe("Module 3 refresh", () => {
  it("teaches keeping clients apart and clearing what the tool remembers, in each tool", () => {
    expect(cardTitles(heading(MODULE_3, "Keep each client in its own place, and clear what the tool remembers"))).toContain("One client, one place");
    expect(cardTitles(heading(MODULE_3, "Where each tool keeps its memory"))).toEqual(["ChatGPT", "Claude", "Copilot", "Gemini"]);
  });

  it("goes to Practise only from the last Learn screen", () => {
    const ctas = MODULE_3.learn.map((L) => ("cta" in L ? L.cta : undefined));
    expect(ctas.filter((c) => c === "Continue to Practise")).toHaveLength(0);
    expect(MODULE_3.learn[MODULE_3.learn.length - 1].kind).toBe("cards");
  });
});

describe("the final bank covers the refreshed topics", () => {
  it("has items on memory, connecting a mailbox and a client's workspace", () => {
    const bank = JSON.stringify(MODULE_5.final?.bank ?? []);
    expect(bank).toMatch(/memory/);
    expect(bank).toMatch(/work mailbox/);
    expect(bank).toMatch(/their own ChatGPT workspace/);
  });
});

describe("house rules for the refreshed modules", () => {
  const text = JSON.stringify([MODULE_1, MODULE_2, MODULE_3]);

  it("has no em dashes", () => {
    expect(text).not.toMatch(/—/);
  });

  it("says your company, never your firm, in anything a learner reads", () => {
    /* "firm but polite" is the adjective; the grader's facts line is never shown */
    const shown = JSON.stringify([MODULE_1, MODULE_2, MODULE_3], (k, v) => (k === "facts" && typeof v === "string" ? undefined : v));
    /* placeholders such as {{firm.name}} are filled before anyone reads them */
    const nouns = shown.replace(/\{\{[^}]+\}\}/g, "").replace(/\b(a firm but|polite but firm|but firm|be firm)\b/gi, "");
    expect(nouns).not.toMatch(/\bfirm('s)?\b/i);
  });

  it("lists the minutes the modules say", () => {
    for (const m of [MODULE_1, MODULE_2, MODULE_3]) {
      expect(MODULE_LIST.find((s) => s.n === m.n)?.minutes).toBe(m.minutes);
      expect(JSON.stringify(getModule(m.n)!.learn[0])).toContain(`about ${m.minutes} minutes`);
    }
  });
});
