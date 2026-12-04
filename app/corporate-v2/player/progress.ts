import type { Phase, Verdict } from "@/app/ai-cleared/engine/types";
import type { FluentVerdict } from "@/app/ai-fluent/engine/grading";
import { FLUENT_RANK } from "@/app/ai-fluent/engine/grading";
import { VERDICT_RANK } from "@/app/ai-cleared/engine/types";
import type { CourseSlug } from "@/app/ai-cleared/engine/courses";

/* Progress, scores and completion, through exactly the calls the live
 * player makes (see README.md, "Progress, resume and completion"). Only
 * scores and places: never a prompt, never a reply. In a dev preview
 * (live = false) nothing is sent. */

export const PROGRESS_URL = "/api/ai-cleared/progress";

/* Copied from ClearedPlayer.tsx line 233 (postJson). */
export async function postJson(url: string, body: unknown): Promise<Response> {
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true });
}

/* The body ClearedPlayer.tsx line 679 (persistScreen) sends on every
 * screen change. */
export type ScreenBody = {
  type: "screen";
  course: CourseSlug;
  module: number;
  phase: Phase;
  screen: number;
  bestVerdict?: Verdict;
  bestFluent?: FluentVerdict;
  proveScore?: number;
  proveTotal?: number;
  completed?: boolean;
};

export function screenBody(args: {
  course: CourseSlug;
  module: number;
  phase: Phase;
  legacyScreen: number;
  bestVerdict?: Verdict;
  bestFluent?: FluentVerdict;
  result?: { proveScore: number; proveTotal: number; completed: boolean };
}): ScreenBody {
  return {
    type: "screen",
    course: args.course,
    module: args.module,
    phase: args.phase,
    screen: args.legacyScreen,
    bestVerdict: args.bestVerdict,
    bestFluent: args.bestFluent,
    ...(args.result ?? {}),
  };
}

/* The body of a sandbox or loop attempt (ClearedPlayer.tsx lines 732, 799,
 * 832, 840, 864). A practice builds it and hands it to `recordAttempt`. */
export type AttemptBody = {
  type: "attempt";
  course?: CourseSlug;
  module: number;
  tool: "copilot" | "chatgpt" | "gemini" | "claude";
  verdict: Verdict;
  counts: { P: number; I: number; C: number; R: number };
  halted: boolean;
  fluent?: FluentVerdict;
  rubricScore?: number;
};

export function sendScreen(live: boolean, body: ScreenBody): void {
  if (!live) return;
  void postJson(PROGRESS_URL, body).catch(() => {});
}
export function sendAttempt(live: boolean, body: AttemptBody): void {
  if (!live) return;
  void postJson(PROGRESS_URL, body).catch(() => {});
}

/* Keep the best of two verdicts, as the live player does with its
 * bestRank refs (ClearedPlayer.tsx lines 715 and 818). */
export function bestOfVerdict(a: Verdict | undefined, b: Verdict | undefined): Verdict | undefined {
  if (!a) return b;
  if (!b) return a;
  return VERDICT_RANK[b] < VERDICT_RANK[a] ? b : a;
}
export function bestOfFluent(a: FluentVerdict | undefined, b: FluentVerdict | undefined): FluentVerdict | undefined {
  if (!a) return b;
  if (!b) return a;
  return FLUENT_RANK[b] < FLUENT_RANK[a] ? b : a;
}
