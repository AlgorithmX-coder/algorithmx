import { prisma } from "@/app/lib/prisma";
import { isIndividualLearnersOrg } from "@/app/lib/cyberSecured";
import { aiRulesPanelFor, EMPTY_AI_RULES, hasAiRules, type AiRulesPanel, type FirmAiRulesInput } from "@/app/lib/firmAiRules";

/* Reads and writes for a firm's own AI rules (firmAiRules.ts). Server
 * only: this file reaches Prisma. */

/* The firm's saved rules, or the three empty boxes. */
export async function getFirmAiRules(orgId: string): Promise<FirmAiRulesInput> {
  const row = await prisma.firmAiRules.findUnique({ where: { orgId }, select: { approved: true, notAllowed: true, askWho: true } });
  return row ?? { ...EMPTY_AI_RULES };
}

/* Save the firm's rules. Three empty boxes clear them, so every module
 * goes back to the generic rule. `orgId` always comes from the caller's
 * admin context, never from what the page sent. */
export async function saveFirmAiRules(orgId: string, rules: FirmAiRulesInput, updatedById: string | null) {
  if (!hasAiRules(rules)) {
    await prisma.firmAiRules.deleteMany({ where: { orgId } });
    return;
  }
  const data = { approved: rules.approved, notAllowed: rules.notAllowed, askWho: rules.askWho, updatedById };
  await prisma.firmAiRules.upsert({ where: { orgId }, update: data, create: { orgId, ...data } });
}

/* What one learner's rules panel shows, from the organisation their
 * enrolment sits under. */
export async function aiRulesPanelForOrg(org: { id: string; slug: string } | null | undefined): Promise<AiRulesPanel> {
  if (!org || isIndividualLearnersOrg(org)) return aiRulesPanelFor(null, null);
  const rules = await prisma.firmAiRules.findUnique({ where: { orgId: org.id }, select: { approved: true, notAllowed: true, askWho: true } });
  return aiRulesPanelFor(org, rules);
}
