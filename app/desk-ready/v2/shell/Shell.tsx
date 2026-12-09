"use client";

import "./dr2.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ModuleDefV2 } from "./types";
import { accentFor } from "./tokens";
import { buildBeats, groupBeats, lessonLinkBeat, resumeBeat, beatName } from "./beats";
import { KEY, readNum, writeNum, writeStr } from "./store";
import { Welcome } from "./Welcome";
import { Brief } from "./Brief";
import { Learn } from "./Learn";
import { DoIt } from "./DoIt";
import { QuickCheck } from "./QuickCheck";
import { ALL_MODULES, WrapUp } from "./WrapUp";
import { CheatButton, CheatSheetPanel, CheatTab } from "./CheatSheet";
import { Arrow } from "./ui";
import { markDone, useDone } from "../../learn/progress";
import { moduleDoneId } from "../../deskCourse";

/* The Desk Ready v2 module shell: written once, used by every module.
 * Header with "Back to all modules", the segmented progress bar grouped by
 * lesson (finished beats are clickable), the beat on screen, and the cheat
 * sheet side tab. Progress is remembered under desk2: keys. */

export default function Shell({ mod }: { mod: ModuleDefV2 }) {
  const beats = useMemo(() => buildBeats(mod.lessons.length), [mod.lessons.length]);
  const groups = useMemo(() => groupBeats(beats, mod.lessons.map((l) => l.short)), [beats, mod.lessons]);
  const [ready, setReady] = useState(false);
  const [at, setAt] = useState(0);
  const [reached, setReached] = useState(0);
  const [cheat, setCheat] = useState(false);
  const accent = accentFor(mod.part);

  useEffect(() => {
    const r = readNum(KEY.reached(mod.id));
    /* a link back from the final task's scorecard opens that lesson */
    const link = lessonLinkBeat(window.location.search, beats);
    const b = link ?? resumeBeat(readNum(KEY.beat(mod.id)), r, beats.length);
    setAt(b);
    setReached(Math.max(b, r ?? 0));
    if (link !== null) {
      writeNum(KEY.beat(mod.id), b);
      writeNum(KEY.reached(mod.id), Math.max(b, r ?? 0));
    }
    setReady(true);
    writeStr(KEY.last, mod.id);
  }, [mod.id, beats]);

  const go = useCallback(
    (i: number) => {
      const n = Math.max(0, Math.min(beats.length - 1, i));
      setAt(n);
      setReached((r) => {
        const m = Math.max(r, n);
        writeNum(KEY.reached(mod.id), m);
        return m;
      });
      writeNum(KEY.beat(mod.id), n);
      try {
        window.scrollTo({ top: 0, left: 0 });
      } catch {
        /* no window */
      }
    },
    [beats.length, mod.id],
  );
  const next = () => go(at + 1);
  const closeCheat = useCallback(() => setCheat(false), []);

  /* Reaching the wrap up finishes the module: "m5done" goes on the
   * account's list (learn/progress.ts), which is what the course
   * certificate counts (deskCourse.ts). useDone keeps that list in step
   * with the account on this page. */
  useDone();
  const atWrap = ready && beats[at].kind === "wrap";
  useEffect(() => {
    if (atWrap) markDone(moduleDoneId(mod.id));
  }, [atWrap, mod.id]);

  const beat = beats[at];
  const where = beat.kind === "learn" || beat.kind === "do" || beat.kind === "check" ? `Lesson ${beat.lesson + 1} of ${mod.lessons.length} · ${beatName(beat)}` : beatName(beat);

  const slim = ready && beat.kind === "do";
  const progress = (
          <nav className="dr2-progress" data-compact={slim ? "" : undefined} aria-label="Your progress through this module">
            {groups.map((g) => (
              <div key={g.label} className="dr2-pg" style={{ flexGrow: g.beats.length }}>
                <span className="dr2-pg-label" data-now={g.beats.some((b) => b.index === at) ? "" : undefined}>
                  <span className="dr2-pg-long">{g.label}</span>
                  <span className="dr2-pg-short">{g.short}</span>
                </span>
                <span className="dr2-pg-segs">
                  {g.beats.map((b) => {
                    const state = b.index === at ? "now" : b.index <= reached ? "done" : "todo";
                    return (
                      <button
                        key={b.index}
                        type="button"
                        className="dr2-seg"
                        data-state={state}
                        disabled={state === "todo" || !ready}
                        aria-current={state === "now" ? "step" : undefined}
                        aria-label={`${b.label}${state === "done" ? " (go back to it)" : state === "now" ? " (you are here)" : ""}`}
                        title={b.label}
                        onClick={() => go(b.index)}
                      />
                    );
                  })}
                </span>
              </div>
            ))}
          </nav>
  );

  return (
    <div className="dr2" style={{ ["--dr2-a" as string]: accent.a, ["--dr2-tint" as string]: accent.tint, ["--dr2-deep" as string]: accent.deep }}>
      <header className="dr2-top" data-slim={slim ? "" : undefined}>
        {slim ? (
          <div className="dr2-top-in dr2-top-slim">
            <a className="dr2-back" href={ALL_MODULES}>
              <Arrow dir="left" />
              <span>Back to all modules</span>
            </a>
            <span className="dr2-top-lesson">
              {beat.kind === "do" ? `Lesson ${beat.lesson + 1}: ${mod.lessons[beat.lesson].title}` : where}
            </span>
            {progress}
            <CheatButton onOpen={() => setCheat(true)} />
          </div>
        ) : (
          <>
            <div className="dr2-top-in">
              <a className="dr2-back" href={ALL_MODULES}>
                <Arrow dir="left" />
                <span>Back to all modules</span>
              </a>
              <div className="dr2-top-title">
                <span className="dr2-top-course">Desk Ready</span>
                <span className="dr2-top-mod">
                  Module {mod.number}: {mod.title}
                </span>
              </div>
              <span className="dr2-top-where">{ready ? where : ""}</span>
              <CheatButton onOpen={() => setCheat(true)} />
            </div>
            {progress}
          </>
        )}
      </header>

      <main className="dr2-main" data-beat={beat.kind}>
        {ready && beat.kind === "welcome" && <Welcome mod={mod} onStart={next} />}
        {ready && beat.kind === "brief" && <Brief mod={mod} onStart={next} />}
        {ready && beat.kind === "learn" && <Learn key={at} lesson={mod.lessons[beat.lesson]} index={beat.lesson} total={mod.lessons.length} glossary={mod.glossary} onNext={next} />}
        {ready && beat.kind === "do" && <DoIt key={at} lesson={mod.lessons[beat.lesson]} index={beat.lesson} total={mod.lessons.length} onNext={next} />}
        {ready && beat.kind === "check" && <QuickCheck key={at} lesson={mod.lessons[beat.lesson]} index={beat.lesson} total={mod.lessons.length} onNext={next} isLast={beat.lesson === mod.lessons.length - 1} />}
        {ready && beat.kind === "wrap" && <WrapUp mod={mod} onAgain={() => go(0)} />}
      </main>

      {!slim && <CheatTab onOpen={() => setCheat(true)} />}
      {cheat && <CheatSheetPanel cs={mod.cheatsheet} moduleId={mod.id} onClose={closeCheat} />}
    </div>
  );
}
