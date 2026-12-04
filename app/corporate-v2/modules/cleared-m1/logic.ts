import { TIER_LABEL, TOOL_LABEL, type SimTier, type Tool } from "@/app/ai-cleared/engine/types";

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

/* The learner's tool, read back from the player's own {{tool}} fill (the
 * Learn screen is handed `t`, not the tool). Copilot when unknown, as the
 * player itself defaults. */
export function toolFromLabel(label: string): Tool {
  const hit = (Object.keys(TOOL_LABEL) as Tool[]).find((k) => TOOL_LABEL[k] === label);
  return hit ?? "copilot";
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

/* ---------------- sort ---------------- */

/* The live player's feedback heading (ClearedPlayer.tsx line 1431). */
export function sortHeading(picked: SimTier, answer: SimTier): string {
  return picked === answer ? "Correct." : `It is ${TIER_LABEL[answer].toLowerCase()}.`;
}

export function sortTone(picked: SimTier, answer: SimTier): "ok" | "warn" {
  return picked === answer ? "ok" : "warn";
}
