"use client";

/* Dev gallery for the Teams meeting recap (M1). The meeting is AI Fluent
 * Module 8's finance material (desks/finance.ts MONTH_END_STANDUP): its
 * transcript, its recap paragraph, and the spot practice's prompt and five
 * sentences (Decided as the notes' bullets, Action as the follow-up tasks,
 * and the same five as Copilot's reply). The transcript has no times in the
 * manifest, so the times below are PLACEHOLDER, spread over its 14 minutes.
 * The two suggested questions are the ones in Microsoft's own screenshots.
 * The learner here is Dev Patel, so Mentions has his name in it. */

import "@/app/corporate-v2/inbox/inbox.css";
import "@/app/corporate-v2/tools/gallery.css";
import { useEffect, useRef, useState } from "react";
import { Coach, Workstation, type ToolId } from "@/app/corporate-v2/shell/Workstation";
import { Desktop } from "@/app/corporate-v2/inbox/Desktop";
import { FIRM } from "@/app/corporate-v2/inbox/data";
import { TeamsRecapSurface, recapPickables, type RecapLine, type RecapMention, type RecapSection, type RecapTab, type RecapTask } from "@/app/corporate-v2/surfaces/teamsrecap";
import { useToolChat } from "@/app/corporate-v2/tools/useToolChat";
import type { ToolMessage } from "@/app/corporate-v2/tools/types";
import { fluentScriptedReply } from "@/app/ai-fluent/engine/scripted";
import { MONTH_END_STANDUP } from "@/app/ai-fluent/desks/finance";
import { FLUENT_MODULE_8 } from "@/app/ai-fluent/manifests/module8";
import { STATES, type StateId } from "./states";

type Spot = { prompt: string; sentences: string[]; errorIndex: number };
const SPOT = (FLUENT_MODULE_8.tracks.finance as unknown as { practises: unknown[] }).practises[1] as Spot;

const TIMES = ["0:04", "0:41", "2:15", "3:38", "5:02", "6:47", "8:30", "11:56"]; // PLACEHOLDER times
const TRANSCRIPT: RecapLine[] = MONTH_END_STANDUP.transcript!.map((l, i) => ({ id: `t${i}`, speaker: l.who, at: TIMES[i] ?? "13:00", text: l.line }));

const strip = (s: string) => s.replace(/^(Decided|Action):\s*/, "");
const NOTES: RecapSection[] = [
  { id: "recap", heading: "Debtors round before the board pack", text: MONTH_END_STANDUP.sections![0].paragraphs[0].text.replace(/^Debtors round before the board pack:\s*/, ""), at: "0:04" },
  { id: "decided", heading: "Decisions", bullets: SPOT.sentences.slice(0, 2).map(strip), at: "2:15" },
];
const TASKS: RecapTask[] = [
  { id: "a1", text: strip(SPOT.sentences[2]), owner: "Sam Whitlow" },
  { id: "a2", text: strip(SPOT.sentences[3]), owner: "Dev Patel" },
  { id: "a3", text: strip(SPOT.sentences[4]), owner: "Helen Okonkwo" },
];
const MENTIONS: RecapMention[] = [{ id: "m1", who: "Helen Okonkwo", at: TIMES[7], text: MONTH_END_STANDUP.transcript![7].line, name: "Dev" }];
const ATTENDEES = [{ name: "Helen Okonkwo" }, { name: "Sam Whitlow" }, { name: "Dev Patel" }];
const QUESTIONS = ["What are the action items?", "What are all the unresolved questions?"];

export default function RecapGallery({ initial }: { initial: StateId }) {
  const [state, setState] = useState<StateId>(initial);
  const [log, setLog] = useState("Nothing yet");
  const at = STATES.findIndex((s) => s.id === state);
  useEffect(() => {
    try {
      window.history.replaceState(null, "", `?state=${state}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [state]);
  const picks = recapPickables(NOTES, TASKS);
  return (
    <Workstation
      course="AI FLUENT"
      firm={FIRM.name}
      where="Surfaces · Teams meeting recap"
      steps={STATES.length}
      at={at}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Dev gallery" title={STATES[at].label} hint={`${at + 1} of ${STATES.length}`}>
          <div className="gal-seg" role="group" aria-label="State">
            {STATES.map((s) => (
              <button key={s.id} type="button" className={s.id === state ? "on" : ""} onClick={() => setState(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <p className="ibc-p" style={{ marginTop: 14 }}>
            <b>Last callback</b>
            <br />
            <code>{log}</code>
          </p>
        </Coach>
      }
    >
      <div className="ibx-screen">
        <div className="ibx-monitor">
          <Desktop app="teams" onApp={() => undefined} badges={{ outlook: 1, teams: 0 }}>
            <Stage key={state} state={state} log={setLog} picks={picks} />
          </Desktop>
        </div>
      </div>
    </Workstation>
  );
}

function Stage({ state, log, picks }: { state: StateId; log: (s: string) => void; picks: string[] }) {
  const tool: ToolId = state === "chatgpt" ? "chatgpt" : "copilot";
  const [tab, setTab] = useState<RecapTab>(state === "transcript" ? "transcript" : state === "mentions" ? "mentions" : "summary");
  const [open, setOpen] = useState(state === "copilot" || state === "chat" || state === "window");
  const chat = useToolChat({ reply: (p) => fluentScriptedReply(p, 1, "transcript"), onSent: (p) => log(`copilot onSend ${JSON.stringify(p)}`) });
  const seeded = useRef(false);
  useEffect(() => {
    if ((state !== "chat" && state !== "window") || seeded.current) return;
    seeded.current = true;
    const seed: ToolMessage[] = [
      { id: "u1", role: "user", text: SPOT.prompt },
      { id: "a1", role: "assistant", text: SPOT.sentences.join("\n"), sentences: SPOT.sentences, sentenceLayout: "lines" },
    ];
    chat.setMessages(seed);
  }, [state, chat]);

  return (
    <TeamsRecapSurface
      me={{ name: "Dev Patel" }}
      firmName={FIRM.name}
      meeting={{
        title: MONTH_END_STANDUP.title,
        when: "02/12/2026 09:00 - 09:14", // PLACEHOLDER date and time (the manifest says Tuesday, 14 minutes)
        seconds: 14 * 60 + 2,
        attendees: ATTENDEES,
        organiser: "Helen Okonkwo",
        recordedBy: "Helen Okonkwo",
        recordedAt: "2026-12-02 09:00 UTC",
      }}
      notes={NOTES}
      tasks={TASKS}
      mentions={MENTIONS}
      transcript={TRANSCRIPT}
      tab={tab}
      onTab={(t) => {
        log(`onTab ${t}`);
        setTab(t);
      }}
      pickable={state === "spot"}
      onPickNote={(i) => log(`onPickNote ${i}: ${picks[i]}`)}
      onTime={(t) => log(`onTime ${t}`)}
      tool={tool}
      copilot={
        open
          ? {
              messages: chat.messages,
              draft: chat.draft,
              onDraftChange: chat.setDraft,
              onSend: chat.send,
              canSend: chat.canSend,
              suggestions: QUESTIONS,
              onSuggestion: (s) => {
                log(`copilot onSuggestion ${s}`);
                chat.setDraft(s);
              },
              onPickSentence: (id, i) => log(`copilot onPickSentence ${id} ${i}: ${SPOT.sentences[i] ?? ""}`),
              onFeedback: (id, up) => log(`copilot onFeedback ${id} ${up}`),
              onViewPrompts: () => log("copilot onViewPrompts"),
            }
          : null
      }
      onCopilot={(o) => {
        log(`onCopilot ${o}`);
        setOpen(o);
      }}
      layout={state === "window" ? "window" : "main"}
      listPreview="Meeting ended: 14m 2s"
    />
  );
}
