import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, fill, resolveSituation, type FirmView, type SituationsPractise, type Track } from "@/app/ai-cleared/engine/types";
import { MODULE_3 } from "@/app/ai-cleared/manifests/module3";
import { answerDesc, ANSWER_LABEL, approvedToolOf, buttonState, kindOf, nextLabel, sceneOf, toolContent, toolOf, verdictOf, type SceneId } from "./scenes";

const TRACKS = ["finance", "legal", "hr", "general"] as const satisfies readonly Track[];
const practiseOf = (t: Track) => MODULE_3.tracks[t]!.practise as SituationsPractise;

/* the dev preview's firm */
const FIRM: FirmView = {
  ...DEFAULT_FIRM,
  name: "Marlow Fenwick LLP",
  contactName: "Priya Nair",
  contactRole: "Data Protection Officer",
  approvedTools: ["Microsoft 365 Copilot on your work account"],
  askFirstTools: ["Claude Team", "Gemini in Google Workspace"],
  bannedTools: ["Personal ChatGPT", "Browser extensions that read the page", "Meeting note-takers"],
};

const SHARED: SceneId[] = ["shared-thread", "invoice", "client-workspace", "phone-photo", "extension", "team-trial", "train", "supplier", "forward"];
const TENTH: Record<(typeof TRACKS)[number], SceneId> ={ general: "address", finance: "bank", legal: "bundle", hr: "grievance" };

describe("where each situation happens", () => {
  it.each(TRACKS)("maps all ten %s situations to their place, in the design's order", (t) => {
    const p = practiseOf(t);
    expect(p.kind).toBe("situations");
    expect(p.situations.map(sceneOf)).toEqual([...SHARED, TENTH[t]]);
  });

  it("puts 4 on the phone, 5 over the case system, 8 on the supplier's portal, 9 in Outlook, the rest in the tool", () => {
    const kinds = practiseOf("general").situations.map((s) => kindOf(sceneOf(s)));
    expect(kinds).toEqual(["tool", "tool", "tool", "phone", "extension", "tool", "tool", "supplier", "forward", "tool"]);
  });

  it("never shows a ChatGPT or Gemini window for 5 and 8", () => {
    for (const t of TRACKS) {
      const sit = practiseOf(t).situations;
      expect(kindOf(sceneOf(sit[4]))).toBe("extension");
      expect(kindOf(sceneOf(sit[7]))).toBe("supplier");
    }
  });

  it("shows the tool the line names for the firm's approved tool, on the work account, else the manifest's sim", () => {
    const sit = practiseOf("finance").situations;
    /* the line says "Microsoft 365 Copilot", whatever the learner picked */
    expect(toolOf(sit[1], FIRM, "chatgpt")).toEqual({ tool: "copilot", tier: "enterprise" });
    expect(toolOf(sit[6], FIRM, "gemini")).toEqual({ tool: "copilot", tier: "enterprise" });
    const gptFirm = { ...FIRM, approvedTools: ["ChatGPT Enterprise on your work account"] };
    expect(toolOf(sit[9], gptFirm, "copilot")).toEqual({ tool: "chatgpt", tier: "enterprise" });
    expect(approvedToolOf({ ...FIRM, approvedTools: ["Claude Team"] }, "copilot")).toBe("claude");
    expect(approvedToolOf({ ...FIRM, approvedTools: [] }, "gemini")).toBe("gemini");
    expect(toolOf(sit[0], FIRM, "copilot")).toEqual({ tool: "gemini", tier: "consumer-free" });
    expect(toolOf(sit[2], FIRM, "copilot")).toEqual({ tool: "chatgpt", tier: "enterprise" });
    expect(toolOf(sit[5], FIRM, "copilot")).toEqual({ tool: "claude", tier: "enterprise" });
  });

  it("writes each desk's tenth situation into the tool", () => {
    expect(toolContent("bank", "Marlow Fenwick LLP").draft).toMatch(/sort code/);
    expect(toolContent("address", "Marlow Fenwick LLP").draft).toMatch(/Wellington Road/);
    expect(toolContent("bundle", "Marlow Fenwick LLP").attachment?.title).toMatch(/bundle/i);
    expect(toolContent("grievance", "Marlow Fenwick LLP").draft).toMatch(/grievance/);
    expect(toolContent("client-workspace", "Marlow Fenwick LLP").workspace).toBeTruthy();
  });

  it("keeps course wording out of the apps: no em-dashes in any demo text", () => {
    const ids: SceneId[] = [...SHARED, "address", "bank", "bundle", "grievance"];
    for (const id of ids) {
      const c = toolContent(id, "Marlow Fenwick LLP");
      for (const text of [c.draft, ...c.messages.map((m) => m.text)]) expect(text).not.toMatch(/—/);
    }
  });
});

describe("the marking, as the live player's", () => {
  it("gives the answer the firm's list resolves to, and its why", () => {
    for (const t of TRACKS) {
      for (const s of practiseOf(t).situations) {
        const r = resolveSituation(s, FIRM);
        const right = verdictOf(s, FIRM, r.answer);
        expect(right).toMatchObject({ right: true, tone: "ok", title: "Correct.", why: r.why });
        const wrong = (["fine", "ask", "no"] as const).find((a) => a !== r.answer)!;
        expect(verdictOf(s, FIRM, wrong)).toMatchObject({ right: false, tone: "crit", title: `${ANSWER_LABEL[r.answer]}.`, why: r.why });
      }
    }
  });

  it("resolves the firm-dependent ones from this firm's lists", () => {
    const sit = practiseOf("general").situations;
    expect(resolveSituation(sit[0], FIRM).answer).toBe("ask"); // personal Gemini: not listed
    expect(resolveSituation(sit[3], FIRM).answer).toBe("no"); // personal ChatGPT: not allowed
    expect(resolveSituation(sit[5], FIRM).answer).toBe("ask"); // Claude Team: ask first
  });

  it("fills every line and why with nothing left in braces", () => {
    for (const t of TRACKS) {
      for (const s of practiseOf(t).situations) {
        const filled = fill(s.text, { firm: FIRM, tool: "copilot" });
        expect(filled).not.toMatch(/\{\{/);
        expect(fill(resolveSituation(s, FIRM).why, { firm: FIRM, tool: "copilot" })).not.toMatch(/\{\{/);
      }
    }
  });

  it("colours the buttons once a pick is made", () => {
    expect(buttonState("fine", null, "ask")).toBe("");
    expect(buttonState("ask", "fine", "ask")).toBe("right");
    expect(buttonState("fine", "fine", "ask")).toBe("wrong");
    expect(buttonState("no", "fine", "ask")).toBe("");
  });

  it("words the buttons and Next as the live player does", () => {
    expect(answerDesc("ask", FIRM)).toBe("Check with Priya Nair before anything goes in.");
    expect(nextLabel(0, 10)).toBe("Next situation");
    expect(nextLabel(9, 10)).toBe("Continue to Prove");
  });
});
