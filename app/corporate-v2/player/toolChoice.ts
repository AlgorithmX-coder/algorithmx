import type { FirmView, Tool } from "@/app/ai-cleared/engine/types";

/* The learner's tool. Order of preference: the tool saved on the learner's
 * account (AI Fluent asks on the first visit and keeps it on the
 * Enrolment), else the picker's stored choice in this browser
 * (localStorage "cv2:tool"), else the firm-level default the live player
 * uses, else Copilot. A saved account value always beats an old browser
 * pick, so a learner sees the same tool on every computer. Plain
 * functions, so a server page can call defaultToolFor too. */

export const TOOL_KEY = "cv2:tool";
const VALID: readonly Tool[] = ["copilot", "chatgpt", "claude", "gemini"];

export function isTool(v: unknown): v is Tool {
  return typeof v === "string" && (VALID as readonly string[]).includes(v);
}

export function pickTool(stored: string | null | undefined, firmTool: Tool | undefined, account?: string | null): Tool {
  if (isTool(account)) return account;
  if (isTool(stored)) return stored;
  if (firmTool) return firmTool;
  return "copilot";
}

/* Copied from app/lib/aiCleared.ts line 113 (defaultToolFor), which cannot
 * be imported into a client file because that module reaches Prisma.
 * Which simulator the firm's approved list points at; Copilot when
 * nothing matches. */
export function defaultToolFor(firm: FirmView): Tool {
  const joined = firm.approvedTools.join(" ").toLowerCase();
  if (joined.includes("chatgpt")) return "chatgpt";
  if (joined.includes("gemini")) return "gemini";
  if (joined.includes("claude")) return "claude";
  return "copilot";
}

export function readStoredTool(): string | null {
  try {
    return window.localStorage.getItem(TOOL_KEY);
  } catch {
    /* storage blocked: fall through to the firm's tool */
    return null;
  }
}
