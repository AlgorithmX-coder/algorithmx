import { describe, expect, it } from "vitest";
import type { LearnScreen, ModuleManifest } from "@/app/ai-cleared/engine/types";
import { MODULE_1 } from "@/app/ai-cleared/manifests/module1";
import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import { MODULE_4 } from "@/app/ai-cleared/manifests/module4";
import { AGED_DEBTORS, MONTH_END_COMMENTARY, SUPPLIER_QUERY, SUPPLIER_STATEMENT } from "@/app/ai-fluent/desks/finance";
import { FLUENT_MODULE_1 } from "@/app/ai-fluent/manifests/module1";
import { FLUENT_MODULE_2 } from "@/app/ai-fluent/manifests/module2";
import { FLUENT_MODULE_3 } from "@/app/ai-fluent/manifests/module3";
import { FLUENT_MODULE_4 } from "@/app/ai-fluent/manifests/module4";
import { FLUENT_MODULE_5 } from "@/app/ai-fluent/manifests/module5";
import { FLUENT_MODULE_6 } from "@/app/ai-fluent/manifests/module6";
import { FLUENT_MODULE_7 } from "@/app/ai-fluent/manifests/module7";
import { FLUENT_MODULE_8 } from "@/app/ai-fluent/manifests/module8";
import { getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { isToolSwitches } from "@/app/corporate-v2/modules/cleared-m1/logic";
import { isClearedM4Sources } from "@/app/corporate-v2/modules/cleared-m4/cites";
import { attachmentOf, baSetup, compareSides, emailText, isFluentCompare, markersOf, promptFor, sourceBody, sourceCitations, threadOn, toggleRecipe } from "./logic";

const learnOf = <K extends LearnScreen["kind"]>(m: ModuleManifest, kind: K) => m.learn.filter((l): l is Extract<LearnScreen, { kind: K }> => l.kind === kind);

/* Everything the manifests and the desk file say, as one string: every
 * word the screens put together must be found in it. */
const WORDS = JSON.stringify([FLUENT_MODULE_1, FLUENT_MODULE_2, FLUENT_MODULE_3, FLUENT_MODULE_4, FLUENT_MODULE_5, FLUENT_MODULE_6, FLUENT_MODULE_7, FLUENT_MODULE_8, AGED_DEBTORS, SUPPLIER_STATEMENT, SUPPLIER_QUERY, MONTH_END_COMMENTARY]).replace(/\\"/g, '"').replace(/\\n/g, " ").toLowerCase();
const fromManifest = (s: string) => {
  for (const piece of s.split(/\n+/).flatMap((l) => l.split(/(?<=[.?!:])\s+/))) {
    const p = piece.replace(/^"|"$/g, "").replace(/[:.]$/, "").trim().toLowerCase();
    if (p && !WORDS.includes(p)) return p;
  }
  return null;
};

describe("beforeAfter", () => {
  it("knows each Fluent module's material and Office app", () => {
    const at = (m: ModuleManifest, i = 0) => baSetup(learnOf(m, "beforeAfter")[i]);
    expect(at(FLUENT_MODULE_1)).toEqual({ material: AGED_DEBTORS, office: null });
    expect(at(FLUENT_MODULE_2, 0).material).toBe(SUPPLIER_STATEMENT);
    expect(at(FLUENT_MODULE_2, 1).material).toBe(SUPPLIER_STATEMENT);
    expect(at(FLUENT_MODULE_4)).toEqual({ material: MONTH_END_COMMENTARY, office: "word" });
    expect(at(FLUENT_MODULE_5)).toEqual({ material: SUPPLIER_QUERY, office: "outlook" });
    expect(at(FLUENT_MODULE_6)).toEqual({ material: AGED_DEBTORS, office: "excel" });
    expect(baSetup({ before: { prompt: "something else", reply: "", note: "" } })).toEqual({ material: null, office: null });
  });

  it("names a sent file as the tools do", () => {
    expect(attachmentOf(AGED_DEBTORS)).toEqual({ title: "Aged debtors, month end.xlsx", kind: "Spreadsheet" });
    expect(attachmentOf(MONTH_END_COMMENTARY)).toEqual({ title: "Month-end commentary, debtors.docx", kind: "Document" });
    expect(attachmentOf(SUPPLIER_STATEMENT).kind).toBe("PDF");
    expect(emailText(SUPPLIER_QUERY)).toMatch(/^Good morning\..*Marion Kettle, Accounts, Penrose Office Supplies\.$/);
  });
});

describe("compare", () => {
  it("routes Fluent's two compare screens and not AI Cleared's", () => {
    expect(isFluentCompare(learnOf(FLUENT_MODULE_3, "compare")[0])).toBe(true);
    expect(isFluentCompare(learnOf(FLUENT_MODULE_8, "compare")[0])).toBe(true);
    expect(isFluentCompare(learnOf(MODULE_2, "compare")[0])).toBe(false);
  });

  it("M3: nothing typed before, the fix typed into the same chat after", () => {
    const s = compareSides(learnOf(FLUENT_MODULE_3, "compare")[0]);
    expect(s.before.composer).toBe("");
    expect(s.after.composer).toBe("Too long and no amounts. Under 150 words, and put the amount and the days overdue on each item. Keep the position paragraph.");
  });

  it("M8: the Monday prompt, then the template with its slots, both in the composer", () => {
    const s = compareSides(learnOf(FLUENT_MODULE_8, "compare")[0]);
    expect(s.before.composer).toMatch(/^Recap the month-end stand-up for Helen/);
    expect(s.after.composer).toMatch(/^Recap the \[meeting\] for \[reader, who missed it\]:/);
    expect(s.after.composer).toContain("Check: every owner and date is in the transcript.");
  });
});

describe("toggles", () => {
  const m2 = learnOf(FLUENT_MODULE_2, "toggles")[0];
  const m5 = learnOf(FLUENT_MODULE_5, "toggles")[0];

  it("has a recipe for Fluent's switches only", () => {
    expect(toggleRecipe(m2)?.id).toBe("fluent-m2");
    expect(toggleRecipe(m5)?.id).toBe("fluent-m5");
    expect(toggleRecipe(learnOf(MODULE_1, "toggles")[0])).toBeNull();
    expect(isToolSwitches(m2.toggles)).toBe(false);
    for (const m of [1, 2, 3, 4, 5, 6, 7, 8].map((n) => getAwarenessModule(n)!)) for (const l of learnOf(m, "toggles")) expect(toggleRecipe(l)).toBeNull();
  });

  it("M2: each switch adds its element, all off is the bare task", () => {
    const r = toggleRecipe(m2)!;
    expect(promptFor(r, [false, false, false], { pasteThread: true })).toBe("What does this supplier statement say?");
    expect(promptFor(r, [true, false, false], { pasteThread: true })).toBe("For the finance director, who will decide whether to pay early for the discount: what does this supplier statement say?");
    expect(promptFor(r, [false, true, false], { pasteThread: true })).toBe("What does this supplier statement say? Under 100 words.");
    const all = promptFor(r, [true, true, true], { pasteThread: true });
    expect(all).toMatch(/say\? Under 100 words\.\n\nIn this voice:\n"Thanks for the September statement\./);
    expect(r.material).toBe(SUPPLIER_STATEMENT);
  });

  it("M5: the thread is pasted in a chat tool and left to Outlook with Copilot", () => {
    const r = toggleRecipe(m5)!;
    expect(promptFor(r, [false, false, false], { pasteThread: true })).toBe("Reply to this email");
    expect(promptFor(r, [false, true, true], { pasteThread: true })).toBe("Reply to this email. Friendly and firm, plain English. Do not apologise, do not offer a refund.");
    expect(promptFor(r, [true, false, false], { pasteThread: true })).toBe(`Reply to this email\n\n${emailText(SUPPLIER_QUERY)}`);
    expect(promptFor(r, [true, false, false], { pasteThread: false })).toBe("Reply to this email");
    expect(threadOn(r, [true, false, false])).toBe(true);
    expect(threadOn(r, [false, true, true])).toBe(false);
  });

  it("puts no word on the screen that the manifests or the desk do not give", () => {
    for (const tg of [m2, m5]) {
      const r = toggleRecipe(tg)!;
      for (let mask = 0; mask < 8; mask++) {
        const on = [0, 1, 2].map((b) => !!(mask & (1 << b)));
        expect(fromManifest(promptFor(r, on, { pasteThread: true }))).toBeNull();
      }
    }
  });
});

describe("sources", () => {
  const src = learnOf(FLUENT_MODULE_7, "sources")[0];

  it("leaves AI Cleared M4's sources on their own screen", () => {
    expect(isClearedM4Sources(src)).toBe(false);
    expect(isClearedM4Sources(learnOf(MODULE_4, "sources")[0])).toBe(true);
  });

  it("gives four citations, the invented one a page its publisher does not have", () => {
    const c = sourceCitations(src.sources);
    expect(c.map((x) => x.site)).toEqual(["legislation.gov.uk", "gov.uk", "bankofengland.co.uk", "fsb.org.uk"]);
    expect(c.filter((x) => x.invented).map((x) => [x.n, x.missing])).toEqual([[4, "missing"]]);
    expect(markersOf(src.reply)).toBe("brackets");
    for (const x of c) expect(src.reply).toContain(`[${x.n}]`);
    expect(sourceBody(src.sources[1].label).body.length).toBeGreaterThan(0);
    expect(sourceBody(src.sources[3].label).body).toEqual([]);
  });
});
