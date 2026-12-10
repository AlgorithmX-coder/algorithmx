import { describe, expect, it, vi } from "vitest";

/* Gemini loads its typeface through next/font, which only runs under Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
import { renderToStaticMarkup } from "react-dom/server";
import { ToolApp } from "./index";
import type { ToolTier } from "./types";
import { ATTACH_NOTE, CONNECT_NOTE, RETRY_NOTE, SHARE_NOTE, SIGN_OUT_NOTE, STOP_NOTE, UPGRADE_NOTE, VOICE_NOTE, opensText, recentText } from "./extras";
import { CLD_PREFS } from "./ClaudeExtras";
import { GPT_PREFS } from "./ChatGPTExtras";
import { COP_PREFS } from "./CopilotExtras";
import { GEM_PREFS } from "./GeminiExtras";

const TOOLS = ["copilot", "chatgpt", "claude", "gemini"] as const;
const TIERS: ToolTier[] = ["consumer-free", "consumer-paid", "enterprise"];

function draw(tool: (typeof TOOLS)[number], tier: ToolTier, extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    <ToolApp tool={tool} tier={tier} firmName="Marlow Fenwick LLP" learnerName="Hannah Cole" messages={[]} draft="" onDraftChange={() => undefined} onSend={() => undefined} canSend={false} {...extra} />,
  );
}

describe("every control works: the practice layer", () => {
  it("draws every tool, every tier, with its settings open", () => {
    for (const tool of TOOLS) {
      for (const tier of TIERS) {
        const html = draw(tool, tier, { settingsOpen: "data", onSettingsOpenChange: () => undefined });
        expect(html.length).toBeGreaterThan(500);
      }
    }
  });

  it("keeps the lesson's own controls where they were", () => {
    /* Learn 3 flips these three: the training switch, temporary chat, the account */
    expect(draw("claude", "consumer-free", { settingsOpen: "data" })).toContain('aria-label="Help improve Claude"');
    expect(draw("copilot", "consumer-free", { settingsOpen: "data" })).toContain('aria-label="Training on conversation activity"');
    expect(draw("chatgpt", "consumer-free", { settingsOpen: "data" })).toContain("Improve the model for everyone");
    expect(draw("claude", "consumer-free")).toContain('aria-label="Incognito chat"');
    expect(draw("chatgpt", "consumer-free")).toContain('aria-label="Turn on temporary chat"');
    expect(draw("copilot", "enterprise")).toContain('aria-label="Temporary chat"');
    expect(draw("gemini", "consumer-free", { temporary: false, onTemporaryChange: () => undefined })).toContain('aria-label="Temporary chat"');
  });

  it("starts Claude's location switch on, as the real app ships it, and makes it a working switch", () => {
    expect(CLD_PREFS.location).toBe(true);
    expect(draw("claude", "consumer-free", { settingsOpen: "data" })).toMatch(/role="switch" aria-checked="true" aria-label="Location metadata"/);
  });

  it("keeps a setting for every switch each settings page draws", () => {
    expect(Object.keys(CLD_PREFS)).toEqual(expect.arrayContaining(["location", "artifacts", "code", "search", "memory", "theme"]));
    expect(Object.keys(GPT_PREFS)).toEqual(expect.arrayContaining(["followups", "push", "custom", "memories", "history", "mfa"]));
    expect(Object.keys(COP_PREFS)).toEqual(expect.arrayContaining(["voiceTrain", "memory", "voice", "theme"]));
    expect(Object.keys(GEM_PREFS)).toEqual(expect.arrayContaining(["workspace", "youtube", "maps", "theme"]));
  });

  it("words every note in plain English, with no em dashes and no free, trial or pilot", () => {
    const notes = [ATTACH_NOTE, CONNECT_NOTE, RETRY_NOTE, SHARE_NOTE, SIGN_OUT_NOTE, STOP_NOTE, UPGRADE_NOTE, VOICE_NOTE, opensText("your projects"), recentText("Board summary")];
    for (const n of notes) {
      expect(n).not.toMatch(/—/);
      expect(n).not.toMatch(/\b(free|trial|pilot)\b/i);
      expect(n.endsWith(".")).toBe(true);
    }
  });
});
