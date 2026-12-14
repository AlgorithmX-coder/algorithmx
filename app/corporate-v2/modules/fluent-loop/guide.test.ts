import { describe, expect, it } from "vitest";
import { TOOLS } from "@/app/ai-cleared/engine/types";
import { newChatLine, turnGuide } from "./logic";

/* The Do-this checklist for a loop turn (UAT 12-14 points 17 and 23). */

const fill = (s: string) => s.replace(/\{\{tool\}\}/g, "ChatGPT");
const base = { id: "4:0:1", tool: "chatgpt" as const, inApp: false, fill };

describe("turnGuide", () => {
  it("fills the turn's steps, shape and hint", () => {
    const g = turnGuide({ steps: ["Point {{tool}} at it.", "Send."], shape: "Ask [what].", hint: "Most people miss it." }, { ...base, turn: 0, followUp: true, hasNewChat: true });
    expect(g).toEqual({ id: "4:0:1", steps: ["Point ChatGPT at it.", "Send."], shape: "Ask [what].", hint: "Most people miss it." });
  });

  it("puts the new-chat step first only on a later send of a fresh-chat practice with a real New chat", () => {
    const t = { steps: ["Write the whole prompt again."] };
    expect(turnGuide(t, { ...base, turn: 1, followUp: false, hasNewChat: true })!.steps).toEqual([newChatLine("chatgpt", false), "Write the whole prompt again."]);
    /* the first send, a kept conversation, or a surface that opens the fresh chat itself */
    expect(turnGuide(t, { ...base, turn: 0, followUp: false, hasNewChat: true })!.steps).toEqual(["Write the whole prompt again."]);
    expect(turnGuide(t, { ...base, turn: 1, followUp: true, hasNewChat: true })!.steps).toEqual(["Write the whole prompt again."]);
    expect(turnGuide(t, { ...base, turn: 1, followUp: false, hasNewChat: false })!.steps).toEqual(["Write the whole prompt again."]);
  });

  it("is null for a turn with nothing to show (AI Cleared and older turns keep the plain box)", () => {
    expect(turnGuide({}, { ...base, turn: 0, followUp: true, hasNewChat: true })).toBeNull();
  });
});

describe("newChatLine", () => {
  it("names each tool's real control", () => {
    expect(newChatLine("claude", false)).toBe("Start a new chat first: click New (the + at the top left).");
    expect(newChatLine("copilot", false)).toContain("click New chat (the + at the top left)");
    expect(newChatLine("chatgpt", false)).toContain("click New chat (the pencil at the top left)");
    expect(newChatLine("gemini", false)).toContain("click New chat (the pencil at the top left)");
    expect(newChatLine("copilot", true)).toContain("Copilot pane");
    for (const t of TOOLS) expect(newChatLine(t, false)).toMatch(/^Start a new chat first: click New/);
  });
});
