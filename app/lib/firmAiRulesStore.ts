import { prisma } from "@/app/lib/prisma";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { aiRulesPanelFor, EMPTY_AI_RULES, type AiRulesPanel, type FirmContactInput } from "@/app/lib/firmAiRules";

/* Reads and writes for who a firm's people should ask about AI
 * (firmAiRules.ts). Server only: this file reaches Prisma. Only askWho is
 * read or written; any tool lists a firm saved before 2026-12-15 stay in
 * the row untouched. */

/* The firm's saved contact, or an empty box. */
export async function getFirmAiRules(orgId: string): Promise<FirmContactInput> {
  const row = await prisma.firmAiRules.findUnique({ where: { orgId }, select: { askWho: true } });
  return row ? { askWho: row.askWho } : { ...EMPTY_AI_RULES };
}

/* Save who to ask. An empty box clears the contact, so every module goes
 * back to "your manager or IT team"; the row itself is kept. `orgId`
 * always comes from the caller's admin context, never from what the page
 * sent. */
export async function saveFirmAiRules(orgId: string, value: FirmContactInput, updatedById: string | null) {
  if (!value.askWho) {
    await prisma.firmAiRules.updateMany({ where: { orgId }, data: { askWho: "", updatedById } });
    return;
  }
  const data = { askWho: value.askWho, updatedById };
  await prisma.firmAiRules.upsert({ where: { orgId }, update: data, create: { orgId, ...data } });
}

/* What one learner's rules panel shows, from the organisation their
 * enrolment sits under. */
export async function aiRulesPanelForOrg(org: { id: string; slug: string } | null | undefined): Promise<AiRulesPanel> {
  if (!org || isIndividualLearnersOrg(org)) return aiRulesPanelFor(null, null);
  const rules = await prisma.firmAiRules.findUnique({ where: { orgId: org.id }, select: { askWho: true } });
  return aiRulesPanelFor(org, rules);
}
