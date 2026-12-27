"use client";

/* The player for one Cyber Heroes week extension ("Power-Up").
 *
 * Same world, cast and look as the week: the week's theme and world art, the
 * Raccoon's threat card, and existing exercise engines played from the
 * extension's content file (app/lesson/extensions/weekN.ts). Order:
 *
 *   0      opener (the Raccoon's rematch)
 *   1..3   the three challenges
 *   4      the reflection card
 *   5..9   the five reflection questions
 *   10     the finish
 *
 * It NEVER counts. Nothing here calls the week's progress hook, awards XP, or
 * touches stars, badges, stickers or unlocks. The engines run inside
 * BonusPlayProvider, which leaves out anything that looks like a reward
 * (star rows, accuracy, "+25 XP"). Finishing records only "Week N extension
 * done" through finishHeroesExtension, tried up to three times.
 *
 * Save and resume: the place (which challenge or question) is saved to the
 * account in the shared ResumePoint, course "heroes-ext", unit "ext-<week>",
 * on every move from the first challenge to the last question. The saved
 * state carries a fingerprint of the extension's content; when the content
 * has changed since, the save is ignored and the extension starts from the
 * top. The week's own save is never touched. */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ComfortModeProvider } from "@/app/lib/comfortMode";
import { LessonThemeContext } from "@/app/components/lesson/LessonThemeContext";
import { LessonWeekContext } from "@/app/components/lesson/LessonWeekContext";
import { BonusPlayProvider } from "@/app/components/lesson/BonusPlayContext";
import LessonStage, { LESSON_BOTTOM_PAD, LESSON_HUD_HEIGHT } from "@/app/components/lesson/LessonStage";
import RaccoonThreatScene from "@/app/components/lesson/RaccoonThreatScene";
import InfoScene from "@/app/components/lesson/InfoScene";
import InfoNarration, { stopAllSpokenAudio } from "@/app/components/lesson/InfoNarration";
import { resetVerdictMemory } from "@/app/components/lesson/VerdictVoice";
import LessonHomeButton from "@/app/components/lesson/LessonHomeButton";
import GameButton from "@/app/components/lesson/GameButton";
import PixIcon from "@/app/components/lesson/PixIcon";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import ExerciseErrorBoundary from "@/app/components/ExerciseErrorBoundary";
import WeakSorter from "@/app/components/exercises/WeakSorter";
import PasscodeForge from "@/app/components/exercises/PasscodeForge";
import ReplyCards from "@/app/components/exercises/ReplyCards";
import QuickCheck from "@/app/components/exercises/QuickCheck";
import { WorldBackdrop } from "@/app/components/game/missionWorldStyles";
import { WEEK_THEMES } from "@/app/lesson/weekContent/weekThemes";
import { MISSION_MAP_HREF } from "@/app/lib/lessonLeave";
import { playSound } from "@/app/lib/sounds";
import { useResumePoint } from "@/app/lib/useResumePoint";
import { finishHeroesExtension, type FinishHeroesExtensionResult } from "@/app/lib/heroesExtension.actions";
import { extensionFor, extensionResumeUnit } from "@/app/lesson/extensions";
import type { ChallengeScreen, HeroesExtension } from "@/app/lesson/extensions/types";
import { OPENER, FIRST_CHALLENGE, REFLECTION_INTRO, FIRST_QUESTION, FINISH, contentFingerprint, resumeStepToOffer, type Stored } from "./resumeState";
import "./extension.css";

const LAST_WEEK = 20;
type Filing = "saving" | "saved" | "failed";

/** The words for a step: the resume card, the save label and a problem report. */
export function stepLabel(ext: HeroesExtension, step: number): string {
  if (step === OPENER) return "The Raccoon's Rematch";
  if (step >= FIRST_CHALLENGE && step < REFLECTION_INTRO) return ext.challenges[step - FIRST_CHALLENGE]?.label ?? "a challenge";
  if (step === REFLECTION_INTRO) return "Power Check";
  if (step >= FIRST_QUESTION && step < FINISH) return `Power Check, question ${step - FIRST_QUESTION + 1} of ${ext.reflection.length}`;
  return "the finish";
}

async function finishWithRetry(week: number): Promise<FinishHeroesExtensionResult | null> {
  let last: FinishHeroesExtensionResult | null = null;
  for (let i = 0; i < 3; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1200 * i));
    try {
      last = await finishHeroesExtension(week);
      if (last.ok || last.reason === "unauthenticated" || last.reason === "invalid") return last;
    } catch {
      last = null;
    }
  }
  return last;
}

export default function ExtensionPlayer({ week }: { week: number }) {
  const ext = extensionFor(week);
  return (
    <ComfortModeProvider>
      <LessonThemeContext.Provider value={WEEK_THEMES[week] ?? null}>
        <LessonWeekContext.Provider value={week}>
          <BonusPlayProvider value={true}>{ext ? <Player week={week} ext={ext} /> : null}</BonusPlayProvider>
        </LessonWeekContext.Provider>
      </LessonThemeContext.Provider>
    </ComfortModeProvider>
  );
}

function Player({ week, ext }: { week: number; ext: HeroesExtension }) {
  const router = useRouter();
  const theme = WEEK_THEMES[week] ?? null;
  const accent = theme?.accent ?? "#7df0ff";
  const fingerprint = useMemo(() => contentFingerprint(ext), [ext]);
  const rp = useResumePoint<unknown>("heroes-ext", extensionResumeUnit(week));
  const [choice, setChoice] = useState<"carry" | "fresh" | null>(null);
  const [step, setStep] = useState(OPENER);
  /* Once play starts the resume card is never offered again: saving a step
     updates rp.point, and on a first play (no choice made) that would
     otherwise bring the card back up in the middle of the game. */
  const [started, setStarted] = useState(false);
  const [filing, setFiling] = useState<Filing | null>(null);
  const finishing = useRef(false);
  const saveRef = useRef(rp.save);
  useEffect(() => {
    saveRef.current = rp.save;
  });

  // Leaving the page cuts the voice, as a week does.
  useEffect(() => () => stopAllSpokenAudio(), []);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    setFiling("saving");
    const res = await finishWithRetry(week);
    finishing.current = false;
    if (res?.ok) {
      setFiling("saved");
      void rp.clear();
      return;
    }
    setFiling("failed");
  }, [week, rp]);

  const go = useCallback(
    (to: number) => {
      stopAllSpokenAudio();
      resetVerdictMemory();
      playSound("transition");
      const next = Math.max(OPENER, Math.min(FINISH, to));
      setStarted(true);
      setStep(next);
      if (next >= FIRST_CHALLENGE && next < FINISH) {
        saveRef.current({ hx: 1, v: fingerprint, step: next } satisfies Stored, stepLabel(ext, next));
      }
      if (next === FINISH) void finish();
      if (typeof window !== "undefined") window.scrollTo({ top: 0 });
    },
    [ext, fingerprint, finish],
  );

  if (rp.status === "loading") {
    return <div className="hxt" data-busy="" aria-busy="true" style={{ background: theme?.deepBg ?? "#05061a" }} />;
  }

  const savedStep = rp.point ? resumeStepToOffer({ choice, started, state: rp.point.state, fingerprint }) : null;
  if (savedStep !== null) {
    return (
      <div className="hxt" data-view="resume" style={{ background: theme?.deepBg ?? "#05061a", ["--hxt-acc" as string]: accent }}>
        <div className="hxt-resume" role="dialog" aria-modal="true" aria-labelledby="hxt-resume-h">
          <div className="k">{ext.shortTitle}</div>
          <h1 id="hxt-resume-h">Welcome back, Cyber Hero!</h1>
          <p>
            Last time you were on <strong>{stepLabel(ext, savedStep)}</strong>.
          </p>
          <button
            type="button"
            className="hxt-btn"
            data-kind="primary"
            autoFocus
            onClick={() => {
              setChoice("carry");
              setStep(savedStep);
            }}
          >
            Carry on where you left off
          </button>
          <button
            type="button"
            className="hxt-btn"
            data-kind="ghost"
            onClick={async () => {
              await rp.clear();
              setChoice("fresh");
              setStep(OPENER);
            }}
          >
            Start the Power-Up again
          </button>
        </div>
      </div>
    );
  }

  const playing = step >= FIRST_CHALLENGE && step !== REFLECTION_INTRO && step < FINISH;
  const stage = step < FIRST_CHALLENGE ? 0 : step < REFLECTION_INTRO ? step : step < FINISH ? 4 : 5;
  const STAGES = [...ext.challenges.map((c) => c.label), "Power Check"];

  return (
    <div className="hxt" data-step={step} style={{ background: theme?.deepBg ?? "#05061a", ["--hxt-acc" as string]: accent }}>
      <header className="hxt-bar" style={{ height: LESSON_HUD_HEIGHT }}>
        <div className="hxt-name">
          <PixIcon emoji="⚡" size={26} />
          <span className="t">
            <b>{ext.shortTitle}</b>
            <small>Bonus</small>
          </span>
        </div>
        <ol className="hxt-stages" aria-label="Your Power-Up so far">
          {STAGES.map((label, i) => (
            <li key={label} data-s={stage > i + 1 ? "done" : stage === i + 1 ? "here" : "todo"}>
              <span className="d" aria-hidden="true" />
              <span className="l">{label}</span>
            </li>
          ))}
        </ol>
        <div className="hxt-acts">
          <ReportProblem
            course="heroes"
            look="heroes"
            accent={accent}
            compact="always"
            lifted
            place={() => `${ext.shortTitle}, ${stepLabel(ext, step)}`}
          />
          <LessonHomeButton confirm={playing} accent={accent} lifted />
        </div>
      </header>

      <main
        className="hxt-main"
        style={{
          paddingTop: LESSON_HUD_HEIGHT,
          paddingBottom: `max(${LESSON_BOTTOM_PAD}px, env(safe-area-inset-bottom, 0px))`,
        }}
      >
        <ExerciseErrorBoundary key={step} onSkip={() => go(step + 1)}>
          <StepView ext={ext} week={week} step={step} filing={filing} go={go} retry={() => void finish()} onLeave={(href) => router.push(href)} />
        </ExerciseErrorBoundary>
      </main>
    </div>
  );
}

function StepView({
  ext,
  week,
  step,
  filing,
  go,
  retry,
  onLeave,
}: {
  ext: HeroesExtension;
  week: number;
  step: number;
  filing: Filing | null;
  go: (to: number) => void;
  retry: () => void;
  onLeave: (href: string) => void;
}) {
  if (step === OPENER) {
    return (
      <LessonStage bg="linear-gradient(180deg, #0e0a24 0%, #060a1c 100%)">
        <RaccoonThreatScene raccoonLine={ext.opener.raccoonLine} title={ext.opener.title} narration={ext.opener.narration} onNext={() => go(FIRST_CHALLENGE)} />
      </LessonStage>
    );
  }
  if (step >= FIRST_CHALLENGE && step < REFLECTION_INTRO) {
    const c = ext.challenges[step - FIRST_CHALLENGE];
    return <Challenge screen={c.screen} onDone={() => go(step + 1)} />;
  }
  if (step === REFLECTION_INTRO) {
    const r = ext.reflectionIntro;
    return (
      <LessonStage bg="linear-gradient(180deg, #0a1020 0%, #060a1c 100%)">
        <InfoScene
          title={r.title}
          content={r.content}
          bullets={r.bullets}
          bulletIcons={r.bulletIcons}
          emblem={r.emblem}
          narration={r.narration}
          onNext={() => go(FIRST_QUESTION)}
        />
      </LessonStage>
    );
  }
  if (step >= FIRST_QUESTION && step < FINISH) {
    const n = step - FIRST_QUESTION;
    const q = ext.reflection[n];
    return (
      <LessonStage bg="linear-gradient(180deg, #060a1c 0%, #131a3e 100%)">
        <div className="hxt-q">
          <div className="hxt-qk">
            Power Check · {n + 1} of {ext.reflection.length} · <b>{q.power}</b>
          </div>
          <QuickCheck mode={q.mode} prompt={q.prompt} choices={q.choices} showWhy onComplete={() => go(step + 1)} />
        </div>
      </LessonStage>
    );
  }
  return <Finish ext={ext} week={week} filing={filing} retry={retry} onLeave={onLeave} />;
}

function Challenge({ screen, onDone }: { screen: ChallengeScreen; onDone: () => void }) {
  if (screen.type === "weakSorter") {
    return (
      <LessonStage bg="linear-gradient(180deg, #050a1a 0%, #1a1033 100%)">
        <WeakSorter
          reasons={screen.reasons}
          items={screen.items}
          hints={screen.hints}
          introTitle={screen.introTitle}
          introWelcome={screen.introWelcome}
          introSubtitle={screen.introSubtitle}
          introNarration={screen.narration}
          threat={screen.threat}
          completeNarration={screen.completeNarration}
          onComplete={onDone}
        />
      </LessonStage>
    );
  }
  if (screen.type === "passcodeForge") {
    return (
      <LessonStage bg="linear-gradient(180deg, #1c0f06 0%, #33200d 100%)">
        <PasscodeForge
          skin={screen.skin}
          builtLabel={screen.builtLabel}
          promptIcon={screen.promptIcon}
          rounds={screen.rounds}
          threat={screen.threat}
          completeNarration={screen.completeNarration}
          meterCountLabel={screen.meterCountLabel}
          meterDoneLabel={screen.meterDoneLabel}
          introTitle={screen.introTitle}
          introSubtitle={screen.introSubtitle}
          introIcon={screen.introIcon}
          meterLabel={screen.meterLabel}
          strikeToast={screen.strikeToast}
          wrongTitle={screen.wrongTitle}
          completeTitle={screen.completeTitle}
          completeLine={screen.completeLine}
          hints={screen.hints}
          introNarration={screen.narration}
          coachLines={screen.coachLines}
          onComplete={onDone}
        />
      </LessonStage>
    );
  }
  return (
    <LessonStage bg="linear-gradient(180deg, #050a1a 0%, #131033 100%)">
      <ReplyCards
        rounds={screen.rounds}
        skin={screen.skin}
        introTitle={screen.introTitle}
        introSubtitle={screen.introSubtitle}
        introIcon={screen.introIcon}
        pickLabel={screen.pickLabel}
        roundNoun={screen.roundNoun}
        correctToast={screen.correctToast}
        wrongTitle={screen.wrongTitle}
        completeTitle={screen.completeTitle}
        completeLine={screen.completeLine}
        scoreNoun={screen.scoreNoun}
        threat={screen.threat}
        completeNarration={screen.completeNarration}
        hints={screen.hints}
        introNarration={screen.narration}
        coachLines={screen.coachLines}
        onComplete={onDone}
      />
    </LessonStage>
  );
}

function Finish({
  ext,
  week,
  filing,
  retry,
  onLeave,
}: {
  ext: HeroesExtension;
  week: number;
  filing: Filing | null;
  retry: () => void;
  onLeave: (href: string) => void;
}) {
  const hasNext = week < LAST_WEEK;
  return (
    <LessonStage
      bg="radial-gradient(ellipse at 50% 30%, #2a1a08 0%, #1a1033 50%, #04050d 100%)"
      glow="radial-gradient(circle, rgba(253,224,71,0.3), transparent)"
      backdrop={<WorldBackdrop intensity={0.4} motes moteCount={14} fade={false} />}
    >
      <section className="hxt-fin" aria-labelledby="hxt-fin-h">
        <div className="hxt-voice" aria-hidden="true">
          <InfoNarration lines={ext.finish.narration.lines} speaker={ext.finish.narration.speaker} />
        </div>
        <div className="hxt-fin-mark" aria-hidden="true">
          <PixIcon emoji="⚡" size={64} />
        </div>
        <div className="hxt-fin-k">{ext.shortTitle}</div>
        <h2 id="hxt-fin-h">{ext.finish.title}</h2>
        <p className="hxt-status" data-state={filing ?? "saving"} role="status">
          {filing === "saved" ? (
            <>
              <span aria-hidden="true">✓</span> Extension done
            </>
          ) : filing === "failed" ? (
            <>
              Not saved yet.{" "}
              <button type="button" onClick={retry}>
                Try again
              </button>
            </>
          ) : (
            "Saving..."
          )}
        </p>
        <p className="hxt-fin-line">{ext.finish.line}</p>
        <ul className="hxt-powers" aria-label="What you powered up">
          {ext.powers.map((p) => (
            <li key={p.label}>
              <span className="i" aria-hidden="true">
                <PixIcon emoji={p.icon} size={26} />
              </span>
              <span className="t">
                <b>{p.label}</b>
                <small>{p.line}</small>
              </span>
            </li>
          ))}
        </ul>
        <div className="hxt-fin-cta">
          {hasNext && (
            <GameButton variant="primary" size="lg" icon="🚀" onClick={() => onLeave(`/lesson/${week + 1}`)}>
              Go to Week {week + 1}
            </GameButton>
          )}
          <GameButton variant={hasNext ? "secondary" : "primary"} size="lg" icon="🏠" onClick={() => onLeave(MISSION_MAP_HREF)}>
            Back to my map
          </GameButton>
        </div>
      </section>
    </LessonStage>
  );
}
