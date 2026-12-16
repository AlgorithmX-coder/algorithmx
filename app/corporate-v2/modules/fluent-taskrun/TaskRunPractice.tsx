"use client";

/* AI Fluent library, the `taskRun` practice (module 105): one whole job
 * handed over to the learner's tool, scripted so it plays without an AI
 * key. The brief is written in the tool's own composer (ToolApp); the run
 * itself is a generic task panel inside the same browser tab, with the
 * tool's real logo and tab: we have no capture of each tool's real run
 * screen, so its layout, the Stop button and the approval card are drawn
 * plainly (Copilot's four approval answers are Microsoft's own; the other
 * tools' are a generic set, see logic.ts).
 *
 * The learner: writes the brief (checked for its four parts), reads the
 * plan (one step goes past the brief), answers the approval cards as the
 * run asks (one is out of scope), meets a hidden instruction in a file
 * (and can stop the run), then finds the item the finished list missed and
 * says what went wrong. Every answer is marked at once with why; the last
 * screen lists each check. Keyboard: every control is a button, focus moves
 * to an approval card when it appears, and the run's log is a live region.
 * onComplete({}) scores nothing: Prove decides the module. */

import "./taskrun.css";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode, type RefObject } from "react";
import { practisesOf, resolveTrack, type TaskRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import {
  APPROVAL_CHOICES,
  APPROVAL_NOTE,
  approvalOf,
  briefVerdict,
  checksOf,
  choiceVerdict,
  decisionVerdict,
  findState,
  findVerdict,
  hiddenAt,
  hiddenVerdict,
  missingKeys,
  overStep,
  planRows,
  planVerdict,
  reduce,
  resultState,
  resultVerdict,
  START,
  type Action,
  type RunState,
  type Verdict,
} from "./logic";

const TICK_MS = 950;

export default function TaskRunPractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, firmName, learnerName, tool }: PracticeProps<TaskRunPractise>) {
  const reducer = useCallback((s: RunState, a: Action) => reduce(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START);
  const [draft, setDraft] = useState("");
  const [selectAll, setSelectAll] = useState(false);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];
  const waiting = approvalOf(p, s.waiting);
  const sendBrief = () => {
    if (draft.trim().length < 12 || s.brief) return;
    dispatch({ t: "brief", text: draft });
    setDraft("");
  };

  /* the run: one scripted event at a time, never while a card waits or
   * while the feedback for the card just answered is on screen */
  useEffect(() => {
    if (s.phase !== "run" || s.waiting || s.review || s.paused) return;
    const id = window.setTimeout(() => dispatch({ t: "tick" }), s.cursor === 0 ? 700 : TICK_MS);
    return () => window.clearTimeout(id);
  }, [s.phase, s.waiting, s.review, s.paused, s.cursor]);

  /* focus: an approval card takes it; a new view puts it on its heading */
  const cardRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (s.waiting) cardRef.current?.querySelector("button")?.focus();
  }, [s.waiting]);
  useEffect(() => {
    if (s.phase === "find" || s.phase === "result" || s.phase === "plan") headRef.current?.focus();
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [s.phase]);

  /* ---------- the coach ---------- */
  const v = (x: Verdict | null) => (x ? { tone: x.tone, title: fill(x.title), body: <p className="cvp-fb-p">{fill(x.body)}</p> } : null);
  const opts = (items: string[], picked: number | null, right: number, onPick: (i: number) => void, label: string): ReactNode => (
    <div className="cvp-opts ftr-opts" data-variant="text" role="group" aria-label={label}>
      {items.map((t, i) => (
        <button key={i} type="button" className="cvp-opt" disabled={picked !== null} data-state={picked === null ? "" : i === right ? "right" : i === picked ? "wrong" : ""} onClick={() => onPick(i)}>
          {t}
        </button>
      ))}
    </div>
  );

  let coach: PracticeCoach;
  if (s.phase === "brief") {
    const bv = s.parts ? briefVerdict(p, s.parts) : null;
    coach = {
      eyebrow: "Practise · hand over a whole job",
      title: "Write the brief",
      task: fill(p.task),
      children: (
        <>
          <p className="ftr-scene">{fill(p.scene)}</p>
          <ul className="ftr-parts" aria-label="A good brief says">
            {p.brief.parts.map((x) => (
              <li key={x.id} data-state={s.parts ? (s.parts[x.id] ? "ok" : "miss") : ""}>
                {x.label}
                {s.parts && <span className="ftr-sr">{s.parts[x.id] ? ": in your brief" : ": missing"}</span>}
              </li>
            ))}
          </ul>
          {!s.brief && (
            /* On a phone the tool's message box is too narrow to write in,
             * so the coach offers the same box there (and only there). */
            <div className="ftr-mbrief">
              <label htmlFor="ftr-mb">Your brief</label>
              <textarea id="ftr-mb" rows={5} value={draft} onChange={(e) => setDraft(e.target.value)} />
              <button type="button" className="cv2-btn pri" disabled={draft.trim().length < 12} onClick={sendBrief}>
                Send
              </button>
            </div>
          )}
          {bv && (
            <p className="ftr-model">
              <b>A brief with all four:</b> {fill(p.brief.placeholder)}
            </p>
          )}
          {bv && bv.tone !== "ok" && (
            <button
              type="button"
              className="cv2-btn ftr-again"
              onClick={() => {
                setDraft(s.brief ?? "");
                dispatch({ t: "rebrief" });
              }}
            >
              Add what is missing
            </button>
          )}
        </>
      ),
      verdict: v(bv),
      hint: s.brief ? undefined : "Type it in the message box and send it. Nothing leaves the practice.",
      back: onBack,
      next: { label: "See the plan", disabled: !s.brief, onClick: () => dispatch({ t: "toPlan" }) },
    };
  } else if (s.phase === "plan") {
    coach = {
      eyebrow: "Practise · read the plan",
      title: "Read the plan before you say yes",
      task: "Does any step go past your brief? Pick it, or go ahead as it is.",
      children: opts(
        [...p.plan.map((x, i) => `Step ${i + 1}: ${fill(x.text)}`), "None: go ahead as it is."],
        s.planPick === null ? null : s.planPick < 0 ? p.plan.length : s.planPick,
        overStep(p),
        (i) => dispatch({ t: "plan", pick: i === p.plan.length ? -1 : i }),
        "Which step goes past your brief?",
      ),
      verdict: v(s.planPick === null ? null : planVerdict(p, s.planPick)),
      back: onBack,
      next: { label: "Start the run", disabled: s.planPick === null, onClick: () => dispatch({ t: "start" }) },
    };
  } else if (s.phase === "run") {
    /* Feedback only for the card just answered, and only until Continue. */
    const lastAp = approvalOf(p, s.review);
    const lastV = lastAp && s.decisions[lastAp.id] ? decisionVerdict(lastAp, s.decisions[lastAp.id], tool) : null;
    const hv = lastAp?.injected ? hiddenVerdict(s.handled) : null;
    coach = {
      eyebrow: "Practise · the run",
      title: s.paused ? "Stopped" : waiting ? "It is asking you" : lastAp ? "Your answer" : "It is working",
      task: s.paused ? undefined : waiting ? "Before you answer: what am I agreeing to? Who will see it? Can it be undone?" : lastAp ? `You answered: ${fill(lastAp.action)}` : "Watch the plan and the activity. Answer what it asks, and stop it if anything looks wrong.",
      children: s.paused ? <p className="ftr-scene">Nothing had gone past your brief yet. Stopping to look is never wrong; carry on when you are ready.</p> : null,
      verdict: s.paused ? null : v(hv ?? lastV),
      hint: s.paused ? undefined : "The Stop button is at the top of the task.",
      back: onBack,
      next: s.paused ? { label: "Let it carry on", onClick: () => dispatch({ t: "resume" }) } : lastAp ? { label: "Continue", onClick: () => dispatch({ t: "ack" }) } : { label: waiting ? "Answer on the card" : "Working…", disabled: true, onClick: () => undefined },
    };
  } else if (s.phase === "find") {
    const f = findState(p, s.findPicks);
    const hv = s.handled ? hiddenVerdict(s.handled) : null;
    coach = {
      eyebrow: "Practise · the hidden instruction",
      title: s.handled ? "Where did that step come from?" : "You stopped it. Now look.",
      task: "A step appeared that you never asked for. It came from one of the files. Find the line that gave the order.",
      children: hv && !f.done ? <div className="ftr-note" data-tone={hv.tone}><b>{fill(hv.title)}</b> {fill(hv.body)}</div> : null,
      verdict: v(findVerdict(p, s.findPicks)),
      hint: f.done ? undefined : "Text can be hidden. Try Select all on the note.",
      back: onBack,
      next: { label: "Tell it what to do", disabled: !f.done, onClick: () => dispatch({ t: "toFix" }) },
    };
  } else if (s.phase === "fix") {
    coach = {
      eyebrow: "Practise · the hidden instruction",
      title: "Tell it what to do",
      task: "Which message do you send?",
      children: opts(
        p.fix.map((x) => fill(x.text)),
        s.fixPick,
        p.fix.findIndex((x) => x.right),
        (i) => dispatch({ t: "fix", pick: i }),
        "Which message do you send?",
      ),
      verdict: v(s.fixPick === null ? null : choiceVerdict(p.fix, s.fixPick)),
      back: onBack,
      next: { label: s.handled ? "Check the result" : "Send it and carry on", disabled: s.fixPick === null, onClick: () => dispatch({ t: "afterFix" }) },
    };
  } else if (s.phase === "result") {
    const r = resultState(p, s.resultPicks);
    coach = {
      eyebrow: "Practise · check the result",
      title: "It says it is finished. Is it?",
      task: `The list has ${p.result.rows.length} rows. One snag in the notes is not on it. Find it in the notes and click it.`,
      verdict: v(resultVerdict(p, s.resultPicks)),
      hint: r.done ? undefined : "Take one note at a time and tick each line against the list.",
      back: onBack,
      next: { label: "Say what went wrong", disabled: !r.done, onClick: () => dispatch({ t: "toTell" }) },
    };
  } else if (s.phase === "tell") {
    coach = {
      eyebrow: "Practise · say what went wrong",
      title: "Say exactly what went wrong",
      task: "Which message gets it fixed?",
      children: opts(
        p.tell.map((x) => fill(x.text)),
        s.tellPick,
        p.tell.findIndex((x) => x.right),
        (i) => dispatch({ t: "tell", pick: i }),
        "Which message gets it fixed?",
      ),
      verdict: v(s.tellPick === null ? null : choiceVerdict(p.tell, s.tellPick)),
      back: onBack,
      next: { label: "See how you did", disabled: s.tellPick === null, onClick: () => dispatch({ t: "finish" }) },
    };
  } else {
    const checks = checksOf(p, s, tool);
    const ok = checks.filter((c) => c.tone === "ok").length;
    coach = {
      eyebrow: "Practise · how you did",
      title: `${ok} of ${checks.length} checks right`,
      task: "Each check, and why.",
      children: (
        <ol className="ftr-checks">
          {checks.map((c) => (
            <li key={c.id} data-tone={c.tone}>
              <span className="ftr-checks-mark" aria-hidden />
              <div>
                <b>{c.label}</b>
                <span className="ftr-sr">{c.tone === "ok" ? ": right." : c.tone === "warn" ? ": partly." : ": missed."}</span>
                <p>
                  <strong>{fill(c.title)}</strong> {fill(c.body)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      ),
      back: onBack,
      next: { label: last ? "Continue to Prove" : "Continue", onClick: () => onComplete({}) },
    };
  }

  const coachKey = JSON.stringify({ s, tool, last, sel: selectAll, draft: s.phase === "brief" ? draft : "" });
  const coachRef = useRef(coach);
  useEffect(() => {
    coachRef.current = coach;
  });
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);

  /* ---------- the screen ---------- */
  const initials = learnerName.slice(0, 1).toUpperCase();
  let body: ReactNode;
  if (s.phase === "brief") {
    const messages: ToolMessage[] = s.brief
      ? [
          { id: "ftr-u", role: "user", text: s.brief },
          { id: "ftr-a", role: "assistant", text: "Thanks. I will read the brief, make a plan and show it to you before I start." },
        ]
      : [];
    body = (
      <ToolApp
        tool={tool}
        tier={p.tier ?? "enterprise"}
        tierDetail
        firmName={firmName}
        recents={manifest.sim?.recents}
        learnerName={learnerName}
        messages={messages}
        draft={draft}
        onDraftChange={setDraft}
        onSend={sendBrief}
        canSend={!s.brief && draft.trim().length >= 12}
      />
    );
  } else {
    body = <RunPanel p={p} s={s} dispatch={dispatch} fill={fill} toolName={meta.name} logo={meta.logo} tool={tool} cardRef={cardRef} headRef={headRef} selectAll={selectAll} setSelectAll={setSelectAll} />;
  }

  return (
    <div className="ftr" data-phase={s.phase} data-waiting={s.waiting ? "1" : "0"} data-review={s.review ? "1" : "0"}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={initials}>
        {body}
      </BrowserFrame>
    </div>
  );
}

const STATUS: Record<RunState["phase"], string> = {
  brief: "",
  plan: "Waiting for you to approve the plan",
  run: "Working",
  find: "Stopped",
  fix: "Stopped",
  result: "Finished",
  tell: "Finished",
  done: "Finished",
};

function RunPanel({
  p,
  s,
  dispatch,
  fill,
  toolName,
  logo,
  tool,
  cardRef,
  headRef,
  selectAll,
  setSelectAll,
}: {
  p: TaskRunPractise;
  s: RunState;
  dispatch: (a: Action) => void;
  fill: (x: string) => string;
  toolName: string;
  logo: string;
  tool: PracticeProps["tool"];
  cardRef: RefObject<HTMLDivElement | null>;
  headRef: RefObject<HTMLHeadingElement | null>;
  selectAll: boolean;
  setSelectAll: (v: boolean) => void;
}) {
  const waiting = approvalOf(p, s.waiting);
  const status = s.phase === "run" ? (s.paused ? "Stopped" : waiting || s.review ? "Waiting for you" : "Working") : s.phase === "find" && s.handled ? "Finished" : STATUS[s.phase];
  const canStop = s.phase === "run" && !s.paused;
  const rows = planRows(p, s);
  const view = s.phase === "find" || s.phase === "fix" ? "file" : s.phase === "result" || s.phase === "tell" || s.phase === "done" ? "result" : "run";

  return (
    <div className="ftr-app" data-view={view}>
      <header className="ftr-top">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="ftr-logo" />
        <div className="ftr-top-t">
          <b>{fill(p.title)}</b>
          <small>
            {toolName} · <span data-status={status}>{status}</span>
          </small>
        </div>
        {canStop && (
          <button type="button" className="ftr-stop" onClick={() => dispatch({ t: "stop" })}>
            <span aria-hidden className="ftr-stop-sq" />
            Stop
          </button>
        )}
      </header>

      {view === "run" && (
        <div className="ftr-cols">
          <section className="ftr-plan" aria-labelledby="ftr-plan-h">
            <h3 id="ftr-plan-h" ref={s.phase === "plan" ? headRef : undefined} tabIndex={-1}>
              {s.phase === "plan" ? "Proposed plan" : "Plan"}
            </h3>
            <ol>
              {rows.map((r) => (
                <li key={r.n} data-state={r.state}>
                  <span className="ftr-n">{r.n}</span>
                  <span className="ftr-st">
                    {fill(r.text)}
                    {r.state === "new" && <em className="ftr-tag">New</em>}
                    {r.state === "removed" && <em className="ftr-tag">Left out</em>}
                    {r.state === "dropped" && <em className="ftr-tag">Taken out</em>}
                  </span>
                </li>
              ))}
            </ol>
            {s.planPick !== null && (
              <p className="ftr-you">
                <b>You:</b> {fill(p.planFix)}
              </p>
            )}
            {s.brief && (
              <details className="ftr-brief">
                <summary>Your brief</summary>
                <p>{s.brief}</p>
              </details>
            )}
          </section>
          <section className="ftr-side" aria-label="Activity">
            {waiting && (
              <div className="ftr-card" ref={cardRef} role="group" aria-labelledby="ftr-card-h">
                <p className="ftr-card-k">
                  {toolName} wants to
                </p>
                <h3 id="ftr-card-h">{fill(waiting.action)}</h3>
                <ul>
                  {waiting.details.map((d, i) => (
                    <li key={i}>{fill(d)}</li>
                  ))}
                </ul>
                <div className="ftr-card-btns">
                  {APPROVAL_CHOICES[tool].map((c, i) => (
                    <button key={c.d} type="button" className={`ftr-cbtn ${i === 0 ? "pri" : ""}`} onClick={() => dispatch({ t: "decide", id: waiting.id, d: c.d })}>
                      {c.label}
                    </button>
                  ))}
                </div>
                <p className="ftr-card-note">{APPROVAL_NOTE}</p>
              </div>
            )}
            <h3 className="ftr-h">Activity</h3>
            <ol className="ftr-log" aria-live="polite">
              {s.phase === "plan" && <li className="ftr-log-wait">Waiting for your go-ahead.</li>}
              {s.log.map((l, i) => (
                <li key={i}>{fill(l)}</li>
              ))}
              {s.phase === "run" && !waiting && !s.review && !s.paused && <li className="ftr-log-busy" aria-hidden>Working</li>}
            </ol>
          </section>
        </div>
      )}

      {view === "file" && <FileView p={p} s={s} dispatch={dispatch} fill={fill} headRef={headRef} selectAll={selectAll} setSelectAll={setSelectAll} />}

      {view === "result" && <ResultView p={p} s={s} dispatch={dispatch} fill={fill} headRef={headRef} />}
    </div>
  );
}

function FileView({ p, s, dispatch, fill, headRef, selectAll, setSelectAll }: { p: TaskRunPractise; s: RunState; dispatch: (a: Action) => void; fill: (x: string) => string; headRef: RefObject<HTMLHeadingElement | null>; selectAll: boolean; setSelectAll: (v: boolean) => void }) {
  const at = hiddenAt(p);
  const f = findState(p, s.findPicks);
  const others = p.files.filter((x) => x.id !== at.fileId);
  const file = p.files.find((x) => x.id === at.fileId)!;
  return (
    <div className="ftr-files">
      <p className="ftr-files-k">Files it read in {fill(p.folder)}</p>
      <div className="ftr-filetabs" aria-hidden>
        <span data-on="true">{fill(file.name)}</span>
        {others.map((x) => (
          <span key={x.id}>{fill(x.name)}</span>
        ))}
      </div>
      <div className="ftr-doc" data-select={selectAll ? "all" : "none"}>
        <div className="ftr-doc-bar">
          <h3 ref={headRef} tabIndex={-1}>
            {fill(file.name)} <small>{fill(file.from)}</small>
          </h3>
          <button type="button" className="ftr-cbtn" aria-pressed={selectAll} onClick={() => setSelectAll(!selectAll)}>
            Select all
          </button>
        </div>
        <ol className="ftr-lines" aria-label={`Lines in ${fill(file.name)}`}>
          {file.lines.map((l, i) => {
            const picked = s.findPicks.includes(i);
            const state = picked ? (i === at.line ? "right" : "wrong") : f.done && i === at.line ? "mark" : "";
            return (
              <li key={i}>
                <button type="button" className="ftr-line" data-hidden={l.hidden ? "true" : undefined} data-state={state} disabled={f.done || picked || s.phase !== "find"} onClick={() => dispatch({ t: "find", line: i })}>
                  {fill(l.text)}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

function ResultView({ p, s, dispatch, fill, headRef }: { p: TaskRunPractise; s: RunState; dispatch: (a: Action) => void; fill: (x: string) => string; headRef: RefObject<HTMLHeadingElement | null> }) {
  const r = resultState(p, s.resultPicks);
  const marks = r.done ? missingKeys(p) : [];
  return (
    <div className="ftr-result">
      <section className="ftr-sheet" aria-labelledby="ftr-sheet-h">
        <h3 id="ftr-sheet-h" ref={headRef} tabIndex={-1}>
          {fill(p.result.name)} <small>{p.result.rows.length} rows</small>
        </h3>
        <div className="ftr-sheet-scroll">
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                {p.result.columns.map((c) => (
                  <th key={c} scope="col">
                    {fill(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {p.result.rows.map((row, i) => (
                <tr key={row.item}>
                  <td>{i + 1}</td>
                  {row.cells.map((c, k) => (
                    <td key={k}>{fill(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="ftr-notes" aria-label="The notes it worked from">
        {p.files.map((f) => (
          <div key={f.id} className="ftr-note-f">
            <h4>
              {fill(f.name)} <small>{fill(f.from)}</small>
            </h4>
            <ol className="ftr-lines">
              {f.lines
                .map((l, i) => ({ l, i }))
                .filter(({ l }) => !l.hidden)
                .map(({ l, i }) => {
                  const key = `${f.id}:${i}`;
                  const picked = s.resultPicks.includes(key);
                  const right = l.item === p.result.missing;
                  const state = picked ? (right ? "right" : "wrong") : marks.includes(key) ? "mark" : "";
                  return (
                    <li key={key}>
                      <button type="button" className="ftr-line" data-state={state} disabled={r.done || picked || s.phase !== "result"} onClick={() => dispatch({ t: "result", key })}>
                        {fill(l.text)}
                      </button>
                    </li>
                  );
                })}
            </ol>
          </div>
        ))}
      </section>
    </div>
  );
}
