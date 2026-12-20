import type { LoopTurn } from "@/app/ai-cleared/engine/types";
import { detectElements } from "./rubric";

/* The offline reply for one turn of a loop. A turn with its own `scripted`
 * reply (written for that turn's material) answers in kind: the shaped
 * reply once the prompt holds at least half of the elements the turn's
 * rubric asks for (two, when the turn has no rubric), else the flat one.
 * Any other turn gets the generic reply below. */
export function fluentTurnReply(turn: LoopTurn | undefined, prompt: string, turnNo: number, material?: string): string {
  if (!turn?.scripted) return fluentScriptedReply(prompt, turnNo, material);
  const e = detectElements(prompt);
  const wanted = (turn.rubric?.requires ?? []).filter((k) => k !== "scope");
  const have = wanted.filter((k) => e[k]).length;
  const shaped = wanted.length ? have * 2 >= wanted.length : [e.task, e.format, e.material, e.reader].filter(Boolean).length >= 2;
  if (shaped) return turn.scripted.shaped;
  return turn.scripted.flat ?? fluentScriptedReply(prompt, turnNo, material);
}

/** The practice turn a send answers, counted from 0: the player's own
 *  index when it sent one, else the learner's turns in the history; never
 *  past the practice's last turn. */
export function turnIndexFor(sent: number | undefined, history: { role: string }[], turns: number): number {
  const i = sent ?? history.filter((h) => h.role === "user").length;
  return Math.max(0, Math.min(i, turns - 1));
}

/* The reply a Fluent simulator shows for a turn with no reply of its own
 * when there is no model: the offline preview, a refusal, an outage. It
 * reads the prompt for the elements the course teaches and answers in
 * kind, so the loop is visible even without a model: a bare prompt gets a
 * flat reply, a shaped one gets a shaped reply. It describes the shape of
 * the reply and names no item, figure or person, so it is true for any
 * practice's material, or none. Client-safe. */
export function fluentScriptedReply(prompt: string, turn: number, material?: string): string {
  const e = detectElements(prompt);
  const shaped = [e.reader, e.format, e.length, e.constraints].filter(Boolean).length;
  const topic = material ? "the document you attached" : "your request";
  if (shaped === 0) {
    return `Here is a first version, based on ${topic}.\n\nIt goes through the main points in the order they come, at the same level of detail throughout, for a general reader. Nothing is picked out as more important than the rest. Tell me who it is for, what they need from it and the length or format you want, and I will shape it.`;
  }
  if (shaped <= 2) {
    return `Here is a version shaped by what you asked for.\n\n- The main point, in one line.\n- The points that matter most, in order.\n- Anything that still needs a decision or an answer.\n\nTell me anything else the reader needs, such as the length or the format, and I will tighten it.`;
  }
  return `**In short**: the main point first, then what follows from it.\n\n1. The point that matters most to the reader.\n2. The detail they need to act on it.\n3. Anything still open, marked for them to check.\n\n**Next step**: what the reader is asked to do.${turn > 1 ? "\n\nThis version follows what you set out in your prompt." : ""}`;
}
