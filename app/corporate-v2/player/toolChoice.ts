import type { FirmView, Tool } from "@/app/ai-cleared/engine/types";

/* The learner's tool, phase 1 (rollout design section 6): the picker's
 * stored choice (localStorage "cv2:tool"), else the firm-level default the
 * live player uses, else Copilot. Storing the choice on the learner's
 * record is a separate change with its own migration. Plain functions, so
 * a server page can call defaultToolFor too. */

export const TOOL_KEY = "cv2:tool";
const VALID: readonly Tool[] = ["copilot", "chatgpt", "claude", "gemini"];

export function isTool(v: unknown): v is Tool {
  return typeof v === "string" && (VALID as readonly string[]).includes(v);
}

export function pickTool(stored: string | null | undefined, firmTool: Tool | undefined): Tool {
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
