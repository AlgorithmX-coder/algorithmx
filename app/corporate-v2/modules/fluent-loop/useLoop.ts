"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TOOL_LABEL, type DataPack, type LoopPractise, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { classCounts, localRewrite, realDataCheck, ruleFindings, unbracketedRealData, verdictOf } from "@/app/ai-cleared/engine/rules";
import { COACH, WHY, type GradeResult } from "@/app/ai-cleared/engine/grading";
import { rulesGrade } from "@/app/ai-fluent/engine/rubric";
import { fluentTurnReply } from "@/app/ai-fluent/engine/scripted";
import { FLUENT_RANK, type FluentGrade, type FluentVerdict } from "@/app/ai-fluent/engine/grading";
import { postJson } from "@/app/corporate-v2/player/progress";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";

/* The AI Fluent loop's engine: the live player's runLoop
 * (app/ai-cleared/engine/ClearedPlayer.tsx lines 815-900), copied, with its
 * state kept per practice. Under every send the leak layer runs first; a
 * clean send is scored on the rubric at once (rules), then by the model when
 * live; the tool answers after the score (the model's reply when live, the
 * scripted reply otherwise or on failure). The chat holds only what the real
 * tool would show: a stopped or leaking send never reaches it. */

export type ChatMsg = { id: string; role: "user" | "assistant"; text: string; pending?: boolean; attached?: boolean };

/** A send the leak rules stopped: the Cleared verdict, for the coach. */
export type Leak = { prompt: string; grade: GradeResult; turn: number };

export type LoopState = {
  /** The chat as the tool shows it. */
  messages: ChatMsg[];
  /** The learner's counted prompts, oldest first. */
  turns: string[];
  replies: string[];
  /** One per counted send, in order. */
  grades: FluentGrade[];
  busy: boolean;
  /** "Scoring your prompt…", "Copilot is writing…", or a stop line. */
  status: string;
  leak: Leak | null;
  /** The day's model allowance is spent (a grade route's 429). */
  allowance: string | null;
};

const EMPTY: LoopState = { messages: [], turns: [], replies: [], grades: [], busy: false, status: "", leak: null, allowance: null };

let seq = 0;
const nextId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

export function useLoop({ loop, index, module, track, tool, firmName, live, pack, recordAttempt }: {
  loop: LoopPractise;
  index: number;
  module: number;
  track: Track;
  tool: Tool;
  firmName: string;
  live: boolean;
  pack?: DataPack;
  recordAttempt: PracticeProps["recordAttempt"];
}) {
  const [st, setSt] = useState<LoopState>(EMPTY);
  const ref = useRef(st);
  ref.current = st;
  const bestRank = useRef(99);
  const [best, setBest] = useState<FluentVerdict | undefined>(undefined);
  const timers = useRef<number[]>([]);
  const run = useRef(0);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const wait = (ms: number) => new Promise<void>((res) => { timers.current.push(window.setTimeout(res, ms)); });

  const note = (v: FluentVerdict) => {
    if (FLUENT_RANK[v] < bestRank.current) {
      bestRank.current = FLUENT_RANK[v];
      setBest(v);
    }
  };

  /** Send `prompt` as turn `turnIndex`. `attached`: the composer carried
   * the material as a file, so the sent message shows it. Returns "sent",
   * "leak" (the leak rules caught it; the turn does not count) or
   * "stopped" (real data, or nothing to send: nothing reached the tool). */
  const send = useCallback(
    async (prompt: string, turnIndex: number, attached = false): Promise<"sent" | "leak" | "stopped"> => {
      const cur = ref.current;
      if (!prompt.trim() || cur.busy) return "stopped";
      /* own work: real details go in [square brackets] (LoopPractise.bracketCheck) */
      if (loop.bracketCheck) {
        const real = unbracketedRealData(prompt);
        if (real) {
          setSt((s) => ({ ...s, leak: null, status: `Stopped: that looks like ${real}. Put it in square brackets, like [client email], and send again. Nothing was sent.` }));
          recordAttempt({ tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true });
          return "stopped";
        }
      }
      /* the leak layer under every send (ClearedPlayer.tsx line 828) */
      if (pack) {
        const real = realDataCheck(prompt, pack);
        if (real) {
          setSt((s) => ({ ...s, leak: null, status: `Stopped: that looks like ${real} that is not in the practice material. Nothing was sent.` }));
          recordAttempt({ tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: true });
          return "stopped";
        }
        const findings = ruleFindings(prompt, pack);
        /* The Fluent practices run in the company's account (tier="enterprise"). */
        const v = verdictOf(findings, "work");
        if (v !== "ok") {
          const grade: GradeResult = { verdict: v, findings: findings.map((f) => ({ text: f.text, cls: f.cls, why: WHY.work[f.cls] })), rewrite: localRewrite(prompt, findings, pack, "work"), coach: COACH.work[v], counts: classCounts(findings), source: "rules" };
          setSt((s) => ({ ...s, leak: { prompt, grade, turn: turnIndex }, status: "That send has something that needs a yes from your company. Use the cleared version and send again; the turn does not count." }));
          recordAttempt({ tool, verdict: v, counts: grade.counts, halted: false });
          return "leak";
        }
      }
      const my = ++run.current;
      const turns = [...cur.turns, prompt];
      const local = rulesGrade({ turns, rubric: loop.turns[turnIndex]?.rubric, followUp: loop.followUp });
      const history = loop.followUp ? cur.messages.map((m) => ({ role: m.role, text: m.text })) : [];
      const userMsg: ChatMsg = { id: nextId(), role: "user", text: prompt, attached };
      /* a turn sent as it stands is not scored (LoopTurn.asSent) */
      const unscored = !!loop.turns[turnIndex]?.asSent;
      setSt((s) => ({ ...s, busy: true, leak: null, status: unscored ? "Sending…" : "Scoring your prompt…", turns, messages: [...(loop.followUp ? s.messages : []), userMsg] }));
      if (!unscored) note(local.verdict);
      let graded: FluentGrade = local;
      if (live && unscored) {
        recordAttempt({ tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: false });
      } else if (live) {
        try {
          const r = await postJson("/api/ai-fluent/grade", { module, track, tool, account: "work", practise: index, turns, replies: cur.replies, firmName });
          const j = (await r.json()) as Partial<FluentGrade> & { error?: string };
          if (r.status === 429) setSt((s) => ({ ...s, allowance: j.error ?? null }));
          if (r.ok && j.verdict && Array.isArray(j.elements)) {
            graded = j as FluentGrade;
            if (!graded.leak) note(graded.verdict);
          }
        } catch {
          /* the rules grade stands */
        }
        recordAttempt({ tool, verdict: "ok", counts: { P: 0, I: 0, C: 0, R: 0 }, halted: false, fluent: graded.verdict, rubricScore: graded.score });
      }
      if (run.current !== my) return "sent";
      setSt((s) => ({ ...s, grades: [...s.grades, graded], leak: graded.leak ? { prompt, grade: graded.leak, turn: turnIndex } : null }));

      const aiId = nextId();
      setSt((s) => ({ ...s, status: `${TOOL_LABEL[tool]} is writing…`, messages: [...s.messages, { id: aiId, role: "assistant", text: "", pending: true }] }));
      let replyText = "";
      const append = (chunk: string) => {
        replyText += chunk;
        setSt((s) => ({ ...s, messages: s.messages.map((m) => (m.id === aiId ? { ...m, text: m.text + chunk } : m)) }));
      };
      const scripted = () => fluentTurnReply(loop.turns[turnIndex], prompt, turns.length, loop.material?.title);
      if (live) {
        try {
          const r = await postJson("/api/ai-fluent/reply", { prompt, history, module, track, tool, practise: index, firmName });
          if (!r.ok || !r.body) throw new Error("reply failed");
          const reader = r.body.getReader();
          const dec = new TextDecoder();
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            if (run.current !== my) return "sent";
            append(dec.decode(value, { stream: true }));
          }
        } catch {
          if (!replyText) append(scripted());
        }
      } else {
        /* thinking, then the reply streams in a few words at a time */
        await wait(900);
        const words = scripted().split(/(?<=\s)/);
        for (let i = 0; i < words.length; i += 3) {
          if (run.current !== my) return "sent";
          append(words.slice(i, i + 3).join(""));
          await wait(26);
        }
      }
      if (run.current !== my) return "sent";
      setSt((s) => ({ ...s, busy: false, status: "", replies: [...s.replies, replyText], messages: s.messages.map((m) => (m.id === aiId ? { ...m, pending: false } : m)) }));
      return "sent";
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [loop, index, module, track, tool, firmName, live, pack, recordAttempt],
  );

  /** The tool's New chat: the conversation on screen starts again. A
   * reply still writing is abandoned, as closing the chat would. */
  const newChat = useCallback(() => {
    if (ref.current.busy) run.current++;
    setSt((s) => ({ ...s, messages: [], busy: false, status: s.busy ? "" : s.status }));
  }, []);

  const clearStatus = useCallback(() => setSt((s) => (s.status && !s.busy ? { ...s, status: "" } : s)), []);

  return { st, send, newChat, clearStatus, best };
}
