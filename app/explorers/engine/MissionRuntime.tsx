"use client";

/**
 * MissionRuntime v2 — rebuilt to the Kid Contract
 * (docs/explorers/mission-experience-spec-v2.md).
 *
 * The spine is the MISSION MAP: a literal checklist (Skill 1/2/3 →
 * BOSS → Report) the child returns to after every completed step.
 * One screen = one job = one action; the instruction strip is the
 * only amber text; displayed vocabulary is kid-plain (LEARN / PLAY /
 * QUICK QUIZ / BOSS / MISSION REPORT / REWARDS) with fiction demoted
 * to subtitles. BeatPos and the award ledger are unchanged, so old
 * checkpoints still resume.
 */

import { useCallback, useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { caseWords } from "@/app/components/reportProblem/place";
import { playWren, setVoiceRate, stopWren, useSignalAudio, useVoiceRate, useWrenSpeaking, VOICE_RATES } from "./audio";
import { useArrowAdvance, useSkipToComplete, SkipButton, QaOnly, BackButton } from "./arrowAdvance";
import { playBGM, stopBGM } from "@/app/lib/sounds";
import { saveFinishedCase } from "./caseProgress";
import { ExplorersCertificateLink } from "./closingCeremony";
import CaseFinishChoice from "../extensions/CaseFinishChoice";
import type { ExplorersExtension } from "../extensions/types";

// Arm narration BEFORE the browser paints, so a narrated screen shows up with the
// WREN speaking-lock already in place — no one-frame gap where a fast tap slips
// through as the screen appears. Isomorphic (useEffect on the server) so SSR never
// warns; the mission subtree is client-only anyway.
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import {
  AmberButton,
  Bubble,
  EngineStyles,
  Eyebrow,
  Face,
  GhostButton,
  Resolve,
  StampMark,
  TypingDots,
  useReducedMotion,
} from "./primitives";
import { BODY, MONO, T } from "./tokens";
import type {
  ArtifactLesson,
  AwardEvent,
  BeatPos,
  CatchThemDef,
  CheckpointEvidence,
  CycleDef,
  MissionManifest,
} from "./types";
import { xpForEvent } from "./types";
import { missionLabel, ordersFor, posKey, writeMissionCheckpoint, type CaseSave, type MissionSnap, type MissionSub } from "./caseSave";
import { BlockBackdrop } from "../BlockBackdrop";
import { resolveCaseTheme, CaseThemeProvider, useCaseTheme } from "./caseThemes";
import Inspect from "../mechanics/Inspect";
import Decide from "../mechanics/Decide";
import Profile from "../mechanics/Profile";
import Trace from "../mechanics/Trace";
import Simulate from "../mechanics/Simulate";
import Build from "../mechanics/Build";
import Cipher from "../mechanics/Cipher";
import Sort from "../mechanics/Sort";
import Meter from "../mechanics/Meter";
import Redact from "../mechanics/Redact";
import Unmask from "../mechanics/Unmask";

const eventKey = (e: AwardEvent) => `${e.type}:${e.sourceKey}`;
/** A screen reports where inside it the learner is, for the account save. */
type OnSub = (s: Omit<MissionSub, "at">) => void;

/** Plain words for a beat, for a problem report: "skill 2, fieldwork". */
function beatWords(pos: BeatPos): string {
  if (pos.beat === "cycle") return `skill ${pos.cycleIndex + 1}, ${pos.stage}`;
  if (pos.beat === "incident") return `the incident, part ${pos.incidentPhase + 1}`;
  return pos.beat;
}

function nextPos(pos: BeatPos, hasCatch = false, hasCheckpoint = true, lastCycle = 2): BeatPos {
  if (pos.beat === "transmission") return { beat: "briefing" };
  if (pos.beat === "briefing") return { beat: "cycle", cycleIndex: 0, stage: "intel" };
  if (pos.beat === "cycle") {
    if (pos.stage === "intel") return { ...pos, stage: "fieldwork" };
    const afterCycle: BeatPos = pos.cycleIndex < lastCycle
      ? { beat: "cycle", cycleIndex: pos.cycleIndex + 1, stage: "intel" }
      : { beat: "incident", incidentPhase: 0 };
    // Structure v2: a cycle with no checkpoint goes LEARN -> PRACTICE -> next.
    if (pos.stage === "fieldwork") return hasCheckpoint ? { ...pos, stage: "checkpoint" } : afterCycle;
    return afterCycle; // checkpoint stage
  }
  // The must-pass gate sits between the boss and the report, when present.
  if (pos.beat === "incident") return hasCatch ? { beat: "catch" } : { beat: "debrief" };
  if (pos.beat === "catch") return { beat: "debrief" };
  if (pos.beat === "debrief") return { beat: "closed" };
  return pos;
}

/**
 * The exact inverse of nextPos — one beat backward, same granularity as one
 * tap of CONTINUE forward (UAT, Abdullah: "add a back button so I can go
 * back whilst doing UAT"). Signal Room replaces its whole screen per beat
 * rather than accumulating a scrollable transcript (unlike the other three
 * blocks), so going back here has to be a real position change, not a
 * scroll. `hasCheckpointAt(i)` takes a cycle index rather than nextPos's
 * single boolean, because retreating from "incident" or from one cycle's
 * "intel" stage both need to know a DIFFERENT cycle's checkpoint flag (the
 * last cycle's, or the previous cycle's) than the one nextPos was called
 * for — a single flag can't answer both.
 */
function prevPos(pos: BeatPos, hasCatch: boolean, hasCheckpointAt: (i: number) => boolean, lastCycle: number): BeatPos {
  if (pos.beat === "closed") return { beat: "debrief" };
  if (pos.beat === "debrief") return hasCatch ? { beat: "catch" } : { beat: "incident", incidentPhase: 1 };
  if (pos.beat === "catch") return { beat: "incident", incidentPhase: 1 };
  if (pos.beat === "incident") {
    return hasCheckpointAt(lastCycle)
      ? { beat: "cycle", cycleIndex: lastCycle, stage: "checkpoint" }
      : { beat: "cycle", cycleIndex: lastCycle, stage: "fieldwork" };
  }
  if (pos.beat === "cycle") {
    if (pos.stage === "checkpoint") return { ...pos, stage: "fieldwork" };
    if (pos.stage === "fieldwork") return { ...pos, stage: "intel" };
    // stage === "intel": step back into the previous cycle's last stage, or
    // all the way out to the briefing if this is the first cycle.
    if (pos.cycleIndex === 0) return { beat: "briefing" };
    const prev = pos.cycleIndex - 1;
    return hasCheckpointAt(prev) ? { beat: "cycle", cycleIndex: prev, stage: "checkpoint" } : { beat: "cycle", cycleIndex: prev, stage: "fieldwork" };
  }
  if (pos.beat === "briefing") return { beat: "transmission" };
  return pos; // transmission: already at the start
}

/** Kid-plain position label for the HUD. */
function describePos(pos: BeatPos): string {
  if (pos.beat === "cycle") {
    const stage = pos.stage === "intel" ? "LEARN" : pos.stage === "fieldwork" ? "PRACTICE" : "SKILL CHECK";
    return `SKILL ${pos.cycleIndex + 1}, ${stage}`;
  }
  if (pos.beat === "incident") return "BOSS";
  if (pos.beat === "catch") return "THE TEST";
  if (pos.beat === "debrief") return "MISSION REPORT";
  if (pos.beat === "closed") return "REWARDS";
  return "MISSION START";
}

function toneFor(pos: BeatPos): string {
  if (pos.beat === "incident") return T.threatRed;
  if (pos.beat === "catch") return T.arcCyan; // a calm exam room, not the alarm-red boss
  if (pos.beat === "debrief") return T.confirmedGreen;
  if (pos.beat === "closed") return T.clearanceBrass;
  if (pos.beat === "cycle") {
    if (pos.stage === "fieldwork") return T.actionAmber;
    if (pos.stage === "checkpoint") return T.confirmedGreen;
  }
  return T.arcCyan;
}

/** How far through the checklist are we? 0=start, 1..n=skills done, n+1=boss done,
 *  n+2=report done, where n = the mission's skill count. */
function stepsDone(pos: BeatPos, n = 3): number {
  if (pos.beat === "transmission" || pos.beat === "briefing") return 0;
  if (pos.beat === "cycle") return pos.cycleIndex;
  if (pos.beat === "incident") return n;
  if (pos.beat === "catch") return n; // the gate lives inside the boss step
  if (pos.beat === "debrief") return n + 1;
  return n + 2;
}

/**
 * Will WREN narrate the moment this beat appears? Used to arm the speaking-lock
 * from the very first frame of every narrated screen — the transmission, the
 * briefing, each LEARN (message OR chat beats), the PLAY instructions, the test
 * intro, the debrief — so nothing is clickable before the audio signal has even
 * had time to travel. Kept in lockstep with the playWren triggers below.
 */
function beatNarrates(pos: BeatPos, manifest: MissionManifest, voiceOn: boolean, intro: boolean, reduced: boolean): boolean {
  if (!voiceOn) return false;
  if (pos.beat === "transmission" || pos.beat === "briefing") return intro && !!manifest.voice?.transmission;
  if (pos.beat === "debrief") return !!manifest.voice?.debrief;
  if (pos.beat === "catch") return !!manifest.catchThem?.voice?.intro;
  if (pos.beat === "cycle") {
    const c = manifest.cycles[pos.cycleIndex];
    if (!c) return false;
    if (pos.stage === "intel") return c.intel.artifact ? !!c.intel.artifact.introAudio : (!reduced && !!c.intel.beatAudio?.length);
    if (pos.stage === "fieldwork") return !!c.playAudio;
    return false; // checkpoint has no set-up VO
  }
  return false; // incident (boss) has no narrator VO
}

/* ================================================================= map */

/* Faint "live coding" ambience that runs inside each mission-map row, so a skill
   tab reads as a live system rather than a static box. Pure CSS scroll + a slow
   scan sweep, tinted to the row's state. Dies under reduced-motion (see .sr-fx). */
const FX_CODE = [
  "scan(msg)", "if(host!=real) flag()", "verify(sender)", "0xA1 3F 9C 22",
  "trust = 0.00", "too good?", "hash mismatch", "decode(url)",
  "await check()", "risk += 1", "pattern.match()", "trace(origin)",
  "shield.up()", "return SAFE", "0b1011 0110", "reply_to = null",
];
const fxColText = (offset: number) => {
  const block = Array.from({ length: 16 }, (_, i) => FX_CODE[(i + offset) % FX_CODE.length]).join("\n");
  return block + "\n" + block; // duplicated so the -50% scroll loops seamlessly
};
const FX_TEXT_A = fxColText(0);
const FX_TEXT_B = fxColText(7);

function SkillCardFX({ color, active }: { color: string; active: boolean }) {
  return (
    <div className="sr-fx" aria-hidden style={{ opacity: active ? 1 : 0.6 }}>
      <div className="sr-fx-col" style={{ left: "7%", color, opacity: active ? 0.5 : 0.28, animationDuration: active ? "20s" : "34s", textShadow: active ? `0 0 6px ${color}66` : "none" }}>{FX_TEXT_A}</div>
      <div className="sr-fx-col" style={{ left: "56%", color, opacity: active ? 0.36 : 0.2, animationDuration: active ? "28s" : "44s", animationDelay: "-9s" }}>{FX_TEXT_B}</div>
      <div className="sr-fx-scan" style={{ background: `linear-gradient(180deg, transparent, ${color}1F, transparent)`, animationDuration: active ? "3.6s" : "7s" }} />
    </div>
  );
}

function MissionMap({ manifest, pos, stampNew }: { manifest: MissionManifest; pos: BeatPos; stampNew?: number }) {
  const caseTheme = useCaseTheme();
  const n = manifest.cycles.length;
  const done = stepsDone(pos, n);
  const rows: { label: string; sub: string; idx: number }[] = [
    ...manifest.cycles.map((c, i) => ({
      label: `SKILL ${i + 1}: ${c.title}`,
      sub: c.promise ?? c.concept,
      idx: i,
    })),
    { label: `BOSS: ${manifest.incident.title}`, sub: `Use all ${n} skills against ${manifest.actor.codename}`, idx: n },
    { label: "MISSION REPORT", sub: "What you learned + your move in real life", idx: n + 1 },
  ];
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {rows.map((r) => {
        const isDone = r.idx < done;
        const isCurrent = r.idx === done;
        const justStamped = stampNew !== undefined && r.idx === stampNew;
        const boss = r.idx === n;
        const accent = boss ? T.threatRed : caseTheme.accent;
        return (
          <div
            key={r.label}
            className={`sr-card${boss ? " sr-hazard" : ""}${justStamped ? " sr-scene" : ""}`}
            style={{
              display: "flex",
              gap: 14,
              alignItems: "center",
              background: isCurrent ? `${accent}0F` : `${T.panel}D9`,
              border: `1px solid ${isDone ? `${T.confirmedGreen}66` : isCurrent ? `${accent}88` : T.hairline}`,
              borderLeft: `3px solid ${isDone ? T.confirmedGreen : isCurrent ? accent : T.hairline}`,
              borderRadius: 4,
              padding: "14px 16px",
              position: "relative",
              boxShadow: isCurrent ? `0 0 24px -6px ${accent}44, 0 6px 16px -10px rgba(0,0,0,0.7)` : "0 4px 12px -8px rgba(0,0,0,0.5)",
            }}
          >
            <SkillCardFX color={isDone ? T.confirmedGreen : accent} active={isCurrent} />
            <span
              style={{
                display: "grid",
                placeItems: "center",
                minWidth: 38,
                height: 38,
                borderRadius: 4,
                fontFamily: MONO,
                fontSize: 17,
                fontWeight: 600,
                color: isDone ? T.inkBlack : isCurrent ? accent : T.textDisabled,
                background: isDone ? T.confirmedGreen : "transparent",
                border: isDone ? "none" : `2px solid ${isCurrent ? accent : T.hairline}`,
                position: "relative",
                zIndex: 1,
              }}
            >
              {isDone ? "✓" : boss ? "!" : r.idx < n ? r.idx + 1 : "★"}
            </span>
            <div style={{ flex: 1, position: "relative", zIndex: 1 }}>
              <div style={{ fontFamily: BODY, fontSize: 15, fontWeight: 700, color: isDone ? T.confirmedGreen : isCurrent ? T.textPrimary : T.textSecondary }}>
                {r.label}
              </div>
              <div style={{ fontSize: 13, color: T.textSecondary, marginTop: 2 }}>{r.sub}</div>
            </div>
            {isCurrent && (
              <span className="sr-blink" style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.1em", color: accent, position: "relative", zIndex: 1 }}>
                ▶ YOU ARE HERE
              </span>
            )}
            {justStamped && (
              // Vertically centered on the card (not `top: -8`, which poked
              // the stamp up past the card's own edge into the 10px gap
              // between rows — misaligned against whichever row sat above).
              <StampMark text="DONE" visible reduced={false} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%) rotate(-3deg)" }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ============================================================== runtime */

/** A closed case with an optional extension: the rewards screen offers the
 *  choice of moving on or trying it (app/explorers/extensions). It changes
 *  nothing about the case itself. */
export type CaseExtensionOffer = { ext: ExplorersExtension; done: boolean; nextCase?: string; onOpen: () => void };

export default function MissionRuntime({ manifest, save, devStartBeat, onExit, onNextCase, autostart, extension }: { manifest: MissionManifest; save: CaseSave<MissionSnap>; devStartBeat?: BeatPos["beat"]; onExit?: () => void; onNextCase?: () => void; autostart?: boolean; extension?: CaseExtensionOffer }) {
  useArrowAdvance(); // ArrowRight: fast-forward through narration for UAT
  // Fast test mode (?fast=1): reuse the reduced-motion path to skip the narrator
  // wait / anti-skip so the owner can click through quickly. Real users never set
  // it, so the anti-skip stays on for them.
  const fast = process.env.NODE_ENV !== "production" && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("fast") === "1"; // tester speed-up, dev builds only
  const reduced = useReducedMotion() || fast;
  // Per-case visual identity (accent + backdrop + device skin). Each case in a
  // block gets a different one so no two cases look alike; learning is unchanged.
  const theme = resolveCaseTheme(manifest.theme);
  const accent = theme.accent;
  const audio = useSignalAudio();

  // Carry on (CaseResumeGate): the saved screen, XP and map moment. Read once;
  // the case opens straight on it. A dev boss/test jump never carries on.
  const [resume] = useState<MissionSnap | null>(() => (devStartBeat ? null : save.resume));
  const [pos, setPos] = useState<BeatPos>(
    devStartBeat === "incident" ? { beat: "incident", incidentPhase: 1 } : devStartBeat === "catch" ? { beat: "catch" } : resume ? resume.pos : { beat: "transmission" },
  );
  const [intro, setIntro] = useState(!devStartBeat && !resume);
  /** Map moment between steps: which row was just stamped. */
  const [mapGate, setMapGate] = useState<number | null>(resume?.mapGate ?? null);
  const [events, setEvents] = useState<AwardEvent[]>(() => resume?.events ?? []);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [xpPop, setXpPop] = useState<{ amount: number; key: number } | null>(null);
  /** Boss beaten — the red alarm glow switches off on the BOSS DOWN screen. */
  const [bossDown, setBossDown] = useState(false);
  useEffect(() => { if (pos.beat !== "incident") setBossDown(false); }, [pos.beat]);
  // XP already earned comes back with the save and is never awarded twice:
  // every award is keyed, and the keys of the restored ones are already seen.
  const seen = useRef<Set<string>>(new Set((resume?.events ?? []).map(eventKey)));

  const xp = useMemo(() => events.reduce((sum, e) => sum + xpForEvent(e), 0), [events]);
  const prevXp = useRef(xp); // restored XP is not a new award: no "+XP" pop for it

  useEffect(() => {
    const diff = xp - prevXp.current;
    if (diff > 0) setXpPop({ amount: diff, key: Date.now() });
    prevXp.current = xp;
  }, [xp]);

  // The browser checkpoint stays: the mission map reads it for this case's
  // status, XP and the unlock gate. The place to carry on from is the account
  // save below, so another child on this computer is never offered it.
  useEffect(() => {
    if (devStartBeat) return; // dev boss-jump: don't touch saved progress
    writeMissionCheckpoint(manifest.id, pos, events);
  }, [pos, events, manifest.id, devStartBeat]);

  /* ---- the account save: every new screen, and every step inside one ---- */
  /** Where inside the current screen they are (LEARN line, question...). */
  const subRef = useRef<MissionSub | null>(resume?.sub ?? null);
  const saveSnap = () => {
    if (devStartBeat) return;
    // Not started yet (the start screen), or finished: nothing to carry on.
    if (pos.beat === "transmission" || pos.beat === "briefing" || pos.beat === "closed") return;
    const s = subRef.current;
    const sub = s && s.at === posKey(pos) && mapGate === null ? s : undefined;
    const snap: MissionSnap = { v: 1, kind: "mission", pos, events, mapGate, ...(sub ? { sub } : {}) };
    save.save(snap, missionLabel(snap, manifest.cycles));
  };
  const saveScreen = useEffectEvent(saveSnap);
  useEffect(() => { saveScreen(); }, [pos, events, mapGate]);
  const onSub: OnSub = (s) => {
    subRef.current = { ...s, at: posKey(pos) };
    saveSnap();
  };
  // The saved place inside the screen is handed to that screen when it opens
  // on carry on. A screen reached again later (a resit, the testers' Back)
  // starts from its beginning.
  const [resumeSub, setResumeSub] = useState<MissionSub | null>(resume?.sub ?? null);
  const initSub = resumeSub && mapGate === null && posKey(pos) === resumeSub.at ? resumeSub : undefined;
  // A map moment carried on to does not stamp (and sound) a second time.
  const [quietMap, setQuietMap] = useState(resume?.mapGate != null);

  // The finished case is saved to the account (with retries; the stamped
  // browser checkpoint above is uploaded by the map if every try fails).
  // Finishing the case also forgets its saved place.
  useEffect(() => {
    if (pos.beat !== "closed") return;
    const caseNo = parseInt(manifest.caseNumber.replace(/\D/g, ""), 10) || 0;
    void saveFinishedCase(caseNo, xp);
    if (!devStartBeat) save.clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pos.beat]);

  const emit = useCallback((e: AwardEvent) => {
    const key = eventKey(e);
    if (seen.current.has(key)) return;
    seen.current.add(key);
    setEvents((prev) => [...prev, e]);
  }, []);

  /** Advance; crossing a step boundary opens a MAP MOMENT. */
  const advance = useCallback(() => {
    audio.click();
    setPos((p) => {
      const hasCheck = p.beat === "cycle" ? !!manifest.cycles[p.cycleIndex]?.checkpoint?.questions?.length : true;
      const next = nextPos(p, !!manifest.catchThem, hasCheck, manifest.cycles.length - 1);
      // A skill is "done" (stamp it on the map) when it clears its last stage —
      // the checkpoint if it has one, otherwise the practice.
      if (p.beat === "cycle" && (p.stage === "checkpoint" || (p.stage === "fieldwork" && !hasCheck))) setMapGate(p.cycleIndex);
      // Skip the "back to map" beat when the boss flows straight into Catch Them.
      if (p.beat === "incident" && !manifest.catchThem) setMapGate(manifest.cycles.length);
      return next;
    });
    window.scrollTo({ top: 0 });
  }, [audio, manifest]);

  /** Mirror of advance(): one beat backward, for the UAT Back button. */
  const retreat = useCallback(() => {
    stopWren();
    setResumeSub(null);
    setMapGate(null);
    setPos((p) => prevPos(p, !!manifest.catchThem, (i) => !!manifest.cycles[i]?.checkpoint?.questions?.length, manifest.cycles.length - 1));
    window.scrollTo({ top: 0 });
  }, [manifest]);

  const startMission = () => {
    audio.click();
    setIntro(false);
    setPos({ beat: "cycle", cycleIndex: 0, stage: "intel" });
    window.scrollTo({ top: 0 });
  };

  // `autostart`: the per-mission ATLAS briefing (SignalMissionIntro) already
  // is the "press to begin" screen MissionStartScene exists for, so a fresh
  // start (no resume offer) skips straight into the mission instead of
  // showing a second start screen. A real resume offer is never bypassed.
  useEffect(() => {
    if (autostart && pos.beat === "transmission") startMission();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autostart]);

  // UAT-only: jump straight past the CURRENT skill/boss/test entirely —
  // learn, practice, checkpoint, whatever exercise is mid-flight — rather
  // than fast-forwarding through it screen by screen. Deliberately bypasses
  // the normal CHECKPOINT_PASSED/FIELDWORK_COMPLETED event emission (no real
  // answer was given, so there's nothing honest to log); XP/mastery for the
  // skipped skill just won't be recorded, which is fine for testing.
  const skipSkill = () => {
    stopWren();
    setMapGate(null);
    setPos((p) => {
      if (p.beat === "cycle") {
        const next = p.cycleIndex + 1;
        return next < manifest.cycles.length ? { beat: "cycle", cycleIndex: next, stage: "intel" } : { beat: "incident", incidentPhase: 1 };
      }
      if (p.beat === "incident") return manifest.catchThem ? { beat: "catch" } : { beat: "debrief" };
      if (p.beat === "catch") return { beat: "debrief" };
      return p; // transmission/briefing/debrief/closed: nothing to skip
    });
    window.scrollTo({ top: 0 });
  };

  // Back to the very start (a failed test's resit, or the dev restart): the
  // saved place and this case's XP so far go with it.
  const restart = () => {
    if (!devStartBeat) save.clear();
    subRef.current = null;
    setResumeSub(null);
    seen.current = new Set();
    setEvents([]);
    setPos({ beat: "transmission" });
    setIntro(true);
    setMapGate(null);
  };

  /* ---- WREN voice ---- */
  const [voiceOn, setVoiceOn] = useState(!fast); // fast test mode starts muted so nothing gates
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
  const atStart = intro && (pos.beat === "transmission" || pos.beat === "briefing");
  useIsoLayoutEffect(() => {
    const clip = atStart ? manifest.voice?.transmission : pos.beat === "debrief" ? manifest.voice?.debrief : undefined;
    if (clip) playWren(clip, voiceOn);
    // During a cycle the LEARN/PLAY stages own WREN (narrator-led lessons +
    // exercise set-ups), and CatchThemStage owns its own test-intro clip —
    // both fire their own child layout effect on mount, which runs BEFORE
    // this parent one in the same commit; stopping here would always win
    // the race and cut them off on entry (this is why "Time for the Test"
    // never actually played, even with voice on).
    else if (pos.beat !== "cycle" && pos.beat !== "catch") stopWren();
  }, [atStart, pos.beat, voiceOn, manifest.voice]);
  useEffect(() => () => stopWren(), []);

  // The base/identity beats (transmission, learn, catch, default) come back as
  // cyan from toneFor; remap that one to the case accent so the whole deck wears
  // this case's colour, while the functional tones (amber/green/red) stay put.
  const rawTone = toneFor(pos);
  const tone = mapGate !== null ? T.confirmedGreen : rawTone === T.arcCyan ? accent : rawTone;
  const skillCount = manifest.cycles.length;
  const done = stepsDone(pos, skillCount);
  const speaking = useWrenSpeaking();
  // Arm the lock from the first frame a narrated screen mounts, so the whole page
  // is non-clickable before the async speaking signal can even round-trip. The
  // real signal takes over the instant it fires; a short safety window means a
  // screen that turns out not to narrate never stays dead.
  // Don't arm on the between-skills map moment or the resume screen — pos has
  // already advanced there, but those screens are static and must stay clickable.
  const narratesNow = mapGate === null && beatNarrates(pos, manifest, voiceOn, intro, reduced);
  const [armLock, setArmLock] = useState(false);
  useIsoLayoutEffect(() => { setArmLock(narratesNow); }, [narratesNow, pos]);
  useEffect(() => {
    if (!armLock) return;
    if (speaking) { setArmLock(false); return; } // real signal governs now
    const t = setTimeout(() => setArmLock(false), 1200); // never stay dead
    return () => clearTimeout(t);
  }, [armLock, speaking]);
  const locked = speaking || armLock;

  return (
    <CaseThemeProvider value={theme}>
    <main style={{ ...(theme.surface as CSSProperties), minHeight: "100vh", background: T.inkBlack, color: T.textPrimary, fontFamily: BODY, position: "relative", overflow: "hidden" }}>
      <EngineStyles />
      <SkipButton />
      <BackButton onBack={retreat} />
      <QaOnly>
      <button
        onClick={skipSkill}
        aria-label="Skip this whole skill (testing)"
        style={{
          position: "fixed",
          bottom: 60,
          right: 14,
          zIndex: 70,
          fontFamily: MONO,
          fontSize: 11.5,
          fontWeight: 700,
          letterSpacing: "0.03em",
          color: "#7CFFC4",
          background: "rgba(0,0,0,0.6)",
          border: "1px solid rgba(124,255,196,0.55)",
          borderRadius: 999,
          padding: "8px 14px",
          cursor: "pointer",
          boxShadow: "0 6px 18px rgba(0,0,0,0.45)",
        }}
      >
        Skip skill ⏭
      </button>
      </QaOnly>
      {/* matrix-terminal backdrop, dimmed in-mission so it never fights the reading (kept for identity) */}
      <BlockBackdrop variant={theme.backdrop} colors={theme.matrix} accent={theme.accent} accentHi={theme.accentHi} reduced={reduced} opacity={0.42} />
      <div aria-hidden style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.24) 0 1px, transparent 1px 3px)", opacity: 0.32 }} />
      <div aria-hidden style={{ position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none", background: `radial-gradient(ellipse 82% 72% at 50% 34%, transparent 44%, ${tone}12 74%, rgba(3,5,12,0.9) 100%)`, transition: "background 700ms" }} />
      {/* The boss alarm glow lives HERE, not inside BossScene: every scene sits
          in .sr-scene, whose transform entrance animation (fill-mode both)
          makes it the containing block for position:fixed children. Inside
          it, this "full-screen" glow was trapped to the content box, which
          read as a cramped red rectangle flush against the boss text. */}
      {pos.beat === "incident" && !bossDown && !reduced && mapGate === null && <div className="sr-alert-edge" aria-hidden />}

      {/* HUD — terminal chrome */}
      <div style={{ position: "relative", zIndex: 2, borderBottom: `1px solid ${T.arcCyan}2E`, background: "rgba(8,14,26,0.82)", backdropFilter: "blur(8px)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "11px 18px", flexWrap: "wrap" }}>
          {/* wraps on a phone, so the voice buttons stay on screen beside the
              worded "Report a problem" button */}
          <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 9, fontFamily: MONO, fontSize: 11.5, letterSpacing: "0.05em", color: T.textSecondary }}>
            {onExit && (
              <button onClick={onExit} aria-label="Back to the mission map" style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.06em", color: T.textSecondary, background: "transparent", border: `1px solid ${T.hairline}`, borderRadius: 3, padding: "4px 9px", cursor: "pointer" }}>
                ← MISSIONS
              </button>
            )}
            <ReportProblem course="explorers" look="explorers" accent={accent} compact="word" place={() => `${caseWords(manifest.caseNumber)}: ${manifest.title}, ${beatWords(pos)}`} />
            <span aria-hidden style={{ display: "inline-flex", gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff5f56" }} />
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ffbd2e" }} />
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#27c93f" }} />
            </span>
            <span style={{ color: T.textDisabled, whiteSpace: "nowrap" }}>ARC {manifest.caseNumber}:</span>{" "}
            <span style={{ color: accent, fontWeight: 600 }}>{manifest.title}</span>
            <button
              onClick={toggleVoice}
              aria-label={voiceOn ? "Turn WREN's voice off" : "Turn WREN's voice on"}
              style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", color: voiceOn ? T.arcCyan : T.textDisabled, background: "transparent", border: `1px solid ${voiceOn ? `${T.arcCyan}66` : T.hairline}`, borderRadius: 2, padding: "4px 8px", cursor: "pointer" }}
            >
              VOICE {voiceOn ? "ON" : "OFF"}
            </button>
            <button
              onClick={cycleVoiceRate}
              aria-label={`WREN's talking speed: ${voiceRate}×. Tap to change.`}
              style={{ fontFamily: MONO, fontSize: 9.5, letterSpacing: "0.1em", color: voiceRate !== 1 ? T.arcCyan : T.textDisabled, background: "transparent", border: `1px solid ${voiceRate !== 1 ? `${T.arcCyan}66` : T.hairline}`, borderRadius: 2, padding: "4px 8px", cursor: "pointer" }}
            >
              {voiceRate}×
            </button>
          </span>
          <span style={{ fontFamily: MONO, fontSize: 12, letterSpacing: "0.06em", color: T.textSecondary, position: "relative" }}>
            [ <span style={{ color: tone, transition: "color 500ms" }}>{mapGate !== null ? "MISSION MAP" : describePos(pos)}</span> ]
            <span aria-hidden style={{ display: "inline-block", width: 16 }} />
            XP{" "}
            <span key={xp} className="sr-xpnum" style={{ color: T.confirmedGreen, fontSize: 15, fontWeight: 600 }}>
              {xp}
            </span>
            {xpPop && (
              <span key={`pop-${xpPop.key}`} className="sr-xppop">
                +{xpPop.amount} XP
              </span>
            )}
          </span>
        </div>
        {/* checklist echo bar: start + 3 skills + boss + report + rewards */}
        <div style={{ display: "flex", gap: 4, padding: "0 18px 10px" }}>
          {[...manifest.cycles.map((_, i) => `S${i + 1}`), "BOSS", "REPORT"].map((seg, i) => {
            const fill = i < done ? 1 : i === done && pos.beat !== "closed" ? 0.45 : pos.beat === "closed" ? 1 : 0;
            const live = i === done && pos.beat !== "closed" && !atStart;
            return (
              <div key={seg} style={{ flex: seg === "BOSS" ? 1.3 : 1, height: 4, background: T.hairline, borderRadius: 2, overflow: "hidden" }}>
                <div className={live ? "sr-seg sr-seg-live" : "sr-seg"} style={{ width: `${fill * 100}%`, height: "100%", background: i === skillCount ? T.threatRed : pos.beat === "closed" ? T.clearanceBrass : tone, boxShadow: fill > 0 ? `0 0 8px ${tone}66` : "none" }} />
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 1, maxWidth: 880, margin: "0 auto", padding: "36px 24px 90px" }}>
        {mapGate !== null ? (
          <MapMomentScene manifest={manifest} pos={pos} stamped={mapGate} xp={xp} audio={audio} quiet={quietMap} onContinue={() => { setQuietMap(false); audio.stamp(); setMapGate(null); }} />
        ) : (
          <div key={JSON.stringify(pos) + String(intro)} className="sr-scene">
            {atStart && <MissionStartScene manifest={manifest} reduced={reduced} onBegin={startMission} />}
            {pos.beat === "cycle" && (
              <CycleScene
                key={`${pos.cycleIndex}-${pos.stage}`}
                cycle={manifest.cycles[pos.cycleIndex]}
                cycleIndex={pos.cycleIndex}
                total={skillCount}
                stage={pos.stage}
                reduced={reduced}
                audio={audio}
                emit={emit}
                onNext={advance}
                voiceOn={voiceOn}
                init={initSub}
                onSub={onSub}
              />
            )}
            {pos.beat === "incident" && (
              <BossScene manifest={manifest} reduced={reduced} audio={audio} voiceOn={voiceOn} emit={emit} onNext={advance} onBossDown={() => setBossDown(true)} init={initSub?.boss} onSub={onSub} />
            )}
            {pos.beat === "catch" && manifest.catchThem && (
              <CatchThemStage def={manifest.catchThem} actor={manifest.actor.codename} reduced={reduced} audio={audio} emit={emit} onPass={advance} onResit={restart} voiceOn={voiceOn} init={initSub?.test} onSub={onSub} />
            )}
            {pos.beat === "debrief" && <ReportScene manifest={manifest} reduced={reduced} onNext={advance} />}
            {pos.beat === "closed" && <RewardsScene manifest={manifest} reduced={reduced} audio={audio} emit={emit} xp={xp} onExit={onExit} onNextCase={onNextCase} extension={extension} />}
          </div>
        )}
      </div>

      {/* HARD LOCK: while WREN is talking, NOTHING on the page is clickable.
          A full-viewport catcher sits above the HUD (z2), the content (z1) and the
          dev tools (z3) — z50 — and swallows every
          pointer event. Kids can't tap ahead, re-trigger a line, navigate away, or
          toggle voice until she finishes. Auto-clears when the clip ends; audio.ts
          also has duration + 20s safety timers so it can never stick. */}
      {locked && (
        <div
          aria-hidden
          onClickCapture={(e) => { e.preventDefault(); e.stopPropagation(); }}
          style={{ position: "fixed", inset: 0, zIndex: 50, cursor: "not-allowed", background: "transparent", pointerEvents: "auto" }}
        >
          <div style={{ position: "fixed", bottom: 22, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 10, alignItems: "center", background: "rgba(8,14,26,0.92)", border: `1px solid ${T.arcCyan}55`, borderRadius: 999, padding: "9px 18px", fontFamily: MONO, fontSize: 11.5, letterSpacing: "0.08em", color: T.arcCyan, boxShadow: `0 0 22px ${T.arcCyan}22` }}>
            <TypingDots /> WREN IS SPEAKING
          </div>
        </div>
      )}

      {/* dev tools (event ledger + restart) — hidden in production so kids never see them */}
      {process.env.NODE_ENV !== "production" && (
      <div style={{ position: "fixed", bottom: 14, left: 16, zIndex: 3 }}>
        <button onClick={() => setLedgerOpen((o) => !o)} style={{ fontFamily: MONO, fontSize: 10, letterSpacing: "0.06em", color: T.textDisabled, background: "transparent", border: `1px solid ${T.hairline}`, borderRadius: 2, padding: "4px 8px", cursor: "pointer" }}>
          EVENT LEDGER (DEV): {events.length}
        </button>
        {ledgerOpen && (
          <div style={{ marginTop: 6, maxHeight: 180, overflowY: "auto", background: T.panel, border: `1px solid ${T.hairline}`, borderRadius: 3, padding: "8px 10px", minWidth: 300 }}>
            {events.map((e) => (
              <div key={eventKey(e)} style={{ fontFamily: MONO, fontSize: 10, lineHeight: 1.8, color: T.textSecondary }}>
                +{xpForEvent(e)} {e.type} <span style={{ color: T.textDisabled }}>{e.sourceKey}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      )}
      {process.env.NODE_ENV !== "production" && !atStart && (
        <button onClick={restart} style={{ position: "fixed", bottom: 14, right: 16, zIndex: 3, fontFamily: MONO, fontSize: 10, letterSpacing: "0.06em", color: T.textDisabled, background: "transparent", border: `1px solid ${T.hairline}`, borderRadius: 2, padding: "4px 8px", cursor: "pointer" }}>
          ↺ RESTART CASE (DEV)
        </button>
      )}
    </main>
    </CaseThemeProvider>
  );
}

/* =============================================================== scenes */

/* one screen replaces training brief + transmission + briefing */
function MissionStartScene({ manifest, reduced, onBegin }: { manifest: MissionManifest; reduced: boolean; onBegin: () => void }) {
  const hook = manifest.hook ?? manifest.transmission.lines[0];
  const missionNo = parseInt(manifest.caseNumber.replace(/\D/g, ""), 10) || 1;
  return (
    <section style={{ maxWidth: 880, margin: "0 auto" }}>
      {/* the cold open — cinema first, then the plan */}
      {manifest.scene && (
        <div className="sr-scanin" style={{ position: "relative", borderRadius: 6, overflow: "hidden", border: `1px solid ${T.hairline}`, marginBottom: 18, boxShadow: "0 24px 60px -24px rgba(0,0,0,0.9)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={manifest.scene} alt="" style={{ width: "100%", aspectRatio: "21/8", objectFit: "cover", display: "block", filter: "brightness(1.18) saturate(1.05)" }} />
          <div aria-hidden style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, transparent 38%, ${T.inkBlack}C8 94%), linear-gradient(90deg, ${T.inkBlack}30, transparent 26%)` }} />
          <div style={{ position: "absolute", left: 22, right: 22, bottom: 14, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
            <div>
              <Eyebrow text={`Case ${String(missionNo).padStart(3, "0")}`} color={T.arcCyan} />
              <h1 style={{ fontFamily: BODY, fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, letterSpacing: "-0.01em", margin: "6px 0 0", textShadow: "0 2px 20px rgba(0,0,0,0.9)" }}>
                <Resolve text={manifest.title} reduced={reduced} />
              </h1>
            </div>
            <span style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.1em", color: T.textSecondary, textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>
              ABOUT 1 HOUR, SAVES AS YOU GO
            </span>
          </div>
        </div>
      )}
      {!manifest.scene && (
        <h1 style={{ fontFamily: BODY, fontSize: "clamp(30px, 5.4vw, 46px)", fontWeight: 800, letterSpacing: "-0.01em", margin: "0 0 16px", textShadow: `0 0 40px ${T.arcCyan}33` }}>
          <Resolve text={manifest.title} reduced={reduced} />
        </h1>
      )}

      <div style={{ margin: "0 0 18px" }}>
        <Bubble who="wren">{hook}</Bubble>
      </div>

      {/* map + the WANTED card side by side */}
      <div className="sr-two-col" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 250px", gap: 16, alignItems: "start" }}>
        <div className="sr-panel sr-brackets" style={{ border: `1px solid ${T.arcCyan}44`, padding: "18px 20px 20px" }}>
          <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.12em", color: T.textSecondary, marginBottom: 12 }}>
            TODAY&rsquo;S MISSION MAP
          </div>
          <MissionMap manifest={manifest} pos={{ beat: "transmission" }} />
        </div>

        {manifest.actor.portrait && (
          <div style={{ border: `1px solid ${T.threatRed}55`, borderRadius: 4, overflow: "hidden", background: T.panel, boxShadow: `0 0 34px ${T.threatRed}14, 0 14px 30px -16px rgba(0,0,0,0.8)` }}>
            <div className="sr-hazard" style={{ fontFamily: MONO, fontSize: 10, fontWeight: 600, letterSpacing: "0.22em", color: T.threatRed, textAlign: "center", padding: "6px 0", borderBottom: `1px solid ${T.threatRed}44` }}>
              SUSPECT
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={manifest.actor.portrait} alt={`Surveillance photo of ${manifest.actor.codename}`} style={{ width: "100%", aspectRatio: "3/4", objectFit: "cover", display: "block", filter: "saturate(0.85)" }} />
            <div style={{ padding: "10px 12px 12px" }}>
              <div style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: T.threatRed }}>{manifest.actor.codename}</div>
              <div style={{ fontSize: 12, lineHeight: 1.5, color: T.textSecondary, marginTop: 4 }}>{manifest.actor.mo}</div>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 22 }}>
        <AmberButton label="START SKILL 1 →" onClick={onBegin} />
      </div>
    </section>
  );
}

/* the map moment between steps */
function MapMomentScene({ manifest, pos, stamped, xp, audio, quiet, onContinue }: { manifest: MissionManifest; pos: BeatPos; stamped: number; xp: number; audio: ReturnType<typeof useSignalAudio>; quiet?: boolean; onContinue: () => void }) {
  const n = manifest.cycles.length;
  const done = stepsDone(pos, n);
  const nextLabel =
    done < n ? `NEXT: SKILL ${done + 1}, ${manifest.cycles[done].title}` : done === n ? `NEXT: BOSS, ${manifest.incident.title}` : "NEXT: MISSION REPORT";
  useEffect(() => {
    if (!quiet) audio.stamp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <section style={{ maxWidth: 660, margin: "0 auto" }}>
      <Eyebrow text={stamped === n ? "Boss defeated" : `Skill ${stamped + 1} complete`} color={T.confirmedGreen} />
      <h1 style={{ fontFamily: BODY, fontSize: "clamp(26px, 4.6vw, 38px)", fontWeight: 800, margin: "12px 0 26px" }}>
        {stamped === n ? "You beat the boss" : "Nice work, one box down"}
      </h1>
      <div className="sr-panel sr-brackets" style={{ background: `${T.panelRaised}D9`, border: `1px solid ${T.confirmedGreen}44`, padding: "26px 20px 22px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 11, letterSpacing: "0.12em", color: T.textSecondary, marginBottom: 12 }}>
          <span>MISSION MAP</span>
          <span>
            XP SO FAR: <span style={{ color: T.confirmedGreen }}>{xp}</span>
          </span>
        </div>
        <MissionMap manifest={manifest} pos={pos} stampNew={stamped} />
      </div>
      <div style={{ marginTop: 24 }}>
        <AmberButton label={nextLabel + " →"} onClick={onContinue} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- cycles */

function CycleScene({ cycle, cycleIndex, total, stage, reduced, audio, emit, onNext, voiceOn, init, onSub }: { cycle: CycleDef; cycleIndex: number; total: number; stage: "intel" | "fieldwork" | "checkpoint"; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void; onNext: () => void; voiceOn: boolean; init?: MissionSub; onSub: OnSub }) {
  const caseTheme = useCaseTheme();
  const stageIndex = stage === "intel" ? 0 : stage === "fieldwork" ? 1 : 2;
  const stageTones = [caseTheme.accent, T.actionAmber, T.confirmedGreen];
  return (
    <section>
      <div className="sr-panel sr-brackets" style={{ background: `${T.panelRaised}D9`, border: `1px solid ${stageTones[stageIndex]}44`, padding: "14px 20px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.14em", color: stageTones[stageIndex] }}>
              SKILL {cycleIndex + 1} OF {total}
            </div>
            <div style={{ fontFamily: BODY, fontSize: "clamp(17px, 2.6vw, 22px)", fontWeight: 700, margin: "4px 0 2px" }}>{cycle.title}</div>
            <div style={{ fontSize: 13, color: T.textSecondary }}>{cycle.promise ?? cycle.concept}</div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {(cycle.checkpoint?.questions?.length ? ["LEARN", "PRACTICE", "CHECK"] : ["LEARN", "PRACTICE"]).map((k, i) => {
              const active = i === stageIndex;
              const stageDone = i < stageIndex;
              return (
                <div key={k} style={{ fontFamily: MONO, fontSize: 12, fontWeight: 600, borderRadius: 3, padding: "8px 13px", border: `1px solid ${active ? stageTones[i] : stageDone ? `${T.confirmedGreen}66` : T.hairline}`, background: active ? `${stageTones[i]}14` : "transparent", color: active ? stageTones[i] : stageDone ? T.confirmedGreen : T.textDisabled }}>
                  {stageDone ? "✓ " : ""}
                  {k}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {stage === "intel" && <LearnStage cycle={cycle} cycleIndex={cycleIndex} reduced={reduced} audio={audio} emit={emit} onNext={onNext} voiceOn={voiceOn} init={init?.learn} onSub={onSub} />}
      {stage === "fieldwork" && <PlayStage cycle={cycle} cycleIndex={cycleIndex} reduced={reduced} audio={audio} emit={emit} onNext={onNext} voiceOn={voiceOn} />}
      {stage === "checkpoint" && <QuizStage cycle={cycle} cycleIndex={cycleIndex} reduced={reduced} audio={audio} emit={emit} onNext={onNext} voiceOn={voiceOn} init={init?.quiz} onSub={onSub} />}
    </section>
  );
}

/* ARTIFACT — teach ON the real message. The child taps the suspicious parts
   and the lesson pops on the message itself; nothing is dumped at the end.
   A per-case delivery style, used instead of chat beats when set. */
function ArtifactReveal({ art, voiceOn, reduced, audio, onDone, initRevealed, onRevealed }: {
  art: ArtifactLesson; voiceOn: boolean; reduced: boolean;
  audio: ReturnType<typeof useSignalAudio>; onDone: () => void;
  /** Carried on: the tricks already uncovered. */
  initRevealed?: string[]; onRevealed?: (ids: string[]) => void;
}) {
  useSkipToComplete(onDone); // UAT Skip
  const [revealed, setRevealed] = useState<Record<string, boolean>>(() =>
    Object.fromEntries((initRevealed ?? []).filter((id) => art.hotspots.some((h) => h.id === id)).map((id) => [id, true])),
  );
  // Carried on part-way: WREN's intro was heard last time, so it is not replayed.
  const [resumed] = useState(() => Object.keys(revealed).length > 0);
  const reportRevealed = useEffectEvent(() => onRevealed?.(Object.keys(revealed)));
  useEffect(() => { reportRevealed(); }, [revealed]);
  const [active, setActive] = useState<string | null>(null);
  const total = art.hotspots.length;
  const count = Object.keys(revealed).length;
  const allDone = count >= total;
  const activeHs = art.hotspots.find((h) => h.id === active) ?? null;
  const speaking = useWrenSpeaking(); // lock taps while WREN is explaining
  // Lock from the very first frame: assume the intro is about to talk, so the
  // artifact is non-clickable the instant it appears — before the speaking
  // signal can even round-trip. Cleared the moment the real signal takes over,
  // with a safety timeout so a blocked/failed intro can never leave it stuck.
  const [introLock, setIntroLock] = useState(voiceOn && !!art.introAudio && !resumed);
  const locked = speaking || introLock;

  useIsoLayoutEffect(() => {
    if (voiceOn && art.introAudio && !resumed) playWren(art.introAudio, true);
    else { stopWren(); setIntroLock(false); }
    return () => stopWren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (speaking) { setIntroLock(false); return; }
    const t = setTimeout(() => setIntroLock(false), 2500);
    return () => clearTimeout(t);
  }, [speaking]);

  const tap = (hid: string) => {
    if (locked) return; // can't tap while WREN is explaining (or about to)
    const hs = art.hotspots.find((h) => h.id === hid);
    if (!hs) return;
    setActive(hid);
    setRevealed((r) => {
      if (r[hid]) return r;
      const n = { ...r, [hid]: true };
      if (Object.keys(n).length >= total) audio.stamp(); else audio.latch();
      return n;
    });
    if (voiceOn && hs.audio) playWren(hs.audio, true);
  };

  // Fires once, the instant the last hotspot is revealed — `art.doneLine` is
  // shown as a WREN bubble right below (allDone && ...) but had no matching
  // playback anywhere, so it was silent text every time a child finished an
  // artifact lesson.
  useEffect(() => {
    if (allDone && voiceOn && art.doneAudio) playWren(art.doneAudio, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone]);

  return (
    <section>
      {/* bold YOUR MISSION banner (#5) */}
      <div style={{ display: "flex", gap: 13, alignItems: "center", background: `${T.actionAmber}18`, border: `1px solid ${T.actionAmber}66`, borderLeft: `4px solid ${T.actionAmber}`, borderRadius: 6, padding: "14px 18px", marginBottom: 16 }}>
        <span aria-hidden style={{ flexShrink: 0, display: "grid", placeItems: "center", width: 28, height: 28, borderRadius: "50%", border: `2px solid ${T.actionAmber}`, color: T.actionAmber, fontFamily: MONO, fontSize: 15, fontWeight: 800 }}>!</span>
        <div>
          <div style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.16em", color: T.actionAmber, marginBottom: 3 }}>YOUR MISSION</div>
          <div style={{ fontFamily: BODY, fontSize: 16, fontWeight: 700, lineHeight: 1.45, color: T.textPrimary }}>{art.intro}</div>
        </div>
      </div>

      {/* the real message */}
      <div style={{ background: T.paper, border: `1px solid ${T.hairline}`, borderRadius: 6, overflow: "hidden" }}>
        {art.device && (
          <div style={{ display: "flex", justifyContent: "space-between", fontFamily: MONO, fontSize: 11, letterSpacing: "0.08em", color: T.fileInk, background: "rgba(0,0,0,0.05)", padding: "8px 14px", borderBottom: `1px solid ${T.hairline}` }}>
            <span>{art.device.app}</span><span>{art.device.owner}</span>
          </div>
        )}
        <div style={{ padding: "16px 18px", display: "grid", gap: 9, fontSize: 15.5, lineHeight: 1.7, color: T.fileInk }}>
          {art.segments.map((s) => {
            if (!s.hotspotId) return <div key={s.id} style={{ fontFamily: s.mono ? MONO : BODY }}>{s.text}</div>;
            const isR = revealed[s.hotspotId];
            const isA = active === s.hotspotId;
            return (
              <button key={s.id} onClick={() => tap(s.hotspotId!)} className="sr-btn" disabled={locked && !isR} style={{
                justifySelf: "start", textAlign: "left", fontFamily: s.mono ? MONO : BODY, fontSize: "inherit", color: T.fileInk,
                background: isR ? `${T.threatRed}22` : `${T.actionAmber}22`,
                border: `2px ${isR ? "solid" : "dashed"} ${isR ? T.threatRed : T.actionAmber}`,
                borderRadius: 6, padding: "7px 12px", cursor: locked ? "default" : "pointer",
                opacity: locked && !isR ? 0.5 : 1,
                boxShadow: isA ? `0 0 0 3px ${T.actionAmber}44` : "none",
              }}>
                {s.text}{isR ? "  ✓" : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* progress + the lesson callout */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "14px 0 10px" }}>
        <span style={{ fontFamily: MONO, fontSize: 12, letterSpacing: "0.06em", color: allDone ? T.confirmedGreen : T.textSecondary }}>
          {count} of {total} tricks uncovered
        </span>
        <span style={{ display: "flex", gap: 5 }}>
          {art.hotspots.map((h) => <span key={h.id} style={{ width: 9, height: 9, borderRadius: "50%", background: revealed[h.id] ? T.confirmedGreen : T.hairline, boxShadow: revealed[h.id] ? `0 0 6px ${T.confirmedGreen}88` : "none" }} />)}
        </span>
      </div>

      {activeHs ? (
        <div style={{ borderLeft: `3px solid ${T.threatRed}`, background: `${T.threatRed}0E`, borderRadius: "0 6px 6px 0", padding: "14px 16px" }}>
          <div style={{ fontFamily: MONO, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", color: T.threatRed, marginBottom: 6 }}>{activeHs.label.toUpperCase()}</div>
          <div style={{ fontSize: 15, lineHeight: 1.6, color: T.textPrimary }}>{activeHs.reveal}</div>
        </div>
      ) : (
        <div style={{ fontFamily: MONO, fontSize: 13, color: T.textSecondary, padding: "8px 4px" }}>Tap a highlighted part of the message to find out why it's a trick.</div>
      )}

      {allDone && (
        <div style={{ marginTop: 18 }}>
          <Bubble who="wren" tone={T.confirmedGreen} speaking={speaking}>{art.doneLine}</Bubble>
          <div style={{ marginTop: 14 }}>
            {locked ? (
              // Render nothing here: this branch is only ever reached while
              // `locked` is true, which is exactly when the global "WREN IS
              // SPEAKING" pill (the hard lock's own affordance) is already
              // on screen. An earlier pass dropped the duplicate TEXT here
              // but kept a second animated dots indicator, which still read
              // as two things visibly pulsing on screen at once (UAT: Week
              // 5 "double speaking animation"). The global pill alone is
              // the single source of truth for this state everywhere now.
              null
            ) : (
              <AmberButton label="I'VE GOT IT →" onClick={() => { audio.click(); stopWren(); onDone(); }} />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* LEARN — tap-to-continue dialogue (law 8: the kid sets the pace) */
function LearnStage({ cycle, cycleIndex, reduced, audio, emit, onNext, voiceOn, init, onSub }: { cycle: CycleDef; cycleIndex: number; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void; onNext: () => void; voiceOn: boolean; init?: MissionSub["learn"]; onSub: OnSub }) {
  const speaking = useWrenSpeaking(); // so WREN's bubble icon only animates while she's actually talking
  const p = cycle.intel.prediction;
  const beats = cycle.intel.beats;
  const beatAudio = cycle.intel.beatAudio;
  // Narrator-led: WREN reads each beat and the lesson auto-advances as the clip
  // ends. Falls back to silent tap-through when there's no VO, voice is off, or
  // reduced-motion is on (a tap always advances too).
  const narrated = !!beatAudio && voiceOn && !reduced;
  const predAudio = cycle.intel.predictionAudio;
  // Carried on: the lines already read are back on screen, and the one they
  // were on plays again from its start.
  const [shown, setShown] = useState(reduced ? beats.length : Math.min(beats.length, Math.max(1, init?.shown ?? 1)));
  const [replies, setReplies] = useState<{ text: string; ok: boolean; response: string }[]>([]);
  const [hintShown, setHintShown] = useState(false);
  const settled = replies.some((r) => r.ok);
  const beatsDone = shown >= beats.length;
  // Force reading: a per-beat timer (scaled to the beat's length) must pass
  // before the next beat can be revealed, so kids can't machine-gun through.
  // Deliberately slow (~450ms/word, 3.5-9s) so they actually read it.
  const readMs = (t: string) => Math.min(9000, Math.max(3500, Math.round((t.trim().split(/\s+/).filter(Boolean).length || 1) * 450)));
  const [ready, setReady] = useState(reduced);
  // Delivery: teach ON the real message (artifact) when set, else chat beats.
  const artifact = cycle.intel.artifact;
  const [artifactDone, setArtifactDone] = useState(!!init?.artifactDone);
  const taught = artifact ? artifactDone : beatsDone;
  // Structure v2: no mid-lesson "your call". When there's no prediction, the
  // lesson is done as soon as it's been taught, and goes straight to PRACTICE.
  const lessonDone = taught && (!p || settled);
  // Anti-brute-force (#4): a wrong "your call" pick locks the options for a
  // few seconds and tells them to read it again, so they can't spam to green.
  const [retryLock, setRetryLock] = useState(false);
  // The "Now let's put it to work" bubble (and its PRACTICE IT button) must
  // appear when its OWN line starts, not when the last beat merely appears:
  // otherwise it animated in under the previous line's audio ("the animation
  // plays but nothing reads it out", UAT Mission 5), and its button was
  // already there for a Skip press to click, cutting the line 0.9s in.
  const [lastBeatEnded, setLastBeatEnded] = useState(!!init?.ended);
  const report = useEffectEvent(onSub);
  const [revealedIds, setRevealedIds] = useState<string[]>(() => init?.revealed ?? []);
  useEffect(() => { report({ learn: { shown, ended: lastBeatEnded, artifactDone, ...(revealedIds.length ? { revealed: revealedIds } : {}) } }); }, [shown, lastBeatEnded, artifactDone, revealedIds]);
  const bubbleReady = !!artifact || !!p || !narrated || lastBeatEnded;
  useEffect(() => {
    if (!narrated || !beatsDone || lastBeatEnded) return;
    const t = setTimeout(() => setLastBeatEnded(true), 30000); // never strand it if audio can't play
    return () => clearTimeout(t);
  }, [narrated, beatsDone, lastBeatEnded]);

  // Play the current beat's clip; when it finishes, reveal the next one.
  useIsoLayoutEffect(() => {
    // The ARTIFACT owns WREN on this cycle (it plays its own intro + reveals).
    // Bail so we never race it with a stopWren that drops the speaking-lock
    // while the intro is still playing.
    if (artifact) return;
    if (!narrated) {
      stopWren(); // cut any bookend VO bleeding in from the transmission
      return;
    }
    // Carried on after WREN had finished the lesson: nothing to say again.
    if (lastBeatEnded && shown >= beats.length) {
      stopWren();
      return;
    }
    const clip = beatAudio?.[shown - 1];
    if (!clip) {
      stopWren();
      if (shown >= beats.length) setLastBeatEnded(true);
      return;
    }
    let cancelled = false;
    playWren(clip, true, () => {
      if (cancelled) return;
      if (shown < beats.length) {
        setShown((s) => Math.min(beats.length, s + 1));
      } else if (predAudio?.question) {
        // Last beat finished — WREN asks the "your call" question out loud.
        playWren(predAudio.question, true);
      } else if (cycle.practiceIntroVoice) {
        // No prediction on this cycle (none of M1-5 use one today), so the
        // last beat finishing IS the hand-off into the practiceIntro bubble.
        // Chained here, not a separate effect watching `lessonDone` — that
        // was tried first and lost a race: `lessonDone` flips true in the
        // exact same render as this beat's own playWren call, and playWren
        // always cuts whatever's already playing, so the two calls fought
        // over the same render and the practice line silently lost.
        // Chaining through this onEnded guarantees it only starts once the
        // beat is actually done. (UAT: "the last speech box... doesn't get
        // read out", confirmed on every skill — a cycle WITH a prediction
        // still won't voice this line, since it only becomes `lessonDone`
        // via `settled` from a correct "your call" answer, a path this fix
        // doesn't touch.)
        setLastBeatEnded(true);
        playWren(cycle.practiceIntroVoice, true);
      } else {
        setLastBeatEnded(true);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, narrated]);
  // Silence WREN when leaving LEARN. MUST be a layout cleanup: it has to run
  // BEFORE the next stage's layout-effect playWren (e.g. PLAY's instructions),
  // or a passive cleanup would fire afterwards and cut the new narration + lock.
  useIsoLayoutEffect(() => () => stopWren(), []);
  // The beats-driven hand-off above (onEnded, line ~1045) never runs for an
  // artifact cycle — the artifact's own effect bails this whole hook out
  // early (`if (artifact) return`). ArtifactReveal voices its own intro,
  // hotspots, and doneLine, but the practiceIntro bubble below is rendered
  // by THIS component once `lessonDone` flips true, so it needs its own
  // voice trigger here, scoped to artifact cycles only (the beats path
  // already has its own, and double-firing would race it — see the comment
  // on the onEnded chain above).
  useEffect(() => {
    if (artifact && lessonDone && voiceOn && cycle.practiceIntroVoice) playWren(cycle.practiceIntroVoice, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonDone]);
  // Gate advancing whenever a new beat appears. Voice ON: the narrator paces it
  // and auto-advances when the clip ends — no early skip; a long safety fallback
  // only re-enables a manual tap if the audio can't play. Voice OFF: a slow
  // read-timer makes them actually read the message first.
  useEffect(() => {
    if (reduced || beatsDone) { setReady(true); return; }
    setReady(false);
    const t = setTimeout(() => setReady(true), narrated ? 30000 : readMs(beats[shown - 1] ?? ""));
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, reduced, beatsDone, narrated]);

  const more = () => {
    if (!ready) return;
    audio.click();
    setShown((s) => Math.min(beats.length, s + 1));
  };

  const choose = (i: number) => {
    if (!p) return;
    if (retryLock || settled || replies.some((r) => r.text === p.options[i])) return;
    const ok = i === p.answer;
    setReplies((r) => [...r, { text: p.options[i], ok, response: ok ? p.right : p.wrong }]);
    if (ok) {
      audio.latch();
      if (voiceOn && !reduced && predAudio?.right) playWren(predAudio.right, true);
    } else {
      audio.thud();
      setRetryLock(true); // make them stop and re-read before trying again
      if (voiceOn && !reduced && predAudio?.wrong) {
        playWren(predAudio.wrong, true, () => setRetryLock(false));
      } else {
        setTimeout(() => setRetryLock(false), 5000);
      }
    }
  };

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      {artifact && !artifactDone ? (
        <ArtifactReveal art={artifact} voiceOn={voiceOn} reduced={reduced} audio={audio} onDone={() => setArtifactDone(true)} initRevealed={init?.revealed} onRevealed={setRevealedIds} />
      ) : (
      <div style={{ display: "grid", gap: 14 }}>
        {!artifact && beats.slice(0, shown).map((b, i) => (
          <Bubble key={i} who="wren" speaking={i === shown - 1 ? speaking : false}>
            {b}
          </Bubble>
        ))}

        {!artifact && !beatsDone && (ready ? (
          <button onClick={more} className="sr-btn sr-choice" style={{ justifySelf: "start", display: "flex", gap: 10, alignItems: "center", background: T.panel, border: `1px solid ${T.arcCyan}55`, borderRadius: 12, padding: "10px 16px", cursor: "pointer", color: T.arcCyan, fontFamily: MONO, fontSize: 12.5, letterSpacing: "0.06em" }}>
            <TypingDots /> TAP FOR MORE
          </button>
        ) : narrated ? (
          // Render nothing: this branch covers the entire window the clip
          // is arming/playing, which is the same window the global "WREN IS
          // SPEAKING" pill is already up for. An earlier pass dropped the
          // duplicate TEXT here but kept a second animated dots indicator —
          // still two things visibly pulsing on screen at once (UAT: Week 5
          // "double speaking animation"). The global pill is the single
          // source of truth for this state everywhere now.
          null
        ) : (
          <div style={{ justifySelf: "start", display: "flex", flexDirection: "column", gap: 7, width: 210 }} aria-label="read the message">
            <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: T.arcCyan }}>READ THE MESSAGE...</span>
            <span style={{ display: "block", height: 4, borderRadius: 2, background: T.hairline, overflow: "hidden" }}>
              <span key={shown} style={{ display: "block", height: "100%", background: T.arcCyan, transformOrigin: "left", transform: "scaleX(0)", animation: `sr-read ${readMs(beats[shown - 1] ?? "")}ms linear forwards` }} />
            </span>
          </div>
        ))}

        {taught && p && (
          <Bubble who="wren" tone={T.actionAmber} speaking={speaking}>
            <span style={{ display: "block", fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.12em", color: T.actionAmber, marginBottom: 6 }}>
              YOUR CALL
            </span>
            {p.question}
          </Bubble>
        )}

        {/* Optional guided help before answering */}
        {taught && p && !settled && p.hint && (
          hintShown ? (
            <Bubble who="wren" tone={T.arcCyan}>
              <span style={{ display: "block", fontFamily: MONO, fontSize: 10.5, letterSpacing: "0.12em", color: T.arcCyan, marginBottom: 6 }}>HINT</span>
              {p.hint}
            </Bubble>
          ) : (
            <button
              onClick={() => { audio.click(); setHintShown(true); }}
              className="sr-btn"
              style={{ justifySelf: "start", background: `${T.arcCyan}14`, border: `1.5px solid ${T.arcCyan}88`, borderRadius: 10, padding: "10px 16px", cursor: "pointer", color: T.arcCyan, fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", boxShadow: `0 0 14px ${T.arcCyan}22` }}
            >
              NEED A HINT?
            </button>
          )
        )}

        {replies.map((r, i) => (
          <div key={i} style={{ display: "grid", gap: 14 }}>
            <div className="sr-msg" style={{ display: "flex", gap: 12, flexDirection: "row-reverse", alignItems: "flex-end" }}>
              <Face who="you" />
              <div style={{ maxWidth: "78%", background: r.ok ? `${T.confirmedGreen}12` : `${T.threatRed}10`, border: `1px solid ${r.ok ? T.confirmedGreen : T.threatRed}88`, borderRadius: "14px 14px 3px 14px", padding: "12px 16px", fontSize: 16, lineHeight: 1.6 }}>
                {r.text}
              </div>
            </div>
            <Bubble who="wren" tone={r.ok ? T.confirmedGreen : undefined} speaking={i === replies.length - 1 ? speaking : false}>
              {r.response}
            </Bubble>
          </div>
        ))}

        {taught && p && !settled && (retryLock ? (
          <div style={{ justifySelf: "end", display: "flex", flexDirection: "column", gap: 7, width: 230, alignItems: "flex-end" }} aria-label="read it again">
            <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: T.threatRed }}>READ IT AGAIN, THEN TRY...</span>
            <span style={{ display: "block", width: "100%", height: 4, borderRadius: 2, background: T.hairline, overflow: "hidden" }}>
              {voiceOn && !reduced && predAudio?.wrong ? (
                <span className="sr-indeterminate" style={{ display: "block", height: "100%", background: T.threatRed }} />
              ) : (
                <span key={replies.length} style={{ display: "block", height: "100%", background: T.threatRed, transformOrigin: "left", transform: "scaleX(0)", animation: "sr-read 5000ms linear forwards" }} />
              )}
            </span>
          </div>
        ) : (
          <div className="sr-msg" style={{ display: "grid", gap: 10, justifyItems: "end" }}>
            {p.options.map((o, i) =>
              replies.some((r) => r.text === o) ? null : (
                <button key={o} onClick={() => choose(i)} className="sr-btn sr-choice" style={{ textAlign: "right", fontSize: 15.5, lineHeight: 1.55, color: T.actionAmber, background: `${T.actionAmber}0A`, border: `1px solid ${T.actionAmber}55`, borderRadius: "14px 14px 3px 14px", padding: "13px 17px", cursor: "pointer", maxWidth: "82%" }}>
                  {o}
                </button>
              ),
            )}
          </div>
        ))}
      </div>
      )}

      {lessonDone && bubbleReady && (
        <div className="sr-msg" style={{ display: "grid", gap: 18, marginTop: 22 }}>
          {/* WREN bridges into practice so the lone button never floats in empty
              space, and the child knows exactly what the next screen asks. */}
          <Bubble who="wren">
            {cycle.practiceIntro ?? `Now let's put it to work. On the next screen: ${cycle.instruction ?? "give it a go."}`}
          </Bubble>
          <div style={{ justifySelf: "start" }}>
            <AmberButton
              label="PRACTICE IT →"
              onClick={() => {
                emit({ type: "INTEL_COMPLETED", sourceKey: `cycle-${cycleIndex}` });
                onNext();
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* PLAY — instruction strip + one focal zone (mechanics render below) */
function PlayStage({ cycle, cycleIndex, reduced, audio, emit, onNext, voiceOn }: { cycle: CycleDef; cycleIndex: number; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void; onNext: () => void; voiceOn: boolean }) {
  const fw = cycle.fieldwork;
  const instruction = cycle.instruction ?? fw.payload.intro;
  // WREN explains the challenge once when PLAY opens (#4), then hands over.
  useIsoLayoutEffect(() => {
    if (cycle.playAudio && voiceOn) playWren(cycle.playAudio, true);
    else stopWren();
    return () => stopWren();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const handle = (e: { kind: string; mastery?: boolean }) => {
    if (e.kind === "COMPLETED") {
      emit({ type: "FIELDWORK_COMPLETED", sourceKey: `cycle-${cycleIndex}`, mastery: !!e.mastery });
      onNext();
    }
  };
  const props = { reduced, audio, onEvent: handle, voiceOn } as const;
  return (
    <div>
      {/* the instruction strip — the only amber text on screen */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, background: `${T.actionAmber}12`, border: `1px solid ${T.actionAmber}66`, borderRadius: 4, padding: "13px 16px", marginBottom: 16 }}>
        <span aria-hidden style={{ fontFamily: MONO, fontSize: 16, color: T.actionAmber }}>▶</span>
        <span style={{ fontFamily: MONO, fontSize: 15, fontWeight: 600, color: T.actionAmber, letterSpacing: "0.02em" }}>{instruction}</span>
      </div>
      {fw.verb === "INSPECT" && <Inspect payload={fw.payload} {...props} />}
      {fw.verb === "DECIDE" && <Decide payload={fw.payload} {...props} />}
      {fw.verb === "TRACE" && <Trace payload={fw.payload} {...props} />}
      {fw.verb === "PROFILE" && <Profile payload={fw.payload} {...props} />}
      {fw.verb === "SIMULATE" && <Simulate payload={fw.payload} {...props} />}
      {fw.verb === "BUILD" && <Build payload={fw.payload} {...props} />}
      {fw.verb === "CIPHER" && <Cipher payload={fw.payload} {...props} />}
      {fw.verb === "SORT" && <Sort payload={fw.payload} {...props} />}
      {fw.verb === "METER" && <Meter payload={fw.payload} {...props} />}
      {fw.verb === "REDACT" && <Redact payload={fw.payload} {...props} />}
      {fw.verb === "UNMASK" && <Unmask payload={fw.payload} {...props} />}
    </div>
  );
}

/* SKILL CHECK — a short immediate-feedback practice check after PRACTICE, so
   each skill takes a few questions to complete, not just the one fieldwork
   exercise. Each question reveals right/wrong at once: a green tick + WREN's
   spoken confirmation on the correct answer, or a red nudge + voice that lets
   the child try the same question again. Matches the practice feel of blocks
   2-4. Optional per cycle (`cycle.checkpoint.questions`). */
/** An advance button that stays locked for a few seconds so the child actually
 *  reviews what's on screen before moving on (a filling bar shows the wait). */
function GatedButton({ label, onClick, delayMs = 3500, note = "TAKE A MOMENT TO REVIEW..." }: { label: string; onClick: () => void; delayMs?: number; note?: string }) {
  const [ready, setReady] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return;
    const t = setTimeout(() => setReady(true), delayMs);
    return () => clearTimeout(t);
  }, [delayMs]);
  if (ready) return <AmberButton label={label} onClick={onClick} />;
  return (
    <div style={{ display: "inline-flex", flexDirection: "column", gap: 7, minWidth: 230 }} aria-label="review time">
      <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: T.textSecondary }}>{note}</span>
      <span style={{ display: "block", height: 4, borderRadius: 2, background: T.hairline, overflow: "hidden" }}>
        <span style={{ display: "block", height: "100%", background: T.confirmedGreen, transformOrigin: "left", transform: "scaleX(0)", animation: `sr-read ${delayMs}ms linear forwards` }} />
      </span>
    </div>
  );
}

/** Show a question's options in the given order (shuffled, so the correct
 *  answer isn't in a predictable slot); returns the reordered options with the
 *  remapped answer index. The orders come from ordersFor, so a carried-on
 *  question shows its options where they were. */
function orderQ<Q extends { options: string[]; answer: number }>(q: Q, order: number[]): Q {
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

const CHK_NUDGES = ["/audio/wren/chk-nudge-1.mp3", "/audio/wren/chk-nudge-2.mp3", "/audio/wren/chk-nudge-3.mp3"];
const CHK_NUDGE_TEXTS = ["Not quite. Take another look and try again.", "Not that one. Have another go.", "Close, but not it. Try again."];
let chkNudgeI = 0;

function QuizStage({ cycle, cycleIndex, reduced, audio, emit, onNext, voiceOn, init, onSub }: { cycle: CycleDef; cycleIndex: number; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void; onNext: () => void; voiceOn: boolean; init?: MissionSub["quiz"]; onSub: OnSub }) {
  const [orders] = useState(() => ordersFor((cycle.checkpoint?.questions ?? []).map((q) => q.options.length), init?.orders));
  const [questions] = useState(() => (cycle.checkpoint?.questions ?? []).map((q, i) => orderQ(q, orders[i])));
  // Carried on: the question they were on, answered or not, as they left it
  // (WREN's "well done" was already heard, so its Next button is ready).
  const [idx, setIdx] = useState(() => Math.min(Math.max(0, init?.idx ?? 0), Math.max(0, questions.length - 1)));
  const [solved, setSolved] = useState(!!init?.solved);
  const [wrong, setWrong] = useState<number | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);
  const [reviewReady, setReviewReady] = useState(!!init?.solved);
  const report = useEffectEvent(onSub);
  useEffect(() => { report({ quiz: { idx, solved, orders } }); }, [idx, solved, orders]);
  const q = questions[idx];

  useSkipToComplete(() => {
    // UAT Skip: pass the whole checkpoint at once, not just the current question.
    stopWren();
    emit({
      type: "CHECKPOINT_PASSED",
      sourceKey: `cycle-${cycleIndex}`,
      evidence: questions.map((qq) => ({ questionId: qq.id, answerIndex: qq.answer, attempts: 1 })),
    });
    audio.stamp();
    onNext();
  });

  useEffect(() => { if (!questions.length) onNext(); return () => stopWren(); }, []);
  if (!q) return null;

  const pick = (i: number) => {
    if (solved) return;
    if (i === q.answer) {
      setSolved(true); setWrong(null); setNudge(null); audio.latch();
      onSub({ quiz: { idx, solved: true, orders } }); // saved from the tap itself
      if (voiceOn && q.okVoice) { setReviewReady(false); playWren(q.okVoice, true, () => setReviewReady(true)); }
      else setReviewReady(true); // no clip to wait for — the button's own timer paces it
    } else {
      setWrong(i); audio.thud();
      const k = chkNudgeI++ % CHK_NUDGES.length;
      setNudge(CHK_NUDGE_TEXTS[k]);
      if (voiceOn) playWren(CHK_NUDGES[k], true);
    }
  };

  const next = () => {
    stopWren();
    if (idx + 1 < questions.length) { setIdx(idx + 1); setSolved(false); setWrong(null); setNudge(null); setReviewReady(false); audio.click(); onSub({ quiz: { idx: idx + 1, solved: false, orders } }); return; }
    emit({
      type: "CHECKPOINT_PASSED",
      sourceKey: `cycle-${cycleIndex}`,
      evidence: questions.map((qq) => ({ questionId: qq.id, answerIndex: qq.answer, attempts: 1 })),
    });
    audio.stamp();
    onNext();
  };

  return (
    <section style={{ maxWidth: 680, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <Eyebrow text={`Skill check, question ${idx + 1} of ${questions.length}`} color={T.confirmedGreen} />
        <span style={{ display: "flex", gap: 6 }} aria-label={`question ${idx + 1} of ${questions.length}`}>
          {questions.map((_, i) => {
            const done = i < idx || (i === idx && solved);
            const col = done ? T.confirmedGreen : i === idx ? T.actionAmber : T.hairline;
            return <span key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: col, boxShadow: col !== T.hairline ? `0 0 8px ${col}88` : "none" }} />;
          })}
        </span>
      </div>
      <div style={{ background: T.panel, border: `1px solid ${T.hairline}`, borderRadius: 4, padding: "18px 20px" }}>
        <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.6, color: T.textPrimary }}>{q.question}</p>
        {q.evidence && <p style={{ margin: "10px 0 0", fontFamily: MONO, fontSize: 13, color: T.textSecondary, wordBreak: "break-word" }}>{q.evidence}</p>}
      </div>
      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {q.options.map((o, i) => {
          const isRight = solved && i === q.answer;
          const isWrong = wrong === i && !solved;
          const border = isRight ? T.confirmedGreen : isWrong ? T.threatRed : T.hairline;
          const bg = isRight ? `${T.confirmedGreen}14` : isWrong ? `${T.threatRed}14` : T.panelRaised;
          const col = isRight ? T.confirmedGreen : isWrong ? T.threatRed : T.textPrimary;
          return (
            <button key={i} onClick={() => pick(i)} className="sr-btn" disabled={solved}
              style={{
                textAlign: "left", fontFamily: MONO, fontSize: 14, lineHeight: 1.5,
                color: col, background: bg, border: `1.5px solid ${border}`, borderRadius: 6, padding: "13px 16px",
                cursor: solved ? "default" : "pointer", opacity: solved && !isRight ? 0.5 : 1,
              }}>
              {isRight ? "✓ " : ""}{o}
            </button>
          );
        })}
      </div>
      {nudge && !solved && <p style={{ marginTop: 12, fontFamily: MONO, fontSize: 13, fontWeight: 600, color: T.threatRed }}>{nudge}</p>}
      {solved && (
        <div style={{ marginTop: 16 }}>
          {q.ok && <Bubble who="wren" tone={T.confirmedGreen} speaking={voiceOn && !!q.okVoice && !reviewReady}>{q.ok}</Bubble>}
          <div style={{ marginTop: 14 }}>
            {voiceOn && q.okVoice ? (
              reviewReady ? (
                <AmberButton label={idx + 1 < questions.length ? "NEXT QUESTION →" : "SKILL LOCKED IN →"} onClick={next} />
              ) : (
                <div style={{ display: "inline-flex", flexDirection: "column", gap: 7, minWidth: 230 }} aria-label="review time">
                  <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: T.textSecondary }}>TAKE A MOMENT...</span>
                  <span style={{ display: "block", height: 4, borderRadius: 2, background: T.hairline, overflow: "hidden" }}>
                    <span className="sr-indeterminate" style={{ display: "block", height: "100%", background: T.confirmedGreen }} />
                  </span>
                </div>
              )
            ) : (
              <GatedButton label={idx + 1 < questions.length ? "NEXT QUESTION →" : "SKILL LOCKED IN →"} onClick={next} delayMs={reduced ? 0 : 2600} note="TAKE A MOMENT..." />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

/* --------------------------------------------------------- case test */

/**
 * CASE TEST — the must-pass end-of-case exam. The child answers every
 * question BLIND: no right/wrong is shown per question. At the end they see
 * only their score. `def.pass` or more closes the case; below it, they must
 * resit the WHOLE case, and are never told which questions they missed.
 */
function CatchThemStage({ def, actor, reduced, audio, emit, onPass, onResit, voiceOn, init, onSub }: {
  def: CatchThemDef; actor: string; reduced: boolean;
  audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void;
  onPass: () => void; onResit: () => void; voiceOn: boolean;
  init?: MissionSub["test"]; onSub: OnSub;
}) {
  // Shuffle options once (correct answer not always first), and keep fresh order.
  const [orders] = useState(() => ordersFor(def.scenarios.map((q) => q.options.length), init?.orders));
  const [scenarios] = useState(() => def.scenarios.map((q, i) => orderQ(q, orders[i])));
  const speaking = useWrenSpeaking(); // lock "start the test" while she reads the intro
  const [introEnded, setIntroEnded] = useState(false); // set when the intro clip finishes
  const spokeRef = useRef(false); // did the intro ever actually start speaking?
  // Carried on: the test as they left it. Answers are saved as the option's
  // words, since the options are shuffled afresh each time the test opens.
  const [phase, setPhase] = useState<"intro" | "test" | "passed" | "failed">(init?.phase ?? "intro");

  // Focus/study music bed ("Guardian Calm", the same track Cyber Heroes uses)
  // under the must-pass exam. Starts once the test begins (kept calm and clean
  // during WREN's spoken intro), stops when the stage unmounts. Gated on voiceOn.
  const focusMusic = voiceOn && phase !== "intro";
  useEffect(() => {
    if (!focusMusic) return;
    playBGM("bgmFocus");
    return () => stopBGM(700);
  }, [focusMusic]);
  const [idx, setIdx] = useState(() => Math.min(Math.max(0, init?.idx ?? 0), scenarios.length - 1));
  const optionAt = (i: number, text: string | null | undefined) => (text == null ? -1 : scenarios[i]?.options.indexOf(text) ?? -1);
  const [picked, setPicked] = useState<number | null>(() => {
    const i = init ? optionAt(Math.min(Math.max(0, init.idx), scenarios.length - 1), init.picked) : -1;
    return i >= 0 ? i : null;
  });
  const [answers, setAnswers] = useState<number[]>(() => (init?.answers ?? []).map((t, i) => optionAt(i, t)));
  const [passReviewReady, setPassReviewReady] = useState(init?.phase === "passed");
  // Saved when the learner moves on (a new question, or the end of the test),
  // not on every tap of an option: an answer counts once Next is pressed, and
  // one save per question keeps the newest place the only one in flight.
  const report = useEffectEvent(() => {
    const text = (i: number, oi: number | null | undefined) => (oi != null && oi >= 0 ? scenarios[i]?.options[oi] ?? null : null);
    onSub({ test: { phase, idx, answers: answers.map((oi, i) => text(i, oi)), picked: text(idx, picked), orders } });
  });
  useEffect(() => { report(); }, [phase, idx]);
  const s = scenarios[idx];
  const score = scenarios.reduce((n, sc, i) => n + (answers[i] === sc.answer ? 1 : 0), 0);

  useSkipToComplete(() => {
    // UAT Skip: pass the whole 19-question test at once, from any phase
    // (intro, mid-test, or waiting on the review bar) — no honest score to
    // show, so the "X out of Y" readout just won't reflect a real run.
    stopWren();
    setPhase("passed");
    setPassReviewReady(true);
    audio.stamp();
    emit({ type: "CHECKPOINT_PASSED", sourceKey: "case-test", evidence: [] });
  });

  const begin = () => { audio.click(); setPhase("test"); };

  // Change your answer freely until you press NEXT; nothing is revealed as you go.
  const pick = (i: number) => {
    setPicked(i);
    setAnswers((a) => { const n = [...a]; n[idx] = i; return n; });
    audio.click();
  };

  const next = () => {
    if (picked === null) return;
    const words = (i: number, oi: number | null | undefined) => (oi != null && oi >= 0 ? scenarios[i]?.options[oi] ?? null : null);
    const given = scenarios.map((_, i) => words(i, i === idx ? picked : answers[i]));
    // Saved from the tap itself, so a tab closed straight after it keeps it.
    if (idx + 1 < scenarios.length) { setIdx(idx + 1); setPicked(null); audio.click(); onSub({ test: { phase: "test", idx: idx + 1, answers: given, picked: null, orders } }); return; }
    // last question answered — tally (current pick may not be flushed into answers yet)
    const got = scenarios.reduce((n, sc, i) => n + ((i === idx ? picked : answers[i]) === sc.answer ? 1 : 0), 0);
    if (got >= def.pass) {
      setPhase("passed"); audio.stamp();
      onSub({ test: { phase: "passed", idx, answers: given, picked: null, orders } });
      emit({ type: "CHECKPOINT_PASSED", sourceKey: "case-test", evidence: [] });
      if (voiceOn && def.voice?.pass) playWren(def.voice.pass, true, () => setPassReviewReady(true));
    } else {
      setPhase("failed"); audio.thud();
      onSub({ test: { phase: "failed", idx, answers: given, picked: null, orders } });
      if (voiceOn && def.voice?.fail) playWren(def.voice.fail, true);
    }
  };

  // The ~24s intro clip used to autoplay on mount. On a cold deep-link
  // (&at=test, how testers retest this one screen) the browser blocks that
  // autoplay before any gesture has happened; the engine's generic "replay
  // the blocked line on the next tap" fallback then fired on the STUDENT'S
  // next tap, which is "START THE TEST" — so the full clip played over
  // question 1. Two targeted fixes around that replay both failed real
  // verification (see UAT item #2). Fix at the root instead: never autoplay
  // this clip. It only ever plays from a real, direct click on the button
  // below, so there's nothing for the browser to block and nothing queued
  // to misfire later.
  const [introStarted, setIntroStarted] = useState(false);
  const introVoiced = voiceOn && !!def.voice?.intro;
  const startIntroVoice = () => {
    if (introStarted) return;
    setIntroStarted(true);
    playWren(def.voice!.intro!, true, () => setIntroEnded(true));
  };
  useEffect(() => {
    if (!introStarted) return;
    // Last resort well past the ~24s clip: if the end event never fires, START
    // still frees so a child is never stuck on the intro.
    const t = setTimeout(() => setIntroEnded(true), 30000);
    return () => clearTimeout(t);
  }, [introStarted]);
  useEffect(() => () => stopWren(), []); // stop any clip if this stage unmounts mid-line
  useEffect(() => { if (speaking) spokeRef.current = true; }, [speaking]);

  // Can only START once WREN has FINISHED the intro. onEnded is the exact signal
  // (the 24s clip runs longer than any lock timer, so we don't trust `speaking`
  // alone here). Fallbacks: no voiced intro, or a blocked/failed clip that
  // spoke-then-stopped, so a child is never trapped on the intro screen.
  const canStart = !introVoiced || introEnded || (spokeRef.current && !speaking);

  if (phase === "intro") {
    return (
      <section style={{ maxWidth: 620, margin: "0 auto", textAlign: "center" }}>
        <Eyebrow text="Final step: the test" color={T.arcCyan} />
        <h1 style={{ fontFamily: BODY, fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 800, margin: "12px 0 18px" }}>
          Time for the Test
        </h1>
        <div style={{ textAlign: "left", marginBottom: 22 }}>
          <Bubble who="wren" tone={T.arcCyan} speaking={speaking}>{def.intro}</Bubble>
        </div>
        <p style={{ fontFamily: MONO, fontSize: 13, color: T.textSecondary, marginBottom: 20 }}>
          {scenarios.length} questions. Get {def.pass} right, and you close the case. If you get fewer than {def.pass}, you&apos;ll play the whole case again.
        </p>
        {canStart ? (
          <AmberButton label="START THE TEST →" onClick={begin} />
        ) : introStarted ? (
          // Render nothing: this is the exact "Time for the Test" screen
          // the duplicate was originally reported on. !canStart while
          // introStarted only ever overlaps with the global hard lock being
          // up (intro narration actively playing), so the global "WREN IS
          // SPEAKING" pill is always the one already on screen here. An
          // earlier pass dropped the duplicate TEXT but kept a second
          // animated dots indicator, which still reads as two things
          // pulsing at once.
          null
        ) : (
          <GhostButton label="▶ Hear the briefing" onClick={startIntroVoice} />
        )}
      </section>
    );
  }

  if (phase === "passed") {
    return (
      <section style={{ maxWidth: 660, margin: "0 auto", textAlign: "center", position: "relative" }}>
        <StampMark text="PASSED" visible reduced={reduced} color={T.confirmedGreen} style={{ position: "absolute", top: -6, right: 8 }} />
        <Eyebrow text="Test passed" color={T.confirmedGreen} />
        <h1 style={{ fontFamily: BODY, fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 800, margin: "12px 0 14px", color: T.confirmedGreen }}>
          You Passed
        </h1>
        <p style={{ fontFamily: MONO, fontSize: 18, fontWeight: 700, color: T.textPrimary, marginBottom: 16 }}>
          You scored {score} out of {scenarios.length}.
        </p>
        <div style={{ textAlign: "left", margin: "0 0 16px" }}>
          <Bubble who="wren" tone={T.confirmedGreen} speaking={voiceOn && !!def.voice?.pass && !passReviewReady}>
            That's the real thing, Agent. You earned this yourself. Now here's how each one went.
          </Bubble>
        </div>
        {/* feedback AFTER passing — never during the test */}
        <div style={{ display: "grid", gap: 10, textAlign: "left", marginBottom: 22 }}>
          {scenarios.map((sc, i) => {
            const gotIt = answers[i] === sc.answer;
            return (
              <div key={sc.id} style={{ background: T.panel, border: `1px solid ${(gotIt ? T.confirmedGreen : T.threatRed)}55`, borderLeft: `3px solid ${gotIt ? T.confirmedGreen : T.threatRed}`, borderRadius: 4, padding: "12px 14px" }}>
                <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: T.textSecondary }}>{sc.prompt}</p>
                <p style={{ margin: "8px 0 0", fontFamily: MONO, fontSize: 13, color: T.confirmedGreen }}>✓ {sc.options[sc.answer]}</p>
                {!gotIt && (
                  <p style={{ margin: "4px 0 0", fontFamily: MONO, fontSize: 12.5, color: T.threatRed }}>You put: {sc.options[answers[i]] ?? "nothing"}</p>
                )}
              </div>
            );
          })}
        </div>
        {voiceOn && def.voice?.pass ? (
          passReviewReady ? (
            <AmberButton label="CLOSE THE CASE →" onClick={onPass} />
          ) : (
            <div style={{ display: "inline-flex", flexDirection: "column", gap: 7, minWidth: 230 }} aria-label="review time">
              <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 700, letterSpacing: "0.06em", color: T.textSecondary }}>LOOK OVER YOUR ANSWERS...</span>
              <span style={{ display: "block", height: 4, borderRadius: 2, background: T.hairline, overflow: "hidden" }}>
                <span className="sr-indeterminate" style={{ display: "block", height: "100%", background: T.confirmedGreen }} />
              </span>
            </div>
          )
        ) : (
          <GatedButton label="CLOSE THE CASE →" onClick={onPass} delayMs={7000} note="LOOK OVER YOUR ANSWERS..." />
        )}
      </section>
    );
  }

  if (phase === "failed") {
    return (
      <section style={{ maxWidth: 620, margin: "0 auto", textAlign: "center" }}>
        <Eyebrow text="Not this time" color={T.actionAmber} />
        <h1 style={{ fontFamily: BODY, fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 800, margin: "12px 0 14px", color: T.actionAmber }}>
          Not Quite Yet
        </h1>
        <p style={{ fontFamily: MONO, fontSize: 18, fontWeight: 700, color: T.textPrimary, marginBottom: 6 }}>
          You scored {score} out of {scenarios.length}.
        </p>
        <p style={{ fontFamily: MONO, fontSize: 13, color: T.textSecondary, marginBottom: 18 }}>
          You needed {def.pass} to pass.
        </p>
        <div style={{ textAlign: "left", margin: "0 0 22px" }}>
          <Bubble who="wren" tone={T.actionAmber} speaking={speaking}>
            Close, but not there yet. Run the case again and it'll stick. No shortcuts, that's how you really learn it.
          </Bubble>
        </div>
        <AmberButton label="RESIT THE CASE →" onClick={onResit} />
      </section>
    );
  }

  // phase === "test" — questions answered blind, no right/wrong shown
  const answered = picked !== null;
  return (
    <section style={{ maxWidth: 680, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <Eyebrow text={`The test, question ${idx + 1} of ${scenarios.length}`} color={T.arcCyan} />
        <span style={{ display: "flex", gap: 6 }} aria-label={`question ${idx + 1} of ${scenarios.length}`}>
          {scenarios.map((_, i) => {
            const isAnswered = answers[i] != null || (i === idx && answered);
            const col = isAnswered ? T.arcCyan : i === idx ? T.actionAmber : T.hairline;
            return <span key={i} style={{ width: 10, height: 10, borderRadius: "50%", background: col, boxShadow: col !== T.hairline ? `0 0 8px ${col}88` : "none" }} />;
          })}
        </span>
      </div>

      <div style={{ background: T.panel, border: `1px solid ${T.hairline}`, borderRadius: 4, padding: "18px 20px" }}>
        <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.6, color: T.textPrimary }}>{s.prompt}</p>
        {s.evidence && (
          <p style={{ margin: "12px 0 0", fontFamily: MONO, fontSize: 13.5, color: T.arcCyan, background: T.inkBlack, border: `1px solid ${T.hairline}`, borderRadius: 3, padding: "10px 12px", wordBreak: "break-all" }}>
            {s.evidence}
          </p>
        )}
      </div>

      <div style={{ display: "grid", gap: 10, marginTop: 14 }}>
        {s.options.map((o, i) => {
          const isPick = picked === i;
          return (
            <button
              key={i}
              onClick={() => pick(i)}
              className="sr-btn"
              aria-pressed={isPick}
              style={{
                textAlign: "left", fontFamily: MONO, fontSize: 14, lineHeight: 1.5,
                color: isPick ? T.arcCyan : T.textPrimary,
                background: isPick ? `${T.arcCyan}22` : T.panelRaised,
                border: `1.5px solid ${isPick ? T.arcCyan : T.hairline}`,
                borderRadius: 6, padding: "13px 16px", cursor: "pointer",
                boxShadow: isPick ? `0 0 0 2px ${T.arcCyan}33` : `inset 0 1px 0 rgba(255,255,255,0.05)`,
              }}
            >
              {o}
            </button>
          );
        })}
      </div>

      {answered && (
        <div style={{ marginTop: 16 }}>
          <AmberButton label={idx + 1 < scenarios.length ? "NEXT QUESTION →" : "FINISH THE TEST →"} onClick={next} />
        </div>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- boss */

function BossScene({ manifest, reduced, audio, voiceOn, emit, onNext, onBossDown, init, onSub }: { manifest: MissionManifest; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; voiceOn: boolean; emit: (e: AwardEvent) => void; onNext: () => void; onBossDown: () => void; init?: MissionSub["boss"]; onSub: OnSub }) {
  const Incident = manifest.incident.component;
  // Carried on: a fight that was under way starts again from its first
  // phase (it moves, so it cannot pick up mid-phase); a boss already beaten
  // stays beaten. XP from phases cleared last time is never paid twice.
  const [started, setStarted] = useState(init === "fight" || init === "down");
  const [complete, setComplete] = useState(init === "down");
  const report = useEffectEvent(onSub);
  useEffect(() => { report({ boss: complete ? "down" : started ? "fight" : "intro" }); }, [started, complete]);
  const bossIsDown = useEffectEvent(onBossDown);
  useEffect(() => { if (init === "down") bossIsDown(); }, [init]);
  const phaseNames = manifest.incident.phaseNames ?? Array.from({ length: manifest.incident.phases }, (_, i) => `PHASE ${i + 1}`);

  if (!started) {
    // Widened from 640 (owner: boss intro/battle panels read as too
    // small/squished, same report across every mission) — the page's own
    // outer content column caps out around 830px, so this now fills it
    // rather than leaving a narrow column inside a narrow column.
    return (
      <section style={{ maxWidth: 820, margin: "0 auto" }}>
        <Eyebrow text="Boss: live case" color={T.threatRed} />
        <h1 style={{ fontFamily: BODY, fontSize: "clamp(28px, 5vw, 44px)", fontWeight: 800, letterSpacing: "-0.01em", margin: "12px 0 26px", textShadow: `0 0 40px ${T.threatRed}33` }}>
          <Resolve text={manifest.incident.title} reduced={reduced} />
        </h1>
        {/* Padding bumped up (owner: this panel reads as too small/cramped
            on the boss intro specifically) — scoped here via inline style
            rather than the shared .sr-panel/.sr-brackets rule, which the
            skill-complete map moment also uses and shouldn't change. */}
        <div className="sr-panel sr-brackets" style={{ background: `${T.panelRaised}D9`, border: `1px solid ${T.threatRed}44`, padding: "38px 32px 32px" }}>
          <div style={{ display: "flex", gap: 24, alignItems: "center", marginBottom: 20 }}>
            {manifest.actor.portrait && (
              <div className={reduced ? undefined : "sr-takeover"} style={{ position: "relative", flexShrink: 0 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={manifest.actor.portrait} alt={manifest.actor.codename} style={{ width: 140, height: 176, objectFit: "cover", borderRadius: 4, border: `2px solid ${T.threatRed}88`, boxShadow: `0 0 30px ${T.threatRed}44` }} />
                <span aria-hidden className="sr-blink" style={{ position: "absolute", top: 6, right: 6, width: 8, height: 8, borderRadius: "50%", background: T.threatRed, boxShadow: `0 0 10px ${T.threatRed}` }} />
              </div>
            )}
            <div>
              <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: "0.12em", color: T.threatRed }}>
                {manifest.actor.codename} IS LIVE
              </div>
              <div style={{ fontSize: 15, lineHeight: 1.6, color: T.textSecondary, marginTop: 6 }}>
                Use all {manifest.cycles.length} skills. Beat the phases. No timer. Think, then act.
              </div>
            </div>
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {phaseNames.map((n, i) => (
              <div key={n} style={{ display: "flex", gap: 12, alignItems: "center", fontFamily: MONO, fontSize: 13, color: T.textSecondary }}>
                <span style={{ display: "grid", placeItems: "center", width: 26, height: 26, borderRadius: 3, border: `1px solid ${T.threatRed}66`, color: T.threatRed, fontSize: 12 }}>
                  {i + 1}
                </span>
                {n}
              </div>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 24 }}>
          <AmberButton label="FIGHT →" onClick={() => { audio.click(); setStarted(true); }} />
        </div>
      </section>
    );
  }

  return (
    <section>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 18, flexWrap: "wrap", gap: 8 }}>
        <Eyebrow text={`Boss: ${manifest.incident.title}`} color={T.threatRed} />
        <span style={{ fontFamily: MONO, fontSize: 11, color: T.threatRed, letterSpacing: "0.1em" }}>
          <span className="sr-blink" style={{ marginRight: 6 }}>●</span>LIVE
        </span>
      </div>
      {!complete ? (
        <Incident
          reduced={reduced}
          audio={audio}
          onPhaseCleared={(phase) => emit({ type: "INCIDENT_PHASE_CLEARED", sourceKey: `phase-${phase}` })}
          onComplete={() => { setComplete(true); onBossDown(); }}
          voiceOn={voiceOn}
        />
      ) : (
        <div style={{ maxWidth: 560 }}>
          <p style={{ fontFamily: MONO, fontSize: 14, letterSpacing: "0.06em", color: T.confirmedGreen, margin: 0 }}>
            BOSS DOWN. {manifest.actor.codename} just lost this one.
          </p>
          <div style={{ marginTop: 18 }}>
            <AmberButton label="BACK TO THE MAP →" onClick={onNext} />
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------- report */

function ReportScene({ manifest, reduced, onNext }: { manifest: MissionManifest; reduced: boolean; onNext: () => void }) {
  return (
    <section style={{ maxWidth: 640, margin: "0 auto" }}>
      <Eyebrow text="Mission report" color={T.confirmedGreen} />
      <h1 style={{ fontFamily: BODY, fontSize: "clamp(26px, 4.6vw, 38px)", fontWeight: 800, margin: "12px 0 18px" }}>You learned {manifest.cycles.length} skills today</h1>
      <div style={{ display: "grid", gap: 10, marginBottom: 18 }}>
        {manifest.cycles.map((c, i) => (
          <div key={c.id} style={{ display: "flex", gap: 14, alignItems: "center", background: `${T.confirmedGreen}0A`, border: `1px solid ${T.confirmedGreen}55`, borderRadius: 4, padding: "13px 16px" }}>
            <span style={{ display: "grid", placeItems: "center", minWidth: 32, height: 32, borderRadius: 3, background: T.confirmedGreen, color: T.inkBlack, fontFamily: MONO, fontSize: 15, fontWeight: 600 }}>
              ✓
            </span>
            <div>
              <div style={{ fontFamily: BODY, fontSize: 15, fontWeight: 700 }}>{c.title}</div>
              <div style={{ fontSize: 13.5, color: T.textSecondary, marginTop: 2 }}>{c.promise ?? c.concept}</div>
            </div>
          </div>
        ))}
      </div>
      <div style={{ background: T.paper, color: T.fileInk, borderRadius: 2, padding: "20px 24px", boxShadow: "0 2px 0 rgba(0,0,0,0.55)" }}>
        <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.08em", opacity: 0.6, marginBottom: 6 }}>YOUR MOVE IN THE REAL WORLD</div>
        <p style={{ fontSize: 15, lineHeight: 1.65, margin: 0 }}>{manifest.debrief.realWorldMove}</p>
      </div>
      <div style={{ marginTop: 16, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
        <Bubble who="wren">{manifest.debrief.wrenLine}</Bubble>
      </div>
      <div style={{ marginTop: 22 }}>
        <AmberButton label="COLLECT YOUR REWARDS →" onClick={onNext} />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- rewards */

function RewardsScene({ manifest, reduced, audio, emit, xp, onExit, onNextCase, extension }: { manifest: MissionManifest; reduced: boolean; audio: ReturnType<typeof useSignalAudio>; emit: (e: AwardEvent) => void; xp: number; onExit?: () => void; onNextCase?: () => void; extension?: CaseExtensionOffer }) {
  const [stamped, setStamped] = useState(false);
  useEffect(() => {
    emit({ type: "CASE_CLOSED", sourceKey: manifest.id });
    const t = window.setTimeout(() => {
      setStamped(true);
      audio.stamp();
    }, reduced ? 150 : 900);
    return () => window.clearTimeout(t);
  }, [emit, manifest.id, reduced, audio]);

  // Real program progress: count every case whose saved checkpoint is closed
  // (plus this one, which just closed), so the clearance line reflects reality
  // instead of a hardcoded 1 / 5.
  const PROGRAM_TOTAL = 20;
  const closedTotal = useMemo(() => {
    const ids = new Set<string>();
    if (typeof window !== "undefined") {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith("explorers:checkpoint:")) continue;
        try {
          const cp = JSON.parse(localStorage.getItem(k) || "{}");
          if (cp?.pos?.beat === "closed" && typeof cp?.missionId === "string") ids.add(cp.missionId);
        } catch {}
      }
    }
    ids.add(manifest.id);
    return ids.size;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamped, manifest.id]);
  const { rank, tier } = useMemo(() => {
    if (closedTotal >= PROGRAM_TOTAL) return { rank: "ULTRA", tier: "ULTRA" };
    if (closedTotal >= 15) return { rank: "SPECIALIST", tier: "ULTRA" };
    if (closedTotal >= 10) return { rank: "SENIOR AGENT", tier: "TOP SECRET" };
    if (closedTotal >= 5) return { rank: "AGENT", tier: "SECRET" };
    return { rank: "TRAINEE", tier: "CONFIDENTIAL" };
  }, [closedTotal]);

  return (
    <section style={{ maxWidth: 620, margin: "0 auto", paddingTop: 6 }}>
      <Eyebrow text="Rewards: case closed" color={T.clearanceBrass} />
      <div style={{ marginTop: 14, background: T.manila, color: T.fileInk, borderRadius: 2, padding: "26px 28px 30px", boxShadow: "0 2px 0 rgba(0,0,0,0.55)", position: "relative" }}>
        <div style={{ display: "flex", gap: 20, alignItems: "flex-start", flexWrap: "wrap" }}>
          {manifest.actor.portrait ? (
            <div className="sr-scene" style={{ width: 128, height: 160, borderRadius: 3, overflow: "hidden", boxShadow: "0 8px 22px rgba(0,0,0,0.5)", border: `1px solid ${T.fileInk}33`, position: "relative" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={manifest.actor.portrait} alt={`Declassified photo of ${manifest.actor.codename}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              <span aria-hidden style={{ position: "absolute", bottom: 0, left: 0, right: 0, fontFamily: MONO, fontSize: 7.5, letterSpacing: "0.1em", color: "#E8E2D0", background: "rgba(20,24,29,0.75)", padding: "3px 6px" }}>
                DECLASSIFIED
              </span>
            </div>
          ) : (
            <div style={{ width: 108, height: 128, background: T.fileInk, borderRadius: 2 }} />
          )}
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ fontFamily: MONO, fontSize: 11, letterSpacing: "0.08em", opacity: 0.6 }}>VILLAIN FILE DOSSIER</div>
            <div style={{ fontFamily: MONO, fontSize: 24, fontWeight: 600, margin: "6px 0 10px" }}>{manifest.actor.codename}</div>
            <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
              <strong>Their trick:&nbsp;</strong>
              {manifest.dossier.mo}
            </p>
            <p style={{ fontSize: 14, lineHeight: 1.6, margin: "8px 0 0" }}>
              <strong>Beaten by:&nbsp;</strong>
              {manifest.dossier.defeatedBy}
            </p>
          </div>
        </div>
        {manifest.dossier.breadcrumb && (
          <div style={{ borderTop: `1px solid ${T.fileInk}26`, marginTop: 18, paddingTop: 12 }}>
            <p style={{ fontFamily: MONO, fontSize: 12, lineHeight: 1.6, margin: 0, opacity: 0.75 }}>{manifest.dossier.breadcrumb}</p>
          </div>
        )}
        <StampMark text="CASE CLOSED" visible={stamped} reduced={reduced} style={{ position: "absolute", top: 18, right: 22 }} />
      </div>

      <div style={{ marginTop: 18, background: T.panel, border: `1px solid ${T.hairline}`, borderRadius: 3, padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <span style={{ fontFamily: MONO, fontSize: 12, letterSpacing: "0.08em", color: T.clearanceBrass }}>CLEARANCE: {rank} ▸ {tier}</span>
        <span style={{ fontFamily: MONO, fontSize: 12, color: T.textSecondary }}>
          CASES CLOSED&nbsp;<span style={{ color: T.clearanceBrass }}>{stamped ? closedTotal : Math.max(0, closedTotal - 1)}</span> / {PROGRAM_TOTAL}
        </span>
      </div>

      {stamped && (
        <div className="sr-scene" style={{ textAlign: "center", marginTop: 30 }}>
          <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: "0.14em", color: T.textSecondary }}>MISSION XP</div>
          <div className="sr-xpnum" style={{ fontFamily: MONO, fontSize: 52, fontWeight: 600, color: T.clearanceBrass, textShadow: `0 0 34px ${T.clearanceBrass}55`, lineHeight: 1.1 }}>
            {xp}
          </div>
          <p style={{ marginTop: 20, fontFamily: MONO, fontSize: 13.5, color: T.textSecondary, letterSpacing: "0.06em" }}>
            That&rsquo;s the mission, Agent. ARC out.
          </p>
          <ExplorersCertificateLink accent={T.clearanceBrass} font={MONO} />
          {/* A case with an extension offers the choice: move on, or solidify
              everything you've learnt (app/explorers/extensions). */}
          {extension ? (
            <CaseFinishChoice ext={extension.ext} done={extension.done} nextCase={extension.nextCase} onNextCase={onNextCase} onExtension={extension.onOpen} onExit={onExit} />
          ) : (
          <div style={{ marginTop: 26, display: "flex", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
            {onNextCase && (
              <button onClick={onNextCase} style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", color: T.inkBlack, background: T.actionAmber, border: "none", borderRadius: 4, padding: "12px 24px", cursor: "pointer", boxShadow: `0 0 24px ${T.actionAmber}55` }}>
                NEXT CASE →
              </button>
            )}
            {onExit && (
              <button onClick={onExit} style={{ fontFamily: MONO, fontSize: 13, fontWeight: 700, letterSpacing: "0.06em", color: T.arcCyan, background: "transparent", border: `1px solid ${T.arcCyan}88`, borderRadius: 4, padding: "12px 24px", cursor: "pointer" }}>
                ← BACK TO MISSIONS
              </button>
            )}
          </div>
          )}
        </div>
      )}
    </section>
  );
}
