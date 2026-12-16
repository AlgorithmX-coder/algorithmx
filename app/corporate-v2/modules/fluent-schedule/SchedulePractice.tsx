"use client";

/* AI Fluent library, the `schedule` practice (module 209): a weekly job
 * set up in the learner's tool, scripted so it plays without an AI key. It
 * sits in the learner's tool tab as a plain scheduled-task page: the tool's
 * real logo and tab, but no copy of any one maker's screen (we have no
 * capture of each), so a note under it says the real one may look different.
 *
 * The learner: fills in the schedule one line at a time (when, what it
 * reads, what it makes, who sees it, when it stops) and saves it; opens
 * three Mondays of runs that all say Completed and flags the one that
 * wrote up the wrong week; says why; presses Pause on the schedule; and
 * picks what to tell it. Who sees it, as the learner chose, decides where
 * each run went. Every control is a button; the run list is a live region.
 * onComplete({}) scores nothing: Prove decides the module. */

import "../fluent-taskrun/taskrun.css";
import "./schedule.css";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from "react";
import { practisesOf, resolveTrack, type SchedulePractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { choiceVerdict, type Verdict } from "../fluent-taskrun/logic";
import { allPicked, appliedText, badRun, checksOf, deliveredOf, flaggedRight, flagVerdict, reduce, rightOf, sentToPeople, setupVerdict, START, type Action, type ScheduleState } from "./logic";

export const SCHEDULE_NOTE = "A practice schedule. Your tool's own screens may look and read differently.";

export default function SchedulePractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<SchedulePractise>) {
  const reducer = useCallback((s: ScheduleState, a: Action) => reduce(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START);
  const [open, setOpen] = useState<string | null>(null);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];

  /* On a phone the frame scrolls inside: bring the part in play into view. */
  const cardRef = useRef<HTMLElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    if (s.phase === "runs") bodyRef.current?.scrollTo({ top: 0 });
    if (s.phase === "pause" || s.phase === "fix") cardRef.current?.scrollIntoView({ block: "nearest" });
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

  const bad = badRun(p);
  let coach: PracticeCoach;
  if (s.phase === "setup") {
    coach = {
      eyebrow: "Practise · set it up",
      title: "Set up the weekly job",
      task: fill(p.task),
      children: <p className="ftr-scene">{fill(p.scene)}</p>,
      verdict: v(s.saved ? setupVerdict(p, s) : null),
      hint: s.saved ? undefined : allPicked(p, s) ? "Save it in the tool." : "Choose one on each line.",
      back: onBack,
      next: { label: "Three Mondays later", disabled: !s.saved, onClick: () => dispatch({ t: "toRuns" }) },
    };
  } else if (s.phase === "runs") {
    coach = {
      eyebrow: "Practise · three Mondays later",
      title: "Every run says Completed. Is every run right?",
      task: "Open each run and read what it did. Flag the one you would not trust.",
      children: <p className="fsc-count">{s.opened.length} of {p.runs.length} runs opened</p>,
      verdict: v(s.flag ? flagVerdict(p, s, s.flag) : null),
      hint: s.flag ? undefined : "Open a run to see what it read.",
      back: onBack,
      next: { label: "Say why", disabled: !flaggedRight(p, s), onClick: () => dispatch({ t: "toWhy" }) },
    };
  } else if (s.phase === "why") {
    coach = {
      eyebrow: "Practise · why",
      title: `Why did ${bad.when.split(",")[0]} go wrong?`,
      task: "Read its log and the folder's dates, then choose.",
      children: opts(p.why.map((x) => fill(x.text)), s.whyPick, rightOf(p.why), (i) => dispatch({ t: "why", pick: i }), "Why did it go wrong?"),
      verdict: v(s.whyPick === null ? null : choiceVerdict(p.why, s.whyPick)),
      back: onBack,
      next: { label: "Stop the next run", disabled: s.whyPick === null, onClick: () => dispatch({ t: "toPause" }) },
    };
  } else if (s.phase === "pause") {
    coach = {
      eyebrow: "Practise · pause it",
      title: "Pause it before next Monday",
      task: "Find Pause on the schedule and press it.",
      verdict: s.paused ? { tone: "ok", title: "Paused.", body: <p className="cvp-fb-p">{fill(p.pauseWhy)}</p> } : null,
      hint: s.paused ? undefined : "Pause is on the schedule, beside Edit.",
      back: onBack,
      next: { label: "Change what you told it", disabled: !s.paused, onClick: () => dispatch({ t: "toFix" }) },
    };
  } else if (s.phase === "fix") {
    coach = {
      eyebrow: "Practise · what to tell it",
      title: "What do you add to its instructions?",
      task: "Pick the line that stops this happening again.",
      children: opts(p.fix.map((x) => fill(x.text)), s.fixPick, rightOf(p.fix), (i) => dispatch({ t: "fix", pick: i }), "What do you add?"),
      verdict: v(s.fixPick === null ? null : choiceVerdict(p.fix, s.fixPick)),
      back: onBack,
      next: { label: "See how you did", disabled: s.fixPick === null, onClick: () => dispatch({ t: "finish" }) },
    };
  } else {
    const checks = checksOf(p, s);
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

  const coachKey = JSON.stringify({ s, tool, last });
  const coachRef = useRef(coach);
  useEffect(() => {
    coachRef.current = coach;
  });
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);

  /* ---------- the screen ---------- */
  const status = !s.saved ? "New scheduled task" : s.paused ? "Paused" : "Active";
  const fixText = s.fixPick !== null && p.fix[s.fixPick].right ? fill(p.fix[s.fixPick].text) : null;
  const delivered = deliveredOf(p, s);
  const sent = sentToPeople(p, s);

  return (
    <div className="fsc" data-phase={s.phase}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
        <div className="ftr-app fsc-app">
          <header className="ftr-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="ftr-logo" />
            <div className="ftr-top-t">
              <b>{fill(p.title)}</b>
              <small>
                {meta.name} · scheduled task · <span data-status={status}>{status}</span>
              </small>
            </div>
          </header>

          <div className="fsc-body" ref={bodyRef}>
            {s.phase === "setup" ? (
              <section className="fsc-form" aria-label="Set up the scheduled task">
                <div className="fsc-sec">
                  <h3>It will do this each time</h3>
                  <p className="fsc-prompt">{fill(p.prompt)}</p>
                </div>
                {p.setup.map((f) => {
                  const picked = s.picks[f.id];
                  const right = rightOf(f.options);
                  return (
                    <div key={f.id} className="fsc-sec fsc-row">
                      <h3 id={`fsc-l-${f.id}`}>{f.label}</h3>
                      <div className="fsc-chips" role="group" aria-labelledby={`fsc-l-${f.id}`}>
                        {f.options.map((o, i) => (
                          <button
                            key={i}
                            type="button"
                            className="fsc-chip"
                            aria-pressed={picked === i}
                            disabled={s.saved}
                            data-state={s.saved ? (i === right ? "right" : i === picked ? "wrong" : "") : ""}
                            onClick={() => dispatch({ t: "pick", field: f.id, pick: i })}
                          >
                            {fill(o.text)}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                <div className="fsc-save">
                  <button type="button" className="ftr-cbtn pri" disabled={s.saved || !allPicked(p, s)} onClick={() => dispatch({ t: "save" })}>
                    {s.saved ? "Saved" : "Save schedule"}
                  </button>
                  {s.saved && <span>From here it runs with the green choices above, and your choice of who sees it.</span>}
                </div>
              </section>
            ) : (
              <div className="fsc-cols">
                <section className="fsc-side" ref={cardRef} aria-label="The schedule">
                  <div className="fsc-sec fsc-card" data-paused={s.paused ? "1" : "0"}>
                    <div className="fsc-card-h">
                      <b>{fill(p.title)}</b>
                      <span className="fsc-pill" data-paused={s.paused ? "1" : "0"}>
                        {s.paused ? "Paused" : "Active"}
                      </span>
                    </div>
                    <dl className="fsc-dl">
                      {p.setup.map((f) => (
                        <div key={f.id}>
                          <dt>{f.label}</dt>
                          <dd>{fill(appliedText(p, s, f.id))}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="fsc-prompt">{fill(p.prompt)}</p>
                    {fixText && <p className="fsc-prompt fsc-new">{fixText}</p>}
                    <div className="fsc-acts">
                      <button type="button" className="ftr-cbtn" disabled title="Not in this practice">
                        Run now
                      </button>
                      <button type="button" className="ftr-cbtn" disabled title="Not in this practice">
                        Edit
                      </button>
                      <button type="button" className="ftr-cbtn fsc-pause" disabled={s.phase !== "pause" || s.paused} aria-pressed={s.paused} onClick={() => dispatch({ t: "pause" })}>
                        {s.paused ? "Paused" : "Pause"}
                      </button>
                    </div>
                  </div>
                  <div className="fsc-sec">
                    <h3>{fill(p.folder.name)} folder</h3>
                    <ul className="fsc-folder">
                      {p.folder.files.map((f) => (
                        <li key={f.name}>
                          <span className="fsc-ic" aria-hidden />
                          <b>{fill(f.name)}</b>
                          <small>Added {f.added}</small>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                <section className="fsc-runs" aria-label="Runs">
                  <h3>Runs</h3>
                  <ol className="fsc-list" aria-live="polite">
                    {p.runs.map((r) => {
                      const isOpen = open === r.id;
                      const flagged = s.flag === r.id;
                      const caught = flagged && r.bad;
                      return (
                        <li key={r.id} data-open={isOpen ? "1" : "0"} data-flag={flagged ? (r.bad ? "right" : "wrong") : undefined}>
                          <button
                            type="button"
                            className="fsc-run"
                            aria-expanded={isOpen}
                            onClick={() => {
                              setOpen(isOpen ? null : r.id);
                              dispatch({ t: "open", id: r.id });
                            }}
                          >
                            <span className="fsc-when">{r.when}</span>
                            <span className="fsc-status">{r.status}</span>
                            <span className="fsc-to" data-sent={sent ? "1" : "0"}>
                              {delivered}
                            </span>
                          </button>
                          {isOpen && (
                            <div className="fsc-detail">
                              <ul className="fsc-log" aria-label="What it did">
                                {r.log.map((l, i) => (
                                  <li key={i}>{fill(l)}</li>
                                ))}
                                <li>{delivered}</li>
                              </ul>
                              <div className="fsc-report">
                                <b>{fill(r.report.title)}</b>
                                <table>
                                  <thead>
                                    <tr>
                                      {p.columns.map((c) => (
                                        <th key={c} scope="col">
                                          {c}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {r.report.rows.map((row) => (
                                      <tr key={row.label}>
                                        <th scope="row">{fill(row.label)}</th>
                                        {row.cells.map((c, i) => (
                                          <td key={i}>{c}</td>
                                        ))}
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                                <p>{fill(r.report.note)}</p>
                              </div>
                              {s.phase === "runs" && !flaggedRight(p, s) && (
                                <button type="button" className="ftr-cbtn fsc-flag" disabled={flagged} onClick={() => dispatch({ t: "flag", id: r.id })}>
                                  {flagged ? "Flagged" : "Flag this run"}
                                </button>
                              )}
                              {caught && <p className="fsc-flagged">Flagged: not to be trusted.</p>}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              </div>
            )}
          </div>
          <p className="fsc-note">{SCHEDULE_NOTE}</p>
        </div>
      </BrowserFrame>
    </div>
  );
}
