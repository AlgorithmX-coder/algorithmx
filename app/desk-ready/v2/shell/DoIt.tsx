"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DoStep, Lesson, SimStep } from "./types";
import { adaptEvent, type CheckResult, type SimEvent, type SimHandle, type SimSeed, type StepCtx, type StepEvent } from "./sim";
import { KEY, PC, readList, writeList } from "./store";
import { mergeNeeds } from "../win11/ensure";
import type { SendPreview } from "../win11/types";
import { resumeWeb } from "../win11/web/webState";
import { resumeCopilot } from "../win11/copilot/cpState";
import { SimSlot } from "./SimSlot";
import { stepAnswers } from "./answers";
import { OrderBoard } from "./OrderBoard";
import { PickBoard } from "./PickBoard";
import { Paper } from "./Paper";
import { Arrow, Btn, Tick } from "./ui";
import { difmEnd, showNext } from "./difm";
import { simHandles } from "./simHandles";
import { asksForSave, isSaveKey, KEEP_TO_SELF } from "./saveKey";
import type { OfficeContent } from "../win11/officeStamp";

/* Do it (spec section 6): the hands-on frame around the Windows 11
 * simulator, laid out so the simulated screen gets as much room as the
 * window allows. One slim strip on top holds the step counter, the "What
 * to do" line, the feedback and the step's buttons; the simulator fills the
 * rest; the hint ladder (a hint, another hint, show me where, do it for me)
 * and the "Stuck? See it a different way" map sit in a narrow rail beside
 * it (under it on smaller screens). Checks read the simulator's event log,
 * never the page. A step that brings its own seed starts on a fresh
 * simulator, so nothing typed carries into the next box. */

type Msg = { tone: "fail" | "nudge" | "good" | "did"; text: string } | null;

const RUNGS = ["Give me a hint", "Another hint", "Show me where", "Do it for me"] as const;

/** A run's seed, for a simulator started part-way through the run. */
export function resumeSeed(seed: SimSeed | undefined): SimSeed | undefined {
  if (!seed) return seed;
  /* a call in progress carries on: only the step that begins the run starts it afresh */
  const teams = seed.needs?.teams && { ...seed.needs.teams, meeting: seed.needs.teams.meeting?.state === "none" || seed.needs.teams.meeting?.state === "prejoin" ? undefined : seed.needs.teams.meeting };
  /* nor does what the run clears at its start: by now that is the learner's own work */
  /* and a site already open in Edge is brought back, not opened again in a new tab */
  const open = seed.open?.map((o) => (o.startsWith("edge:") ? `edgeKeep:${o.slice(5)}` : o));
  return { ...seed, ...(open ? { open } : {}), closeExcel: false, closeWord: false, closeEdge: false, needs: seed.needs && { ...seed.needs, files: seed.needs.files?.map((f) => ({ ...f, fresh: false })), clear: undefined, remind: undefined, web: resumeWeb(seed.needs.web), copilot: resumeCopilot(seed.needs.copilot), ...(teams ? { teams } : {}) } };
}

/** The step a learner comes back to: the first not done yet, or the last. */
export function resumeAt(passed: readonly boolean[]): number {
  const next = passed.findIndex((v) => !v);
  return next < 0 ? passed.length - 1 : next;
}

export function DoIt({ lesson, index, total, office, onNext }: { lesson: Lesson; index: number; total: number; office?: OfficeContent; onNext: () => void }) {
  const steps = lesson.doIt.steps;
  const [at, setAt] = useState(0);
  const atRef = useRef(at);
  atRef.current = at;
  const [passed, setPassed] = useState<boolean[]>(() => steps.map(() => false));
  const passedRef = useRef(passed);
  passedRef.current = passed;
  const [msg, setMsg] = useState<Msg>(null);
  const [rung, setRung] = useState(0);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [simOk, setSimOk] = useState(false);
  const [solvedOrder, setSolvedOrder] = useState(false);
  /* bumps to start the simulator again after "Put this step back" */
  const [simKey, setSimKey] = useState(0);
  const events = useRef<StepEvent[]>([]);
  const raw = useRef<SimEvent[]>([]);
  const handle = useRef<SimHandle | null>(null);
  /* which practice computer is on the page: a late event from one that has
   * left (a step with its own seed starts a fresh one) is ignored */
  const sims = useRef(simHandles<SimHandle>());
  const stage = useRef<HTMLDivElement>(null);
  const [stageH, setStageH] = useState<number | undefined>(undefined);

  /* Which steps are done is remembered, so a reload carries on from the
   * step the learner was on (the practice computer itself is remembered
   * by the simulator under desk2:pc). */
  const doneKey = KEY.doIt(lesson.id);
  const restored = useRef(false);
  useEffect(() => {
    restored.current = true;
    const saved = readList(doneKey);
    if (saved.length !== steps.length) return;
    const p = saved.map((v) => v === "1");
    passedRef.current = p;
    setPassed(p);
    setAt(resumeAt(p));
  }, [doneKey, steps.length]);
  const savePassed = useCallback((p: boolean[]) => writeList(doneKey, p.map((v) => (v ? "1" : "0"))), [doneKey]);

  const step = steps[at];
  const done = passed[at];
  const finished = passed.every(Boolean);

  /* The simulator restarts on any step that brings its own seed. */
  const seedAt = useMemo(() => {
    for (let i = at; i >= 0; i--) {
      const s = steps[i];
      if (s.kind === "sim" && s.seed) return i;
    }
    return 0;
  }, [at, steps]);
  const seedStep = steps[seedAt];
  /* Coming back part-way through a run of steps (a reload): keep the
   * learner's work. Files the first step lays out fresh stay as they were
   * left, and open workbooks come back unsaved changes and all. */
  const seed = seedStep.kind === "sim" ? (at > seedAt ? resumeSeed(seedStep.seed) : seedStep.seed) : undefined;

  /* The simulator takes every pixel of height left under the strip. On a
   * phone it takes the full width instead and the page scrolls. */
  useLayoutEffect(() => {
    const fit = () => {
      const el = stage.current;
      if (!el) return;
      if (window.innerWidth < 720) return setStageH(undefined);
      const top = el.getBoundingClientRect().top + window.scrollY;
      setStageH(Math.max(300, window.innerHeight - top - 2));
    };
    fit();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
    /* the strip is a sibling of the stage's parent, not inside it: when a
     * message makes it taller, the stage must shrink to match */
    const strip = stage.current?.closest(".dr2-do")?.querySelector(".dr2-strip");
    if (ro && strip) ro.observe(strip);
    window.addEventListener("resize", fit);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  /* A new step: put the keyboard back on the practice computer. After
   * pressing Next step the focus sat on that button, so the step's first
   * key (Ctrl+S, F2, F12) went to the browser instead of Excel. */
  useEffect(() => {
    if (step.kind !== "sim") return;
    let tries = 0;
    let t: ReturnType<typeof setTimeout>;
    const put = () => {
      const el = stage.current?.querySelector<HTMLElement>(".w11-fit");
      if (el) {
        if (!el.contains(document.activeElement)) el.focus({ preventScroll: true });
      } else if (tries++ < 40) t = setTimeout(put, 150);
    };
    t = setTimeout(put, 60);
    return () => clearTimeout(t);
  }, [at, step.kind]);

  /* A step that says "press Ctrl+S": the key is the practice computer's
   * from the moment the step opens, wherever the keyboard happens to be
   * (still on Next step, on the page, in Excel's Name Box). */
  const wantsSave = asksForSave(step);
  useEffect(() => {
    if (!wantsSave) return;
    const key = (e: KeyboardEvent) => {
      if (!isSaveKey(e)) return;
      e.preventDefault();
      const fit = stage.current?.querySelector<HTMLElement>(".w11-fit");
      if (!fit) return;
      const t = e.target instanceof Element ? e.target : null;
      if (t && fit.contains(t) && !t.closest(KEEP_TO_SELF)) return;
      e.stopPropagation();
      fit.focus({ preventScroll: true });
      fit.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, code: e.code, ctrlKey: e.ctrlKey, metaKey: e.metaKey, bubbles: true, cancelable: true }));
    };
    document.addEventListener("keydown", key, true);
    return () => document.removeEventListener("keydown", key, true);
  }, [wantsSave, at]);

  const markPassed = useCallback(
    (i: number) => {
      setPassed((p) => {
        const n = p.map((v, j) => (j === i ? true : v));
        passedRef.current = n;
        savePassed(n);
        return n;
      });
    },
    [savePassed],
  );

  /** What a check reads: the events since the step began, and the
   *  remembered computer's mailbox and files as they are now. */
  const ctxNow = useCallback((): StepCtx => ({ events: events.current, raw: raw.current, mail: handle.current?.mail(), fs: handle.current?.fs(), book: (p?: string) => handle.current?.workbook?.(p) ?? null, doc: (p?: string) => handle.current?.document?.(p) ?? null, teams: handle.current?.teams?.(), web: handle.current?.web?.(), copilot: handle.current?.copilot?.(), screen: handle.current?.screen?.(), now: handle.current?.now?.() }), []);

  /** Asked by Outlook when Send is pressed: a step with holdSend keeps a
   *  wrong email back, draft open, so it can be put right where it is. */
  const sendCheck = useCallback(
    (draft: SendPreview): string | null => {
      const i = atRef.current;
      const s = steps[i];
      if (busyRef.current || passedRef.current[i] || s?.kind !== "sim" || !s.holdSend) return null;
      return s.holdSend(ctxNow(), draft);
    },
    [steps, ctxNow],
  );
  /** Asked by Outlook as an email goes: only this step's own colleagues
   *  may write back to it. */
  const answers = useCallback(() => stepAnswers(steps, atRef.current), [steps]);
  /** Which step a colleague's answer was set off on, so a reload of that
   *  step lets it pop up as usual. The simulator can start before the saved
   *  steps are read back: then it is the step the learner is put back on. */
  const stepMark = useCallback(() => {
    const saved = restored.current ? [] : readList(doneKey);
    const i = saved.length === steps.length ? resumeAt(saved.map((v) => v === "1")) : atRef.current;
    return `${lesson.id}/${steps[i]?.id ?? i}`;
  }, [lesson.id, steps, doneKey]);
  const takeHandle = useCallback(
    (h: SimHandle | null) => {
      sims.current.take(h);
      handle.current = h;
      h?.holdSend?.(sendCheck);
      h?.answerOnly?.(answers);
      h?.stepMark?.(stepMark);
    },
    [sendCheck, answers, stepMark],
  );

  const settle = useCallback(
    (r: CheckResult, from: "event" | "button") => {
      if (r.status === "pass") {
        markPassed(at);
        setMsg(busyRef.current ? { tone: "did", text: `Done for you. ${step.didIt}` } : { tone: "good", text: [step.done, r.note].filter(Boolean).join(" ") });
      } else if (busyRef.current) return; // let "Do it for me" finish before judging
      else if (r.status === "fail") setMsg({ tone: "fail", text: r.reason });
      else if (r.nudge) setMsg({ tone: "nudge", text: r.nudge });
      else if (r.clear && from === "event") setMsg((m) => (m?.tone === "nudge" ? null : m));
      else if (from === "button") setMsg({ tone: "nudge", text: "Not yet. Read the What to do line again, then have another go." });
    },
    [at, step, markPassed],
  );

  const onEvent = useCallback(
    (e: SimEvent) => {
      /* a test hook: a page that sets window.__dr2Events = [] sees every raw event */
      (window as unknown as { __dr2Events?: SimEvent[] }).__dr2Events?.push(e);
      if (step.kind !== "sim" || passedRef.current[at]) return;
      events.current.push(adaptEvent(e));
      raw.current.push(e);
      if (step.commit === "auto") settle(step.check(ctxNow()), "event");
      else if (!busyRef.current) setMsg((m) => (m && m.tone !== "did" ? null : m));
    },
    [step, at, settle, ctxNow],
  );

  const goStep = (i: number) => {
    events.current = [];
    raw.current = [];
    setMsg(null);
    setRung(0);
    setSolvedOrder(false);
    setMapOpen(false);
    setAt(i);
  };

  async function climb() {
    const next = rung + 1;
    setRung(next);
    if (next === 3) {
      if (step.kind === "sim" && handle.current) handle.current.pulse(step.showMe);
      else if (step.kind === "order") setMsg({ tone: "nudge", text: `The first one is: ${step.items[0]}.` });
      else if (step.kind === "pick") setMsg({ tone: "nudge", text: step.several ? `One of them is: ${step.options.find((o) => o.correct)?.text}.` : step.hints[1] });
    }
    if (next === 4) await doItForMe();
  }

  /* "Do it for me": the simulator performs the step, slowly and visibly.
   * The step completes only when the check passes on what it really did. */
  async function doItForMe() {
    if (step.kind === "order" || step.kind === "pick") {
      setSolvedOrder(true);
      markPassed(at);
      setMsg({ tone: "did", text: `Done for you. ${step.didIt}` });
      return;
    }
    const h = handle.current;
    if (!h) {
      setMsg({ tone: "nudge", text: "The practice desktop has not loaded yet, so it cannot do this for you. Refresh the page, then try again." });
      return;
    }
    /* Something already went wrong in this step (a wrong email sent, a
     * link clicked): put the step back first, so what it does is judged on
     * its own. Only for a step that starts the simulator itself. */
    if (at === seedAt && seed?.needs && (step as SimStep).check(ctxNow()).status === "fail") {
      h.restore(seed.needs);
      events.current = [];
      raw.current = [];
    }
    /* A wrong email Send kept back is this step's own wrong go: it goes
     * first, so no spare copy is left in Drafts (a step later in its run
     * is not put back above). */
    if ((step as SimStep).holdSend) h.dropHeld?.();
    const startedAt = at;
    busyRef.current = true;
    setBusy(true);
    setMsg(null);
    let failed: string | null = null;
    try {
      for (const p of (step as SimStep).perform) await h.perform(p.action, p.arg);
    } catch (err) {
      failed = err instanceof Error ? err.message : String(err);
    }
    busyRef.current = false;
    setBusy(false);
    const r = (step as SimStep).check(ctxNow());
    const end = difmEnd(startedAt, atRef.current, r.status);
    if (end === "skip") return; // the learner has moved on: say nothing over the new step
    if (end === "did") {
      markPassed(at);
      setMsg({ tone: "did", text: `Done for you. ${step.didIt}` });
    } else {
      if (failed) console.warn(`Do it for me could not finish ${step.id}: ${failed}`);
      setMsg({ tone: "nudge", text: "The practice desktop could not finish that for you. Use the hints and try it yourself, or go back a step and start this one again." });
    }
  }

  /* "Put this step back to the start": for a learner who has got into a
   * mess. Puts back what the step (or the run of steps it belongs to)
   * needs on the remembered computer, starts the simulator again, and
   * returns to the step that began the run. Everything else stays. */
  const putBack = () => {
    if (busyRef.current) return;
    const run = steps.slice(seedAt, at + 1).map((s) => (s.kind === "sim" ? s.seed?.needs : undefined));
    handle.current?.restore(mergeNeeds(run));
    setPassed((p) => {
      const n = p.map((v, j) => (j >= seedAt && j <= at ? false : v));
      passedRef.current = n;
      savePassed(n);
      return n;
    });
    goStep(seedAt);
    setSimKey((k) => k + 1);
    setMsg({ tone: "nudge", text: seedAt === at ? "Put back. This step starts again from the beginning, and nothing else on the practice computer has changed." : `Put back to the start of step ${seedAt + 1}, where this part began. Nothing else on the practice computer has changed.` });
  };

  const checkButton = () => {
    if (step.kind !== "sim") return;
    const r = step.check(ctxNow());
    settle(r, "button");
    /* not right yet: put the learner straight back in the box to fix it */
    if (r.status !== "pass") stage.current?.querySelector<HTMLTextAreaElement>("textarea[data-sim=\"notepad.text\"]")?.focus({ preventScroll: true });
  };

  return (
    <div className="dr2-do">
      <div className="dr2-strip" data-done={done ? "" : undefined}>
        <div className="dr2-strip-step" aria-label={`Step ${at + 1} of ${steps.length}`}>
          <span className="dr2-strip-k">What to do</span>
          <span className="dr2-steps">
            Step {at + 1} of {steps.length}
            <span className="dr2-steps-dots" aria-hidden>
              {steps.map((_, i) => (
                <i key={i} data-state={passed[i] ? "done" : i === at ? "now" : undefined} />
              ))}
            </span>
          </span>
        </div>
        <div className="dr2-strip-main">
          <p className="dr2-strip-say">{step.say}</p>
          <div aria-live="polite">
            {msg && (
              <p className="dr2-msg" data-tone={msg.tone}>
                {(msg.tone === "good" || msg.tone === "did") && <Tick />}
                <span>{msg.text}</span>
              </p>
            )}
            {busy && !msg && <p className="dr2-msg" data-tone="busy">Watch the practice desktop: doing it now...</p>}
          </div>
        </div>
        <div className="dr2-strip-actions">
          {step.kind === "sim" && step.commit === "button" && !done && (
            <Btn onClick={checkButton} disabled={busy}>
              Check my answer
            </Btn>
          )}
          {showNext(done, busy, at, steps.length) && (
            <Btn onClick={() => goStep(at + 1)}>
              Next step <Arrow />
            </Btn>
          )}
          {finished && !busy && (
            <Btn tone="good" onClick={onNext}>
              On to the quick check <Arrow />
            </Btn>
          )}
        </div>
      </div>

      <div className="dr2-do-body" style={step.kind === "sim" && stageH ? { ["--dr2-stage-h" as string]: `${stageH}px` } : undefined}>
        <div ref={stage} className="dr2-do-stage" style={{ height: step.kind === "sim" ? stageH : undefined }}>
          {step.kind === "sim" ? (
            <SimSlot
              key={`seed-${seedAt}-${simKey}`}
              seed={seed}
              storageKey={PC}
              office={office}
              fill
              onEvent={(e, h) => {
                if (!sims.current.fromEvent(h)) return;
                handle.current = h;
                onEvent(e);
              }}
              handleRef={takeHandle}
              onReady={setSimOk}
            />
          ) : step.kind === "pick" ? (
            <div className="dr2-orderstage dr2-pickstage">
              <PickBoard key={`pick-${at}-${solvedOrder || done ? "x" : ""}`} show={step.show} options={step.options} several={step.several} locked={solvedOrder || done} onCheck={(got) => settle(step.check(got), "button")} />
            </div>
          ) : (
            <div className="dr2-orderstage">
              {solvedOrder ? (
                <OrderBoard key={`solved-${at}`} items={(step as Extract<DoStep, { kind: "order" }>).items} locked onCheck={() => {}} />
              ) : (
                <OrderBoard key={`order-${at}`} items={(step as Extract<DoStep, { kind: "order" }>).items} locked={done} onCheck={(got) => settle((step as Extract<DoStep, { kind: "order" }>).check(got), "button")} />
              )}
            </div>
          )}
        </div>

        <aside className="dr2-rail" aria-label="Help with this step">
          <div className="dr2-rail-head">
            <div className="dr2-eyebrow">
              Lesson {index + 1} of {total} <span aria-hidden>·</span> Do it
            </div>
            <div className="dr2-rail-title">{lesson.title}</div>
            <div className="dr2-rail-format">{lesson.doIt.format}</div>
          </div>
          {step.kind === "sim" && step.paper?.length ? <Paper key={step.id} docs={step.paper} /> : null}
          {step.kind === "sim" && step.keyNote && <p className="dr2-rail-note">{step.keyNote}</p>}
          {!done && (
            <div className="dr2-ladder">
              <div className="dr2-ladder-label">Need a hand?</div>
              {rung < RUNGS.length && (
                <button type="button" className="dr2-rung" data-last={rung === 3 ? "" : undefined} onClick={climb} disabled={busy}>
                  {RUNGS[rung]}
                </button>
              )}
              {rung > 0 && rung < RUNGS.length && <span className="dr2-ladder-left">{RUNGS.length - rung} more after this</span>}
              {rung > 0 && (
                <ol className="dr2-hints">
                  {step.hints.slice(0, Math.min(rung, 2)).map((h, i) => (
                    <li key={i}>
                      <span className="dr2-hint-k">Hint {i + 1}</span>
                      {h}
                    </li>
                  ))}
                  {rung >= 3 && step.kind === "sim" && (
                    <li>
                      <span className="dr2-hint-k">Look</span>
                      {simOk ? "The place to click is flashing on the practice desktop." : "The practice desktop has not loaded, so it cannot point. The hints above say where to look."}
                    </li>
                  )}
                </ol>
              )}
            </div>
          )}
          {step.kind === "sim" && (
            <button type="button" className="dr2-putback" onClick={putBack} disabled={busy}>
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
                <path d="M3.5 6.5 A5 5 0 1 1 3 9.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M2.5 3 V7 H6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Put this step back to the start
            </button>
          )}
          <div className="dr2-stuck">
            <div className="dr2-stuck-title">Stuck? See it a different way.</div>
            <div className="dr2-stuck-body">Everyone finds this fiddly at first. Here is the whole activity as a simple map.</div>
            <Btn tone="ghost" onClick={() => setMapOpen((o) => !o)}>
              {mapOpen ? "Hide the map" : "Show me the map"}
            </Btn>
            {mapOpen && (
              <ol className="dr2-map">
                {steps.map((s, i) => (
                  <li key={s.id} data-state={passed[i] ? "done" : i === at ? "now" : undefined}>
                    <span className="dr2-map-n">{passed[i] ? <Tick size={16} /> : i + 1}</span>
                    <span className="dr2-map-text">
                      {i === at && <span className="dr2-map-here">You are here</span>}
                      {s.say}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
