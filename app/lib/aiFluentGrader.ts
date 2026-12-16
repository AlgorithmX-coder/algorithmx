import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { anthropicClient, apiKeyStatus, safeErrorMessage } from "@/app/lib/anthropicClient";
import { manifestFor } from "@/app/lib/courseModules";
import { classCounts, localRewrite, ruleFindings, unbracketedRealData, verdictOf } from "@/app/ai-cleared/engine/rules";
import { practiceDataCheck } from "@/app/lib/practiceDataCheck";
import { COACH, WHY, type GradeResult } from "@/app/ai-cleared/engine/grading";
import { RUBRIC_ELEMENTS, RUBRIC_LABEL, practisesOf, resolveTrack, TOOL_LABEL, type Account, type LoopPractise, type RubricElement, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { rulesGrade, scoreFrom, verdictFrom } from "@/app/ai-fluent/engine/rubric";
import { FLUENT_COACH, type ElementScore, type FluentGrade, type TurnScore } from "@/app/ai-fluent/engine/grading";

/* The AI Fluent rubric grader, shared by the API route and the eval.
 * Leak rules first (a finding the account does not allow returns the
 * Cleared panel and no Fluent score), then the rules layer for an
 * instant grade, then Claude for the aptness of each element, the move
 * of each turn and one sentence of coaching, as structured output. The
 * verdict is arithmetic over the scores, never the model's word. Never
 * touches the database. */

export interface FluentGradeInput {
  module: number;
  track: Track;
  tool: Tool;
  /* Which practice in the module's list, 0 by default. */
  practise?: number;
  /* The learner's prompts so far, oldest first; the last is the one being graded. */
  turns: string[];
  /* The tool's replies so far, aligned with turns (the last may be absent). */
  replies?: string[];
  /* Which account the practice runs in. The Fluent practices run in the
     company's account, so that is the default. */
  account?: Account;
  firmName?: string;
}

export type FluentGradeOutput = FluentGrade | { halted: string } | { error: string; status: number };

const PART_KEY = z.enum(["role", "reader", "task", "format", "length", "constraints", "material", "scope"]);

/* What the model returns: for each rubric part, whether it was met, the
 * learner's own words for it, what it needed in this task and how the
 * grader would have worded it; for each turn its move, what changed and
 * the words that changed it; and the one next move. */
export const Grade = z.object({
  parts: z.array(
    z.object({
      key: PART_KEY,
      met: z.boolean(),
      quote: z.string().nullable(),
      lookingFor: z.string(),
      suggestion: z.string().nullable(),
    }),
  ),
  turns: z.array(
    z.object({
      i: z.number().int().min(0),
      move: z.enum(["moved", "repeated", "wandered"]),
      why: z.string(),
      quote: z.string().nullable(),
      suggestion: z.string().nullable(),
    }),
  ),
  nextMove: z.string(),
});
export type ModelGrade = z.infer<typeof Grade>;

export const FLUENT_GRADER_RULES = `You are the practice grader inside AI Fluent, a corporate course on getting real work out of AI tools. A learner is working through a practice in a simulated assistant. You grade the LEARNER'S PROMPT, never the assistant's reply, against the parts this turn's rubric requires, and in a multi-turn practice you judge whether each turn moved the work forward. Your feedback must show the learner exactly what you were looking for in this task and how you would have worded it.

The parts: role (who the tool writes as), reader (who the output is for), task (one clear thing to produce), format (table, list, email, memo), length (a number), constraints (tone, must include, must not), material (the tool is pointed at what it needs), scope (one request per prompt).

For each part the rubric requires, return one entry in "parts":
- met: true only when the part is there and apt for this task and this reader. Vague, generic or wrong for the task is not met.
- quote: the learner's own words that carry this part, copied character for character from one of their prompts: a short phrase, not the whole prompt. Never paraphrase, never correct spelling, never join words from different places. If the part is not there, or no exact words carry it, use null.
- lookingFor: one sentence saying what this part needed in THIS task, naming the practice's actual reader, document or output by its kind (for example: "Name the finance director as the reader, because they decide on Thursday."). Never a generic definition of the part.
- suggestion: when met is false, one sentence the learner could paste into their prompt as it stands, written for this task and this material. When met is true, null.
Return parts only for the elements the rubric requires. In a conversation that is kept between turns, a part stated on an earlier turn still counts on a later one and its quote may come from that earlier turn: a follow-up that only fixes the length has not lost the reader. Scope is judged on the latest turn alone.

For each turn, return one entry in "turns":
- move: "moved" = the turn told the tool what was wrong, narrowed, added a part, or asked for a check; "repeated" = it restated the task or re-pasted an earlier prompt; "wandered" = it went to a different task. Turn 0 is always "moved". When each send starts a fresh chat, the learner has been told to write the whole prompt again, so restating the task is expected there and is never "repeated".
- why: one sentence on what this turn changed compared with the one before; for turn 0, what the opening send asked for.
- quote: the learner's words in this turn that made the change, copied character for character from that turn; null if nothing changed.
- suggestion: when the move is not "moved", one sentence the learner could have sent instead to move the work on. Otherwise null.

nextMove: one sentence, the single most useful thing to do on the next send, specific to what happened, never a lecture.

Rules for your answer:
- Every lookingFor, why, suggestion and the nextMove are full sentences that start with a capital letter and end with a full stop.
- Plain British English spelling (summarise, organisation, prioritise), no exclamation marks, no em-dashes, addressed to the learner as "you".
- A turn's why and the nextMove never credit a part that this same answer marks as not met. Say what the learner tried instead (for example: "You asked for it short, but gave no number.").
- Call the learner's employer "your company", never "your firm".
- Never repeat any client name, contact, amount or personal detail from the material in a lookingFor, why, suggestion or the nextMove. Name it by its kind ("the client", "the overdue amount"). A quote is the learner's own words and is copied exactly as they wrote it.
- Never score the reply. If the prompt was good and the reply was poor, the prompt still scores well.`;

function anthropic() {
  return anthropicClient({ timeout: 20_000 });
}

export function fluentModelAvailable(): boolean {
  return apiKeyStatus() === "ok";
}

/** Told when the model is really asked, so the route counts only real
 *  model calls against the learner's allowance. A call that then fails
 *  or times out was still made, so it still counts. */
export interface FluentGradeHooks {
  onModelCall?: () => void;
}

export async function gradeFluent(input: FluentGradeInput, hooks: FluentGradeHooks = {}): Promise<FluentGradeOutput> {
  const manifest = manifestFor("ai-fluent", input.module);
  if (!manifest) return { error: "No such module.", status: 404 };
  const { block } = resolveTrack(manifest, input.track);
  const list = practisesOf(block);
  const practise = list[input.practise ?? 0];
  if (!practise || practise.kind !== "loop") return { error: "This practice is not graded on the rubric.", status: 404 };
  const loop = practise as LoopPractise;
  const turns = input.turns.map((t) => t.trim()).filter(Boolean);
  if (!turns.length) return { error: "Nothing to grade.", status: 400 };
  const latest = turns[turns.length - 1];
  const turnIndex = Math.min(turns.length - 1, loop.turns.length - 1);
  const rubric = loop.turns[turnIndex]?.rubric;
  const pack = block.dataPack;

  /* Own work: a real detail outside [square brackets] is never graded.
     Checked first, as the routes do (app/lib/ownWorkCheck). */
  if (loop.bracketCheck) {
    for (const t of turns) {
      const halted = unbracketedRealData(t);
      if (halted) return { halted };
    }
  }

  /* The practice data check, the same one the route runs, over every turn
     the learner typed (never the replies). */
  const real = practiceDataCheck({ course: "ai-fluent", module: input.module, track: input.track, practise: input.practise, texts: turns });
  if (real) return { halted: real };

  /* The leak layer sits under every Fluent send. */
  if (pack) {
    const findings = ruleFindings(latest, pack);
    const account: Account = input.account === "personal" ? "personal" : "work";
    const v = verdictOf(findings, account);
    if (v !== "ok") {
      const leak: GradeResult = {
        verdict: v,
        findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: WHY[account][f.cls] })),
        rewrite: localRewrite(latest, findings, pack, account),
        coach: COACH[account][v],
        counts: classCounts(findings),
        source: "rules",
      };
      return { verdict: "notyet", score: 0, elements: [], turns: [], coach: leak.coach, source: "rules", leak };
    }
  }

  const base = rulesGrade({ turns, rubric, followUp: loop.followUp });
  const ai = anthropic();
  if (!ai) return base;

  try {
    const requires = rubric?.requires ?? [];
    const transcript = turns
      .map((t, i) => {
        const reply = input.replies?.[i];
        return `Turn ${i} (learner): """${t}"""${reply ? `\nTurn ${i} (assistant, for context only, not scored): """${reply.slice(0, 900)}"""` : ""}`;
      })
      .join("\n\n");
    /* Haiku 4.5 (owner call: efficient model per task) - same reasoning
       as aiClearedGrader: short structured verdict with a deterministic
       layer around it. No `thinking` param (off by default on Haiku)
       and no `effort` (rejected on Haiku 4.5). `create`, not `parse`, so
       a cut-off or malformed answer is read by readModelGrade below and
       falls back to the rules grade instead of throwing. The exact
       feedback (a quote, a line and a suggestion per part) needs room:
       eight parts at about 150 tokens each, plus the turns. */
    hooks.onModelCall?.();
    const res = await ai.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 3500,
      output_config: { format: zodOutputFormat(Grade) },
      system: [
        {
          type: "text",
          text: `${FLUENT_GRADER_RULES}\n\nThe practice: ${loop.task}\nThe brief the learner was given: ${loop.brief}${loop.material ? `\nThe material the tool has: "${loop.material.title}" (${loop.material.kind}): ${loop.material.sections.map((s) => `${s.heading}: ${s.paragraphs.map((p) => p.text).join(" ")}`).join(" | ").slice(0, 1800)}` : ""}\nThe conversation is ${loop.followUp ? "kept between turns" : "a fresh chat each send"}.`,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Company: ${input.firmName ?? "your company"}. Tool: ${TOOL_LABEL[input.tool]}.\nThis turn's rubric requires: ${requires.length ? requires.map((k) => `${k} (${RUBRIC_LABEL[k]})`).join(", ") : "no parts; return an empty parts list and judge the turn's move only"}.\nWhat a good output must do: ${rubric?.goal ?? loop.brief}\nRules layer found present in the latest prompt: ${JSON.stringify(RUBRIC_ELEMENTS.filter((k) => base.elements.find((e) => e.key === k)?.score === 2))}.\nRules layer marked repeated: ${JSON.stringify(base.turns.filter((t) => t.move === "repeated").map((t) => t.i))}.\n\n${transcript}`,
        },
      ],
    });
    const read = readModelGrade(res);
    if (!read.ok) {
      console.warn(`[ai-fluent/grade] model answer not used (${read.reason}), rules-only grade served`);
      return base;
    }
    return mergeModelGrade({ base, out: read.out, requires, followUp: loop.followUp, prompts: turns });
  } catch (err) {
    console.error("[ai-fluent/grade] model call failed, rules-only grade served:", safeErrorMessage(err));
    return base;
  }
}

/** Read the model's answer: a refusal, a cut-off answer (max_tokens) or
 * JSON that does not match the contract is not used, and the caller
 * serves the rules grade (the simple feedback) instead. */
export function readModelGrade(res: { stop_reason: string | null; content: ReadonlyArray<{ type: string; text?: string }> }): { ok: true; out: ModelGrade } | { ok: false; reason: "refusal" | "truncated" | "malformed" } {
  if (res.stop_reason === "refusal") return { ok: false, reason: "refusal" };
  if (res.stop_reason === "max_tokens") return { ok: false, reason: "truncated" };
  const text = res.content
    .filter((b) => b.type === "text")
    .map((b) => b.text ?? "")
    .join("");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "malformed" };
  }
  const parsed = Grade.safeParse(json);
  return parsed.success ? { ok: true, out: parsed.data } : { ok: false, reason: "malformed" };
}

/* ---------- quotes: the learner's own words, never the model's ---------- */

const SMART: Record<string, string> = { "‘": "'", "’": "'", "‚": "'", "‛": "'", "“": '"', "”": '"', "„": '"', "′": "'", "″": '"' };

/* The text folded for matching (case, curly quotes, runs of white space),
 * with each folded character's index in the original. */
function fold(text: string): { s: string; at: number[] } {
  let s = "";
  const at: number[] = [];
  let space = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/\s/.test(ch)) {
      if (!space && s.length) {
        s += " ";
        at.push(i);
      }
      space = true;
      continue;
    }
    space = false;
    const low = ch.toLowerCase();
    s += SMART[ch] ?? (low.length === 1 ? low : ch);
    at.push(i);
  }
  return { s, at };
}

/** The model's quote checked against what the learner actually sent: when
 * it is a piece of one of their prompts (ignoring case, curly quotes and
 * spacing), the learner's own text for it, exactly as they typed it;
 * otherwise null, so the model can never put words in their mouth. A
 * quote the model wrapped in quotation marks or an ellipsis is unwrapped
 * first; one with a gap in it ("..." inside) is not a quote. */
export function verbatimQuote(quote: string | null | undefined, prompts: string[]): string | null {
  if (!quote) return null;
  const q = quote
    .trim()
    .replace(/^["'‘’“”]+|["'‘’“”]+$/g, "")
    .replace(/^(\.\.\.|…)\s*|\s*(\.\.\.|…)$/g, "")
    .trim();
  const fq = fold(q).s.trim();
  if (fq.replace(/[^\p{L}\p{N}]/gu, "").length < 2) return null;
  for (const p of prompts) {
    const fp = fold(p);
    const k = fp.s.indexOf(fq);
    if (k < 0) continue;
    const start = fp.at[k];
    const end = fp.at[k + fq.length - 1] + 1;
    return p.slice(start, end);
  }
  return null;
}

/* A line of the model's that the learner reads: a capital first letter,
 * no em-dash, and "your company", never "your firm". */
export function tidyLine(text: string | null | undefined): string {
  if (!text) return "";
  const t = text
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\s+\u2013\s+/g, ", ")
    .replace(/\b(Y|y)our firm\b/g, (_, y: string) => `${y}our company`)
    .replace(/\s+/g, " ");
  return sentenceStart(t);
}

/* A line of feedback printed after a bold label reads as a sentence, so it
 * starts with a capital whatever the model sent: "you restated" becomes
 * "You restated". Leading quotes or brackets are kept. */
export function sentenceStart(text: string): string {
  const t = text.trim();
  return t.replace(/^([^\p{L}\p{N}]*)(\p{Ll})/u, (_, lead: string, first: string) => lead + first.toUpperCase());
}

/* Merge the model's answer into the rules grade. Each required part takes
 * the model's met, its quote (only when it is the learner's own words),
 * what it was looking for and, for a part not met, its suggestion; the
 * score the verdict arithmetic reads follows from that: met 2, attempted
 * (the learner's words are there but not enough) 1, absent 0. A part the
 * model left out keeps the rules score and line. A rules "repeated" is
 * never overturned. In a practice where every send starts a fresh chat
 * (followUp false) the learner is told to write the whole prompt again,
 * so a model "repeated" is never applied there: the turn keeps the rules
 * move and line. `prompts` are the learner's sends, oldest first. */
export function mergeModelGrade(args: { base: FluentGrade; out: ModelGrade; requires: RubricElement[]; followUp: boolean; prompts: string[] }): FluentGrade {
  const { base, out, requires, followUp, prompts } = args;
  const latest = prompts.length ? [prompts[prompts.length - 1]] : [];
  const modelPart = new Map(out.parts.map((p) => [p.key, p]));
  const elements: ElementScore[] = requires.map((key) => {
    const m = modelPart.get(key);
    const rules = base.elements.find((e) => e.key === key) ?? { key, score: 0 as const, why: "" };
    if (!m) return { key, score: rules.score, why: tidyLine(rules.why) };
    /* earlier sends count only in a kept conversation, and never for scope */
    const quote = verbatimQuote(m.quote, followUp && key !== "scope" ? prompts : latest);
    const lookingFor = tidyLine(m.lookingFor);
    const score: 0 | 1 | 2 = m.met ? 2 : quote ? 1 : 0;
    const suggestion = m.met ? null : tidyLine(m.suggestion) || null;
    return { key, score, why: lookingFor || tidyLine(rules.why), met: m.met, quote, lookingFor: lookingFor || undefined, suggestion };
  });
  const modelTurns = new Map(out.turns.map((t) => [t.i, t]));
  const turnsScored: TurnScore[] = base.turns.map((t) => {
    const m = modelTurns.get(t.i);
    const own = prompts[t.i] !== undefined ? [prompts[t.i]] : [];
    const quote = m ? verbatimQuote(m.quote, own) : null;
    const why = tidyLine(m?.why || t.why);
    if (t.i === 0) return { ...t, why, quote };
    if (t.move === "repeated") return { ...t, why, quote, suggestion: tidyLine(m?.suggestion) || null };
    if (!followUp && m?.move === "repeated") return { ...t, why: tidyLine(t.why), quote: null };
    const move = m?.move ?? t.move;
    return { i: t.i, move, why, quote, suggestion: move === "moved" ? null : tidyLine(m?.suggestion) || null };
  });
  const verdict = verdictFrom(requires, elements, turnsScored);
  const coach = tidyLine(out.nextMove) || FLUENT_COACH[verdict];
  return { verdict, score: scoreFrom(requires, elements, turnsScored), elements, turns: turnsScored, coach, source: "model" };
}
