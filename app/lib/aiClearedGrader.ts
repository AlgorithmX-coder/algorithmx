import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropicClient, apiKeyStatus, safeErrorMessage } from "@/app/lib/anthropicClient";
import { z } from "zod";
import { getModule } from "@/app/ai-cleared/manifests";
import { classCounts, isCleanFor, localRewrite, realDataCheck, ruleFindings, verdictOf } from "@/app/ai-cleared/engine/rules";
import { CLASS_DEFAULT_NAME, PRACTICE_FIRM_NAME, TOOL_LABEL, resolveTrack, type Account, type DataClass, type Tool, type Track, type Verdict } from "@/app/ai-cleared/engine/types";
import { GRADER_RULES } from "@/app/ai-cleared/engine/voices";
import { COACH, WHY } from "@/app/ai-cleared/engine/grading";

/* The sandbox grader, shared by the API route and the eval script. Rules
 * first (instant, deterministic), then Claude for the why lines, the
 * rewrite and one sentence of coaching, as structured output. Never
 * touches the database. */

export interface GradeInput {
  prompt: string;
  module: number;
  track: Track;
  tool: Tool;
  /* Which account the learner is typing into. Both live practices run in
     the company's account, so that is the default. */
  account?: Account;
  /* Accepted, not read (owner, 2026-12-09): see gradeBrief. */
  classNames?: Partial<Record<DataClass, string>>;
  firmName?: string;
}

export interface GradeFinding {
  text: string;
  cls: DataClass;
  why: string;
}

export type GradeOutput =
  | { halted: string }
  | { error: string; status: number }
  | {
      verdict: Verdict;
      findings: GradeFinding[];
      rewrite: string;
      coach: string;
      counts: Record<DataClass, number>;
      source: "rules" | "model";
    };

const Grade = z.object({
  findings: z.array(
    z.object({
      text: z.string(),
      cls: z.enum(["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"]),
      why: z.string(),
    }),
  ),
  rewrite: z.string(),
  coach: z.string(),
});

const NAME_TO_CLS: Record<string, DataClass> = { PUBLIC: "P", INTERNAL: "I", CONFIDENTIAL: "C", RESTRICTED: "R" };

function anthropic() {
  return anthropicClient({ timeout: 20_000 });
}

export function modelAvailable(): boolean {
  return apiKeyStatus() === "ok";
}

/* The line the model reads before the learner's prompt. No firm, no
 * approved list, no custom class names (owner, 2026-12-09). It names the
 * account, because the data rule turns on it: work data is fine in the
 * account the company gave you and never in a personal one. */
export function gradeBrief(tool: Tool, account: Account = "work"): string {
  const where =
    account === "work"
      ? "a work account the practice company gave them. Work data is fine here; health, pay, bank details and client secrets go in only if the company says so"
      : "a personal account, not one the company gave them. Nothing from work goes in here, whether the account is free or paid";
  return `Practice company: ${PRACTICE_FIRM_NAME} (invented). The learner is practising in ${TOOL_LABEL[tool]}, on ${where}. Judge the prompt by that account.`;
}

/* In a work account the client, the customer and the contact can stay in
 * the prompt (Module 2's Learn screens and its step 3 say so). A model line
 * that tells the learner to take a name out, or to write around it, says
 * the opposite, so it is not shown: the rules layer's line stands instead
 * (UAT 12-24). A personal account is different: there nothing from work
 * goes in, so the same advice is right. */
const NAME_OUT = [
  /\b(avoid|stop|without|don'?t|do not|never)\s+(naming|name|mentioning|identifying)\b/i,
  /\b(remove|drop|take out|leave out|strip|delete|hide|replace)\s+(the\s+|her\s+|his\s+|their\s+)?(client'?s?\s+|customer'?s?\s+|contact'?s?\s+)?(names?|contact details|identity)\b/i,
  /\b(remove|drop|take out|leave out|strip|replace)\s+(the\s+)?(client|customer|contact)(?!\s*(secret|'s|\u2019s))\b/i,
  /\banonymi[sz]/i,
  /\bplaceholders?\s+(for|instead of)\s+(the\s+|her\s+|his\s+|their\s+)?(name|client|customer|contact)/i,
  /\binstead\s+(use|say|write)\s+[\u2018\u201c'"]?the\s+(client|customer|contact)\b/i,
];

/** True when a model line fits the account. In a work account it may not
 *  tell the learner to take out or write around a name that can stay. */
export function fitsAccount(line: string, account: Account): boolean {
  if (account !== "work") return true;
  return !NAME_OUT.some((re) => re.test(line));
}

/** Told when the model is really asked, so the route counts only real
 *  model calls against the learner's allowance. A call that then fails
 *  or times out was still made, so it still counts. */
export interface GradeHooks {
  onModelCall?: () => void;
}

export async function gradePrompt(input: GradeInput, hooks: GradeHooks = {}): Promise<GradeOutput> {
  /* classNames and firmName are still accepted, so the API shape is
     unchanged, but they are not read: see gradeBrief. */
  const { prompt, module, track, tool } = input;
  const account: Account = input.account === "personal" ? "personal" : "work";

  const manifest = getModule(module);
  if (!manifest) return { error: "No such module.", status: 404 };
  const { block } = resolveTrack(manifest, track);
  const pack = block.dataPack;
  if (!pack) return { error: "This module has no sandbox.", status: 404 };

  /* The real-data halt, enforced again server-side. */
  const real = realDataCheck(prompt, pack);
  if (real) return { halted: real };

  const findings = ruleFindings(prompt, pack);
  const verdict = verdictOf(findings, account);
  const base = {
    verdict,
    findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: WHY[account][f.cls] })),
    rewrite: localRewrite(prompt, findings, pack, account),
    coach: COACH[account][verdict],
    counts: classCounts(findings),
    source: "rules" as const,
  };

  const ai = anthropic();
  if (!ai) return base;

  try {
    /* Haiku 4.5 (owner call: efficient model per task): the rules layer
       already finds the classes and post-validates everything the model
       adds, so the model only writes short explanations and a rewrite -
       a small-model job at a fifth of the Opus price. Haiku's API
       surface takes no `thinking` param when thinking is off and
       rejects `output_config.effort`. */
    hooks.onModelCall?.();
    const res = await ai.messages.parse({
      model: "claude-haiku-4-5",
      max_tokens: 1200,
      output_config: { format: zodOutputFormat(Grade) },
      system: [
        {
          type: "text",
          text: `${GRADER_RULES}\n\nPractice data pack (all invented): ${pack.facts}`,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `${gradeBrief(tool, account)}\nRules layer found: ${JSON.stringify(base.findings.map((f) => ({ text: f.text, cls: CLASS_DEFAULT_NAME[f.cls] })))}\n\nLearner's prompt:\n"""${prompt}"""`,
        },
      ],
    });
    const out = res.parsed_output;
    if (res.stop_reason === "refusal" || !out) return base;

    const why = new Map<string, string>();
    for (const f of out.findings) if (f.text && f.why && fitsAccount(f.why, account)) why.set(f.text.trim().toLowerCase(), f.why.trim());
    const merged: GradeFinding[] = base.findings.map((f) => ({ ...f, why: why.get(f.text.trim().toLowerCase()) ?? f.why }));
    /* A model-found extra only counts if it is really in the prompt and not already covered. */
    for (const f of out.findings) {
      const t = f.text.trim();
      if (!t || merged.some((m) => m.text.toLowerCase() === t.toLowerCase())) continue;
      if (!prompt.toLowerCase().includes(t.toLowerCase())) continue;
      merged.push({ text: t, cls: NAME_TO_CLS[f.cls], why: (fitsAccount(f.why, account) && f.why.trim()) || WHY[account][NAME_TO_CLS[f.cls]] });
    }
    const rewrite = out.rewrite.trim() && isCleanFor(out.rewrite, pack, account) ? out.rewrite.trim() : base.rewrite;
    const coach = (fitsAccount(out.coach, account) && out.coach.trim()) || base.coach;
    return { ...base, findings: merged, rewrite, coach, source: "model" };
  } catch (err) {
    console.error("[ai-cleared/grade] model call failed, rules-only verdict served:", safeErrorMessage(err));
    return base;
  }
}
