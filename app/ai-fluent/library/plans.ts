import type { Tool } from "@/app/ai-cleared/engine/types";

/* The picker's "which version" question: personal or company, then the
 * plan. Kept as a short key on the enrolment (Enrolment.toolPlan):
 * "personal:plus", "company:unknown", or "unsure". Plan names are the
 * vendors' own, from the December 2026 research notes; "I do not know" is
 * always there. Data only, safe on the client. */

export type Scope = "personal" | "company";

export type Plan = { id: string; label: string; sub?: string };

export const PLANS: Record<Tool, Record<Scope, readonly Plan[]>> = {
  copilot: {
    personal: [
      { id: "free", label: "Free" },
      { id: "m365-personal", label: "Microsoft 365 Personal or Family" },
      { id: "m365-premium", label: "Microsoft 365 Premium" },
    ],
    /* The three work labels Microsoft shows under your name in Copilot
     * (research notes 02 and 03, confirmed by note 12, December 2026). */
    company: [
      { id: "chat-basic", label: "Copilot Chat (Basic)", sub: "No Copilot inside Word, Excel or PowerPoint" },
      { id: "m365-basic", label: "M365 Copilot (Basic)", sub: "Copilot in Word, Excel and PowerPoint, with limits" },
      { id: "m365-premium", label: "M365 Copilot (Premium)", sub: "The paid licence, with your mail, files and meetings" },
    ],
  },
  chatgpt: {
    personal: [
      { id: "free", label: "Free" },
      { id: "go", label: "Go" },
      { id: "plus", label: "Plus" },
      { id: "pro", label: "Pro" },
    ],
    company: [
      { id: "business", label: "Business" },
      { id: "enterprise", label: "Enterprise" },
      { id: "edu", label: "Edu" },
    ],
  },
  claude: {
    personal: [
      { id: "free", label: "Free" },
      { id: "pro", label: "Pro" },
      { id: "max", label: "Max" },
      { id: "ultra", label: "Ultra" },
    ],
    company: [
      { id: "team", label: "Team" },
      { id: "enterprise", label: "Enterprise" },
    ],
  },
  gemini: {
    personal: [
      { id: "free", label: "Free" },
      { id: "ai-plus", label: "Google AI Plus" },
      { id: "ai-pro", label: "Google AI Pro" },
      { id: "ai-ultra", label: "Google AI Ultra" },
    ],
    company: [{ id: "workspace", label: "Google Workspace, through work" }],
  },
};

export const UNKNOWN_PLAN = { id: "unknown", label: "I do not know" } as const;
export const UNSURE = "unsure";

/* The data rule, in the owner's words (BUILD-SPEC section 1). */
export const RULE_PERSONAL = "On a personal account, nothing from work goes in, ever. Paying for it yourself does not change this.";
export const RULE_COMPANY = "On an account your company gave you, work data can go in. Client secrets, health records, pay and bank details only if your company says so. Passwords never.";
/* Where a Copilot work user finds their label (research note 02). */
export const COPILOT_LABEL_HINT = "Sign in to Copilot with your work account: the label is under your name at the bottom of the page.";

export const HOW_TO_TELL = "Look for your company's name or a work label on the account. Still not sure: treat it as personal.";

export function planKey(scope: Scope, id: string): string {
  return `${scope}:${id}`;
}

/* Whether a saved key is one this tool offers. */
export function isPlanKey(tool: Tool, key: unknown): key is string {
  if (key === UNSURE) return true;
  if (typeof key !== "string") return false;
  const [scope, id] = key.split(":");
  if (scope !== "personal" && scope !== "company") return false;
  return id === UNKNOWN_PLAN.id || PLANS[tool][scope].some((p) => p.id === id);
}

/* "personal", "company" or null for not sure. Not sure is treated as personal. */
export function scopeOf(key: string | null | undefined): Scope | null {
  if (!key || key === UNSURE) return null;
  const s = key.split(":")[0];
  return s === "personal" || s === "company" ? s : null;
}
