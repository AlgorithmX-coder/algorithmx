"use client";

/* AI Fluent library, the `weekRun` practice (module 301): the AI has
 * sorted the learner's morning email, briefed two meetings and drafted
 * replies in their voice. The learner checks it, in three
 * stages: open the pile it called low priority and move what needs action;
 * mark every fact in the briefs against the email behind it; send or hold
 * each draft. Each stage is marked when the learner says it is done, and
 * the next appears after Continue, so one stage's feedback never sits
 * beside another's.
 *
 * Drawn plainly inside the learner's tool tab, with the tool's real logo:
 * a practice copy, never a copy of one vendor's screen. Keyboard: the
 * views are a tab list, every email opens from a button, and every choice
 * is a button with aria-pressed. onComplete({}) scores nothing: Prove
 * decides the module. */

import "./week.css";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { practisesOf, resolveTrack, type WeekPile, type WeekRunMail, type WeekRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { pileOf, progress, ready, reduceWeek, stageAt, stageVerdict, START_WEEK, STAGES, summaryOf, type StageId, type WeekAction, type WeekState } from "./logic";

const PILES: { id: WeekPile; label: string }[] = [
  { id: "now", label: "Act now" },
  { id: "week", label: "This week" },
  { id: "read", label: "Read only" },
];
const VIEW: Record<StageId, "inbox" | "diary" | "drafts"> = { sort: "inbox", brief: "diary", reply: "drafts" };
const VIEWS = [
  { id: "inbox", label: "Inbox" },
  { id: "diary", label: "Diary and briefs" },
  { id: "drafts", label: "Drafts" },
] as const;
type ViewId = (typeof VIEWS)[number]["id"];

export default function WeekRunPractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<WeekRunPractise>) {
  const reducer = useMemo(() => (s: WeekState, a: WeekAction) => reduceWeek(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START_WEEK);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];
  const st = stageAt(s);

  /* each stage opens its own view; a view the learner picks wins until
   * the next stage */
  const [viewPick, setViewPick] = useState<{ at: number; id: ViewId } | null>(null);
  const view: ViewId = viewPick && viewPick.at === s.at ? viewPick.id : st ? VIEW[st] : (viewPick?.id ?? "inbox");
  const setView = (id: ViewId) => setViewPick({ at: s.at, id });
  const [openMail, setOpenMail] = useState<string | null>(null);
  const [openSource, setOpenSource] = useState<string | null>(null);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    document.querySelector(".fwk-panel")?.scrollTo({ top: 0 });
  }, [s.at]);

  /* ---------- the coach ---------- */
  let coach: PracticeCoach;
  if (s.at < 0) {
    coach = {
      eyebrow: "Practise · the week, as the AI left it",
      title: fill(p.title),
      task: fill(p.task),
      children: (
        <>
          <p className="fwk-scene">{fill(p.scene)}</p>
          <ol className="fwk-plan" aria-label="The three steps">
            {STAGES.map((x, i) => (
              <li key={x}>
                <span className="fwk-n">{i + 1}</span>
                {fill(p.stages[x].label)}
              </li>
            ))}
          </ol>
        </>
      ),
      back: onBack,
      next: { label: "Start with the inbox", onClick: () => dispatch({ t: "begin" }) },
    };
  } else if (st) {
    const stage = p.stages[st];
    const done = s.done.includes(st);
    const [a, b] = progress(p, s, st);
    const v = stageVerdict(p, s, st);
    const unit = st === "sort" ? "opened in Read only" : st === "brief" ? "facts marked" : "drafts decided";
    coach = {
      eyebrow: `Practise · step ${s.at + 1} of ${STAGES.length}: ${fill(stage.label)}`,
      title: fill(stage.title),
      task: fill(stage.task),
      children: (
        <p className="fwk-count" data-full={a === b ? "1" : "0"}>
          {a} of {b} {unit}
        </p>
      ),
      verdict: v ? { tone: v.tone, title: fill(v.title), body: <p className="cvp-fb-p">{fill(v.body)}</p> } : null,
      back: onBack,
      next: done
        ? { label: s.at === STAGES.length - 1 ? "See how you did" : "Continue", onClick: () => dispatch({ t: "next" }) }
        : { label: st === "sort" ? "Check my sort" : st === "brief" ? "Check my marks" : "Check my choices", disabled: !ready(p, s, st), onClick: () => dispatch({ t: "submit" }) },
    };
  } else {
    const checks = summaryOf(p, s);
    const ok = checks.filter((c) => c.tone === "ok").length;
    coach = {
      eyebrow: "Practise · how you did",
      title: `${ok} of ${checks.length} steps right`,
      task: "Each step, and why.",
      children: (
        <ol className="fwk-checks">
          {checks.map((c) => (
            <li key={c.id} data-tone={c.tone}>
              <span className="fwk-mark" aria-hidden />
              <div>
                <b>{fill(c.label)}</b>
                <span className="fwk-sr">{c.tone === "ok" ? ": right." : c.tone === "warn" ? ": partly." : ": missed."}</span>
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
  const sortOpen = st === "sort" && !s.done.includes("sort");
  const briefOpen = st === "brief" && !s.done.includes("brief");
  const replyOpen = st === "reply" && !s.done.includes("reply");
  const sortVerdict = s.done.includes("sort");
  const mailById = (id: string) => p.mails.find((m) => m.id === id);
  const toggleMail = (id: string) => {
    setOpenMail((x) => (x === id ? null : id));
    dispatch({ t: "open", id });
  };
  const initials = (p.playing ?? learnerName).trim().slice(0, 1).toUpperCase();

  return (
    <div className="fwk" data-at={s.at} data-view={view}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={initials}>
        <div className="fwk-app">
          <header className="fwk-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="fwk-logo" />
            <div className="fwk-top-t">
              <b>{fill(p.title)}</b>
              <small>
                {meta.name} · practice copy · your mail and diary
              </small>
            </div>
          </header>
          <div className="fwk-tabs" role="tablist" aria-label="Mail, diary and drafts">
            {VIEWS.map((x) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                id={`fwk-tab-${x.id}`}
                aria-selected={view === x.id}
                aria-controls="fwk-panel"
                className="fwk-tab"
                data-target={st && VIEW[st] === x.id && !s.done.includes(st) ? "1" : undefined}
                onClick={() => setView(x.id)}
              >
                {x.label}
              </button>
            ))}
          </div>
          <div className="fwk-panel" id="fwk-panel" role="tabpanel" aria-labelledby={`fwk-tab-${view}`}>
            {view === "inbox" && (
              <div className="fwk-inbox">
                <p className="fwk-note">The AI sorted this morning&apos;s {p.mails.length} emails into three piles.</p>
                {PILES.map((pile) => {
                  const list = p.mails.filter((m) => pileOf(p, s, m.id) === pile.id);
                  return (
                    <section key={pile.id} className="fwk-pile" data-pile={pile.id} aria-label={`${pile.label}, ${list.length}`}>
                      <h3 className="fwk-pile-h">
                        {pile.label} <span>{list.length}</span>
                      </h3>
                      <ul>
                        {list.map((m) => (
                          <li key={m.id} className="fwk-mail" data-open={openMail === m.id ? "1" : "0"} data-read={s.opened.includes(m.id) ? "1" : "0"} data-moved={s.moved[m.id] ? "1" : undefined} data-state={sortVerdict && m.belongs !== m.ai ? (pileOf(p, s, m.id) === m.belongs ? "right" : "mark") : undefined}>
                            <button type="button" className="fwk-mail-row" aria-expanded={openMail === m.id} onClick={() => toggleMail(m.id)}>
                              <span className="fwk-from">
                                {fill(m.from)}
                                <small>{fill(m.org)}</small>
                              </span>
                              <span className="fwk-subj">{fill(m.subject)}</span>
                              <span className="fwk-at">{m.at}</span>
                            </button>
                            {openMail === m.id && (
                              <div className="fwk-mail-body">
                                <MailBody m={m} fill={fill} />
                                {s.moved[m.id] && <p className="fwk-moved">You moved this from {PILES.find((x) => x.id === m.ai)?.label}.</p>}
                                {sortOpen && (
                                  <div className="fwk-move" role="group" aria-label="Move to">
                                    <span>Move to</span>
                                    {PILES.map((x) => (
                                      <button key={x.id} type="button" className="fwk-btn" aria-pressed={pileOf(p, s, m.id) === x.id} disabled={pileOf(p, s, m.id) === x.id} onClick={() => dispatch({ t: "move", id: m.id, to: x.id })}>
                                        {x.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}

            {view === "diary" && (
              <div className="fwk-diary">
                <section className="fwk-week" aria-label="The week">
                  <h3 className="fwk-sec-h">Your week</h3>
                  <ul>
                    {p.diary.map((d, i) => (
                      <li key={i}>
                        <b>{d.day}</b>
                        <span>{d.time}</span>
                        <span>{fill(d.title)}</span>
                      </li>
                    ))}
                  </ul>
                </section>
                {p.meetings.map((mt) => (
                  <section key={mt.id} className="fwk-brief" aria-label={`Brief: ${fill(mt.title)}`}>
                    <h3 className="fwk-sec-h">
                      Brief: {fill(mt.title)}
                      <small>
                        {mt.day}, {mt.time} · with {mt.with.map(fill).join(", ")}
                      </small>
                    </h3>
                    <ol>
                      {mt.facts.map((f) => {
                        const src = mailById(f.source);
                        const mark = s.marks[f.id];
                        const shown = s.done.includes("brief");
                        return (
                          <li key={f.id} className="fwk-fact" data-state={shown ? (f.right ? (mark === false ? "wrong" : "") : mark === false ? "right" : "mark") : ""}>
                            <p className="fwk-fact-t">{fill(f.text)}</p>
                            <div className="fwk-fact-a">
                              <button type="button" className="fwk-src" aria-expanded={openSource === f.id} onClick={() => setOpenSource((x) => (x === f.id ? null : f.id))}>
                                Source: {src ? `${fill(src.from)}, ${fill(src.subject)}` : "not found"}
                              </button>
                              <span className="fwk-yn" role="group" aria-label="Does it match its source?">
                                <button type="button" className="fwk-btn" aria-pressed={mark === true} disabled={!briefOpen} onClick={() => dispatch({ t: "mark", id: f.id, ok: true })}>
                                  Matches
                                </button>
                                <button type="button" className="fwk-btn" aria-pressed={mark === false} disabled={!briefOpen} onClick={() => dispatch({ t: "mark", id: f.id, ok: false })}>
                                  Does not match
                                </button>
                              </span>
                            </div>
                            {openSource === f.id && src && (
                              <div className="fwk-src-body">
                                <MailBody m={src} fill={fill} />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                ))}
              </div>
            )}

            {view === "drafts" && (
              <div className="fwk-drafts">
                <p className="fwk-note">Drafted in your voice. Nothing has been sent.</p>
                {p.drafts.map((d) => {
                  const re = mailById(d.re);
                  const send = s.sends[d.id];
                  const shown = s.done.includes("reply");
                  return (
                    <article key={d.id} className="fwk-draft" data-state={shown ? (d.ok ? (send === false ? "wrong" : "") : send === false ? "right" : "mark") : ""}>
                      <p className="fwk-draft-h">
                        <b>To: {fill(d.to)}</b>
                        <span>Re: {re ? fill(re.subject) : ""}</span>
                      </p>
                      <div className="fwk-draft-b">
                        {d.lines.map((l, i) => (
                          <p key={i}>{fill(l)}</p>
                        ))}
                      </div>
                      {re && (
                        <button type="button" className="fwk-src" aria-expanded={openSource === d.id} onClick={() => setOpenSource((x) => (x === d.id ? null : d.id))}>
                          The email it answers
                        </button>
                      )}
                      {openSource === d.id && re && (
                        <div className="fwk-src-body">
                          <MailBody m={re} fill={fill} />
                        </div>
                      )}
                      <div className="fwk-yn" role="group" aria-label="Send or hold">
                        <button type="button" className="fwk-btn" aria-pressed={send === true} disabled={!replyOpen} onClick={() => dispatch({ t: "send", id: d.id, send: true })}>
                          Send as it is
                        </button>
                        <button type="button" className="fwk-btn" aria-pressed={send === false} disabled={!replyOpen} onClick={() => dispatch({ t: "send", id: d.id, send: false })}>
                          Hold and fix
                        </button>
                      </div>
                      {shown && !d.ok && <p className="fwk-why">{fill(d.why)}</p>}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </BrowserFrame>
    </div>
  );
}

function MailBody({ m, fill }: { m: WeekRunMail; fill: (x: string) => string }) {
  return (
    <div className="fwk-body">
      <p className="fwk-body-h">
        {/* the header stacks: sender, then where from and when, then the subject */}
        <b>{fill(m.from)}</b>
        <small>
          {fill(m.org)} · {m.at}
        </small>
        <span>{fill(m.subject)}</span>
      </p>
      {m.body.map((l, i) => (
        <p key={i}>{fill(l)}</p>
      ))}
    </div>
  );
}
