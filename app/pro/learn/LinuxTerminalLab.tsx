"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { T } from "./tokens";
import type { LabProps } from "./types";
import SyntaxHelp from "./SyntaxHelp";
import { TYPE_MS, usePrefersReducedMotion } from "./motion";
import { complete, promptFor, run, saveFile, type Machine, type NanoOpen } from "./linuxSim";
import {
  firstTenMinutes, lockingTheDoor, readingTheDiary, tickTasks, whatIsRunning, whoTouchesWhat,
  type LabEvent, type LinuxScenario, type LinuxTask,
} from "./linuxScenarios";

/* The Module 22 practice terminal: a simulated Linux machine in the browser
 * (linuxSim.ts), a task list that ticks itself as the learner works
 * (linuxScenarios.ts), two-step hints that end in "Type it for me", and a
 * simplified nano for the one task that edits a file. Nothing typed here
 * leaves the page.
 *
 * Score for the lesson's soft gate: tasks finished without revealing their
 * exact command, out of all tasks. Reported once, when every task is done. */

type Entry =
  | { id: number; kind: "note"; text: string }
  | { id: number; kind: "cmd"; prompt: string; line: string; out: string; err: string; explain: string };

type Hint = 0 | 1 | 2;

function PromptText({ prompt }: { prompt: string }) {
  // analyst@web01:~$  ->  user@host in green, path in cyan
  const at = prompt.indexOf(":");
  const who = at >= 0 ? prompt.slice(0, at) : prompt;
  const path = at >= 0 ? prompt.slice(at + 1, -1) : "";
  return (
    <span className="lxt-prompt" aria-hidden="true">
      <span style={{ color: T.green }}>{who}</span>
      <span style={{ color: T.muted }}>:</span>
      <span style={{ color: T.cyan }}>{path}</span>
      <span style={{ color: T.muted }}>$</span>
    </span>
  );
}

export default function LinuxTerminalLab({ scenario, onDidTry }: LabProps & { scenario: LinuxScenario }) {
  const [machine, setMachine] = useState<Machine>(() => scenario.build());
  const machineRef = useRef(machine);
  const idRef = useRef(1);
  const [entries, setEntries] = useState<Entry[]>(() => [{ id: 0, kind: "note", text: scenario.welcome }]);
  const [input, setInput] = useState("");
  const [histIdx, setHistIdx] = useState<number | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const doneRef = useRef<string[]>([]);
  const [clean, setClean] = useState<string[]>([]);
  const cleanRef = useRef<string[]>([]);
  const [hints, setHints] = useState<Record<string, Hint>>({});
  const hintsRef = useRef<Record<string, Hint>>({});
  const [wrong, setWrong] = useState<Record<string, number[]>>({});
  const [nano, setNano] = useState<(NanoOpen & { text: string; msg: string; dirty: boolean; warned: boolean }) | null>(null);
  const fired = useRef(false);
  const reduced = usePrefersReducedMotion();

  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nanoRef = useRef<HTMLTextAreaElement>(null);

  const total = scenario.tasks.length;

  const commitMachine = (m: Machine) => {
    machineRef.current = m;
    setMachine(m);
  };

  /* Tick whatever this event completes, and report once all are done.
   * The "clean" tally (done without revealing the exact command, or without
   * a wrong guess first) is kept only for the encouraging footer message
   * below - getting there on a later attempt still counts in full towards
   * the score, so finishing every task always reports 100%. */
  const handleEvent = useCallback((ev: LabEvent, m: Machine) => {
    const before = doneRef.current;
    const after = tickTasks(scenario, { m, ev }, before);
    if (after.length === before.length) return;
    const fresh = after.filter((id) => !before.includes(id));
    const wrongNow = ev.kind === "answer" ? (wrong[ev.task]?.length ?? 0) : 0;
    const cleanAdd = fresh.filter((id) => (hintsRef.current[id] ?? 0) < 2 && !(ev.kind === "answer" && ev.task === id && wrongNow > 0));
    doneRef.current = after;
    cleanRef.current = [...cleanRef.current, ...cleanAdd];
    setDone(after);
    setClean(cleanRef.current);
    if (after.length === scenario.tasks.length && !fired.current) {
      fired.current = true;
      onDidTry({ correct: scenario.tasks.length, total: scenario.tasks.length });
    }
  }, [scenario, onDidTry, wrong]);

  const push = (e: Omit<Extract<Entry, { kind: "cmd" }>, "id" | "kind"> | { note: string }) => {
    const id = idRef.current++;
    const entry: Entry = "note" in e ? { id, kind: "note", text: e.note } : { id, kind: "cmd", ...e };
    setEntries((xs) => [...xs, entry].slice(-200));
  };

  // keep the newest output in view (inside the terminal only, never the page)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  useEffect(() => {
    if (nano) nanoRef.current?.focus();
  }, [nano?.path]); // eslint-disable-line react-hooks/exhaustive-deps

  const focusInput = () => inputRef.current?.focus({ preventScroll: true });

  const submit = (raw: string) => {
    const m0 = machineRef.current;
    const { machine: m, result } = run(m0, raw);
    commitMachine(m);
    stopTyping();
    setInput("");
    setHistIdx(null);
    if (result.clear) {
      setEntries([]);
    } else {
      push({ prompt: result.prompt, line: result.line, out: result.out, err: result.err, explain: result.explain });
    }
    if (result.nano) setNano({ ...result.nano, text: result.nano.content, msg: "", dirty: false, warned: false });
    if (result.line) handleEvent({ kind: "cmd", r: result }, m);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") stopTyping();
    const hist = machineRef.current.history;
    if (e.key === "ArrowUp") {
      if (!hist.length) return;
      e.preventDefault();
      const i = histIdx === null ? hist.length - 1 : Math.max(0, histIdx - 1);
      setHistIdx(i);
      setInput(hist[i]);
    } else if (e.key === "ArrowDown") {
      if (histIdx === null) return;
      e.preventDefault();
      const i = histIdx + 1;
      if (i >= hist.length) {
        setHistIdx(null);
        setInput("");
      } else {
        setHistIdx(i);
        setInput(hist[i]);
      }
    } else if (e.key === "Tab") {
      e.preventDefault();
      const c = complete(machineRef.current, input);
      if (c.options.length > 1) push({ prompt: promptFor(machineRef.current), line: input, out: c.options.join("  ") + "\n", err: "", explain: "" });
      setInput(c.line);
    } else if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    }
  };

  const reset = () => {
    const m = scenario.build();
    commitMachine(m);
    setEntries([{ id: idRef.current++, kind: "note", text: scenario.welcome + "\n\nThe machine has been reset to how you found it. Your ticked tasks stay ticked." }]);
    setNano(null);
    setInput("");
    setHistIdx(null);
  };

  const reveal = (t: LinuxTask) => {
    const next = Math.min(2, (hintsRef.current[t.id] ?? 0) + 1) as Hint;
    hintsRef.current = { ...hintsRef.current, [t.id]: next };
    setHints(hintsRef.current);
  };

  /* "Type it for me" types the command into the box where the learner can
   * watch it (instantly under reduced motion). It never presses Enter: running
   * it stays the learner's own step. Typing in the box stops it. */
  const typing = useRef<number | null>(null);
  const stopTyping = () => { if (typing.current) { window.clearInterval(typing.current); typing.current = null; } };
  useEffect(() => stopTyping, []);
  const typeIt = (line: string) => {
    stopTyping();
    setHistIdx(null);
    focusInput();
    if (reduced) { setInput(line); return; }
    let k = 0;
    setInput("");
    typing.current = window.setInterval(() => {
      k += 1;
      setInput(line.slice(0, k));
      if (k >= line.length) stopTyping();
    }, TYPE_MS);
  };

  const answer = (t: LinuxTask, choice: number) => {
    if (!t.question || doneRef.current.includes(t.id)) return;
    if (choice !== t.question.answer) {
      setWrong((w) => ({ ...w, [t.id]: [...(w[t.id] ?? []), choice] }));
      return;
    }
    handleEvent({ kind: "answer", task: t.id, choice }, machineRef.current);
  };

  /* nano */
  const nanoSave = () => {
    if (!nano) return;
    if (!nano.readable && nano.exists) {
      setNano({ ...nano, msg: "[ Cannot save: the file could not be read. Exit, then open it with sudo nano. ]" });
      return;
    }
    const r = saveFile(machineRef.current, nano.path, nano.text, nano.sudo);
    if (r.ok) {
      commitMachine(r.machine);
      setNano({ ...nano, msg: r.message, dirty: false, warned: false, exists: true });
      handleEvent({ kind: "save", path: nano.path, ok: true }, r.machine);
    } else {
      setNano({ ...nano, msg: r.message + (nano.sudo ? "" : " Exit, then open it again with sudo nano.") });
    }
  };
  const nanoExit = () => {
    if (!nano) return;
    if (nano.dirty && !nano.warned) {
      setNano({ ...nano, warned: true, msg: "[ You have unsaved changes. Press Save first, or Exit again to throw them away. ]" });
      return;
    }
    push({ note: `nano closed ${nano.shown}${nano.dirty ? " without saving" : ""}.` });
    setNano(null);
    setTimeout(focusInput, 0);
  };
  const nanoKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && (e.key === "o" || e.key === "s")) {
      e.preventDefault();
      nanoSave();
    } else if (e.ctrlKey && e.key === "x") {
      e.preventDefault();
      nanoExit();
    }
  };

  const allDone = done.length === total;
  const prompt = promptFor(machine);
  // the first unticked task, shown just above the prompt so it stays in view
  const nextIdx = scenario.tasks.findIndex((t) => !done.includes(t.id));
  const nextTask = nextIdx >= 0 ? scenario.tasks[nextIdx] : null;

  return (
    <div className="lxt-wrap">
      <style>{CSS}</style>
      <div className="lxt" data-done={allDone ? "yes" : "no"}>
        {/* ---------------- the terminal ---------------- */}
        <section className="lxt-term" aria-label={`Practice terminal on ${scenario.host}`}>
          <div className="lxt-bar">
            <span className="lxt-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="lxt-title">analyst@{scenario.host}</span>
            <button type="button" className="lxt-reset" onClick={reset}>Reset machine</button>
          </div>

          {nano ? (
            <div className="lxt-nano">
              <div className="lxt-nano-bar">
                <span>nano (simplified editor)</span>
                <span className="lxt-nano-file">{nano.path}{nano.dirty ? " (modified)" : ""}</span>
              </div>
              {!nano.writable && (
                <div className="lxt-nano-warn" role="status">
                  {nano.readable || !nano.exists
                    ? `[ ${nano.shown} is not writable by ${nano.sudo ? "root" : "analyst"}. You can read it, but Save will fail. Exit, then open it with sudo nano. ]`
                    : `[ Error reading ${nano.shown}: Permission denied. Exit, then open it with sudo nano. ]`}
                </div>
              )}
              <label className="sr-only" htmlFor={`lxt-nano-${scenario.id}`}>Contents of {nano.shown}</label>
              <textarea
                id={`lxt-nano-${scenario.id}`}
                ref={nanoRef}
                className="lxt-nano-text"
                value={nano.text}
                onChange={(e) => setNano({ ...nano, text: e.target.value, dirty: true, warned: false, msg: "" })}
                onKeyDown={nanoKey}
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                wrap="off"
              />
              <div className="lxt-nano-msg" aria-live="polite">{nano.msg}</div>
              <div className="lxt-nano-actions">
                <button type="button" className="lxt-btn lxt-btn-go" onClick={nanoSave}>Save <kbd>Ctrl+O</kbd></button>
                <button type="button" className="lxt-btn" onClick={nanoExit}>Exit <kbd>Ctrl+X</kbd></button>
              </div>
            </div>
          ) : (
            <>
              <div
                ref={scrollRef}
                className="lxt-scroll"
                role="log"
                aria-live="polite"
                aria-label="Terminal output"
                onMouseUp={() => {
                  if (!window.getSelection()?.toString()) focusInput();
                }}
              >
                {entries.map((e) =>
                  e.kind === "note" ? (
                    <pre key={e.id} className="lxt-note">{e.text}</pre>
                  ) : (
                    <div key={e.id} className="lxt-entry">
                      <pre className="lxt-line"><PromptText prompt={e.prompt} /> <span className="lxt-typed">{e.line}</span><span className="sr-only">{`${e.prompt} ${e.line}`}</span></pre>
                      {e.err && <pre className="lxt-err">{e.err}</pre>}
                      {e.out && <pre className="lxt-out">{e.out.replace(/\n$/, "")}</pre>}
                      {e.explain && (
                        <p className="lxt-what"><b>What that did:</b> {e.explain}</p>
                      )}
                    </div>
                  ),
                )}
              </div>
              {nextTask && (
                <p className="lxt-next">
                  <b>Task {nextIdx + 1} of {total}:</b> {nextTask.text}
                  {nextTask.question ? " Answer it in Your tasks, below." : ""}
                </p>
              )}
              <form
                className="lxt-inrow"
                onSubmit={(ev) => {
                  ev.preventDefault();
                  submit(input);
                }}
              >
                <PromptText prompt={prompt} />
                <label className="sr-only" htmlFor={`lxt-in-${scenario.id}`}>Type a command, then press Enter</label>
                <input
                  id={`lxt-in-${scenario.id}`}
                  ref={inputRef}
                  className="lxt-input"
                  value={input}
                  onChange={(e) => {
                    stopTyping();
                    setInput(e.target.value);
                    setHistIdx(null);
                  }}
                  onKeyDown={onKey}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  placeholder="type a command"
                />
                <button type="submit" className="lxt-btn lxt-btn-go lxt-run">Run</button>
              </form>
            </>
          )}
        </section>

        {/* ---------------- the tasks ---------------- */}
        <section className="lxt-tasks" aria-label="Your tasks">
          <div className="lxt-tasks-head">
            <span className="lxt-kicker">Your tasks</span>
            <span className="lxt-count">{done.length} of {total} done</span>
          </div>
          <div className="lxt-meter" aria-hidden="true"><i style={{ width: `${(done.length / total) * 100}%` }} /></div>
          <p className="lxt-small">Each task ticks itself when the machine sees you do it. Stuck? Hint gives a nudge first, then the exact command. Tasks finished without the exact command count towards your score.</p>
          <ol className="lxt-list">
            {scenario.tasks.map((t, i) => {
              const isDone = done.includes(t.id);
              const h = hints[t.id] ?? 0;
              const w = wrong[t.id] ?? [];
              return (
                <li key={t.id} className="lxt-task" data-done={isDone ? "yes" : "no"}>
                  <div className="lxt-task-top">
                    <span className="lxt-tick" aria-hidden="true">{isDone ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg> : i + 1}</span>
                    <span className="lxt-task-text">
                      <span className="sr-only">{isDone ? "Done: " : "To do: "}</span>
                      {t.text}
                    </span>
                  </div>

                  {t.question && !isDone && (
                    <div className="lxt-q" role="group" aria-label={t.question.prompt}>
                      {t.question.options.map((o, k) => (
                        <button key={o} type="button" className="lxt-qopt" data-wrong={w.includes(k) ? "yes" : "no"} disabled={w.includes(k)} onClick={() => answer(t, k)}>{o}</button>
                      ))}
                      {w.length > 0 && <p className="lxt-qwhy" role="status"><b>Not quite.</b> {t.question.reasons[w[w.length - 1]]}</p>}
                    </div>
                  )}
                  {t.question && isDone && <p className="lxt-qwhy ok">{t.question.reasons[t.question.answer]}</p>}

                  {!isDone && (
                    <div className="lxt-hint">
                      {h === 0 && <button type="button" className="lxt-hbtn" onClick={() => reveal(t)}>Hint</button>}
                      {h >= 1 && <p className="lxt-nudge">{t.nudge}</p>}
                      {h === 1 && <button type="button" className="lxt-hbtn" onClick={() => reveal(t)}>Show me the exact command</button>}
                      {h === 2 && (
                        <div className="lxt-exact">
                          {t.exact.map((line) => (
                            <div key={line} className="lxt-exact-row">
                              <code>{line}</code>
                              <button type="button" className="lxt-hbtn" onClick={() => typeIt(line)} aria-label={`Type it for me: ${line}`}>Type it for me</button>
                            </div>
                          ))}
                          {t.editNote && <p className="lxt-nudge">{t.editNote}</p>}
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          {allDone && (
            <div className="lxt-win" role="status">
              <b>Every task done.</b> {clean.length === total ? "All of them without the exact command. That is real terminal work." : `${clean.length} of ${total} without the exact command.`} You can keep exploring the machine, or carry on below.
            </div>
          )}
        </section>
      </div>
      <SyntaxHelp label="Command help" intro="The commands this practice machine understands, in plain English. Type help in the terminal for the full list, or man NAME for any one of them." groups={scenario.help} />
    </div>
  );
}

const CSS = `
.lxt-wrap { container-type: inline-size; font-family: ${T.sans}; }
.lxt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
/* Side by side only when there is real room: in the 720px lesson column the
   terminal takes the full width, because ps and ss lines are long and the
   program names sit in their last columns. */
@container (min-width: 980px) {
  .lxt { grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); align-items: start; }
  .lxt-tasks { position: sticky; top: 12px; }
}
.lxt-next { margin: 0; padding: 7px 14px; border-top: 1px solid ${T.edge}; background: ${T.panel}; font-size: 12.5px; line-height: 1.45; color: ${T.body}; }
.lxt-next b { color: ${T.cyan}; font-weight: 700; }
.lxt .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
.lxt :focus-visible { outline: 2px solid ${T.cyan}; outline-offset: 2px; }

.lxt-term { min-width: 0; background: #07060f; border: 1px solid ${T.edge}; border-radius: 11px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 10px 30px rgba(0,0,0,0.35); }
.lxt-bar { display: flex; align-items: center; gap: 10px; padding: 8px 10px 8px 12px; background: ${T.panel}; border-bottom: 1px solid ${T.edge}; }
.lxt-dots { display: inline-flex; gap: 5px; }
.lxt-dots i { width: 9px; height: 9px; border-radius: 50%; background: ${T.edge}; display: block; }
.lxt-title { font-family: ${T.mono}; font-size: 12px; color: ${T.muted}; flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lxt-reset { font-family: ${T.sans}; font-size: 12px; font-weight: 700; color: ${T.body}; background: transparent; border: 1px solid ${T.edge}; border-radius: 7px; padding: 5px 10px; cursor: pointer; white-space: nowrap; }
.lxt-reset:hover { border-color: ${T.amber}; color: ${T.ink}; }

.lxt-scroll { position: relative; height: 420px; overflow: auto;padding: 12px 14px 6px; font-family: ${T.mono}; font-size: 12.5px; line-height: 1.55; color: ${T.body}; overscroll-behavior: contain; }
@container (max-width: 520px) { .lxt-scroll { height: 340px; font-size: 12px; } }
.lxt-scroll pre { margin: 0; font: inherit; white-space: pre; }
.lxt-note { color: ${T.muted}; margin-bottom: 12px !important; white-space: pre-wrap !important; }
.lxt-entry { margin-bottom: 10px; }
.lxt-typed { color: ${T.ink}; font-weight: 600; }
.lxt-err { color: ${T.red}; }
.lxt-out { color: ${T.body}; }
.lxt-what { position: sticky; left: 0; max-width: 62ch; white-space: normal; font-family: ${T.sans}; font-size: 12.5px; line-height: 1.5; color: ${T.muted}; border-left: 2px solid ${T.primary}; padding: 1px 0 1px 9px; margin: 5px 0 0; }
.lxt-what b { color: ${T.faint}; font-weight: 700; }

.lxt-inrow { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; padding: 9px 10px 9px 14px; border-top: 1px solid ${T.edge}; background: #0a0914; font-family: ${T.mono}; font-size: 12.5px; }
.lxt-inrow:focus-within { box-shadow: inset 0 0 0 1px ${T.cyan}88; }
.lxt-prompt { white-space: nowrap; }
.lxt-input { flex: 1 1 140px; min-width: 0; background: transparent; border: none; outline: none; color: ${T.ink}; font: inherit; font-size: 13px; padding: 4px 0; caret-color: ${T.green}; }
.lxt-input::placeholder { color: ${T.faint}; }
@container (max-width: 520px) { .lxt-input { font-size: 16px; } }
.lxt-btn { font-family: ${T.sans}; font-size: 12.5px; font-weight: 700; color: ${T.body}; background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 7px; padding: 6px 11px; cursor: pointer; }
.lxt-btn-go { color: #06121a; background: ${T.green}; border-color: ${T.green}; }
.lxt-btn kbd { font-family: ${T.mono}; font-size: 10.5px; opacity: 0.75; margin-left: 4px; }

.lxt-nano { display: flex; flex-direction: column; min-height: 420px; }
.lxt-nano-bar { display: flex; flex-wrap: wrap; gap: 4px 12px; justify-content: space-between; padding: 6px 12px; background: ${T.body}; color: #07060f; font-family: ${T.mono}; font-size: 12px; font-weight: 700; }
.lxt-nano-file { overflow-wrap: anywhere; }
.lxt-nano-warn { padding: 7px 12px; font-family: ${T.mono}; font-size: 12px; color: ${T.amber}; background: ${T.amberSoft}; border-bottom: 1px solid ${T.edge}; }
.lxt-nano-text { flex: 1; min-height: 300px; resize: vertical; width: 100%; box-sizing: border-box; background: #07060f; color: ${T.ink}; border: none; outline: none; padding: 12px 14px; font-family: ${T.mono}; font-size: 13px; line-height: 1.55; overflow: auto; }
.lxt-nano-text:focus-visible { box-shadow: inset 0 0 0 1px ${T.cyan}88; }
.lxt-nano-msg { min-height: 20px; padding: 3px 12px; font-family: ${T.mono}; font-size: 12px; color: ${T.amber}; }
.lxt-nano-actions { display: flex; gap: 8px; padding: 8px 12px 12px; border-top: 1px solid ${T.edge}; }

.lxt-tasks { min-width: 0; background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 11px; padding: 14px 14px 12px; }
.lxt-tasks-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.lxt-kicker { font-family: ${T.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${T.cyan}; }
.lxt-count { font-size: 12.5px; color: ${T.muted}; font-weight: 700; }
.lxt-meter { height: 5px; border-radius: 3px; background: ${T.edge}; margin: 9px 0 10px; overflow: hidden; }
.lxt-meter i { display: block; height: 100%; background: linear-gradient(90deg, ${T.primary}, ${T.green}); transition: width 300ms ease; }
.lxt-small { font-size: 12.5px; line-height: 1.5; color: ${T.muted}; margin: 0 0 12px !important; }
.lxt-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.lxt-task { background: ${T.bgRaise}; border: 1px solid ${T.edge}; border-radius: 9px; padding: 10px 11px; }
.lxt-task[data-done="yes"] { border-color: ${T.green}55; background: ${T.greenSoft}; }
.lxt-task-top { display: flex; gap: 9px; align-items: flex-start; }
.lxt-tick { flex-shrink: 0; box-sizing: border-box; width: 22px; height: 22px; border-radius: 50%; border: 1px solid ${T.edge}; color: ${T.muted}; font-family: ${T.mono}; font-size: 11.5px; font-weight: 700; display: inline-flex; align-items: center; justify-content: center; margin-top: 1px; }
.lxt-task[data-done="yes"] .lxt-tick { background: ${T.green}; border-color: ${T.green}; color: #06121a; }
.lxt-task-text { font-size: 14px; line-height: 1.45; color: ${T.ink}; }
.lxt-task[data-done="yes"] .lxt-task-text { color: ${T.body}; }
.lxt-hint { margin: 8px 0 0 31px; display: flex; flex-direction: column; align-items: flex-start; gap: 7px; }
.lxt-hbtn { font-family: ${T.sans}; font-size: 12.5px; font-weight: 700; color: ${T.cyan}; background: ${T.cyanSoft}; border: 1px solid ${T.cyan}44; border-radius: 7px; padding: 5px 10px; cursor: pointer; }
.lxt-hbtn:hover { border-color: ${T.cyan}; }
.lxt-nudge { font-size: 13px; line-height: 1.5; color: ${T.body}; margin: 0 !important; }
.lxt-exact { display: flex; flex-direction: column; gap: 7px; width: 100%; }
.lxt-exact-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; }
.lxt-exact code { font-family: ${T.mono}; font-size: 12px; color: #c9f7e0; background: #07060f; border: 1px solid ${T.edge}; border-radius: 6px; padding: 4px 8px; overflow-wrap: anywhere; max-width: 100%; }
.lxt-q { margin: 9px 0 0 31px; display: flex; flex-wrap: wrap; gap: 6px; }
.lxt-qopt { font-family: ${T.mono}; font-size: 12.5px; font-weight: 700; color: ${T.ink}; background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 7px; padding: 6px 11px; cursor: pointer; }
.lxt-qopt:hover:not([disabled]) { border-color: ${T.primary}; background: ${T.primarySoft}; }
.lxt-qopt[data-wrong="yes"] { color: ${T.red}; border-color: ${T.red}66; background: ${T.redSoft}; cursor: default; text-decoration: line-through; }
.lxt-qwhy { flex-basis: 100%; font-size: 13px; line-height: 1.5; color: ${T.body}; margin: 4px 0 0 !important; }
.lxt-qwhy b { color: ${T.amber}; }
.lxt-qwhy.ok { margin: 8px 0 0 31px !important; color: ${T.body}; }
.lxt-win { margin-top: 12px; font-size: 13.5px; line-height: 1.5; color: ${T.body}; background: ${T.greenSoft}; border: 1px solid ${T.green}66; border-radius: 9px; padding: 10px 12px; }
.lxt-win b { color: ${T.green}; }

@media (prefers-reduced-motion: reduce) { .lxt-meter i { transition: none; } }
`;

/* One thin Lab per topic, each matching LabProps. */
export function LinuxFirstTenLab(p: LabProps) {
  return <LinuxTerminalLab scenario={firstTenMinutes} {...p} />;
}
export function LinuxPermissionsLab(p: LabProps) {
  return <LinuxTerminalLab scenario={whoTouchesWhat} {...p} />;
}
export function LinuxLogsLab(p: LabProps) {
  return <LinuxTerminalLab scenario={readingTheDiary} {...p} />;
}
export function LinuxProcessesLab(p: LabProps) {
  return <LinuxTerminalLab scenario={whatIsRunning} {...p} />;
}
export function LinuxHardeningLab(p: LabProps) {
  return <LinuxTerminalLab scenario={lockingTheDoor} {...p} />;
}
