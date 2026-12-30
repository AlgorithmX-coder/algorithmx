"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { playSound as playSFX, playBGM, stopBGM } from "@/app/lib/sounds";
import { useGameAudio } from "@/app/lib/gameEngine";
import { addXP, hydrateProgressionFromServer, type RankInfo } from "@/app/lib/progression";
import {
  correctAnswerBurst,
  badgeEarnedCelebration,
  wrongAnswerShake,
} from "@/app/lib/celebrations";
import LessonHUD from "@/app/components/LessonHUD";
import { deriveCaseMeta } from "@/app/lib/caseTitles";
import { isAudioMuted, setAudioMuted, subscribeAudioMute } from "@/app/lib/audioMute";
import StoryCutscene from "@/app/components/StoryCutscene";
import ScreenTransition, {
  type TransitionType,
} from "@/app/components/ScreenTransition";
import ScreenShake from "@/app/components/ScreenShake";
import ExerciseErrorBoundary from "@/app/components/ExerciseErrorBoundary";
import LessonAmbience from "@/app/components/LessonAmbience";
import InfoScene from "@/app/components/lesson/InfoScene";
import GameButton from "@/app/components/lesson/GameButton";
import PixIcon from "@/app/components/lesson/PixIcon";
import LessonStage, {
  LESSON_HUD_HEIGHT,
  LESSON_BOTTOM_PAD,
} from "@/app/components/lesson/LessonStage";
import { ComfortModeProvider, useComfortMode } from "@/app/lib/comfortMode";
import { useLessonProgress } from "@/app/lib/useLessonProgress";
import { analytics } from "@/app/lib/analytics";
import { weekCharacterSrc } from "@/app/lib/weekCharacters";
import { WEEK_THEMES } from "@/app/lesson/weekContent/weekThemes";
import { MISSION_WORLDS } from "@/app/lesson/weekContent/missionWorlds";
import { WorldBackdrop } from "@/app/components/game/missionWorldStyles";
import { LessonThemeContext, useLessonTheme } from "@/app/components/lesson/LessonThemeContext";
import { SIGNATURES } from "@/app/components/exercises/signatures";

// Exercise components
import CyberScanner from "@/app/components/exercises/CyberScanner";
import ProtectTheData from "@/app/components/exercises/ProtectTheData";
import PasswordLab from "@/app/components/exercises/PasswordLab";
import CrackTheCode from "@/app/components/exercises/CrackTheCode";
import ConveyorBelt from "@/app/components/exercises/ConveyorBelt";
import WeakSorter from "@/app/components/exercises/WeakSorter";
import PasswordHospital from "@/app/components/exercises/PasswordHospital";
import PopupPanic from "@/app/components/exercises/PopupPanic";
import ThreeRandomWords from "@/app/components/exercises/ThreeRandomWords";
import AccountRescue from "@/app/components/exercises/AccountRescue";
import ChooseYourPath from "@/app/components/exercises/ChooseYourPath";
import MemoryMatch from "@/app/components/exercises/MemoryMatch";
import FirewallBuilder from "@/app/components/exercises/FirewallBuilder";
import SpamBlaster from "@/app/components/exercises/SpamBlaster";
import CyberMaze from "@/app/components/exercises/CyberMaze";
import PhishInspector from "@/app/components/exercises/PhishInspector";
import PasswordVault from "@/app/components/exercises/PasswordVault";
import QuickCheck from "@/app/components/exercises/QuickCheck";
import RevealBoard from "@/app/components/exercises/RevealBoard";
import ConveyorSort from "@/app/components/exercises/ConveyorSort";
import RequestInspector from "@/app/components/exercises/RequestInspector";
import ProfileInspector from "@/app/components/exercises/ProfileInspector";
import ClueStamper from "@/app/components/exercises/ClueStamper";
import StringsAttached from "@/app/components/exercises/StringsAttached";
import BelieveOMeter from "@/app/components/exercises/BelieveOMeter";
import NameTagCheck from "@/app/components/exercises/NameTagCheck";
import { stopAllSpokenAudio } from "@/app/components/lesson/InfoNarration";
import LessonHomeButton from "@/app/components/lesson/LessonHomeButton";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import WeekFinishChoice from "@/app/components/lesson/WeekFinishChoice";
import { extensionFor } from "@/app/lesson/extensions";
import { leavingRestartsScreen } from "@/app/lib/lessonLeave";
import { resetVerdictMemory } from "@/app/components/lesson/VerdictVoice";
import ReplyCards from "@/app/components/exercises/ReplyCards";
import ClueBoard from "@/app/components/exercises/ClueBoard";
import TeamPoster from "@/app/components/exercises/TeamPoster";
import SnowballChase from "@/app/components/exercises/SnowballChase";
import TrailStamper from "@/app/components/exercises/TrailStamper";
import SignBingo from "@/app/components/exercises/SignBingo";
import DayBalancer from "@/app/components/exercises/DayBalancer";
import PlaquePeek from "@/app/components/exercises/PlaquePeek";
import GrowthRings from "@/app/components/exercises/GrowthRings";
import PasscodeForge from "@/app/components/exercises/PasscodeForge";
import DontFeedTheFire from "@/app/components/exercises/signatures/DontFeedTheFire";
import ChatFixer from "@/app/components/exercises/ChatFixer";
import LobbyDoors from "@/app/components/exercises/LobbyDoors";
import GuardCount from "@/app/components/exercises/GuardCount";
import PowerPanel from "@/app/components/exercises/PowerPanel";
import CoinCounter from "@/app/components/exercises/CoinCounter";
import OddsJar from "@/app/components/exercises/OddsJar";
import TruePriceLever from "@/app/components/exercises/signatures/TruePriceLever";
import UndoTest from "@/app/components/exercises/UndoTest";
import AskRing from "@/app/components/exercises/AskRing";
import DevelopingTray from "@/app/components/exercises/signatures/DevelopingTray";
import FlipTheBox from "@/app/components/exercises/signatures/FlipTheBox";
import TestDrive from "@/app/components/exercises/TestDrive";
import FourEyes from "@/app/components/exercises/FourEyes";
import GreatClimbOut from "@/app/components/exercises/signatures/GreatClimbOut";
import WhoKnows from "@/app/components/exercises/WhoKnows";
import CommentPond from "@/app/components/exercises/CommentPond";
import CalmDownConsole from "@/app/components/exercises/signatures/CalmDownConsole";
import RadioRoll from "@/app/components/exercises/RadioRoll";
import DrillRun from "@/app/components/exercises/DrillRun";
import TrackBack from "@/app/components/exercises/TrackBack";
import FutureMirror from "@/app/components/exercises/FutureMirror";
import TrailPlanner from "@/app/components/exercises/signatures/TrailPlanner";
import DayJug from "@/app/components/exercises/signatures/DayJug";
import SetTheDial from "@/app/components/exercises/SetTheDial";
import NightFall from "@/app/components/exercises/NightFall";
import SpeakerDiary from "@/app/components/exercises/SpeakerDiary";
import LensCheck from "@/app/components/exercises/LensCheck";
import StickerPeel from "@/app/components/exercises/StickerPeel";
import GlassCheck from "@/app/components/exercises/GlassCheck";
import RopeLine from "@/app/components/exercises/RopeLine";
import FrostMirror from "@/app/components/exercises/FrostMirror";
import DraftScrub from "@/app/components/exercises/DraftScrub";
import WhoseIsIt from "@/app/components/exercises/WhoseIsIt";
import ExplainIt from "@/app/components/exercises/ExplainIt";
import SpeakUp from "@/app/components/exercises/SpeakUp";
import HearthLoom from "@/app/components/exercises/signatures/HearthLoom";
import EncoreOfTwenty from "@/app/components/exercises/signatures/EncoreOfTwenty";
import LogOutFlick from "@/app/components/exercises/signatures/LogOutFlick";
import FriendPanner from "@/app/components/exercises/signatures/FriendPanner";
import KeyholeCheck from "@/app/components/exercises/signatures/KeyholeCheck";
import PausePower from "@/app/components/exercises/PausePower";
import HookSort from "@/app/components/exercises/HookSort";
import SenderLineup from "@/app/components/exercises/SenderLineup";
import StepOrder from "@/app/components/exercises/StepOrder";
import SettingsSwitch from "@/app/components/exercises/SettingsSwitch";
import ButtonHunt from "@/app/components/exercises/ButtonHunt";
import ChatSimulator from "@/app/components/exercises/ChatSimulator";
import UsernameBuilder from "@/app/components/exercises/UsernameBuilder";
import PauseDecide from "@/app/components/exercises/PauseDecide";
import VaultDrop from "@/app/components/exercises/VaultDrop";
import MissionDebrief from "@/app/components/lesson/MissionDebrief";
import SaveNote from "@/app/components/lesson/SaveNote";
import { closingGround, REWARD } from "@/app/components/lesson/closingSuite";
import ExerciseIntroBeat from "@/app/components/lesson/ExerciseBeats";
import ConceptRecap from "@/app/components/lesson/ConceptRecap";
import { LessonWeekContext } from "@/app/components/lesson/LessonWeekContext";
import StickerUnlock from "@/app/components/lesson/StickerUnlock";
import BossVictoryScene from "@/app/components/lesson/BossVictoryScene";
import { awardStickers } from "@/app/lib/stickers.actions";

import {
  getWeekContent,
  type ScreenDef,
  type WeekContent,
} from "@/app/lesson/weekContent";

const LessonArena3D = dynamic(
  () => import("@/app/components/game/LessonArena3D"),
  { ssr: false }
);
const BossBattle = dynamic(
  () => import("@/app/components/game/BossBattle"),
  { ssr: false }
);
const QuizBoss = dynamic(
  () => import("@/app/components/game/QuizBoss"),
  { ssr: false }
);
const WelcomeScene = dynamic(
  () => import("@/app/components/game/WelcomeScene"),
  { ssr: false }
);
const MissionBriefScene = dynamic(
  () => import("@/app/components/game/MissionBriefScene"),
  { ssr: false }
);
const WeekIntroScene = dynamic(
  () => import("@/app/components/lesson/WeekIntroScene"),
  { ssr: false }
);
const RaccoonThreatScene = dynamic(
  () => import("@/app/components/lesson/RaccoonThreatScene"),
  { ssr: false }
);

/**
 * Set of screen types treated as "interactive exercise" for chrome
 * decisions: which transition fires, which BGM plays, and whether
 * Adam/Layla's floating character guides are mounted.
 *
 * Exercise screens want a clean, undistracted playable area - the
 * persistent character cards on either side fight for attention with
 * the gameplay, so we hide them on these screens. Info / mission /
 * completion / cutscene screens still get them since those screens
 * ARE the narration.
 */
/**
 * Screens whose own game drives with the arrow keys, so the page must not also
 * treat those keys as "next screen" / "previous screen". Both listeners live on
 * window, so without this a child walking the maze with the arrow keys was
 * thrown off the board and onto the next screen on the first press.
 */
const ARROW_KEY_SCREENS = new Set<ScreenDef["type"]>(["cyberMaze"]);

const EXERCISE_SCREEN_TYPES = new Set<ScreenDef["type"]>([
  "signature",
  "cyberScanner",
  "protectTheData",
  "passwordLab",
  "crackTheCode",
  "conveyorBelt",
  "weakSorter",
  "passwordHospital",
  "popupPanic",
  "threeRandomWords",
  "accountRescue",
  "chooseYourPath",
  "memoryMatch",
  "firewallBuilder",
  "spamBlaster",
  "cyberMaze",
  "phishInspector",
  "missionDebrief",
  "stickerUnlock",
  "passwordVault",
  "reveal",
  "conveyorSort",
  "requestInspector",
  "profileInspector",
  "clueStamper",
  "stringsAttached",
  "believeOMeter",
  "nameTagCheck",
  "replyCards",
  "clueBoard",
  "teamPoster",
  "snowballChase",
  "trailStamper",
  "signBingo",
  "dayBalancer",
  "plaquePeek",
  "growthRings",
  "passcodeForge",
  "chatSimulator",
  "hookSort",
  "senderLineup",
  "stepOrder",
  "settingsSwitch",
  "buttonHunt",
  "usernameBuilder",
  "vaultDrop",
]);

/**
 * Choose a transition style per screen type - exercise screens get a
 * fade-scale lens-change feel; boss battle is a dramatic wipe.
 */
function transitionForScreen(def: ScreenDef | undefined, dir: "forward" | "back"): TransitionType {
  if (!def) return dir === "back" ? "slideLeft" : "slideRight";
  if (def.type === "bossBattle") return "wipeDown";
  if (EXERCISE_SCREEN_TYPES.has(def.type)) return "fadeScale";
  return dir === "back" ? "slideLeft" : "slideRight";
}

/* ─────────────── RESUME CHOICE ───────────────
 * Owner 2026-12-02 (every course, families and schools alike): a child who
 * comes back to a week they did not finish gets one simple choice before the
 * lesson starts: carry on where they left off, or start the week again.
 */
/** Friendly "where you left off" label for the resume choice: the concept
 *  (nearest info-screen title at or before the resume point) so we can name
 *  it for the child instead of an opaque "screen 6 of 23". */
function resumeConcept(screens: WeekContent["screens"], idx: number): string | null {
  for (let i = Math.min(idx, screens.length - 1); i >= 0; i--) {
    const s = screens[i];
    if (s.type === "info" && s.title) return s.title;
  }
  return null;
}

// Owner 2026-09-07: the HUD case chip ("DRILL · THE VOICE BOOTH") is switched
// OFF for now. Flip back to true to restore.
const SHOW_HUD_CASE_CHIP: boolean = false;

/** Full screen, shown INSTEAD of the lesson (nothing plays behind it) until
 *  the child picks. No dismiss: one of the two buttons decides. */
function ResumeChoice({
  week,
  concept,
  busy,
  onContinue,
  onRestart,
}: {
  week: number;
  concept: string | null;
  busy: boolean;
  onContinue: () => void;
  onRestart: () => void;
}) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0a0a1a 0%, #1a1033 100%)",
        color: "#e7ecff",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 16px",
        fontFamily: "'DM Sans', system-ui, sans-serif",
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-choice-title"
        style={{
          width: "100%",
          maxWidth: 480,
          background: "rgba(15, 21, 48, 0.95)",
          border: "1px solid rgba(0, 229, 255, 0.5)",
          borderRadius: 20,
          padding: "28px 24px",
          boxShadow: "0 18px 40px rgba(0, 0, 0, 0.45), 0 0 24px rgba(0, 229, 255, 0.18)",
          textAlign: "center",
          display: "grid",
          gap: 14,
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: 2, color: "#94a3b8", fontWeight: 700 }}>
          WEEK {week}
        </div>
        <h1
          id="resume-choice-title"
          style={{ margin: 0, fontSize: 26, fontWeight: 800, color: "#7df0ff", fontFamily: "'Space Grotesk', system-ui, sans-serif" }}
        >
          Welcome back, Cyber Hero!
        </h1>
        {concept && (
          <p style={{ margin: 0, fontSize: 16, color: "#cbd5e1", lineHeight: 1.5 }}>
            Last time you were on <strong style={{ color: "#fff" }}>{concept}</strong>.
          </p>
        )}
        <button
          type="button"
          onClick={onContinue}
          disabled={busy}
          autoFocus
          style={{
            marginTop: 6,
            background: "linear-gradient(135deg, #00e5ff, #7c5cff)",
            color: "#0f1530",
            fontWeight: 800,
            borderRadius: 14,
            padding: "16px 20px",
            fontSize: 18,
            border: "none",
            cursor: busy ? "default" : "pointer",
            opacity: busy ? 0.6 : 1,
          }}
        >
          Carry on where you left off
        </button>
        <button
          type="button"
          onClick={onRestart}
          disabled={busy}
          style={{
            background: "transparent",
            color: "#93c5fd",
            fontWeight: 700,
            borderRadius: 14,
            padding: "12px 18px",
            fontSize: 15,
            border: "1.5px solid rgba(96,165,250,0.55)",
            cursor: busy ? "default" : "pointer",
            opacity: busy ? 0.6 : 1,
          }}
        >
          Start this week again
        </button>
      </div>
    </div>
  );
}

/* ─────────────── NOT FOUND / COMING SOON FALLBACKS ─────────────── */

function WeekNotReady({ week }: { week: number }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0a0a1a 0%, #1a1033 100%)",
        color: "#e2e8f0",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 32,
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 72, marginBottom: 16 }}>🚧</div>
      <h1 style={{ fontSize: 32, fontWeight: 900, marginBottom: 8 }}>
        Week {week} is on the way!
      </h1>
      <p style={{ color: "#94a3b8", maxWidth: 420, marginBottom: 24 }}>
        This week&apos;s mission hasn&apos;t landed yet. Check back soon -
        we&apos;re adding new content all the time.
      </p>
      <Link
        href="/cyberheroes"
        style={{
          background: "linear-gradient(135deg, #f97316, #f59e0b)",
          color: "#fff",
          fontWeight: 800,
          padding: "14px 32px",
          borderRadius: 12,
          textDecoration: "none",
          boxShadow: "0 0 20px rgba(249,115,22,0.4)",
        }}
      >
        Back to Cyber Heroes
      </Link>
    </div>
  );
}

/* ─────────────── FULL-SCREEN CONTENT SCREEN WRAPPERS ─────────────── */

function FullScene({ children, bg, glow, backdrop }: { children: React.ReactNode; bg?: string; glow?: string; backdrop?: React.ReactNode }) {
  // Thin wrapper around the shared LessonStage. Existing call sites
  // keep their <FullScene bg=… glow=…> usage and inherit the new
  // viewport-safe sizing (100dvh - HUD - safe-area). The glow
  // cross-fade keyframe lives at the document level so every stage
  // can reference it without duplicating the @keyframes block.
  return (
    <LessonStage bg={bg} glow={glow} backdrop={backdrop}>
      {children}
    </LessonStage>
  );
}

/**
 * Signatures that ship their OWN themed intro screen (with a start button).
 * These speak the instruction INSIDE that intro (via the `narration` prop) so
 * the flavour + colour stay the game's own; the shared card is skipped for
 * them. Tumbler Dials is the exception — it has no intro of its own, so it
 * uses the shared (week-themed) card.
 */
const SIGNATURES_WITH_OWN_INTRO = new Set<string>([
  "leakTorch", "maskWaltz", "riggedRingToss", "dontFeedTheFire", "lobbyKeeper",
  "truePriceLever", "developingTray", "flipTheBox", "greatClimbOut", "calmDownConsole",
  "trailPlanner", "dayJug", "goodnightGadgets", "proofScale", "keyholeCheck",
  "friendPanner", "logOutFlick", "hearthLoom", "encoreOfTwenty",
]);

/**
 * A signature mini-game preceded by a spoken "here's what to do" intro.
 *
 * Reuses the SAME ExerciseIntroBeat as every regular exercise (Sarah reads
 * the instruction aloud, the on-screen text stays, and the start button is
 * gated behind a short "Listen first…" countdown) so the child always hears
 * what to do before a bespoke game — the signatures previously dropped
 * straight into play with text-only instructions. When the screen has no
 * `narration`, the intro is skipped and the game mounts immediately (so this
 * is a no-op for any signature we haven't scripted yet).
 */
function SignaturePlay({
  mechanic,
  title,
  narration,
  winNarration,
  guide,
  onComplete,
}: {
  mechanic: string;
  title?: string;
  narration?: { speaker?: "adam" | "layla"; lines: string[] };
  winNarration?: { speaker?: "adam" | "layla"; lines: string[] };
  guide?: { speaker?: "adam" | "layla"; claim: string; evidence: string };
  onComplete: () => void;
}) {
  const Signature = SIGNATURES[mechanic];
  const theme = useLessonTheme();
  // Games that carry their OWN themed intro speak the instruction inside it
  // (they read the `narration` prop); the shared card would double up on them,
  // so we skip it and mount the game directly.
  const gameHasOwnIntro = SIGNATURES_WITH_OWN_INTRO.has(mechanic);
  const useCard = !!narration && narration.lines.length > 0 && !gameHasOwnIntro;
  const [started, setStarted] = useState(!useCard);
  if (!Signature) return null;
  if (!started) {
    return (
      <div style={{ position: "relative", width: "100%", minHeight: "min(78vh, 640px)" }}>
        <ExerciseIntroBeat
          title={title ?? "Your challenge"}
          welcome="Your challenge!"
          narration={narration}
          accent={theme?.accent}
          onDismiss={() => setStarted(true)}
        />
      </div>
    );
  }
  return <Signature onComplete={onComplete} narration={narration} winNarration={winNarration} guide={guide} accent={theme?.accent} />;
}

// Document-level keyframe for the FullScene/LessonStage glow cross-fade.
// Injected once at module load instead of per-render.
if (typeof document !== "undefined") {
  const KEY = "ax-fullscene-glow-keyframes";
  if (!document.getElementById(KEY)) {
    const style = document.createElement("style");
    style.id = KEY;
    style.textContent = `@keyframes fullSceneGlowIn { from { opacity: 0 } to { opacity: 0.3 } }`;
    document.head.appendChild(style);
  }
}

function OrangeButton({ onClick, children, sound = "click" }: { onClick: () => void; children: React.ReactNode; sound?: string }) {
  // Thin compat wrapper over <GameButton>. Existing callers pass
  // `sound` to override the click SFX; everything else (hover lift,
  // press scale, disabled, comfort-mode awareness) comes from
  // GameButton.
  return (
    <GameButton variant="primary" size="lg" clickSound={sound} onClick={onClick}>
      {children}
    </GameButton>
  );
}

function Card({ children, extra }: { children: React.ReactNode; extra?: React.CSSProperties }) {
  return (
    <div
      style={{
        background: "rgba(17,24,39,0.72)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: 24,
        padding: 28,
        maxWidth: 640,
        margin: "0 auto",
        ...extra,
      }}
    >
      {children}
    </div>
  );
}

/* ─────────────── MISSION BRIEF ─────────────── */
/*
 * Wires the rich MissionBriefScene (cosmic backdrop, holo pedestal,
 * glossy objective cards, Adam & Layla, "◇ Mission Briefing ◇" plate,
 * progress dots) into the lesson's "mission" screen — replacing the
 * plain numbered-list card that shipped before. The scene reveals one
 * objective card per `phase` step, so we auto-advance phase 0→3 on a
 * timer, which lights the progress dots and finally surfaces the
 * Accept button.
 */
const MISSION_CARD_STYLES = [
  { icon: "🔑", colour: "#00e5ff", glow: "rgba(0,229,255,0.55)" },
  { icon: "🛡️", colour: "#7c5cff", glow: "rgba(124,92,255,0.55)" },
  { icon: "🦝", colour: "#f59e0b", glow: "rgba(245,158,11,0.6)" },
];

function MissionBriefCase({
  objectives,
  onAccept,
  week,
}: {
  objectives: string[];
  onAccept: () => void;
  /** Week number for the themed cast (Adam / Layla / Raccoon). */
  week?: number;
}) {
  const missions = useMemo(
    () =>
      objectives.map((text, i) => {
        const s = MISSION_CARD_STYLES[i % MISSION_CARD_STYLES.length];
        return { text, icon: s.icon, colour: s.colour, glow: s.glow };
      }),
    [objectives]
  );

  // Reveal cards one at a time, then surface the Accept button. The
  // scene shows card i when phase > i and the button at phase >= 3.
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const target = Math.max(3, objectives.length);
    const timers = Array.from({ length: target }, (_, i) =>
      window.setTimeout(() => {
        setPhase(i + 1);
        // A soft "card flips in" sound as each objective is revealed, so the
        // reveal isn't silent (owner ask).
        if (i < objectives.length) playSFX("pop");
      }, 450 + i * 620)
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [objectives.length]);

  return (
    <MissionBriefScene
      phase={phase}
      missions={missions}
      onAccept={onAccept}
      week={week}
      // Per-week stage world (missionWorlds.ts); weeks without one are unchanged.
      world={week != null ? MISSION_WORLDS[week] ?? null : null}
    />
  );
}

// Real intro-video player for the `video` screen. Until the learner
// presses play we show the decorative play button as a poster overlay;
// the click is the user gesture that lets the browser play with sound.
// Native controls take over once started. A load/playback error falls
// back to the same "Skip video" affordance the placeholder uses, so a
// missing file never traps the learner on a dead screen.
function VideoScreen({
  caption,
  videoSrc,
  onSkip,
}: {
  caption: string;
  videoSrc: string;
  onSkip: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  // Ease the tail of the clip to black — picture AND soundtrack — so the
  // bookend videos don't cut off sharply into the next screen. Applies to
  // whatever mp4 is set, including a hand-produced final cut.
  const FADE_OUT_SECS = 1.3;
  const [fadingOut, setFadingOut] = useState(false);

  const startedRef = useRef(false);
  // Autoplay with NO play button (owner 2026-09-09): try to start WITH SOUND on
  // mount; if the browser blocks that on a cold page-load (no carried user
  // gesture), fall back to a muted autostart so the clip still plays, then
  // unmute on the first interaction. onEnded auto-advances, so no button is
  // needed to move on — children watch the whole clip.
  const play = useCallback(() => {
    const v = videoRef.current;
    if (!v || startedRef.current) return;
    v.volume = 0.6; // below full so a hot baked mix can't blast
    v.muted = false;
    v.play()
      .then(() => { startedRef.current = true; setStarted(true); })
      .catch(() => {
        v.muted = true;
        v.play()
          .then(() => { startedRef.current = true; setStarted(true); })
          .catch(() => { /* fully blocked; the load-error fallback covers it */ });
      });
  }, []);

  useEffect(() => {
    play();
    const onGesture = () => {
      const v = videoRef.current;
      if (v && v.muted) { v.muted = false; v.volume = 0.6; }
      play();
    };
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "touchstart", "click"];
    events.forEach((e) => window.addEventListener(e, onGesture, true));
    return () => events.forEach((e) => window.removeEventListener(e, onGesture, true));
  }, [play]);

  // Drive the fade from playback position: within the last FADE_OUT_SECS,
  // ramp the volume down and flip the black overlay on (CSS transition times
  // it to reach full black exactly as the clip ends). Scrubbing back past the
  // threshold restores volume + clears the fade.
  const handleTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const v = e.currentTarget;
    const dur = v.duration;
    if (!Number.isFinite(dur) || dur <= 0) return;
    const remaining = dur - v.currentTime;
    if (remaining <= FADE_OUT_SECS) {
      if (!fadingOut) setFadingOut(true);
      v.volume = Math.max(0, Math.min(0.6, (0.6 * remaining) / FADE_OUT_SECS));
    } else if (fadingOut) {
      setFadingOut(false);
      v.volume = 0.6;
    }
  };

  return (
    <FullScene bg="linear-gradient(180deg, #0a0a1a 0%, #1a1033 100%)">
      <Card>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              position: "relative",
              borderRadius: 20,
              overflow: "hidden",
              border: "2px solid rgba(59,130,246,0.4)",
              aspectRatio: "16 / 9",
              background: "#000",
              // Room only for the Continue button a failed load shows.
              marginBottom: failed ? 22 : 0,
            }}
          >
            {!failed ? (
              <video
                ref={videoRef}
                src={videoSrc}
                aria-label={caption}
                playsInline
                onPlay={(e) => {
                  // Video plays its own soundtrack; the lesson BGM bed is
                  // held off during video screens so nothing competes.
                  e.currentTarget.volume = 0.6;
                }}
                onError={() => setFailed(true)}
                onTimeUpdate={handleTimeUpdate}
                onEnded={onSkip}
                style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
              />
            ) : (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#9ca3af",
                  fontSize: 14,
                  padding: 16,
                  textAlign: "center",
                }}
              >
                Video couldn&apos;t load. Tap &ldquo;Continue&rdquo; below to move on.
              </div>
            )}

            {/* Fade-to-black overlay - eased in over the clip's final moment so
                the ending is a soft dip to black, not a hard cut. */}
            {started && !failed && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "#000",
                  pointerEvents: "none",
                  opacity: fadingOut ? 1 : 0,
                  transition: `opacity ${FADE_OUT_SECS}s linear`,
                }}
              />
            )}

          </div>
          {/* No visible caption under the film: the week's name is already in
              the header (owner 2026-11-27). It stays as the video's label. */}
          {/* No skip: children watch the clip, which auto-advances when it ends
              (owner 2026-09-09). A Continue appears ONLY if the video can't load,
              so a missing/broken file never traps them. */}
          {failed && <OrangeButton onClick={onSkip}>Continue →</OrangeButton>}
        </div>
      </Card>
    </FullScene>
  );
}

/* ─────────────── MAIN ─────────────── */

function LessonLoading() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg, #0a0a1a 0%, #1a1033 100%)",
        color: "#e2e8f0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Space Grotesk', system-ui, sans-serif",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 42, marginBottom: 8 }}>⚡</div>
        <div style={{ fontSize: 14, color: "#94a3b8", letterSpacing: 1 }}>
          Loading lesson…
        </div>
      </div>
    </div>
  );
}

// Optical centring for the week badge on the completion screen (UAT batch 2,
// item 14). The icon box is centred in the circle, but some art carries its
// weight off-centre (the padlock sits low-right), which reads as misaligned.
// Per-icon nudge in % of the icon size, measured from each icon's alpha mass
// (60% of the offset, only where it exceeds 3%). Icons not listed are centred.
const BADGE_OPTICAL_NUDGE: Record<string, [number, number]> = {
  "🔐": [-4.4, -2.9],
  "⭐": [0, -2.5],
  "🔒": [0, -2.4],
  "🕵️": [0, -4],
  "🎯": [2.9, 0],
  "👑": [0, -2.8],
  "📍": [0, 4.1],
  "🧠": [0, 4.1],
  "🚪": [0, -2.6],
  "🔰": [0, 2.7],
  "🗝️": [-5.7, 3.5],
  "🏠": [0, -2.9],
  "🏆": [0, 4.1],
};

export default function DynamicLesson({
  qaEnabled = false,
  ownerPreview = false,
}: {
  /** Server-set (E2E_TESTS) flag that re-enables the ?screen QA deep-link
   *  in production builds for Playwright. Never true in a real deploy. */
  qaEnabled?: boolean;
  /** Server-set: the signed-in user is the site owner, so the ?screen= /
   *  ?boss=1 preview deep-links are allowed even in production. Never true
   *  for a kid's account, so they still can't skip to the boss. */
  ownerPreview?: boolean;
}) {
  return (
    <ComfortModeProvider>
      <DynamicLessonInner qaEnabled={qaEnabled} ownerPreview={ownerPreview} />
    </ComfortModeProvider>
  );
}

function DynamicLessonInner({
  qaEnabled,
  ownerPreview,
}: {
  qaEnabled: boolean;
  ownerPreview: boolean;
}) {
  const rawParams = useParams<{ week: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const comfort = useComfortMode();
  const audio = useGameAudio();

  // QA deep-link: ?screen=N jumps straight to that screen on mount.
  // Bypasses the resume banner. Out-of-range values are clamped. DEV-ONLY —
  // disabled in production so kids can't skip past the learning to the boss.
  const deepLinkAllowed =
    process.env.NODE_ENV !== "production" || qaEnabled || ownerPreview;
  // Arrow-key screen skipping (owner 2026-12-10: a child must not skip
  // screens with the arrows). A testing aid only, like the deep-link above,
  // but never on the live site, staff included: staff can still use ?screen=.
  const arrowNavAllowed = process.env.NODE_ENV !== "production" || qaEnabled;
  const deepLinkScreen = (() => {
    if (!deepLinkAllowed) return null;
    const raw = searchParams?.get("screen");
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  })();
  // `?boss=1` jumps straight to this week's boss battle without needing to
  // know its screen index (resolved against content.screens below).
  const deepLinkBoss =
    deepLinkAllowed &&
    (searchParams?.get("boss") === "1" || searchParams?.get("boss") === "true");

  // `useParams` in App Router is synchronous, but we still guard for the
  // edge case where a value comes through as `undefined` (empty routing state)
  // and for non-numeric segments like `/lesson/abc`.
  const rawWeek = rawParams?.week;
  const weekNum =
    typeof rawWeek === "string" && rawWeek.length > 0 ? Number(rawWeek) : NaN;
  const content = useMemo(
    () => (Number.isFinite(weekNum) ? getWeekContent(weekNum) : null),
    [weekNum]
  );

  // Warm the cache for the week's heavy art before any screen needs it. The
  // Raccoon sprites run 0.9-1.45MB each and the badge ~400KB; fetched on
  // demand they arrived mid-animation on a slow laptop, which read as a
  // laggy shrink/fade on the quiz, a slow debrief and a slow sticker screen
  // (UAT W5 7b/7d, W9 7b-i). Over a 45-minute lesson the bandwidth is the
  // same either way; only the timing moves.
  useEffect(() => {
    if (!content) return;
    const urls = [
      ...["idle", "taunt", "attack", "hurt", "defeated"].map((mood) =>
        weekCharacterSrc(content.weekNumber, "raccoon", mood)
      ),
      ...(content.badgeArt ? [content.badgeArt] : []),
    ];
    for (const url of urls) {
      const img = new Image();
      img.decoding = "async";
      img.src = url;
    }
  }, [content]);

  // One-time debug trace on mount / when params change - visible in the
  // browser console so the user can paste it back if something is off.

  // All hooks run unconditionally - we short-circuit with a fallback render below.
  // Intro cutscene disabled - lesson lands directly on screen 0. Default the
  // flag to true so the StoryCutscene early return is bypassed.
  const [cutsceneDone, setCutsceneDone] = useState(true);
  const [screen, setScreen] = useState(0);
  const [lessonXp, setLessonXp] = useState(0);
  const [wrongCounts, setWrongCounts] = useState<Record<number, number>>({});

  // The mute control was removed (owner 2026-09-08) so a child can't skip the
  // narrator by muting — every week's voice must be heard. Force audio ON at
  // week start, so any mute persisted from before (there's no un-mute button
  // now) can't leave a child silently stuck behind a listen-gate.
  const [muted, setMutedState] = useState(false);
  useEffect(() => {
    setAudioMuted(false);
    setMutedState(false);
    return subscribeAudioMute((m) => setMutedState(m));
  }, []);

  // Pull durable XP / rank / stars / badges from the server into the
  // local progression blob once on mount, so a cleared browser or a
  // fresh device shows the child's real totals instead of a zeroed
  // local state. Silent max-merge; never lowers local, never throws.
  useEffect(() => {
    void hydrateProgressionFromServer();
  }, []);
  const [shakeTrigger, setShakeTrigger] = useState(0);
  const [showBoss, setShowBoss] = useState(false);
  const [bossDone, setBossDone] = useState(false);
  const [bossWon, setBossWon] = useState(false);
  // PILOT FEEDBACK (global): the badge scene moved to AFTER the outro
  // video (boss -> video -> badge). Set when the post-boss video
  // finishes; renders BossVictoryScene as an overlay.
  const [showBadgeScene, setShowBadgeScene] = useState(false);
  const [bossStats, setBossStats] = useState<{ combo: number; accuracy: number; xp: number } | null>(null);
  const [arena3DMood, setArena3DMood] = useState<"normal" | "correct" | "wrong" | "celebration">("normal");
  const [arena3DPulse, setArena3DPulse] = useState(0);
  const [pendingLevelUp, setPendingLevelUp] = useState<null | {
    oldRank: RankInfo;
    newRank: RankInfo;
    totalXP: number;
  }>(null);

  const navDirRef = useRef<"forward" | "back">("forward");
  const arenaMoodTimerRef = useRef<number | null>(null);

  const totalScreens = content?.screens.length ?? 0;

  /* ─────────── Persistence + analytics ───────────
   * useLessonProgress starts/resumes a LessonAttempt on mount, then
   * exposes save callbacks the lesson wires into its navigate + boss
   * end paths. All server calls are best-effort - failures are
   * logged but don't crash gameplay. */
  const screenTypes = useMemo<readonly string[]>(
    () => (content?.screens ?? []).map((s) => s.type),
    [content]
  );
  const progress = useLessonProgress({
    weekNumber: Number.isFinite(weekNum) ? weekNum : 0,
    screenTypes,
  });
  // Track XP at the start of each screen so we can compute per-screen
  // XP earned (lessonXp delta) when saving the screen result.
  const screenXpBaselineRef = useRef<number>(0);
  // Avoid double-completing or double-quitting on unmount.
  const lessonCompletedRef = useRef<boolean>(false);
  // Guard so the sticker server action only fires once per lesson
  // life, even if the child bounces forward/back across the unlock
  // screen. The action is idempotent server-side too, but skipping
  // the round-trip is cheaper and keeps logs clean.
  const stickersAwardedRef = useRef<boolean>(false);
  // Resume - we no longer auto-jump. The hook surfaces a
  // `pendingResume` flag when an unfinished attempt is found; we
  // render a small banner with Continue / Restart and only change
  // `screen` once the child picks. For brand-new attempts the banner
  // never appears so the lesson starts on screen 0 immediately.
  const resumedRef = useRef<boolean>(false);
  // The lesson waits (loading screen) until it knows which screen to open on,
  // so a returning child never sees or hears screen 0 before the jump.
  const [startReady, setStartReady] = useState<boolean>(false);
  useEffect(() => {
    if (resumedRef.current) return;

    // Owner/QA deep-links must jump on a BRAND-NEW attempt too: a week the
    // owner has never played has resumeIndex === null, so this has to run
    // BEFORE the resume guard below — otherwise ?boss=1 / ?screen= are ignored
    // and the whole week plays from screen 0 (owner: "it's making me do the
    // whole week again").
    // `?boss=1` deep-link: jump straight to the boss-battle screen.
    if (deepLinkBoss && content) {
      const bossIdx = content.screens.findIndex((s) => s.type === "bossBattle");
      const target = bossIdx >= 0 ? bossIdx : content.screens.length - 1;
      setScreen(target);
      progress.markScreenStart(target);
      screenXpBaselineRef.current = lessonXp;
      if (progress.pendingResume) progress.acknowledgeResume();
      resumedRef.current = true;
      setStartReady(true);
      return;
    }

    // QA deep-link wins over both first-visit and pending-resume.
    // We clamp to valid range, jump, mark the clock, dismiss the
    // resume banner if it was about to show, and flag done.
    if (deepLinkScreen !== null && content) {
      const target = Math.max(
        0,
        Math.min(content.screens.length - 1, deepLinkScreen)
      );
      setScreen(target);
      progress.markScreenStart(target);
      screenXpBaselineRef.current = lessonXp;
      if (progress.pendingResume) progress.acknowledgeResume();
      resumedRef.current = true;
      setStartReady(true);
      return;
    }

    // Resume / first-visit decisions below need progress to have hydrated.
    if (progress.resumeIndex === null) return;

    // First-visit case: no progress to resume, just mark the
    // starting stopwatch and move on.
    if (!progress.pendingResume) {
      progress.markScreenStart(screen);
      screenXpBaselineRef.current = lessonXp;
      resumedRef.current = true;
      setStartReady(true);
    }
    // Otherwise the child is shown the Carry on / Start this week again
    // choice, and that sets startReady.
  }, [progress, screen, lessonXp, deepLinkScreen, deepLinkBoss, content]);

  const onResumeContinue = useCallback(() => {
    // resumeIndex is the last COMPLETED screen, so "Keep going" advances to
    // the NEXT one - otherwise it would replay the screen they just finished.
    const target = Math.max(
      0,
      Math.min((content?.screens.length ?? 1) - 1, (progress.resumeIndex ?? 0) + 1)
    );
    // The XP already earned this week comes back with them, and the screens
    // they finished count as done, so going back to one never pays out twice.
    const savedXp = progress.resumeXp;
    for (let i = 0; i < target; i++) completedScreensRef.current.add(i);
    setLessonXp(savedXp);
    setScreen(target);
    progress.markScreenStart(target);
    screenXpBaselineRef.current = savedXp;
    progress.acknowledgeResume();
    resumedRef.current = true;
    setStartReady(true);

    // Edge case: the previous session reached the completion screen
    // but reloaded before completeAttempt committed (e.g. tab
    // refresh, navigation, transient network drop). The stored row
    // is unfinished AT the completion screen. Re-fire complete() to
    // close it off. Safe to pass totalXp = lessonXp here (0 on
    // fresh mount) because completeAttempt is raise-only on totalXp
    // and finalScreenIndex - it can't lower previously stored
    // values.
    const arrivingType = content?.screens[target]?.type;
    if (arrivingType === "completion" && !lessonCompletedRef.current) {
      lessonCompletedRef.current = true;
      progress.complete({
        totalXp: savedXp,
        finalScreenIndex: target,
      });
    }
  }, [content?.screens, progress]);

  // The choice is on screen while the saved place is known and not yet picked.
  const choosingResume =
    !startReady && progress.pendingResume && progress.resumeIndex !== null;

  // If the server never answers, open the week at the start rather than
  // leaving the child on the loading screen. Never while the choice is up.
  useEffect(() => {
    if (startReady || choosingResume) return;
    const t = window.setTimeout(() => {
      if (resumedRef.current) return;
      resumedRef.current = true;
      progress.markScreenStart(0);
      setStartReady(true);
    }, 8000);
    return () => window.clearTimeout(t);
  }, [startReady, choosingResume, progress]);

  // "Start this week again": wipes only this unfinished week's save, then
  // opens the first screen.
  const [restarting, setRestarting] = useState<boolean>(false);
  const onResumeRestart = useCallback(async () => {
    setRestarting(true);
    setScreen(0);
    setLessonXp(0);
    setWrongCounts({});
    setBossDone(false);
    setBossWon(false);
    setBossStats(null);
    completedScreensRef.current.clear();
    screenXpBaselineRef.current = 0;
    await progress.restart();
    progress.acknowledgeResume();
    progress.markScreenStart(0);
    resumedRef.current = true;
    setStartReady(true);
  }, [progress]);

  // Mirror `screen` into a ref so the unmount cleanup and navigate()'s
  // side effects can read the latest value without closing over state.
  // navigate() also writes it synchronously so back-to-back calls in
  // one tick see the right prev.
  const screenRef = useRef<number>(0);
  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  // Screens the child has already advanced PAST. XP for a screen is granted on
  // the FIRST play only; replaying/redoing a completed screen must NOT re-award
  // (owner 2026-09-09: "I redid an exercise then it started adding more XP").
  // A first visit can still award multiple times (multi-round games); only a
  // redo of an already-completed screen is blocked. See awardXp + navigate.
  const completedScreensRef = useRef<Set<number>>(new Set());

  // exercise_quit on unmount if the lesson isn't completed.
  useEffect(() => {
    return () => {
      if (lessonCompletedRef.current) return;
      progress.reportExerciseQuit(screenRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Window dims for the 3D arena
  const [winDim, setWinDim] = useState<{ w: number; h: number }>(() =>
    typeof window === "undefined" ? { w: 1280, h: 720 } : { w: window.innerWidth, h: window.innerHeight }
  );
  useEffect(() => {
    const onResize = () => setWinDim({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Sticker award - fired the first time a stickerUnlock screen is
  // mounted in this lesson run. We pull the catalogue ids from the
  // screen def itself so the data file stays the source of truth,
  // and we swallow auth failures (unauthed preview = silent no-op).
  useEffect(() => {
    if (!content || stickersAwardedRef.current) return;
    const def = content.screens[screen];
    if (def?.type !== "stickerUnlock") return;
    const ids = def.stickers.map((s) => s.id);
    if (ids.length === 0) return;
    stickersAwardedRef.current = true;
    awardStickers(ids).catch((err) => {
      // eslint-disable-next-line no-console
      console.warn("[DynamicLesson] awardStickers failed:", err);
    });
  }, [screen, content]);

  // BGM: lesson for content screens, battle for exercise/boss.
  useEffect(() => {
    if (!content || !cutsceneDone) return;
    const def = content.screens[screen];
    // bgmBattle is RESERVED for the final boss fight only - the
    // urgent track was bleeding into exercise screens like
    // CyberScanner and undermining the calm "learning" tone. Every
    // non-boss screen now plays bgmLesson (faint, ambient bed).
    const isBoss = def?.type === "bossBattle";
    const isVideo = def?.type === "video";
    try {
      if (isVideo) {
        // The bookend (intro/outro) videos carry their own soundtrack -
        // no music bed underneath them. The faint lesson bed only kicks
        // in on the first non-video screen (the mission brief onward),
        // i.e. "when the lesson begins".
        stopBGM(0);
      } else {
        playBGM(isBoss ? "bgmBattle" : "bgmLesson");
      }
    } catch {
      /* BGM optional */
    }
  }, [screen, content, cutsceneDone]);

  // Signature SFX on key screen entries. One-shot per screen change
  // - fires when the screen index lands on a mission brief or final
  // completion. Boss victory has its own SFX wired inside
  // BossVictoryScene; vault open/reveal inside PasswordVault.
  useEffect(() => {
    if (!content || !cutsceneDone) return;
    const def = content.screens[screen];
    if (!def) return;
    if (def.type === "mission") {
      // Small delay so the screen-transition cue doesn't clash with
      // the heroic mission-start sting.
      const id = window.setTimeout(() => audio.signature("mission-start"), 320);
      return () => window.clearTimeout(id);
    }
    if (def.type === "completion") {
      // Big fanfare first, then the warmer badge-bloom shimmer.
      // Staggered so they read as a phrase, not a clash.
      const t1 = window.setTimeout(() => audio.signature("mission-complete"), 240);
      const t2 = window.setTimeout(() => audio.signature("badge-bloom"), 1100);
      return () => {
        window.clearTimeout(t1);
        window.clearTimeout(t2);
      };
    }
  }, [screen, content, cutsceneDone, audio]);

  useEffect(
    () => () => {
      try {
        stopBGM();
      } catch {
        /* noop */
      }
      if (arenaMoodTimerRef.current) window.clearTimeout(arenaMoodTimerRef.current);
    },
    []
  );

  const setArenaMoodBrief = useCallback((m: "correct" | "wrong" | "celebration") => {
    const duration = m === "celebration" ? 2000 : m === "correct" ? 500 : 400;
    setArena3DMood(m);
    if (arenaMoodTimerRef.current) window.clearTimeout(arenaMoodTimerRef.current);
    arenaMoodTimerRef.current = window.setTimeout(() => setArena3DMood("normal"), duration);
  }, []);

  const navigate = useCallback(
    (to: number) => {
      if (!content) return;
      // Owner decision 2026-09-14 (UAT W1-01): advancing cuts the current voice
      // dead. The outgoing screen stays mounted for the length of the
      // cross-fade, so waiting for its unmount would let ATLAS (or any coach
      // line) trail over the next screen before being chopped off.
      stopAllSpokenAudio();
      // A remembered wrong reason belongs to the screen it was given on.
      resetVerdictMemory();
      // NB: the transition "swish" is NOT played here. ScreenTransition's
      // onTransitionStart already fires it once the screen key actually
      // changes, and playing it here too gave every advance a DOUBLE swish a
      // few ms apart (UAT W1-03). Owning it in one place also means a
      // navigate() that doesn't move (clamped to the same screen) or a
      // double-fired button can never produce a stray or doubled sound.
      // Side effects live OUTSIDE the state updater: React may replay
      // updaters during render (and does at the boss-end state batch),
      // and an impure updater fires server actions mid-render ("Cannot
      // update Router while rendering"). screenRef mirrors `screen` so
      // prev is readable without depending on the state value.
      const prev = screenRef.current;
      navDirRef.current = to < prev ? "back" : "forward";
      const next = Math.max(0, Math.min(totalScreens - 1, to));

      // Persistence: save the screen we're LEAVING (only when moving
      // forward past the leaving screen and only when it's a real
      // advance, not a back-navigation).
      if (next > prev) {
        // Mark the screen we're leaving as completed, so a later redo of it
        // can't re-award XP (see awardXp).
        completedScreensRef.current.add(prev);
        const w = wrongCounts[prev] ?? 0;
        const stars = w === 0 ? 3 : w <= 1 ? 2 : 1;
        const xpEarned = Math.max(0, lessonXp - screenXpBaselineRef.current);
        progress.saveScreen({
          screenIndex: prev,
          wrongCount: w,
          xpEarned,
          starsEarned: stars,
          weekXpSoFar: lessonXp,
        });
        // Baseline + clock reset for the screen we're entering.
        screenXpBaselineRef.current = lessonXp;
        progress.markScreenStart(next);

        // Lesson completion - when the child reaches the `completion`
        // screen the lesson is effectively over (even if they stay
        // on the screen). Mark complete + emit analytics here so
        // the row gets a `completedAt` even if they close the tab
        // before clicking the final CTA.
        const arrivingType = content.screens[next]?.type;
        if (arrivingType === "completion" && !lessonCompletedRef.current) {
          lessonCompletedRef.current = true;
          progress.complete({
            totalXp: lessonXp,
            finalScreenIndex: next,
          });
        }
      }
      screenRef.current = next;
      setScreen(next);
    },
    [content, totalScreens, wrongCounts, lessonXp, progress]
  );

  // Arrow-key navigation (testing only, see arrowNavAllowed; disabled during
  // the boss overlay, and on any screen whose own game drives with the arrows)
  useEffect(() => {
    if (!content || !arrowNavAllowed) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (!cutsceneDone) return;
      if (showBoss) return;
      // The maze walks its hero with the arrow keys and both listeners sit on
      // window, so page-level arrow navigation threw the child clean off the
      // board mid-game. The screen that owns the arrows keeps them.
      if (ARROW_KEY_SCREENS.has(content.screens[screen]?.type)) return;
      if (e.key === "ArrowRight" && screen < totalScreens - 1) {
        e.preventDefault();
        navigate(screen + 1);
      } else if (e.key === "ArrowLeft" && screen > 0) {
        e.preventDefault();
        navigate(screen - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [screen, totalScreens, content, navigate, cutsceneDone, showBoss, arrowNavAllowed]);

  // R19 — the old "BOSS BATTLE / FINAL SHOWDOWN" pre-fight frame is gone; the
  // BossBattle intro splash ("Enter the Battle") is now the boss reveal. Enter
  // the boss automatically on landing on the bossBattle screen. Guarded by
  // !bossDone (onEnd sets showBoss=false + bossDone=true together) so a
  // finished/retry flow never re-triggers it.
  useEffect(() => {
    const type = content?.screens[screen]?.type;
    if (type === "bossBattle" && !bossDone && !showBoss) {
      progress.reportBossStarted();
      setShowBoss(true);
    }
  }, [content, screen, bossDone, showBoss, progress]);

  const awardXp = useCallback((amount: number) => {
    if (!content) return;
    // Idempotent per screen: a redo of an already-completed screen never
    // re-awards XP (it would otherwise stack on the durable rank total).
    if (completedScreensRef.current.has(screenRef.current)) return;
    const result = addXP(amount, `week-${content.weekNumber}`);
    setLessonXp((v) => v + amount);
    setArenaMoodBrief("correct");
    setArena3DPulse((k) => k + 1);
    if (result.leveledUp) {
      setPendingLevelUp({
        oldRank: result.oldRank,
        newRank: result.newRank,
        totalXP: result.newTotal,
      });
    }
  }, [content, setArenaMoodBrief]);

  const addWrong = useCallback((scr: number) => {
    setWrongCounts((prev) => ({ ...prev, [scr]: (prev[scr] ?? 0) + 1 }));
    setArenaMoodBrief("wrong");
    setShakeTrigger((n) => n + 1);
    wrongAnswerShake();
  }, [setArenaMoodBrief]);

  // A11y: when the child advances, move focus to the new screen region so
  // screen readers announce it and keyboard/switch users land in the new
  // content. Skips the first mount (the resume banner manages its own focus).
  // Declared BEFORE the early returns below so the hook order stays identical
  // on every render (a conditional hook here crashed the brief hydration path
  // where rawWeek is still undefined).
  const screenRegionRef = useRef<HTMLDivElement>(null);
  const firstScreenFocusRef = useRef(true);
  useEffect(() => {
    if (firstScreenFocusRef.current) {
      firstScreenFocusRef.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      screenRegionRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(t);
  }, [screen]);

  // Param hasn't resolved yet (very brief moment in some hydration paths) -
  // render a simple loading state so the page never appears "blank."
  if (rawWeek === undefined) {
    return <LessonLoading />;
  }
  // Week exists in the URL but we have no content for it (or it's not a
  // valid number). Show the "coming soon" fallback.
  if (!content) {
    return <WeekNotReady week={Number.isFinite(weekNum) ? weekNum : 0} />;
  }
  // Back to a week they did not finish: carry on, or start the week again.
  if (choosingResume) {
    return (
      <ResumeChoice
        week={weekNum}
        concept={resumeConcept(content.screens, (progress.resumeIndex ?? 0) + 1)}
        busy={restarting}
        onContinue={onResumeContinue}
        onRestart={onResumeRestart}
      />
    );
  }
  // Still finding out where this child got to in the week.
  if (!startReady) {
    return <LessonLoading />;
  }

  const def = content.screens[screen];
  const stars = (wrongCounts[screen] ?? 0) === 0 ? 3 : (wrongCounts[screen] ?? 0) <= 1 ? 2 : 1;

  const renderScreen = (): React.ReactNode => {
    if (!def) return null;

    switch (def.type) {
      case "video": {
        // When a real file is wired up (`videoSrc`), play it. Weeks whose
        // video isn't filmed yet fall back to the decorative play button
        // that simply advances to the next screen.
        // PILOT FEEDBACK (global): the outro video (the one right after
        // the boss) hands over to the BADGE SCENE, not straight to the
        // debrief — boss -> video -> badge -> debrief.
        const finishVideo = () => {
          if (content.screens[screen - 1]?.type === "bossBattle" && bossWon) {
            setShowBadgeScene(true);
          } else {
            navigate(screen + 1);
          }
        };
        if (def.videoSrc) {
          return (
            <VideoScreen
              caption={def.videoPlaceholder}
              videoSrc={def.videoSrc}
              onSkip={finishVideo}
            />
          );
        }
        return (
          <FullScene bg="linear-gradient(180deg, #0a0a1a 0%, #1a1033 100%)">
            <Card>
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    position: "relative",
                    borderRadius: 20,
                    overflow: "hidden",
                    border: "2px solid rgba(59,130,246,0.4)",
                    aspectRatio: "16 / 9",
                    background: "radial-gradient(ellipse at center, rgba(139,92,246,0.2), rgba(10,14,26,0.9))",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 22,
                  }}
                >
                  <button
                    type="button"
                    onClick={finishVideo}
                    aria-label="Play"
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
                      border: "none",
                      cursor: "pointer",
                      fontSize: 42,
                      color: "#fff",
                      boxShadow: "0 0 36px rgba(59,130,246,0.6)",
                    }}
                  >
                    ▶
                  </button>
                </div>
                <OrangeButton onClick={finishVideo}>Skip video →</OrangeButton>
              </div>
            </Card>
          </FullScene>
        );
      }

      case "weekIntro":
        return (
          <FullScene>
            <WeekIntroScene
              title={def.title}
              tagline={def.tagline}
              audioSrc={def.audioSrc}
              accent={def.accent}
              points={def.points}
              commanderName={def.commanderName}
              weekNumber={content.weekNumber}
              onBegin={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "signature": {
        // A week's bespoke signature mini-game (registry-keyed by `mechanic`),
        // preceded by a spoken "here's what to do" intro when the screen has
        // narration (same Sarah read-aloud + Listen-first gate as exercises).
        if (!SIGNATURES[def.mechanic]) return null;
        return (
          <FullScene>
            <SignaturePlay
              mechanic={def.mechanic}
              title={def.title}
              narration={def.narration}
              winNarration={def.winNarration}
              guide={def.guide}
              onComplete={() => navigate(screen + 1)}
            />
          </FullScene>
        );
      }

      case "alert":
        return (
          <FullScene>
            <WelcomeScene
              photoSrc={def.photoSrc}
              title={def.title}
              badge={def.badge}
              caption={def.caption}
              photoCaption={def.photoCaption}
              ctaLabel={def.ctaLabel}
              narration={def.narration}
              onContinue={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "mission":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0e2a 0%, #1a1033 100%)">
            <MissionBriefCase
              objectives={def.objectives}
              onAccept={() => navigate(screen + 1)}
              week={content.weekNumber}
            />
          </FullScene>
        );

      case "threat":
        return (
          <FullScene bg="linear-gradient(180deg, #0e0a24 0%, #060a1c 100%)">
            <RaccoonThreatScene
              raccoonLine={def.raccoonLine}
              title={def.title}
              narration={def.narration}
              onNext={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "info":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1020 0%, #060a1c 100%)">
            <InfoScene
              title={def.title}
              content={def.content}
              bullets={def.bullets}
              bulletIcons={def.bulletIcons}
              emblem={def.emblem}
              conceptNumber={def.conceptNumber}
              conceptTotal={def.conceptTotal}
              narration={def.narration}
              onNext={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "recap":
        return (
          <FullScene bg="linear-gradient(180deg, #07140f 0%, #060a1c 100%)">
            <ConceptRecap
              concept={def.concept}
              total={def.total}
              learned={def.learned}
              next={def.next}
              emblem={def.emblem}
              narration={def.narration}
              onContinue={() => navigate(screen + 1)}
            />
          </FullScene>
        );


      case "cyberScanner":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <CyberScanner
              passwords={def.items}
              labels={def.labels}
              introNarration={def.narration}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
            />
          </FullScene>
        );

      case "protectTheData":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <ProtectTheData
              items={def.items}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
            />
          </FullScene>
        );

      case "passwordLab":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <PasswordLab
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
            />
          </FullScene>
        );

      case "crackTheCode":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0a2a 0%, #1a1033 100%)">
            <CrackTheCode
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
            />
          </FullScene>
        );

      case "conveyorBelt":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <ConveyorBelt
              items={def.items}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
            />
          </FullScene>
        );

      case "weakSorter":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <WeakSorter
              reasons={def.reasons}
              items={def.items}
              hints={def.hints}
              introNarration={def.narration}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
            />
          </FullScene>
        );

      case "quickCheck":
        return (
          <FullScene bg="linear-gradient(180deg, #060a1c 0%, #131a3e 100%)">
            <QuickCheck
              mode={def.mode}
              prompt={def.prompt}
              choices={def.choices}
              raccoonLine={def.raccoonLine}
              praise={def.praise}
              nudge={def.nudge}
              speedMs={def.speedMs}
              teachNarration={def.teachNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(15)}
              onWrong={() => addWrong(screen)}
            />
          </FullScene>
        );

      case "passwordHospital":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #122318 100%)">
            <PasswordHospital
              reasons={def.reasons}
              patients={def.patients}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                // Persist per-patient diagnosis + healed events.
                // questionKey is "hospital-{patientId}-{diagnosis|healed}";
                // the working password text is never sent.
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "popupPanic":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a0f2a 100%)">
            <PopupPanic
              popups={def.popups}
              fineIcon={def.fineIcon}
              flagIcon={def.flagIcon}
              cardBadge={def.cardBadge}
              fromFallback={def.fromFallback}
              counterLabel={def.counterLabel}
              skin={def.skin}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              headerLabel={def.headerLabel}
              boardPrompt={def.boardPrompt}
              flagLabel={def.flagLabel}
              fineLabel={def.fineLabel}
              flagToast={def.flagToast}
              fineToast={def.fineToast}
              wrongTitle={def.wrongTitle}
              wrongTip={def.wrongTip}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "threeRandomWords":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1f4d 100%)">
            <ThreeRandomWords
              words={def.words}
              slots={def.slots}
              hints={def.hints}
              introNarration={def.narration}
              completeNarration={def.completeNarration}
              coachLines={def.coachLines}
              threat={def.threat}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                // questionKey embeds the chosen word ids as a suffix
                // ("trw-build@w-tiger+w-mountain+w-cookie"); enough
                // for parent-dashboard aggregation without storing
                // the assembled passphrase text.
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
              }}
            />
          </FullScene>
        );

      case "accountRescue":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1f4d 100%)">
            <AccountRescue
              skin={def.skin}
              tileLayout={def.tileLayout}
              duplicateToast={def.duplicateToast}
              countLabel={def.countLabel}
              sharedPassword={def.sharedPassword}
              leakedAccountId={def.leakedAccountId}
              accounts={def.accounts}
              passwordBank={def.passwordBank}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              headerLabel={def.headerLabel}
              storyLine={def.storyLine}
              needsLabel={def.needsLabel}
              bankPrompt={def.bankPrompt}
              bankIdle={def.bankIdle}
              finishLabel={def.finishLabel}
              finishReadyLabel={def.finishReadyLabel}
              securedLabel={def.securedLabel}
              pickToast={def.pickToast}
              allToast={def.allToast}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              wrongTitle={def.wrongTitle}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "reveal":
        return (
          <FullScene bg="linear-gradient(180deg, #120b06 0%, #1a1033 100%)">
            <RevealBoard
              title={def.title}
              subtitle={def.subtitle}
              items={def.items}
              finale={def.finale}
              boardIcon={def.boardIcon}
              skin={def.skin}
              tapLabel={def.tapLabel}
              stampLabel={def.stampLabel}
              stampIcon={def.stampIcon}
              lockedLine={def.lockedLine}
              progressNoun={def.progressNoun}
              planEyebrow={def.planEyebrow}
              planIcon={def.planIcon}
              counterEyebrow={def.counterEyebrow}
              counterIcon={def.counterIcon}
              revealToast={def.revealToast}
              stepButtonLabel={def.stepButtonLabel}
              counterButtonLabel={def.counterButtonLabel}
              vignetteAriaPrefix={def.vignetteAriaPrefix}
              trailIcon={def.trailIcon}
              completeTitle={def.completeTitle}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onAnswered={(o) => {
                // questionKey is "reveal-{itemId}" — records which cards the
                // child opened; a REVEAL has no wrong answers by design.
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
              }}
            />
          </FullScene>
        );

      case "vaultDrop":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0d24 0%, #141b42 100%)">
            <VaultDrop
              items={def.items}
              hints={def.hints}
              skin={def.skin}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              destinationLabels={def.destinationLabels}
              motto={def.motto}
              rightToast={def.rightToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "conveyorSort":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #101a3d 100%)">
            <ConveyorSort
              threat={def.threat}
              categories={def.categories}
              items={def.items}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              machineLabel={def.machineLabel}
              chuteWord={def.chuteWord}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "requestInspector":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #16102e 100%)">
            <RequestInspector
              requests={def.requests}
              hints={def.hints}
              badgeLabel={def.badgeLabel}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              fairLabel={def.fairLabel}
              nosyLabel={def.nosyLabel}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "profileInspector":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #0e1c3a 100%)">
            <ProfileInspector
              profiles={def.profiles}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              realLabel={def.realLabel}
              fakeLabel={def.fakeLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "clueStamper":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #0e1c3a 100%)">
            <ClueStamper
              skin={def.skin}
              rowLabels={def.rowLabels}
              rowIcons={def.rowIcons}
              cases={def.cases}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              stampLabel={def.stampLabel}
              closeLabel={def.closeLabel}
              boardPrompt={def.boardPrompt}
              caughtLabel={def.caughtLabel}
              realSeal={def.realSeal}
              fakeSeal={def.fakeSeal}
              realToast={def.realToast}
              fakeToast={def.fakeToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "stringsAttached":
        return (
          <FullScene bg="linear-gradient(180deg, #1c0418 0%, #33082b 100%)">
            <StringsAttached
              skin={def.skin}
              offers={def.offers}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              tokenLabels={def.tokenLabels}
              scamToast={def.scamToast}
              fairToast={def.fairToast}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "believeOMeter":
        return (
          <FullScene bg="linear-gradient(180deg, #1c0418 0%, #33082b 100%)">
            <BelieveOMeter
              skin={def.skin}
              offers={def.offers}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              stopLabels={def.stopLabels}
              lockLabel={def.lockLabel}
              itemLabel={def.itemLabel}
              fromLabel={def.fromLabel}
              doneLabel={def.doneLabel}
              dialNote={def.dialNote}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "nameTagCheck":
        return (
          <FullScene bg="linear-gradient(180deg, #1c0418 0%, #33082b 100%)">
            <NameTagCheck
              cases={def.cases}
              hints={def.hints}
              skin={def.skin}
              pieceLabels={def.pieceLabels}
              realLabel={def.realLabel}
              checkLabel={def.checkLabel}
              itemLabel={def.itemLabel}
              boardPrompt={def.boardPrompt}
              doneLabel={def.doneLabel}
              caughtLabel={def.caughtLabel}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              stampLabel={def.stampLabel}
              closeLabel={def.closeLabel}
              realSeal={def.realSeal}
              fakeSeal={def.fakeSeal}
              realToast={def.realToast}
              fakeToast={def.fakeToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "replyCards":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #131033 100%)">
            <ReplyCards
              rounds={def.rounds}
              skin={def.skin}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              pickLabel={def.pickLabel}
              roundNoun={def.roundNoun}
              correctToast={def.correctToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              scoreNoun={def.scoreNoun}
              deviceLabel={def.deviceLabel}
              situationLabel={def.situationLabel}
              airLabel={def.airLabel}
              threat={def.threat}
              completeNarration={def.completeNarration}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "clueBoard":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0704 0%, #1d1408 100%)">
            <ClueBoard
              threat={def.threat}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              photoTitle={def.photoTitle}
              photoIcon={def.photoIcon}
              clues={def.clues}
              verdict={def.verdict}
              stampText={def.stampText}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "teamPoster":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1030 0%, #2a1c40 100%)">
            <TeamPoster
              tiles={def.tiles}
              skin={def.skin}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              posterTitle={def.posterTitle}
              trayPrompt={def.trayPrompt}
              placedToast={def.placedToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              countLabel={def.countLabel}
              speakNotes={def.speakNotes}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "chatFixer":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0618 0%, #1c0c34 100%)">
            <ChatFixer
              messages={def.messages}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              chatTitle={def.chatTitle}
              sendLabel={def.sendLabel}
              tileHint={def.tileHint}
              cleanToast={def.cleanToast}
              fixedToast={def.fixedToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "lobbyDoors":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0618 0%, #1c0c34 100%)">
            <LobbyDoors
              waves={def.waves}
              toggleCard={def.toggleCard}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              letInLabel={def.letInLabel}
              denyLabel={def.denyLabel}
              badgeLabel={def.badgeLabel}
              toggleLabel={def.toggleLabel}
              letInToast={def.letInToast}
              denyToast={def.denyToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "guardCount":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0618 0%, #1c0c34 100%)">
            <GuardCount
              skin={def.skin}
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              slotHint={def.slotHint}
              chooseHint={def.chooseHint}
              stayLabel={def.stayLabel}
              installLabel={def.installLabel}
              refuseLabel={def.refuseLabel}
              presentWord={def.presentWord}
              missingWord={def.missingWord}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "powerPanel":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0618 0%, #1c0c34 100%)">
            <PowerPanel
              skin={def.skin}
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              panelTitle={def.panelTitle}
              boardTitle={def.boardTitle}
              stepLabels={def.stepLabels}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "coinCounter":
        return (
          <FullScene bg="linear-gradient(180deg, #1a0a2e 0%, #2d1245 100%)">
            <CoinCounter
              packs={def.packs}
              startBank={def.startBank}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              shopLabel={def.shopLabel}
              tillLabel={def.tillLabel}
              bankLabel={def.bankLabel}
              coinWord={def.coinWord}
              stopLabel={def.stopLabel}
              paidToast={def.paidToast}
              stopToast={def.stopToast}
              fullNote={def.fullNote}
              shortNote={def.shortNote}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "oddsJar":
        return (
          <FullScene bg="linear-gradient(180deg, #1a0a2e 0%, #2d1245 100%)">
            <OddsJar
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              openLabel={def.openLabel}
              spentLabel={def.spentLabel}
              costPerOpen={def.costPerOpen}
              coinWord={def.coinWord}
              marbleTotal={def.marbleTotal}
              jarNote={def.jarNote}
              trueToast={def.trueToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "flipTheBox":
        // Week 9's signature as a concept game: tap-only, Learn-Loop wired,
        // boxes and copy from the week file (see types.ts).
        return (
          <FullScene bg="linear-gradient(180deg, #081222 0%, #12213d 100%)">
            <FlipTheBox
              boxes={def.boxes}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              faceLabels={def.faceLabels}
              installLabel={def.installLabel}
              binLabel={def.binLabel}
              installToast={def.installToast}
              binToast={def.binToast}
              wrongTitle={def.wrongTitle}
              wrongStamp={def.wrongStamp}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              turnPrompt={def.turnPrompt}
              decidePrompt={def.decidePrompt}
              narration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "testDrive":
        return (
          <FullScene bg="linear-gradient(180deg, #081222 0%, #12213d 100%)">
            <TestDrive
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              freeTag={def.freeTag}
              playLabel={def.playLabel}
              flipLabel={def.flipLabel}
              realPriceLabel={def.realPriceLabel}
              metersTitle={def.metersTitle}
              meterLabels={def.meterLabels}
              priceLabels={def.priceLabels}
              rightToast={def.rightToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "fourEyes":
        return (
          <FullScene bg="linear-gradient(180deg, #081222 0%, #12213d 100%)">
            <FourEyes
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              yourEyesLabel={def.yourEyesLabel}
              grownUpEyesLabel={def.grownUpEyesLabel}
              callLabel={def.callLabel}
              installLabel={def.installLabel}
              skipLabel={def.skipLabel}
              getLabel={def.getLabel}
              fishyChip={def.fishyChip}
              fineChip={def.fineChip}
              installToast={def.installToast}
              skipToast={def.skipToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 11 (The Lighthouse): a warm rescue station on a dark coast.
      case "calmConsole":
        return (
          <FullScene bg="linear-gradient(180deg, #071019 0%, #0e2030 100%)">
            <CalmDownConsole
              stones={def.stones}
              breathsPerStone={def.breathsPerStone}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              inLabel={def.inLabel}
              outLabel={def.outLabel}
              stonesLabel={def.stonesLabel}
              truthLine={def.truthLine}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
              }}
            />
          </FullScene>
        );

      case "radioRoll":
        return (
          <FullScene bg="linear-gradient(180deg, #071019 0%, #0e2030 100%)">
            <RadioRoll
              channels={def.channels}
              teamSize={def.teamSize}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              dialLabel={def.dialLabel}
              callLabel={def.callLabel}
              teamLabel={def.teamLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "drillRun":
        return (
          <FullScene bg="linear-gradient(180deg, #071019 0%, #0e2030 100%)">
            <DrillRun
              steps={def.steps}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              railLabel={def.railLabel}
              situationLabel={def.situationLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 12 (The Snowfield): fresh snow under a low sun, every print showing.
      case "trackBack":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1826 0%, #16334a 100%)">
            <TrackBack
              prints={def.prints}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              trailLabel={def.trailLabel}
              saysLabel={def.saysLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "futureMirror":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1826 0%, #16334a 100%)">
            <FutureMirror
              posts={def.posts}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              mirrorLabel={def.mirrorLabel}
              proudLabel={def.proudLabel}
              rubLabel={def.rubLabel}
              viewerPrefix={def.viewerPrefix}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "trailPlanner":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1826 0%, #16334a 100%)">
            <TrailPlanner
              stops={def.stops}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              trailLabel={def.trailLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 13 (The Power Station): a warm plant where a hero's charge is made.
      case "dayJug":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1522 0%, #1b2f47 100%)">
            <DayJug
              pours={def.pours}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              jugLabel={def.jugLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "setTheDial":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1522 0%, #1b2f47 100%)">
            <SetTheDial
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              deskLabel={def.deskLabel}
              howLongLabel={def.howLongLabel}
              whatAfterLabel={def.whatAfterLabel}
              whoKnowsLabel={def.whoKnowsLabel}
              agreeLabel={def.agreeLabel}
              chrome={def.chrome}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "nightFall":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1020 0%, #16203a 100%)">
            <NightFall
              things={def.things}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              roomLabel={def.roomLabel}
              outLabel={def.outLabel}
              stayLabel={def.stayLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 14 (The Listening House): a warm lamp-lit home where the gadgets
      // are helpers to know about, never monsters to fear.
      case "speakerDiary":
        return (
          <FullScene bg="linear-gradient(180deg, #1a1208 0%, #2e2013 100%)">
            <SpeakerDiary
              entries={def.entries}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              diaryLabel={def.diaryLabel}
              wroteLabel={def.wroteLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "lensCheck":
        return (
          <FullScene bg="linear-gradient(180deg, #1a1208 0%, #2e2013 100%)">
            <LensCheck
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              beforeLabel={def.beforeLabel}
              afterLabel={def.afterLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 16 (The Doorway Maze): a stone corridor where every link is a door.
      case "stickerPeel":
        return (
          <FullScene bg="linear-gradient(180deg, #0c0a14 0%, #1e1a2e 100%)">
            <StickerPeel
              spots={def.spots}
              boardLabel={def.boardLabel}
              peelLabel={def.peelLabel}
              stuckLabel={def.stuckLabel}
              liftedLabel={def.liftedLabel}
              askPrompt={def.askPrompt}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "glassCheck":
        return (
          <FullScene bg="linear-gradient(180deg, #0c0a14 0%, #1e1a2e 100%)">
            <GlassCheck
              doors={def.doors}
              clearLabel={def.clearLabel}
              frostedLabel={def.frostedLabel}
              walkLabel={def.walkLabel}
              stopLabel={def.stopLabel}
              grownUpLabel={def.grownUpLabel}
              askPrompt={def.askPrompt}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 17 (The Profile Shield): the Raccoon's Hall of Mirrors.
      case "ropeLine":
        return (
          <FullScene bg="linear-gradient(180deg, #100c22 0%, #221c46 100%)">
            <RopeLine
              rooms={def.rooms}
              ropeLabel={def.ropeLabel}
              insideLabel={def.insideLabel}
              shelfLabel={def.shelfLabel}
              askPrompt={def.askPrompt}
              counterLabel={def.counterLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "frostMirror":
        return (
          <FullScene bg="linear-gradient(180deg, #100c22 0%, #221c46 100%)">
            <FrostMirror
              panes={def.panes}
              mirrorLabel={def.mirrorLabel}
              frostLabel={def.frostLabel}
              clearLabel={def.clearLabel}
              askPrompt={def.askPrompt}
              liftPrompt={def.liftPrompt}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "draftScrub":
        return (
          <FullScene bg="linear-gradient(180deg, #100c22 0%, #221c46 100%)">
            <DraftScrub
              lines={def.lines}
              draftLabel={def.draftLabel}
              keepLabel={def.keepLabel}
              swapLabel={def.swapLabel}
              askPrompt={def.askPrompt}
              postedByLabel={def.postedByLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "friendPanner":
        return (
          <FullScene bg="linear-gradient(180deg, #100c22 0%, #221c46 100%)">
            <FriendPanner
              scoops={def.scoops}
              followerCount={def.followerCount}
              followersLabel={def.followersLabel}
              friendsLabel={def.friendsLabel}
              panLabel={def.panLabel}
              tipLabel={def.tipLabel}
              emptyTipLabel={def.emptyTipLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 18 (Lock Before You Leave): the family tablet on the bench.
      case "logOutFlick":
        return (
          <FullScene bg="linear-gradient(180deg, #161022 0%, #2a2140 100%)">
            <LogOutFlick
              cards={def.cards}
              tabletLabel={def.tabletLabel}
              lockLabel={def.lockLabel}
              lockedLabel={def.lockedLabel}
              openCountLabel={def.openCountLabel}
              greenLabel={def.greenLabel}
              amberLabel={def.amberLabel}
              redLabel={def.redLabel}
              lockWhy={def.lockWhy}
              earlyLockExplanation={def.earlyLockExplanation}
              goblinLine={def.goblinLine}
              lookBackWhy={def.lookBackWhy}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "whoseIsIt":
        return (
          <FullScene bg="linear-gradient(180deg, #161022 0%, #2a2140 100%)">
            <WhoseIsIt
              things={def.things}
              owners={def.owners}
              shelfLabel={def.shelfLabel}
              askPrompt={def.askPrompt}
              tagsLabel={def.tagsLabel}
              counterLabel={def.counterLabel}
              mineLabel={def.mineLabel}
              theirsLabel={def.theirsLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 19 (Family Firewall): the hearth, and the expert in the house.
      case "explainIt":
        return (
          <FullScene bg="linear-gradient(180deg, #1d1109 0%, #3a2417 100%)">
            <ExplainIt
              questions={def.questions}
              askerLabel={def.askerLabel}
              askPrompt={def.askPrompt}
              answersLabel={def.answersLabel}
              counterLabel={def.counterLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "speakUp":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1620 0%, #1d2a3d 100%)">
            <SpeakUp
              scenes={def.scenes}
              frozenLabel={def.frozenLabel}
              askPrompt={def.askPrompt}
              linesLabel={def.linesLabel}
              counterLabel={def.counterLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "hearthLoom":
        return (
          <FullScene bg="linear-gradient(180deg, #1d1109 0%, #3a2417 100%)">
            <HearthLoom
              rules={def.rules}
              quiltLabel={def.quiltLabel}
              weaveLabel={def.weaveLabel}
              unpickLabel={def.unpickLabel}
              askPrompt={def.askPrompt}
              counterLabel={def.counterLabel}
              proposedLabel={def.proposedLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 20 (Graduation): the encore, as the final review.
      case "encoreOfTwenty":
        return (
          <FullScene bg="linear-gradient(180deg, #14082e 0%, #2a1258 55%, #3a2417 100%)">
            <EncoreOfTwenty
              narration={def.narration}
              completeNarration={def.completeNarration}
              threat={def.threat}
              onComplete={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "keyholeCheck":
        return (
          <FullScene bg="linear-gradient(180deg, #0c0a14 0%, #1e1a2e 100%)">
            <KeyholeCheck
              keyring={def.keyring}
              doors={def.doors}
              ringLabel={def.ringLabel}
              openLabel={def.openLabel}
              chainLabel={def.chainLabel}
              askPrompt={def.askPrompt}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      // Week 10 (The Burrow): a dark mossy hole with daylight somewhere above.
      case "climbOut":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1408 0%, #1d2a12 100%)">
            <GreatClimbOut
              rungs={def.rungs}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              surfaceLabel={def.surfaceLabel}
              bannerLine={def.bannerLine}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "whoKnows":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1408 0%, #1d2a12 100%)">
            <WhoKnows
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              claimLabel={def.claimLabel}
              askPrompt={def.askPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "commentPond":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1408 0%, #1d2a12 100%)">
            <CommentPond
              comments={def.comments}
              wants={def.wants}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              trayLabel={def.trayLabel}
              pondLabel={def.pondLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "pausePower":
        return (
          <FullScene bg="linear-gradient(180deg, #0d1408 0%, #1d2a12 100%)">
            <PausePower
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              holdLabel={def.holdLabel}
              pausedLabel={def.pausedLabel}
              nextPrompt={def.nextPrompt}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "undoTest":
        return (
          <FullScene bg="linear-gradient(180deg, #1a0d05 0%, #2e1808 100%)">
            <UndoTest
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              shareLabel={def.shareLabel}
              deleteLabel={def.deleteLabel}
              goneChip={def.goneChip}
              theirCopyChip={def.theirCopyChip}
              youLabel={def.youLabel}
              trueToast={def.trueToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "askRing":
        return (
          <FullScene bg="linear-gradient(180deg, #1a0d05 0%, #2e1808 100%)">
            <AskRing
              rounds={def.rounds}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              postLabel={def.postLabel}
              keepOffLabel={def.keepOffLabel}
              leaveOutLabel={def.leaveOutLabel}
              dontPostLabel={def.dontPostLabel}
              yesChip={def.yesChip}
              noChip={def.noChip}
              leftOutChip={def.leftOutChip}
              postToast={def.postToast}
              keptToast={def.keptToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "developingTray":
        // Week 8's signature as a concept game: tap-only, Learn-Loop wired,
        // copy from the week file (see types.ts).
        return (
          <FullScene bg="linear-gradient(180deg, #1a0d05 0%, #2e1808 100%)">
            <DevelopingTray
              skin={def.skin}
              leakCopy={def.leakCopy}
              developPrompt={def.developPrompt}
              developReadAloud={def.developReadAloud}
              spotPrompt={def.spotPrompt}
              spotReadAloud={def.spotReadAloud}
              decidePrompt={def.decidePrompt}
              decideReadAloud={def.decideReadAloud}
              shareLabel={def.shareLabel}
              keepLabel={def.keepLabel}
              why={def.why}
              teach={def.teach}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              narration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "truePriceLever":
        // Week 7's signature as a concept game: Learn-Loop wired, content
        // from the week file (see types.ts).
        return (
          <FullScene bg="linear-gradient(180deg, #1a0a2e 0%, #2d1245 100%)">
            <TruePriceLever
              deals={def.deals}
              startCoins={def.startCoins}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              shopLabel={def.shopLabel}
              leverHint={def.leverHint}
              buyLabel={def.buyLabel}
              walkLabel={def.walkLabel}
              fakeStamp={def.fakeStamp}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              narration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({ screenIndex: screen, questionKey: o.questionKey, selectedIndex: o.selectedIndex, correctIndex: o.correctIndex, wasCorrect: o.wasCorrect });
                if (!o.wasCorrect) progress.reportWrong(screen, o.questionKey);
              }}
            />
          </FullScene>
        );

      case "dontFeedTheFire":
        // Week 5's signature as a concept game: Learn-Loop wired, content
        // from the week file (see types.ts).
        return (
          <FullScene bg="linear-gradient(180deg, #1c0f06 0%, #2a1a0c 100%)">
            <DontFeedTheFire
              skin={def.skin}
              friendName={def.friendName}
              friendSupportLine={def.friendSupportLine}
              sparks={def.sparks}
              friendRound={def.friendRound}
              teachSpark={def.teachSpark}
              teachFriend={def.teachFriend}
              teachStoneOnFriend={def.teachStoneOnFriend}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              narration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => {
                awardXp(25);
                navigate(screen + 1);
              }}
            />
          </FullScene>
        );

      case "snowballChase":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1030 0%, #1c2b52 100%)">
            <SnowballChase
              skin={def.skin}
              edgeLabel={def.edgeLabel}
              noReturnLabel={def.noReturnLabel}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              startCard={def.startCard}
              ballIcon={def.ballIcon}
              sweptLabel={def.sweptLabel}
              rolledLabel={def.rolledLabel}
              captions={def.captions}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(5)}
            />
          </FullScene>
        );

      case "trailStamper":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1030 0%, #1c2b52 100%)">
            <TrailStamper
              threat={def.threat}
              spots={def.spots}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              meterLabel={def.meterLabel}
              stampToast={def.stampToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "signBingo":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1030 0%, #16294e 100%)">
            <SignBingo
              signs={def.signs}
              threat={def.threat}
              rounds={def.rounds}
              skin={def.skin}
              roundPrompt={def.roundPrompt}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              cardTitle={def.cardTitle}
              stampToast={def.stampToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "dayBalancer":
        return (
          <FullScene bg="linear-gradient(180deg, #0a1030 0%, #1a2a1e 100%)">
            <DayBalancer
              skin={def.skin}
              keptBlocks={def.keptBlocks}
              swaps={def.swaps}
              threat={def.threat}
              completeNarration={def.completeNarration}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              meterLabel={def.meterLabel}
              leftLabel={def.leftLabel}
              rightLabel={def.rightLabel}
              swapToast={def.swapToast}
              wrongTitle={def.wrongTitle}
              cosignLine={def.cosignLine}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "plaquePeek":
        return (
          <FullScene bg="linear-gradient(180deg, #0f0a2e 0%, #241547 100%)">
            <PlaquePeek
              doors={def.doors}
              skin={def.skin}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              trailLabel={def.trailLabel}
              stampChipLabel={def.stampChipLabel}
              peekPrompt={def.peekPrompt}
              revealLabel={def.revealLabel}
              cardNoun={def.cardNoun}
              matchLabel={def.matchLabel}
              sneakyLabel={def.sneakyLabel}
              matchToast={def.matchToast}
              sneakyToast={def.sneakyToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "growthRings":
        return (
          <FullScene bg="linear-gradient(180deg, #140b2e 0%, #1e1440 100%)">
            <GrowthRings
              skin={def.skin}
              ringNoun={def.ringNoun}
              placeholder={def.placeholder}
              completeStat={def.completeStat}
              rings={def.rings}
              threat={def.threat}
              completeNarration={def.completeNarration}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              centerLabel={def.centerLabel}
              revealToast={def.revealToast}
              finale={def.finale}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onAnswered={(o) => {
                // questionKey is "ring-{ringId}" — records the grow order;
                // a REVEAL has no wrong answers by design.
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
              }}
            />
          </FullScene>
        );

      case "passcodeForge":
        return (
          <FullScene bg="linear-gradient(180deg, #1c0f06 0%, #33200d 100%)">
            <PasscodeForge
              skin={def.skin}
              promptIcon={def.promptIcon}
              rounds={def.rounds}
              threat={def.threat}
              completeNarration={def.completeNarration}
              meterCountLabel={def.meterCountLabel}
              meterDoneLabel={def.meterDoneLabel}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              meterLabel={def.meterLabel}
              strikeToast={def.strikeToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "chatSimulator":
        return (
          <FullScene bg="linear-gradient(180deg, #05070f 0%, #101a3d 100%)">
            <div style={{ padding: "18px 12px 28px", position: "relative" }}>
              <ChatSimulator
                chatTitle={def.chatTitle}
                scenario={def.scenario}
                messages={def.messages}
                choices={def.choices}
                introTitle={def.introTitle}
                introSubtitle={def.introSubtitle}
                introIcon={def.introIcon}
                speakMessages={def.speakMessages}
                introNarration={def.narration}
                threat={def.threat}
                completeNarration={def.completeNarration}
                onComplete={(score, total) => {
                  awardXp(Math.max(10, Math.round((score / Math.max(1, total)) * 25)));
                  navigate(screen + 1);
                }}
              />
            </div>
          </FullScene>
        );

      case "settingsSwitch":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #0e1c3a 100%)">
            <SettingsSwitch
              panelTitle={def.panelTitle}
              skin={def.skin}
              panelIcon={def.panelIcon}
              securedLabel={def.securedLabel}
              flipToast={def.flipToast}
              wrongTitle={def.wrongTitle}
              askPrompt={def.askPrompt}
              guidedPrompt={def.guidedPrompt}
              awakeLabel={def.awakeLabel}
              settledLabel={def.settledLabel}
              fineLabel={def.fineLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              threat={def.threat}
              completeNarration={def.completeNarration}
              rows={def.rows}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "buttonHunt":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #10322a 100%)">
            <ButtonHunt
              menuTitle={def.menuTitle}
              scenario={def.scenario}
              buttons={def.buttons}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "stepOrder":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #0a3a4d 100%)">
            <StepOrder
              steps={def.steps}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              skin={def.skin}
              pathLabel={def.pathLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              speakSteps={def.speakSteps}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "usernameBuilder":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0a2a 0%, #14103a 100%)">
            <UsernameBuilder
              slots={def.slots}
              parts={def.parts}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                // questionKey is "forge-{slotId}@{partId}" — records safe
                // picks AND leak-trap taps for the parent dashboard.
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "chooseYourPath":
        // presentation: "device" mounts the Pause Button skin (Week 2's
        // in-app moments) instead of Week 1's adventure-doors component.
        if (def.presentation === "device") {
          return (
            <FullScene bg="linear-gradient(180deg, #0a0a2a 0%, #12163a 100%)">
              <PauseDecide
                scenarios={def.scenarios}
                introTitle={def.introTitle}
                introSubtitle={def.introSubtitle}
                introIcon={def.introIcon}
                introNarration={def.narration}
                threat={def.threat}
                speakScenarios={def.speakScenarios}
                completeNarration={def.completeNarration}
                onComplete={() => navigate(screen + 1)}
                onCorrect={() => awardXp(25)}
                onWrong={() => addWrong(screen)}
              />
            </FullScene>
          );
        }
        return (
          <FullScene bg="linear-gradient(180deg, #0a0a2a 0%, #1a1033 100%)">
            <ChooseYourPath
              threat={def.threat}
              scenarios={def.scenarios}
              introNarration={def.narration}
              promptNarration={def.promptNarration}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
            />
          </FullScene>
        );

      case "memoryMatch":
        return (
          <FullScene bg="linear-gradient(180deg, #0a0a2a 0%, #1a1033 100%)">
            <MemoryMatch
              pairs={def.pairs}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introWelcome={def.introWelcome}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
            />
          </FullScene>
        );

      case "firewallBuilder":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <FirewallBuilder
              skin={def.skin}
              bricks={def.bricks}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              wallLabel={def.wallLabel}
              binLabel={def.binLabel}
              layToast={def.layToast}
              binToast={def.binToast}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(20)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "spamBlaster":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <SpamBlaster
              emails={def.emails}
              introTitle={def.introTitle}
              introDescription={def.introDescription}
              headline={def.headline}
              missLabel={def.missLabel}
              introIcon={def.introIcon}
              hints={def.hints}
              introNarration={def.narration}
              threat={def.threat}
              completeNarration={def.completeNarration}
              copy={def.copy}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
            />
          </FullScene>
        );

      case "hookSort":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #06355c 100%)">
            <HookSort
              items={def.items}
              skin={def.skin}
              askPrompt={def.askPrompt}
              cutBinLabel={def.cutBinLabel}
              reelBinLabel={def.reelBinLabel}
              progressNoun={def.progressNoun}
              threat={def.threat}
              completeNarration={def.completeNarration}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              reelLabel={def.reelLabel}
              cutLabel={def.cutLabel}
              reelToast={def.reelToast}
              cutToast={def.cutToast}
              wrongScamTitle={def.wrongScamTitle}
              wrongRealTitle={def.wrongRealTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "senderLineup":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #16103a 100%)">
            <SenderLineup
              threat={def.threat}
              rounds={def.rounds}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              correctToast={def.correctToast}
              stampLabel={def.stampLabel}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "cyberMaze":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <CyberMaze
              skin={def.skin}
              questions={def.questions}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              gateLabel={def.gateLabel}
              gatesLabel={def.gatesLabel}
              tokensLabel={def.tokensLabel}
              movePrompt={def.movePrompt}
              gateToast={def.gateToast}
              wrongTitle={def.wrongTitle}
              wrongTip={def.wrongTip}
              pickPrompt={def.pickPrompt}
              replyPrompt={def.replyPrompt}
              gatesDoneLabel={def.gatesDoneLabel}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              hints={def.hints}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(25)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: `maze-${o.questionIndex}`,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, `maze-${o.questionIndex}`);
                }
              }}
            />
          </FullScene>
        );

      case "passwordVault":
        return (
          <FullScene bg="radial-gradient(ellipse at center, #1a1f4d 0%, #0a0e25 50%, #050714 100%)">
            <PasswordVault
              locks={def.locks}
              guidance={def.guidance}
              skin={def.skin}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              masterTitle={def.masterTitle}
              claimLabel={def.claimLabel}
              hotspotNoun={def.hotspotNoun}
              introNarration={def.narration}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(30)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "phishInspector":
        return (
          <FullScene bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
            <PhishInspector
              emails={def.emails}
              skin={def.skin}
              signCaption={def.signCaption}
              plateCaption={def.plateCaption}
              counterLabel={def.counterLabel}
              hints={def.hints}
              introTitle={def.introTitle}
              introSubtitle={def.introSubtitle}
              introIcon={def.introIcon}
              introNarration={def.narration}
              zoneLabels={def.zoneLabels}
              zoneQuestions={def.zoneQuestions}
              headerLabel={def.headerLabel}
              zapLabel={def.zapLabel}
              safeLabel={def.safeLabel}
              zapToast={def.zapToast}
              safeToast={def.safeToast}
              wrongTitle={def.wrongTitle}
              completeTitle={def.completeTitle}
              completeLine={def.completeLine}
              coachLines={def.coachLines}
              threat={def.threat}
              completeNarration={def.completeNarration}
              onComplete={() => navigate(screen + 1)}
              onCorrect={() => awardXp(30)}
              onWrong={() => addWrong(screen)}
              onHintReached={(tier) => progress.reportHint(screen, tier)}
              onAnswered={(o) => {
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: o.questionKey,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, o.questionKey);
                }
              }}
            />
          </FullScene>
        );

      case "missionDebrief":
        return (
          <FullScene bg={closingGround(weekTheme, "#1a1f4d")}>
            <MissionDebrief
              title={def.title}
              subtitle={def.subtitle}
              concepts={def.concepts}
              narration={def.narration}
              onComplete={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "stickerUnlock":
        return (
          <FullScene bg={closingGround(weekTheme, "#1f1240")}>
            <StickerUnlock
              title={def.title}
              stickers={def.stickers}
              onComplete={() => navigate(screen + 1)}
            />
          </FullScene>
        );

      case "bossBattle":
        if (bossDone && bossWon) {
          // Straight to the outro video (feedback): this used to render
          // the full badge scene for the 450ms navigate gap after the
          // win — a one-second "mission complete" flash (with a double
          // victory sting) before the video. Hold the same quiet frame
          // as the pre-boss beat instead; the badge scene arrives once,
          // AFTER the video, via the showBadgeScene overlay.
          return (
            <FullScene bg="#05060f" glow="radial-gradient(circle, transparent, transparent)">
              <span aria-hidden />
            </FullScene>
          );
        }
        if (bossDone && !bossWon) {
          // Empowering, not punishing: the child sees they didn't win THIS
          // time, is warmly encouraged to retry, and is never hard-blocked
          // (a quiet "Keep going" prevents a struggling kid from being stuck).
          return (
            <FullScene
              bg="linear-gradient(180deg, #1a0a14 0%, #0a0a1a 100%)"
              glow="radial-gradient(circle, rgba(124,92,255,0.25), transparent)"
            >
              <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                <Card>
                  <div style={{ textAlign: "center" }}>
                    <div style={{ margin: "0 auto 10px" }}>
                      <PixIcon emoji="🦝" size={72} />
                    </div>
                    <h2
                      style={{
                        fontSize: 28,
                        fontWeight: 900,
                        margin: "0 0 8px",
                        background: "linear-gradient(135deg, #7df0ff, #a78bfa)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      So close, Cyber Hero!
                    </h2>
                    <p
                      style={{
                        color: "#cbd5e1",
                        fontSize: 15,
                        lineHeight: 1.5,
                        margin: "0 0 22px",
                        maxWidth: 420,
                        marginInline: "auto",
                      }}
                    >
                      The Hacker Raccoon is a tricky one, but you&apos;ve got
                      this. Want another go?
                    </p>
                    <OrangeButton
                      onClick={() => {
                        setBossDone(false);
                        setBossWon(false);
                        setShowBoss(true);
                      }}
                    >
                      Try Again →
                    </OrangeButton>
                    <div style={{ marginTop: 14 }}>
                      <button
                        type="button"
                        onClick={() => navigate(screen + 1)}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "#94a3b8",
                          fontSize: 13,
                          cursor: "pointer",
                          textDecoration: "underline",
                          fontFamily: "inherit",
                        }}
                      >
                        Keep going →
                      </button>
                    </div>
                  </div>
                </Card>
              </motion.div>
            </FullScene>
          );
        }
        // R19 — the old "BOSS BATTLE / FINAL SHOWDOWN" pre-fight frame is removed.
        // The BossBattle intro splash ("Enter the Battle") is now the boss reveal,
        // auto-entered by the effect above. A bare near-black scene shows for the
        // one frame before BossBattle's fixed overlay mounts (same bg, no flash).
        return (
          <FullScene bg="#05060f" glow="radial-gradient(circle, transparent, transparent)">
            <span aria-hidden />
          </FullScene>
        );

      case "completion":
        return (
          <FullScene
            bg="radial-gradient(ellipse at 50% 30%, #2a1a08 0%, #1a1033 50%, #04050d 100%)"
            glow="radial-gradient(circle, rgba(253,224,71,0.4), transparent)"
            // The week's world + motes behind the badge (world weeks only),
            // across the WHOLE stage. It used to sit inside the 720px column
            // below, so it ended in two hard vertical edges either side of the
            // badge (Abdullah, UAT 2026-11-22, W15 row 8: "stretch the edges").
            backdrop={<WorldBackdrop intensity={0.4} motes moteCount={14} fade={false} />}
          >
            <div
              style={{
                position: "relative",
                isolation: "isolate",
                width: "100%",
                maxWidth: 720,
                margin: "0 auto",
                padding: "12px 20px 24px",
                color: "#fff7e6",
                fontFamily:
                  "ui-rounded, 'Fredoka', 'Quicksand', system-ui, -apple-system, sans-serif",
                textAlign: "center",
              }}
            >
              {/* Rotating laurels / rays behind the badge */}
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: 10,
                  left: "50%",
                  width: 360,
                  height: 360,
                  transform: "translateX(-50%)",
                  background:
                    "conic-gradient(from 0deg, rgba(253,224,71,0.32) 0deg, transparent 12deg, rgba(253,224,71,0.32) 30deg, transparent 42deg, rgba(253,224,71,0.32) 60deg, transparent 72deg, rgba(253,224,71,0.32) 90deg, transparent 102deg, rgba(253,224,71,0.32) 120deg, transparent 132deg, rgba(253,224,71,0.32) 150deg, transparent 162deg, rgba(253,224,71,0.32) 180deg, transparent 192deg, rgba(253,224,71,0.32) 210deg, transparent 222deg, rgba(253,224,71,0.32) 240deg, transparent 252deg, rgba(253,224,71,0.32) 270deg, transparent 282deg, rgba(253,224,71,0.32) 300deg, transparent 312deg, rgba(253,224,71,0.32) 330deg, transparent 342deg)",
                  filter: "blur(2px)",
                  opacity: 0.5,
                  mixBlendMode: "screen",
                  borderRadius: "50%",
                  animation: comfort.prefersReducedMotion
                    ? undefined
                    : "completionRaysSpin 26s linear infinite",
                  pointerEvents: "none",
                }}
              />
              {/* Badge bloom */}
              <motion.div
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 220, damping: 13 }}
                style={{
                  position: "relative",
                  /* The gold plate exists to give a flat ICON something to sit
                   * on. A week's medal brings its own rim and ribbon, so the
                   * plate just puts a second gold ring around the first and
                   * shrinks the artwork inside it. Where there is a medal, it
                   * stands on its own and gets the room instead. */
                  width: content.badgeArt ? 168 : 140,
                  /* THE BOX GROWS TO FIT THE MEDAL; it does not crop it.
                   *
                   * 27 October 2026, stage 7b: "WEEK 2 COMPLETE" read as
                   * "WEEK __ ETE", week 3's as "WEI ___ TE", and week 7's was
                   * almost entirely gone. Measured in the browser, the medal
                   * rendered 168 wide by 228 TALL inside a box fixed at 168,
                   * overflowing 60px with overflow:visible, straight over the
                   * pill below it.
                   *
                   * The height was already meant to contain it: `height:100%`
                   * on the img plus objectFit:contain. Neither did anything. A
                   * grid item under `place-items:center` is NOT stretched, so
                   * the percentage height resolved to auto, the image sized by
                   * WIDTH and took its own aspect ratio, and contain had no
                   * second dimension left to work against. Every medal is
                   * taller than wide (0.74-0.86), so every week overflowed;
                   * week 1 is the squarest and clipped only the pill's top
                   * edge, which is why the one week anybody checks was the one
                   * that still read.
                   *
                   * Capping the image would have shrunk every medal to fit a
                   * height that was arbitrary anyway. Letting the box take the
                   * medal's own height keeps the artwork exactly as drawn and
                   * puts the pill back underneath it. */
                  height: content.badgeArt ? "auto" : 140,
                  margin: "8px auto 14px",
                  borderRadius: "50%",
                  display: "grid",
                  placeItems: "center",
                  background: content.badgeArt
                    ? "none"
                    : "radial-gradient(circle at 30% 28%, #fff8dc 0%, #fde047 40%, #ff7a59 80%, #b8862a 100%)",
                  border: content.badgeArt ? "none" : "4px solid #fff8dc",
                  boxShadow: content.badgeArt
                    ? "0 0 70px rgba(253, 224, 71, 0.35)"
                    : "0 18px 38px rgba(253, 224, 71, 0.55), inset 0 0 0 5px rgba(255,255,255,0.18), 0 0 60px rgba(253, 224, 71, 0.35)",
                  fontSize: 72,
                }}
              >
                {/* The week's own medal, where the week has one.
                  *
                  * This showed PixIcon(badgeIcon) - the shared 3D padlock -
                  * so week 1's new gold-and-black medal with Adam and Layla
                  * on it never reached the screen that announces it. Owner:
                  * "it doesn't look like it's updated with the new Badge."
                  *
                  * badgeArt is per week and already on disk for all twenty.
                  * The optical nudge only applies to the icon: it exists to
                  * centre a glyph that is not centred in its own box, and a
                  * medal is drawn centred. */}
                {content.badgeArt ? (
                  <img
                    src={content.badgeArt}
                    alt=""
                    /* height:auto, not 100%. A percentage height against the
                       now-auto box is circular and resolves to auto anyway;
                       saying so plainly is what keeps the next reader from
                       "restoring" the 100% that caused the overlap. */
                    style={{ width: "100%", height: "auto", display: "block" }}
                  />
                ) : (
                  <span
                    style={{
                      display: "grid",
                      placeItems: "center",
                      transform: `translate(${BADGE_OPTICAL_NUDGE[content.badgeIcon]?.[0] ?? 0}%, ${BADGE_OPTICAL_NUDGE[content.badgeIcon]?.[1] ?? 0}%)`,
                    }}
                  >
                    <PixIcon emoji={content.badgeIcon} size={84} />
                  </span>
                )}
              </motion.div>
              {/* "Week N badge unlocked" tag */}
              <div
                style={{
                  display: "inline-block",
                  padding: "5px 14px",
                  borderRadius: 999,
                  background: "rgba(253,224,71,0.12)",
                  border: "1px solid rgba(253,224,71,0.45)",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 10,
                  letterSpacing: "0.22em",
                  fontWeight: 800,
                  color: "#fde047",
                  textTransform: "uppercase",
                  marginBottom: 8,
                  textShadow: "0 0 8px rgba(253,224,71,0.45)",
                }}
              >
                Week {content.weekNumber} complete
              </div>
              {/* Headline */}
              <h2
                style={{
                  margin: "0 0 6px",
                  fontSize: "clamp(28px, 5vw, 38px)",
                  fontWeight: 900,
                  /* Gold into the WEEK's accent.
                   *
                   * It used to run gold -> coral -> pink, three colours that
                   * belong to no week in the course, which is part of why
                   * every week ended on an identical screen. Gold leads,
                   * because gold is the reward colour in all twenty weeks and
                   * must never become a week colour; the tail is the week's
                   * own, so the badge name belongs to the world the child has
                   * just spent forty-five minutes in. */
                  background: `linear-gradient(135deg, ${REWARD} 0%, ${REWARD} 38%, ${weekTheme?.accent ?? "#ff7a59"} 100%)`,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  backgroundClip: "text",
                  letterSpacing: "0.02em",
                  textShadow: "0 0 22px rgba(253,224,71,0.45)",
                }}
              >
                {content.badgeName}
              </h2>
              <p
                style={{
                  margin: "0 0 18px",
                  fontSize: 15,
                  color: "#cbd5e1",
                  lineHeight: 1.45,
                }}
              >
                You completed Week {content.weekNumber}. Your badge is on its way to{" "}
                <strong style={{ color: "#fde047" }}>Cyber HQ</strong>.
              </p>
              {/* Stat tile row - XP earned */}
              <div
                style={{
                  display: "inline-flex",
                  gap: 12,
                  marginBottom: 22,
                  padding: "10px 20px",
                  borderRadius: 14,
                  background: "rgba(10, 16, 36, 0.78)",
                  border: "1.5px solid rgba(253,224,71,0.55)",
                  boxShadow: "0 10px 20px rgba(0,0,0,0.45), 0 0 18px rgba(253,224,71,0.18)",
                }}
              >
                <div style={{ textAlign: "left" }}>
                  <div
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      fontSize: 9,
                      letterSpacing: "0.2em",
                      fontWeight: 800,
                      color: "#fde047",
                      textTransform: "uppercase",
                      marginBottom: 2,
                    }}
                  >
                    XP earned
                  </div>
                  <div
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: 22,
                      fontWeight: 900,
                      color: "#fff7e6",
                      lineHeight: 1,
                    }}
                  >
                    +{lessonXp}
                  </div>
                </div>
              </div>
              {/* CTAs. A week with an optional extension ends on a choice of two
                  (go on, or power up what you learnt); every other week keeps
                  its two buttons exactly as they were. */}
              {extensionFor(content.weekNumber) ? (
                <WeekFinishChoice
                  week={content.weekNumber}
                  ext={extensionFor(content.weekNumber)!}
                  accent={weekTheme?.accent}
                />
              ) : (
              <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
                <GameButton
                  variant="secondary"
                  size="lg"
                  icon="🏠"
                  onClick={() => router.push("/cyberhq")}
                >
                  Cyber HQ
                </GameButton>
                <GameButton
                  variant="primary"
                  size="lg"
                  icon="→"
                  onClick={() => router.push(`/lesson/${content.weekNumber + 1}`)}
                >
                  Next Week
                </GameButton>
              </div>
              )}
              <style jsx global>{`
                @keyframes completionRaysSpin {
                  from { transform: translateX(-50%) rotate(0deg); }
                  to   { transform: translateX(-50%) rotate(360deg); }
                }
              `}</style>
            </div>
          </FullScene>
        );

      default:
        return null;
    }
  };

  // Intro cutscene plays once per lesson load
  if (!cutsceneDone) {
    return (
      <StoryCutscene
        slides={content.introCutscene}
        title={`Week ${content.weekNumber}`}
        onComplete={() => setCutsceneDone(true)}
      />
    );
  }

  // Optional per-week visual theme (null for un-themed weeks → default look).
  const weekTheme = WEEK_THEMES[content.weekNumber] ?? null;

  return (
    <LessonThemeContext.Provider value={weekTheme}><LessonWeekContext.Provider value={content?.weekNumber ?? null}>
    <div style={{ position: "relative", minHeight: "100vh", background: weekTheme?.deepBg ?? "#05061a", color: "#e2e8f0" }}>
      {/* 3D arena backdrop */}
      <div
        aria-hidden
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 0,
          pointerEvents: "none",
        }}
      >
        <LessonArena3D
          width={winDim.w}
          height={winDim.h}
          mood={arena3DMood}
          pulseKey={arena3DPulse}
          themePalette={weekTheme?.arena}
        />
      </div>

      <LessonAmbience glows={weekTheme?.ambienceGlows} />

      {/* A save that has not got through yet says so, calmly, and never blocks play. */}
      <SaveNote state={progress.saveState} />

      <LessonHUD
        characterName="ADAM"
        characterImage="/game/characters/adam-idle.png"
        weekNumber={content.weekNumber}
        weekTitle={content.title}
        currentScreen={screen}
        totalScreens={totalScreens}
        xpEarned={lessonXp}
        caseMeta={SHOW_HUD_CASE_CHIP ? deriveCaseMeta(def, screen) : null}
        muted={muted}
        accent={weekTheme?.accent}
        homeSlot={showBoss || showBadgeScene ? undefined : <LessonHomeButton confirm={leavingRestartsScreen(content.screens[screen]?.type, false)} accent={weekTheme?.accent} lifted />}
        report={showBoss || showBadgeScene ? null : { lifted: true, place: () => `Week ${content.weekNumber}, screen ${screen + 1} of ${totalScreens} (${content.screens[screen]?.type ?? "screen"})` }}
      />

      {/* No character guides anywhere near the boss: the bespoke fights
          own the whole screen, so the flanking Adam/Layla cards were only
          ever visible as a brief duo flash while the boss chunk loaded
          (feedback: remove them). */}

      <main
        style={{
          position: "relative",
          zIndex: 1,
          // No max-width here. The per-screen LessonStage background
          // gradient fills the whole viewport edge-to-edge so the
          // Three.js arena doesn't show through as a two-tone strip
          // on wide monitors. The exercise content inside LessonStage
          // still caps at 900px and stays centred, so the playable
          // area is unchanged.
          width: "100%",
          paddingTop: LESSON_HUD_HEIGHT,
          paddingLeft: 0,
          paddingRight: 0,
          // Same constant the stage subtracts in its minHeight, so the two
          // can never drift apart and re-introduce the always-on scroll bar.
          paddingBottom: `max(${LESSON_BOTTOM_PAD}px, env(safe-area-inset-bottom, 0px))`,
        }}
      >
        <ScreenTransition
          transitionKey={screen}
          type={transitionForScreen(def, navDirRef.current)}
          // 500ms was reported as slow three separate times in one week's
          // report (UAT W5 4 "the transition between the Spot the danger cards
          // are slow and laggy", W5 6a "transitions are very slow between
          // multiple cards: increase the speed for all transitions", W5 7d the
          // debrief). A week is 29 screens, so half a second of wipe on every
          // one of them is nearly fifteen seconds of a child waiting.
          //
          // 340ms still reads as a deliberate wipe rather than a cut, and the
          // screen's own entrance animations keep the arrival feeling staged.
          duration={340}
          onTransitionStart={() => playSFX("transition")}
        >
          <ScreenShake trigger={shakeTrigger}>
            <div
              ref={screenRegionRef}
              tabIndex={-1}
              role="region"
              aria-label="Lesson screen"
              style={{ outline: "none" }}
            >
              <ExerciseErrorBoundary
                key={screen}
                onSkip={() => navigate(Math.min(totalScreens - 1, screen + 1))}
              >
                {renderScreen()}
              </ExerciseErrorBoundary>
            </div>
          </ScreenShake>
        </ScreenTransition>
      </main>

      {/* Boss battle fullscreen overlay */}
      {/* The boss covers the top bar, so the way back to the mission map sits
          in the top-right corner over it, clear of the fight, and asks first. */}
      {showBoss && (
        <div style={{ position: "fixed", top: "max(46px, calc(env(safe-area-inset-top, 0px) + 46px))", right: 14, zIndex: 90, display: "flex", alignItems: "center", gap: 8 }}>
          <ReportProblem course="heroes" look="heroes" accent={weekTheme?.accent} place={() => `Week ${content.weekNumber}, boss battle`} />
          <LessonHomeButton confirm={leavingRestartsScreen(undefined, true)} accent={weekTheme?.accent} floating />
        </div>
      )}
      {showBoss && (
        <div style={{ position: "fixed", inset: 0, zIndex: 80 }}>
          {content.bossQuiz ? (
            /* THE STANDARD QUIZ BOSS (the week-ending test, all 20 weeks).
               TOP preference over every bespoke boss; delete this branch for a
               one-line revert. Same outcome/stats shapes and phase ids, so
               persistence, analytics and family dashboards are unchanged. */
            <QuizBoss
              quiz={content.bossQuiz}
              onQuestionAnswered={(o) => {
                const keyWithPhase = o.phaseId ? `${o.key}@${o.phaseId}` : o.key;
                progress.saveQuestion({
                  screenIndex: screen,
                  questionKey: keyWithPhase,
                  selectedIndex: o.selectedIndex,
                  correctIndex: o.correctIndex,
                  wasCorrect: o.wasCorrect,
                });
                if (!o.wasCorrect) {
                  progress.reportWrong(screen, keyWithPhase);
                }
              }}
              onEnd={(won, stats) => {
                setShowBoss(false);
                setBossDone(true);
                setBossWon(won);
                setBossStats({
                  combo: stats.combo ?? 0,
                  accuracy: stats.accuracy ?? 0,
                  xp: stats.xp ?? 0,
                });
                progress.saveBoss({
                  won,
                  accuracy: stats.accuracy ?? 0,
                  totalQuestions: stats.totalQuestions ?? 0,
                  correctCount: stats.correctCount ?? 0,
                  wrongCount: stats.wrongCount ?? 0,
                  bestCombo: stats.combo ?? 0,
                  durationMs: stats.durationMs ?? 0,
                  badgeEarned: won,
                  badgeId: won ? `week-${content.weekNumber}` : undefined,
                });
                for (const pr of stats.phaseResults ?? []) {
                  analytics.bossCompleted({
                    weekNumber: content.weekNumber,
                    won: pr.wrongCount === 0,
                    accuracy:
                      pr.totalQuestions > 0
                        ? Math.round((pr.correctCount / pr.totalQuestions) * 100)
                        : 0,
                    bestCombo: 0,
                    durationMs: 0,
                  });
                }
                if (won) {
                  awardXp(150);
                  void correctAnswerBurst();
                  void badgeEarnedCelebration();
                  // PILOT FEEDBACK (global): straight into the outro video;
                  // the badge scene follows the video. Deferred a beat so
                  // the navigate updater (which persists the leaving
                  // screen) runs outside this handler's state batch.
                  window.setTimeout(() => navigate(screen + 1), 450);
                }
              }}
            />
          ) : (
          <BossBattle
            bossName="HACKER RACCOON"
            // Prefer the new phased boss (5 acts: Strength / Secrecy /
            // Uniqueness / Phishing / Final Showdown). BossBattle
            // internally flattens phases into a serial question list
            // while tagging each question with phase metadata, so
            // combat behaviour is unchanged. Fall back to the flat
            // legacy questions list if a week hasn't been migrated to
            // phases yet.
            phases={content.bossPhases}
            attacks={content.bossAttacks}
            questions={
              content.bossPhases && content.bossPhases.length > 0
                ? undefined
                : [
                    ...content.bossQuestions.easy.map((q, i) => ({
                      question: q.question,
                      answers: q.answers,
                      correctIndex: q.correctIndex,
                      key: `boss-easy-${i}`,
                    })),
                    ...content.bossQuestions.medium.map((q, i) => ({
                      question: q.question,
                      answers: q.answers,
                      correctIndex: q.correctIndex,
                      key: `boss-medium-${i}`,
                    })),
                    ...content.bossQuestions.hard.map((q, i) => ({
                      question: q.question,
                      answers: q.answers,
                      correctIndex: q.correctIndex,
                      key: `boss-hard-${i}`,
                    })),
                  ]
            }
            onQuestionAnswered={(o) => {
              // Persist per-question. The phaseId travels with the
              // outcome (when phased) so the parent dashboard can
              // attribute wrong-answer clusters to specific acts.
              // We embed phaseId into the questionKey when present
              // so QuestionResponse rows are act-queryable without a
              // schema migration.
              const keyWithPhase =
                o.phaseId ? `${o.key}@${o.phaseId}` : o.key;
              progress.saveQuestion({
                screenIndex: screen,
                questionKey: keyWithPhase,
                selectedIndex: o.selectedIndex,
                correctIndex: o.correctIndex,
                wasCorrect: o.wasCorrect,
              });
              if (!o.wasCorrect) {
                progress.reportWrong(screen, keyWithPhase);
              }
            }}
            onEnd={(won, stats) => {
              setShowBoss(false);
              setBossDone(true);
              setBossWon(won);
              setBossStats({
                combo: stats.combo ?? 0,
                accuracy: stats.accuracy ?? 0,
                xp: stats.xp ?? 0,
              });
              // Persist boss result.
              progress.saveBoss({
                won,
                accuracy: stats.accuracy ?? 0,
                totalQuestions: stats.totalQuestions ?? 0,
                correctCount: stats.correctCount ?? 0,
                wrongCount: stats.wrongCount ?? 0,
                bestCombo: stats.combo ?? 0,
                durationMs: stats.durationMs ?? 0,
                badgeEarned: won,
                badgeId: won ? `week-${content.weekNumber}` : undefined,
              });
              // Per-phase analytics roll-up. Each phase emits its own
              // boss_completed-like event so the dashboard can show
              // "strongest skill" / "weakest skill" without a Prisma
              // migration. The aggregate boss_completed still fires
              // via progress.saveBoss().
              for (const pr of stats.phaseResults ?? []) {
                analytics.bossCompleted({
                  weekNumber: content.weekNumber,
                  won: pr.wrongCount === 0,
                  accuracy:
                    pr.totalQuestions > 0
                      ? Math.round((pr.correctCount / pr.totalQuestions) * 100)
                      : 0,
                  bestCombo: 0,
                  durationMs: 0,
                });
              }
              if (won) {
                awardXp(150);
                void correctAnswerBurst();
                void badgeEarnedCelebration();
                // PILOT FEEDBACK (global): straight into the outro video;
                // the badge scene follows the video. Deferred a beat so
                // the navigate updater (which persists the leaving
                // screen) runs outside this handler's state batch.
                window.setTimeout(() => navigate(screen + 1), 450);
              }
            }}
          />
          )}
        </div>
      )}

      {/* Badge scene — after the outro video (PILOT FEEDBACK: boss ->
          video -> badge). Fullscreen overlay so it works regardless of
          which screen sits underneath. */}
      {showBadgeScene && content && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            overflowY: "auto",
            display: "grid",
            placeItems: "center",
            padding: "24px 0",
            background: "radial-gradient(ellipse at 50% 30%, #2a0a14 0%, #160a2e 50%, #04050d 100%)",
          }}
        >
          <BossVictoryScene
            badgeIcon={content.badgeIcon}
            badgeName={content.badgeName}
            badgeArt={content.badgeArt}
            weekNumber={content.weekNumber}
            missionTitle={content.title}
            stats={bossStats}
            onClaim={() => {
              setShowBadgeScene(false);
              navigate(screen + 1);
            }}
          />
        </div>
      )}

      {/* Level-up toast */}
      {pendingLevelUp && (
        <div
          role="alert"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 32,
            transform: "translateX(-50%)",
            zIndex: 90,
            background: "rgba(10,14,26,0.95)",
            border: "1px solid #fbbf24",
            borderRadius: 12,
            padding: "12px 20px",
            boxShadow: "0 0 24px rgba(251,191,36,0.5)",
            color: "#fbbf24",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <span style={{ fontSize: 24 }}>⭐</span>
          <div>
            <div style={{ fontWeight: 800 }}>RANK UP!</div>
            <div style={{ color: "#94a3b8", fontSize: 12 }}>
              {pendingLevelUp.oldRank.name} → {pendingLevelUp.newRank.name}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPendingLevelUp(null)}
            style={{
              background: "transparent",
              border: "1px solid rgba(251,191,36,0.4)",
              color: "#fbbf24",
              padding: "4px 10px",
              borderRadius: 6,
              cursor: "pointer",
              marginLeft: 8,
            }}
          >
            dismiss
          </button>
        </div>
      )}
    </div>
    </LessonWeekContext.Provider></LessonThemeContext.Provider>
  );
}
