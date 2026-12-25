import { TIER_LABEL, type SimTier, type Tool } from "@/app/ai-cleared/engine/types";

/* AI Cleared Module 1 on the v2 player: the plain logic behind the
 * toggles Learn screen and the sort practice, kept out of the components
 * so it can be tested. */

/* ---------------- toggles ---------------- */

/* Which real control a manifest switch is. The manifest names them in
 * general words; each maps to one control every tool has. */
export type SwitchKind = "training" | "temporary" | "account";
const ORDER: SwitchKind[] = ["training", "temporary", "account"];

export function switchKind(label: string, i: number): SwitchKind {
  const l = label.toLowerCase();
  if (/improve|train/.test(l)) return "training";
  if (/temporary|incognito/.test(l)) return "temporary";
  if (/work account|signed in/.test(l)) return "account";
  return ORDER[i] ?? "training";
}

/* Strict: the label names one of the three controls, or nothing. */
function strictKind(label: string): SwitchKind | null {
  const l = label.toLowerCase();
  if (/improve the model|training/.test(l)) return "training";
  if (/temporary chat/.test(l)) return "temporary";
  if (/work account/.test(l)) return "account";
  return null;
}

/* The `toggles` kind is shared by Fluent M2 and M5 and Cyber Awareness
 * M2, M7 and M8, whose switches are not tool settings. This screen is for
 * the one whose switches are exactly the three tool controls. */
export function isToolSwitches(toggles: { label: string }[]): boolean {
  const kinds = toggles.map((g) => strictKind(g.label));
  return kinds.length === 3 && ORDER.every((k) => kinds.includes(k));
}

/* Where each switch is in each tool, in the tool's own words. Setting
 * names are the ones each tool file verified against the vendor's help
 * pages on 2026-12-04 (see the comments at the top of tools/*Extras.tsx);
 * "top right" and "bottom left" are plain directions. */
export const WHERE: Record<Tool, Record<SwitchKind, string>> = {
  copilot: {
    training: "Settings › Privacy › Training on conversation activity",
    temporary: "Temporary chat button, top right",
    account: "Your account, bottom left",
  },
  chatgpt: {
    training: "Settings › Data controls",
    temporary: "Temporary chat button, top right",
    account: "Your account, bottom left",
  },
  claude: {
    training: "Settings › Privacy › Help improve Claude",
    temporary: "Incognito chat button, top right",
    account: "Your account, bottom left",
  },
  gemini: {
    training: "Settings & help › Gemini History › Chat content including text & attachments",
    temporary: "Temporary chat button, top right",
    account: "Your Google Account picture, top right",
  },
};

/* Owner 2026-12-10: "make it a little bit easier where you show a little
 * symbol of it ... or you give directions to how to get back to it." The
 * icon each where-line draws inline: the control's own icon as the tool
 * draws it (tools/drawn.tsx names). Temporary chat is the one with a
 * picture of its own: Claude's ghost, ChatGPT's hat and glasses (it
 * replaced the dashed speech bubble in 2026, UAT 12-14), the dashed
 * speech bubble in the other two. */
export type WhereIcon = { n: "settings" | "ghost" | "hatGlasses" | "dotPencil" | "chatDashed" | "user"; dashed?: boolean };
const BUBBLE: WhereIcon = { n: "chatDashed", dashed: true };
export const WHERE_ICON: Record<Tool, Record<SwitchKind, WhereIcon>> = {
  copilot: { training: { n: "settings" }, temporary: BUBBLE, account: { n: "user" } },
  chatgpt: { training: { n: "settings" }, temporary: { n: "hatGlasses" }, account: { n: "user" } },
  claude: { training: { n: "settings" }, temporary: { n: "ghost" }, account: { n: "user" } },
  gemini: { training: { n: "settings" }, temporary: { n: "dotPencil" }, account: { n: "user" } },
};

/* How to get back to each control from anywhere in the tool: short steps
 * in the order the learner presses things, as in the real app. */
export const STEPS: Record<Tool, Record<SwitchKind, string>> = {
  copilot: {
    training: "Press the cog next to your name, bottom left, then Privacy.",
    temporary: "Start a New chat, then press the dashed speech bubble, top right.",
    account: "Press your name, bottom left, then pick the work account.",
  },
  chatgpt: {
    training: "Press your name, bottom left, then Settings, Data controls, and Improve the model for everyone.",
    temporary: "Start a New chat, then press the hat and glasses icon, top right.",
    account: "Press your name, bottom left, then pick the work account.",
  },
  claude: {
    training: "Press your name, bottom left, then Settings, then Privacy.",
    temporary: "Start a New chat, then press the ghost icon, top right.",
    account: "Press your name, bottom left, then pick the work account.",
  },
  gemini: {
    training: "Press Settings & help, bottom left, then Gemini History. It opens in its own tab.",
    temporary: "Start a New chat, then press the dotted circle with a pencil, top right.",
    account: "Press your picture, top right, then pick the work account.",
  },
};

/* What "Show me" does before the glow, so the control is on screen: the
 * settings page or menu that would hide it is closed, the one that holds
 * it is opened, and Gemini's right browser tab is brought to the front. */
export type ShowPlan = { settings: "open" | "closed"; menu: boolean; tab: "tool" | "history" };
export function showPlan(tool: Tool, k: SwitchKind): ShowPlan {
  if (k === "training") return tool === "gemini" ? { settings: "closed", menu: false, tab: "history" } : { settings: "open", menu: false, tab: "tool" };
  if (k === "account") return { settings: "closed", menu: true, tab: "tool" };
  return { settings: "closed", menu: false, tab: "tool" };
}

/* The state of the three real controls, as the coach reads them. */
export type ToggleWorld = { training: boolean; temporary: boolean; work: boolean };

export function isOn(kind: SwitchKind, w: ToggleWorld): boolean {
  return kind === "training" ? w.training : kind === "temporary" ? w.temporary : w.work;
}

/* Every switch the screen lists has been flipped at least once (the live
 * player's "Flip each switch once"). */
export function allTouched(kinds: SwitchKind[], touched: Partial<Record<SwitchKind, true>>): boolean {
  return kinds.every((k) => touched[k]);
}

/* How many switches are still to flip, for the hint at the top. */
export function leftToFlip(kinds: SwitchKind[], touched: Partial<Record<SwitchKind, true>>): number {
  return kinds.filter((k) => !touched[k]).length;
}

/* UAT 12-24 rows 50 and 51: the training card is headed with the
 * switch's name in the learner's tool, as the tool's settings show it. */
export const TRAINING_LABEL: Record<Tool, string> = {
  copilot: "Training on conversation activity",
  chatgpt: "Improve the model for everyone",
  claude: "Help improve Claude",
  gemini: "Help train generative AI models",
};

export function switchTitle(tool: Tool, kind: SwitchKind, label: string): string {
  return kind === "training" ? TRAINING_LABEL[tool] : label;
}

/* On a work account ChatGPT, Copilot and Claude have no training switch
 * (the company's contract covers it); Gemini keeps its switch on the
 * Gemini History page on every account. UAT 12-24 row 48: a learner who
 * switches to work first is told to go back to the personal account. */
export function trainingHiddenAtWork(tool: Tool): boolean {
  return tool !== "gemini";
}

/* ---------------- sort ---------------- */

/* The live player's feedback heading (ClearedPlayer.tsx line 1431). */
export function sortHeading(picked: SimTier, answer: SimTier): string {
  return picked === answer ? "Correct." : `It is ${TIER_LABEL[answer].toLowerCase()}.`;
}

export function sortTone(picked: SimTier, answer: SimTier): "ok" | "warn" {
  return picked === answer ? "ok" : "warn";
}
