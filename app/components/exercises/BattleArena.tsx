"use client";

/*
 * BattleArena - Pixar 2.5D climactic showdown.
 *
 * Storm palette during the fight (heavy purple sky with coral light
 * breaking through), golden sunrise during victory. Hero on the left
 * facing a Hacker Raccoon on the right. Parchment battle banners,
 * gold-vs-ember health bars, gold burst on hits, ember flash on
 * fails. Game logic preserved.
 */

import Image from "next/image";
import {
  CSSProperties,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { motion } from "motion/react";
import {
  correctAnswerBurst,
  wrongAnswerShake,
  bossDefeatedExplosion,
} from "@/app/lib/celebrations";
import { playSound, playBGM, stopBGM } from "@/app/lib/sounds";
import {
  COLOR,
  SHADOW,
  SPRING,
  FONT_STACK,
} from "@/app/components/scene/tokens";
import {
  DistantRidges,
  FloatingParticles,
  PixarFinishOverlay,
  StarField,
  SunsetBackdrop,
} from "@/app/components/scene";

type Question = {
  question: string;
  options: string[];
  correctIndex: number;
  attackName?: string;
};

type BattleArenaProps = {
  bossName: string;
  bossImage?: string;
  questions: Question[];
  onComplete: (score: number, total: number) => void;
  onBossDefeated?: () => void;
};

type Phase = "intro" | "attack-announce" | "question" | "feedback" | "rage-qte" | "victory";

// Three telegraphed boss attack types - cycled by qIdx so every question
// reads as a distinct "move" the Raccoon is throwing. Pure visual /
// narrative variation - scoring math is unchanged so the kid doesn't get
// punished for hitting the wrong attack-type "tell".
type AttackType = "lure" | "brute" | "trick";

const ATTACK_META: Record<AttackType, {
  name: string;
  icon: string;
  color: string;
  glow: string;
  bg: string;
  tag: string;
}> = {
  lure: {
    name: "PHISHING LURE",
    icon: "🪤",
    color: "#ff5fb3",
    glow: "rgba(255, 95, 179, 0.55)",
    bg: "linear-gradient(135deg, rgba(255, 95, 179, 0.88) 0%, rgba(122, 58, 82, 0.88) 100%)",
    tag: "Don't take the bait",
  },
  brute: {
    name: "BRUTE FORCE",
    icon: "🔨",
    color: "#ffb347",
    glow: "rgba(255, 179, 71, 0.55)",
    bg: "linear-gradient(135deg, rgba(255, 179, 71, 0.88) 0%, rgba(124, 58, 18, 0.88) 100%)",
    tag: "Hold your ground",
  },
  trick: {
    name: "TRICK QUESTION",
    icon: "🌀",
    color: "#7c5cff",
    glow: "rgba(124, 92, 255, 0.55)",
    bg: "linear-gradient(135deg, rgba(124, 92, 255, 0.88) 0%, rgba(40, 16, 82, 0.88) 100%)",
    tag: "Don't get fooled",
  },
};

const ATTACK_CYCLE: AttackType[] = ["lure", "brute", "trick"];

const STYLES = `
@keyframes baBossFloat {
  0%,100% { transform: translateY(-4px); }
  50% { transform: translateY(4px); }
}
@keyframes baBossTremor {
  0%,100% { transform: translate(0,0); }
  25% { transform: translate(-1px,1px); }
  50% { transform: translate(1px,-1px); }
  75% { transform: translate(-1px,-1px); }
}
@keyframes baBossHitShake {
  0%,100% { transform: translateX(0); filter: brightness(1); }
  10% { filter: brightness(2.2) sepia(0.4); }
  20% { transform: translateX(-6px); filter: brightness(1); }
  40% { transform: translateX(6px); }
  60% { transform: translateX(-3px); }
  80% { transform: translateX(3px); }
}
@keyframes baBossDefeat {
  0% { transform: rotate(0) scale(1); opacity: 1; }
  100% { transform: rotate(720deg) scale(0); opacity: 0; }
}
@keyframes baBossIntro {
  0% { transform: translateY(-120%); opacity: 0; }
  60% { transform: translateY(8%); opacity: 1; }
  80% { transform: translateY(-4%); }
  100% { transform: translateY(0); opacity: 1; }
}
@keyframes baHeroFloat {
  0%,100% { transform: translateY(0); }
  50% { transform: translateY(-6px); }
}
@keyframes baHPGlowPulse {
  0%,100% { box-shadow: 0 0 12px rgba(255, 95, 179, 0.45); }
  50% { box-shadow: 0 0 22px rgba(255, 95, 179, 0.8); }
}
@keyframes baDamageFloat {
  0% { opacity: 1; transform: translate(-50%, 0); }
  100% { opacity: 0; transform: translate(-50%, -36px); }
}
@keyframes baBannerIn {
  0% { transform: translateX(100%); opacity: 0; }
  20% { transform: translateX(0); opacity: 1; }
  80% { transform: translateX(0); opacity: 1; }
  100% { transform: translateX(-100%); opacity: 0; }
}
@keyframes baCardEnter {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: none; }
}
@keyframes baWavePulse {
  0% { transform: translate(-50%, 0) scale(0.2); opacity: 0.7; }
  100% { transform: translate(-50%, 80vh) scale(3); opacity: 0; }
}
@keyframes baCardShake {
  0%,100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}
@keyframes baComboPop {
  0% { opacity: 0; transform: translateX(-50%) scale(0.6); }
  60% { opacity: 1; transform: translateX(-50%) scale(1.15); }
  100% { opacity: 1; transform: translateX(-50%) scale(1); }
}
@keyframes baIntroPulse {
  0%,100% { opacity: 0.7; }
  50% { opacity: 1; }
}
@keyframes baLightning {
  0%,93%,100% { opacity: 0; }
  94% { opacity: 0.65; }
  96% { opacity: 0.2; }
  98% { opacity: 0.55; }
}
@keyframes baHaloSpin {
  to { transform: rotate(360deg); }
}
@keyframes baVictoryHeroBob {
  0%,100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}
@keyframes baSuperPulse {
  0%,100% {
    background-position: 0% 50%;
    transform: translateX(-50%) scale(1);
    box-shadow: 0 0 28px rgba(255, 95, 179, 0.7), 0 0 56px rgba(124, 92, 255, 0.5);
  }
  50% {
    background-position: 100% 50%;
    transform: translateX(-50%) scale(1.06);
    box-shadow: 0 0 36px rgba(255, 95, 179, 0.95), 0 0 72px rgba(124, 92, 255, 0.7);
  }
}
@keyframes baSuperArmedPulse {
  0%,100% { transform: translateX(-50%) scale(1); filter: brightness(1); }
  50%     { transform: translateX(-50%) scale(1.04); filter: brightness(1.2); }
}
@keyframes baAttackBeam {
  0%   { opacity: 0; transform: scaleX(0); }
  20%  { opacity: 1; transform: scaleX(1); }
  85%  { opacity: 1; transform: scaleX(1); }
  100% { opacity: 0; transform: scaleX(1); }
}
@keyframes baHeroLunge {
  0%   { transform: translateX(0); }
  35%  { transform: translateX(40px) rotate(-3deg); }
  60%  { transform: translateX(40px) rotate(-3deg); }
  100% { transform: translateX(0) rotate(0); }
}
@keyframes baFinalBlowFlash {
  0%   { opacity: 0; }
  20%  { opacity: 1; }
  100% { opacity: 0; }
}
@keyframes baEnrageShake {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  25%      { transform: translate(-3px, 1px) rotate(-1deg); }
  50%      { transform: translate(2px, -1px) rotate(1deg); }
  75%      { transform: translate(-1px, 2px) rotate(-0.5deg); }
}
@keyframes baRagePulse {
  0%, 100% { transform: scale(1);    box-shadow: 0 0 14px rgba(255,179,71,0.45); }
  50%      { transform: scale(1.08); box-shadow: 0 0 26px rgba(255,179,71,0.85); }
}
@keyframes baRageEnvelopeStreak {
  0%   { transform: translateX(-180%) rotate(-12deg); opacity: 0; }
  20%  { opacity: 0.85; }
  80%  { opacity: 0.85; }
  100% { transform: translateX(180%)  rotate(12deg);  opacity: 0; }
}
@keyframes baShieldIdlePulse {
  0%, 100% { box-shadow: 0 0 14px rgba(125, 240, 255, 0.45), 0 0 30px rgba(125, 240, 255, 0.25); transform: translateY(0); }
  50%      { box-shadow: 0 0 22px rgba(125, 240, 255, 0.75), 0 0 48px rgba(125, 240, 255, 0.4);  transform: translateY(-1px); }
}
@keyframes baShieldedPop {
  0%   { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
  20%  { opacity: 1; transform: translate(-50%, -50%) scale(1.15); }
  60%  { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  100% { opacity: 0; transform: translate(-50%, -50%) scale(1) translateY(-30px); }
}
@keyframes baShieldRingExpand {
  0%   { opacity: 0.85; transform: translate(-50%, -50%) scale(0.4); }
  100% { opacity: 0;    transform: translate(-50%, -50%) scale(2.4); }
}
`;

function FallbackRaccoon({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden>
      <defs>
        <radialGradient id="baRacFace" cx="50%" cy="55%" r="55%">
          <stop offset="0%" stopColor="#5a2a48" />
          <stop offset="100%" stopColor="#0f1530" />
        </radialGradient>
      </defs>
      {/* ears */}
      <circle cx="32" cy="28" r="14" fill="#0f1530" stroke="#080a16" strokeWidth="2" />
      <circle cx="88" cy="28" r="14" fill="#0f1530" stroke="#080a16" strokeWidth="2" />
      <circle cx="32" cy="28" r="7" fill="#080a16" />
      <circle cx="88" cy="28" r="7" fill="#080a16" />
      {/* head */}
      <ellipse cx="60" cy="66" rx="42" ry="38" fill="url(#baRacFace)" />
      {/* mask */}
      <ellipse cx="42" cy="62" rx="16" ry="11" fill="#04050d" />
      <ellipse cx="78" cy="62" rx="16" ry="11" fill="#04050d" />
      {/* eyes - ember red, not horror red */}
      <circle cx="42" cy="62" r="5" fill="#ff5fb3" />
      <circle cx="78" cy="62" r="5" fill="#ff5fb3" />
      <circle cx="43.5" cy="60.5" r="1.5" fill="#e8edff" />
      <circle cx="79.5" cy="60.5" r="1.5" fill="#e8edff" />
      {/* nose */}
      <ellipse cx="60" cy="78" rx="5" ry="4" fill="#080a16" />
      {/* snout outline */}
      <path d="M52 88 Q60 94 68 88" stroke="#080a16" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M60 82 Q55 92 60 96 Q65 92 60 82" fill="#1a2147" opacity="0.3" />
    </svg>
  );
}

let styleInjected = false;
function ensureStyles() {
  if (typeof document === "undefined" || styleInjected) return;
  const el = document.createElement("style");
  el.id = "ax-battle-arena-keyframes";
  el.textContent = STYLES;
  document.head.appendChild(el);
  styleInjected = true;
}

export default function BattleArena({
  bossName,
  bossImage,
  questions,
  onComplete,
  onBossDefeated,
}: BattleArenaProps) {
  const total = Math.max(1, questions.length);
  const [phase, setPhase] = useState<Phase>("intro");
  const [bossHP, setBossHP] = useState(total);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);

  const [bossHitKey, setBossHitKey] = useState(0);
  const [damageKey, setDamageKey] = useState(0);
  const [attackWaveKey, setAttackWaveKey] = useState(0);
  const [bannerKey, setBannerKey] = useState(0);

  // SUPER-MOVE state - armed at combo >=3, fires triple damage on the
  // next correct answer. The pill is tappable; tapping arms it for the
  // very next question. Auto-disarms on a wrong answer.
  const [superArmed, setSuperArmed] = useState(false);
  // Smooth HP-bar drain - drain target the bar tweens toward, distinct
  // from the "logical" bossHP that drives game state. Lets the visible
  // bar slide down over ~600ms instead of snapping.
  const [bossHPDisplay, setBossHPDisplay] = useState(total);
  // Hero-attack flash - fires on correct, drives the lunge animation
  // + the cyan beam from Adam to the boss.
  const [attackFlashKey, setAttackFlashKey] = useState(0);
  // Final-blow slow-mo - true while the killing blow plays out so the
  // CSS layer can apply the slow-mo zoom + chromatic effect.
  const [finalBlowActive, setFinalBlowActive] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completeFiredRef = useRef(false);
  const defeatFiredRef = useRef(false);
  // Stage 2 - fires once when the boss first crosses 50% HP, between the
  // landing hit and the next question. The kid swats 3 phishing emails
  // mid-flight to weather the Raccoon's rage spike.
  const rageFiredRef = useRef(false);

  // SHIELD power-up - one charge per fight. Auto-armed at start. When
  // the kid picks a wrong answer, if shieldArmed is true the shield
  // absorbs the hit: combo isn't broken, super isn't disarmed, and a
  // brief "SHIELDED!" overlay plays. Then advance to next question.
  const [shieldArmed, setShieldArmed] = useState(true);
  const [shieldConsumedKey, setShieldConsumedKey] = useState(0);

  useEffect(() => {
    ensureStyles();
  }, []);

  // Smooth HP-bar drain - when bossHP changes, tween the display value
  // toward it over ~600ms so the bar slides instead of snapping. Single
  // RAF loop, killed cleanly on unmount.
  useEffect(() => {
    if (bossHPDisplay === bossHP) return;
    let raf = 0;
    const startVal = bossHPDisplay;
    const endVal = bossHP;
    const startTime = performance.now();
    const dur = 600;
    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / dur);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setBossHPDisplay(startVal + (endVal - startVal) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bossHP]);

  // Intro → first attack announcement
  useEffect(() => {
    if (phase !== "intro") return;
    playSound("bossRoar");
    playBGM("bgmBattle");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setBannerKey((k) => k + 1);
      setPhase("attack-announce");
    }, 2000);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase]);

  // Stop battle BGM on unmount
  useEffect(() => {
    return () => {
      stopBGM(400);
    };
  }, []);

  // Attack announcement → question
  useEffect(() => {
    if (phase !== "attack-announce") return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setPhase("question");
    }, 1500);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase]);

  // Victory → onBossDefeated + completion callback
  useEffect(() => {
    if (phase !== "victory") return;
    if (!defeatFiredRef.current) {
      defeatFiredRef.current = true;
      stopBGM(400);
      playSound("bossDefeated");
      window.setTimeout(() => {
        playSound("victory");
        playBGM("bgmVictory");
      }, 500);
      void bossDefeatedExplosion();
      onBossDefeated?.();
    }
  }, [phase, onBossDefeated]);

  const currentQ = questions[qIdx % total];
  const bossLowHP = bossHP > 0 && bossHP / total < 0.25;
  const bossDefeatedAnim = phase === "victory";
  // Telegraphed attack - cycles through lure / brute / trick so each
  // question feels like a different "move" the boss is throwing.
  const currentAttackType: AttackType = ATTACK_CYCLE[qIdx % ATTACK_CYCLE.length];
  const attackMeta = ATTACK_META[currentAttackType];

  const handleSelect = useCallback(
    (i: number) => {
      if (selected !== null) return;
      const correct = i === currentQ.correctIndex;
      setSelected(i);
      setPhase("feedback");

      if (correct) {
        playSound("heroAttack");
        playSound("hitImpact");
        playSound("bossHurt");
        void correctAnswerBurst();
        // SUPER-MOVE: deal 3x damage if armed. Disarms on use.
        const damage = superArmed ? 3 : 1;
        const newHP = Math.max(0, bossHP - damage);
        setBossHP(newHP);
        if (superArmed) setSuperArmed(false);
        setScore((s) => s + 1);
        const newCombo = combo + 1;
        setCombo(newCombo);
        if (newCombo === 3) playSound("streak3");
        else if (newCombo === 5) playSound("streak5");
        else if (newCombo >= 7 && newCombo % 2 === 1) playSound("streak7");
        setBossHitKey((k) => k + 1);
        setDamageKey((k) => k + 1);
        setAttackFlashKey((k) => k + 1);

        // Final-blow slow-mo - when this hit drops boss HP to 0, freeze
        // the room for ~1.4s before the victory phase takes over.
        const isFinalBlow = newHP <= 0;
        if (isFinalBlow) setFinalBlowActive(true);

        // Stage 2 trigger: first time boss HP crosses 50% (and isn't 0
        // already), divert to the rage QTE before advancing the question.
        const halfHP = Math.ceil(total / 2);
        const shouldRage = !isFinalBlow && newHP <= halfHP && newHP > 0 && !rageFiredRef.current;

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          if (isFinalBlow) {
            setPhase("victory");
            if (!completeFiredRef.current) {
              completeFiredRef.current = true;
              onComplete(score + 1, total);
            }
            // keep finalBlowActive true; victory overlay will handle
            return;
          }
          if (shouldRage) {
            rageFiredRef.current = true;
            setSelected(null);
            setPhase("rage-qte");
            return;
          }
          setSelected(null);
          setQIdx((idx) => idx + 1);
          setBannerKey((k) => k + 1);
          setPhase("attack-announce");
        }, isFinalBlow ? 1400 : 1000);
      } else {
        // SHIELD: if armed, absorb the wrong answer entirely - no penalty,
        // no combo break, no super disarm. Single-charge per fight.
        if (shieldArmed) {
          setShieldArmed(false);
          setShieldConsumedKey((k) => k + 1);
          playSound("hitImpact");
          if (timerRef.current) clearTimeout(timerRef.current);
          timerRef.current = setTimeout(() => {
            setSelected(null);
            setQIdx((idx) => idx + 1);
            setBannerKey((k) => k + 1);
            setPhase("attack-announce");
          }, 1100);
          return;
        }

        playSound("wrong");
        playSound("bossAttack");
        playSound("hitImpact");
        wrongAnswerShake();
        setCombo(0);
        // Disarm super-move on a miss - the kid had to commit the
        // armed shot to a correct answer.
        if (superArmed) setSuperArmed(false);
        setAttackWaveKey((k) => k + 1);

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setSelected(null);
          setQIdx((idx) => idx + 1);
          setBannerKey((k) => k + 1);
          setPhase("attack-announce");
        }, 1000);
      }
    },
    [selected, currentQ, bossHP, score, total, combo, onComplete, superArmed, shieldArmed],
  );

  const bossAnimation = bossDefeatedAnim
    ? "baBossDefeat 1.2s cubic-bezier(0.5,0,0.75,0) forwards"
    : phase === "intro"
      ? "baBossIntro 0.9s cubic-bezier(0.25,0.9,0.3,1.1) both"
      : bossLowHP
        ? "baBossFloat 2.4s ease-in-out infinite, baBossTremor 0.18s ease-in-out infinite"
        : "baBossFloat 2.4s ease-in-out infinite";

  // Use the smoothly tweened display value (not the logical bossHP)
  // so the HP bar slides down instead of snapping after each hit.
  const hpPct = Math.max(0, (bossHPDisplay / total) * 100);
  const hpGlowAnim = bossLowHP
    ? "baHPGlowPulse 0.8s ease-in-out infinite"
    : undefined;
  const heroHpPct = Math.max(0, ((total - (total - score - (qIdx - score))) / total) * 100);
  // Hero "wellbeing" bar - drains slightly with each wrong answer.
  const wrongCount = qIdx - score;
  const heroPct = Math.max(0, ((total - wrongCount) / total) * 100);
  void heroHpPct;

  const isVictory = phase === "victory";
  const variant = isVictory ? "golden" : "storm";

  return (
    <div
      style={{
        position: "relative",
        maxWidth: 900,
        margin: "0 auto",
        borderRadius: 28,
        overflow: "hidden",
        boxShadow: SHADOW.sceneFrame,
        fontFamily: FONT_STACK,
        color: COLOR.cream,
        minHeight: "min(82vh, 760px)",
      }}
    >
      {/* Atmosphere - storm during fight, golden after */}
      <SunsetBackdrop variant={variant} parallax={{ x: 0, y: 0 }} showSun={!isVictory} />
      <DistantRidges variant={variant} parallax={{ x: 0, y: 0 }} />
      <StarField count={isVictory ? 30 : 50} />
      <FloatingParticles count={isVictory ? 50 : 28} />

      {/* FINAL-BLOW FLASH - full-arena white-cyan flash on the killing
          hit. Sits above the atmosphere, below the chrome. The
          animation auto-fades. */}
      {finalBlowActive && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse at center, rgba(232, 237, 255, 0.85) 0%, rgba(0, 229, 255, 0.45) 35%, rgba(124, 92, 255, 0.18) 60%, transparent 85%)",
            animation: "baFinalBlowFlash 1.4s ease-out both",
            mixBlendMode: "screen",
          }}
        />
      )}

      {/* Lightning (warm gold streaks) - subtle, periodic */}
      {!isVictory && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            pointerEvents: "none",
            background:
              "radial-gradient(ellipse at 30% 18%, rgba(255, 220, 130, 0.22) 0%, transparent 55%)," +
              "radial-gradient(ellipse at 75% 22%, rgba(124, 92, 255, 0.18) 0%, transparent 50%)",
            mixBlendMode: "screen",
            animation: "baLightning 6.5s ease-in-out infinite",
          }}
        />
      )}

      {/* Top status row - Hero banner (left), Shield pill (centre),
          Villain banner (right). Shield is the kid's one-charge defensive
          power; rest of the layout is decorative. */}
      {!isVictory && (
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 18,
            right: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            zIndex: 8,
            pointerEvents: "none",
          }}
        >
          <HeroBanner pct={heroPct} />
          <ShieldChip armed={shieldArmed} />
          <VillainBanner
            name={bossName}
            hp={bossHP}
            total={total}
            hpPct={hpPct}
            hpGlowAnim={hpGlowAnim}
            lowHP={bossLowHP}
          />
        </div>
      )}

      {/* SHIELDED! toast - pops centred on the arena when the shield
          absorbs a wrong answer. Auto-fades. */}
      {shieldConsumedKey > 0 && (
        <div
          key={`shielded-${shieldConsumedKey}`}
          aria-hidden
          style={{
            position: "absolute",
            top: "42%",
            left: "50%",
            zIndex: 12,
            pointerEvents: "none",
          }}
        >
          {/* Expanding ring */}
          <span
            aria-hidden
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: 160,
              height: 160,
              borderRadius: "50%",
              border: "3px solid rgba(125, 240, 255, 0.85)",
              boxShadow: "0 0 28px rgba(125, 240, 255, 0.6)",
              animation: "baShieldRingExpand 0.9s ease-out both",
              transform: "translate(-50%, -50%)",
            }}
          />
          {/* Toast pill */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              padding: "12px 26px",
              background: "linear-gradient(135deg, #7df0ff 0%, #00e5ff 50%, #7c5cff 100%)",
              color: "#080a16",
              fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif",
              fontWeight: 900,
              fontSize: 22,
              letterSpacing: 2,
              borderRadius: 999,
              whiteSpace: "nowrap",
              boxShadow: "0 0 32px rgba(125, 240, 255, 0.8), 0 8px 20px rgba(0,0,0,0.4)",
              animation: "baShieldedPop 1.5s cubic-bezier(0.22, 1, 0.36, 1) forwards",
              transform: "translate(-50%, -50%)",
            }}
          >
            🛡 SHIELDED!
          </div>
        </div>
      )}

      {/* Main arena content */}
      <div
        style={{
          position: "relative",
          zIndex: 5,
          minHeight: "min(82vh, 760px)",
          display: "flex",
          flexDirection: "column",
          padding: "92px 24px 28px",
        }}
      >
        {/* Showdown stage - hero left, raccoon right */}
        {!isVictory && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
              flex: 1,
              maxHeight: 240,
              position: "relative",
            }}
          >
            {/* HERO ATTACK BEAM - fires when attackFlashKey changes
                (i.e. on every correct answer). Cyan→cosmic energy
                stripe spanning from Adam to the boss across the
                centre row. Scales-in fast then fades over ~700ms. */}
            {attackFlashKey > 0 && (
              <div
                key={`beam-${attackFlashKey}`}
                aria-hidden
                style={{
                  position: "absolute",
                  top: "50%",
                  left: 110,
                  right: 110,
                  height: superArmed ? 0 : 8,
                  // Triple-stripe layout when super-armed (super-move
                  // visual). Single stripe otherwise.
                  transform: "translateY(-50%)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  pointerEvents: "none",
                  zIndex: 8,
                  animation: "baAttackBeam 0.7s ease-out both",
                  transformOrigin: "left center",
                }}
              >
                <div
                  style={{
                    height: 6,
                    background: "linear-gradient(90deg, transparent, #00e5ff, #7c5cff, transparent)",
                    boxShadow: "0 0 18px #00e5ff, 0 0 36px #7c5cff",
                    borderRadius: 999,
                  }}
                />
              </div>
            )}

            {/* Adam lunge wrapper - applies a one-shot lunge animation
                to the hero portrait when attackFlashKey changes. */}
            <div
              key={`hero-${attackFlashKey}`}
              style={{
                animation: attackFlashKey > 0 ? "baHeroLunge 0.7s cubic-bezier(0.3,1.4,0.4,1) both" : undefined,
              }}
            >
              <HeroPortrait phase={phase} />
            </div>

            {/* Centre - attack announcement banner */}
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
                minHeight: 120,
              }}
            >
              {phase === "intro" && (
                <div
                  aria-live="polite"
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: 5,
                    color: "#00e5ff",
                    textTransform: "uppercase",
                    padding: "6px 18px",
                    background: "rgba(15, 21, 48, 0.6)",
                    backdropFilter: "blur(8px)",
                    WebkitBackdropFilter: "blur(8px)",
                    borderStyle: "solid",
                    borderWidth: 1,
                    borderColor: "rgba(0, 229, 255, 0.45)",
                    borderRadius: 999,
                    animation: "baIntroPulse 1.2s ease-in-out infinite",
                  }}
                >
                  ✦ Boss Battle ✦
                </div>
              )}
              {phase === "attack-announce" && currentQ && (
                <div
                  key={`banner-${bannerKey}`}
                  style={{
                    padding: "10px 22px 12px",
                    background: attackMeta.bg,
                    borderStyle: "solid",
                    borderWidth: 2,
                    borderColor: attackMeta.color + "99",
                    borderRadius: 14,
                    color: "#fff7e6",
                    fontWeight: 800,
                    letterSpacing: 0.5,
                    animation: "baBannerIn 1.5s ease-out both",
                    willChange: "transform, opacity",
                    textShadow: "0 2px 6px rgba(8, 10, 22, 0.6)",
                    boxShadow: `0 14px 28px -8px rgba(8, 10, 22, 0.55), 0 0 28px ${attackMeta.glow}`,
                    textAlign: "center",
                  }}
                >
                  <div
                    style={{
                      fontSize: 10,
                      letterSpacing: 4,
                      textTransform: "uppercase",
                      opacity: 0.85,
                      marginBottom: 2,
                      fontFamily: "ui-monospace, 'JetBrains Mono', monospace",
                    }}
                  >
                    {attackMeta.tag}
                  </div>
                  <div style={{ fontSize: 18, fontWeight: 900 }}>
                    {attackMeta.icon} {currentQ.attackName || attackMeta.name}
                  </div>
                </div>
              )}
            </div>

            <BossPortrait
              bossImage={bossImage}
              bossName={bossName}
              bossAnimation={bossAnimation}
              bossHitKey={bossHitKey}
              damageKey={damageKey}
              attackWaveKey={attackWaveKey}
              bossDefeated={bossDefeatedAnim}
              lowHP={bossLowHP}
            />
          </div>
        )}

        {/* Defence zone - question card + answer pills, OR victory */}
        <div style={{ position: "relative", marginTop: isVictory ? 0 : 18, flex: 1 }}>
          {combo >= 2 && (phase === "question" || phase === "feedback") && !superArmed && (
            <div
              key={`combo-${combo}`}
              style={{
                position: "absolute",
                top: -22,
                left: "50%",
                transform: "translateX(-50%)",
                background:
                  combo >= 3
                    ? "linear-gradient(135deg, #00e5ff, #7c5cff)"
                    : "rgba(15, 21, 48, 0.78)",
                color: combo >= 3 ? "#080a16" : "#00e5ff",
                borderStyle: "solid",
                borderWidth: combo >= 3 ? 0 : 1,
                borderColor: "rgba(125, 240, 255, 0.45)",
                borderRadius: 999,
                padding: combo >= 3 ? "6px 18px" : "5px 14px",
                fontWeight: 800,
                fontSize: combo >= 3 ? 16 : 13,
                letterSpacing: 0.3,
                boxShadow:
                  combo >= 3
                    ? "0 0 22px rgba(124, 92, 255, 0.65), 0 6px 16px rgba(8, 10, 22, 0.55)"
                    : "0 4px 12px rgba(8, 10, 22, 0.45)",
                animation: "baComboPop 0.35s cubic-bezier(0.2,1.5,0.4,1) both",
                pointerEvents: "none",
                zIndex: 9,
              }}
            >
              🔥 x{combo} COMBO!
            </div>
          )}

          {/* SUPER-MOVE pill - appears at combo>=3, replaces the COMBO
              floater above. Tappable: arms triple-damage on the next
              correct answer. Pulsing chromatic gradient + shine sweep. */}
          {combo >= 3 && (phase === "question" || phase === "feedback") && !superArmed && (
            <button
              type="button"
              onClick={() => {
                playSound("streak5");
                setSuperArmed(true);
              }}
              style={{
                position: "absolute",
                top: -38,
                left: "50%",
                transform: "translateX(-50%)",
                background: "linear-gradient(135deg, #ff5fb3, #7c5cff, #00e5ff)",
                backgroundSize: "200% 100%",
                color: "#080a16",
                border: "none",
                borderRadius: 999,
                padding: "8px 22px",
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontWeight: 900,
                fontSize: 14,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                cursor: "pointer",
                boxShadow:
                  "0 0 28px rgba(255, 95, 179, 0.7), 0 0 56px rgba(124, 92, 255, 0.5), 0 6px 16px rgba(0, 0, 0, 0.4)",
                animation: "baSuperPulse 1.2s ease-in-out infinite",
                zIndex: 11,
              }}
            >
              ⚡ TAP FOR SUPER MOVE ⚡
            </button>
          )}

          {/* SUPER-ARMED indicator - shows once tapped, until used */}
          {superArmed && (phase === "question" || phase === "feedback") && (
            <div
              style={{
                position: "absolute",
                top: -38,
                left: "50%",
                transform: "translateX(-50%)",
                background: "linear-gradient(135deg, #ff5fb3, #7c5cff)",
                color: "#080a16",
                borderRadius: 999,
                padding: "8px 22px",
                fontFamily: "'Space Grotesk', system-ui, sans-serif",
                fontWeight: 900,
                fontSize: 14,
                letterSpacing: 1.5,
                textTransform: "uppercase",
                boxShadow:
                  "0 0 32px rgba(255, 95, 179, 0.85), 0 0 64px rgba(124, 92, 255, 0.6)",
                animation: "baSuperArmedPulse 0.6s ease-in-out infinite",
                pointerEvents: "none",
                zIndex: 11,
              }}
            >
              💥 SUPER MOVE READY! ANSWER NOW
            </div>
          )}

          {isVictory ? (
            <PixarFinishOverlay
              badge="Hacker Defeated"
              title="YOU WON!"
              subline={`${score}/${total} attacks blocked, and Adam & Layla are safe!`}
              stars={
                score === total
                  ? 3
                  : score >= Math.ceil(total * 0.7)
                    ? 2
                    : 1
              }
              onContinue={() => {
                /* Parent flow continues via onComplete already fired */
              }}
              continueLabel="Claim Reward →"
            />
          ) : phase === "intro" ? (
            <div
              style={{
                textAlign: "center",
                padding: "20px 0",
                color: "#c5cdf0",
                fontSize: 14,
                opacity: 0.85,
                letterSpacing: 1,
              }}
            >
              Get ready…
            </div>
          ) : phase === "rage-qte" ? (
            <RageQTE
              onDone={() => {
                if (timerRef.current) clearTimeout(timerRef.current);
                setQIdx((idx) => idx + 1);
                setBannerKey((k) => k + 1);
                setPhase("attack-announce");
              }}
            />
          ) : currentQ ? (
            <>
              {/* Question parchment plaque - colored top edge tells the
                  kid which attack-type they're defending against. */}
              <div
                style={{
                  position: "relative",
                  background:
                    // Question card was cyan-top → warm parchment-bottom
                    // (mid-gradient breaks tone). Pulled bottom stop to
                    // cosmic-violet glass so the card reads cool top-to-
                    // bottom, framing the dark text inside.
                    "linear-gradient(180deg, rgba(220, 250, 255, 0.96) 0%, rgba(180, 200, 255, 0.92) 100%)",
                  borderStyle: "solid",
                  borderWidth: 1,
                  borderColor: "rgba(124, 92, 255, 0.55)",
                  borderTop: `4px solid ${attackMeta.color}`,
                  borderRadius: 18,
                  padding: "20px 26px 22px",
                  marginBottom: 18,
                  boxShadow: `0 18px 40px -12px rgba(8, 10, 22, 0.6), inset 0 0 0 4px rgba(125, 240, 255, 0.85), inset 0 0 0 5px rgba(124, 92, 255, 0.35), 0 0 24px ${attackMeta.glow}`,
                }}
              >
                {/* Attack-type chip - top-right corner */}
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: -10,
                    right: 14,
                    padding: "2px 10px",
                    borderRadius: 999,
                    background: attackMeta.color,
                    color: "#1a0612",
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: 2,
                    fontFamily: "ui-monospace, 'JetBrains Mono', monospace",
                    boxShadow: `0 4px 10px ${attackMeta.glow}`,
                  }}
                >
                  {attackMeta.icon} {attackMeta.name}
                </span>
                {/* GLITCH QUESTION TEXT - RGB-split chromatic shimmer.
                    Three offset copies of the same text in cyan / pink /
                    bright cream, the cream copy on top. Animated via
                    drop-shadow filter shifting its offsets. Reads as
                    "incoming intel data" rather than a static prompt. */}
                <p
                  key={`q-${qIdx}`}
                  style={{
                    fontSize: 17,
                    lineHeight: 1.5,
                    margin: 0,
                    color: COLOR.inkDeep,
                    fontWeight: 700,
                    textAlign: "center",
                    position: "relative",
                    filter:
                      "drop-shadow(-1px 0 0 rgba(0, 229, 255, 0.45)) drop-shadow(1px 0 0 rgba(255, 95, 179, 0.45))",
                    animation: "baCardEnter 0.5s cubic-bezier(0.16,1,0.3,1) both",
                  }}
                >
                  {currentQ.question}
                </p>
              </div>

              {/* Answer pills */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: 12,
                }}
              >
                {currentQ.options.map((opt, i) => {
                  const isSelected = selected === i;
                  const isTheCorrect = i === currentQ.correctIndex;
                  const locked = selected !== null;
                  const inFeedback = phase === "feedback";

                  let borderColor = "rgba(0, 229, 255, 0.35)";
                  let extraShadow =
                    "0 6px 18px -8px rgba(8, 10, 22, 0.6)";
                  let opacity = 1;
                  let shakeAnim: string | undefined;
                  let glow: string | null = null;

                  if (inFeedback) {
                    if (isSelected && isTheCorrect) {
                      borderColor = "#7eff97";
                      extraShadow = "0 0 24px rgba(124, 200, 154, 0.55)";
                      glow = "rgba(124, 200, 154, 0.55)";
                    } else if (isSelected && !isTheCorrect) {
                      borderColor = "#ff7a59";
                      extraShadow = "0 0 24px rgba(255, 95, 179, 0.55)";
                      shakeAnim = "baCardShake 0.3s ease";
                      glow = "rgba(255, 95, 179, 0.55)";
                    } else {
                      opacity = 0.35;
                    }
                  }

                  const cardStyle: CSSProperties = {
                    position: "relative",
                    background:
                      "linear-gradient(180deg, rgba(125, 240, 255, 0.94) 0%, rgba(253, 226, 181, 0.94) 100%)",
                    borderStyle: "solid",
                    borderWidth: 2,
                    borderColor,
                    borderRadius: 999,
                    padding: "14px 22px",
                    cursor: locked ? "default" : "pointer",
                    color: COLOR.inkDeep,
                    fontSize: 15,
                    fontWeight: 700,
                    textAlign: "center",
                    transition:
                      "border-color 0.25s, transform 0.25s, box-shadow 0.25s, opacity 0.25s",
                    boxShadow: extraShadow,
                    opacity,
                    animation: !inFeedback
                      ? `baCardEnter 0.45s cubic-bezier(0.16,1,0.3,1) ${i * 0.08}s both`
                      : shakeAnim,
                    willChange: "transform, opacity, box-shadow",
                    minWidth: 0,
                    fontFamily: "inherit",
                  };

                  return (
                    <motion.button
                      key={`${qIdx}-${i}`}
                      type="button"
                      disabled={locked}
                      onClick={() => handleSelect(i)}
                      whileHover={!locked ? { y: -3, scale: 1.03 } : undefined}
                      whileTap={!locked ? { scale: 0.97, y: 1 } : undefined}
                      transition={SPRING.snappy}
                      style={cardStyle}
                    >
                      {opt}
                      {inFeedback && isSelected && isTheCorrect && (
                        <span
                          style={{
                            position: "absolute",
                            top: -10,
                            right: 12,
                            background: "#4a9a6a",
                            color: "#e8edff",
                            fontWeight: 800,
                            fontSize: 11,
                            letterSpacing: 1.5,
                            padding: "3px 12px",
                            borderRadius: 999,
                            boxShadow: glow ? `0 0 14px ${glow}` : undefined,
                            fontFamily: "inherit",
                          }}
                        >
                          BLOCKED!
                        </span>
                      )}
                      {inFeedback && isSelected && !isTheCorrect && (
                        <span
                          style={{
                            position: "absolute",
                            top: -10,
                            right: 12,
                            background: "#ff7a59",
                            color: "#e8edff",
                            fontWeight: 800,
                            fontSize: 11,
                            letterSpacing: 1.5,
                            padding: "3px 12px",
                            borderRadius: 999,
                            boxShadow: glow ? `0 0 14px ${glow}` : undefined,
                            fontFamily: "inherit",
                          }}
                        >
                          OUCH!
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── SHIELD CHIP ───────────────────────── */

// Single-charge defensive pill - sits between the Hero and Villain
// banners. When `armed` is true it pulses cyan; when false (already
// consumed) it dims to indicate the charge is spent.
function ShieldChip({ armed }: { armed: boolean }) {
  return (
    <div
      aria-hidden
      style={{
        flexShrink: 0,
        width: 64,
        height: 64,
        borderRadius: "50%",
        background: armed
          ? "radial-gradient(circle at 35% 30%, rgba(125, 240, 255, 0.95), rgba(0, 229, 255, 0.55) 60%, rgba(124, 92, 255, 0.55))"
          : "radial-gradient(circle at 35% 30%, rgba(60, 80, 120, 0.7), rgba(20, 28, 60, 0.7))",
        border: armed
          ? "2px solid rgba(125, 240, 255, 0.9)"
          : "2px solid rgba(80, 100, 140, 0.5)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        color: armed ? "#080a16" : "rgba(199, 207, 240, 0.5)",
        fontFamily: "'Fredoka', 'Nunito', system-ui, sans-serif",
        fontWeight: 900,
        fontSize: 22,
        boxShadow: armed
          ? "0 0 14px rgba(125, 240, 255, 0.45), 0 0 30px rgba(125, 240, 255, 0.25)"
          : "none",
        animation: armed ? "baShieldIdlePulse 1.6s ease-in-out infinite" : undefined,
        opacity: armed ? 1 : 0.55,
        transition: "opacity 0.3s ease, background 0.3s ease",
        position: "relative",
      }}
      title={armed ? "Shield charge ready - absorbs next wrong answer" : "Shield charge already used"}
    >
      <span style={{ lineHeight: 1, fontSize: 20 }}>🛡</span>
      <span
        style={{
          fontSize: 8,
          letterSpacing: 1.5,
          marginTop: 2,
          fontFamily: "ui-monospace, 'JetBrains Mono', monospace",
          fontWeight: 800,
        }}
      >
        {armed ? "READY" : "USED"}
      </span>
    </div>
  );
}

/* ───────────────────────── HERO BANNER ───────────────────────── */

function HeroBanner({ pct }: { pct: number }) {
  return (
    <div
      style={{
        flex: 1,
        maxWidth: 280,
        padding: "8px 14px",
        background: "rgba(15, 21, 48, 0.7)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        borderStyle: "solid",
        borderWidth: 1,
        borderColor: "rgba(0, 229, 255, 0.45)",
        borderRadius: 14,
        boxShadow:
          "0 10px 24px -8px rgba(8, 10, 22, 0.5), 0 0 18px rgba(124, 92, 255, 0.25) inset",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 4,
        }}
      >
        <span style={{ fontSize: 16 }}>🛡</span>
        <span
          style={{
            fontSize: 10,
            letterSpacing: 3,
            fontWeight: 800,
            color: "#00e5ff",
            textTransform: "uppercase",
            fontFamily: "ui-monospace, 'JetBrains Mono', Menlo, monospace",
          }}
        >
          Cyber Hero
        </span>
      </div>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: "rgba(8, 10, 22, 0.55)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, #7df0ff, #ffd158, #7c5cff)",
            borderRadius: 999,
            transition: "width 0.6s cubic-bezier(0.16,1,0.3,1)",
            boxShadow: "0 0 12px rgba(124, 92, 255, 0.55)",
          }}
        />
      </div>
    </div>
  );
}

/* ───────────────────────── VILLAIN BANNER ───────────────────────── */

function VillainBanner({
  name,
  hp,
  total,
  hpPct,
  hpGlowAnim,
  lowHP,
}: {
  name: string;
  hp: number;
  total: number;
  hpPct: number;
  hpGlowAnim?: string;
  lowHP: boolean;
}) {
  return (
    <div
      style={{
        flex: 1,
        maxWidth: 280,
        padding: "8px 14px",
        background: "rgba(15, 21, 48, 0.7)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        borderStyle: "solid",
        borderWidth: 1,
        borderColor: "rgba(124, 92, 255, 0.55)",
        borderRadius: 14,
        boxShadow:
          "0 10px 24px -8px rgba(8, 10, 22, 0.5), 0 0 18px rgba(255, 95, 179, 0.25) inset",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 4,
        }}
      >
        <span
          style={{
            fontSize: 10,
            letterSpacing: 3,
            fontWeight: 800,
            color: "#f4a89a",
            textTransform: "uppercase",
            fontFamily: "ui-monospace, 'JetBrains Mono', Menlo, monospace",
          }}
        >
          {name}
        </span>
        <span style={{ fontSize: 11, color: "#e8edff", fontWeight: 700, opacity: 0.85 }}>
          {hp}/{total}
        </span>
      </div>
      <div
        style={{
          height: 10,
          borderRadius: 999,
          background: "rgba(8, 10, 22, 0.55)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${hpPct}%`,
            height: "100%",
            background: lowHP
              ? "linear-gradient(90deg, #ff7a59, #ff5fb3)"
              : "linear-gradient(90deg, #ff7a59, #e89938, #ffd158)",
            borderRadius: 999,
            transition: "width 0.6s cubic-bezier(0.16,1,0.3,1)",
            boxShadow: "0 0 12px rgba(255, 95, 179, 0.5)",
            animation: hpGlowAnim,
          }}
        />
      </div>
    </div>
  );
}

/* ───────────────────────── HERO PORTRAIT ───────────────────────── */

function HeroPortrait({ phase }: { phase: Phase }) {
  void phase;
  return (
    <div
      style={{
        position: "relative",
        width: 130,
        height: 130,
        flexShrink: 0,
        animation: "baHeroFloat 2.6s ease-in-out infinite",
      }}
    >
      {/* Halo */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: -22,
          borderRadius: "50%",
          background:
            // Conic halo was warm gold + violet + warm gold - pulled
            // the two warm stops to cyan + neon-pink so the halo
            // sweeps cyan / violet / pink in palette.
            "conic-gradient(from 0deg, transparent 0deg, rgba(125, 240, 255, 0.55) 60deg, transparent 120deg, rgba(124, 92, 255, 0.45) 200deg, transparent 280deg, rgba(255, 95, 179, 0.5) 340deg, transparent 360deg)",
          filter: "blur(10px)",
          animation: "baHaloSpin 14s linear infinite",
          opacity: 0.7,
        }}
      />
      {/* Disc */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          overflow: "hidden",
          background: "#1a2147",
          boxShadow:
            "0 0 0 5px rgba(255, 230, 190, 0.85), 0 0 0 7px rgba(140, 70, 30, 0.6), 0 18px 36px -10px rgba(8, 10, 22, 0.7), 0 0 30px rgba(124, 92, 255, 0.5)",
        }}
      >
        <div
          role="img"
          aria-label="Cyber Hero"
          style={{
            width: "100%",
            height: "100%",
            backgroundImage: "url(/characters/heroic.png)",
            backgroundSize: "180% auto",
            backgroundPosition: "center 18%",
            backgroundRepeat: "no-repeat",
          }}
        />
      </div>
      {/* Name plate */}
      <div
        style={{
          position: "absolute",
          bottom: -22,
          left: "50%",
          transform: "translateX(-50%)",
          padding: "3px 14px",
          background: "rgba(15, 21, 48, 0.85)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          borderStyle: "solid",
          borderWidth: 1,
          borderColor: "rgba(0, 229, 255, 0.55)",
          borderRadius: 999,
          color: "#c5cdf0",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: 2.5,
        }}
      >
        HERO
      </div>
    </div>
  );
}

/* ───────────────────────── BOSS PORTRAIT ───────────────────────── */

function BossPortrait({
  bossImage,
  bossName,
  bossAnimation,
  bossHitKey,
  damageKey,
  attackWaveKey,
  bossDefeated,
  lowHP,
}: {
  bossImage?: string;
  bossName: string;
  bossAnimation: string;
  bossHitKey: number;
  damageKey: number;
  attackWaveKey: number;
  bossDefeated: boolean;
  lowHP: boolean;
}) {
  void bossDefeated;
  void lowHP;
  return (
    <div
      key={`boss-${bossHitKey}-anim`}
      style={{
        position: "relative",
        width: 140,
        height: 140,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        animation: bossHitKey
          ? `baBossHitShake 0.3s ease, ${bossAnimation}`
          : bossAnimation,
        willChange: "transform, filter, opacity",
      }}
    >
      {/* Ember halo */}
      <span
        aria-hidden
        style={{
          position: "absolute",
          inset: -18,
          borderRadius: "50%",
          background:
            "radial-gradient(circle at 50% 50%, rgba(255, 95, 179, 0.45) 0%, rgba(255, 95, 179, 0.15) 50%, transparent 75%)",
          filter: "blur(10px)",
        }}
      />
      {/* Disc frame */}
      <div
        style={{
          position: "relative",
          width: 130,
          height: 130,
          borderRadius: "50%",
          overflow: "hidden",
          background: "#3a1a3e",
          boxShadow:
            // Was warm-brown + warm-rose double rim - pulled to cyan +
            // cosmic-violet rim so the boss portrait reads as a cyber
            // adversary not a Pixar antagonist.
            "0 0 0 5px rgba(125, 240, 255, 0.7), 0 0 0 7px rgba(124, 92, 255, 0.85), 0 18px 36px -10px rgba(8, 10, 22, 0.75), 0 0 28px rgba(255, 95, 179, 0.45)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {bossImage ? (
          <Image
            src={bossImage}
            alt={bossName}
            width={120}
            height={120}
            style={{
              objectFit: "cover",
              width: "180%",
              height: "auto",
              objectPosition: "center 18%",
            }}
          />
        ) : (
          <FallbackRaccoon size={120} />
        )}
      </div>
      {damageKey > 0 && (
        <div
          key={`dmg-${damageKey}`}
          style={{
            position: "absolute",
            top: -8,
            left: "50%",
            transform: "translateX(-50%)",
            color: "#00e5ff",
            fontWeight: 800,
            fontSize: 22,
            textShadow:
              "0 0 12px rgba(124, 92, 255, 0.7), 0 2px 4px rgba(8, 10, 22, 0.5)",
            animation: "baDamageFloat 0.8s ease-out forwards",
            pointerEvents: "none",
          }}
          aria-hidden
        >
          -1 HP
        </div>
      )}
      {attackWaveKey > 0 && (
        <div
          key={`wave-${attackWaveKey}`}
          aria-hidden
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: 130,
            height: 130,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(255, 95, 179, 0.5) 0%, transparent 70%)",
            pointerEvents: "none",
            animation: "baWavePulse 1s ease-out forwards",
            willChange: "transform, opacity",
          }}
        />
      )}
      {/* Name plate */}
      <div
        style={{
          position: "absolute",
          bottom: -22,
          left: "50%",
          transform: "translateX(-50%)",
          padding: "3px 14px",
          background: "rgba(15, 21, 48, 0.85)",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
          borderStyle: "solid",
          borderWidth: 1,
          borderColor: "rgba(244, 168, 154, 0.55)",
          borderRadius: 999,
          color: "#f4a89a",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: 2.5,
          whiteSpace: "nowrap",
        }}
      >
        RACCOON
      </div>
    </div>
  );
}

// Stage 2 mid-fight QTE. Rendered when phase === "rage-qte" right after
// the boss first dips below 50%. Three phishing envelopes streak across
// the arena one at a time. Kid taps the active one inside ~1.4s. After
// 3 slots resolve (hit or miss), onDone fires and the fight resumes.
type RageSlotState = "hit" | "miss" | null;

function RageQTE({ onDone }: { onDone: () => void }) {
  const TOTAL = 3;
  const [slot, setSlot] = useState(0);
  const [hits, setHits] = useState(0);
  const [tapped, setTapped] = useState<RageSlotState[]>([null, null, null]);
  const doneFiredRef = useRef(false);

  useEffect(() => {
    if (slot >= TOTAL) {
      if (doneFiredRef.current) return;
      doneFiredRef.current = true;
      const t = setTimeout(onDone, 700);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      setTapped((prev) => {
        const next = [...prev];
        if (next[slot] === null) next[slot] = "miss";
        return next;
      });
      try { playSound("wrong"); } catch {}
      setSlot((s) => s + 1);
    }, 1400);
    return () => clearTimeout(t);
  }, [slot, onDone]);

  const tap = useCallback(() => {
    setSlot((currentSlot) => {
      if (currentSlot >= TOTAL) return currentSlot;
      setTapped((prev) => {
        const next = [...prev];
        if (next[currentSlot] !== null) return prev;
        next[currentSlot] = "hit";
        return next;
      });
      setHits((h) => h + 1);
      try { playSound("hitImpact"); } catch {}
      return currentSlot + 1;
    });
  }, []);

  return (
    <div
      style={{
        position: "relative",
        textAlign: "center",
        padding: "10px 8px 18px",
        animation: "baEnrageShake 0.45s ease-in-out infinite",
      }}
    >
      {/* Streaking envelope tracers behind the targets */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          overflow: "hidden",
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            style={{
              position: "absolute",
              top: `${20 + i * 18}%`,
              left: 0,
              right: 0,
              fontSize: 22,
              filter: "drop-shadow(0 0 8px rgba(239,68,68,0.5))",
              animation: `baRageEnvelopeStreak ${1.6 + (i % 2) * 0.4}s ease-in-out ${i * 0.35}s infinite`,
            }}
          >
            ✉️
          </span>
        ))}
      </div>

      <h3
        style={{
          position: "relative",
          fontSize: 22,
          fontWeight: 900,
          color: "#ff5fb3",
          margin: "0 0 6px",
          textShadow: "0 0 14px rgba(255,95,179,0.55)",
          letterSpacing: 1,
        }}
      >
        🦝 RACCOON IS FURIOUS!
      </h3>
      <p
        style={{
          position: "relative",
          color: "#c5cdf0",
          fontSize: 13,
          margin: "0 0 16px",
          opacity: 0.85,
        }}
      >
        He's hurling phishing emails - TAP to swat them away!
      </p>

      <div
        style={{
          position: "relative",
          display: "flex",
          gap: 14,
          justifyContent: "center",
          alignItems: "center",
          marginBottom: 12,
        }}
      >
        {[0, 1, 2].map((i) => {
          const status = tapped[i];
          const isActive = i === slot;
          return (
            <button
              key={i}
              onClick={isActive ? tap : undefined}
              disabled={!isActive}
              aria-label={`Phishing email ${i + 1}`}
              style={{
                width: 64,
                height: 64,
                borderRadius: 14,
                border:
                  status === "hit"
                    ? "2px solid #7eff97"
                    : status === "miss"
                      ? "2px solid #ef4444"
                      : isActive
                        ? "2px solid #ffb347"
                        : "2px solid rgba(255,255,255,0.12)",
                background:
                  status === "hit"
                    ? "rgba(126,255,151,0.22)"
                    : status === "miss"
                      ? "rgba(239,68,68,0.18)"
                      : isActive
                        ? "rgba(255,179,71,0.18)"
                        : "rgba(255,255,255,0.04)",
                fontSize: 32,
                cursor: isActive ? "pointer" : "default",
                animation: isActive ? "baRagePulse 0.6s ease-in-out infinite" : "none",
                color: "#fff",
                transition: "all 0.2s ease",
                padding: 0,
              }}
            >
              {status === "hit" ? "✅" : status === "miss" ? "❌" : "✉️"}
            </button>
          );
        })}
      </div>
      <div
        style={{
          position: "relative",
          fontSize: 12,
          color: "#a0ffb0",
          fontFamily: "ui-monospace, monospace",
          letterSpacing: 1,
        }}
      >
        SWATTED {hits} / {TOTAL}
      </div>
    </div>
  );
}
