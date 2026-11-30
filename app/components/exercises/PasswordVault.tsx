"use client";

/**
 * Password Vault — HOLOGRAPHIC ENERGY GATEWAY.
 *
 * A floating holographic gateway: a neon hex frame, concentric rotating
 * energy rings, a central plasma core, and five glowing hex-sigil locks
 * arranged in a clean pentagon. Solving a sigil ignites it and arcs energy
 * to the core; all five dilate the rings and bloom the core into the
 * PASSWORD MASTER relic.
 *
 * Composed from the shared cinematic engine (SceneShell / useHotspotPanel
 * / ChallengePanel / useClimaxSequence / useTimingScaler / RevealStage /
 * juice). Callback contract and questionKeys are `vault-{id}` +
 * `vault-opened`. Every flourish has a reduced-motion path.
 *
 * Skins (`skin` prop): "vault" is Week 1's holographic gateway (default),
 * "mirrors" is Week 4's Hall of Mirrors (the same gateway, hue-shifted), and
 * "warehouse" is Week 9's review "The Warehouse": a loading bay with five
 * cardboard crates waiting on a conveyor under a big roller door. Tapping a
 * crate opens its challenge; a checked crate gets a CHECKED stamp and slides
 * up onto the real shop shelf; all five roll the door up into the reveal.
 * Every mechanic, callback, questionKey, sound, narration beat and aria-label
 * is shared by all three skins.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import GameButton from "@/app/components/lesson/GameButton";
import WrongAnswerPanel from "@/app/components/lesson/WrongAnswerPanel";
import ExerciseIntroBeat from "@/app/components/lesson/ExerciseBeats";
import InfoNarration from "@/app/components/lesson/InfoNarration";
import PixIcon from "@/app/components/lesson/PixIcon";
import { useVerdictVoice } from "@/app/components/lesson/VerdictVoice";
import { useShuffledOnce } from "@/app/lib/gameEngine/useShuffledOnce";
import { isAudioMuted, subscribeAudioMute } from "@/app/lib/audioMute";
import { useGameAudio, useExerciseFeedback } from "@/app/lib/gameEngine";
import {
  SceneShell,
  type SceneCamera,
  ChallengePanel,
  useHotspotPanel,
  type HotspotDef,
  useClimaxSequence,
  useTimingScaler,
  RevealStage,
  type RevealArtifact,
  JuiceKeyframes,
  fireBurst,
  FlashOverlay,
  Beams,
  SparkleField,
  SHAKE_MD,
  SHAKE_LG,
  TYPE,
} from "@/app/lib/cinematic";
import { SPOKEN_GATE_MAX_MS } from "@/app/lib/gameEngine/spokenGate";

/* ────────────────────────────────────────────────────────────── */
/* Props (unchanged)                                              */
/* ────────────────────────────────────────────────────────────── */

export interface PasswordVaultLock {
  id: string;
  ruleLabel: string;
  icon: string;
  prompt: string;
  choices: { text: string; isCorrect: boolean; explanation: string; why?: string }[];
  speaker?: "adam" | "layla";
  /** Sarah reads this as the hotspot opens (Learn-Loop weeks). */
  readAloud?: string;
  /** Recap tile text in the final reveal (defaults to the W1 map). */
  recap?: string;
}

export interface PasswordVaultProps {
  locks: PasswordVaultLock[];
  guidance?: { intro?: string; progress?: string; complete?: string };
  /** "vault" (W1 holographic gateway, default), "mirrors" (W4 Hall of
   *  Mirrors) or "warehouse" (W9 loading bay: five crates, a conveyor, the
   *  real shop shelf and a roller door). */
  skin?: "vault" | "mirrors" | "warehouse";
  /** Default "The Password Vault" / "The Hall of Mirrors" (mirrors) / "The Warehouse" (warehouse). */
  introTitle?: string;
  introSubtitle?: string;
  /** Default "🔐"; warehouse "🎁". */
  introIcon?: string;
  /** Default "VAULT MASTER!"; warehouse "WAREHOUSE CLEARED!". */
  masterTitle?: string;
  /** Default "Claim your secrets"; warehouse "Leave the warehouse". */
  claimLabel?: string;
  /** Default "lock"; warehouse "crate". */
  hotspotNoun?: string;
  introNarration?: { speaker?: "adam" | "layla"; lines: string[] };
  coachLines?: { speaker?: "adam" | "layla"; lines: string[] };
  threat?: { raccoonLine: string };
  completeNarration?: { speaker?: "adam" | "layla"; lines: string[] };
  onComplete: (score: number) => void;
  onCorrect?: () => void;
  onWrong?: () => void;
  onHintReached?: (tier: 1 | 2 | 3) => void;
  onAnswered?: (data: {
    questionKey: string;
    selectedIndex: number;
    correctIndex: number;
    wasCorrect: boolean;
  }) => void;
}

/* ────────────────────────────────────────────────────────────── */
/* Geometry + reveal data                                         */
/* ────────────────────────────────────────────────────────────── */

/**
 * Five sigils on a pentagon ring (% offsets from the gateway centre),
 * leaving the centre free for the plasma core — fixes the legacy vault's
 * dial-over-PERSONAL overlap. Order follows the lock array.
 */
const LOCK_POSITIONS: Record<string, { x: number; y: number }> = {
  // The ring itself never moves. What used to clip it (UAT W4-10, W20-2) was
  // the DOOR_SIZE box being drawn at 660px in a stage that is often only
  // 380-630px tall, with the guidance ribbon on top of it: see `fit` and
  // GUIDE_BAND below, which scale the whole box into the room under the ribbon.
  length:   { x:   0, y: -27 },
  mix:      { x:  26, y: -8 },
  personal: { x:  16, y:  22 },
  common:   { x: -16, y:  22 },
  secret:   { x: -26, y: -8 },
};
// Any other set of ids (a re-themed week) takes the same pentagon by index.
const PENTAGON = [
  { x: 0, y: -27 },
  { x: 26, y: -8 },
  { x: 16, y: 22 },
  { x: -16, y: 22 },
  { x: -26, y: -8 },
];
/* Four locks (Week 20): the first four pentagon slots left a hole on the left
 * and ran the bottom names over the frame (UAT W20). A diamond spaces them
 * evenly and keeps every name inside. */
const DIAMOND = [
  { x: 0, y: -27 },
  { x: 26, y: -3 },
  { x: 0, y: 20.5 },
  { x: -26, y: -3 },
];
const lockSlot = (id: string, index: number, total: number) =>
  LOCK_POSITIONS[id] ?? (total === DIAMOND.length ? DIAMOND[index] : PENTAGON[index % PENTAGON.length]);
const AUDIO_ONLY_STYLE = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  pointerEvents: "none",
} as const;
// SPOKEN_GATE_MAX_MS is shared: see app/lib/gameEngine/spokenGate.ts.

const DOOR_SIZE = 660; // gateway diameter, at a fit of 1 (the camera focus basis is DOOR_SIZE * fit)
const ZOOM_FACTOR = 1.75;
/**
 * Room kept clear at the top of the stage for the guidance ribbon and the
 * progress pips (px, unscaled). The gateway box is scaled to fit the stage
 * height that is left under it and pushed down by half of it, so the top
 * mirror / lock / crate is never under the ribbon (UAT W4-10, W20-2). A phone
 * wraps the ribbon to two lines, so it keeps a deeper band.
 */
const GUIDE_BAND = 70;
const GUIDE_BAND_NARROW = 92;
/** Breathing room (px) between the scaled box and the stage edges. */
const FIT_MARGIN = 8;

const STAGE_MS = {
  armed: 360,
  anticipation: 900,
  unlocking: 620,
  opening: 1050,
  revealed: 420,
} as const;

const STAGE_ZOOM: Record<string, number> = {
  armed: 1.12,
  anticipation: 1.22,
  unlocking: 1.32,
  opening: 1.4,
  // The door blooms at 1.4×, then the camera PULLS BACK to 1.0 to frame the
  // whole treasure chamber — otherwise the artifacts crowd the shield.
  revealed: 1.0,
  master: 1.0,
};

const ARTIFACT_RECAP: Record<string, string> = {
  length:   "Long is strong",
  mix:      "Mix all the types",
  personal: "Never your name",
  common:   "Not a common word",
  secret:   "Only you and a parent",
};

// Crown arc ABOVE the shield, spread wide so no tile touches the relic.
/* The rule sigils ring the badge. They used to be a hand-written table of % 
 * offsets: x measured the stage WIDTH and y its HEIGHT, so the ring came out as
 * a squashed ellipse, and it hung off 50% while the badge sits at 54%. Measured,
 * the five sat between 273px and 391px from the badge (UAT W4 5b). Polar px
 * offsets on one radius put them on a real circle, concentric with the badge. */
const ARTIFACT_ACCENTS = ["#00e5ff", "#7eff97", "#fde047", "#ff5fb3", "#a855f7"];
const ARTIFACT_RADIUS = 225; // px from the centrepiece: any wider and the top
// sigil reaches the status caption, any tighter and the inner two sit on the badge.
// 160 degrees: five 130px pedestals need at least 34 degrees between them at this
// radius or their caption chips touch, and the inner two need to clear the badge.
const ARTIFACT_SPAN = 160; // degrees swept, centred on straight up
function artifactSlot(i: number, n: number): { x: number; y: number; accent: string } {
  const frac = n <= 1 ? 0.5 : i / (n - 1);
  const rad = ((90 + ARTIFACT_SPAN / 2 - frac * ARTIFACT_SPAN) * Math.PI) / 180;
  return {
    x: Math.cos(rad) * ARTIFACT_RADIUS,
    y: -Math.sin(rad) * ARTIFACT_RADIUS,
    accent: ARTIFACT_ACCENTS[i % ARTIFACT_ACCENTS.length],
  };
}

/* ── Warehouse skin (Week 9) ─────────────────────────────────────
 * Everything is laid out inside the same DOOR_SIZE box as the gateway, so a
 * crate's % offset feeds the camera exactly like a sigil's. Module constants
 * only: nothing here changes between renders. */

/** A crate's size (px). */
const CRATE_W = 84;
const CRATE_H = 80;
/** Crate centres (% offsets from the bay centre), by lock index: waiting on
 *  the conveyor, then up on the real shop shelf once checked. */
const CRATE_BELT: { x: number; y: number }[] = [
  { x: -36, y: 27 },
  { x: -18, y: 27 },
  { x: 0, y: 27 },
  { x: 18, y: 27 },
  { x: 36, y: 27 },
];
const CRATE_SHELF: { x: number; y: number }[] = CRATE_BELT.map((p) => ({ x: p.x, y: -33 }));
/** px from the box top for a % offset from its centre. */
const boxY = (pct: number) => DOOR_SIZE / 2 + (pct / 100) * DOOR_SIZE;
/** The shelf plank runs under the checked crates; the belt under the waiting ones. */
const SHELF_TOP = boxY(CRATE_SHELF[0].y) + CRATE_H / 2;
const BELT_TOP = boxY(CRATE_BELT[0].y) + CRATE_H / 2;
/** The roller door's frame (px in the box), between the shelf and the belt. */
const BAY_DOOR = { left: 178, top: 200, width: 304, height: 250 };
const BAY_DOOR_HEADER_H = 40;
/** GatewayStatus sits at 13% of its container: this wrapper offset lands it on the door header. */
const BAY_HUD_WRAP_TOP = BAY_DOOR.top + 14 - DOOR_SIZE * 0.13;
/** Recap tile accents in the warehouse reveal. */
const WAREHOUSE_ACCENTS = ["#66a9ff", "#ffb35c", "#7eff97", "#ffd166", "#c9a0ff"];
const HAZARD_STRIPES = "repeating-linear-gradient(-45deg, #ffb020 0 10px, #1a1d24 10px 20px)";
/** The same cardboard stock for every crate (no crate ever looks different before it is checked). */
const CARDBOARD = "linear-gradient(180deg, #e2b27a 0%, #cf9a5e 55%, #b98145 100%)";
/** Where a warehouse crate stands: on the belt, or on the shelf once checked. */
const crateSpot = (index: number, shelved: boolean) =>
  (shelved ? CRATE_SHELF : CRATE_BELT)[index % CRATE_BELT.length];

/* ────────────────────────────────────────────────────────────── */
/* Component                                                      */
/* ────────────────────────────────────────────────────────────── */

export default function PasswordVault({
  locks: authoredLocks,
  guidance,
  skin = "vault",
  introTitle,
  introSubtitle,
  introIcon: introIconProp,
  masterTitle: masterTitleProp,
  claimLabel: claimLabelProp,
  hotspotNoun: hotspotNounProp,
  introNarration,
  coachLines,
  threat,
  completeNarration,
  onComplete,
  onCorrect,
  onWrong,
  onHintReached,
  onAnswered,
}: PasswordVaultProps) {
  const audio = useGameAudio();
  const fx = useExerciseFeedback();
  const { intensity, t, reduced } = useTimingScaler();
  const mirrors = skin === "mirrors";
  const warehouse = skin === "warehouse";
  // Copy defaults: the vault's words on "vault" and "mirrors" (exactly as
  // before), the warehouse's own words on "warehouse". A prop always wins.
  const introIcon = introIconProp ?? (warehouse ? "🎁" : "🔐");
  const masterTitle = masterTitleProp ?? (warehouse ? "WAREHOUSE CLEARED!" : "VAULT MASTER!");
  const claimLabel = claimLabelProp ?? (warehouse ? "Leave the warehouse" : "Claim your secrets");
  const hotspotNoun = hotspotNounProp ?? (warehouse ? "crate" : "lock");
  const voice = "adam" as const;
  // Warehouse: the crates already checked (they stand on the shelf, and the
  // camera finds them there). Never changes on the other skins.
  const [shelved, setShelved] = useState<Set<string>>(() => new Set());

  // Anti-sequence: every hotspot's choices are shuffled once per play (one
  // shuffle of all (lock, choice) pairs after mount, so a ?screen= deep-link's
  // server render matches), then regrouped per lock.
  const pairs = useMemo(
    () => authoredLocks.flatMap((l) => l.choices.map((_, idx) => ({ lockId: l.id, idx }))),
    [authoredLocks],
  );
  const shuffledPairs = useShuffledOnce(pairs);
  const locks = useMemo<PasswordVaultLock[]>(
    () =>
      authoredLocks.map((l) => {
        const order = shuffledPairs.filter((p) => p.lockId === l.id).map((p) => l.choices[p.idx]).filter(Boolean);
        return { ...l, choices: order.length === l.choices.length ? order : l.choices };
      }),
    [authoredLocks, shuffledPairs],
  );

  // Learn-Loop beats: the shared intro (with the Raccoon's boast), Sarah's
  // how-to once, each hotspot read aloud as it opens, a spoken verdict on a
  // correct pick (the WrongAnswerPanel speaks the wrong side itself), and the
  // "you're protected" payoff before the claim button appears.
  const [showIntro, setShowIntro] = useState(!!(introNarration || threat));
  const [narr, setNarr] = useState<"howto" | "read" | "idle">("idle");
  const [readId, setReadId] = useState<string | null>(null);
  const [payoffDone, setPayoffDone] = useState(!completeNarration);
  const verdict = useVerdictVoice(voice);
  useEffect(() => {
    if (narr === "idle") return;
    const id = window.setTimeout(() => setNarr("idle"), SPOKEN_GATE_MAX_MS);
    return () => window.clearTimeout(id);
  }, [narr]);
  useEffect(() => subscribeAudioMute((muted) => { if (muted) setNarr("idle"); }), []);

  const [doorReject, setDoorReject] = useState(0);
  const [showRevealUI, setShowRevealUI] = useState(false);
  const climaxStartedRef = useRef(false);
  const extraTimersRef = useRef<number[]>([]);

  // Establishing shot: hold a tight push-in on the sealed gateway, then
  // pull back to reveal the full ring + sigils.
  const [established, setEstablished] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setEstablished(true), reduced ? 0 : 1150);
    return () => window.clearTimeout(id);
  }, [reduced]);

  const [isNarrow, setIsNarrow] = useState(false);
  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 760);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* The stage's own size, so the 660px gateway box can be scaled into it.
   * The box used to be drawn at 660px whatever the stage was: a 16:9 stage is
   * 385px tall at the tester's 1093x525 and 631px at 1414x771, so the hexagon
   * lost its top and bottom and the reveal lost its top badge (UAT W4-10,
   * W4-11, W9-2, W20-2). Measured off a plain inset:0 layer inside the camera
   * rig: client sizes ignore the camera's transform. */
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    if (!stageEl) return;
    const measure = () => {
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      setStageSize((s) => (s && s.w === w && s.h === h ? s : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [stageEl]);

  useEffect(
    () => () => {
      extraTimersRef.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const hotspotDefs: HotspotDef[] = useMemo(
    () =>
      locks.map((l, i) => {
        const pos = warehouse ? crateSpot(i, shelved.has(l.id)) : lockSlot(l.id, i, locks.length);
        return {
          id: l.id,
          x: pos.x,
          y: pos.y,
          choices: l.choices.map((c) => ({
            isCorrect: c.isCorrect,
            explanation: c.explanation,
          })),
          speaker: l.speaker,
        };
      }),
    [locks, warehouse, shelved],
  );

  /* ───────── Climax (engine) ───────── */
  const climax = useClimaxSequence([
    { id: "armed", durationMs: STAGE_MS.armed, onEnter: () => audio.bossPhaseChange() },
    {
      id: "anticipation",
      durationMs: STAGE_MS.anticipation,
      onEnter: () => {
        for (let i = 0; i < locks.length; i++) {
          extraTimersRef.current.push(
            window.setTimeout(() => audio.starEarned(), i * t(120)),
          );
        }
      },
    },
    { id: "unlocking", durationMs: STAGE_MS.unlocking, onEnter: () => audio.bossHit() },
    {
      id: "opening",
      durationMs: STAGE_MS.opening,
      onEnter: () => {
        audio.victory();
        audio.signature("vault-open");
        fireBurst(0.5, 0.55, 90 * intensity, 110);
        extraTimersRef.current.push(
          window.setTimeout(() => fireBurst(0.25, 0.5, 60 * intensity, 90), 220),
          window.setTimeout(() => fireBurst(0.75, 0.5, 60 * intensity, 90), 260),
          window.setTimeout(() => fireBurst(0.5, 0.4, 70 * intensity, 100), 520),
        );
      },
    },
    {
      id: "revealed",
      durationMs: STAGE_MS.revealed,
      onEnter: () => {
        audio.badgeEarned();
        audio.signature("vault-reveal");
        onAnswered?.({ questionKey: "vault-opened", selectedIndex: 0, correctIndex: 0, wasCorrect: true });
      },
    },
    {
      id: "master",
      durationMs: 0,
      onEnter: () => {
        setShowRevealUI(true);
        fx.unlock({ xp: 100, text: masterTitle });
      },
    },
  ]);

  /* ───────── Hotspot interaction (engine) ───────── */
  const hotspot = useHotspotPanel({
    hotspots: hotspotDefs,
    questionKey: (id) => `vault-${id}`,
    hintThresholds: [2, 4],
    onCorrect,
    onWrong: () => {
      onWrong?.();
      setDoorReject((n) => n + 1);
    },
    onHintReached,
    onAnswered,
    onFocus: (id, already) => {
      if (already) {
        audio.tap();
        return;
      }
      audio.select();
      // Sarah reads the hotspot's question as it opens (audio only, taps held).
      const lock = locks.find((l) => l.id === id);
      if (lock?.readAloud && !isAudioMuted()) {
        setReadId(id);
        setNarr("read");
      }
    },
    onClosePanel: () => audio.back(),
    onActivated: (id) => {
      const lock = locks.find((l) => l.id === id);
      fx.correct({ xp: 30, text: `${lock?.ruleLabel ?? ""} ✓` });
      audio.unlock();
      // Warehouse: the checked crate slides up onto the real shop shelf.
      if (warehouse) setShelved((prev) => new Set(prev).add(id));
      // Spoken verdict: "That's right!" + the correct choice's why.
      const why = lock?.choices.find((c) => c.isCorrect)?.why;
      if (why) verdict.say("right", why);
    },
    // Taps are held while Sarah reads a question or says a verdict.
    locked: climax.stage !== null || !established || showIntro || narr !== "idle" || verdict.speaking,
  });

  /* The celebration waits for Sarah to finish the last verdict (UAT
   * 2026-11-18, Hall of Mirrors: "That's right!" + why played under the
   * victory and badge chimes; one, then the other). say() raises `speaking` in
   * the same tap that activates the last lock, so this never starts early. */
  useEffect(() => {
    if (hotspot.allActive && !verdict.speaking && !climaxStartedRef.current) {
      climaxStartedRef.current = true;
      climax.start();
    }
  }, [hotspot.allActive, verdict.speaking, climax]);

  /* ───────── Derived stage flags ───────── */
  const stage = climax.stage;
  const vaultLocked = stage !== null;
  const gatewayOpen = stage === "opening" || stage === "revealed" || stage === "master";
  const armed = stage === "armed";
  const shakeClass =
    stage === "anticipation" ? SHAKE_MD : stage === "unlocking" ? SHAKE_LG : "";
  const revealVisible = gatewayOpen;
  const revealActive = stage === "revealed" || stage === "master";

  // Once the climax starts the ribbon band is not needed (the pips go and the
  // reveal hides the ribbon), so the box grows into the whole stage: the
  // reveal chamber and its badges get the room, not an empty strip.
  const guideBand = vaultLocked ? 0 : isNarrow ? GUIDE_BAND_NARROW : GUIDE_BAND;
  const fit = stageSize
    ? Math.max(
        0.2,
        Math.min(
          1,
          (stageSize.h - guideBand - FIT_MARGIN) / DOOR_SIZE,
          (stageSize.w - FIT_MARGIN * 2) / DOOR_SIZE,
        ),
      )
    : 1;
  const basis = DOOR_SIZE * fit;
  // The box sits half a band lower than the stage centre; a focus camera adds
  // that back so whatever it focuses still lands dead centre.
  const boxDropPct = ((guideBand / 2) / basis) * 100;

  /* ───────── Camera ───────── */
  const establishing = !established && !vaultLocked;
  const rawCamera: SceneCamera = vaultLocked
    ? { kind: "focus", x: 0, y: 0, zoom: STAGE_ZOOM[stage] ?? 1.4 }
    : establishing
      ? { kind: "focus", x: 0, y: -4, zoom: 1.22 }
      : hotspot.camera;
  // Overview leaves the box where it is drawn (under the ribbon band); every
  // focus shot is measured from the stage centre, so it adds the box's drop.
  // The reveal is a focus on the box centre, so the chamber is framed dead
  // centre once the ribbon has gone.
  const camera: SceneCamera =
    rawCamera.kind === "focus" ? { ...rawCamera, y: rawCamera.y + boxDropPct } : rawCamera;
  const cameraTransitionMs = vaultLocked ? 720 : establishing ? 0 : 900;

  /* ───────── Guidance ───────── */
  const activeCount = hotspot.activeCount;
  const guidanceMessage = vaultLocked
    ? stage === "revealed" || stage === "master"
      ? guidance?.complete ?? (warehouse ? "DOOR OPEN! Every crate checked." : "VAULT OPEN - the Raccoon can't get in!")
      : stage === "unlocking"
        ? warehouse ? "ALL CHECKED" : "ACCESS GRANTED"
        : "Opening..."
    : activeCount === 0
      ? guidance?.intro ?? `Tap a glowing ${hotspotNoun} to begin.`
      : activeCount === locks.length - 1
        ? `One ${hotspotNoun} left!`
        : guidance?.progress ?? `${activeCount} of ${locks.length} ${hotspotNoun}s ${mirrors ? "cleared" : warehouse ? "checked" : "unlocked"}.`;

  /* ───────── Reveal artifacts ───────── */
  const artifacts: RevealArtifact[] = useMemo(
    () =>
      locks.map((l, i) => {
        const slot = artifactSlot(i, locks.length);
        return {
          icon: l.icon,
          label: l.ruleLabel,
          recap: l.recap ?? ARTIFACT_RECAP[l.id] ?? "",
          accent: warehouse ? WAREHOUSE_ACCENTS[i % WAREHOUSE_ACCENTS.length] : slot.accent,
          x: slot.x,
          y: slot.y,
        };
      }),
    [locks, warehouse],
  );

  const focusedLock =
    hotspot.focusedId != null
      ? locks.find((l) => l.id === hotspot.focusedId) ?? null
      : null;
  // Beams charge from each sigil into the core; in the warehouse, from each
  // crate on the shelf down into the roller door.
  const beamPositions = useMemo(
    () => locks.map((l, i) => (warehouse ? crateSpot(i, true) : lockSlot(l.id, i, locks.length))),
    [locks, warehouse],
  );
  const charge = locks.length ? activeCount / locks.length : 0;
  const readLock = readId ? locks.find((l) => l.id === readId) : null;

  return (
    <SceneShell
      // A phone gets a square stage: at 16:9 it was ~200px tall, too short
      // for a gateway whose locks have to stay big enough to tap.
      aspectRatio={isNarrow ? { w: 1, h: 1 } : { w: 16, h: 9 }}
      background={mirrors
        ? "radial-gradient(ellipse at 50% 36%, #4a0c3e 0%, #260721 45%, #12030f 100%)"
        : warehouse
          ? "radial-gradient(ellipse at 50% 36%, #12346a 0%, #0a2248 45%, #051228 100%)"
          : "radial-gradient(ellipse at 50% 36%, #141a44 0%, #0a0e28 45%, #04050f 100%)"}
      camera={camera}
      cameraTransitionMs={cameraTransitionMs}
      focusBasis={basis}
      defaultZoom={ZOOM_FACTOR}
      shakeClass={shakeClass}
      maxWidth={1480}
      reserve={140}
      /* Learn-Loop intro: the Raccoon's boast + Sarah's mission, one "I'm
         ready" gate. It covers the WINDOW, so it cannot sit inside the scene
         viewport - that element sets `perspective` for the camera, which makes
         it the containing block for a position:fixed child and clips it with
         overflow:hidden. On week 4's Hall of Mirrors the card was pushed to
         the scene's own origin and lost its bottom edge and start button. */
      screenOverlay={
        showIntro ? (
          <ExerciseIntroBeat
            title={introTitle ?? (mirrors ? "The Hall of Mirrors" : warehouse ? "The Warehouse" : "The Password Vault")}
            subtitle={introSubtitle}
            icon={introIcon}
            narration={introNarration}
            threat={threat}
            overlay
            character={introNarration?.speaker}
            onDismiss={() => {
              setShowIntro(false);
              setNarr(isAudioMuted() ? "idle" : coachLines ? "howto" : "idle");
            }}
          />
        ) : null
      }
      overlay={
        <>
          {verdict.element}
          {/* Sarah's read-alouds (audio only): the how-to once, each hotspot as it opens, the payoff at the end. */}
          {!showIntro && (
            <div aria-hidden style={AUDIO_ONLY_STYLE}>
              {narr === "howto" && coachLines && (
                <InfoNarration key="pv-howto" speaker={coachLines.speaker ?? voice} lines={coachLines.lines} accent="#e3b341" recordedOnly onDone={() => setNarr("idle")} />
              )}
              {narr === "read" && readLock?.readAloud && (
                <InfoNarration key={`pv-read-${readLock.id}`} speaker={voice} lines={[readLock.readAloud]} accent="#e3b341" recordedOnly onDone={() => setNarr("idle")} />
              )}
              {/* The payoff waits for the last verdict, or it stops Sarah mid-reason. */}
              {showRevealUI && completeNarration && !payoffDone && !verdict.speaking && (
                <InfoNarration key="pv-payoff" speaker={completeNarration.speaker ?? voice} lines={completeNarration.lines} accent="#7eff97" recordedOnly onDone={() => setPayoffDone(true)} />
              )}
            </div>
          )}
          {/* Guidance ribbon (hidden during the final reveal) */}
          {!revealActive && (
          <div
            style={{
              position: "absolute",
              top: 8,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 30,
              padding: "8px 18px",
              borderRadius: 999,
              background: vaultLocked ? "rgba(35, 24, 9, 0.8)" : warehouse ? "rgba(6, 22, 48, 0.82)" : "rgba(12, 17, 42, 0.72)",
              border: vaultLocked
                ? "1px solid rgba(253, 224, 71, 0.55)"
                : warehouse
                  ? "1px solid rgba(255, 176, 92, 0.45)"
                  : "1px solid rgba(125, 240, 255, 0.3)",
              backdropFilter: "blur(8px)",
              fontFamily: TYPE.display,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.02em",
              color: vaultLocked ? "#fde047" : warehouse ? "#ffe2bf" : "#bfeaff",
              textShadow: vaultLocked ? "0 0 14px rgba(253,224,71,0.65)" : undefined,
              maxWidth: "92%",
              textAlign: "center",
              transition: "background 240ms ease, border-color 240ms ease",
            }}
            aria-live="polite"
          >
            {guidanceMessage}
          </div>
          )}

          {/* Progress pips (hidden once the chamber reveals) */}
          {!revealActive && (
          <div
            style={{
              position: "absolute",
              top: isNarrow ? 70 : 52,
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 30,
              display: "flex",
              gap: 6,
            }}
            aria-label={`${activeCount} of ${locks.length} locks open`}
          >
            {locks.map((l) => {
              const on = hotspot.isActive(l.id);
              const justOn = hotspot.recentlyActivated === l.id;
              return (
                <span
                  key={l.id}
                  style={{
                    width: 22,
                    height: 6,
                    borderRadius: 3,
                    background: on
                      ? "linear-gradient(90deg, #7eff97, #00e5ff)"
                      : "rgba(255,255,255,0.15)",
                    boxShadow: on ? "0 0 10px rgba(126,255,151,0.6)" : "none",
                    transition: "background 240ms ease",
                    animation: justOn && intensity > 0 ? "v2PipPop 520ms ease-out" : undefined,
                  }}
                />
              );
            })}
          </div>
          )}

          {/* Scene vignette */}
          <div
            aria-hidden
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 8,
              pointerEvents: "none",
              background:
                "radial-gradient(ellipse at 50% 46%, transparent 38%, rgba(3,4,12,0.28) 78%, rgba(3,4,12,0.62) 100%)",
            }}
          />

          {/* CLANG flash + shockwave ring */}
          <FlashOverlay show={stage === "unlocking"} intensity={intensity} />
          {stage === "unlocking" && intensity > 0 && (
            <span
              aria-hidden
              style={{
                position: "absolute",
                top: "48%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                zIndex: 22,
                pointerEvents: "none",
              }}
            >
              <span
                style={{
                  display: "block",
                  width: 240,
                  height: 240,
                  borderRadius: "50%",
                  border: warehouse ? "4px solid rgba(255,196,120,0.95)" : "4px solid rgba(125,240,255,0.95)",
                  boxShadow: warehouse
                    ? "0 0 34px rgba(255,176,92,0.7), inset 0 0 24px rgba(255,176,92,0.4)"
                    : "0 0 34px rgba(0,229,255,0.7), inset 0 0 24px rgba(0,229,255,0.4)",
                  animation: "v2Ring 640ms cubic-bezier(0.2,0.8,0.2,1) forwards",
                }}
              />
            </span>
          )}

          {/* Light bloom on opening */}
          <AnimatePresence>
            {(stage === "opening" || stage === "revealed" || stage === "master") && (
              <motion.div
                key="vault-burst"
                initial={{ opacity: 0, scale: 0.3 }}
                animate={{ opacity: revealActive ? 0.5 : 0.95, scale: 1.7 }}
                exit={{ opacity: 0 }}
                transition={{ duration: intensity === 0 ? 0.2 : 1.0 }}
                aria-hidden
                style={{
                  position: "absolute",
                  top: "48%",
                  left: "50%",
                  width: 780,
                  height: 780,
                  transform: "translate(-50%, -50%)",
                  background: warehouse
                    ? "radial-gradient(circle at center, #ffffff 0%, rgba(255,226,176,0.75) 20%, rgba(102,169,255,0.4) 48%, transparent 74%)"
                    : "radial-gradient(circle at center, #ffffff 0%, rgba(125,240,255,0.7) 20%, rgba(124,92,255,0.4) 48%, transparent 74%)",
                  filter: "blur(34px)",
                  // Promoted to its own layer: Motion scales and fades this 780px
                  // blur for a full second, and without a layer the browser
                  // re-blurs it on every frame, which is the laggy shutter on an
                  // integrated GPU (UAT W9 7a). Rasterised once, composited after.
                  willChange: "transform, opacity",
                  pointerEvents: "none",
                  zIndex: 15,
                }}
              />
            )}
          </AnimatePresence>

          {/* Challenge panel */}
          <AnimatePresence>
            {focusedLock && !vaultLocked && !hotspot.wrong && (
              <ChallengePanel
                key={focusedLock.id}
                prompt={focusedLock.prompt}
                choices={focusedLock.choices.map((c) => ({ text: c.text }))}
                icon={focusedLock.icon}
                label={focusedLock.ruleLabel}
                alreadyActive={hotspot.isActive(focusedLock.id)}
                busy={narr !== "idle" || verdict.speaking}
                isNarrow={isNarrow}
                intensity={intensity}
                onChoose={(idx) => hotspot.answer(focusedLock.id, idx)}
                onClose={hotspot.closePanel}
                onChoiceSound={() => audio.tap()}
              />
            )}
          </AnimatePresence>

          {/* Wrong panel */}
          <AnimatePresence>
            {hotspot.wrong && (
              <motion.div
                key="wrong-bg"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(4, 6, 18, 0.72)",
                  backdropFilter: "blur(4px)",
                  zIndex: 60,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: 16,
                }}
              >
                <WrongAnswerPanel
                  title="Not quite!"
                  explanation={hotspot.wrong.explanation}
                  speaker={hotspot.wrong.speaker}
                  onContinue={hotspot.clearWrong}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Reveal UI */}
          <AnimatePresence>
            {showRevealUI && (
              <motion.div
                key="reveal-ui"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.05 }}
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 70,
                  pointerEvents: "none",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "flex-end",
                  padding: "0 16px 22px",
                }}
              >
                <motion.div
                  initial={intensity === 0 ? { opacity: 0 } : { opacity: 0, scale: 0.7, y: -12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 240, damping: 16, delay: 0.05 }}
                  style={{
                    fontFamily: TYPE.display,
                    fontWeight: 900,
                    fontSize: "clamp(28px, 5vw, 46px)",
                    letterSpacing: "0.04em",
                    background:
                      "linear-gradient(110deg, #fde047 0%, #fff8dc 25%, #ff7a59 50%, #ff5fb3 75%, #fde047 100%)",
                    backgroundSize: "220% 100%",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    textShadow: "0 0 32px rgba(253, 224, 71, 0.5)",
                    marginBottom: 12,
                    textAlign: "center",
                    filter: "drop-shadow(0 6px 24px rgba(253,224,71,0.4))",
                    animation: intensity > 0 ? "v2TextSheen 2.6s ease-in-out infinite" : undefined,
                  }}
                >
                  {masterTitle}
                </motion.div>
                {/* The claim button waits for Sarah's payoff (never permanently: InfoNarration always fires onDone). */}
                {payoffDone && (
                  <div style={{ pointerEvents: "auto" }}>
                    <GameButton variant="primary" size="lg" icon="→" onClick={() => onComplete(activeCount)}>
                      {claimLabel}
                    </GameButton>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {fx.layer()}
        </>
      }
    >
      {/* Keyframe libraries (mounted once) */}
      <JuiceKeyframes />
      <VaultV2FX />
      {warehouse && <WarehouseFX />}
      {/* Measures the stage for `fit` (an untransformed full-size layer). */}
      <div ref={setStageEl} aria-hidden style={{ position: "absolute", inset: 0, pointerEvents: "none" }} />

      {/* Camera-transformed world. The mirrors skin turns the cyan gateway
          magenta (the week's accent) with one hue shift on the world layer
          only; the overlay's semantic greens and golds stay untouched. The
          warehouse skin paints its own loading bay instead. */}
      {warehouse ? (
      <WarehouseBackdrop fit={fit} drop={guideBand / 2} />
      ) : (
      <div style={{ position: "absolute", inset: 0, filter: mirrors ? "hue-rotate(108deg) saturate(1.1)" : undefined }}>
      <SpaceField intensity={intensity} />
      <DataStreams intensity={intensity} muted={vaultLocked} />
      </div>
      )}

      <div
        // Warehouse: a hook for WarehouseFX's reveal-chamber repaint (steel blue, not cosmic purple).
        className={warehouse ? "pv-wh-box" : undefined}
        style={{
          position: "absolute",
          // Half a ribbon band below centre, and scaled to the stage (see fit).
          top: `calc(50% + ${guideBand / 2}px)`,
          left: "50%",
          width: DOOR_SIZE,
          height: DOOR_SIZE,
          transform: `translate(-50%, -50%) scale(${fit})`,
          // Grows with the camera push-in when the climax frees the ribbon band.
          transition: "transform 720ms cubic-bezier(0.22, 1, 0.36, 1), top 720ms cubic-bezier(0.22, 1, 0.36, 1)",
          filter: mirrors ? "hue-rotate(108deg) saturate(1.1)" : undefined,
        }}
      >
        {/* Treasure chamber (engine) — revealed once the gateway dilates */}
        <RevealStage
          visible={revealVisible}
          active={revealActive}
          centrepiece={warehouse ? <CrateRelic intensity={intensity} /> : <RelicCore intensity={intensity} />}
          artifacts={artifacts}
          onCentrepieceReveal={() => audio.starEarned()}
          onArtifactReveal={() => audio.starEarned()}
        />
        {revealActive && <SparkleField intensity={intensity} />}
        {revealActive && <ChamberDust intensity={intensity} />}

        {warehouse ? (
          <WarehouseBay
            open={gatewayOpen}
            statusStage={stage}
            activeCount={activeCount}
            totalLocks={locks.length}
            doorReject={doorReject}
            intensity={intensity}
          >
            {(stage === "anticipation" || stage === "unlocking") && (
              <Beams positions={beamPositions} intensity={intensity} />
            )}
            {locks.map((lock, i) => (
              <CrateLock
                key={lock.id}
                lock={lock}
                index={i}
                shelved={shelved.has(lock.id)}
                entered={established}
                active={hotspot.isActive(lock.id)}
                focused={hotspot.focusedId === lock.id}
                activatedJustNow={hotspot.recentlyActivated === lock.id}
                disabled={!!hotspot.wrong || vaultLocked || !established}
                glowing={armed || stage === "anticipation" || stage === "unlocking"}
                intensity={intensity}
                onTap={() => hotspot.focusHotspot(lock.id)}
              />
            ))}
          </WarehouseBay>
        ) : (
        <EnergyGateway
          open={gatewayOpen}
          armed={armed}
          statusStage={stage}
          statusWord={mirrors ? "CLEARED" : "SECURED"}
          openWord={mirrors ? "HALL CLEARED" : "VAULT OPEN"}
          // At 9% the meter touched the hexagon's tip (UAT W4, W20).
          statusTop="11.2%"
          activeCount={activeCount}
          totalLocks={locks.length}
          charge={charge}
          doorReject={doorReject}
          intensity={intensity}
        >
          {(stage === "anticipation" || stage === "unlocking") && (
            <Beams positions={beamPositions} intensity={intensity} />
          )}
          {locks.map((lock, i) => (
            <HexSigil
              key={lock.id}
              lock={lock}
              index={i}
              total={locks.length}
              entered={established}
              active={hotspot.isActive(lock.id)}
              focused={hotspot.focusedId === lock.id}
              activatedJustNow={hotspot.recentlyActivated === lock.id}
              disabled={!!hotspot.wrong || vaultLocked || !established}
              intensity={intensity}
              iconFilter={mirrors ? "hue-rotate(-108deg) saturate(0.91)" : undefined}
              onTap={() => hotspot.focusHotspot(lock.id)}
            />
          ))}
        </EnergyGateway>
        )}
      </div>
    </SceneShell>
  );
}

/* ────────────────────────────────────────────────────────────── */
/* Holographic art                                                */
/* ────────────────────────────────────────────────────────────── */

/** Deep-space backdrop: nebula glow + drifting stars + a faint holo floor. */
function SpaceField({ intensity }: { intensity: number }) {
  const stars = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        left: (i * 53 + 11) % 100,
        top: (i * 31 + 7) % 86,
        size: 1 + (i % 3) * 0.6,
        delay: (i * 0.27) % 5,
        hue: i % 4 === 0 ? "#00e5ff" : i % 4 === 1 ? "#7c5cff" : i % 4 === 2 ? "#ff5fb3" : "#bfeaff",
      })),
    [],
  );
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* nebula blobs */}
      <div
        style={{
          position: "absolute",
          left: "-8%",
          top: "-6%",
          width: "62%",
          height: "62%",
          background: "radial-gradient(ellipse, rgba(0,229,255,0.16) 0%, transparent 64%)",
          filter: "blur(40px)",
          animation: intensity > 0 ? "v2Spin 90s linear infinite" : undefined,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: "-10%",
          bottom: "0%",
          width: "60%",
          height: "60%",
          background: "radial-gradient(ellipse, rgba(124,92,255,0.2) 0%, transparent 66%)",
          filter: "blur(46px)",
        }}
      />
      {/* stars */}
      {stars.map((s, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: s.size,
            height: s.size,
            borderRadius: "50%",
            background: s.hue,
            boxShadow: `0 0 ${s.size * 4}px ${s.hue}`,
            opacity: 0.5,
            animation: intensity > 0 ? `cineLockPulse ${3 + (i % 3)}s ease-in-out ${s.delay}s infinite` : undefined,
          }}
        />
      ))}
      {/* holographic floor grid */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: "34%",
          background:
            "linear-gradient(180deg, transparent 0%, rgba(0,229,255,0.05) 60%, rgba(0,229,255,0.1) 100%), repeating-linear-gradient(90deg, transparent 0 48px, rgba(125,240,255,0.08) 48px 49px)",
          transform: "perspective(620px) rotateX(64deg)",
          transformOrigin: "50% 100%",
          maskImage: "linear-gradient(180deg, transparent, #000 60%)",
          WebkitMaskImage: "linear-gradient(180deg, transparent, #000 60%)",
        }}
      />
    </div>
  );
}

/** Faint vertical data streams behind the gateway. */
function DataStreams({ intensity, muted }: { intensity: number; muted: boolean }) {
  if (intensity === 0) return null;
  const cols = [12, 26, 40, 60, 74, 88];
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        opacity: muted ? 0.06 : 0.14,
        transition: "opacity 360ms ease",
        pointerEvents: "none",
        overflow: "hidden",
      }}
    >
      {cols.map((leftPct, i) => (
        <div
          key={leftPct}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${leftPct}%`,
            width: 1,
            background:
              "linear-gradient(180deg, transparent, rgba(125,240,255,0.6) 35%, rgba(125,240,255,0.85) 50%, rgba(125,240,255,0.6) 65%, transparent)",
            filter: "blur(0.6px)",
            animation: `cineStream ${5 + i * 0.6}s linear infinite`,
            animationDelay: `-${(i * 0.7) % 3}s`,
          }}
        />
      ))}
    </div>
  );
}

/** The holographic gateway: hex frame + rotating rings + plasma core + HUD. */
function EnergyGateway({
  open,
  armed,
  statusStage,
  activeCount,
  totalLocks,
  charge,
  doorReject,
  intensity,
  statusWord,
  openWord,
  statusTop,
  children,
}: {
  open: boolean;
  armed: boolean;
  statusStage: string | null;
  activeCount: number;
  totalLocks: number;
  charge: number;
  doorReject: number;
  intensity: number;
  /** HUD words for the idle count and the open state (skin copy). */
  statusWord?: string;
  openWord?: string;
  /** Where the HUD readout sits while the frame is up (default 9%). */
  statusTop?: string;
  children: React.ReactNode;
}) {
  const accent = armed ? "#fde047" : "#00e5ff";
  return (
    <>
      {/* Outer hex frame */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 8,
          opacity: open ? 0 : 1,
          transform: open ? "scale(1.35)" : "scale(1)",
          transition: "opacity 620ms ease, transform 760ms cubic-bezier(0.22,1,0.36,1)",
        }}
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%" style={{ display: "block", filter: `drop-shadow(0 0 16px ${accent}aa)` }}>
          <defs>
            <linearGradient id="gwStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={armed ? "#fff3b0" : "#7df0ff"} />
              <stop offset="55%" stopColor={accent} />
              <stop offset="100%" stopColor={armed ? "#ff7a59" : "#7c5cff"} />
            </linearGradient>
            <radialGradient id="gwFill" cx="50%" cy="44%" r="60%">
              <stop offset="0%" stopColor="rgba(20,28,70,0.0)" />
              <stop offset="74%" stopColor="rgba(10,16,42,0.45)" />
              <stop offset="100%" stopColor="rgba(6,9,26,0.7)" />
            </radialGradient>
          </defs>
          <polygon points="50,2.5 95,27 95,73 50,97.5 5,73 5,27" fill="url(#gwFill)" stroke="url(#gwStroke)" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="50,9 88,30.5 88,69.5 50,91 12,69.5 12,30.5" fill="none" stroke={accent} strokeOpacity="0.3" strokeWidth="0.5" strokeLinejoin="round" />
        </svg>
      </div>

      {/* Rotating energy rings */}
      <EnergyRings open={open} statusStage={statusStage} charge={charge} intensity={intensity} />

      {/* Central plasma core */}
      <EnergyCore open={open} statusStage={statusStage} charge={charge} intensity={intensity} />

      {/* Wrong-answer reject pulse */}
      {doorReject > 0 && (
        <span
          key={doorReject}
          aria-hidden
          style={{
            position: "absolute",
            inset: -10,
            borderRadius: "50%",
            background: "radial-gradient(circle at center, rgba(239,68,68,0.5), transparent 68%)",
            pointerEvents: "none",
            mixBlendMode: "screen",
            animation: "cineReject 480ms ease-out",
            zIndex: 4,
          }}
        />
      )}

      {/* HUD status readout */}
      <GatewayStatus statusStage={statusStage} activeCount={activeCount} totalLocks={totalLocks} statusWord={statusWord} openWord={openWord} top={statusTop} />

      {/* Sigils + beams — fade out as the gateway opens */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: open ? 0 : 1,
          pointerEvents: open ? "none" : "auto",
          transition: "opacity 420ms ease",
        }}
      >
        {children}
      </div>
    </>
  );
}

function EnergyRings({
  open,
  statusStage,
  charge,
  intensity,
}: {
  open: boolean;
  statusStage: string | null;
  charge: number;
  intensity: number;
}) {
  const spinMul =
    statusStage === "anticipation" ? 3.2 : statusStage === "unlocking" ? 6 : 1 + charge * 1.6;
  const rings = [
    { d: 590, dur: 30, rev: false },
    { d: 474, dur: 22, rev: true },
    { d: 372, dur: 38, rev: false },
  ];
  return (
    <>
      {rings.map((r, i) => (
        <div
          key={i}
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: r.d,
            height: r.d,
            marginLeft: -r.d / 2,
            marginTop: -r.d / 2,
            opacity: open ? 0 : 1,
            transform: open ? "scale(1.5)" : "scale(1)",
            transition: "opacity 560ms ease, transform 720ms cubic-bezier(0.22,1,0.36,1)",
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `1.5px dashed rgba(125,240,255,${0.22 + charge * 0.4})`,
              boxShadow: `0 0 16px rgba(0,229,255,${0.12 + charge * 0.3})`,
              animation:
                intensity > 0 && !open
                  ? `${r.rev ? "v2SpinRev" : "v2Spin"} ${Math.max(2, r.dur / spinMul)}s linear infinite`
                  : undefined,
            }}
          />
          {/* one bright orbiting node per ring */}
          {intensity > 0 && !open && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                animation: `${r.rev ? "v2SpinRev" : "v2Spin"} ${Math.max(2, r.dur / spinMul)}s linear infinite`,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: -3,
                  left: "50%",
                  width: 6,
                  height: 6,
                  marginLeft: -3,
                  borderRadius: "50%",
                  background: "#bfeaff",
                  boxShadow: "0 0 10px #00e5ff, 0 0 18px #00e5ff",
                }}
              />
            </div>
          )}
        </div>
      ))}
    </>
  );
}

function EnergyCore({
  open,
  statusStage,
  charge,
  intensity,
}: {
  open: boolean;
  statusStage: string | null;
  charge: number;
  intensity: number;
}) {
  const hot = statusStage === "armed" || statusStage === "anticipation" || statusStage === "unlocking";
  const size = 150;
  const inner = hot ? "#fff3b0" : "#7df0ff";
  const mid = hot ? "#ff9a4d" : "#1f6ea3";
  const glow = hot ? "rgba(253,224,71,0.85)" : "rgba(0,229,255,0.7)";
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: "50%",
        left: "50%",
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        opacity: open ? 0 : 1,
        transition: "opacity 280ms ease",
      }}
    >
      {/* soft outer aura, brightens with charge */}
      <span
        style={{
          position: "absolute",
          inset: -34,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${glow} 0%, transparent 66%)`,
          filter: "blur(14px)",
          opacity: 0.35 + charge * 0.5,
          animation: intensity > 0 ? "cineCoreAura 3.4s ease-in-out infinite" : undefined,
        }}
      />
      {/* swirling plasma */}
      {intensity > 0 && (
        <span
          style={{
            position: "absolute",
            inset: 4,
            borderRadius: "50%",
            background:
              "conic-gradient(from 0deg, transparent, rgba(0,229,255,0.55), rgba(124,92,255,0.5), transparent, rgba(0,229,255,0.55), transparent)",
            filter: "blur(3px)",
            opacity: 0.4 + charge * 0.45,
            mixBlendMode: "screen",
            animation: "v2Spin 7s linear infinite",
          }}
        />
      )}
      {/* core orb */}
      <span
        style={{
          position: "absolute",
          inset: 22,
          borderRadius: "50%",
          background: `radial-gradient(circle at 38% 32%, #ffffff 0%, ${inner} 32%, ${mid} 70%, #08172b 100%)`,
          boxShadow: `0 0 30px ${glow}, inset 0 0 14px rgba(255,255,255,0.55), inset 0 -8px 14px rgba(0,0,0,0.4)`,
          animation: intensity > 0 ? "cineArtifactBob 4.2s ease-in-out infinite" : undefined,
        }}
      />
      {/* tiny core sparkle */}
      <span
        style={{
          position: "absolute",
          top: "40%",
          left: "42%",
          width: 8,
          height: 8,
          borderRadius: "50%",
          background: "#fff",
          filter: "blur(1px)",
          opacity: 0.85,
        }}
      />
    </div>
  );
}

function GatewayStatus({
  statusStage,
  activeCount,
  totalLocks,
  statusWord = "SECURED",
  openWord = "VAULT OPEN",
  top = "9%",
}: {
  statusStage: string | null;
  activeCount: number;
  totalLocks: number;
  statusWord?: string;
  openWord?: string;
  top?: string;
}) {
  const text =
    statusStage === "revealed" || statusStage === "master"
      ? openWord
      : statusStage === "opening"
        ? "UNSEALING"
        : statusStage === "unlocking"
          ? "ACCESS GRANTED"
          : statusStage === "anticipation"
            ? "VERIFYING"
            : statusStage === "armed"
              ? "CHARGING"
              : `${statusWord} ${activeCount.toString().padStart(2, "0")}/${totalLocks.toString().padStart(2, "0")}`;
  const color =
    statusStage === "revealed" || statusStage === "master"
      ? "#7eff97"
      : statusStage && statusStage !== "armed"
        ? "#fde047"
        : "#7df0ff";
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        // 9%, not 13%: the sigil ring now reaches higher, so the caption moves up
        // into the empty top of the chamber to keep clear of it.
        // A skin may sit it lower; the reveal was laid out for 9%, so it glides back.
        top: statusStage === "revealed" || statusStage === "master" ? "9%" : top,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 6,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 3,
        fontFamily: TYPE.mono,
        fontSize: 10,
        letterSpacing: "0.34em",
        fontWeight: 800,
        color,
        textShadow: "0 0 10px currentColor",
        transition: "color 260ms ease, top 420ms ease",
      }}
    >
      {text}
      <span
        style={{
          width: 54,
          height: 1,
          background: "currentColor",
          opacity: 0.5,
          boxShadow: "0 0 6px currentColor",
        }}
      />
    </div>
  );
}

/** A hexagonal sigil lock. */
function HexSigil({
  lock,
  index,
  total,
  entered,
  active,
  focused,
  activatedJustNow,
  disabled,
  intensity,
  iconFilter,
  onTap,
}: {
  lock: PasswordVaultLock;
  index: number;
  /** How many locks are on the door (picks the layout). */
  total: number;
  entered: boolean;
  active: boolean;
  focused: boolean;
  activatedJustNow: boolean;
  disabled: boolean;
  intensity: number;
  /** Undoes a skin's world-layer hue shift on the icon so it keeps its true colours. */
  iconFilter?: string;
  onTap: () => void;
}) {
  // Re-themed weeks use other ids: fall back to the pentagon slot by index
  // (the same fallback as hotspotDefs, or every sigil stacks at the centre).
  const pos = lockSlot(lock.id, index, total);
  const [hover, setHover] = useState(false);
  const lifted = hover && !active && !disabled && intensity > 0;
  const stroke = active ? "#7eff97" : "#00e5ff";
  const SIZE = 104;
  const HEX = "50,4 92,27 92,73 50,96 8,73 8,27";

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label={`${lock.ruleLabel} lock - ${active ? "unlocked" : "tap to try"}`}
      style={{
        position: "absolute",
        top: `${50 + pos.y}%`,
        left: `${50 + pos.x}%`,
        transform: "translate(-50%, -50%)",
        width: SIZE,
        height: SIZE,
        minWidth: 44,
        minHeight: 44,
        border: "none",
        background: "transparent",
        padding: 0,
        cursor: disabled ? "default" : "pointer",
        WebkitTapHighlightColor: "transparent",
        opacity: entered || intensity === 0 ? 1 : 0,
        transition: `opacity 460ms ease ${index * 90}ms`,
        outline: "none",
      }}
    >
      {/* glow halo */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: -12,
          borderRadius: "50%",
          background: active
            ? "radial-gradient(circle, rgba(126,255,151,0.55) 0%, transparent 70%)"
            : "radial-gradient(circle, rgba(0,229,255,0.5) 0%, transparent 70%)",
          filter: lifted ? "blur(11px) brightness(1.4)" : "blur(9px)",
          transition: "filter 180ms ease",
          animation:
            !active && !focused && !hover && intensity > 0
              ? "cineLockPulse 2.4s ease-in-out infinite"
              : undefined,
        }}
      />
      {/* hex body */}
      <motion.span
        aria-hidden
        animate={
          activatedJustNow && intensity > 0
            ? { scale: [1, 1.24, 1.06, 1], rotate: [0, 8, -4, 0] }
            : { scale: lifted ? 1.09 : 1, rotate: 0 }
        }
        transition={
          activatedJustNow
            ? { duration: 0.6 }
            : { type: "spring", stiffness: 360, damping: 22 }
        }
        style={{ position: "absolute", inset: 0, display: "block" }}
      >
        <svg
          viewBox="0 0 100 100"
          width={SIZE}
          height={SIZE}
          style={{ display: "block", filter: `drop-shadow(0 0 10px ${stroke})` }}
        >
          <defs>
            <radialGradient id={`hex-${lock.id}`} cx="38%" cy="32%" r="72%">
              <stop offset="0%" stopColor={active ? "rgba(126,255,151,0.5)" : "rgba(0,229,255,0.4)"} />
              <stop offset="60%" stopColor={active ? "rgba(52,211,153,0.22)" : "rgba(31,110,163,0.22)"} />
              <stop offset="100%" stopColor="rgba(8,18,40,0.85)" />
            </radialGradient>
          </defs>
          <polygon points={HEX} fill={`url(#hex-${lock.id})`} stroke={stroke} strokeWidth={focused ? 4.5 : 2.5} strokeLinejoin="round" />
          <polygon points="50,17 80,33.5 80,66.5 50,83 20,66.5 20,33.5" fill="none" stroke={stroke} strokeOpacity="0.4" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      </motion.span>

      {/* icon / check */}
      <span
        style={{
          position: "absolute",
          inset: 0,
          display: "grid",
          placeItems: "center",
          fontSize: 27,
          filter: `${iconFilter ?? ""} ${active
            ? "drop-shadow(0 0 8px rgba(126,255,151,0.9))"
            : "drop-shadow(0 0 6px rgba(0,229,255,0.7))"}`.trim(),
        }}
      >
        {active ? "✓" : lock.icon}
      </span>

      {/* activation shockwave */}
      {activatedJustNow && intensity > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              display: "block",
              width: 100,
              height: 100,
              borderRadius: "50%",
              border: "3px solid rgba(126,255,151,0.9)",
              boxShadow: "0 0 16px rgba(126,255,151,0.6)",
              animation: "v2Ring 680ms cubic-bezier(0.2,0.8,0.2,1) forwards",
            }}
          />
        </span>
      )}

      {/* label */}
      <span
        style={{
          position: "absolute",
          left: "50%",
          // Under the sigil, wrapping to two centred lines: one long name on a
          // single nowrap line ran across the hexagon's own edge (UAT W20-2,
          // "text touches the sides of the shape").
          top: "100%",
          marginTop: 4,
          width: 150,
          transform: "translateX(-50%)",
          fontSize: 12,
          letterSpacing: "0.1em",
          lineHeight: 1.15,
          textAlign: "center",
          fontWeight: 800,
          fontFamily: TYPE.mono,
          color: active ? "#7eff97" : "#7df0ff",
          textShadow: active ? "0 0 8px rgba(126,255,151,0.6)" : "0 0 8px rgba(0,229,255,0.5)",
          whiteSpace: "normal",
        }}
      >
        {lock.ruleLabel}
      </span>
    </button>
  );
}

/**
 * The reward relic shown in the treasure chamber — the PASSWORD MASTER
 * shield, now a holographic emblem with a rotating ray halo, pulsing aura
 * and a metallic glint.
 */
function RelicCore({ intensity }: { intensity: number }) {
  return (
    <div
      style={{
        position: "relative",
        width: 168,
        height: 193,
        animation: intensity > 0 ? "cineShieldFloat 4.5s ease-in-out infinite" : undefined,
        filter:
          "drop-shadow(0 14px 28px rgba(253,224,71,0.35)) drop-shadow(0 0 22px rgba(0,229,255,0.45))",
      }}
    >
      {intensity > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: -46,
            borderRadius: "50%",
            background:
              "conic-gradient(from 0deg, rgba(253,224,71,0.55) 0deg, transparent 16deg, rgba(0,229,255,0.4) 60deg, transparent 78deg, rgba(253,224,71,0.55) 120deg, transparent 138deg, rgba(255,95,179,0.4) 200deg, transparent 220deg, rgba(253,224,71,0.55) 280deg, transparent 300deg)",
            filter: "blur(7px)",
            opacity: 0.5,
            mixBlendMode: "screen",
            animation: "v2HaloSpin 16s linear infinite",
          }}
        />
      )}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: -12,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(253,224,71,0.45) 0%, rgba(124,92,255,0.2) 45%, transparent 68%)",
          filter: "blur(10px)",
          animation: intensity > 0 ? "cineCoreAura 4s ease-in-out infinite" : undefined,
        }}
      />
      <svg viewBox="0 0 200 230" width="168" height="193" style={{ display: "block", position: "relative" }}>
        <defs>
          <linearGradient id="relicFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="50%" stopColor="#ff7a59" />
            <stop offset="100%" stopColor="#ff5fb3" />
          </linearGradient>
          <linearGradient id="relicRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fff8dc" />
            <stop offset="50%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#ff7a59" />
          </linearGradient>
        </defs>
        <path d="M100 8 L184 38 V120 C184 168 148 200 100 220 C52 200 16 168 16 120 V38 Z" fill="url(#relicFill)" stroke="url(#relicRim)" strokeWidth="5" />
        <path d="M100 30 L162 53 V118 C162 156 134 184 100 200 C66 184 38 156 38 118 V53 Z" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        <text x="100" y="108" textAnchor="middle" fontFamily="'Space Grotesk', sans-serif" fontWeight="900" fontSize="34" fill="#1a1033">🔐</text>
        <text x="100" y="148" textAnchor="middle" fontFamily="'Space Grotesk', sans-serif" fontWeight="900" fontSize="11" fill="#1a1033" letterSpacing="2">PASSWORD</text>
        <text x="100" y="166" textAnchor="middle" fontFamily="'Space Grotesk', sans-serif" fontWeight="900" fontSize="13" fill="#1a1033" letterSpacing="2.5">MASTER</text>
      </svg>
      {intensity > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            clipPath: "polygon(50% 3%, 92% 17%, 92% 52%, 50% 96%, 8% 52%, 8% 17%)",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: "45%",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.55), transparent)",
              mixBlendMode: "screen",
              animation: "v2Shine 3.4s ease-in-out infinite",
            }}
          />
        </span>
      )}
    </div>
  );
}

/** Warm golden motes drifting up through the open chamber. */
function ChamberDust({ intensity }: { intensity: number }) {
  if (intensity === 0) return null;
  const motes = [
    { x: 26, s: 5, d: 0, dur: 6.0 },
    { x: 40, s: 3, d: 1.2, dur: 7.5 },
    { x: 52, s: 6, d: 2.1, dur: 6.8 },
    { x: 63, s: 4, d: 0.6, dur: 8.0 },
    { x: 74, s: 5, d: 1.8, dur: 7.0 },
    { x: 34, s: 3, d: 3.0, dur: 8.5 },
    { x: 58, s: 4, d: 2.6, dur: 6.2 },
    { x: 46, s: 5, d: 1.4, dur: 7.8 },
  ];
  return (
    <div aria-hidden style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
      {motes.map((m, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: `${m.x}%`,
            bottom: "8%",
            width: m.s,
            height: m.s,
            borderRadius: "50%",
            background: "radial-gradient(circle, #fff8dc 0%, rgba(253,224,71,0.6) 60%, transparent 100%)",
            boxShadow: "0 0 8px rgba(253,224,71,0.7)",
            animation: `v2Dust ${m.dur}s ease-in-out ${m.d}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/** Vault-specific keyframes. Engine keyframes come from <JuiceKeyframes/>. */
function VaultV2FX() {
  return (
    <style jsx global>{`
      @keyframes v2Ring {
        0%   { opacity: 0.9; transform: scale(0.35); }
        100% { opacity: 0;   transform: scale(2.6); }
      }
      @keyframes v2Spin {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
      @keyframes v2SpinRev {
        from { transform: rotate(0deg); }
        to   { transform: rotate(-360deg); }
      }
      @keyframes v2HaloSpin {
        from { transform: rotate(0deg); }
        to   { transform: rotate(360deg); }
      }
      @keyframes v2Shine {
        0%   { transform: translateX(-180%) skewX(-20deg); }
        60%  { transform: translateX(230%) skewX(-20deg); }
        100% { transform: translateX(230%) skewX(-20deg); }
      }
      @keyframes v2Dust {
        0%   { opacity: 0;    transform: translateY(0) scale(0.5); }
        15%  { opacity: 0.85; }
        85%  { opacity: 0.7;  }
        100% { opacity: 0;    transform: translateY(-210px) scale(1.15); }
      }
      @keyframes v2TextSheen {
        0%, 100% { background-position: 0% 50%; }
        50%      { background-position: 100% 50%; }
      }
      @keyframes v2PipPop {
        0%   { transform: scale(1); }
        45%  { transform: scale(1.6); }
        100% { transform: scale(1); }
      }
    `}</style>
  );
}

/* ────────────────────────────────────────────────────────────── */
/* Warehouse art (Week 9 skin)                                    */
/* ────────────────────────────────────────────────────────────── */

/**
 * Warehouse keyframes, plus the reveal chamber repainted steel blue. The shared
 * RevealStage paints its chamber and its floor as its first two children; these
 * rules override only that paint, and only inside the warehouse box, so the
 * artifacts, the relic and every other skin stay untouched.
 */
function WarehouseFX() {
  return (
    <style>{`
      .pv-wh-box > div:first-child > div:nth-child(1) {
        background: radial-gradient(ellipse at 50% 32%, #1d4a86 0%, #0d2a55 45%, #041022 100%) !important;
        box-shadow: inset 0 0 70px rgba(0,0,0,0.9), inset 0 0 0 2px rgba(255,176,92,0.28) !important;
      }
      .pv-wh-box > div:first-child > div:nth-child(2) {
        background: linear-gradient(180deg, transparent 0%, rgba(13,42,85,0.55) 35%, rgba(4,16,34,0.95) 100%), repeating-linear-gradient(90deg, transparent 0 39px, rgba(255,176,92,0.16) 39px 40px), repeating-linear-gradient(0deg, transparent 0 39px, rgba(102,194,255,0.1) 39px 40px) !important;
        border-top-color: rgba(255,176,92,0.3) !important;
        box-shadow: inset 0 12px 24px rgba(43,127,255,0.25), 0 -1px 14px rgba(255,176,92,0.18) !important;
      }
      @keyframes whBelt {
        from { background-position: 0 0; }
        to   { background-position: 20px 0; }
      }
      @keyframes whLamp {
        0%, 100% { opacity: 1; }
        50%      { opacity: 0.35; }
      }
    `}</style>
  );
}

/** The loading bay's walls: corrugated steel, the roof beam and its hanging lamps, far pallet racks and the floor. */
function WarehouseBackdrop({ fit, drop }: { fit: number; drop: number }) {
  // The floor line sits just under the conveyor's feet. The bay box is drawn
  // `drop` px below the stage centre and scaled by `fit`, so every px offset
  // from the box centre here is scaled the same way and lands on the box.
  const floorBelowCentre = drop + (BELT_TOP + 22 + 14 + 32 - DOOR_SIZE / 2) * fit;
  const rackEdge = `calc(50% + ${(DOOR_SIZE / 2 + 24) * fit}px)`;
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: "linear-gradient(180deg, #10305f 0%, #0b2550 52%, #081c3c 100%)",
      }}
    >
      {/* Corrugated steel wall */}
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.055) 0 3px, rgba(0,0,0,0.14) 3px 6px, transparent 6px 30px)" }} />

      {/* Pallet racks along the far walls: dim, and plain wrapped pallets (never cardboard crates) */}
      {[-1, 1].map((side) => (
        <div
          key={side}
          style={{
            position: "absolute",
            top: "16%",
            bottom: 0,
            left: side > 0 ? rackEdge : undefined,
            right: side < 0 ? rackEdge : undefined,
            width: 260,
            opacity: 0.3,
          }}
        >
          <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 8, background: "#5877a8" }} />
          <span style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 8, background: "#5877a8" }} />
          {[30, 60, 90].map((top) => (
            <span key={top} style={{ position: "absolute", left: 0, right: 0, top: `${top}%`, height: 8, background: "#d9822b" }} />
          ))}
          {[[14, 30], [132, 30], [70, 60], [22, 90], [150, 90]].map(([left, top]) => (
            <span
              key={`${left}-${top}`}
              style={{
                position: "absolute",
                left,
                top: `calc(${top}% - 52px)`,
                width: 88,
                height: 52,
                borderRadius: 4,
                background: "linear-gradient(180deg, #3d5d8a 0%, #263f66 100%)",
                boxShadow: "inset 0 2px 0 rgba(255,255,255,0.14)",
              }}
            />
          ))}
        </div>
      ))}

      {/* Roof beam and three hanging lamps with warm light cones */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 18, background: "linear-gradient(180deg, #34507c 0%, #1f3354 100%)", boxShadow: "0 6px 14px rgba(0,0,0,0.45)" }} />
      {[18, 50, 82].map((left) => (
        <div key={left} style={{ position: "absolute", top: 0, left: `${left}%`, width: 0, height: 0 }}>
          <span style={{ position: "absolute", left: -1, top: 0, width: 2, height: 22, background: "#2c3e5c" }} />
          <span style={{ position: "absolute", left: -20, top: 20, width: 40, height: 14, borderRadius: "20px 20px 4px 4px", background: "linear-gradient(180deg, #3b5078 0%, #22324d 100%)" }} />
          <span style={{ position: "absolute", left: -8, top: 30, width: 16, height: 8, borderRadius: "50%", background: "#ffe6bd", boxShadow: "0 0 18px 6px rgba(255,200,120,0.55)" }} />
          <span
            style={{
              position: "absolute",
              left: -160,
              top: 34,
              width: 320,
              height: 380,
              background: "radial-gradient(ellipse at 50% 0%, rgba(255,200,130,0.2) 0%, rgba(255,200,130,0.06) 45%, transparent 72%)",
              clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)",
            }}
          />
        </div>
      ))}

      {/* Concrete floor with a safety stripe along its edge */}
      <div style={{ position: "absolute", left: 0, right: 0, top: `calc(50% + ${floorBelowCentre}px)`, bottom: 0, transition: "top 720ms cubic-bezier(0.22, 1, 0.36, 1)", background: "linear-gradient(180deg, #1d2838 0%, #111925 100%)", borderTop: "3px solid #33455f" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: `calc(50% + ${floorBelowCentre - 9}px)`, height: 9, transition: "top 720ms cubic-bezier(0.22, 1, 0.36, 1)", background: HAZARD_STRIPES, opacity: 0.75 }} />
    </div>
  );
}

/**
 * The loading bay inside the gateway box: the real shop shelf up top, the big
 * roller door in the middle (its header carries the HUD readout and one lamp
 * per crate), the conveyor underneath. The crates (children) stand on top.
 */
function WarehouseBay({
  open,
  statusStage,
  activeCount,
  totalLocks,
  doorReject,
  intensity,
  children,
}: {
  open: boolean;
  statusStage: string | null;
  activeCount: number;
  totalLocks: number;
  doorReject: number;
  intensity: number;
  children: React.ReactNode;
}) {
  const hot = statusStage === "armed" || statusStage === "anticipation" || statusStage === "unlocking";
  // The door teases open on "unlocking", then rolls all the way up.
  const lift = open ? "translateY(-102%)" : statusStage === "unlocking" ? "translateY(-8%)" : "translateY(0)";
  // The belt runs while crates are still waiting on it.
  const beltMoving = intensity > 0 && statusStage === null;
  const post: React.CSSProperties = {
    position: "absolute",
    top: SHELF_TOP - 150,
    width: 10,
    height: 190,
    borderRadius: 3,
    background: "linear-gradient(90deg, #8fb0de, #5b7aa8)",
  };
  return (
    <>
      {/* Fixtures: they hold while the door rolls up, then fade into the reveal. */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          opacity: open ? 0 : 1,
          transition: open ? "opacity 520ms ease 480ms" : "opacity 300ms ease",
        }}
      >
        {/* The real shop shelf */}
        <span style={{ ...post, left: 20 }} />
        <span style={{ ...post, right: 20 }} />
        <div
          style={{
            position: "absolute",
            left: 14,
            right: 14,
            top: SHELF_TOP,
            height: 24,
            borderRadius: 4,
            display: "grid",
            placeItems: "center",
            background: "linear-gradient(180deg, #b9cff0 0%, #7896c4 50%, #56729e 100%)",
            boxShadow: "0 10px 16px rgba(0,0,0,0.5)",
          }}
        >
          <span style={{ fontFamily: TYPE.mono, fontSize: 10, fontWeight: 800, letterSpacing: "0.3em", color: "#0b1f3d" }}>REAL SHOP SHELF</span>
        </div>

        {/* The big roller door, in a striped frame */}
        <div
          style={{
            position: "absolute",
            left: BAY_DOOR.left,
            top: BAY_DOOR.top,
            width: BAY_DOOR.width,
            height: BAY_DOOR.height,
            padding: 8,
            borderRadius: 10,
            background: HAZARD_STRIPES,
            boxShadow: "0 16px 30px rgba(0,0,0,0.6)",
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 5, overflow: "hidden" }}>
            {/* Header: the status readout's panel and one lamp per crate */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 0,
                height: BAY_DOOR_HEADER_H,
                zIndex: 2,
                background: "linear-gradient(180deg, #23344f 0%, #16223a 100%)",
                borderBottom: "2px solid #0a1322",
              }}
            >
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, display: "flex", justifyContent: "center", gap: 9 }}>
                {Array.from({ length: totalLocks }, (_, i) => {
                  const lit = i < activeCount;
                  return (
                    <span
                      key={i}
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: hot ? "#ffd166" : lit ? "#7eff97" : "#33445f",
                        boxShadow: hot ? "0 0 10px #ffb020" : lit ? "0 0 8px rgba(126,255,151,0.8)" : "inset 0 1px 2px rgba(0,0,0,0.6)",
                        transition: "background 240ms ease",
                        animation: hot && intensity > 0 ? "whLamp 0.6s ease-in-out infinite" : undefined,
                      }}
                    />
                  );
                })}
              </div>
            </div>
            {/* The slats */}
            <div style={{ position: "absolute", left: 0, right: 0, top: BAY_DOOR_HEADER_H, bottom: 0, overflow: "hidden" }}>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  transform: lift,
                  transition: `transform ${intensity === 0 ? 0 : open ? 760 : 420}ms cubic-bezier(0.5, 0, 0.2, 1)`,
                  background: "repeating-linear-gradient(180deg, #6887b3 0 17px, #4d6a95 17px 19px, #34507a 19px 22px)",
                  boxShadow: "inset 0 -10px 18px rgba(0,0,0,0.35)",
                }}
              >
                <span style={{ position: "absolute", left: "50%", bottom: 12, width: 54, height: 8, marginLeft: -27, borderRadius: 4, background: "#23344f", boxShadow: "inset 0 2px 0 rgba(255,255,255,0.2)" }} />
              </div>
            </div>
          </div>
        </div>

        {/* The conveyor the crates wait on: belt, striped side panel, legs */}
        <div
          style={{
            position: "absolute",
            left: 24,
            right: 24,
            top: BELT_TOP,
            height: 22,
            borderRadius: 11,
            background: "repeating-linear-gradient(90deg, #2c374b 0 16px, #1b2332 16px 20px)",
            boxShadow: "inset 0 3px 4px rgba(255,255,255,0.12), 0 6px 10px rgba(0,0,0,0.55)",
            animation: beltMoving ? "whBelt 1.4s linear infinite" : undefined,
          }}
        />
        <div style={{ position: "absolute", left: 34, right: 34, top: BELT_TOP + 22, height: 14, background: HAZARD_STRIPES, boxShadow: "0 6px 10px rgba(0,0,0,0.45)" }} />
        {[64, DOOR_SIZE / 2 - 5, DOOR_SIZE - 74].map((left) => (
          <span key={left} style={{ position: "absolute", left, top: BELT_TOP + 36, width: 10, height: 32, background: "linear-gradient(90deg, #6f86aa, #465a7c)" }} />
        ))}
      </div>

      {/* HUD readout on the door header (the gateway's words, warehouse copy) */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: BAY_HUD_WRAP_TOP,
          height: DOOR_SIZE,
          pointerEvents: "none",
          opacity: open ? 0 : 1,
          transition: "opacity 300ms ease",
        }}
      >
        <GatewayStatus statusStage={statusStage} activeCount={activeCount} totalLocks={totalLocks} statusWord="CHECKED" openWord="DOOR OPEN" />
      </div>

      {/* Wrong-answer reject pulse */}
      {doorReject > 0 && (
        <span
          key={doorReject}
          aria-hidden
          style={{
            position: "absolute",
            inset: -10,
            borderRadius: "50%",
            background: "radial-gradient(circle at center, rgba(239,68,68,0.5), transparent 68%)",
            pointerEvents: "none",
            mixBlendMode: "screen",
            animation: "cineReject 480ms ease-out",
            zIndex: 4,
          }}
        />
      )}

      {/* Crates + beams: fade once the door has rolled up */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          opacity: open ? 0 : 1,
          pointerEvents: open ? "none" : "auto",
          transition: open ? "opacity 480ms ease 420ms" : "opacity 420ms ease",
        }}
      >
        {children}
      </div>
    </>
  );
}

/** A cardboard shipping crate: the warehouse skin's lock. Same aria contract as HexSigil. */
function CrateLock({
  lock,
  index,
  shelved,
  entered,
  active,
  focused,
  activatedJustNow,
  disabled,
  glowing,
  intensity,
  onTap,
}: {
  lock: PasswordVaultLock;
  index: number;
  /** Checked: it stands on the real shop shelf instead of the conveyor. */
  shelved: boolean;
  entered: boolean;
  active: boolean;
  focused: boolean;
  activatedJustNow: boolean;
  disabled: boolean;
  /** The climax is charging (every crate glows amber). */
  glowing: boolean;
  intensity: number;
  onTap: () => void;
}) {
  const pos = crateSpot(index, shelved);
  const [hover, setHover] = useState(false);
  const lifted = hover && !active && !disabled && intensity > 0;
  const slideMs = intensity === 0 ? 0 : 760;

  return (
    <button
      type="button"
      onClick={onTap}
      disabled={disabled}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      aria-label={`${lock.ruleLabel} lock - ${active ? "unlocked" : "tap to try"}`}
      style={{
        position: "absolute",
        top: `${50 + pos.y}%`,
        left: `${50 + pos.x}%`,
        transform: "translate(-50%, -50%)",
        width: CRATE_W,
        height: CRATE_H,
        minWidth: 44,
        minHeight: 44,
        border: "none",
        background: "transparent",
        padding: 0,
        cursor: disabled ? "default" : "pointer",
        WebkitTapHighlightColor: "transparent",
        opacity: entered || intensity === 0 ? 1 : 0,
        // The slide up to the shelf waits for the CHECKED stamp to land.
        transition: `opacity 460ms ease ${index * 90}ms, top ${slideMs}ms cubic-bezier(0.22, 1, 0.36, 1) ${slideMs ? 380 : 0}ms`,
        outline: "none",
      }}
    >
      {/* Glow under the crate: blue while it waits, green once checked, amber while the door charges */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          left: -14,
          right: -14,
          top: -10,
          bottom: -14,
          borderRadius: 20,
          background: glowing
            ? "radial-gradient(ellipse, rgba(255,196,120,0.55) 0%, transparent 70%)"
            : active
              ? "radial-gradient(ellipse, rgba(126,255,151,0.42) 0%, transparent 70%)"
              : "radial-gradient(ellipse, rgba(102,169,255,0.5) 0%, transparent 70%)",
          filter: lifted ? "blur(11px) brightness(1.35)" : "blur(9px)",
          transition: "filter 180ms ease",
          animation: !active && !focused && !hover && intensity > 0 ? "cineLockPulse 2.4s ease-in-out infinite" : undefined,
        }}
      />
      <motion.span
        aria-hidden
        animate={
          activatedJustNow && intensity > 0
            ? { scale: [1, 1.18, 0.96, 1], rotate: [0, -5, 3, 0] }
            : { scale: lifted ? 1.07 : 1, rotate: 0 }
        }
        transition={activatedJustNow ? { duration: 0.55 } : { type: "spring", stiffness: 360, damping: 22 }}
        style={{ position: "absolute", inset: 0, display: "block" }}
      >
        {/* The box: the same cardboard, tape and label paper on every crate */}
        <span
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: 7,
            background: CARDBOARD,
            border: `2px solid ${focused ? "#66c2ff" : "#9a6a36"}`,
            boxShadow: focused
              ? "0 0 0 3px rgba(102,194,255,0.55), 0 0 18px rgba(102,194,255,0.7)"
              : "inset 0 -6px 0 rgba(0,0,0,0.12), 0 12px 16px -8px rgba(0,0,0,0.75)",
            overflow: "hidden",
          }}
        >
          <span style={{ position: "absolute", left: 0, right: 0, top: 18, height: 2, background: "rgba(90,55,20,0.4)" }} />
          <span style={{ position: "absolute", left: "50%", top: 0, width: 16, height: 20, marginLeft: -8, background: "rgba(43,127,255,0.55)" }} />
          <span style={{ position: "absolute", left: 0, right: 0, top: 21, display: "grid", placeItems: "center" }}>
            <PixIcon emoji={lock.icon} size={28} />
          </span>
          {/* The shipping label: the crate's power */}
          <span
            style={{
              position: "absolute",
              left: 5,
              right: 5,
              bottom: 5,
              minHeight: 20,
              padding: "2px 3px",
              borderRadius: 3,
              display: "grid",
              placeItems: "center",
              background: "#fffdf7",
              boxShadow: "0 1px 2px rgba(0,0,0,0.3)",
              fontFamily: TYPE.display,
              fontSize: 8.5,
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "0.03em",
              color: "#2a1a08",
              textAlign: "center",
            }}
          >
            {lock.ruleLabel}
          </span>
        </span>
        {/* CHECKED stamp: lands on a crate the moment its question is answered right */}
        {active && (
          <motion.span
            initial={intensity > 0 ? { opacity: 0, scale: 1.9, rotate: -26 } : { opacity: 0 }}
            animate={{ opacity: 1, scale: 1, rotate: -14 }}
            transition={intensity > 0 ? { type: "spring", stiffness: 420, damping: 16 } : { duration: 0.15 }}
            style={{
              position: "absolute",
              left: "50%",
              top: "46%",
              x: "-50%",
              y: "-50%",
              padding: "2px 7px",
              border: "3px solid #1f9d55",
              borderRadius: 5,
              color: "#15803d",
              background: "rgba(255,255,255,0.86)",
              fontFamily: TYPE.display,
              fontSize: 12.5,
              fontWeight: 900,
              letterSpacing: "0.1em",
              whiteSpace: "nowrap",
              pointerEvents: "none",
            }}
          >
            CHECKED
          </motion.span>
        )}
      </motion.span>

      {/* Activation shockwave */}
      {activatedJustNow && intensity > 0 && (
        <span aria-hidden style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none" }}>
          <span
            style={{
              display: "block",
              width: 100,
              height: 100,
              borderRadius: "50%",
              border: "3px solid rgba(126,255,151,0.9)",
              boxShadow: "0 0 16px rgba(126,255,151,0.6)",
              animation: "v2Ring 680ms cubic-bezier(0.2,0.8,0.2,1) forwards",
            }}
          />
        </span>
      )}
    </button>
  );
}

/** The warehouse reveal's relic: a steel-blue shield with a checked crate on it. */
function CrateRelic({ intensity }: { intensity: number }) {
  return (
    <div
      style={{
        position: "relative",
        width: 168,
        height: 193,
        animation: intensity > 0 ? "cineShieldFloat 4.5s ease-in-out infinite" : undefined,
        filter: "drop-shadow(0 14px 28px rgba(255,176,92,0.35)) drop-shadow(0 0 22px rgba(43,127,255,0.45))",
      }}
    >
      {intensity > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: -46,
            borderRadius: "50%",
            background:
              "conic-gradient(from 0deg, rgba(255,196,120,0.55) 0deg, transparent 16deg, rgba(102,169,255,0.4) 60deg, transparent 78deg, rgba(255,196,120,0.55) 120deg, transparent 138deg, rgba(126,255,151,0.35) 200deg, transparent 220deg, rgba(255,196,120,0.55) 280deg, transparent 300deg)",
            filter: "blur(7px)",
            opacity: 0.5,
            mixBlendMode: "screen",
            animation: "v2HaloSpin 16s linear infinite",
          }}
        />
      )}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: -12,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(255,196,120,0.45) 0%, rgba(43,127,255,0.22) 45%, transparent 68%)",
          filter: "blur(10px)",
          animation: intensity > 0 ? "cineCoreAura 4s ease-in-out infinite" : undefined,
        }}
      />
      <svg viewBox="0 0 200 230" width="168" height="193" style={{ display: "block", position: "relative" }}>
        <defs>
          <linearGradient id="whRelicFill" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#7db6ff" />
            <stop offset="55%" stopColor="#2b7fff" />
            <stop offset="100%" stopColor="#1a4fb8" />
          </linearGradient>
          <linearGradient id="whRelicRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffe7c2" />
            <stop offset="50%" stopColor="#ffb35c" />
            <stop offset="100%" stopColor="#d9731a" />
          </linearGradient>
        </defs>
        <path d="M100 8 L184 38 V120 C184 168 148 200 100 220 C52 200 16 168 16 120 V38 Z" fill="url(#whRelicFill)" stroke="url(#whRelicRim)" strokeWidth="5" />
        <path d="M100 30 L162 53 V118 C162 156 134 184 100 200 C66 184 38 156 38 118 V53 Z" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
        {/* A cardboard crate with blue packing tape */}
        <rect x="64" y="56" width="72" height="62" rx="5" fill="#d9a066" stroke="#9a6a36" strokeWidth="3" />
        <rect x="65.5" y="57.5" width="69" height="13" fill="#c28a4f" />
        <rect x="93" y="57.5" width="14" height="59" fill="rgba(43,127,255,0.55)" />
        {/* The big green check */}
        <path d="M 76 90 L 94 106 L 126 72" stroke="#14532d" strokeWidth="12" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M 76 90 L 94 106 L 126 72" stroke="#7eff97" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="100" y="148" textAnchor="middle" fontFamily="'Space Grotesk', sans-serif" fontWeight="900" fontSize="11" fill="#ffffff" letterSpacing="2">EVERY CRATE</text>
        <text x="100" y="166" textAnchor="middle" fontFamily="'Space Grotesk', sans-serif" fontWeight="900" fontSize="13" fill="#ffffff" letterSpacing="2.5">CHECKED</text>
      </svg>
      {intensity > 0 && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            clipPath: "polygon(50% 3%, 92% 17%, 92% 52%, 50% 96%, 8% 52%, 8% 17%)",
            pointerEvents: "none",
          }}
        >
          <span
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              left: 0,
              width: "45%",
              background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.5), transparent)",
              mixBlendMode: "screen",
              animation: "v2Shine 3.4s ease-in-out infinite",
            }}
          />
        </span>
      )}
    </div>
  );
}
