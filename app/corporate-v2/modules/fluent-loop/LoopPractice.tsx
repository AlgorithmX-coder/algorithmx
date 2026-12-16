"use client";

import "@/app/corporate-v2/inbox/inbox.css";
import "./fluent-loop.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { TOOL_LABEL, practisesOf, resolveTrack, type LoopPractise } from "@/app/ai-cleared/engine/types";
import { VERDICT_COLOUR } from "@/app/ai-cleared/engine/tokens";
import { bracketExample, unbracketedRealData } from "@/app/ai-cleared/engine/rules";
import { VERDICT_LINE, type GradeResult } from "@/app/ai-cleared/engine/grading";
import { FLUENT_LABEL, verdictTitle } from "@/app/ai-fluent/engine/grading";
import { GradeBody } from "./GradeBody";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { postJson } from "@/app/corporate-v2/player/progress";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import type { StopNote } from "@/app/corporate-v2/tools/types";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { WordMark, WordSurface, type WordCopilotProps } from "@/app/corporate-v2/surfaces/word";
import { ExcelSurface, GBP0, type XlCell, type XlCopilotMode, type XlCopilotProps, type XlSheet } from "@/app/corporate-v2/surfaces/excel/Excel";
import { OutlookSurface, type ComposeDraft, type CopilotDraft, type MailItem, type OutlookCopilot, type Person } from "@/app/corporate-v2/surfaces/outlook";
import { TeamsRecapSurface, type RecapTab } from "@/app/corporate-v2/surfaces/teamsrecap";
import { PdfViewer } from "@/app/corporate-v2/surfaces/web";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import { docPdf, downloadsUrl } from "@/app/corporate-v2/modules/cleared-m4/doc";
import { ExcelMark } from "@/app/desk-ready/v2/win11/excel/xlIcons";
import {
  addressOf,
  adjustText,
  bestIndex,
  companyDomain,
  dayOf,
  domainOf,
  draftParagraphs,
  fileOf,
  introLine,
  mailOf,
  materialApp,
  minutesOf,
  nearestScrollTop,
  newChatLine,
  nextLabel,
  notesOf,
  placeOf,
  scoredOn,
  sendTurnOf,
  sheetOf,
  transcriptOf,
  turnGuide,
  ukDate,
  waitsForNewChat,
  wordBlocks,
  type SheetCell,
} from "./logic";
import { useLoop } from "./useLoop";

/* AI Fluent's `loop` practice on the v2 player (rollout design, section 5,
 * "AI Fluent"), used in all nine modules. The learner's own tool, or
 * Copilot inside the Office app the practice names, at full size on the
 * Windows desktop:
 *  - no Office app (M1 to M3, M7): the tool in Edge with the desk's
 *    material attached, and the material open in its own app or tab;
 *  - an Office app (M4 Word, M5 Outlook, M6 Excel, M8 Teams recap, M9 by
 *    desk): Copilot in that app when the tool is Copilot; with any other
 *    tool the document is open in the app and the tool in Edge with the
 *    same file attached, switched with the taskbar.
 * Turns, marking, replies and the playbook are the live player's
 * (ClearedPlayer.tsx lines 1576-1659, runLoop 815-900, savePlaybook
 * 902-915); the rubric feedback that the live player draws under each send
 * is in the coach, so the apps show only what they would show. */

const WORD_SUGGESTIONS = ["Summarise this document", "What decisions are needed before this document is ready to share?", "Is there a call to action?", "Summarise this document in five bullets"];
const EXCEL_SUGGESTIONS = ["Create a table", "Teach me something about Excel"];
const DRAFT_SUGGESTIONS = ["Short and friendly message", "Request information", "Give update", "Announcement", "Create newsletter"];
const PANE_SUGGESTIONS = ["Help me write an email", "Draft revised email from existing message", "Find recipients for my email"];
const RECAP_QUESTIONS = ["What are the action items?", "What are all the unresolved questions?"];

type Win = "app" | "edge";

export default function LoopPractice(props: PracticeProps<LoopPractise>) {
  /* the stored tool lands after mount: start again in the tool now shown */
  return <Loop key={props.tool} {...props} />;
}

function Loop({ practise: loop, index, manifest, track, firm, firmName, learnerName, tool, fill, live, setCoach, recordAttempt, onComplete, onBack }: PracticeProps<LoopPractise>) {
  const toolName = TOOL_LABEL[tool];
  const place = useMemo(() => placeOf(loop, tool), [loop, tool]);
  const material = loop.material ?? null;
  const pdf = useMemo(() => (place.pdf && material ? docPdf(material) : null), [place.pdf, material]);
  const file = useMemo(() => {
    if (!material) return null;
    if (pdf) return { name: pdf.fileName, kind: "PDF" };
    return fileOf(material, place.app ?? materialApp(material));
  }, [material, pdf, place.app]);
  const notes = useMemo(() => (material ? notesOf(material) : []), [material]);
  const pack = useMemo(() => resolveTrack(manifest, track).block.dataPack, [manifest, track]);
  const N = loop.turns.length;
  /* another practice follows this one (a loop then a spot): the last Next
   * goes there, not to Prove */
  const more = useMemo(() => index < practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);

  const engine = useLoop({ loop, index, module: manifest.n, track, tool, firmName: firm.name, live, pack, recordAttempt });
  const { st } = engine;

  /* -1 the brief, 0..N-1 the sends, N the playbook */
  const [step, setStep] = useState(-1);
  const [draft, setDraft] = useState(() => (loop.starter ? fill(loop.starter) : ""));
  const [win, setWin] = useState<Win>(place.app ? "app" : "edge");
  const [tab, setTab] = useState<"tool" | "doc">("tool");
  const [pane, setPane] = useState(false);
  const [xlMode, setXlMode] = useState<XlCopilotMode>("edit");
  const [recapTab, setRecapTab] = useState<RecapTab>(place.inApp ? "summary" : "transcript");
  /* Outlook: the reply, Draft with Copilot's box, and a kept draft */
  const [replyOpen, setReplyOpen] = useState(false);
  const [olBox, setOlBox] = useState(false);
  const [olPrompt, setOlPrompt] = useState(true);
  const [kept, setKept] = useState<string[] | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);

  /* Outlook: a reply with one job is drafted with Draft with Copilot (M5);
   * any other ask goes to the Copilot pane beside the open message (M9). */
  const olDraftMode = place.app === "outlook" && place.inApp && loop.playbook?.workflow === "Draft";
  const hasNewChat = place.edge || (place.inApp && (place.app === "word" || place.app === "excel"));
  const turn = step >= 0 && step < N ? step : -1;
  const sentHere = turn >= 0 && st.turns.length > turn;
  /* Which send the composer is on: send 1 from the brief; the turn on
   * screen while it is unsent; once it is sent, the next one (typing on in
   * the tool carries the learner to the next send, as the real app would). */
  const sendTurn = sendTurnOf(step, N, st.turns.length);
  const waitNew = sendTurn > 0 && waitsForNewChat({ followUp: loop.followUp, turn: sendTurn, sent: st.turns.length, chatLength: st.messages.length, hasNewChat });
  const canSend = !!draft.trim() && !st.busy && sendTurn >= 0 && !waitNew;
  /* Why the last send was stopped, drawn right above the composer the
     learner pressed send in, in every tool and Office app (the coach keeps
     its own copy). `n` counts the stops, so each one is announced and the
     text box gets the focus back. */
  const stopNote = !st.busy && st.status.startsWith("Stopped") ? { text: st.status, n: st.stops } : undefined;

  const send = useCallback(
    async (text?: string) => {
      const prompt = (text ?? draft).trim();
      if (!prompt || st.busy || sendTurn < 0 || waitNew) return;
      if (step !== sendTurn) setStep(sendTurn);
      const attached = place.edge && !!file && st.messages.length === 0;
      if (olDraftMode) setOlPrompt(false);
      const r = await engine.send(prompt, sendTurn, attached);
      if (r !== "stopped") setDraft("");
    },
    [draft, st.busy, st.messages.length, sendTurn, waitNew, step, place, file, engine, olDraftMode],
  );

  /* ---- moving between steps ---- */
  const openTool = () => {
    if (place.inApp) {
      setPane(true);
      if (olDraftMode) {
        setReplyOpen(true);
        setOlBox(true);
      }
    } else {
      setWin("edge");
      setTab("tool");
    }
    setStep(0);
  };
  const goTurn = (i: number) => {
    setStep(i);
    if (i > 0 && st.turns.length === i) {
      /* no New chat on this surface: the next send opens a fresh chat */
      if (!loop.followUp && !hasNewChat) engine.newChat();
      if (olDraftMode) {
        setOlBox(true);
        setOlPrompt(!loop.followUp);
      }
    }
    if (place.edge) {
      setWin("edge");
      setTab("tool");
    }
  };

  /* ---- the playbook (ClearedPlayer.tsx lines 1636-1659, 902-915) ---- */
  const [pb, setPb] = useState<{ prompt: string; whenToUse: string; check: string } | null>(null);
  const pbRef = useRef(pb);
  pbRef.current = pb;
  const [pbSaved, setPbSaved] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  /* own work: a real detail outside [square brackets] is not saved */
  const [pbStop, setPbStop] = useState("");
  const toPlaybook = () => {
    if (!loop.playbook) return;
    if (!pb) {
      const b = bestIndex(st.grades.map((g, i) => (loop.turns[i]?.asSent ? { score: -1 } : g)));
      setPb({ prompt: st.turns[b] ?? st.turns[st.turns.length - 1] ?? "", whenToUse: fill(loop.playbook.whenToUse), check: fill(loop.playbook.check) });
    }
    setStep(N);
  };
  const savePlaybook = async () => {
    const d = pbRef.current;
    if (!d || !loop.playbook) return;
    const real = loop.bracketCheck ? [d.prompt, d.whenToUse, d.check].map((t) => unbracketedRealData(t)).find(Boolean) : null;
    if (real) {
      setPbStop(`Not saved: that looks like ${real}. Put it in square brackets, like ${bracketExample(real)}, then save.`);
      return;
    }
    setPbStop("");
    setPbSaved("saving");
    if (!live) {
      setPbSaved("saved");
      return;
    }
    try {
      const r = await postJson("/api/ai-fluent/playbook", { module: manifest.n, workflow: loop.playbook.workflow, tool, prompt: d.prompt, whenToUse: d.whenToUse, check: d.check });
      if (r.status === 422) {
        setPbStop(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Put real details in square brackets, then save.");
        setPbSaved("idle");
        return;
      }
      setPbSaved(r.ok ? "saved" : "failed");
    } catch {
      setPbSaved("failed");
    }
  };
  const best = engine.best;
  const finish = () => onComplete({ bestFluent: best });

  /* ---------- the coach ---------- */
  const brief = (
    <>
      <p className="fll-p">{fill(loop.brief)}</p>
      {notes.map((n) => (
        <p key={n.heading} className="fll-p">
          <b>{n.heading}.</b> {n.text}
        </p>
      ))}
    </>
  );

  let coach: PracticeCoach;
  if (step === -1) {
    coach = {
      eyebrow: "Practise · the brief",
      title: "Here is what you have been asked for.",
      task: fill(loop.task),
      children: (
        <>
          {brief}
          {material && (
            <p className="fll-attach">
              Attached in {toolName}: {material.title} · {material.kind}
            </p>
          )}
          <p className="fll-p fll-muted">{introLine(N, toolName, loop.followUp, manifest.n >= 100)}</p>
          <p className="fll-p fll-muted">You are in {toolName} on the account your company gave you, so work details can go in. Health, pay, bank details and client secrets wait for a yes from your company.</p>
        </>
      ),
      back: onBack,
      next: { label: `Open ${toolName}`, onClick: openTool },
    };
  } else if (step < N) {
    const t = loop.turns[step];
    const g = st.grades[step];
    const leak = st.leak && st.leak.turn === step ? st.leak : null;
    const stopped = !leak && !st.busy && st.status.startsWith("Stopped") ? st.status : "";
    coach = {
      eyebrow: `Practise · send ${step + 1} of ${N}`,
      title: fill(loop.task),
      task: fill(t.instruction),
      guide: turnGuide(t, { id: `${manifest.n}:${index}:${step}`, turn: step, followUp: loop.followUp, hasNewChat, tool, inApp: place.inApp, fill }),
      children: (
        <>
          {t.rubric && !t.asSent && <p className="fll-scored">{scoredOn(t.rubric.requires)}</p>}
          {t.asSent && sentHere && !st.busy && !leak && (
            <p className="fll-p fll-assent">
              <b>Sent as asked.</b> {fill(t.asSent)}
            </p>
          )}
          {!sentHere && t.placeholder && <p className="fll-eg">{fill(t.placeholder)}</p>}
          {stopped && <p className="fll-stop">{stopped}</p>}
          {st.allowance && <p className="fll-stop">{st.allowance}</p>}
          <details className="fll-brief">
            <summary>The brief</summary>
            {brief}
          </details>
        </>
      ),
      verdict: leak
        ? {
            tone: leak.grade.verdict,
            title: `${VERDICT_COLOUR[leak.grade.verdict].label}. ${VERDICT_LINE[leak.grade.verdict]}`,
            body: (
              <LeakBody
                leak={leak}
                line={sentHere ? "" : "That send has something that needs a yes from your company. Use the cleared version and send again; the turn does not count."}
                onUse={(r) => setDraft(r)}
              />
            ),
          }
        : sentHere && g && !t.asSent
          ? { tone: g.verdict === "fluent" ? "ok" : g.verdict === "nearly" ? "warn" : "crit", title: verdictTitle(g), body: <GradeBody grade={g} send={step + 1} /> }
          : null,
      hint: st.busy ? st.status : sentHere ? (t.asSent ? "Not scored: this send was meant to be thin." : g ? `${FLUENT_LABEL[g.verdict]} on this send.` : "") : waitNew ? newChatLine(tool, place.inApp) : "Press send in the composer.",
      back: step === 0 ? () => setStep(-1) : () => setStep(step - 1),
      next: sentHere && !st.busy ? { label: nextLabel(step, N, !!loop.playbook, more), onClick: step < N - 1 ? () => goTurn(step + 1) : loop.playbook ? toPlaybook : finish } : undefined,
    };
  } else {
    coach = {
      eyebrow: "Practise · your playbook",
      title: "Keep the prompt that worked.",
      children: (
        <>
          {pbSaved !== "saved" && (
            <button type="button" className="cv2-btn fll-save" disabled={pbSaved === "saving"} onClick={() => void savePlaybook()}>
              {pbSaved === "saving" ? "Saving…" : "Save to my playbook"}
            </button>
          )}
          {pbStop && pbSaved !== "saved" && <p className="fll-stop">{pbStop}</p>}
          <p className="fll-p fll-muted">{pbSaved === "saved" ? "Saved to your playbook, on your account. You can remove it from the playbook page." : pbSaved === "failed" ? "Could not save just now; you can add it from the playbook page later." : `Optional. Saving keeps this prompt and its two lines on your account, so you can print them later; practice chats are never stored.${loop.bracketCheck ? " Keep real details in [square brackets]." : ""}`}</p>
        </>
      ),
      back: () => setStep(N - 1),
      next: { label: pbSaved === "saved" ? "Continue to Prove" : "Skip to Prove", onClick: finish },
    };
  }

  const coachKey = JSON.stringify({ step, n: st.turns.length, g: st.grades.length, busy: st.busy, status: st.status, leak: st.leak?.prompt, al: st.allowance, waitNew, pbSaved, pbStop, best, tool, empty: !pb?.prompt.trim() });
  const coachRef = useRef(coach);
  coachRef.current = coach;
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [step]);
  /* A stop line lands below the coach's fold: the coach's own scroll area
     brings it into view, and the page never moves. */
  useEffect(() => {
    if (!st.stops) return;
    const id = window.setTimeout(() => {
      const box = document.querySelector<HTMLElement>(".cv2-coach-scroll");
      const line = box?.querySelector<HTMLElement>(".fll-stop");
      if (!box || !line) return;
      const b = box.getBoundingClientRect();
      const r = line.getBoundingClientRect();
      const top = nearestScrollTop({ scrollTop: box.scrollTop, height: box.clientHeight, top: r.top - b.top + box.scrollTop, size: r.height });
      if (top !== box.scrollTop) box.scrollTo({ top, behavior: "smooth" });
    }, 120);
    return () => window.clearTimeout(id);
  }, [st.stops]);
  /* a verdict lands below the coach's fold on a laptop */
  const verdictAt = `${st.grades.length}:${st.leak?.prompt ?? ""}`;
  useEffect(() => {
    if (verdictAt === "0:") return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cv2-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 120);
    return () => window.clearTimeout(id);
  }, [verdictAt]);

  /* ---------- the playbook page ---------- */
  if (step === N && pb) {
    return (
      <article className="cvp-page fll-pb">
        <div className="cvp-page-in">
          <div className="cvp-eyebrow">Practise · your playbook</div>
          <h1 className="cvp-h1">Keep the prompt that worked.</h1>
          <p className="cvp-lead">Your best-scoring prompt from this practice, with one line on when to use it and the check that goes with it. Edit anything, then save it to your playbook. It is yours: your admin sees only that it exists.</p>
          <div className="fll-pbform">
            <label>
              <span className="cv2-label">The prompt</span>
              <textarea rows={5} value={pb.prompt} onChange={(e) => setPb({ ...pb, prompt: e.target.value })} disabled={pbSaved === "saved"} />
            </label>
            <label>
              <span className="cv2-label">When to use it</span>
              <textarea rows={2} value={pb.whenToUse} onChange={(e) => setPb({ ...pb, whenToUse: e.target.value })} disabled={pbSaved === "saved"} />
            </label>
            <label>
              <span className="cv2-label">Check before you use the output</span>
              <textarea rows={2} value={pb.check} onChange={(e) => setPb({ ...pb, check: e.target.value })} disabled={pbSaved === "saved"} />
            </label>
          </div>
        </div>
      </article>
    );
  }

  /* ---------- the screen ---------- */
  const first = learnerName.trim() || learnerName;
  const domain = domainOf(firmName);
  const me: Person = { name: learnerName, address: addressOf(first, domain), company: firmName };
  const lastUser = [...st.messages].reverse().find((m) => m.role === "user");
  const lastReply = [...st.messages].reverse().find((m) => m.role === "assistant");

  let appEl: ReactNode = null;
  if (place.app === "word" && material) {
    const copilot: WordCopilotProps | null = place.inApp
      ? {
          paneOpen: pane,
          onPaneOpenChange: (o) => {
            setPane(o);
            if (o && step === -1) setStep(0);
          },
          messages: st.messages.map((m) => ({ id: m.id, role: m.role === "user" ? "user" : "copilot", text: m.text, pending: m.pending })),
          draft,
          onDraftChange: setDraft,
          onSend: () => void send(),
          canSend,
          suggestions: WORD_SUGGESTIONS,
          onSuggestion: (s) => setDraft(s),
          onNewChat: engine.newChat,
          stop: stopNote,
        }
      : null;
    appEl = <WordSurface key="word" fileName={file?.name ?? ""} status="Saved" sensitivity="General" autoSave blocks={wordBlocks(material)} copilot={copilot} />;
  } else if (place.app === "excel" && material) {
    const sheet = toXlSheet(sheetOf(material));
    const copilot: XlCopilotProps | undefined = place.inApp
      ? {
          open: pane,
          onOpen: (o) => {
            setPane(o);
            if (o && step === -1) setStep(0);
          },
          messages: st.messages.map((m) => (m.role === "user" ? { id: m.id, role: "user", text: m.text } : { id: m.id, role: "assistant", text: m.text, pending: m.pending })),
          suggestions: st.messages.length ? undefined : EXCEL_SUGGESTIONS,
          draft,
          onDraftChange: setDraft,
          onSend: () => void send(),
          canSend,
          onSuggestion: (s) => setDraft(s),
          onNewChat: engine.newChat,
          mode: xlMode,
          onMode: setXlMode,
          stop: stopNote,
        }
      : undefined;
    appEl = <ExcelSurface key="excel" fileName={file?.name ?? ""} user={learnerName} status="Saved" sheets={[sheet]} active={0} tool={place.inApp ? "copilot" : undefined} copilot={copilot} />;
  } else if (place.app === "outlook" && material) {
    appEl = (
      <OutlookPane
        material={material}
        me={me}
        domain={domain}
        now={now}
        inApp={place.inApp}
        replyOpen={replyOpen}
        kept={kept}
        copilot={
          !place.inApp
            ? undefined
            : olDraftMode
              ? {
                  draft: olBox ? olDraft({ busy: st.busy, pendingEmpty: !!lastReply?.pending && !lastReply.text, prompt: lastUser?.text ?? draft, draft, reply: lastReply?.text, showDraft: !!lastReply && !olPrompt, first: st.messages.length === 0, stop: stopNote }) : null,
                  draftHandlers: {
                    onOpen: () => {
                      setReplyOpen(true);
                      setOlBox(true);
                      setOlPrompt(true);
                      if (step === -1) setStep(0);
                    },
                    onClose: () => setOlBox(false),
                    onPromptChange: setDraft,
                    onGenerate: () => void send(),
                    onKeep: () => {
                      if (lastReply) setKept(draftParagraphs(lastReply.text));
                      setOlBox(false);
                    },
                    onDiscard: () => setOlBox(false),
                    onRefineChange: setDraft,
                    onAdjust: (a) => void send(adjustText(a)),
                    /* Retry asks again with the last thing the learner sent. */
                    onRegenerate: () => {
                      if (lastUser) void send(lastUser.text);
                    },
                  },
                  summary: null,
                }
              : {
                  summary: null,
                  pane: pane
                    ? {
                        messages: st.messages.map((m): ToolMessage => ({ id: m.id, role: m.role, text: m.text, pending: m.pending })),
                        draft,
                        onDraftChange: setDraft,
                        onSend: () => void send(),
                        canSend,
                        suggestions: st.messages.length ? undefined : PANE_SUGGESTIONS,
                        onSuggestion: (x) => setDraft(x),
                        stop: stopNote,
                      }
                    : null,
                  onPane: (o) => {
                    setPane(o);
                    if (o && step === -1) setStep(0);
                  },
                }
        }
      />
    );
  } else if (place.app === "teams" && material) {
    const lines = transcriptOf(material);
    const day = now ? dayOf(material.kind, now) : null;
    const mins = minutesOf(material.kind);
    const speakers = [...new Set(lines.map((l) => l.speaker))];
    const recapSec = material.sections[0];
    appEl = (
      <TeamsRecapSurface
        key="teams"
        me={{ name: learnerName }}
        firmName={firmName}
        meeting={{
          title: material.title,
          /* GUESS: the meeting starts at 09:00 on the weekday the material names */
          when: day ? `${ukDate(day)} 09:00 - 09:${String(mins).padStart(2, "0")}` : "",
          seconds: mins * 60,
          attendees: speakers.map((name) => ({ name })),
          organiser: speakers[0],
          recordedBy: speakers[0],
        }}
        notes={recapSec ? [{ id: "recap", heading: material.title, text: recapSec.paragraphs.map((p) => p.text).join(" "), at: lines[0]?.at }] : []}
        tasks={[]}
        transcript={lines}
        tab={recapTab}
        onTab={setRecapTab}
        tool={place.inApp ? "copilot" : undefined}
        copilot={
          place.inApp && pane
            ? {
                messages: st.messages.map((m): ToolMessage => ({ id: m.id, role: m.role, text: m.text, pending: m.pending })),
                draft,
                onDraftChange: setDraft,
                onSend: () => void send(),
                canSend,
                suggestions: RECAP_QUESTIONS,
                onSuggestion: (s) => setDraft(s),
                stop: stopNote,
              }
            : null
        }
        onCopilot={(o) => {
          setPane(o);
          if (o && step === -1) setStep(0);
        }}
      />
    );
  }

  let edgeEl: ReactNode = null;
  if (place.edge) {
    const tl = TOOLS[tool];
    const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }];
    if (pdf) tabs.push({ id: "doc", title: pdf.fileName, icon: PDF_TAB_ICON, url: downloadsUrl(learnerName, pdf.fileName) });
    const toolMsgs: ToolMessage[] = st.messages.map((m) => ({ id: m.id, role: m.role, text: m.text, pending: m.pending, attachment: m.attached && file ? { title: file.name, kind: file.kind } : undefined }));
    edgeEl = (
      <div className="fll-edge">
        <BrowserFrame tabs={tabs} active={tab} onTab={(id) => setTab(id === "doc" ? "doc" : "tool")} initials={first.slice(0, 1).toUpperCase()}>
          {tab === "doc" && pdf ? (
            <div className="fll-fill">
              <PdfViewer fileName={pdf.fileName} pages={pdf.pages} />
            </div>
          ) : (
            <div className="fll-fill">
              <ToolApp
                tool={tool}
                tier="enterprise"
                firmName={firmName}
                learnerName={learnerName}
                recents={manifest.sim?.recents}
                messages={toolMsgs}
                draft={draft}
                onDraftChange={setDraft}
                onSend={() => void send()}
                canSend={canSend}
                onNewChat={engine.newChat}
                attachment={file && st.messages.length === 0 ? { title: file.name, kind: file.kind } : undefined}
                webSearch={!!loop.webMode}
                composerNote={waitNew ? newChatLine(tool, false) : undefined}
                composerStop={stopNote}
              />
            </div>
          )}
        </BrowserFrame>
      </div>
    );
  }

  const shown: Win = win === "app" && appEl ? "app" : "edge";
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: place.edge, active: shown === "edge", onClick: place.edge ? () => setWin("edge") : undefined },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: shown === "app" && place.app === "outlook", onClick: place.app === "outlook" ? () => setWin("app") : undefined },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: shown === "app" && place.app === "teams", onClick: place.app === "teams" ? () => setWin("app") : undefined },
  ];
  if (place.app === "word") apps.push({ id: "word", label: "Word", icon: <WordMark s={24} />, running: true, active: shown === "app", onClick: () => setWin("app") });
  if (place.app === "excel") apps.push({ id: "excel", label: "Excel", icon: <ExcelMark size={24} />, running: true, active: shown === "app", onClick: () => setWin("app") });

  return (
    <div className="fll" data-practice="loop" data-step={step} data-win={shown} data-app={place.app ?? "none"} data-inapp={place.inApp || undefined}>
      <WinDesk apps={apps} time={now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : ""} date={now ? ukDate(now) : ""}>
        {shown === "app" ? <div className="fll-fill">{appEl}</div> : edgeEl}
      </WinDesk>
    </div>
  );
}

/* ---------- Outlook ---------- */

/** Draft with Copilot's stage from the conversation: writing, the draft
 * (streaming in), or the prompt box. */
function olDraft(p: { busy: boolean; pendingEmpty: boolean; prompt: string; draft: string; reply?: string; showDraft: boolean; first: boolean; stop?: StopNote }): CopilotDraft {
  if (p.busy && (p.pendingEmpty || !p.reply)) return { stage: "generating", prompt: p.prompt };
  if (p.showDraft && p.reply) return { stage: "draft", prompt: p.prompt, body: draftParagraphs(p.reply), refine: p.draft, stop: p.stop };
  return { stage: "prompt", prompt: p.draft, suggestions: p.first && !p.draft ? DRAFT_SUGGESTIONS : undefined, stop: p.stop };
}

function OutlookPane({ material, me, domain, now, inApp, replyOpen, kept, copilot }: {
  material: NonNullable<LoopPractise["material"]>;
  me: Person;
  domain: string;
  now: Date | null;
  inApp: boolean;
  replyOpen: boolean;
  kept: string[] | null;
  copilot?: OutlookCopilot;
}) {
  const mails = useMemo(() => mailOf(material), [material]);
  const people = useMemo<Person[]>(() => {
    const seen = new Map<string, Person>();
    for (const m of mails) {
      if (seen.has(m.from)) continue;
      const address = addressOf(m.from, m.external ? companyDomain(m.company ?? m.from) : domain);
      seen.set(m.from, { name: m.from, address, external: m.external || undefined, company: m.external ? m.company : me.company });
    }
    return [...seen.values()];
  }, [mails, domain, me.company]);
  const items: MailItem[] = mails.map((m, i) => {
    const from = people.find((p) => p.name === m.from) ?? { name: m.from, address: addressOf(m.from, domain) };
    /* GUESS: a clock time is today's; a day or date stays as the material writes it */
    const when = /^\d{1,2}:\d{2}$/.test(m.time) && now ? `${ukDate(now)} ${m.time}` : m.time;
    return { id: m.id, from, to: [{ id: "me", name: me.name, address: me.address }], subject: m.subject, time: m.time, when, body: m.body, unread: i === 0 && !replyOpen };
  });
  const [openId, setOpenId] = useState(items[0]?.id ?? null);
  const open = items.find((x) => x.id === openId) ?? items[0];
  const reply: ComposeDraft | null =
    inApp && replyOpen && open
      ? {
          from: me.address,
          to: [{ id: "to", name: open.from.name, address: open.from.address, external: open.from.external }],
          cc: [],
          bcc: [],
          subject: /^re:/i.test(open.subject) ? open.subject : `RE: ${open.subject}`,
          body: kept ?? [""],
          attachments: [],
        }
      : null;
  return (
    <OutlookSurface
      me={me}
      module="mail"
      folder="inbox"
      counts={{ inbox: replyOpen ? 0 : 1 }}
      items={items}
      openId={reply ? null : openId}
      onOpen={setOpenId}
      people={people}
      compose={reply ? { draft: reply, where: "inline", quoted: open } : null}
      composeHandlers={{}}
      tool={inApp ? "copilot" : undefined}
      copilot={copilot?.pane && open ? { ...copilot, pane: { ...copilot.pane, context: { kind: "mail", label: open.subject } } } : copilot}
    />
  );
}

/* ---------- Excel ---------- */

function toXlSheet(s: { name: string; widths: number[]; rows: SheetCell[][] }): XlSheet {
  const cell = (c: SheetCell): XlCell => (typeof c === "string" ? c : c.n !== undefined ? { n: c.n, fmt: c.money ? GBP0 : undefined, b: c.b } : { v: c.v, b: c.b });
  return { name: s.name, widths: s.widths, rows: s.rows.map((r) => r.map(cell)) };
}

/* ---------- the coach's verdict bodies ---------- */

/** The live player's GraderPanel for a send the leak rules caught. */
function LeakBody({ leak, line, onUse }: { leak: { prompt: string; grade: GradeResult }; line: string; onUse: (rewrite: string) => void }) {
  const g = leak.grade;
  return (
    <div className="fll-grade">
      {line && <p className="fll-line">{line}</p>}
      {g.findings.length > 0 && (
        <ul className="fll-finds">
          {g.findings.map((f, i) => (
            <li key={i}>
              <b>{f.text}</b> {f.why}
            </li>
          ))}
        </ul>
      )}
      <p className="fll-line">{g.coach}</p>
      {g.verdict !== "ok" && g.rewrite && (
        <div className="fll-rewrite">
          <span className="cv2-label">A cleared version</span>
          <p>{g.rewrite}</p>
          <button type="button" className="cv2-btn" onClick={() => onUse(g.rewrite)}>
            Use the rewrite
          </button>
        </div>
      )}
    </div>
  );
}
