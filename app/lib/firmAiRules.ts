/* A firm's own AI rules (owner, 2026-12-10): "the admin person who gets
 * the licence will set up what the rules are ... and then that will be
 * shown in everyone's". Three plain boxes on the Cyber Secured team page,
 * all optional, shown in the rules panel of every module on AI Cleared,
 * AI Fluent and Cyber Awareness. Nothing else in the course reads them:
 * the lessons stay generic ({{firm.*}} fills do not change), and the
 * firm's name is never shown.
 *
 * Client safe: no Prisma here. The reads and writes are in
 * firmAiRulesStore.ts. */

import { GENERIC_CONTACT } from "@/app/ai-cleared/engine/types";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";

export interface FirmAiRulesInput {
  /* One tool per line, as the admin typed them. */
  approved: string;
  notAllowed: string;
  /* A name or a role, one line. */
  askWho: string;
}

export const EMPTY_AI_RULES: FirmAiRulesInput = { approved: "", notAllowed: "", askWho: "" };

/* Caps, in characters and lines. Short enough to read in a side panel. */
export const AI_RULES_LIMITS = { list: 400, lines: 8, askWho: 120 } as const;

/* Line breaks to \n, control characters out, every line trimmed, blank
 * lines dropped. */
function cleanList(s: string): string[] {
  return s
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ")
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

function cleanLine(s: string): string {
  return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

export type ParsedAiRules = { ok: true; value: FirmAiRulesInput } | { ok: false; error: string };

/* Check what the team page sent. Each box is optional; a missing box is
 * empty. Anything that is not text, or is over the caps, is refused with
 * a sentence the admin can act on. */
export function parseAiRules(body: unknown): ParsedAiRules {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Something went wrong. Reload the page and try again." };
  const b = body as Record<string, unknown>;
  const text = (k: keyof FirmAiRulesInput): string | null => {
    const v = b[k];
    if (v === undefined || v === null) return "";
    return typeof v === "string" ? v : null;
  };
  const approvedRaw = text("approved");
  const notAllowedRaw = text("notAllowed");
  const askRaw = text("askWho");
  if (approvedRaw === null || notAllowedRaw === null || askRaw === null) return { ok: false, error: "Each box takes plain text." };

  const approved = cleanList(approvedRaw);
  const notAllowed = cleanList(notAllowedRaw);
  const askWho = cleanLine(askRaw);
  for (const [label, list] of [["Approved tools", approved], ["Not allowed", notAllowed]] as const) {
    if (list.length > AI_RULES_LIMITS.lines) return { ok: false, error: `${label} holds up to ${AI_RULES_LIMITS.lines} lines.` };
    if (list.join("\n").length > AI_RULES_LIMITS.list) return { ok: false, error: `${label} holds up to ${AI_RULES_LIMITS.list} characters.` };
  }
  if (askWho.length > AI_RULES_LIMITS.askWho) return { ok: false, error: `Who to ask holds up to ${AI_RULES_LIMITS.askWho} characters.` };
  return { ok: true, value: { approved: approved.join("\n"), notAllowed: notAllowed.join("\n"), askWho } };
}

export function hasAiRules(r: FirmAiRulesInput | null | undefined): boolean {
  return !!r && !!(r.approved.trim() || r.notAllowed.trim() || r.askWho.trim());
}

/* What the rules panel in a module shows. `firm` when the learner's
 * organisation is a firm whose admin has saved rules; `generic` for a firm
 * without rules and for anyone who bought a course for themselves. */
export type AiRulesPanel =
  | { kind: "firm"; approved: string[]; notAllowed: string[]; askWho: string }
  | { kind: "generic" };

export const GENERIC_AI_RULES_PANEL: AiRulesPanel = { kind: "generic" };

export function aiRulesPanelFor(org: { slug: string } | null | undefined, rules: FirmAiRulesInput | null | undefined): AiRulesPanel {
  if (!org || isIndividualLearnersOrg(org) || !rules || !hasAiRules(rules)) return GENERIC_AI_RULES_PANEL;
  return {
    kind: "firm",
    approved: cleanList(rules.approved),
    notAllowed: cleanList(rules.notAllowed),
    askWho: cleanLine(rules.askWho) || GENERIC_CONTACT,
  };
}

/* The panel's words, shared by the player and the tests. */
export const AI_RULES_COPY = {
  firmTitle: "Your company's AI rules",
  genericTitle: "The AI rule",
  generic: [
    "Your personal account, even a paid one: nothing from work, ever.",
    "The account your company gave you: work data can go in.",
    "Client secrets, health records, pay and bank details only if your company says so. Passwords never.",
    `Not sure which? Treat it as personal, and ask ${GENERIC_CONTACT}.`,
  ],
  approved: "Approved",
  notAllowed: "Not allowed",
  ask: "Ask",
} as const;
