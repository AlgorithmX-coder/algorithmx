import { describe, expect, it } from "vitest";
import { courseHomeTool, FLUENT_TOOL_CHANGE, FLUENT_TOOL_PICKER } from "./toolGate";
import { pickTool } from "@/app/corporate-v2/player/toolChoice";

describe("AI Fluent first visit", () => {
  it("sends a learner with no saved tool to the question first", () => {
    expect(courseHomeTool(null, undefined)).toBeNull();
    expect(courseHomeTool(undefined, undefined)).toBeNull();
    expect(courseHomeTool("", undefined)).toBeNull();
    expect(courseHomeTool("not-a-tool", "also-not")).toBeNull();
    expect(FLUENT_TOOL_PICKER).toBe("/ai-fluent/tool");
  });

  it("lets a learner with a saved tool straight in, and shows that tool", () => {
    expect(courseHomeTool("chatgpt", undefined)).toBe("chatgpt");
    expect(courseHomeTool("gemini", undefined)).toBe("gemini");
  });

  it("the saved account value beats a tool carried in the address", () => {
    expect(courseHomeTool("gemini", "chatgpt")).toBe("gemini");
  });

  it("a failed save still lets them in on the tool they picked", () => {
    expect(courseHomeTool(null, "claude")).toBe("claude");
    expect(courseHomeTool(null, ["copilot", "gemini"])).toBe("copilot");
  });

  it("Change in the top right goes to the picker and comes back home", () => {
    const u = new URL(FLUENT_TOOL_CHANGE, "http://x");
    expect(u.pathname).toBe("/ai-fluent/tool");
    expect(u.searchParams.get("back")).toBe("/ai-fluent/course");
  });
});

describe("the account's tool beats an old browser pick", () => {
  it("prefers the account, then the browser's pick, then the firm's tool, then Copilot", () => {
    expect(pickTool("chatgpt", "claude", "gemini")).toBe("gemini");
    expect(pickTool("chatgpt", "claude", null)).toBe("chatgpt");
    expect(pickTool("chatgpt", "claude", undefined)).toBe("chatgpt");
    expect(pickTool(null, "claude", "nonsense")).toBe("claude");
    expect(pickTool(null, undefined, undefined)).toBe("copilot");
  });
});
