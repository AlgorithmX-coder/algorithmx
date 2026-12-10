import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { anthropicClient, apiKeyStatus, safeErrorMessage } from "@/app/lib/anthropicClient";
import { z } from "zod";
import { getModule } from "@/app/ai-cleared/manifests";
import { classCounts, isClean, localRewrite, realDataCheck, ruleFindings, verdictOf } from "@/app/ai-cleared/engine/rules";
import { CLASS_DEFAULT_NAME, PRACTICE_FIRM_NAME, TOOL_LABEL, resolveTrack, type DataClass, type Tool, type Track, type Verdict } from "@/app/ai-cleared/engine/types";
import { GRADER_RULES } from "@/app/ai-cleared/engine/voices";
import { DEFAULT_COACH, DEFAULT_WHY } from "@/app/ai-cleared/engine/grading";

/* The sandbox grader, shared by the API route and the eval script. Rules
 * first (instant, deterministic), then Claude for the why lines, the
 * rewrite and one sentence of coaching, as structured output. Never
 * touches the database. */

export interface GradeInput {
  prompt: string;
  module: number;
  track: Track;
  tool: Tool;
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

/* The line the model reads before the learner's prompt. The same for every
 * learner and every tool: no firm, no approved list, no custom class names
 * (owner, 2026-12-09). Company data never goes into any AI tool, whatever
 * the tool or the licence. */
export function gradeBrief(tool: Tool): string {
  return `Practice company: ${PRACTICE_FIRM_NAME} (invented). The learner is practising in ${TOOL_LABEL[tool]}. The rule is the same in every AI tool, on every account and licence: company data never goes in, so judge the prompt the same whatever the tool.`;
}

export async function gradePrompt(input: GradeInput): Promise<GradeOutput> {
  /* classNames and firmName are still accepted, so the API shape is
     unchanged, but they are not read: see gradeBrief. */
  const { prompt, module, track, tool } = input;

  const manifest = getModule(module);
  if (!manifest) return { error: "No such module.", status: 404 };
  const { block } = resolveTrack(manifest, track);
  const pack = block.dataPack;
  if (!pack) return { error: "This module has no sandbox.", status: 404 };

  /* The real-data halt, enforced again server-side. */
  const real = realDataCheck(prompt, pack);
  if (real) return { halted: real };

  const findings = ruleFindings(prompt, pack);
  const verdict = verdictOf(findings);
  const base = {
    verdict,
    findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: DEFAULT_WHY[f.cls] })),
    rewrite: localRewrite(prompt, findings, pack),
    coach: DEFAULT_COACH[verdict],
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
          content: `${gradeBrief(tool)}\nRules layer found: ${JSON.stringify(base.findings.map((f) => ({ text: f.text, cls: CLASS_DEFAULT_NAME[f.cls] })))}\n\nLearner's prompt:\n"""${prompt}"""`,
        },
      ],
    });
    const out = res.parsed_output;
    if (res.stop_reason === "refusal" || !out) return base;

    const why = new Map<string, string>();
    for (const f of out.findings) if (f.text && f.why) why.set(f.text.trim().toLowerCase(), f.why.trim());
    const merged: GradeFinding[] = base.findings.map((f) => ({ ...f, why: why.get(f.text.trim().toLowerCase()) ?? f.why }));
    /* A model-found extra only counts if it is really in the prompt and not already covered. */
    for (const f of out.findings) {
      const t = f.text.trim();
      if (!t || merged.some((m) => m.text.toLowerCase() === t.toLowerCase())) continue;
      if (!prompt.toLowerCase().includes(t.toLowerCase())) continue;
      merged.push({ text: t, cls: NAME_TO_CLS[f.cls], why: f.why.trim() || DEFAULT_WHY[NAME_TO_CLS[f.cls]] });
    }
    const rewrite = out.rewrite.trim() && isClean(out.rewrite, pack) ? out.rewrite.trim() : base.rewrite;
    const coach = out.coach.trim() || base.coach;
    return { ...base, findings: merged, rewrite, coach, source: "model" };
  } catch (err) {
    console.error("[ai-cleared/grade] model call failed, rules-only verdict served:", safeErrorMessage(err));
    return base;
  }
}
