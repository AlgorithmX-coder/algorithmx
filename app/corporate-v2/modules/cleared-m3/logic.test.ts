import { describe, expect, it } from "vitest";
import { chooseForTool, fill, practisesOf, resolveTrack, DEFAULT_FIRM, TRACKS, type ReframePractise, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { ADDON_LIST, MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import { MODULE_3 } from "@/app/ai-cleared/manifests/module3";
import { accountLine, accountOf, factsIn, letterOf, nextLabel, optionOrders, optionState, pickLine, pickQuestion, reframeTitle, reframeTone } from "./logic";

const practiseOf = (t: Track) => practisesOf(resolveTrack(MODULE_3, t).block)[0] as ReframePractise;
const TOOLS: Tool[] = ["copilot", "chatgpt", "gemini", "claude"];
const AUTHORED: Track[] = ["general", "finance", "legal", "hr"];

describe("Module 3, Get the answer without the data", () => {
  it("is listed under its own title and minutes, with a unique slug", () => {
    const row = MODULE_LIST.find((m) => m.n === 3)!;
    expect(row.title).toBe(MODULE_3.title);
    expect(row.minutes).toBe(MODULE_3.minutes);
    expect(MODULE_3.title).toBe("Get the answer without the data");
    const slugs = MODULE_LIST.map((m) => getModule(m.n)!.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("runs Learn, then the reframe practice, then five Prove items passed at four, on every desk", () => {
    expect(MODULE_3.learn[0].kind).toBe("intro");
    expect(MODULE_3.learn.filter((l) => l.kind === "beforeAfter")).toHaveLength(5);
    for (const t of TRACKS) {
      const { block } = resolveTrack(MODULE_3, t);
      expect(practiseOf(t).kind).toBe("reframe");
      expect(block.prove).toHaveLength(5);
    }
    expect(MODULE_3.passMark).toBe(4);
    expect(practiseOf("general").requests).toHaveLength(6);
    for (const t of ["finance", "legal", "hr"] as Track[]) expect(practiseOf(t).requests).toHaveLength(7);
  });

  it.each(AUTHORED)("gives every %s request one clean answer that keeps every fact out", (t) => {
    for (const r of practiseOf(t).requests) {
      expect(r.options).toHaveLength(3);
      expect(r.answer).toBeGreaterThanOrEqual(0);
      expect(r.answer).toBeLessThan(r.options.length);
      const right = r.options[r.answer];
      expect(right.leaks, r.title).toBeUndefined();
      expect(factsIn(right.prompt, r.facts), r.title).toEqual([]);
      expect(factsIn(r.reply, r.facts), r.title).toEqual([]);
      /* every fact is really in the reflex, or the file it attaches */
      expect(factsIn(`${r.reflex} ${r.file?.title ?? ""}`, r.facts), r.title).toEqual(r.facts);
      /* at least one wrong way gives something away */
      expect(r.options.some((o, k) => k !== r.answer && o.leaks), r.title).toBe(true);
      for (const o of r.options) expect(o.why.length, r.title).toBeGreaterThan(20);
    }
  });

  it("marks a pick as the coach shows it", () => {
    const r = practiseOf("general").requests[0];
    expect(reframeTone(r, r.answer)).toBe("ok");
    expect(accountOf(r)).toBe("work");
    expect(reframeTitle(r, r.answer)).toBe("Same result, nothing that needs a yes.");
    const restricted = r.options.findIndex((o) => o.leaks === "R");
    expect(reframeTone(r, restricted)).toBe("crit");
    expect(reframeTitle(r, restricted)).toBe("That puts {{class.R}} data in the prompt.");
    const held = r.options.findIndex((o, k) => k !== r.answer && !o.leaks);
    expect(reframeTone(r, held)).toBe("warn");
    expect(reframeTitle(r, held)).toBe("Nothing given away, but less help than you could have had.");

    const cv = practiseOf("general").requests[1];
    expect(accountOf(cv)).toBe("personal");
    expect(reframeTitle(cv, cv.answer)).toBe("Same result, nothing from work in it.");
    const named = cv.options.findIndex((o) => o.leaks === "C");
    expect(reframeTone(cv, named)).toBe("crit");
    expect(reframeTitle(cv, named)).toBe("That puts {{class.C}} data into a personal account.");
    const nothing = cv.options.findIndex((o, k) => k !== cv.answer && !o.leaks);
    expect(reframeTitle(cv, nothing)).toBe("Nothing given away, and no result either.");
    expect(optionState(0, null, 1)).toBe("");
    expect(optionState(1, 0, 1)).toBe("right");
    expect(optionState(0, 0, 1)).toBe("wrong");
    expect(optionState(2, 0, 1)).toBe("");
    expect(nextLabel(0, 6)).toBe("Next request");
    expect(nextLabel(5, 6)).toBe("Continue to Prove");
  });

  it("finds facts whole-word and regardless of case", () => {
    expect(factsIn("tom reyes wants it by friday", ["Tom Reyes"])).toEqual(["Tom Reyes"]);
    expect(factsIn("a made-up example", ["Ade"])).toEqual([]);
    expect(factsIn("Ade Okonjo", ["Ade"])).toEqual(["Ade"]);
  });
});

describe("AI Cleared wording", () => {
  /* The optional add-ons are held to the same wording. */
  const modules = [...MODULE_LIST, ...ADDON_LIST].map((m) => getModule(m.n)!);
  const all = JSON.stringify(modules);

  it("never frames a tool as approved or not, or reads a firm's own list", () => {
    expect(all).not.toMatch(/\{\{firm\.approved\}\}/);
    expect(all).not.toMatch(/approved/i);
    expect(all).not.toMatch(/your firm's/i);
    expect(all).not.toMatch(/ask[- ]first/i);
    expect(all).not.toMatch(/"source":"firm\./);
  });

  it("uses only the slots the course fills", () => {
    /* {{copilot|A|B}} is settled first: each tool's learner reads one side */
    const slots = new Set(TOOLS.flatMap((tool) => chooseForTool(all, tool).match(/\{\{[^}]*\}\}/g) ?? []));
    for (const s of slots) expect(["{{tool}}", "{{firm.contact}}", "{{firm.name}}", "{{class.P}}", "{{class.I}}", "{{class.C}}", "{{class.R}}"]).toContain(s);
  });

  it("names the learner's own tool in the Module 3 work-or-home headline", () => {
    const L = MODULE_3.learn[1];
    const read = (tool: Tool) => ("heading" in L ? fill(L.heading, { firm: DEFAULT_FIRM, tool }) : "");
    expect(TOOLS.map(read)).toEqual([
      "Copilot at work or at home: what each one can take",
      "Copilot at work or ChatGPT at home: what each one can take",
      "Copilot at work or Gemini at home: what each one can take",
      "Copilot at work or Claude at home: what each one can take",
    ]);
  });

  it("writes Module 3 with no em dashes and none of the words the owner rules out", () => {
    const m3 = JSON.stringify(MODULE_3);
    expect(m3).not.toMatch(/—/);
    expect(m3).not.toMatch(/\b(free|trial|pilot)\b/i);
  });
});

describe("Module 3 names the account on every request", () => {
  it.each(AUTHORED)("%s: each request says which account it is on, and uses both", (t) => {
    const reqs = practiseOf(t).requests;
    for (const r of reqs) {
      expect(accountLine(r)).toMatch(r.tier === "enterprise" ? /account your company gave you/ : /personal account/);
      expect(pickLine(r)).toMatch(/not sent/);
    }
    expect(reqs.some((r) => accountOf(r) === "work")).toBe(true);
    expect(reqs.some((r) => accountOf(r) === "personal")).toBe(true);
  });

  it("never marks client data as a leak in the company's account", () => {
    for (const t of AUTHORED) for (const r of practiseOf(t).requests) {
      if (accountOf(r) !== "work") continue;
      for (const o of r.options) expect(o.leaks === "C" || o.leaks === "I", `${r.title}: ${o.prompt}`).toBe(false);
    }
  });
});

describe("Module 3 option order (UAT 12-24)", () => {
  const reqs = practiseOf("general").requests;

  it("is the same every time for the same learner", () => {
    expect(optionOrders(reqs, "Hannah Price|m3|general")).toEqual(optionOrders(reqs, "Hannah Price|m3|general"));
  });

  it("shows every option once in each request", () => {
    for (const order of optionOrders(reqs, "Sam|m3|general")) expect([...order].sort()).toEqual([0, 1, 2]);
  });

  it.each(["Hannah Price", "Sam Patel", "Alex", "Jo Bloggs", "Priya Raman"])("spreads the better way across the letters for %s", (name) => {
    for (const t of AUTHORED) {
      const rs = practiseOf(t).requests;
      const orders = optionOrders(rs, `${name}|m3|${t}`);
      const letters = rs.map((r, k) => letterOf(orders[k], r.answer));
      const most = Math.max(...["A", "B", "C"].map((l) => letters.filter((x) => x === l).length));
      expect(most).toBeLessThanOrEqual(Math.ceil(rs.length / 3));
    }
  });

  it("different learners can get different orders", () => {
    const seen = new Set(["a", "b", "c", "d", "e", "f"].map((n) => JSON.stringify(optionOrders(reqs, `${n}|m3|general`))));
    expect(seen.size).toBeGreaterThan(1);
  });

  it("the question reads without the line before it", () => {
    for (const r of reqs) {
      expect(pickQuestion(r)).toMatch(/^Which of these/);
      expect(pickQuestion(r)).not.toMatch(/not sent/);
    }
  });
});
