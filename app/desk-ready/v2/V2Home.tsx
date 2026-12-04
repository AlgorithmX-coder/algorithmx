"use client";

import "./shell/dr2.css";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import CourseSignOut from "@/app/components/CourseSignOut";
import { DeskWordmark } from "../DeskHeader";
import { useDone } from "../learn/progress";
import { FINAL, PARTS, type DeskModule } from "../syllabus";
import { MODULES } from "./modules";
import { COURSE_HOME, V2_READY, isV2, moduleHref } from "./shell/catalogue";
import { L, accentFor } from "./shell/tokens";
import { KEY, PC_STORE, clearKeys, readNum, readStr, writeNum } from "./shell/store";
import { FINAL_DONE, finishedCount, nextUp, whereIn, whereInFirst, type Saved, type Where } from "./shell/home";
import { Arrow, Btn, Tick } from "./shell/ui";

/* The Desk Ready course home (/desk-ready/course, light theme): the whole
 * course, every module in its Part, how far the learner has got in each,
 * one big "Carry on", the final task, and, out of the way at the bottom,
 * the full reset of the shared practice computer. Where sign-in lands and
 * where every module's "Back to all modules" goes.
 *
 * Rebuilt modules (V2_READY) keep their progress in this browser's desk2
 * store; the ones still on their first version keep theirs in v1's list of
 * finished lessons (learn/progress.ts, synced to the account). To the
 * learner it is one course: the rows look the same either way. */

const rebuilt = V2_READY.map((id) => MODULES[id]);
const firstVersion = PARTS.flatMap((p) => p.modules).filter((m) => !isV2(m.id));
const TOTAL = PARTS.reduce((n, p) => n + p.modules.length, 0);
const range = (ms: readonly { number: number }[]) => (ms.length ? (ms.length === 1 ? `Module ${ms[0].number}` : `Modules ${ms[0].number} to ${ms[ms.length - 1].number}`) : "");

const accentVars = (part: number): CSSProperties => {
  const a = accentFor(part);
  return { ["--dr2-a" as string]: a.a, ["--dr2-tint" as string]: a.tint, ["--dr2-deep" as string]: a.deep };
};
const partOf = (id: string) => PARTS.findIndex((p) => p.modules.some((m) => m.id === id));

/** One module's row: the same design for a rebuilt module and one still on
 *  its first version. */
function ModuleRow({ number, title, lessons, w, part, onOpen }: { number: number; title: string; lessons: string; w: Where | undefined; part: number; onOpen: () => void }) {
  return (
    <li className="dr2-home-mod" data-status={w?.status} style={accentVars(part)}>
      <span className="dr2-home-num" aria-hidden>
        {w?.status === "done" ? <Tick size={22} /> : number}
      </span>
      <div className="dr2-home-body">
        <h3 className="dr2-home-modtitle">
          Module {number}: {title}
        </h3>
        <p className="dr2-home-lessons">{lessons}</p>
        <div className="dr2-home-prog" aria-label={`${w?.pct ?? 0}% done`}>
          <span className="dr2-home-bar">
            <i style={{ width: `${w?.pct ?? 0}%` }} />
          </span>
          <span className="dr2-home-state">{w ? (w.status === "started" ? `${w.pct}% done. ${w.label}` : w.label) : ""}</span>
        </div>
      </div>
      <div className="dr2-home-acts">
        <Btn tone={w?.status === "started" ? "primary" : "ghost"} onClick={onOpen}>
          {w?.status === "done" ? "Go through it again" : w?.status === "started" ? "Carry on" : "Start"} <Arrow />
        </Btn>
      </div>
    </li>
  );
}

export default function V2Home() {
  const done = useDone();
  const [saved, setSaved] = useState<Record<string, Saved> | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "pc" | "all">(null);
  const [said, setSaid] = useState<string | null>(null);

  const read = () => {
    const s: Record<string, Saved> = {};
    for (const m of rebuilt) s[m.id] = { beat: readNum(KEY.beat(m.id)), reached: readNum(KEY.reached(m.id)) };
    setSaved(s);
    setLast(readStr(KEY.last));
  };
  useEffect(read, []);

  const where = useMemo(() => {
    if (!saved) return null;
    const out: Record<string, Where> = {};
    for (const m of rebuilt) out[m.id] = whereIn(m, saved[m.id]);
    for (const m of firstVersion) out[m.id] = whereInFirst(m, done);
    return out;
  }, [saved, done]);
  const next = saved ? nextUp(rebuilt, saved, last, firstVersion, done) : undefined;
  const finished = saved ? finishedCount(rebuilt, saved, firstVersion, done) : 0;
  const passedFinal = done.includes(FINAL_DONE);

  /* A rebuilt module opens at the beat it remembers; one on its first
   * version opens at its own next lesson. */
  const open = (id: string, beat?: number) => {
    if (isV2(id) && beat !== undefined) writeNum(KEY.beat(id), beat);
    window.location.href = moduleHref(id);
  };

  const resetPc = () => {
    clearKeys((k) => k === PC_STORE || k.startsWith("desk2:do:"));
    setConfirm(null);
    setSaid("Done. The practice computer is back to how it was on your first morning. Your progress through the modules is kept.");
  };
  const resetAll = () => {
    clearKeys(() => true);
    setConfirm(null);
    setSaid(`Done. The practice computer and your progress through ${range(rebuilt)} are back to the start.`);
    read();
  };
  /* v1's finished lessons are also kept on the learner's account, and a sync
   * only ever adds to them, so they cannot be cleared from here: say so. */
  const keptNote = firstVersion.length ? ` Lessons you have finished in ${range(firstVersion)}, and the final task, stay finished: they are saved on your account.` : "";

  const card = (() => {
    if (!where || next === undefined) return null;
    if (next === null)
      return (
        <div className="dr2-home-carry" data-done="">
          <span className="dr2-home-carry-k">All done</span>
          <span className="dr2-home-carry-title">You have finished the whole course, final task and all.</span>
          <span className="dr2-home-carry-where">Go through any module again below, whenever you like.</span>
        </div>
      );
    if (next.kind === "final")
      return (
        <a className="dr2-home-carry" href={`/desk-ready/${FINAL.id}`} style={accentVars(PARTS.length - 1)}>
          <span className="dr2-home-carry-k">Last of all</span>
          <span className="dr2-home-carry-title">The final task: {FINAL.title}</span>
          <span className="dr2-home-carry-where">{FINAL.promise}</span>
          <span className="dr2-btn" data-tone="primary" data-size="lg">
            Start the final task <Arrow />
          </span>
        </a>
      );
    const w = where[next.id];
    const fresh = w.status === "new";
    /* anything done anywhere yet: then a new module is next, not the start */
    const started = Object.values(where).some((x) => x.status !== "new") || done.length > 0;
    const m = isV2(next.id) ? MODULES[next.id] : null;
    const s = firstVersion.find((x) => x.id === next.id) as DeskModule;
    const number = m ? m.number : s.number;
    const title = m ? m.title : s.title;
    const sub = m
      ? fresh
        ? `${m.lessons.length} short lessons, about ${m.lessons.reduce((n, l) => n + l.minutes, 0)} minutes`
        : w.label
      : fresh
        ? `${s.topics.length} short lessons`
        : w.label;
    return (
      <a
        className="dr2-home-carry"
        href={moduleHref(next.id)}
        onClick={(e) => {
          e.preventDefault();
          open(next.id, w.beat);
        }}
        style={accentVars(partOf(next.id))}
      >
        <span className="dr2-home-carry-k">{fresh ? (started ? "Up next" : "Start here") : "Carry on"}</span>
        <span className="dr2-home-carry-title">
          Module {number}: {title}
        </span>
        <span className="dr2-home-carry-where">{sub}</span>
        <span className="dr2-btn" data-tone="primary" data-size="lg">
          {fresh ? "Start" : "Carry on"} <Arrow />
        </span>
      </a>
    );
  })();

  return (
    <div className="dr2 dr2-home" style={accentVars(0)}>
      <header className="dr2-top">
        <div className="dr2-top-in dr2-home-top">
          <a className="dr2-home-lockup" href={COURSE_HOME} aria-label="Desk Ready: your desk">
            <DeskWordmark ink={L.ink} />
          </a>
          <span className="dr2-home-trail">Your desk</span>
          <CourseSignOut course="desk-ready" className="dr2-home-signout">
            Sign out
          </CourseSignOut>
        </div>
      </header>

      <main className="dr2-home-main">
        <section className="dr2-home-hero">
          <div className="dr2-eyebrow">Desk Ready</div>
          <h1 className="dr2-home-title">Your desk</h1>
          <p className="dr2-home-lede">Each module is a short run of lessons, practised on one pretend work computer that remembers everything you do on it, from one module to the next.</p>
          {where && (
            <div className="dr2-home-overall" aria-label={`${finished} of ${TOTAL} modules finished`}>
              <span className="dr2-home-overall-bar" aria-hidden>
                <i style={{ width: `${(finished / TOTAL) * 100}%` }} />
              </span>
              <span>
                <b>{finished}</b> of {TOTAL} modules finished{passedFinal ? ", and the final task passed" : ""}
              </span>
            </div>
          )}
        </section>

        {card}

        {PARTS.map((p, pi) => (
          <section key={p.id} className="dr2-home-partblock" style={accentVars(pi)} aria-labelledby={`dr2-${p.id}`}>
            <div className="dr2-home-parthead">
              <span className="dr2-home-part">{p.label}</span>
              <h2 id={`dr2-${p.id}`} className="dr2-home-parttitle">
                {p.title}
              </h2>
              <p className="dr2-home-partblurb">{p.blurb}</p>
            </div>
            <ol className="dr2-home-list">
              {p.modules.map((s) => {
                const w = where?.[s.id];
                if (isV2(s.id)) {
                  const m = MODULES[s.id];
                  return <ModuleRow key={s.id} number={m.number} title={m.title} lessons={m.lessons.map((l) => l.short).join(" · ")} w={w} part={pi} onOpen={() => open(s.id, w?.status === "done" ? 0 : w?.beat)} />;
                }
                return <ModuleRow key={s.id} number={s.number} title={s.title} lessons={s.topics.join(" · ")} w={w} part={pi} onOpen={() => open(s.id)} />;
              })}
            </ol>
          </section>
        ))}

        <section className="dr2-home-partblock" aria-labelledby="dr2-final">
          <div className="dr2-home-parthead">
            <span className="dr2-home-part">The final task</span>
            <h2 id="dr2-final" className="dr2-home-parttitle">
              {FINAL.title}
            </h2>
          </div>
          <div className="dr2-home-mod dr2-home-final" data-status={passedFinal ? "done" : undefined}>
            <span className="dr2-home-num" aria-hidden>
              {passedFinal ? <Tick size={22} /> : <Arrow />}
            </span>
            <div className="dr2-home-body">
              <p className="dr2-home-finaltext">{FINAL.promise}</p>
              <span className="dr2-home-state">{passedFinal ? "Passed" : "Open whenever you are ready. It is best after the modules."}</span>
            </div>
            <div className="dr2-home-acts">
              <a className="dr2-btn" data-tone="ghost" href={`/desk-ready/${FINAL.id}`}>
                {passedFinal ? "Do it again" : "Start the final task"} <Arrow />
              </a>
            </div>
          </div>
        </section>

        <section className="dr2-home-pc">
          <div className="dr2-home-pc-text">
            <h2>Your practice computer</h2>
            <p>Files you save, folders you make and emails you send stay on it, in this browser, from one module to the next. Got it into a muddle? Each step has its own Put this step back button. To start the whole computer again, use this.</p>
          </div>
          <div className="dr2-home-pc-acts">
            {confirm === null && (
              <>
                <button type="button" className="dr2-putback" onClick={() => setConfirm("pc")}>
                  Reset the practice computer
                </button>
                <button type="button" className="dr2-putback" onClick={() => setConfirm("all")}>
                  Start the whole course again
                </button>
              </>
            )}
            {confirm && (
              <div className="dr2-home-confirm" role="alertdialog" aria-label="Are you sure?">
                <p>{confirm === "pc" ? "Put the practice computer back to how it was on your first morning? Everything you saved, sent or filed on it goes. Your progress through the modules is kept." : `Start again? The practice computer and your progress through ${range(rebuilt)} go back to the start.${keptNote}`}</p>
                <span className="dr2-home-confirm-btns">
                  <Btn tone="primary" onClick={confirm === "pc" ? resetPc : resetAll}>
                    Yes, {confirm === "pc" ? "reset it" : "start again"}
                  </Btn>
                  <Btn tone="ghost" onClick={() => setConfirm(null)}>
                    No, keep it
                  </Btn>
                </span>
              </div>
            )}
            {said && (
              <p className="dr2-msg" data-tone="good" aria-live="polite">
                <Tick /> <span>{said}</span>
              </p>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
