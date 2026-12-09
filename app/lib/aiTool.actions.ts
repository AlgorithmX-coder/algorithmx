"use server";

import { auth } from "@/app/lib/auth";
import { isTool } from "@/app/corporate-v2/player/toolChoice";
import { setAiTool } from "./aiTool";

/* The tool picker's save: the signed-in learner's AI tool, on their
 * record. Anything that is not one of the four tools is refused. */
export async function saveAiTool(tool: string): Promise<{ ok: boolean }> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId || !isTool(tool)) return { ok: false };
  await setAiTool(userId, tool);
  return { ok: true };
}
