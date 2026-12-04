import { TOOL_LABEL, type Tool } from "@/app/ai-cleared/engine/types";

/* Which tool a Learn screen shows. The rollout design draws Learn on the
 * learner's own tool (as Practise and the paste test do); the player
 * already fills "{{tool}}" with it, so read it back from `t`. Falls back to
 * the manifest's sim tool. */
export function learnerToolFrom(t: (s: string) => string, fallback: Tool): Tool {
  const label = t("{{tool}}");
  const hit = (Object.keys(TOOL_LABEL) as Tool[]).find((k) => TOOL_LABEL[k] === label);
  return hit ?? fallback;
}

/* Learn props carry no learner name (learn/Learn.tsx). The tools' account
 * rows need one; this neutral name stands in until the player passes it. */
export const LEARN_NAME_FALLBACK = "You";
