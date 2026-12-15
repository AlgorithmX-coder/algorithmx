/* Who a firm's people should ask about AI (owner, 2026-12-10, narrowed
 * 2026-12-15). One optional line on the Cyber Secured team page. Every
 * module on AI Cleared, AI Fluent and Cyber Awareness shows the one
 * standard AI rule in its rules panel; a saved name replaces "your manager
 * or IT team" in its last line. Nothing else in the course reads it, and
 * the firm's name is never shown.
 *
 * The team page used to take approved and not-allowed tool lists too. We
 * no longer collect them (owner, 2026-12-15): the page does not show them,
 * the save route does not accept them, and the panel does not read them.
 * Lists a firm saved before then stay in the database untouched.
 *
 * Client safe: no Prisma here. The reads and writes are in
 * firmAiRulesStore.ts. */

import { GENERIC_CONTACT } from "@/app/ai-cleared/engine/types";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";

/* A FirmAiRules row as stored. Only askWho is read or written now. */
export interface FirmAiRulesInput {
  approved: string;
  notAllowed: string;
  /* A name or a role, one line. */
  askWho: string;
}

/* What the team page may save. */
export interface FirmContactInput {
  askWho: string;
}

export const EMPTY_AI_RULES: FirmContactInput = { askWho: "" };

/* Short enough to read in a side panel. */
export const AI_RULES_LIMITS = { askWho: 120 } as const;

function cleanLine(s: string): string {
  return s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
}

export type ParsedAiRules = { ok: true; value: FirmContactInput } | { ok: false; error: string };

/* Check what the team page sent. Who to ask is optional; a missing box is
 * empty. Tool lists are refused, so nothing can write them. Anything that
 * is not text, or is over the cap, is refused with a sentence the admin
 * can act on. */
export function parseAiRules(body: unknown): ParsedAiRules {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "Something went wrong. Reload the page and try again." };
  const b = body as Record<string, unknown>;
  const listed = (k: string) => b[k] !== undefined && b[k] !== null && !(typeof b[k] === "string" && !(b[k] as string).trim());
  if (listed("approved") || listed("notAllowed")) return { ok: false, error: "Only who to ask can be saved here. Reload the page and try again." };
  const v = b.askWho;
  if (v !== undefined && v !== null && typeof v !== "string") return { ok: false, error: "Who to ask takes plain text." };
  const askWho = cleanLine(typeof v === "string" ? v : "");
  if (askWho.length > AI_RULES_LIMITS.askWho) return { ok: false, error: `Who to ask holds up to ${AI_RULES_LIMITS.askWho} characters.` };
  return { ok: true, value: { askWho } };
}

/* What the rules panel in a module shows: always the standard rule, with
 * the firm's own contact when its admin named one, otherwise the generic
 * one. Individuals always get the generic contact. */
export type AiRulesPanel = { askWho: string };

export const GENERIC_AI_RULES_PANEL: AiRulesPanel = { askWho: GENERIC_CONTACT };

export function aiRulesPanelFor(org: { slug: string } | null | undefined, rules: Pick<FirmAiRulesInput, "askWho"> | null | undefined): AiRulesPanel {
  if (!org || isIndividualLearnersOrg(org) || !rules) return GENERIC_AI_RULES_PANEL;
  return { askWho: cleanLine(rules.askWho) || GENERIC_CONTACT };
}

/* The standard rule, with who to ask in its last line. */
export function aiRuleLines(askWho: string = GENERIC_CONTACT): string[] {
  return [
    "Your personal account, even a paid one: nothing from work, ever.",
    "The account your company gave you: work data can go in.",
    "Client secrets, health records, pay and bank details only if your company says so. Passwords never.",
    `Not sure which? Treat it as personal, and ask ${askWho}.`,
  ];
}

/* The panel's words, shared by the player and the tests. */
export const AI_RULES_COPY = {
  genericTitle: "The AI rule",
  generic: aiRuleLines(),
} as const;
