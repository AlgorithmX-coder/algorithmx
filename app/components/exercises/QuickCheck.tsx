"use client";
import { useLessonWeek } from "@/app/components/lesson/LessonWeekContext";
import { weekCharacterSrc, fallbackToShared } from "@/app/lib/weekCharacters";

/**
 * QuickCheck — the "Prove it" beat that closes every concept loop.
 *
 * Short (≤40s), unsupported retrieval: one question, no hints, an instant
 * "you've got it!" win. NOT a quiz screen — it's a snappy, juicy mini-beat.
 * Four flavours via `mode`, so five of these in a row never feel the same:
 *
 *   finish — complete the rule  ("Keep it ___")
 *   speed  — beat the counter   (urgency bar, never hard-fails for kids)
 *   lie    — catch the Raccoon's claim (TRUE / FALSE)
 *   recall — one-tap "which?"
 *   order  — PUT-IN-ORDER: tap the step tiles in sequence (authored
 *            choices order = the correct sequence; display is shuffled)
 *
 * Premium by default (the "nothing flat" rule): cosmic backdrop with drifting
 * glow orbs, spring-in prompt, glowing tap chips, green flash + confetti +
 * STAMP on correct, gentle shake + nudge on wrong (retry, never punished).
 * Respects comfort mode via useMotionIntensity.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  useExerciseFeedback,
  useGameAudio,
  useMotionIntensity,
} from "@/app/lib/gameEngine";
import { correctAnswerBurst } from "@/app/lib/celebrations";
import ExerciseFrame from "@/app/components/lesson/ExerciseFrame";
import PixIcon from "@/app/components/lesson/PixIcon";
import InfoNarration from "@/app/components/lesson/InfoNarration";
import { useLessonTheme } from "@/app/components/lesson/LessonThemeContext";
import { WorldBackdrop } from "@/app/components/game/missionWorldStyles";
import { useVerdictVoice } from "@/app/components/lesson/VerdictVoice";

export type QuickCheckMode = "finish" | "speed" | "lie" | "recall" | "order";

export interface QuickCheckChoice {
  text: string;
  isCorrect: boolean;
  /**
   * Sarah's reason for THIS choice (owner 2026-09-12: every verdict is spoken
   * with its why). A wrong choice: "Not quite." + why it is wrong, without
   * giving the answer away. The correct choice: "That's right!" + why, used
   * only when the check has no teachNarration. Not used in `order` mode
   * (the screen-level nudge speaks there).
   */
  why?: string;
}

export interface QuickCheckProps {
  mode: QuickCheckMode;
  /** The question. For `finish` use an underscore blank, e.g. "Keep it ___". */
  prompt: string;
  choices: QuickCheckChoice[];
  /** For `lie` mode: the Raccoon's bogus claim shown in his speech bubble. */
  raccoonLine?: string;
  /** Praise line on correct (defaults per mode). */
  praise?: string;
  /** Gentle nudge on wrong (defaults generic). */
  nudge?: string;
  /** `order` mode: spoken on a wrong tap once a step is ALREADY placed, where
   *  `nudge` would contradict the screen because it only ever describes the
   *  FIRST step. Must be true at any mid-point, since it is one recorded clip. */
  nudgeNext?: string;
  /** `speed` mode urgency window, ms. Cosmetic — never hard-fails. */
  speedMs?: number;
  /**
   * Optional spoken teacher explanation (Sarah), read aloud on a CORRECT
   * answer — the "here's WHY, and why it helps you" moment. When present, the
   * beat shows the explanation + a "Got it!" button instead of auto-advancing.
   */
  teachNarration?: { speaker?: "adam" | "layla"; lines: string[] };
  /**
   * Show each choice's spoken `why` on screen as well: in place of the nudge
   * on a wrong pick, and in place of the praise on the right one. The reason
   * is then read as well as heard. Used by the extension reflections. Ignored
   * in `order` mode.
   */
  showWhy?: boolean;
  onComplete: (score: number) => void;
  onCorrect?: () => void;
  onWrong?: () => void;
}

const MODE_LABEL: Record<QuickCheckMode, string> = {
  finish: "Finish the rule",
  speed: "Speed round",
  lie: "True or false?",
  recall: "Quick question",
  order: "Put it in order",
};

const ACCENTS = ["#00e5ff", "#7c5cff", "#7eff97", "#ffd158"];

// Themed 3D icon that fronts each prove-it beat (no characters — matches the
// exercise redesign). The short line still poses the challenge.
const MODE_ICON: Record<Exclude<QuickCheckMode, "lie">, string> = {
  finish: "🎯",
  speed: "⚡",
  recall: "🧠",
  order: "🔢",
};
const MODE_HERALD: Record<
  Exclude<QuickCheckMode, "lie">,
  { speaker: "adam" | "layla"; line: string }
> = {
  finish: { speaker: "layla", line: "Can you finish the rule?" },
  speed: { speaker: "adam", line: "Quick! Beat the clock!" },
  recall: { speaker: "layla", line: "Do you remember this one?" },
  order: { speaker: "adam", line: "Tap the steps in the right order!" },
};

// Fisher-Yates. The authored choices often list the correct answer first,
// which teaches "just tap the first one" — so we shuffle once per mount.
function shuffleChoices<T>(arr: T[]): T[] {
  if (arr.length < 2) return arr.slice();
  // Re-draw until the result differs from the authored order. That order is
  // the ANSWER - the correct sequence in `order` mode, the correct choice
  // first in the others - so handing it back gives the game away. An unguarded
  // Fisher-Yates returns it 1 run in 6 on a three-item list, which is what was
  // reported as "these steps were already in order" (UAT W11 3b).
  for (let attempt = 0; attempt < 8; attempt++) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.some((v, i) => v !== arr[i])) return out;
  }
  // Pathologically unlucky: rotate, which is never the identity for n >= 2.
  const out = arr.slice();
  out.push(out.shift() as T);
  return out;
}

export default function QuickCheck({
  mode,
  prompt,
  choices,
  raccoonLine,
  praise,
  nudge,
  nudgeNext,
  speedMs = 5000,
  teachNarration,
  showWhy = false,
  onComplete,
  onCorrect,
  onWrong,
}: QuickCheckProps) {
  const audio = useGameAudio();
  // Cohesion: on a themed week, every answer chip uses the ONE week accent
  // instead of the cyan/violet/green/amber rainbow (un-themed weeks keep it).
  const themeAccent = useLessonTheme()?.accent;
  const hasTeach = !!teachNarration && teachNarration.lines.length > 0;
  // Spoken verdicts (owner 2026-09-12): Sarah says right/wrong AND why, and the
  // check waits for her before it advances or lets the child retry.
  const verdict = useVerdictVoice();
  const advancedRef = useRef(false);
  const advance = () => {
    if (advancedRef.current) return;
    advancedRef.current = true;
    onComplete(1);
  };
  const fx = useExerciseFeedback();
  const intensity = useMotionIntensity();
  const week = useLessonWeek();
  const reduce = intensity < 1;

  const [solved, setSolved] = useState(false);
  const [wrongKey, setWrongKey] = useState(0); // bump to shake the picked wrong chip
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [nudgeText, setNudgeText] = useState<string | null>(null);
  // order mode: indices (into shuffledChoices) locked in so far, in tap order
  const [placed, setPlaced] = useState<number[]>([]);
  // speed urgency: 1 → 0 over speedMs, cosmetic only
  const [urgency, setUrgency] = useState(1);
  const startedRef = useRef(false);

  useEffect(() => {
    if (mode !== "speed" || reduce || solved) return;
    startedRef.current = true;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const left = Math.max(0, 1 - (now - t0) / speedMs);
      setUrgency(left);
      if (left > 0 && !solved) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, reduce, solved, speedMs]);

  const onCorrectFire = () => {
    if (solved) return;
    setSolved(true);
    setNudgeText(null);
    /* ONE success sound, not two.
     *
     * Owner, 2026-10-17, on this screen: "I hear a very weird sound. Before
     * Emma starts speaking, what is that and how did it turn up?"
     *
     * `audio.correct()` played correct.mp3 and `correctAnswerBurst()` on the
     * very next line played it AGAIN. Two copies of a one-second sample
     * starting milliseconds apart comb-filter against each other, which is
     * the metallic ring - and it lands immediately before a quiet spoken
     * verdict, which is where it is most audible.
     *
     * The burst keeps the sound: fourteen other callers rely on it for
     * theirs. The duplicate here is the one that goes. */
    void correctAnswerBurst();
    onCorrect?.();
    // With a spoken teacher explanation, wait on the "Got it!" button so the
    // child actually hears WHY it's right (the teach opens with the praise).
    // Otherwise Sarah says "That's right!" + the correct choice's why, then
    // the check moves on.
    if (!hasTeach) {
      const right = choices.find((c) => c.isCorrect);
      verdict.say("right", right?.why ?? null, () => window.setTimeout(advance, reduce ? 200 : 500));
    }
  };

  // Wrong pick: shake + nudge on screen as before, and Sarah says "Not quite."
  // + why THAT choice is wrong (falls back to the nudge). The narration guard
  // holds the screen while she speaks; the child retries when she has finished.
  const wrongPick = (i: number) => {
    audio.wrong();
    setWrongIdx(i);
    setWrongKey((k) => k + 1);
    // Order mode: the authored nudge only describes the FIRST step, so once a
    // step is placed it misleads ("what is the very FIRST thing?" when the child
    // has already done it). Name the step they just landed and ask for the next.
    // Text-only by design: a line built at runtime can never be a recorded clip.
    const nudgeLine =
      mode === "order" && placed.length > 0
        ? `"${choices[placed.length - 1].text}" is done. What comes next?`
        : showWhy && mode !== "order" && shuffledChoices[i].why
          ? (shuffledChoices[i].why as string)
          : nudge ?? defaultNudge(mode);
    setNudgeText(nudgeLine);
    onWrong?.();
    // Only an AUTHORED nudge is spoken as the fallback (the default nudges
    // already start with "Not quite", which would double the lead).
    // Order mode, mid-sequence: the authored `nudge` only ever describes the
    // FIRST step, so speaking it after a step is placed contradicts the line
    // on screen (Abdullah, W4 5a). `nudgeNext` is the authored, recordable
    // line that stays true at any point. Weeks that author no nudge still
    // speak nothing here, exactly as before.
    const spoken =
      mode === "order"
        ? (placed.length > 0 ? nudgeNext ?? null : nudge ?? null)
        : shuffledChoices[i].why ?? nudge ?? null;
    verdict.say("wrong", spoken);
  };

  const handlePick = (i: number) => {
    if (solved || verdict.speaking) return;
    if (mode === "order") {
      if (placed.includes(i)) return;
      // The authored `choices` order IS the correct sequence; compare the
      // tapped tile against the next expected step by text identity.
      const expected = choices[placed.length];
      if (shuffledChoices[i].text === expected.text) {
        const next = [...placed, i];
        setPlaced(next);
        setWrongIdx(null);
        setNudgeText(null);
        if (next.length === choices.length) {
          onCorrectFire();
        } else {
          audio.tap();
        }
      } else {
        wrongPick(i);
      }
      return;
    }
    if (shuffledChoices[i].isCorrect) {
      onCorrectFire();
    } else {
      wrongPick(i);
    }
  };

  const orbs = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) => ({
        x: [8, 78, 30, 62, 46][i],
        y: [18, 24, 70, 64, 44][i],
        s: [220, 180, 260, 200, 150][i],
        c: ACCENTS[i % ACCENTS.length],
        d: 9 + i * 2,
      })),
    []
  );

  // Shuffle once per mount so the correct answer isn't predictably first.
  const shuffledChoices = useMemo(() => shuffleChoices(choices), [choices]);

  // Sarah reads the challenge aloud when the Prove-it appears. For `finish`
  // (fill-in-the-blank) she must NOT read the gapped sentence - it came out as
  // the broken "...proves it's blank" - so she gives a clean instruction and the
  // child reads the sentence + word choices on screen. Other modes read the real
  // question. Stable array so re-renders (e.g. speed mode's urgency ticker) don't
  // churn InfoNarration. speaker="adam" = Sarah, matching the manifest.
  const promptLines = useMemo(
    () =>
      mode === "finish"
        ? ["Can you finish the rule?"]
        : [prompt.replace(/_{2,}/g, "blank")],
    [prompt, mode],
  );

  // render the prompt with the blank emphasised for `finish`
  //
  // The blank is glued to the word that follows it. Week 5 asks "If someone is
  // mean to you, it's ___ your fault." and at the owner's 1414px window it
  // wrapped straight after the blank, so the screen read:
  //
  //     If someone is mean to you, it's ____
  //     your fault.
  //
  // A child sees a finished sentence ending in a gap, and "your fault." sitting
  // underneath as its own line - the opposite of what the rule teaches. The
  // blank must never be the last thing on a line while words still follow it.
  //
  // Only the break immediately after the blank is suppressed, so the rest of
  // the sentence wraps normally. Five weeks have words after the blank (4, 5,
  // 6, 8, 15); the others end on it, where this changes nothing.
  //
  // The right-hand margin comes OFF when the next character is punctuation.
  // Seen at stage 7b, 26 October 2026, on weeks 1 and 2 - the two whose
  // sentences END on the blank: "A password proves it's ___." and "If you're
  // not sure, ___." rendered with the full stop sitting 6px clear, reading as
  // a floating dot rather than the end of a sentence. The gap PREDATES the
  // glue above (it arrived with #539, and the glue only wrapped the same
  // markup), so this is an old defect that no gate had an assertion for and
  // thirty frames in front of a person caught.
  const promptNode = (() => {
    if (mode !== "finish" || !prompt.includes("___")) return prompt;
    const [before, after = ""] = prompt.split("___");
    const glue = /^(\s*\S+)([\s\S]*)$/.exec(after);
    const nextWord = glue ? glue[1] : after;
    const rest = glue ? glue[2] : "";
    /* Punctuation sits tight against what it closes. */
    const tightRight = /^[.,!?;:)]/.test(after);
    return (
      <>
        {before}
        <span style={{ whiteSpace: "nowrap" }}>
          <span
            style={{
              display: "inline-block",
              minWidth: 84,
              margin: tightRight ? "0 0 0 6px" : "0 6px",
              color: "#7df0ff",
              borderBottom: "3px solid #7df0ff",
              textShadow: "0 0 16px rgba(125,240,255,0.75)",
            }}
          >
            ____
          </span>
          {nextWord}
        </span>
        {rest}
      </>
    );
  })();

  return (
    <ExerciseFrame
      maxWidth={1100}
      padding={28}
      background="radial-gradient(120% 100% at 50% 0%, #131a3e 0%, #0c1230 45%, #060a1c 100%)"
      style={{ color: "#fff7e6", position: "relative", overflow: "hidden", isolation: "isolate" }}
    >
      {/* The week's world behind the prove-it (world weeks only) */}
      <WorldBackdrop intensity={0.34} />
      {/* Sarah reads the question aloud when the Prove-it appears (audio-only,
          visually hidden; the "tap to skip" guard still shows and holds the
          answers until the child has heard the question). */}
      <div aria-hidden style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", pointerEvents: "none" }}>
        <InfoNarration speaker="adam" lines={promptLines} accent="#7df0ff" />
      </div>

      {/* drifting glow orbs — depth so it never reads flat */}
      {!reduce &&
        orbs.map((o, i) => (
          <motion.div
            key={i}
            aria-hidden
            initial={{ opacity: 0 }}
            animate={{
              opacity: 0.62,
              x: [0, 14, -10, 0],
              y: [0, -12, 8, 0],
            }}
            transition={{ duration: o.d, repeat: Infinity, ease: "easeInOut" }}
            style={{
              position: "absolute",
              left: `${o.x}%`,
              top: `${o.y}%`,
              width: o.s,
              height: o.s,
              borderRadius: "50%",
              background: `radial-gradient(circle, ${o.c}42 0%, transparent 70%)`,
              filter: "blur(10px)",
              pointerEvents: "none",
            }}
          />
        ))}

      {/* speed urgency bar */}
      {mode === "speed" && !reduce && (
        <div
          style={{
            position: "relative",
            height: 6,
            borderRadius: 999,
            background: "rgba(255,255,255,0.08)",
            overflow: "hidden",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${urgency * 100}%`,
              background:
                urgency > 0.4
                  ? "linear-gradient(90deg,#7eff97,#00e5ff)"
                  : "linear-gradient(90deg,#ffd158,#ff5fb3)",
              borderRadius: 999,
              transition: "width 80ms linear, background 200ms ease",
            }}
          />
        </div>
      )}

      {/* PROVE IT badge */}
      <div style={{ textAlign: "center", position: "relative", zIndex: 2 }}>
        <motion.div
          initial={reduce ? false : { y: -10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "5px 16px",
            borderRadius: 999,
            border: "1px solid rgba(125,240,255,0.4)",
            background: "rgba(0,229,255,0.08)",
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 11,
            fontWeight: 800,
            letterSpacing: "0.22em",
            textTransform: "uppercase",
            color: "#7df0ff",
          }}
        >
          ◇ Prove it · {MODE_LABEL[mode]} ◇
        </motion.div>
      </div>

      {/* Raccoon claim (lie mode) */}
      {mode === "lie" && raccoonLine && (
        <motion.div
          initial={reduce ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.1 }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            justifyContent: "center",
            margin: "22px 0 6px",
            position: "relative",
            zIndex: 2,
          }}
        >
          {/* SCREEN-AUDIT: the REAL Hacker Raccoon makes his claim —
              character art, not an emoji chip. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={weekCharacterSrc(week ?? undefined, "raccoon", "taunt")}
            onError={fallbackToShared("raccoon", "taunt")}
            alt=""
            aria-hidden
            style={{
              height: 96,
              flexShrink: 0,
              objectFit: "contain",
              filter: "drop-shadow(0 0 16px rgba(192,132,252,0.5))",
            }}
          />
          <div
            style={{
              position: "relative",
              maxWidth: 520,
              padding: "14px 20px",
              borderRadius: 16,
              background: "rgba(192,132,252,0.12)",
              border: "1px solid rgba(192,132,252,0.45)",
              color: "#e9d5ff",
              fontStyle: "italic",
              fontSize: 20,
              fontWeight: 600,
              lineHeight: 1.35,
            }}
          >
            “{raccoonLine}”
          </div>
        </motion.div>
      )}

      {/* Challenge herald (finish / speed / recall) — a themed 3D icon + a
          short line poses the challenge (no characters). */}
      {mode !== "lie" && (
        <motion.div
          initial={reduce ? false : { scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.1 }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            justifyContent: "center",
            margin: "22px 0 6px",
            position: "relative",
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              flexShrink: 0,
              background: "#0c1230",
              boxShadow:
                "0 0 0 3px rgba(125,240,255,0.85), 0 0 0 5px rgba(124,92,255,0.45), 0 0 22px rgba(0,229,255,0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <PixIcon emoji={MODE_ICON[mode]} size={38} />
          </div>
          <div
            style={{
              position: "relative",
              maxWidth: 420,
              padding: "12px 18px",
              borderRadius: 16,
              background: "rgba(0,229,255,0.10)",
              border: "1px solid rgba(125,240,255,0.45)",
              color: "#dff6ff",
              fontWeight: 700,
              fontSize: 19,
              lineHeight: 1.3,
            }}
          >
            {MODE_HERALD[mode].line}
          </div>
        </motion.div>
      )}

      {/* Prompt */}
      <motion.h2
        initial={reduce ? false : { scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 22, delay: 0.15 }}
        style={{
          position: "relative",
          zIndex: 2,
          textAlign: "center",
          margin: "20px auto 6px",
          maxWidth: 720,
          fontSize: "clamp(1.8rem, 3.7vw, 2.5rem)",
          fontWeight: 900,
          lineHeight: 1.2,
          color: "#fff",
        }}
      >
        {promptNode}
      </motion.h2>

      {/* nudge / praise line — reserves space so chips don't jump */}
      <div
        style={{
          minHeight: 26,
          textAlign: "center",
          position: "relative",
          zIndex: 2,
          marginBottom: 18,
          fontSize: 17,
          fontWeight: 700,
          color: solved ? "#7eff97" : "#ff9bcb",
        }}
      >
        {solved
          ? (showWhy && mode !== "order" ? choices.find((c) => c.isCorrect)?.why : undefined) ??
            praise ??
            defaultPraise(mode)
          : nudgeText}
      </div>

      {/* Choices */}
      <div
        role="group"
        style={{
          position: "relative",
          zIndex: 2,
          // Two-up flow that CENTRES an odd last row (a lone third option used to
          // sit flush left under a two-column grid; Abdullah, W2 item 2a).
          display: mode === "order" ? "grid" : "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gridTemplateColumns: mode === "order" ? "1fr" : undefined,
          gap: 14,
          maxWidth: mode === "order" ? 480 : 640,
          margin: "0 auto",
        }}
      >
        {shuffledChoices.map((c, i) => {
          const accent = themeAccent ?? ACCENTS[i % ACCENTS.length];
          const isWrongPick = wrongIdx === i;
          const placedPos = mode === "order" ? placed.indexOf(i) : -1;
          const isSolvedRight =
            mode === "order" ? placedPos >= 0 : solved && c.isCorrect;
          return (
            <motion.button
              key={i}
              type="button"
              disabled={solved || placedPos >= 0}
              onClick={() => handlePick(i)}
              onPointerEnter={() => !solved && audio.hover()}
              animate={
                isWrongPick && !reduce
                  ? { x: [0, -8, 8, -6, 6, 0] }
                  : isSolvedRight && !reduce
                    ? { scale: [1, 1.06, 1] }
                    : {}
              }
              transition={{ duration: 0.4 }}
              whileHover={reduce || solved ? undefined : { y: -3 }}
              whileTap={solved ? undefined : { scale: 0.97 }}
              style={{
                position: "relative",
                minHeight: 72,
                // Half the row minus the gap, so two fit per row and a lone one centres.
                flex: mode === "order" ? undefined : "0 1 calc(50% - 7px)",
                padding: "16px 18px",
                borderRadius: 16,
                border: `2px solid ${
                  isSolvedRight ? "#7eff97" : `${accent}88`
                }`,
                background: isSolvedRight
                  ? "linear-gradient(160deg, rgba(126,255,151,0.30), rgba(126,255,151,0.10))"
                  : `linear-gradient(160deg, ${accent}28, ${accent}0c)`,
                color: "#fff",
                fontWeight: 800,
                fontSize: choices.length <= 2 ? 23 : 20,
                cursor: solved ? "default" : "pointer",
                fontFamily:
                  "ui-rounded, 'Fredoka', 'Quicksand', system-ui, sans-serif",
                boxShadow: isSolvedRight
                  ? `0 0 38px -2px #7eff97aa, inset 0 1px 0 rgba(255,255,255,0.30)`
                  : `0 12px 30px -16px ${accent}, inset 0 1px 0 rgba(255,255,255,0.16)`,
                opacity:
                  mode === "order"
                    ? 1
                    : solved && !c.isCorrect
                      ? 0.4
                      : 1,
                transition: "opacity 200ms ease, border-color 200ms ease",
              }}
            >
              {placedPos >= 0 && (
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 26,
                    height: 26,
                    marginRight: 10,
                    borderRadius: "50%",
                    background: "#7eff97",
                    color: "#06220f",
                    fontSize: 15,
                    fontWeight: 900,
                  }}
                >
                  {placedPos + 1}
                </span>
              )}
              {isSolvedRight && !reduce && (
                <motion.span
                  aria-hidden
                  initial={{ scale: 0.9, opacity: 0.7 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    inset: -2,
                    borderRadius: 18,
                    boxShadow: "0 0 0 2px #7eff97",
                    pointerEvents: "none",
                  }}
                />
              )}
              {isSolvedRight && mode !== "order" && (
                <span style={{ marginRight: 8, color: "#7eff97" }}>✓</span>
              )}
              {c.text}
            </motion.button>
          );
        })}
      </div>

      {/* shake keyframe key driver (force remount of the wrong chip animation) */}
      <span key={`qc-wrong-${wrongKey}`} style={{ display: "none" }} />

      {/* Teacher explanation on a CORRECT answer — Sarah says WHY it's right and
          why it helps, then the child taps on (no silent auto-advance). */}
      {solved && teachNarration && teachNarration.lines.length > 0 && (
        <motion.div
          initial={reduce ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          style={{
            position: "relative",
            zIndex: 3,
            maxWidth: 620,
            margin: "24px auto 0",
            textAlign: "left",
          }}
        >
          <InfoNarration
            lines={teachNarration.lines}
            speaker={teachNarration.speaker}
            accent="#7eff97"
          />
          <div style={{ textAlign: "center", marginTop: 10 }}>
            <button
              type="button"
              onClick={() => {
                audio.tap();
                advance();
              }}
              style={{
                border: "none",
                borderRadius: 14,
                padding: "12px 40px",
                fontSize: 17,
                fontWeight: 900,
                letterSpacing: 0.5,
                fontFamily: "'Space Grotesk', sans-serif",
                color: "#06220f",
                background: "linear-gradient(180deg, #8bffb0, #34d399)",
                boxShadow: "0 10px 26px rgba(52,211,153,0.4)",
                cursor: "pointer",
              }}
            >
              Got it! →
            </button>
          </div>
        </motion.div>
      )}

      {verdict.element}
      {fx.layer()}
    </ExerciseFrame>
  );
}

function defaultPraise(mode: QuickCheckMode): string {
  switch (mode) {
    case "lie":
      return "Nice! You spotted the trick! ✓";
    case "speed":
      return "Fast AND right! ✓";
    case "order":
      return "Every step in order! ✓";
    default:
      return "Got it! ✓";
  }
}

function defaultNudge(mode: QuickCheckMode): string {
  switch (mode) {
    case "lie":
      return "Look again, is that really true?";
    case "finish":
      return "Not quite, which word finishes the rule?";
    case "order":
      return "Hmm, what would you do FIRST?";
    default:
      return "Not quite, have another go!";
  }
}
