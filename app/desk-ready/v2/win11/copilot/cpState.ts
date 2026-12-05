/* The Copilot app on the practice computer, the state side: the chats
 * Jordan has had (kept on the remembered computer, desk2:pc, so a chat
 * part-way through survives a reload), the jobs this lesson's practice
 * Copilot knows (by id, see jobs.ts), and the details a step guards so
 * they never go in. Pure data: no React, no DOM. No real AI and no
 * network: every reply is scripted (brain.ts). */

export type Quality = "good" | "vague" | "off" | "held";

export interface CpMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
  /** The lesson clock when it was sent. */
  at: number;
  /** A reply still typing out: how many characters show (below 0: the
   *  dots before it starts). Left out when the whole reply shows. */
  shown?: number;
  /** The lesson job the prompt was taken as, and how good a prompt it was. */
  job?: string;
  quality?: Quality;
  /** Files attached to the prompt (names). */
  files?: string[];
  /** A prompt the practice copy held back: what it saw in it (labels). */
  held?: string[];
}

export interface CpChat {
  id: string;
  title: string;
  at: number;
  msgs: CpMsg[];
}

/** A detail a step guards: if a prompt has it in it, the practice copy
 *  holds the prompt back and says which one it saw. */
export interface GuardItem {
  label: string;
  value: string;
}

export interface CopilotState {
  v: 1;
  chats: CpChat[];
  /** The jobs this lesson's practice Copilot knows, in order (jobs.ts). */
  jobs: string[];
  guard: GuardItem[];
  /** Ids handed out so far. */
  seq: number;
}

/** What a step needs in Copilot. */
export interface CopilotNeeds {
  jobs?: string[];
  guard?: GuardItem[];
  /** Start with no chats (the step's run begins afresh). */
  fresh?: boolean;
  /** Text already on the practice clipboard when the step starts. */
  clip?: string;
}

export const emptyCopilot = (): CopilotState => ({ v: 1, chats: [], jobs: [], guard: [], seq: 0 });

/** A remembered state from storage, or the empty one. A reply that was
 *  typing out when the page went comes back whole. */
export function readCopilot(raw: unknown): CopilotState {
  const c = raw as Partial<CopilotState> | undefined;
  if (!c || c.v !== 1 || !Array.isArray(c.chats)) return emptyCopilot();
  return {
    v: 1,
    chats: c.chats.map((ch) => ({ ...ch, msgs: (ch.msgs ?? []).map(whole) })),
    jobs: Array.isArray(c.jobs) ? c.jobs : [],
    guard: Array.isArray(c.guard) ? c.guard : [],
    seq: typeof c.seq === "number" ? c.seq : 0,
  };
}

const whole = (m: CpMsg): CpMsg => {
  if (m.shown === undefined) return m;
  const out = { ...m };
  delete out.shown;
  return out;
};

/** The step's jobs and guard; with fresh, no chats from before. */
export function ensureCopilot(c: CopilotState, n: CopilotNeeds | undefined): CopilotState {
  if (!n) return c;
  let out = c;
  if (n.fresh && out.chats.length) out = { ...out, chats: [] };
  if (n.jobs && JSON.stringify(n.jobs) !== JSON.stringify(out.jobs)) out = { ...out, jobs: [...n.jobs] };
  const guard = n.guard ?? [];
  if (JSON.stringify(guard) !== JSON.stringify(out.guard)) out = { ...out, guard: guard.map((g) => ({ ...g })) };
  return out;
}

/** "Put this step back to the start": the step's chats go when it starts afresh. */
export const restoreCopilot = (c: CopilotState, n: CopilotNeeds | undefined): CopilotState => ensureCopilot(c, n && { ...n, fresh: n.fresh });

/** A step's needs as they carry on into the next steps of its run. */
export const resumeCopilot = (n: CopilotNeeds | undefined): CopilotNeeds | undefined => n && { ...n, fresh: false, clip: undefined };

/** Every prompt sent, oldest first, with the chat it is in. */
export function prompts(c: CopilotState): (CpMsg & { chatId: string })[] {
  return c.chats.flatMap((ch) => ch.msgs.filter((m) => m.role === "user").map((m) => ({ ...m, chatId: ch.id }))).sort((a, b) => a.at - b.at);
}

/** The reply to a prompt (the next assistant message in its chat). */
export function replyTo(c: CopilotState, msgId: string): CpMsg | undefined {
  for (const ch of c.chats) {
    const i = ch.msgs.findIndex((m) => m.id === msgId);
    if (i >= 0) return ch.msgs.slice(i + 1).find((m) => m.role === "assistant");
  }
  return undefined;
}

/** A reply as it lands on the clipboard: the words, without the bold and code marks. */
export const plainReply = (text: string): string => text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1");

/** A chat's title from its first prompt, as the app names chats. */
export function titleFrom(prompt: string): string {
  const one = prompt.replace(/\s+/g, " ").trim();
  return one.length > 40 ? `${one.slice(0, 38).trimEnd()}...` : one || "New chat";
}
