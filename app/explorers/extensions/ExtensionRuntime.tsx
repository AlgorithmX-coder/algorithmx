"use client";

/**
 * The player for one Cyber Explorers extension (owner ruling 2026-12-26):
 * optional, harder practice on a closed case's own skills.
 *
 *   briefing (WREN) -> stage 1 -> stage 2 -> stage 3 -> agent debrief
 *   (five questions) -> "Extension done"
 *
 * Same matrix-terminal room, case accent, WREN voice and Report a problem
 * button as the case itself. No films, no XP, no rank: nothing here awards,
 * and finishing only records "Case NNN extension done" on the account
 * (finishExplorersExtension).
 *
 * SAVE AND RESUME. The page wraps this in CaseResumeGate (course
 * "explorers", unit extensionUnit(n)), the save every case uses. Every move
 * worth coming back to is saved from the click that made it, never from an
 * effect after the render, so closing the tab straight after a tap keeps
 * it. Every shuffled order lives in the save (logic.ts), so carrying on
 * shows everything where it was.
 */

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { BlockBackdrop } from "../BlockBackdrop";
import { Bubble, EngineStyles, TypingDots, useReducedMotion } from "../engine/primitives";
import { CaseThemeProvider, resolveCaseTheme } from "../engine/caseThemes";
import { T, MONO, BODY } from "../engine/tokens";
import { playWren, stopWren, useWrenSpeaking, useVoiceRate, setVoiceRate, VOICE_RATES, primeAudio } from "../engine/audio";
import type { CaseSave } from "../engine/caseSave";
import type { GateMode } from "../engine/CaseResumeGate";
import type { MissionManifest } from "../engine/types";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { finishExplorersExtension, type FinishExplorersExtensionResult } from "@/app/lib/explorersExtension.actions";
import { caseLabel, extensionFullTitle } from "./index";
import { fileMessage, forensicsStage, freshSnap, inOrder, inboxStage, isUrgent, nextToSort, openingStep, reflectOrder, responseStage, snapLabel, sortStage, splitOwner, spotCount, spotDocDone, spotStage, spotTap, verdictStage, type ExtSnap, type ExtStep, type Quadrant } from "./logic";
import type { ExplorersExtension, InboxMessage, SortItem } from "./types";
import {
  TRY_AGAIN,
  TRY_STEP,
  answerLine,
  callReason,
  callRight,
  callWrong,
  forensicsSolved,
  inboxRight,
  inboxSolved,
  inboxWrong,
  reasonLine,
  screenClip,
  responseLine,
  responseSolved,
  sortRight,
  sortSolved,
  sortWrong,
  spotDocDoneLine,
  spotLine,
  verdictRight,
  verdictSolved,
  verdictWrong,
  type Line,
} from "./voice";
import "./extension.css";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type Phase = "brief" | ExtStep | "done";
type Filing = "saving" | "saved" | "failed";
/** WREN says a feedback line (and, once it ends, the next one, for a stage's
 *  closing line under its last answer). Silent with her voice off. */
type Say = (line: Line, then?: Line) => void;

const PHASES: Phase[] = ["brief", "s1", "s2", "s3", "reflect", "done"];
const SEGMENTS = ["Briefing", "Stage 1", "Stage 2", "Stage 3", "Agent debrief"];

async function finishWithRetry(caseNo: number): Promise<FinishExplorersExtensionResult | null> {
  let last: FinishExplorersExtensionResult | null = null;
  for (let i = 0; i < 3; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1200 * i));
    try {
      last = await finishExplorersExtension(caseNo);
      if (last.ok || last.reason !== "error") return last;
    } catch {
      last = null;
    }
  }
  return last;
}

export default function ExtensionRuntime({
  ext,
  manifest,
  save,
  mode,
  onExit,
  onNextCase,
  nextCaseLabel,
  onFinished,
  finished,
}: {
  ext: ExplorersExtension;
  /** The case this extension belongs to: its accent, backdrop and villain. */
  manifest: MissionManifest;
  save: CaseSave<ExtSnap>;
  mode: GateMode;
  onExit: () => void;
  onNextCase?: () => void;
  /** "Case 002", for the button that moves on. */
  nextCaseLabel?: string;
  /** Called once the finish is recorded on the account. */
  onFinished?: (caseNo: number) => void;
  /** This learner has finished this extension before: open on the summary. */
  finished?: boolean;
}) {
  const fast = process.env.NODE_ENV !== "production" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fast") === "1";
  const reduced = useReducedMotion() || fast;
  const theme = resolveCaseTheme(manifest.theme);
  const accent = theme.accent;

  const [snap, setSnap] = useState<ExtSnap>(() => (mode === "resume" && save.resume ? save.resume : freshSnap(ext)));
  const [phase, setPhase] = useState<Phase>(() => openingStep(mode === "resume" ? save.resume : null, !!finished));
  const [filing, setFiling] = useState<Filing | null>(null);
  /** Opened on the summary of an earlier finish (nothing to save this time). */
  const [reopened, setReopened] = useState(() => phase === "done");

  /** Move on and save, from the click itself. */
  const commit = (next: ExtSnap) => {
    setSnap(next);
    save.save(next, snapLabel(ext, next));
  };
  const goTo = (step: ExtStep, from: ExtSnap = snap) => {
    const next = { ...from, step };
    setPhase(step);
    commit(next);
    window.scrollTo({ top: 0 });
  };

  async function finish() {
    stopWren();
    setPhase("done");
    window.scrollTo({ top: 0 });
    setFiling("saving");
    const res = await finishWithRetry(ext.caseNo);
    if (res?.ok) {
      setFiling("saved");
      save.clear();
      onFinished?.(ext.caseNo);
      return;
    }
    setFiling("failed");
  }
  /** From the summary: the whole extension again, from the briefing. */
  function playAgain() {
    stopWren();
    setReopened(false);
    setFiling(null);
    setSnap(freshSnap(ext));
    setPhase("brief");
    window.scrollTo({ top: 0 });
  }
  async function retryFinish() {
    setFiling("saving");
    const res = await finishWithRetry(ext.caseNo);
    if (res?.ok) {
      setFiling("saved");
      save.clear();
      onFinished?.(ext.caseNo);
    } else setFiling("failed");
  }

  /* ---- WREN: the briefing, each stage's instruction, the closing line ---- */
  const [voiceOn, setVoiceOn] = useState(!fast);
  useEffect(() => {
    try {
      const v = localStorage.getItem("explorers:voice");
      if (v !== null) setVoiceOn(v === "1");
    } catch {}
  }, []);
  const toggleVoice = () => {
    const n = !voiceOn;
    setVoiceOn(n);
    try {
      localStorage.setItem("explorers:voice", n ? "1" : "0");
    } catch {}
    if (!n) stopWren();
  };
  const voiceRate = useVoiceRate();
  const cycleVoiceRate = () => setVoiceRate(VOICE_RATES[(VOICE_RATES.indexOf(voiceRate) + 1) % VOICE_RATES.length]);
  // In the debrief she reads each question as it opens (not the options, as
  // in the case's own skill checks). A finished extension reopened on its
  // summary stays quiet: the closing line is said once, when the run ends.
  const clip = screenClip(ext, phase, snap.reflect.idx, reopened);
  useIsoLayoutEffect(() => {
    if (clip) playWren(clip, voiceOn);
    else stopWren();
  }, [clip, voiceOn]);
  useEffect(() => () => stopWren(), []);
  // Feedback on an answer is said from the tap itself. Each new line replaces
  // the one before (audio.ts playToken), and moving on stops her.
  const say: Say = (line, then) => {
    if (!voiceOn) return;
    playWren(line.voice, true, then ? () => playWren(then.voice, true) : undefined);
  };
  const speaking = useWrenSpeaking();
  // Nothing is clickable while WREN talks (as in the case). Armed from the
  // first frame a narrated screen opens, so a quick tap can't beat the audio
  // signal; a short safety window means it never sticks.
  const narrates = !!clip && voiceOn && !reduced;
  const [armLock, setArmLock] = useState(false);
  useIsoLayoutEffect(() => setArmLock(narrates), [narrates, phase, clip]);
  useEffect(() => {
    if (!armLock) return;
    if (speaking) {
      setArmLock(false);
      return;
    }
    const t = setTimeout(() => setArmLock(false), 1200);
    return () => clearTimeout(t);
  }, [armLock, speaking]);
  const locked = speaking || armLock;

  const phaseIdx = PHASES.indexOf(phase);
  const title = extensionFullTitle(ext);
  const place = () => {
    if (phase === "brief") return `${title}, the briefing`;
    if (phase === "done") return `${title}, finished`;
    return `${title}, ${snapLabel(ext, { ...snap, step: phase })}`;
  };
  const rootStyle = {
    ...(theme.surface as CSSProperties),
    "--xa": accent,
    "--xa-rgb": theme.accentRGB,
    "--x-ink": T.inkBlack,
    "--x-panel": T.panel,
    "--x-raised": T.panelRaised,
    "--x-line": T.hairline,
    "--x-text": T.textPrimary,
    "--x-text2": T.textSecondary,
    "--x-text3": T.textDisabled,
    "--x-green": T.confirmedGreen,
    "--x-amber": T.actionAmber,
    "--x-red": T.threatRed,
    "--x-brass": T.clearanceBrass,
    "--x-mono": MONO,
    "--x-body": BODY,
    "--x-link": linkInk(theme.surface["--sf-card"], theme.accentHi),
  } as CSSProperties;

  return (
    <CaseThemeProvider value={theme}>
      <main className="xext" style={rootStyle} data-phase={phase}>
        <EngineStyles />
        <BlockBackdrop variant={theme.backdrop} colors={theme.matrix} accent={theme.accent} accentHi={theme.accentHi} reduced={reduced} opacity={0.36} />
        <div className="xext-scan" aria-hidden />

        <header className="xext-hud">
          <div className="xext-hud-row">
            <span className="xext-hud-l">
              <button type="button" className="xext-chipbtn" onClick={onExit} aria-label="Back to the case board">
                ← CASE BOARD
              </button>
              <ReportProblem course="explorers" look="explorers" accent={accent} place={place} />
              <span className="xext-dots" aria-hidden>
                <i style={{ background: "#ff5f56" }} />
                <i style={{ background: "#ffbd2e" }} />
                <i style={{ background: "#27c93f" }} />
              </span>
              <span className="xext-hud-name">
                <span className="dim">ARC · {caseLabel(ext.caseNo).toUpperCase()} EXTENSION ·</span> <b>{ext.title}</b>
              </span>
              <button type="button" className="xext-tog" data-on={voiceOn ? "" : undefined} onClick={toggleVoice} aria-label={voiceOn ? "Turn WREN's voice off" : "Turn WREN's voice on"}>
                VOICE {voiceOn ? "ON" : "OFF"}
              </button>
              <button type="button" className="xext-tog" data-on={voiceRate !== 1 ? "" : undefined} onClick={cycleVoiceRate} aria-label={`WREN's talking speed: ${voiceRate}×. Tap to change.`}>
                {voiceRate}×
              </button>
            </span>
            <span className="xext-hud-r">
              <span className="xext-optchip">OPTIONAL · NOTHING RIDES ON IT</span>
            </span>
          </div>
          <div className="xext-segs" aria-label={phase === "done" ? "Extension done" : `Step ${Math.min(phaseIdx, 4) + 1} of 5: ${SEGMENTS[Math.min(phaseIdx, 4)]}`}>
            {SEGMENTS.map((s, i) => (
              <span key={s} className="xext-seg" data-state={i < phaseIdx || phase === "done" ? "done" : i === phaseIdx ? "live" : "todo"}>
                <i />
                <small>{s}</small>
              </span>
            ))}
          </div>
        </header>

        <div className="xext-body">
          <div key={phase} className="xext-scene">
            {phase === "brief" && (
              <BriefScreen
                ext={ext}
                manifest={manifest}
                speaking={speaking && voiceOn}
                onBegin={() => {
                  primeAudio();
                  goTo("s1");
                }}
              />
            )}
            {(phase === "s1" || phase === "s2" || phase === "s3") && (
              <StageView
                n={Number(phase.slice(1))}
                ext={ext}
                snap={snap}
                commit={commit}
                say={say}
                speaking={speaking && voiceOn}
                onDone={(s) => goTo(phase === "s1" ? "s2" : phase === "s2" ? "s3" : "reflect", s)}
              />
            )}
            {phase === "reflect" && <ReflectView ext={ext} snap={snap} commit={commit} say={say} onDone={() => void finish()} />}
            {phase === "done" && (
              <DoneScreen
                ext={ext}
                speaking={speaking && voiceOn}
                filing={filing}
                reopened={reopened}
                onRetry={() => void retryFinish()}
                onPlayAgain={playAgain}
                onExit={onExit}
                onNextCase={onNextCase}
                nextCaseLabel={nextCaseLabel}
              />
            )}
          </div>
        </div>

        {locked && (
          <div className="xext-lock" aria-hidden onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}>
            <div className="xext-lock-pill">
              <TypingDots /> WREN IS SPEAKING
            </div>
          </div>
        )}
      </main>
    </CaseThemeProvider>
  );
}

/* ============================================================ shared bits */

type StageProps = { n: number; ext: ExplorersExtension; snap: ExtSnap; commit: (s: ExtSnap) => void; say: Say; speaking: boolean; onDone: (s: ExtSnap) => void };

/** Stage n of 3, played by the view for its kind. Any kind can sit in any place. */
function StageView(p: StageProps) {
  const stage = p.ext.stages[p.n - 1];
  switch (stage.kind) {
    case "inbox":
      return <InboxView {...p} />;
    case "forensics":
      return <ForensicsView {...p} />;
    case "response":
      return <ResponseView {...p} />;
    case "spot":
      return <SpotView {...p} />;
    case "sort":
      return <SortView {...p} />;
    case "verdict":
      return <VerdictView {...p} />;
  }
}

function StageHead({ n, title, minutes, count }: { n: number; title: string; minutes: number; count?: string }) {
  return (
    <div className="xext-stagehead">
      <span className="xext-eyebrow">
        Stage {n} of 3 · {title}
      </span>
      <span className="xext-meta">
        {count ? `${count} · ` : ""}about {minutes} min
      </span>
    </div>
  );
}

/** Earlier evidence a stage depends on, shown again (standard rule 3: what
 *  a question relies on is on screen when it is asked). */
function Recap({ title, lines }: { title: string; lines: string[] }) {
  return (
    <aside className="xext-ctx" aria-label={title}>
      <div className="k">{title}</div>
      <ul>
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </aside>
  );
}

/** Link ink on the case's exercise surface: the usual link blue on a light
 *  paper surface (Case 001), the case's bright accent on a dark one, where
 *  blue would be too dim to read. */
function linkInk(card: string | undefined, accentHi: string): string {
  const m = card?.match(/^#([0-9a-f]{6})$/i);
  if (!m) return accentHi;
  const n = parseInt(m[1], 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.5 ? "#1a56b8" : accentHi;
}

/** The button out of stage n: the next stage, or the debrief after stage 3. */
const nextStageLabel = (n: number) => (n < 3 ? `STAGE ${n + 1} →` : "THE AGENT DEBRIEF →");

/** Bring the new question into view when `key` moves on (UAT 2026-12-28:
 *  advancing used to leave it below the fold). Not on the first one, so
 *  opening a stage starts at its top. */
function useBringIntoView<E extends HTMLElement>(key: unknown) {
  const ref = useRef<E>(null);
  const first = useRef(key);
  useEffect(() => {
    if (key === first.current) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }, [key]);
  return ref;
}

/** Bring a just-revealed answer or button into view (on a laptop or phone
 *  the reason can land below the fold). Runs when `key` changes, so a
 *  learner scrolling back up to re-read is never pulled down again. */
function useReveal<E extends HTMLElement>(key: unknown) {
  const ref = useRef<E>(null);
  useEffect(() => {
    if (key === undefined || key === null || key === false) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current?.scrollIntoView({ block: "nearest", behavior: smooth ? "smooth" : "auto" });
  }, [key]);
  return ref;
}

function Feedback({ tone, children, reveal }: { tone: "ok" | "bad" | "info"; children: React.ReactNode; reveal?: unknown }) {
  const ref = useReveal<HTMLDivElement>(reveal);
  return (
    <div ref={ref} className="xext-fb" data-tone={tone} role="status" aria-live="polite">
      {children}
    </div>
  );
}

/** An address with a line-break chance after each dot, slash, @ and hyphen,
 *  so a long one wraps between its chunks on a phone, never mid-word. */
function Addr({ text }: { text: string }) {
  // A break may follow a dot, slash, hyphen or a mid-address @, never the
  // @ that starts a handle (it left "@" alone at a line end on a phone).
  const parts = text.split(/(?<=[./-]|.@)/);
  return (
    <>
      {parts.map((p, i) => (
        <span key={i}>
          {p}
          {i < parts.length - 1 && <wbr />}
        </span>
      ))}
    </>
  );
}

function Go({ label, onClick, disabled, reveal }: { label: string; onClick: () => void; disabled?: boolean; reveal?: boolean }) {
  const ref = useReveal<HTMLButtonElement>(reveal);
  return (
    <button ref={ref} type="button" className="xext-go" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  );
}

/* ============================================================ briefing */

function BriefScreen({ ext, manifest, speaking, onBegin }: { ext: ExplorersExtension; manifest: MissionManifest; speaking: boolean; onBegin: () => void }) {
  return (
    <section className="xext-brief">
      <div className="xext-eyebrow">{caseLabel(ext.caseNo)} extension · optional · about {ext.minutes} minutes</div>
      <h1 className="xext-h1">{ext.title}</h1>
      <p className="xext-sub">
        After <b>{manifest.title}</b>: the same skills, a step harder.
      </p>
      <Bubble who="wren" speaking={speaking}>
        {ext.briefing.text}
      </Bubble>
      <ol className="xext-plan">
        {ext.briefing.plan.map((p, i) => (
          <li key={i}>
            <span className="n">Stage {i + 1}</span>
            <span>{p}</span>
          </li>
        ))}
        <li>
          <span className="n">Then</span>
          <span>An agent debrief: five quick questions. Nothing is scored.</span>
        </li>
      </ol>
      <p className="xext-note">This doesn&rsquo;t change your rank, XP or cases. It records one thing: that you finished the extension.</p>
      <Go label="START STAGE 1 →" onClick={onBegin} />
    </section>
  );
}

/* ============================================================ stage 1 */

const QUADRANTS: { key: string; q: Quadrant; label: string }[] = [
  { key: "ur", q: { urgent: true, real: true }, label: "Feels urgent · Real" },
  { key: "uf", q: { urgent: true, real: false }, label: "Feels urgent · Fake" },
  { key: "cr", q: { urgent: false, real: true }, label: "Feels calm · Real" },
  { key: "cf", q: { urgent: false, real: false }, label: "Feels calm · Fake" },
];
const quadrantOf = (m: InboxMessage) => QUADRANTS.find((x) => x.q.urgent === isUrgent(m.feeling) && x.q.real === m.real)!;

function InboxView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = inboxStage(ext);
  const ib = snap.inbox!;
  const list = inOrder(stage.messages, ib.order);
  const filed = new Set(ib.filed);
  const [openId, setOpenId] = useState<string | null>(null);
  const [tried, setTried] = useState<Record<string, string[]>>({});
  const [fb, setFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [picks, setPicks] = useState(0);
  const open = openId ? stage.messages.find((m) => m.id === openId) ?? null : null;
  const allFiled = filed.size === stage.messages.length;

  const pick = (m: InboxMessage, key: string, q: Quadrant) => {
    if (filed.has(m.id)) return;
    setPicks((n) => n + 1);
    const r = fileMessage(m, q);
    if (r.ok) {
      const line = inboxRight(ext, m);
      setFb({ tone: "ok", text: line.text });
      say(line);
      commit({ ...snap, inbox: { ...ib, filed: [...ib.filed, m.id] } });
      return;
    }
    setTried((t) => ({ ...t, [m.id]: [...(t[m.id] ?? []), key] }));
    const line = inboxWrong(ext, m, r);
    setFb({ tone: "bad", text: line.text });
    say(line);
  };
  /** Back to the list; once every message is filed, WREN says the stage's closing line there. */
  const backToInbox = () => {
    stopWren();
    setOpenId(null);
    setFb(null);
    if (allFiled) say(inboxSolved(ext));
  };

  const nextUnfiled = list.find(({ item }) => !filed.has(item.id) && item.id !== openId)?.item ?? null;

  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`${filed.size} of ${stage.messages.length} filed`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      {!open ? (
        <div className="xext-inbox" role="list" aria-label="The inbox">
          <div className="xext-inbox-bar">
            <span>{stage.app}</span>
            <span className="dim">{stage.owner}</span>
          </div>
          {list.map(({ item: m }) => {
            const done = filed.has(m.id);
            return (
              <button
                key={m.id}
                type="button"
                role="listitem"
                className="xext-mail"
                data-filed={done ? "" : undefined}
                onClick={() => {
                  setOpenId(m.id);
                  setFb(null);
                }}
              >
                <span className="from">{m.fromName}</span>
                <span className="subj">{m.subject}</span>
                <span className="peek">{m.body}</span>
                <span className="tag">{done ? `✓ ${quadrantOf(m).label}` : "Open"}</span>
              </button>
            );
          })}
          {allFiled && (
            <div className="xext-clear">
              <Feedback tone="ok">{inboxSolved(ext).text}</Feedback>
              <Go label={nextStageLabel(n)} onClick={() => onDone(snap)} reveal />
            </div>
          )}
        </div>
      ) : (
        <div className="xext-reader">
          <button type="button" className="xext-back" onClick={backToInbox}>
            ← Inbox
          </button>
          <article className="xext-msg" aria-label={`Message from ${open.fromName}`}>
            <div className="xext-msg-head">
              <div>
                <span className="k">From</span> <b>{open.fromName}</b>
              </div>
              <div className="addr">
                <span className="k">Address</span> <code><Addr text={open.address} /></code>
              </div>
              <div>
                <span className="k">Subject</span> {open.subject}
              </div>
            </div>
            <p className="xext-msg-body">{open.body}</p>
            {open.link && (
              // The link the message talks about, shown the way a link looks
              // in a real email, but pretend: it is text, never a link to tap.
              <p className="xext-msg-link">
                <span className="lnk" role="img" aria-label={`The link in the message: ${open.link}. It is pretend, so it can't be tapped.`}>
                  <Addr text={open.link} />
                </span>
              </p>
            )}
          </article>

          <div className="xext-file" role="group" aria-label="File this message">
            <div className="xext-file-k">File it: how does it feel, and who really sent it?</div>
            <div className="xext-quads">
              {QUADRANTS.map((x) => {
                const wasWrong = (tried[open.id] ?? []).includes(x.key);
                const isDone = filed.has(open.id);
                const right = isDone && quadrantOf(open).key === x.key;
                return (
                  <button
                    key={x.key}
                    type="button"
                    className="xext-quad"
                    data-state={right ? "right" : wasWrong ? "wrong" : undefined}
                    disabled={isDone || wasWrong}
                    onClick={() => pick(open, x.key, x.q)}
                  >
                    {x.label}
                  </button>
                );
              })}
            </div>
          </div>

          {fb && <Feedback tone={fb.tone} reveal={picks}>{fb.text}</Feedback>}
          {filed.has(open.id) && (
            <div className="xext-row">
              {nextUnfiled ? (
                <Go
                  label="NEXT MESSAGE →"
                  reveal
                  onClick={() => {
                    stopWren();
                    setOpenId(nextUnfiled.id);
                    setFb(null);
                    window.scrollTo({ top: 0 });
                  }}
                />
              ) : (
                <Go label="BACK TO THE INBOX →" reveal onClick={backToInbox} />
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/* ============================================================ stage 2 */

function ForensicsView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = forensicsStage(ext);
  const fx = snap.forensics!;
  const itemIdx = fx.order[fx.idx];
  const item = stage.items[itemIdx];
  const reasons = inOrder(item.reasons, fx.reasonOrders[itemIdx]);
  // Question 1's feedback only confirms or points back at the rule. The
  // reason it is real or a disguise is question 2's answer (UAT 2026-12-28).
  const [verdictFb, setVerdictFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [wrongVerdict, setWrongVerdict] = useState<boolean | null>(null);
  const [wrongReasons, setWrongReasons] = useState<number[]>([]);
  const [reasonFb, setReasonFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [picks, setPicks] = useState(0);
  const last = fx.idx === stage.items.length - 1;
  const split = splitOwner(item.address);

  const callVerdict = (real: boolean) => {
    if (fx.verdict) return;
    setPicks((n) => n + 1);
    if (real === item.real) {
      const line = verdictRight(ext, item);
      setVerdictFb({ tone: "ok", text: line.text });
      say(line);
      setWrongVerdict(null);
      commit({ ...snap, forensics: { ...fx, verdict: true } });
      return;
    }
    setWrongVerdict(real);
    const line = verdictWrong(ext, item);
    setVerdictFb({ tone: "bad", text: line.text });
    say(line);
  };
  const pickReason = (i: number) => {
    if (solved) return;
    setPicks((n) => n + 1);
    const r = item.reasons[i];
    const line = reasonLine(ext, item, i);
    if (r.correct) {
      setSolved(true);
      setReasonFb({ tone: "ok", text: line.text });
      say(line, last ? forensicsSolved(ext) : undefined);
      return;
    }
    setWrongReasons((w) => [...w, i]);
    setReasonFb({ tone: "bad", text: line.text });
    say(line);
  };
  const next = () => {
    stopWren();
    if (last) {
      onDone({ ...snap, forensics: { ...fx, verdict: false } });
      return;
    }
    setVerdictFb(null);
    setWrongVerdict(null);
    setWrongReasons([]);
    setReasonFb(null);
    setSolved(false);
    commit({ ...snap, forensics: { ...fx, idx: fx.idx + 1, verdict: false } });
    window.scrollTo({ top: 0 });
  };

  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`address ${fx.idx + 1} of ${stage.items.length}`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      <div className="xext-scope" aria-label={`Address ${fx.idx + 1}`}>
        <div className="xext-scope-bar">
          <span>ADDRESS SCANNER</span>
          <span className="dim">
            Claims to be {item.brand} · the real one is <code>{item.brandDomain}</code>
          </span>
        </div>
        <div className="xext-addr" data-solved={solved ? "" : undefined}>
          {solved && split.owner ? (
            <>
              <span><Addr text={split.before} /></span>
              <mark><Addr text={split.owner} /></mark>
              <span><Addr text={split.after} /></span>
            </>
          ) : (
            <Addr text={item.address} />
          )}
        </div>
        {solved && split.owner && <div className="xext-owner">Owner: <code>{split.owner}</code></div>}
      </div>

      <div className="xext-q">
        <div className="xext-q-k">1 · Is it really {item.brand}?</div>
        <div className="xext-two">
          {[true, false].map((real) => (
            <button
              key={String(real)}
              type="button"
              className="xext-opt"
              data-state={fx.verdict && real === item.real ? "right" : wrongVerdict === real ? "wrong" : undefined}
              disabled={fx.verdict || wrongVerdict === real}
              onClick={() => callVerdict(real)}
            >
              {real ? `Really ${item.brand}` : "A disguise"}
            </button>
          ))}
        </div>
        {verdictFb && <Feedback tone={verdictFb.tone} reveal={picks}>{verdictFb.text}</Feedback>}
      </div>

      {fx.verdict && (
        <div className="xext-q">
          <div className="xext-q-k">2 · Why?</div>
          <div className="xext-opts">
            {reasons.map(({ item: r, i }) => (
              <button
                key={i}
                type="button"
                className="xext-opt"
                data-state={solved && r.correct ? "right" : wrongReasons.includes(i) ? "wrong" : undefined}
                disabled={solved || wrongReasons.includes(i)}
                onClick={() => pickReason(i)}
              >
                {r.text}
              </button>
            ))}
          </div>
          {reasonFb && <Feedback tone={reasonFb.tone} reveal={picks}>{reasonFb.text}</Feedback>}
        </div>
      )}

      {solved && (
        <div className="xext-row">
          {last && <Feedback tone="ok">{forensicsSolved(ext).text}</Feedback>}
          <Go label={last ? nextStageLabel(n) : "NEXT ADDRESS →"} onClick={next} reveal />
        </div>
      )}
    </section>
  );
}

/* ============================================================ stage 3 */

function ResponseView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = responseStage(ext);
  const rs = snap.response!;
  const step = stage.steps[rs.idx];
  const options = inOrder(step.options, rs.orders[rs.idx]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [shown, setShown] = useState<number | null>(null);
  const [solved, setSolved] = useState(false);
  const last = rs.idx === stage.steps.length - 1;
  const doneLog = stage.steps.slice(0, rs.idx + (solved ? 1 : 0)).map((s) => s.log);

  // NEXT STEP brings the new question into view (UAT 2026-12-28: it used to
  // jump to the top, so Leo's message filled the screen and the learner had
  // to scroll down to find each new question). Not on the first step.
  const qRef = useRef<HTMLDivElement>(null);
  const firstStep = useRef(rs.idx);
  useEffect(() => {
    if (rs.idx === firstStep.current) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    qRef.current?.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  }, [rs.idx]);

  const [picks, setPicks] = useState(0);
  const pick = (i: number) => {
    if (solved) return;
    setPicks((n) => n + 1);
    setShown(i);
    const correct = !!step.options[i].correct;
    say(responseLine(ext, rs.idx, i), correct && last ? responseSolved(ext) : undefined);
    if (correct) setSolved(true);
    else setWrong((w) => [...w, i]);
  };
  const next = () => {
    stopWren();
    if (last) {
      onDone(snap);
      return;
    }
    setWrong([]);
    setShown(null);
    setSolved(false);
    commit({ ...snap, response: { ...rs, idx: rs.idx + 1 } });
  };
  const o = shown !== null ? step.options[shown] : null;

  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`step ${rs.idx + 1} of ${stage.steps.length}`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      <div className="xext-chat" aria-label={`Message from ${stage.friend}`}>
        <div className="xext-chat-bar">
          <span>CHAT · {stage.friend.toUpperCase()}</span>
          <span className="dim">FORWARDED</span>
        </div>
        <div className="xext-fwd">
          <div className="k">Forwarded message</div>
          <div>
            <b>{stage.forwarded.fromName}</b> <code><Addr text={stage.forwarded.address} /></code>
          </div>
          <p>{stage.forwarded.body}</p>
          {/* One continuous link, as it looked in Leo's message (UAT
              2026-12-28: each chunk used to sit in its own box). */}
          {stage.forwarded.link && (
            <div className="link" aria-label="The link in the message (do not tap)">
              <span className="tag">LINK</span> <code><Addr text={stage.forwarded.link} /></code>
            </div>
          )}
        </div>
        <div className="xext-say">
          <span className="who">{stage.friend}</span>
          <p>{stage.friendSays}</p>
        </div>
      </div>

      {doneLog.length > 0 && (
        <ol className="xext-log" aria-label="Response log">
          {doneLog.map((l, i) => (
            <li key={i}>
              <span className="n">{i + 1}</span>
              {l}
            </li>
          ))}
        </ol>
      )}

      <div className="xext-q" ref={qRef} data-step-q="">
        <div className="xext-q-k">
          Step {rs.idx + 1} · {step.prompt}
        </div>
        <div className="xext-opts">
          {options.map(({ item: op, i }) => (
            <button
              key={i}
              type="button"
              className="xext-opt"
              data-state={solved && op.correct ? "right" : wrong.includes(i) ? "wrong" : undefined}
              disabled={solved || wrong.includes(i)}
              onClick={() => pick(i)}
            >
              {op.text}
            </button>
          ))}
        </div>
        {o && (
          <Feedback tone={o.correct ? "ok" : "bad"} reveal={picks}>
            <span className="xext-fb-k">{o.correct ? "What happens" : "If you did that"}</span>
            {o.outcome}
            <span className="xext-fb-k">Why</span>
            {o.why}
            {!o.correct && <span className="xext-fb-try">{TRY_STEP}</span>}
          </Feedback>
        )}
      </div>

      {solved && (
        <div className="xext-row">
          {last && <Feedback tone="ok">{responseSolved(ext).text}</Feedback>}
          <Go label={last ? nextStageLabel(n) : "NEXT STEP →"} onClick={next} reveal />
        </div>
      )}
    </section>
  );
}

/* ============================================================ spot */

/** Tap every line that gives the document away (the case's Inspect and
 *  Redact). Every tap says why: a giveaway found, or an ordinary line that
 *  is fine to leave. The document is done once every giveaway is found. */
function SpotView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = spotStage(ext);
  const sp = snap.spot!;
  const doc = stage.docs[sp.doc];
  const tapped = new Set(sp.tapped);
  const [lastId, setLastId] = useState<string | null>(null);
  const [picks, setPicks] = useState(0);
  const { found, of } = spotCount(stage, sp.doc, sp.tapped);
  const docDone = spotDocDone(stage, sp.doc, sp.tapped);
  const lastDoc = sp.doc === stage.docs.length - 1;
  const docRef = useBringIntoView<HTMLDivElement>(sp.doc);

  const tap = (id: string) => {
    setPicks((x) => x + 1);
    setLastId(id);
    const line = doc.lines.find((l) => l.id === id)!;
    const wasDone = docDone;
    const r = spotTap(stage, sp.doc, sp.tapped, id);
    say(spotLine(ext, line), r.docDone && !wasDone ? spotDocDoneLine(ext, sp.doc) : undefined);
    if (r.tapped.length !== sp.tapped.length) commit({ ...snap, spot: { ...sp, tapped: r.tapped } });
  };
  const next = () => {
    stopWren();
    if (lastDoc) {
      onDone(snap);
      return;
    }
    setLastId(null);
    commit({ ...snap, spot: { ...sp, doc: sp.doc + 1 } });
  };

  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`${stage.docs.length > 1 ? `part ${sp.doc + 1} of ${stage.docs.length} · ` : ""}${found} of ${of} found`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      <div className="xext-q" ref={docRef} data-step-q="">
        <div className="xext-q-k">{doc.ask}</div>
        <div className="xext-doc" aria-label={`${doc.app}, ${doc.from}`}>
          <div className="xext-inbox-bar">
            <span>{doc.app}</span>
            <span className="dim">{doc.from}</span>
          </div>
          <ul className="xext-lines">
            {doc.lines.map((l) => {
              const isTapped = tapped.has(l.id);
              const state = isTapped ? (l.tell ? "tell" : "fine") : undefined;
              return (
                <li key={l.id}>
                  <button type="button" className="xext-line" data-state={state} data-mono={l.mono ? "" : undefined} aria-pressed={isTapped} onClick={() => tap(l.id)}>
                    <span className={l.link ? "t lnk" : "t"}>{l.link ? <Addr text={l.text} /> : l.text}</span>
                    {state && <span className="chip">{l.tell ? `✓ ${doc.tellLabel}` : doc.fineLabel}</span>}
                  </button>
                  {lastId === l.id && (
                    <Feedback tone={l.tell ? "ok" : "bad"} reveal={picks}>
                      {l.why}
                    </Feedback>
                  )}
                </li>
              );
            })}
          </ul>
          {doc.link && (
            <p className="xext-msg-link">
              <span className="lnk" role="img" aria-label={`The link in it: ${doc.link}. It is pretend, so it can't be tapped.`}>
                <Addr text={doc.link} />
              </span>
            </p>
          )}
        </div>
      </div>

      {docDone && (
        <div className="xext-row">
          <Feedback tone="ok">{spotDocDoneLine(ext, sp.doc).text}</Feedback>
          <Go label={lastDoc ? nextStageLabel(n) : `NEXT: ${stage.docs[sp.doc + 1].app} →`} onClick={next} reveal />
        </div>
      )}
    </section>
  );
}

/* ============================================================ sort */

/** Put each item in its bin (the case's Sort and Trace), one at a time. A
 *  wrong bin says why to look again; the right one says why it belongs. */
function SortView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = sortStage(ext);
  const so = snap.sort!;
  const placed = new Set(so.placed);
  // The item on screen stays until NEXT, so its reason can be read.
  const [shownId, setShownId] = useState<string | null>(() => nextToSort(stage, so.order, so.placed)?.id ?? null);
  const item: SortItem | null = shownId ? stage.items.find((i) => i.id === shownId) ?? null : null;
  const [wrong, setWrong] = useState<string[]>([]);
  const [fb, setFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [picks, setPicks] = useState(0);
  const allSorted = so.placed.length === stage.items.length;
  const cardRef = useBringIntoView<HTMLDivElement>(shownId);

  const drop = (binId: string) => {
    if (!item || placed.has(item.id)) return;
    setPicks((x) => x + 1);
    if (binId === item.bin) {
      const nextPlaced = [...so.placed, item.id];
      const line = sortRight(ext, item);
      setFb({ tone: "ok", text: line.text });
      say(line, nextPlaced.length === stage.items.length ? sortSolved(ext) : undefined);
      commit({ ...snap, sort: { ...so, placed: nextPlaced } });
      return;
    }
    setWrong((w) => [...w, binId]);
    const line = sortWrong(ext, item);
    setFb({ tone: "bad", text: line.text });
    say(line);
  };
  const next = () => {
    stopWren();
    setWrong([]);
    setFb(null);
    setShownId(nextToSort(stage, so.order, so.placed)?.id ?? null);
  };

  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`${so.placed.length} of ${stage.items.length} sorted`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      {stage.context && <Recap {...stage.context} />}

      {item && (
        <div className="xext-q" ref={cardRef} data-step-q="">
          <div className="xext-sortcard" data-mono={item.mono ? "" : undefined}>
            {item.meta && <div className="meta">{item.meta}</div>}
            <p className="t">{item.text}</p>
            {item.link && (
              <p className="xext-msg-link">
                <span className="lnk" role="img" aria-label={`The link in it: ${item.link}. It is pretend, so it can't be tapped.`}>
                  <Addr text={item.link} />
                </span>
              </p>
            )}
          </div>
          <div className="xext-file-k">Which pile does it go in?</div>
          <div className="xext-quads" data-bins={stage.bins.length}>
            {stage.bins.map((b) => {
              const isDone = placed.has(item.id);
              const right = isDone && b.id === item.bin;
              const wasWrong = wrong.includes(b.id);
              return (
                <button key={b.id} type="button" className="xext-quad" data-state={right ? "right" : wasWrong ? "wrong" : undefined} disabled={isDone || wasWrong} onClick={() => drop(b.id)}>
                  {b.label}
                  <small>{b.hint}</small>
                </button>
              );
            })}
          </div>
          {fb && <Feedback tone={fb.tone} reveal={picks}>{fb.text}</Feedback>}
        </div>
      )}

      {item && placed.has(item.id) && (
        <div className="xext-row">
          {allSorted && <Feedback tone="ok">{sortSolved(ext).text}</Feedback>}
          <Go label={allSorted ? nextStageLabel(n) : `NEXT ${stage.noun.replace(/s$/, "").toUpperCase()} →`} onClick={allSorted ? () => { stopWren(); onDone(snap); } : next} reveal />
        </div>
      )}
      {!item && allSorted && (
        <div className="xext-row">
          <Feedback tone="ok">{sortSolved(ext).text}</Feedback>
          <Go label={nextStageLabel(n)} onClick={() => onDone(snap)} />
        </div>
      )}

      {so.placed.length > 0 && (
        <div className="xext-piles" aria-label={`Sorted so far: ${so.placed.length} ${stage.noun}`}>
          {stage.bins.map((b) => {
            const inBin = stage.items.filter((i) => i.bin === b.id && placed.has(i.id));
            return (
              <div key={b.id} className="xext-pile">
                <div className="k">
                  {b.label} · {inBin.length}
                </div>
                <ul>
                  {inBin.map((i) => (
                    <li key={i.id} data-mono={i.mono ? "" : undefined}>
                      {i.text}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ============================================================ verdict */

/** Make the call, then say why (the case's Unmask and Decide). Question 1's
 *  feedback only confirms or nudges; the reason is question 2's answer. */
function VerdictView({ n, ext, snap, commit, say, speaking, onDone }: StageProps) {
  const stage = verdictStage(ext);
  const vd = snap.verdict!;
  const item = stage.items[vd.idx];
  const [callFb, setCallFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [wrongCalls, setWrongCalls] = useState<number[]>([]);
  const [wrongReasons, setWrongReasons] = useState<number[]>([]);
  const [reasonFb, setReasonFb] = useState<{ tone: "ok" | "bad"; text: string } | null>(null);
  const [solved, setSolved] = useState(false);
  const [picks, setPicks] = useState(0);
  const last = vd.idx === stage.items.length - 1;
  const cardRef = useBringIntoView<HTMLDivElement>(vd.idx);

  const call = (i: number) => {
    if (vd.call) return;
    setPicks((x) => x + 1);
    if (item.choices[i].correct) {
      const line = callRight(ext);
      setCallFb({ tone: "ok", text: line.text });
      say(line);
      commit({ ...snap, verdict: { ...vd, call: true } });
      return;
    }
    setWrongCalls((w) => [...w, i]);
    const line = callWrong(ext, item);
    setCallFb({ tone: "bad", text: line.text });
    say(line);
  };
  const pickReason = (i: number) => {
    if (solved) return;
    setPicks((x) => x + 1);
    const line = callReason(ext, item, i);
    if (item.reasons[i].correct) {
      setSolved(true);
      setReasonFb({ tone: "ok", text: line.text });
      say(line, last ? verdictSolved(ext) : undefined);
      return;
    }
    setWrongReasons((w) => [...w, i]);
    setReasonFb({ tone: "bad", text: line.text });
    say(line);
  };
  const next = () => {
    stopWren();
    if (last) {
      onDone({ ...snap, verdict: { ...vd, call: false } });
      return;
    }
    setCallFb(null);
    setWrongCalls([]);
    setWrongReasons([]);
    setReasonFb(null);
    setSolved(false);
    commit({ ...snap, verdict: { idx: vd.idx + 1, call: false } });
  };
  return (
    <section className="xext-stage">
      <StageHead n={n} title={stage.title} minutes={stage.minutes} count={`${stage.noun} ${vd.idx + 1} of ${stage.items.length}`} />
      <Bubble who="wren" speaking={speaking}>
        {stage.instruction}
      </Bubble>

      {stage.context && <Recap {...stage.context} />}

      <div className="xext-q" ref={cardRef} data-step-q="">
        {item.evidence && (
          <div className="xext-sortcard xext-evcard">
            {item.evidence.meta && <div className="meta">{item.evidence.meta}</div>}
            <p className="t">{item.evidence.text}</p>
            {item.evidence.link && (
              <p className="xext-msg-link">
                <span className="lnk" role="img" aria-label={`The link in it: ${item.evidence.link}. It is pretend, so it can't be tapped.`}>
                  <Addr text={item.evidence.link} />
                </span>
              </p>
            )}
          </div>
        )}
        <div className="xext-q-k">
          1 · {stage.ask}
        </div>
        <div className={item.choices.length === 2 ? "xext-two xext-calls" : "xext-opts xext-calls"}>
          {item.choices.map((c, i) => (
            <button
              key={i}
              type="button"
              className="xext-opt xext-call"
              data-mono={c.mono ? "" : undefined}
              data-state={vd.call && c.correct ? "right" : wrongCalls.includes(i) ? "wrong" : undefined}
              disabled={vd.call || wrongCalls.includes(i)}
              onClick={() => call(i)}
            >
              <span className="c">{c.text}</span>
              {c.note && <small>{c.note}</small>}
            </button>
          ))}
        </div>
        {callFb && <Feedback tone={callFb.tone} reveal={picks}>{callFb.text}</Feedback>}
      </div>

      {vd.call && (
        <div className="xext-q">
          <div className="xext-q-k">2 · Why?</div>
          <div className="xext-opts">
            {item.reasons.map((r, i) => (
              <button
                key={i}
                type="button"
                className="xext-opt"
                data-state={solved && r.correct ? "right" : wrongReasons.includes(i) ? "wrong" : undefined}
                disabled={solved || wrongReasons.includes(i)}
                onClick={() => pickReason(i)}
              >
                {r.text}
              </button>
            ))}
          </div>
          {reasonFb && <Feedback tone={reasonFb.tone} reveal={picks}>{reasonFb.text}</Feedback>}
        </div>
      )}

      {solved && (
        <div className="xext-row">
          {last && <Feedback tone="ok">{verdictSolved(ext).text}</Feedback>}
          <Go label={last ? nextStageLabel(n) : `NEXT ${stage.noun.toUpperCase()} →`} onClick={next} reveal />
        </div>
      )}
    </section>
  );
}

/* ============================================================ agent debrief */

function ReflectView({ ext, snap, commit, say, onDone }: { ext: ExplorersExtension; snap: ExtSnap; commit: (s: ExtSnap) => void; say: Say; onDone: () => void }) {
  const rf = snap.reflect;
  const q = ext.reflection[rf.idx];
  // As written, never the saved shuffle (logic.ts reflectOrder).
  const options = inOrder(q.options, reflectOrder(q.options.length));
  const [wrong, setWrong] = useState<number[]>([]);
  const [shown, setShown] = useState<number | null>(() => (rf.solved ? q.options.findIndex((o) => o.correct) : null));
  const last = rf.idx === ext.reflection.length - 1;

  const [picks, setPicks] = useState(0);
  const pick = (i: number) => {
    if (rf.solved) return;
    setPicks((n) => n + 1);
    setShown(i);
    say(answerLine(ext, rf.idx, i));
    if (q.options[i].correct) commit({ ...snap, reflect: { ...rf, solved: true } });
    else setWrong((w) => [...w, i]);
  };
  const next = () => {
    stopWren();
    if (last) {
      onDone();
      return;
    }
    setWrong([]);
    setShown(null);
    commit({ ...snap, reflect: { ...rf, idx: rf.idx + 1, solved: false } });
    window.scrollTo({ top: 0 });
  };
  const o = shown !== null ? q.options[shown] : null;

  return (
    <section className="xext-stage">
      <div className="xext-stagehead">
        <span className="xext-eyebrow">Agent debrief · question {rf.idx + 1} of {ext.reflection.length}</span>
        <span className="xext-pips" aria-hidden>
          {ext.reflection.map((_, i) => (
            <i key={i} data-state={i < rf.idx || (i === rf.idx && rf.solved) ? "done" : i === rf.idx ? "live" : undefined} />
          ))}
        </span>
      </div>
      <p className="xext-note">Five quick questions on what you just did. Nothing is scored: a wrong pick shows why, then you try again.</p>
      <div className="xext-card">
        <div className="xext-skill">{q.skill}</div>
        <p className="xext-qtext">{q.q}</p>
        {q.evidence && <code className="xext-evidence">{q.evidence}</code>}
      </div>
      <div className="xext-opts">
        {options.map(({ item: op, i }) => (
          <button
            key={i}
            type="button"
            className="xext-opt"
            data-mono={/^[a-z0-9.-]+\.[a-z]+\//.test(op.text) ? "" : undefined}
            data-state={rf.solved && op.correct ? "right" : wrong.includes(i) ? "wrong" : undefined}
            disabled={rf.solved || wrong.includes(i)}
            onClick={() => pick(i)}
          >
            {op.text}
          </button>
        ))}
      </div>
      {o && (
        <Feedback tone={o.correct ? "ok" : "bad"} reveal={picks}>
          {o.reason}
          {!o.correct && <span className="xext-fb-try">{TRY_AGAIN}</span>}
        </Feedback>
      )}
      {rf.solved && (
        <div className="xext-row">
          <Go label={last ? "FINISH THE EXTENSION →" : "NEXT QUESTION →"} onClick={next} reveal />
        </div>
      )}
    </section>
  );
}

/* ============================================================ done */

function DoneScreen({
  ext,
  speaking,
  filing,
  reopened,
  onRetry,
  onPlayAgain,
  onExit,
  onNextCase,
  nextCaseLabel,
}: {
  ext: ExplorersExtension;
  speaking: boolean;
  filing: Filing | null;
  reopened: boolean;
  onRetry: () => void;
  onPlayAgain: () => void;
  onExit: () => void;
  onNextCase?: () => void;
  nextCaseLabel?: string;
}) {
  return (
    <section className="xext-done">
      <div className="xext-eyebrow" data-tone="green">{extensionFullTitle(ext)}</div>
      <div className="xext-donecard">
        <div className="xext-stamp">
          Extension done
        </div>
        <h1 className="xext-h1">What you proved</h1>
        <ul className="xext-proved">
          {ext.debrief.proved.map((p, i) => (
            <li key={i}>
              <span aria-hidden>✓</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <Bubble who="wren" speaking={speaking}>
        {ext.debrief.text}
      </Bubble>
      <p className="xext-note">
        Optional practice: your rank, XP and cases are exactly as they were.{" "}
        {filing === "saving" && <span className="xext-saving">Saving to your account…</span>}
        {filing === "saved" && <span className="xext-saved">Saved to your account.</span>}
        {reopened && <span className="xext-saved">You finished this extension. Play it again whenever you like.</span>}
      </p>
      {filing === "failed" && (
        <Feedback tone="bad">
          We couldn&rsquo;t save this to your account just now.{" "}
          <button type="button" className="xext-linkbtn" onClick={onRetry}>
            Try again
          </button>
        </Feedback>
      )}
      <div className="xext-row xext-row-end">
        {onNextCase && <Go label={`${(nextCaseLabel ?? "Next case").toUpperCase()} →`} onClick={onNextCase} />}
        <button type="button" className="xext-ghost" onClick={onPlayAgain}>
          PLAY IT AGAIN
        </button>
        <button type="button" className="xext-ghost" onClick={onExit}>
          ← BACK TO THE CASE BOARD
        </button>
      </div>
    </section>
  );
}
