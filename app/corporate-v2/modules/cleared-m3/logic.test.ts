import { describe, expect, it } from "vitest";
import { chooseForTool, fill, practisesOf, resolveTrack, DEFAULT_FIRM, TRACKS, type ReframePractise, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import { MODULE_3 } from "@/app/ai-cleared/manifests/module3";
import { factsIn, nextLabel, optionState, reframeTitle, reframeTone } from "./logic";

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
    expect(reframeTitle(r, r.answer)).toBe("Same result, no company data.");
    const restricted = r.options.findIndex((o) => o.leaks === "R");
    expect(reframeTone(r, restricted)).toBe("crit");
    expect(reframeTitle(r, restricted)).toBe("That puts {{class.R}} data in the prompt.");
    const confidential = r.options.findIndex((o) => o.leaks === "C");
    expect(reframeTone(r, confidential)).toBe("warn");
    const cv = practiseOf("general").requests[1];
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
  const modules = MODULE_LIST.map((m) => getModule(m.n)!);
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
      "Copilot at work or at home: one habit for both",
      "Copilot at work or ChatGPT at home: one habit for both",
      "Copilot at work or Gemini at home: one habit for both",
      "Copilot at work or Claude at home: one habit for both",
    ]);
  });

  it("names the learner's own tool in the Module 3 opening page", () => {
    const L = MODULE_3.learn[0];
    const read = (tool: Tool) => ("lead" in L && L.lead ? fill(L.lead, { firm: DEFAULT_FIRM, tool }) : "");
    expect(read("copilot")).toContain("a licensed Copilot at work or another tool on your own account");
    expect(read("chatgpt")).toContain("a licensed Copilot at work or ChatGPT on your own account");
    expect(read("gemini")).toContain("a licensed Copilot at work or Gemini on your own account");
    expect(read("claude")).toContain("a licensed Copilot at work or Claude on your own account");
  });

  it("writes Module 3 with no em dashes and none of the words the owner rules out", () => {
    const m3 = JSON.stringify(MODULE_3);
    expect(m3).not.toMatch(/—/);
    expect(m3).not.toMatch(/\b(free|trial|pilot)\b/i);
  });
});
