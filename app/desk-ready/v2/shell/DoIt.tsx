"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DoStep, Lesson, SimStep } from "./types";
import { adaptEvent, type CheckResult, type SimEvent, type SimHandle, type StepEvent } from "./sim";
import { SimSlot } from "./SimSlot";
import { OrderBoard } from "./OrderBoard";
import { Arrow, Btn, Tick } from "./ui";

/* Do it (spec section 6): the hands-on frame around the Windows 11
 * simulator. Above it, one "What to do" line and a step counter; below it,
 * the hint ladder (a hint, another hint, show me where, do it for me) and
 * the "Stuck? See it a different way" roadmap. Checks read the simulator's
 * event log, never the page. Every step that brings its own seed starts on
 * a fresh simulator, so nothing typed carries into the next box. */

type Msg = { tone: "fail" | "nudge" | "good" | "did"; text: string } | null;

const RUNGS = ["Give me a hint", "Another hint", "Show me where", "Do it for me"] as const;

export function DoIt({ lesson, index, total, onNext }: { lesson: Lesson; index: number; total: number; onNext: () => void }) {
  const steps = lesson.doIt.steps;
  const [at, setAt] = useState(0);
  const [passed, setPassed] = useState<boolean[]>(() => steps.map(() => false));
  const [msg, setMsg] = useState<Msg>(null);
  const [rung, setRung] = useState(0);
  const [busy, setBusy] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [simOk, setSimOk] = useState(false);
  const [solvedOrder, setSolvedOrder] = useState(false);
  const events = useRef<StepEvent[]>([]);
  const handle = useRef<SimHandle | null>(null);
  const slotTop = useRef<HTMLDivElement>(null);
  const [maxH, setMaxH] = useState<number | undefined>(undefined);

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
  const seed = seedStep.kind === "sim" ? seedStep.seed : undefined;

  /* Fit the simulated screen in the height left below the What-to-do bar. */
  useLayoutEffect(() => {
    const fit = () => {
      const el = slotTop.current?.querySelector(".dr2-simslot") ?? slotTop.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const h = window.innerHeight - Math.min(top, window.innerHeight * 0.55) - 16;
      setMaxH(window.innerWidth < 600 ? undefined : Math.max(260, h));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [at, msg, done, busy]);

  const settle = useCallback(
    (r: CheckResult, from: "event" | "button") => {
      if (r.status === "pass") {
        setPassed((p) => p.map((v, i) => (i === at ? true : v)));
        setMsg({ tone: "good", text: [step.done, r.note].filter(Boolean).join(" ") });
      } else if (r.status === "fail") setMsg({ tone: "fail", text: r.reason });
      else if (r.nudge) setMsg({ tone: "nudge", text: r.nudge });
      else if (from === "button") setMsg({ tone: "nudge", text: "Not yet. Read the What to do line again, then have another go." });
    },
    [at, step],
  );

  const onEvent = useCallback(
    (e: SimEvent) => {
      if (step.kind !== "sim" || passed[at]) return;
      events.current.push(adaptEvent(e));
      if (step.commit === "auto") settle(step.check({ events: events.current }), "event");
      else if (msg && msg.tone !== "did") setMsg(null);
    },
    [step, passed, at, settle, msg],
  );

  const goStep = (i: number) => {
    events.current = [];
    setMsg(null);
    setRung(0);
    setSolvedOrder(false);
    setAt(i);
  };

  async function climb() {
    const next = rung + 1;
    setRung(next);
    if (next === 3) {
      if (step.kind === "sim" && handle.current) handle.current.pulse(step.showMe);
      else if (step.kind === "order") setMsg({ tone: "nudge", text: `The first one is: ${step.items[0]}.` });
      else setMsg({ tone: "nudge", text: "The practice desktop has not loaded, so it cannot point. The hints above say where to look." });
    }
    if (next === 4) await doItForMe();
  }

  async function doItForMe() {
    if (step.kind === "order") {
      setSolvedOrder(true);
      setPassed((p) => p.map((v, i) => (i === at ? true : v)));
      setMsg({ tone: "did", text: `Done for you. ${step.didIt}` });
      return;
    }
    const h = handle.current;
    setBusy(true);
    try {
      if (h) for (const p of (step as SimStep).perform) await h.perform(p.action, p.arg);
    } catch {
      /* a perform the simulator does not know yet: the step still completes */
    }
    setBusy(false);
    setPassed((p) => p.map((v, i) => (i === at ? true : v)));
    setMsg({ tone: "did", text: `Done for you. ${step.didIt}` });
  }

  const checkButton = () => {
    if (step.kind !== "sim") return;
    settle(step.check({ events: events.current }), "button");
  };

  return (
    <div className="dr2-do">
      <header className="dr2-beat-head">
        <div className="dr2-eyebrow">
          Lesson {index + 1} of {total} <span aria-hidden>·</span> Do it <span aria-hidden>·</span> {lesson.doIt.format}
        </div>
        <h2 className="dr2-beat-title">{lesson.title}</h2>
        <p className="dr2-beat-sub">{lesson.doIt.intro}</p>
      </header>

      <div className="dr2-todo" data-done={done ? "" : undefined}>
        <div className="dr2-todo-top">
          <span className="dr2-todo-label">What to do</span>
          <span className="dr2-steps" aria-label={`Step ${at + 1} of ${steps.length}`}>
            Step {at + 1} of {steps.length}
            <span className="dr2-steps-dots" aria-hidden>
              {steps.map((_, i) => (
                <i key={i} data-state={passed[i] ? "done" : i === at ? "now" : undefined} />
              ))}
            </span>
          </span>
        </div>
        <p className="dr2-todo-say">{step.say}</p>
        {step.kind === "sim" && step.keyNote && <p className="dr2-todo-key">{step.keyNote}</p>}
        <div className="dr2-todo-msg" aria-live="polite">
          {msg && (
            <p className="dr2-msg" data-tone={msg.tone}>
              {(msg.tone === "good" || msg.tone === "did") && <Tick />}
              <span>{msg.text}</span>
            </p>
          )}
        </div>
        <div className="dr2-todo-actions">
          {step.kind === "sim" && step.commit === "button" && !done && (
            <Btn onClick={checkButton} disabled={busy}>
              Check my answer
            </Btn>
          )}
          {done && at < steps.length - 1 && (
            <Btn onClick={() => goStep(at + 1)}>
              Next step <Arrow />
            </Btn>
          )}
          {finished && (
            <Btn tone="good" onClick={onNext}>
              On to the quick check <Arrow />
            </Btn>
          )}
          {busy && <span className="dr2-foot-note">Watch the practice desktop: doing it now...</span>}
        </div>
      </div>

      <div ref={slotTop} className="dr2-do-stage">
        {step.kind === "sim" ? (
          <div className="dr2-simframe">
            <SimSlot key={`seed-${seedAt}`} seed={seed} maxHeight={maxH} onEvent={(e, h) => {
              handle.current = h;
              onEvent(e);
            }} handleRef={(h: SimHandle | null) => {
              handle.current = h;
            }} onReady={setSimOk} />
          </div>
        ) : (
          <div className="dr2-orderstage">
            {solvedOrder ? <OrderBoard key={`solved-${at}`} items={(step as Extract<DoStep, { kind: "order" }>).items} locked onCheck={() => {}} /> : (
              <OrderBoard
                key={`order-${at}`}
                items={(step as Extract<DoStep, { kind: "order" }>).items}
                locked={done}
                onCheck={(got) => settle((step as Extract<DoStep, { kind: "order" }>).check(got), "button")}
              />
            )}
          </div>
        )}
      </div>

      {!done && (
        <div className="dr2-ladder">
          <div className="dr2-ladder-row">
            <span className="dr2-ladder-label">Need a hand?</span>
            {rung < RUNGS.length ? (
              <button type="button" className="dr2-rung" data-last={rung === 3 ? "" : undefined} onClick={climb} disabled={busy}>
                {RUNGS[rung]}
              </button>
            ) : null}
            {rung > 0 && rung < RUNGS.length && <span className="dr2-ladder-left">{RUNGS.length - rung} more after this</span>}
          </div>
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

      <div className="dr2-stuck">
        <div className="dr2-stuck-strip">
          <div>
            <div className="dr2-stuck-title">Stuck? See it a different way.</div>
            <div className="dr2-stuck-body">Everyone finds this fiddly at first. Here is the whole activity as a simple map, one step at a time.</div>
          </div>
          <Btn tone="ghost" onClick={() => setMapOpen((o) => !o)}>
            {mapOpen ? "Hide the map" : "Show me the map"}
          </Btn>
        </div>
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
    </div>
  );
}
