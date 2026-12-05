/* The practice Copilot's answer to a prompt: which of this lesson's jobs
 * it is, how good a prompt it was, and the scripted reply. A prompt with a
 * guarded detail in it is held back and never answered. Anything off the
 * lesson's jobs gets the same polite reply. Pure: no React, no DOM, no
 * network. */

import type { GuardItem, Quality } from "./cpState";
import { JOBS, norm, partsIn } from "./jobs";

export interface Answer {
  job?: string;
  quality: Quality;
  /** The reply (empty for a held prompt). */
  text: string;
  /** The parts a good prompt for the job carries that this one left out (labels). */
  missing: string[];
  /** What the guard saw (labels). */
  held?: string[];
}

/** Letters and digits only, so "QQ 12 34 56 C" and "qq123456c" match. */
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** The guarded details in a prompt. */
export function guarded(prompt: string, guard: GuardItem[]): GuardItem[] {
  const p = squash(prompt);
  return guard.filter((g) => {
    const v = squash(g.value);
    return v.length >= 3 && p.includes(v);
  });
}

export const offTopic = (jobs: string[]): string => {
  const hints = jobs.map((j) => JOBS[j]?.hint).filter(Boolean) as string[];
  const list = hints.length > 1 ? `${hints.slice(0, -1).join(", ")} and ${hints[hints.length - 1]}` : hints[0] ?? "this lesson's jobs";
  return `I'm the practice Copilot on this computer, so I can only help with this lesson's jobs: ${list}. Try asking me about one of those.`;
};

export function answer(jobs: string[], prompt: string, files: string[], guard: GuardItem[]): Answer {
  const hits = guarded(prompt, guard);
  if (hits.length) return { quality: "held", text: "", missing: [], held: [...new Set(hits.map((g) => g.label))] };
  const p = norm(prompt);
  const job = jobs.map((id) => JOBS[id]).find((j) => j && j.is(p, files));
  if (!job) return { quality: "off", text: offTopic(jobs), missing: [] };
  const got = partsIn(job, prompt, files);
  const missing = job.parts.filter((x) => job.need.includes(x.id) && !got.has(x.id)).map((x) => x.label);
  return { job: job.id, quality: missing.length ? "vague" : "good", text: job.reply(got, p, files), missing };
}
