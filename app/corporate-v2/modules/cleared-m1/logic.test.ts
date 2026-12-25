import { describe, expect, it } from "vitest";
import { MODULE_1 } from "@/app/ai-cleared/manifests/module1";
import { FLUENT_MODULE_2 } from "@/app/ai-fluent/manifests/module2";
import type { LearnScreen, SortPractise } from "@/app/ai-cleared/engine/types";
import { TOOL_LABEL, type Tool } from "@/app/ai-cleared/engine/types";
import { STEPS, TRAINING_LABEL, WHERE, WHERE_ICON, allTouched, isOn, isToolSwitches, leftToFlip, showPlan, sortHeading, sortTone, switchKind, switchTitle, trainingHiddenAtWork } from "./logic";
import { GENERIC_FIRM, fill } from "@/app/ai-cleared/engine/types";

const toggles = MODULE_1.learn.find((l) => l.kind === "toggles") as Extract<LearnScreen, { kind: "toggles" }>;
const sort = MODULE_1.tracks.general!.practise as SortPractise;

describe("cleared M1 toggles", () => {
  it("maps the manifest's three switches to the three tool controls, in order", () => {
    expect(toggles.toggles.map((g, i) => switchKind(g.label, i))).toEqual(["training", "temporary", "account"]);
  });

  it("claims Cleared M1's switches and no other module's", () => {
    expect(isToolSwitches(toggles.toggles)).toBe(true);
    const other = FLUENT_MODULE_2.learn.find((l) => l.kind === "toggles") as Extract<LearnScreen, { kind: "toggles" }> | undefined;
    expect(other).toBeDefined();
    expect(isToolSwitches(other!.toggles)).toBe(false);
  });

  it("names a place for every switch in every tool, in plain text", () => {
    for (const k of Object.keys(TOOL_LABEL) as Tool[]) {
      for (const s of ["training", "temporary", "account"] as const) {
        expect(WHERE[k][s]).toBeTruthy();
        expect(WHERE[k][s]).not.toMatch(/—/);
      }
    }
  });

  it("draws each control's own icon and gives steps back to it, in plain text", () => {
    expect(WHERE_ICON.claude.temporary.n).toBe("ghost");
    expect(WHERE_ICON.chatgpt.temporary).toEqual({ n: "hatGlasses" });
    expect(STEPS.chatgpt.temporary).toBe("Start a New chat, then press the hat and glasses icon, top right.");
    expect(WHERE_ICON.gemini.temporary).toEqual({ n: "dotPencil" });
    expect(STEPS.gemini.temporary).toMatch(/dotted circle with a pencil/);
    expect(WHERE_ICON.copilot.temporary).toEqual({ n: "chatDashed", dashed: true });
    expect(STEPS.claude.temporary).toBe("Start a New chat, then press the ghost icon, top right.");
    for (const k of Object.keys(TOOL_LABEL) as Tool[]) {
      for (const s of ["training", "temporary", "account"] as const) {
        expect(STEPS[k][s]).toMatch(/^[A-Z].*\.$/);
        expect(STEPS[k][s]).not.toMatch(/—/);
        expect(STEPS[k][s]).not.toMatch(/\b(free|trial|pilot)\b/i);
      }
      expect(STEPS[k].temporary).toMatch(/top right/);
    }
  });

  it("brings the control on screen before it glows", () => {
    expect(showPlan("claude", "training")).toEqual({ settings: "open", menu: false, tab: "tool" });
    expect(showPlan("gemini", "training")).toEqual({ settings: "closed", menu: false, tab: "history" });
    expect(showPlan("chatgpt", "temporary")).toEqual({ settings: "closed", menu: false, tab: "tool" });
    expect(showPlan("gemini", "account")).toEqual({ settings: "closed", menu: true, tab: "tool" });
  });

  it("reads each switch from the tool's state and gates on all three", () => {
    const w = { training: true, temporary: false, work: true };
    expect(isOn("training", w)).toBe(true);
    expect(isOn("temporary", w)).toBe(false);
    expect(isOn("account", w)).toBe(true);
    const kinds = ["training", "temporary", "account"] as const;
    expect(allTouched([...kinds], { training: true, temporary: true })).toBe(false);
    expect(allTouched([...kinds], { training: true, temporary: true, account: true })).toBe(true);
  });
});

describe("cleared M1 sort", () => {
  it("keeps the manifest's six windows and three bins", () => {
    expect(sort.items).toHaveLength(6);
    expect(sort.bins.map((b) => b.id)).toEqual(["consumer-free", "consumer-paid", "enterprise"]);
  });

  it("words the feedback as the live player does", () => {
    expect(sortHeading("enterprise", "enterprise")).toBe("Correct.");
    expect(sortHeading("consumer-paid", "consumer-free")).toBe("It is consumer, free.");
    expect(sortTone("enterprise", "enterprise")).toBe("ok");
    expect(sortTone("enterprise", "consumer-free")).toBe("warn");
  });
});

describe("cleared M1 toggles, UAT 12-24 rows 46, 48, 50 and 51", () => {
  it("counts the switches still to flip", () => {
    expect(leftToFlip(["training", "temporary", "account"], {})).toBe(3);
    expect(leftToFlip(["training", "temporary", "account"], { temporary: true })).toBe(2);
    expect(leftToFlip(["training", "temporary", "account"], { training: true, temporary: true, account: true })).toBe(0);
  });

  it("heads the training card with the switch's name in each tool", () => {
    expect(switchTitle("copilot", "training", toggles.toggles[0].label)).toBe("Training on conversation activity");
    expect(switchTitle("claude", "training", toggles.toggles[0].label)).toBe("Help improve Claude");
    expect(switchTitle("chatgpt", "training", toggles.toggles[0].label)).toBe("Improve the model for everyone");
    expect(switchTitle("claude", "temporary", "Temporary chat")).toBe("Temporary chat");
  });

  it("names the training switch as each tool's where-line does", () => {
    for (const tool of ["copilot", "claude"] as Tool[]) expect(WHERE[tool].training).toContain(TRAINING_LABEL[tool]);
    expect(STEPS.chatgpt.training).toContain(TRAINING_LABEL.chatgpt);
  });

  it("knows the work account hides the training switch, except in Gemini", () => {
    expect(trainingHiddenAtWork("chatgpt")).toBe(true);
    expect(trainingHiddenAtWork("copilot")).toBe(true);
    expect(trainingHiddenAtWork("claude")).toBe(true);
    expect(trainingHiddenAtWork("gemini")).toBe(false);
  });

  it("tells Copilot learners the new Copilot app does not train, and keeps the general words for others", () => {
    const g = toggles.toggles[0];
    const read = (s: string, tool: Tool) => fill(s, { firm: GENERIC_FIRM, tool });
    expect(read(g.on, "copilot")).toContain("new Copilot app, out since 18 August 2026, does not train");
    expect(read(g.off, "copilot")).toContain("The new Copilot app does not use your prompts to train");
    expect(read(g.on, "chatgpt")).toBe("On: what you type may be used to train the next version of the model. Anything a client told you is now part of a training set you cannot recall.");
    expect(read(g.off, "claude")).not.toContain("Copilot");
  });
});
