import { prisma } from "@/app/lib/prisma";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { isTool } from "@/app/corporate-v2/player/toolChoice";

/* The AI tool a learner practises on, kept on their record so it follows
 * them across devices (owner 2026-12-09: ask which tool they use when they
 * first open the course). Null until they have picked. Server only. */
export async function getAiTool(userId: string): Promise<Tool | null> {
  const row = await prisma.userPreference.findUnique({ where: { userId }, select: { aiTool: true } });
  return isTool(row?.aiTool) ? row.aiTool : null;
}

export async function setAiTool(userId: string, tool: Tool): Promise<void> {
  await prisma.userPreference.upsert({
    where: { userId },
    create: { userId, aiTool: tool },
    update: { aiTool: tool },
  });
}
