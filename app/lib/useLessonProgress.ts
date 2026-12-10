"use client";

/**
 * Client-side glue between the lesson UI and the persistence layer.
 *
 * The hook:
 *   - Asks the save route where this week got to on mount, and stores the
 *     resume index.
 *   - Tracks the start time of the current screen so we can record
 *     a duration on advance.
 *   - Exposes `saveScreen` / `saveQuestion` / `saveBoss` /
 *     `complete` callbacks that the lesson wires to its existing
 *     navigate / boss-end paths.
 *   - Emits the corresponding Plausible events alongside DB writes.
 *
 * Saving (child testers, 2026-12-05). Saves used to be server actions that
 * all hung off an id from the first call, so one failed first call (a slow
 * network, or a deploy mid-visit: "Failed to find Server Action") silently
 * stopped every save for the rest of the visit. Now every save goes to
 * /api/heroes-progress, keyed on the week, through a queue that retries,
 * keeps the newest unsent save for the next screen, tries again when the
 * device comes back online or the tab is shown, and sends whatever is left
 * with navigator.sendBeacon when the page is hidden or closed. `saveState`
 * tells the lesson when a save is still waiting, so it can say so. Nothing
 * here ever blocks play or throws into the lesson.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  QuestionResponseInput,
  BossResultInput,
} from "@/app/lib/lessonProgress.actions";
import { analytics } from "@/app/lib/analytics";
import {
  HEROES_SAVE_URL,
  classifyStatus,
  createSaveQueue,
  hasResumablePlace,
  type HeroesSave,
  type SaveQueue,
  type SaveState,
  type SendResult,
} from "@/app/lib/heroesSave";

/** One request never waits longer than this before it counts as failed. */
const REQUEST_TIMEOUT_MS = 8000;
/** While a save is waiting, try again this often even if nothing else happens. */
const UNSAVED_RETRY_EVERY_MS = 15000;

type SavedPlace = { screen: number; xp: number; completed: boolean };

/** POST one save. Never throws. */
async function postSave(save: HeroesSave): Promise<{ result: SendResult; place: SavedPlace | null }> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(HEROES_SAVE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(save),
      credentials: "same-origin",
      cache: "no-store",
      // Lets a save that is already on its way finish if the page closes.
      keepalive: true,
      signal: ctrl.signal,
    });
    const result = classifyStatus(res.status);
    let place: SavedPlace | null = null;
    if (result === "ok") {
      const j = (await res.json().catch(() => null)) as Partial<SavedPlace> | null;
      if (j && typeof j.screen === "number") {
        place = { screen: j.screen, xp: typeof j.xp === "number" ? j.xp : 0, completed: j.completed === true };
      }
    }
    return { result, place };
  } catch {
    return { result: "retry", place: null };
  } finally {
    window.clearTimeout(timer);
  }
}

/** Try `fn` up to three times, waiting 1s then 3s, unless it says drop. */
async function withRetries<T>(fn: () => Promise<{ result: SendResult; value: T }>): Promise<T | null> {
  const waits = [1000, 3000];
  for (let i = 0; i <= waits.length; i++) {
    const { result, value } = await fn();
    if (result === "ok") return value;
    if (result === "drop") return null;
    if (i < waits.length) await new Promise((r) => window.setTimeout(r, waits[i]));
  }
  return null;
}

export interface UseLessonProgressOptions {
  weekNumber: number;
  /** Stable map of screen index → screen type, from the WeekContent. */
  screenTypes: readonly string[];
}

export interface UseLessonProgressApi {
  /** Resolved attempt id once startOrResumeAttempt has returned. */
  attemptId: string | null;
  /** Last completed screen index on an existing attempt; null until resolved. */
  resumeIndex: number | null;
  /** XP already earned in this week on an unfinished attempt (0 if new). */
  resumeXp: number;
  /** True while the initial server round-trip is in flight. */
  loading: boolean;
  /**
   * True when an unfinished attempt was found with progress > 0 and
   * the caller hasn't yet decided to continue or restart. Flips to
   * false after `acknowledgeResume()` or `restart()`.
   */
  pendingResume: boolean;
  /**
   * The child chose to continue from `resumeIndex`. Hook stops
   * advertising `pendingResume = true`. Caller is responsible for
   * actually changing the screen index in its own state machine.
   */
  acknowledgeResume: () => void;
  /**
   * The child chose to restart. Hook creates a fresh LessonAttempt
   * (attemptNumber bumped) and returns when the new id is live.
   * After this returns, `attemptId` points at the new attempt and
   * `pendingResume` is false. `resumeIndex` is forced to 0.
   */
  restart: () => Promise<void>;
  /** Reset the start-time stopwatch for a screen the child just landed on. */
  markScreenStart: (screenIndex: number) => void;
  /**
   * Persist a per-screen outcome + emit screen_completed analytics
   * event. `hintTierReached` is auto-included from the internal
   * per-screen max so callers don't have to thread it through.
   */
  saveScreen: (input: {
    screenIndex: number;
    wrongCount: number;
    xpEarned: number;
    starsEarned: number;
    /** Running XP for the whole week so far, stored so carrying on keeps it. */
    weekXpSoFar?: number;
  }) => void;
  /** Persist a question-level answer. Errors are swallowed. */
  saveQuestion: (input: Omit<QuestionResponseInput, "attemptId">) => void;
  /** Persist a boss outcome. */
  saveBoss: (input: Omit<BossResultInput, "attemptId">) => void;
  /** Mark the lesson complete and emit lesson_completed. */
  complete: (input: { totalXp: number; finalScreenIndex: number }) => void;
  /** Emit a wrong-answer event. DB writes happen via saveScreen/saveQuestion. */
  reportWrong: (screenIndex: number, questionKey?: string) => void;
  /**
   * Record that a hint tier was shown on this screen. The hook tracks
   * the highest tier reached per screen and emits a `hint_used`
   * Plausible event the first time each tier becomes visible. The
   * persisted hintTierReached on saveScreen is the max recorded here.
   */
  reportHint: (screenIndex: number, tier: 1 | 2 | 3) => void;
  reportBossStarted: () => void;
  reportExerciseQuit: (screenIndex: number) => void;
  /**
   * Where the saves stand. "unsaved" means a save could not get through
   * after its retries and is waiting for the next chance; the lesson shows a
   * small, calm note while it is.
   */
  saveState: SaveState;
}

export function useLessonProgress(
  options: UseLessonProgressOptions
): UseLessonProgressApi {
  const { weekNumber, screenTypes } = options;
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [resumeIndex, setResumeIndex] = useState<number | null>(null);
  const [resumeXp, setResumeXp] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  // True when an existing in-progress attempt was found and the
  // caller hasn't yet decided continue vs restart.
  const [pendingResume, setPendingResume] = useState<boolean>(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");

  const lessonStartedAt = useRef<number>(performance.now());
  const screenStartedAt = useRef<number>(performance.now());
  // Highest hint tier shown per screen. Map so we can keep one row
  // per screenIndex and read it back on saveScreen.
  const hintMaxRef = useRef<Map<number, number>>(new Map());

  // One save queue per week. Made lazily so it exists from the first render.
  const queueRef = useRef<{ week: number; queue: SaveQueue } | null>(null);
  const queueFor = useCallback((): SaveQueue => {
    if (!queueRef.current || queueRef.current.week !== weekNumber) {
      queueRef.current = {
        week: weekNumber,
        queue: createSaveQueue({
          send: async (save) => (await postSave(save)).result,
          onState: setSaveState,
        }),
      };
    }
    return queueRef.current.queue;
  }, [weekNumber]);

  const validWeek = Number.isInteger(weekNumber) && weekNumber >= 1;

  // Find out where this week got to as soon as we have a week number. The
  // opening call is a save of zeros: it makes the week's row if there is
  // none, and the answer is the saved place.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setPendingResume(false);
    hintMaxRef.current.clear();
    if (!validWeek) {
      setResumeIndex(0);
      setLoading(false);
      return;
    }
    void withRetries(async () => {
      const r = await postSave({ week: weekNumber, screen: 0, stars: 0, xp: 0, completed: false });
      return { result: r.result === "ok" && !r.place ? "retry" : r.result, value: r.place };
    }).then((place) => {
      if (cancelled) return;
      if (!place) {
        // eslint-disable-next-line no-console
        console.warn("[useLessonProgress] could not read the saved place; starting at the top.");
        setAttemptId(null);
        setResumeIndex(0);
        setResumeXp(0);
        setPendingResume(false);
        setLoading(false);
        return;
      }
      // The row is keyed on the week now; the id is kept for the API's shape.
      setAttemptId(`week-${weekNumber}`);
      setResumeIndex(place.screen);
      setResumeXp(place.completed ? 0 : Math.max(0, place.xp));
      // Only offer Carry on when there is a real place to carry on from,
      // never on a finished week (a replay starts fresh). The dashboards use
      // the same rule, so they never promise a place this will not offer.
      setPendingResume(hasResumablePlace(place));
      lessonStartedAt.current = performance.now();
      analytics.lessonStarted({ weekNumber, isResume: place.screen > 0 });
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [weekNumber, validWeek]);

  // A waiting save is tried again on its own: every so often, when the
  // device comes back online, and when the tab is shown again. When the page
  // is hidden or closed, whatever is not yet confirmed goes by sendBeacon,
  // which the browser delivers even as the page goes away.
  useEffect(() => {
    if (!validWeek) return;
    const flush = () => {
      const left = queueFor().unconfirmed();
      if (!left || typeof navigator === "undefined" || typeof navigator.sendBeacon !== "function") return;
      try {
        navigator.sendBeacon(HEROES_SAVE_URL, new Blob([JSON.stringify(left)], { type: "application/json" }));
      } catch {
        /* the next visit's saves still max-merge over this */
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else queueFor().retry();
    };
    const onOnline = () => queueFor().retry();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      // Leaving the lesson inside the app (no pagehide): send what is left.
      flush();
    };
  }, [validWeek, queueFor]);

  useEffect(() => {
    if (saveState !== "unsaved") return;
    const t = window.setInterval(() => queueFor().retry(), UNSAVED_RETRY_EVERY_MS);
    return () => window.clearInterval(t);
  }, [saveState, queueFor]);

  const acknowledgeResume = useCallback(() => {
    setPendingResume(false);
  }, []);

  const restart = useCallback(async () => {
    // Nothing from before the restart may land after it.
    queueFor().clear();
    const ok = await withRetries(async () => {
      try {
        const res = await fetch(`${HEROES_SAVE_URL}?week=${weekNumber}`, {
          method: "DELETE",
          credentials: "same-origin",
          cache: "no-store",
        });
        return { result: classifyStatus(res.status), value: true };
      } catch {
        return { result: "retry" as SendResult, value: true };
      }
    });
    if (!ok) {
      // eslint-disable-next-line no-console
      console.warn("[useLessonProgress] restart could not clear the saved place.");
    } else {
      // Re-make the zeroed row, as the opening call does.
      queueFor().push({ week: weekNumber, screen: 0, stars: 0, xp: 0, completed: false });
    }
    setResumeIndex(0);
    setResumeXp(0);
    setPendingResume(false);
    hintMaxRef.current.clear();
    lessonStartedAt.current = performance.now();
    screenStartedAt.current = performance.now();
    // A restart counts as a fresh lesson_started for analytics so
    // funnel reports can distinguish the second-attempt sessions.
    analytics.lessonStarted({ weekNumber, isResume: false });
  }, [weekNumber, queueFor]);

  const markScreenStart = useCallback((_screenIndex: number) => {
    screenStartedAt.current = performance.now();
  }, []);

  const saveScreen = useCallback<UseLessonProgressApi["saveScreen"]>(
    ({ screenIndex, wrongCount, starsEarned, weekXpSoFar }) => {
      if (!validWeek) return;
      const screenType = screenTypes[screenIndex] ?? "unknown";
      const durationMs = Math.max(0, performance.now() - screenStartedAt.current);
      // Hint tier is auto-tracked by reportHint - read the max here
      // so callers never have to remember to pass it through.
      const hintTierReached = hintMaxRef.current.get(screenIndex) ?? 0;

      queueFor().push({
        week: weekNumber,
        screen: screenIndex,
        stars: starsEarned,
        // Kept as the child goes, so a week they carry on later still shows
        // the XP from before they stopped. Never lowers (max-merged).
        xp: weekXpSoFar ?? 0,
        completed: false,
      });
      analytics.screenCompleted({
        weekNumber,
        screenIndex,
        screenType,
        durationMs: Math.round(durationMs),
        wrongCount,
        hintTierReached,
        starsEarned,
      });
    },
    [screenTypes, weekNumber, validWeek, queueFor]
  );

  // Per-question answers are not stored (the server side was already a
  // no-op); Plausible gets them from the exercises. No request is made.
  const saveQuestion = useCallback<UseLessonProgressApi["saveQuestion"]>(
    () => {},
    []
  );

  const saveBoss = useCallback<UseLessonProgressApi["saveBoss"]>(
    (input) => {
      if (!validWeek) return;
      // Winning without a wrong answer = 3 stars, winning = 2, taking part = 1.
      const stars = input.won ? (input.wrongCount === 0 ? 3 : 2) : 1;
      queueFor().push({ week: weekNumber, screen: 0, stars, xp: 0, completed: input.won });
      analytics.bossCompleted({
        weekNumber,
        won: input.won,
        accuracy: input.accuracy,
        bestCombo: input.bestCombo,
        durationMs: input.durationMs,
      });
    },
    [weekNumber, validWeek, queueFor]
  );

  const complete = useCallback<UseLessonProgressApi["complete"]>(
    ({ totalXp, finalScreenIndex }) => {
      if (!validWeek) return;
      const durationMs = Math.round(performance.now() - lessonStartedAt.current);
      queueFor().push({ week: weekNumber, screen: finalScreenIndex, stars: 0, xp: totalXp, completed: true });
      analytics.lessonCompleted({ weekNumber, totalXp, durationMs });
    },
    [weekNumber, validWeek, queueFor]
  );

  const reportWrong = useCallback<UseLessonProgressApi["reportWrong"]>(
    (screenIndex, questionKey) => {
      const screenType = screenTypes[screenIndex] ?? "unknown";
      analytics.wrongAnswer({
        weekNumber,
        screenIndex,
        screenType,
        questionKey,
      });
    },
    [screenTypes, weekNumber]
  );

  const reportHint = useCallback<UseLessonProgressApi["reportHint"]>(
    (screenIndex, tier) => {
      const prev = hintMaxRef.current.get(screenIndex) ?? 0;
      if (tier <= prev) return; // already counted; don't re-emit analytics
      hintMaxRef.current.set(screenIndex, tier);
      const screenType = screenTypes[screenIndex] ?? "unknown";
      analytics.hintUsed({ weekNumber, screenIndex, screenType, tier });
    },
    [screenTypes, weekNumber]
  );

  const reportBossStarted = useCallback(() => {
    analytics.bossStarted({ weekNumber });
  }, [weekNumber]);

  const reportExerciseQuit = useCallback<UseLessonProgressApi["reportExerciseQuit"]>(
    (screenIndex) => {
      const screenType = screenTypes[screenIndex] ?? "unknown";
      const durationMs = Math.max(0, performance.now() - screenStartedAt.current);
      analytics.exerciseQuit({
        weekNumber,
        screenIndex,
        screenType,
        durationMs: Math.round(durationMs),
      });
    },
    [screenTypes, weekNumber]
  );

  return {
    attemptId,
    resumeIndex,
    resumeXp,
    loading,
    pendingResume,
    acknowledgeResume,
    restart,
    markScreenStart,
    saveScreen,
    saveQuestion,
    saveBoss,
    complete,
    reportWrong,
    reportHint,
    reportBossStarted,
    reportExerciseQuit,
    saveState,
  };
}
