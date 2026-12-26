"use client";

import "../shell/dr2.css";
import "./final.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SimEvent, SimHandle, StepCtx } from "../shell/sim";
import { SimSlot } from "../shell/SimSlot";
import { COURSE_HOME, moduleHref } from "../shell/catalogue";
import { FINAL_DONE, moduleLink, statusOf, type Status } from "../shell/home";
import { KEY, readNum } from "../shell/store";
import { Arrow, Btn, Tick } from "../shell/ui";
import { markDone, parseDone, readDoneRaw, useDone, whenSynced } from "../../learn/progress";
import { moduleDoneId } from "../../deskCourse";
import { ALL_MODULES } from "../../syllabus";
import CertificateReadyLink from "@/app/components/CertificateReadyLink";
import { JOBS, PASS_MARK, finalSeed, lessonHref, type LessonRef } from "./finalData";
import { markAll, type JobMark } from "./finalChecks";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { FINAL_PC, FKEY, addEvent, attemptOf, clearMorning, clockOf, finalOffice, keepBest, loadBest, loadEvents, loadRun, newRun, saveBest, saveEvents, saveRun, type Attempt, type Run } from "./finalScore";

/* The final task, "Monday morning at the desk". No steps: Daniel's email
 * lists nine jobs, done in any order on the practice computer, then
 * Finish. Each job is judged once, on Finish, and the scorecard says job by
 * job what was right, what was wrong and which lesson teaches it. The
 * morning survives a reload; a retake starts a fresh Monday and the best
 * result is kept. A pass marks the course's final task finished. */

const INK = { ["--dr2-a" as string]: "#1f3a8a", ["--dr2-tint" as string]: "#e8edf9", ["--dr2-deep" as string]: "#1a2f6e" };

const modNumber = (mod: string) => Number(mod.replace(/^m/, ""));
const lessonLabel = (l: LessonRef) => `Module ${modNumber(l.mod)}, Lesson ${l.lesson}: ${l.title}`;
const ORDER = ALL_MODULES.map((m) => m.id);

/** Where each module stands for this learner, worked out as the module
 *  pages do once the account's progress is merged in, so the scorecard
 *  knows which modules are still locked. Null until then. */
function useModuleStatus(): ((id: string) => Status) | null {
  const done = useDone();
  const [st, setSt] = useState<Record<string, Status> | null>(null);
  useEffect(() => {
    let live = true;
    void whenSynced().then(() => {
      if (!live) return;
      const finished = parseDone(readDoneRaw());
      const out: Record<string, Status> = {};
      for (const m of ALL_MODULES) out[m.id] = statusOf(m.topics.length, { beat: readNum(KEY.beat(m.id)), reached: readNum(KEY.reached(m.id)) }, finished.includes(moduleDoneId(m.id)));
      setSt(out);
    });
    return () => {
      live = false;
    };
  }, [done]);
  return useMemo(() => (st ? (id: string) => st[id] ?? "new" : null), [st]);
}

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dr2-ico">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

export default function FinalTask() {
  const [ready, setReady] = useState(false);
  const [run, setRun] = useState<Run>(newRun());
  const [best, setBest] = useState<Attempt | null>(null);
  const [mount, setMount] = useState(0);
  const [seedFirst, setSeedFirst] = useState(true);
  /* asks the account once on this page, so a pass here is sent to it straight away */
  useDone();

  useEffect(() => {
    setRun(loadRun() ?? newRun());
    setBest(loadBest());
    setReady(true);
  }, []);

  const update = useCallback((fn: (r: Run) => Run) => {
    setRun((r) => {
      const n = fn(r);
      saveRun(n);
      return n;
    });
  }, []);

  /** Open the morning: fresh, or the one saved. */
  const start = (fresh: boolean) => {
    let first = fresh;
    try {
      first = fresh || !window.localStorage.getItem(FKEY.pc);
    } catch {
      /* storage blocked: a fresh morning each time */
    }
    if (fresh) clearMorning();
    setSeedFirst(first);
    setMount((m) => m + 1);
    update((r) => (fresh ? { ...newRun(r.phase === "score" || r.marks ? r.attempt + 1 : r.attempt), phase: "work" } : { ...r, phase: "work" }));
  };
  /** Start the morning: a fresh one, or carry on the one in progress.
   *  A morning whose content has changed since it was saved (or one saved
   *  before that was checked) starts fresh instead, on the same attempt,
   *  the best result kept: its old computer and events would not match the
   *  jobs as they are now. */
  const begin = (fresh: boolean) => {
    if (fresh) return start(true);
    void import("../win11")
      .then((m) => m.savedOfficeIsStale(FINAL_PC, finalSeed(true), finalOffice()))
      .catch(() => false)
      .then((stale) => start(stale));
  };

  /* a reload in the middle of the morning carries straight on */
  const resumed = useRef(false);
  useEffect(() => {
    if (!ready || resumed.current) return;
    resumed.current = true;
    if (run.phase === "work") begin(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const onFinish = (marks: JobMark[]) => {
    const a = attemptOf(marks, run, Date.now());
    const kept = keepBest(loadBest(), a);
    saveBest(kept);
    setBest(kept);
    if (a.passed || kept.passed) markDone(FINAL_DONE);
    update((r) => ({ ...r, phase: "score", marks, finishedAt: a.at }));
  };

  return (
    <div className="dr2 dr2f" style={INK} data-phase={ready ? run.phase : "loading"}>
      <header className="dr2f-top">
        <a className="dr2-back" href={COURSE_HOME}>
          <Arrow dir="left" />
          <span>Back to the course</span>
        </a>
        <div className="dr2f-top-title">
          <span className="dr2f-top-course">Desk Ready</span>
          <span className="dr2f-top-name">The final task: Monday morning at the desk</span>
        </div>
        {ready && run.phase === "work" && <span className="dr2f-top-try">Attempt {run.attempt}</span>}
        <span style={{ marginLeft: ready && run.phase === "work" ? 0 : "auto", flex: "none" }}>
          <ReportProblem course="desk-ready" look="desk" place={() => `The final task, ${ready ? (run.phase === "work" ? `attempt ${run.attempt}` : run.phase === "score" ? "the scorecard" : "the start") : "opening"}`} />
        </span>
      </header>
      {ready && run.phase === "brief" && <Start run={run} best={best} onStart={begin} />}
      {ready && run.phase === "work" && mount > 0 && <Work key={`${run.attempt}-${mount}`} run={run} first={seedFirst} update={update} onFinish={onFinish} />}
      {ready && run.phase === "score" && run.marks && <Scorecard run={run} best={best} onAgain={() => begin(true)} />}
    </div>
  );
}

/* ── before the morning ────────────────────────────────────────────── */

function Start({ run, best, onStart }: { run: Run; best: Attempt | null; onStart: (fresh: boolean) => void }) {
  const carryOn = run.phase === "work";
  return (
    <main className="dr2f-start">
      <div className="dr2f-start-card">
        <div className="dr2-eyebrow">The final task</div>
        <h1 className="dr2f-h1">Monday morning at the desk</h1>
        <p className="dr2f-lede">It is 09:40 on Monday at Northfield Supplies. Daniel has emailed you this morning&apos;s jobs: nine of them, from every part of the course. Do them in any order on the practice computer, then press Finish.</p>
        <ul className="dr2f-points">
          <li>
            <b>Read Daniel&apos;s email first.</b> It is open in Outlook, and the same jobs are listed beside the computer, so you can tick them off as you go.
          </li>
          <li>
            <b>The catch-up on Teams is at 10:00.</b> The clock on the practice computer runs in real time.
          </li>
          <li>
            <b>Each job is right or not, judged when you press Finish.</b> {PASS_MARK} of {JOBS.length} right is a pass. Careful work counts: the right person, the right number, the file saved where it belongs.
          </li>
          <li>
            <b>Each job has a one-line hint</b> if you need it. Your scorecard says how many you used.
          </li>
          <li>
            <b>You can take it again.</b> Each try is a fresh Monday, and your best result is the one kept.
          </li>
        </ul>
        <div className="dr2f-start-go">
          {carryOn ? (
            <Btn size="lg" onClick={() => onStart(false)}>
              Carry on with your morning <Arrow />
            </Btn>
          ) : (
            <Btn size="lg" onClick={() => onStart(true)}>
              Start Monday morning <Arrow />
            </Btn>
          )}
          {best && (
            <span className="dr2f-start-best" data-pass={best.passed ? "" : undefined}>
              Your best so far: {best.right} of {JOBS.length} right{best.passed ? ", passed" : ""}.
            </span>
          )}
        </div>
      </div>
    </main>
  );
}

/* ── the morning ───────────────────────────────────────────────────── */

function Work({ run, first, update, onFinish }: { run: Run; first: boolean; update: (fn: (r: Run) => Run) => void; onFinish: (marks: JobMark[]) => void }) {
  const handle = useRef<SimHandle | null>(null);
  const raw = useRef<SimEvent[]>([]);
  const dirty = useRef(false);
  const [hintFor, setHintFor] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  /* the seed is fixed for this mount: a reload starts the clock where it was */
  const seed = useMemo(() => {
    const s = finalSeed(first);
    return first ? s : { ...s, open: [], clock: clockOf(run.simNow) ?? s.clock };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    raw.current = first ? [] : loadEvents();
    if (first) saveEvents([]);
    /* events and the clock are saved now and then, and when the page goes */
    const flush = () => {
      if (!dirty.current) return;
      dirty.current = false;
      saveEvents(raw.current);
    };
    const t = setInterval(() => {
      flush();
      const now = handle.current?.now?.();
      if (now) update((r) => (r.phase === "work" ? { ...r, simNow: now } : r));
    }, 4000);
    const bye = () => {
      dirty.current = true;
      flush();
      const now = handle.current?.now?.();
      if (now) {
        try {
          const r = JSON.parse(window.localStorage.getItem(FKEY.run) ?? "null") as Run | null;
          if (r && r.phase === "work") window.localStorage.setItem(FKEY.run, JSON.stringify({ ...r, simNow: now }));
        } catch {
          /* storage blocked */
        }
      }
    };
    window.addEventListener("pagehide", bye);
    return () => {
      clearInterval(t);
      window.removeEventListener("pagehide", bye);
      bye();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onEvent = useCallback((e: SimEvent, h: SimHandle) => {
    handle.current = h;
    raw.current = addEvent(raw.current, e);
    dirty.current = true;
    (window as unknown as { __dr2Events?: SimEvent[] }).__dr2Events?.push(e);
  }, []);

  const openHint = (id: string) => {
    setHintFor((h) => (h === id ? null : id));
    if (!run.hints.includes(id)) update((r) => ({ ...r, hints: [...r.hints, id] }));
  };
  const toggleTick = (id: string) => update((r) => ({ ...r, ticks: r.ticks.includes(id) ? r.ticks.filter((x) => x !== id) : [...r.ticks, id] }));

  const finish = () => {
    const h = handle.current;
    if (!h) return;
    setBusy(true);
    saveEvents(raw.current);
    const ctx: StepCtx = {
      events: [],
      raw: raw.current,
      mail: h.mail(),
      fs: h.fs(),
      book: (p?: string) => h.workbook?.(p) ?? null,
      doc: (p?: string) => h.document?.(p) ?? null,
      teams: h.teams?.(),
      web: h.web?.(),
      copilot: h.copilot?.(),
      screen: h.screen?.(),
      now: h.now?.(),
    };
    onFinish(markAll(ctx));
  };

  const hintJob = JOBS.find((j) => j.id === hintFor);
  const hintNo = JOBS.findIndex((j) => j.id === hintFor) + 1;
  /* On a short screen an opened hint can sit below the jobs, out of sight:
   * the rail scrolls it up into view, above Finish (UAT 24 Dec). */
  const hintBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = hintBox.current;
    const rail = h?.parentElement;
    if (!hintFor || !h || !rail) return;
    const fin = rail.querySelector<HTMLElement>(".dr2f-finish");
    const rr = rail.getBoundingClientRect();
    const hr = h.getBoundingClientRect();
    const over = hr.bottom - (rr.bottom - (fin?.offsetHeight ?? 0) - 8);
    if (over > 0) rail.scrollTop += Math.min(over, hr.top - rr.top);
  }, [hintFor]);

  return (
    <main className="dr2f-work">
      <div className="dr2f-stage">
        <SimSlot seed={seed} storageKey={FINAL_PC} office={finalOffice()} fill onEvent={onEvent} handleRef={(h: SimHandle | null) => void (handle.current = h)} />
      </div>
      <aside className="dr2f-rail" aria-label="This morning's jobs" data-confirm={confirm ? "" : undefined}>
        <div className="dr2f-rail-head">
          <div className="dr2f-rail-title">Daniel&apos;s jobs</div>
          <div className="dr2f-rail-sub">Any order. The details are in his email.</div>
        </div>
        <ol className="dr2f-jobs">
          {JOBS.map((j, i) => {
            const ticked = run.ticks.includes(j.id);
            return (
              <li key={j.id} className="dr2f-job" data-ticked={ticked ? "" : undefined} data-hint={hintFor === j.id ? "" : undefined}>
                <button type="button" className="dr2f-tick" role="checkbox" aria-checked={ticked} aria-label={`Tick off: ${j.title}`} onClick={() => toggleTick(j.id)} data-sim="final.tick">
                  {ticked ? <Tick size={18} /> : <span className="dr2f-n">{i + 1}</span>}
                </button>
                <span className="dr2f-job-title">{j.title}</span>
                <button type="button" className="dr2f-hint-btn" aria-expanded={hintFor === j.id} onClick={() => openHint(j.id)} data-sim={`final.hint.${j.id}`}>
                  Hint
                </button>
              </li>
            );
          })}
        </ol>
        <div className="dr2f-hint" aria-live="polite" ref={hintBox}>
          {hintJob ? (
            <>
              <span className="dr2f-hint-k">Hint for job {hintNo}</span>
              {hintJob.hint}
            </>
          ) : (
            <span className="dr2f-hint-idle">Ticks are for you: they do not change your mark. Hints used: {run.hints.length}.</span>
          )}
        </div>
        <div className="dr2f-finish">
          {confirm ? (
            <div className="dr2f-confirm" role="group" aria-label="Finish the morning">
              <p>Finish now? Daniel looks over everything as it is. Anything not done counts as not done.</p>
              <div className="dr2f-confirm-btns">
                <Btn tone="good" onClick={finish} disabled={busy} data-sim="final.finishYes">
                  Yes, finish
                </Btn>
                <Btn tone="ghost" onClick={() => setConfirm(false)} disabled={busy}>
                  Not yet
                </Btn>
              </div>
            </div>
          ) : (
            <Btn onClick={() => setConfirm(true)} data-sim="final.finish">
              Finish <Arrow />
            </Btn>
          )}
        </div>
      </aside>
    </main>
  );
}

/* ── the scorecard ─────────────────────────────────────────────────── */

const STATUS_WORD = { right: "Right", wrong: "Not right", undone: "Not done" } as const;

function Scorecard({ run, best, onAgain }: { run: Run; best: Attempt | null; onAgain: () => void }) {
  const marks = run.marks ?? [];
  const right = marks.filter((m) => m.status === "right").length;
  const passed = right >= PASS_MARK;
  const bestIsThis = !!best && best.at === run.finishedAt;
  const status = useModuleStatus();
  return (
    <main className="dr2f-score">
      <section className="dr2f-sum" data-pass={passed ? "" : undefined}>
        <div className="dr2f-sum-big">
          <span className="dr2f-sum-n">{right}</span>
          <span className="dr2f-sum-of">of {JOBS.length} right</span>
        </div>
        <div className="dr2f-sum-text">
          <h1 className="dr2f-sum-h">{passed ? "Passed. That was a real Monday morning's work." : `Not passed this time: ${PASS_MARK} of ${JOBS.length} is a pass.`}</h1>
          <p>
            Attempt {run.attempt}. Hints used: {run.hints.length}.{" "}
            {best && !bestIsThis ? `Your best, ${best.right} of ${JOBS.length}${best.passed ? " and passed" : ""}, is kept.` : best ? "This is your best result, and it is kept." : ""} {passed ? "The course home now shows the final task as finished." : "Each job below says what was wrong and which lesson to look at again."}
          </p>
        </div>
        <div className="dr2f-sum-btns">
          {/* only once the account holds every module and the pass (deskCourse.ts) */}
          <CertificateReadyLink course="desk-ready" href="/desk-ready/certificate" className="dr2-btn" attrs={{ "data-tone": "primary" }} wait>
            Download your certificate <Arrow />
          </CertificateReadyLink>
          <Btn onClick={onAgain} tone={passed ? "ghost" : "primary"} data-sim="final.again">
            Take it again
          </Btn>
          <a className="dr2-btn" data-tone={passed ? "primary" : "ghost"} href={COURSE_HOME}>
            Back to the course
          </a>
        </div>
      </section>
      <ol className="dr2f-cards">
        {marks.map((m, i) => {
          const job = JOBS.find((j) => j.id === m.id)!;
          /* a lesson in a module that is not open yet: say so, and offer the module to carry on with */
          const link = status ? moduleLink(ORDER, m.lesson.mod, status) : null;
          return (
            <li key={m.id} className="dr2f-card" data-status={m.status}>
              <div className="dr2f-card-head">
                <span className="dr2f-card-n">{i + 1}</span>
                <span className="dr2f-card-title">{job.title}</span>
                <span className="dr2f-chip" data-status={m.status}>
                  {m.status === "right" && <Tick size={14} />}
                  {STATUS_WORD[m.status]}
                </span>
              </div>
              <p className="dr2f-card-say">{m.status === "right" ? job.cv + "." : m.say}</p>
              {link && !link.open ? (
                <p className="dr2f-card-lock">
                  <span className="dr2f-card-locked">
                    <LockIcon /> {lessonLabel(m.lesson)}
                  </span>
                  <span>
                    Opens once you have finished Module {modNumber(link.after)}.{" "}
                    <a className="dr2f-card-link" href={moduleHref(link.goTo)}>
                      {link.goTo === link.after ? "Go to" : "Carry on with"} Module {modNumber(link.goTo)}
                    </a>
                  </span>
                </p>
              ) : (
                <a className="dr2f-card-link" href={lessonHref(m.lesson)}>
                  {m.status === "right" ? "Lesson" : "Look again"}: {lessonLabel(m.lesson)}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
