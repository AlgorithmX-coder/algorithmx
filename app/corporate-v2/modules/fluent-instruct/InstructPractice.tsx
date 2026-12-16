"use client";

/* AI Fluent library, the `instruct` practice (module 207): saving a way of
 * working, scripted so it plays without an AI key. It sits in the learner's
 * tool tab as a plain settings page: the tool's real logo and tab, but no
 * copy of any one maker's screen (each names it differently), so a note
 * under it says the real one may look different.
 *
 * The learner: reads three past chats with the same corrections and picks
 * the lines worth saving; tests the saved lines on a new enquiry and marks
 * each one followed or missed; chooses what to do about the one it missed;
 * months later taps the sentence an old saved line got wrong and the line
 * it came from; and chooses the fix, which then shows on the page. Every
 * control is a button with a pressed state. onComplete({}) scores nothing:
 * Prove decides the module. */

import "../fluent-taskrun/taskrun.css";
import "./instruct.css";
import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { practisesOf, resolveTrack, type InstructPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { choiceVerdict, type Verdict } from "../fluent-taskrun/logic";
import { allAnswered, checksOf, reduce, rightOf, saveVerdict, savedLines, START, testVerdict, traceVerdict, wrongSentence, type Action, type InstructState } from "./logic";

export const INSTRUCT_NOTE = "A practice settings page. Your tool's own screens may look and read differently, and may call these instructions, preferences or skills.";
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

export default function InstructPractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<InstructPractise>) {
  const reducer = useCallback((s: InstructState, a: Action) => reduce(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];

  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    bodyRef.current?.scrollTo({ top: 0 });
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
  if (s.phase === "pick") {
    coach = {
      eyebrow: "Practise · choose what to save",
      title: "Which lines are worth saving?",
      task: fill(p.task),
      children: <p className="ftr-scene">{fill(p.scene)}</p>,
      verdict: v(s.saved ? saveVerdict(p, s) : null),
      hint: s.saved ? undefined : s.picked.length ? "Save them on the page." : "Tap each line you would save.",
      back: onBack,
      next: { label: "Test it on a new case", disabled: !s.saved, onClick: () => dispatch({ t: "toTest" }) },
    };
  } else if (s.phase === "test") {
    coach = {
      eyebrow: "Practise · test it",
      title: "Does the reply follow each saved line?",
      task: "A new chat, a new enquiry. Read the reply, then mark each saved line Followed or Missed, and check.",
      verdict: v(s.tested ? testVerdict(p, s) : null),
      hint: s.tested ? undefined : allAnswered(p, s) ? undefined : "Mark all four lines.",
      back: onBack,
      next: s.tested ? { label: "What do you do about it?", onClick: () => dispatch({ t: "toTestFix" }) } : { label: "Check", disabled: !allAnswered(p, s), onClick: () => dispatch({ t: "checkTest" }) },
    };
  } else if (s.phase === "testFix") {
    coach = {
      eyebrow: "Practise · the line it missed",
      title: "It missed one line. What do you do?",
      task: "Choose one.",
      children: opts(p.test.fix.map((x) => fill(x.text)), s.testFix, rightOf(p.test.fix), (i) => dispatch({ t: "testFix", pick: i }), "What do you do?"),
      verdict: v(s.testFix === null ? null : choiceVerdict(p.test.fix, s.testFix)),
      back: onBack,
      next: { label: `${p.later.when}, months later`, disabled: s.testFix === null, onClick: () => dispatch({ t: "toLater" }) },
    };
  } else if (s.phase === "later") {
    coach = {
      eyebrow: `Practise · ${p.later.when}`,
      title: "Something in this reply is wrong",
      task: "Tap the sentence that is wrong, then tap the saved line it came from. Then check.",
      verdict: v(s.traced ? traceVerdict(p, s) : null),
      hint: s.traced ? undefined : !s.markedReply ? "Start with the reply." : !s.markedLine ? "Now the saved line." : undefined,
      back: onBack,
      next: s.traced ? { label: "Fix it", onClick: () => dispatch({ t: "toLaterFix" }) } : { label: "Check", disabled: !s.markedReply || !s.markedLine, onClick: () => dispatch({ t: "checkLater" }) },
    };
  } else if (s.phase === "laterFix") {
    coach = {
      eyebrow: "Practise · fix it",
      title: "How do you fix it?",
      task: "Choose one.",
      children: opts(p.later.fix.map((x) => fill(x.text)), s.laterFix, rightOf(p.later.fix), (i) => dispatch({ t: "laterFix", pick: i }), "How do you fix it?"),
      verdict: v(s.laterFix === null ? null : choiceVerdict(p.later.fix, s.laterFix)),
      back: onBack,
      next: { label: "See how you did", disabled: s.laterFix === null, onClick: () => dispatch({ t: "finish" }) },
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
  const late = s.phase === "later" || s.phase === "laterFix" || s.phase === "done";
  const fixed = s.laterFix !== null && p.later.fix[s.laterFix].right;
  const lines = savedLines(p, fixed);
  const textOf = (id: string) => p.candidates.find((c) => c.id === id)?.text ?? "";
  const status = !s.saved ? `${1 + s.picked.length} ${s.picked.length ? "lines, not saved yet" : "line"}` : fixed ? "Updated" : "On";

  const savedPanel = (
    <section className="fsv-card fsv-saved" aria-label="Saved instructions">
      <div className="fsv-card-h">
        <b>{fill(p.title)}</b>
        <span className="fsv-pill" data-on={s.saved ? "1" : "0"}>
          {status}
        </span>
      </div>
      <p className="fsv-sub">Used at the start of every new chat.</p>
      {!s.saved ? (
        <>
          <ul className="fsv-lines">
            <li>
              <span>{fill(p.saved.text)}</span>
              <small>{p.saved.when}</small>
            </li>
            {s.picked.map((id) => (
              <li key={id} data-new="1">
                <span>{fill(textOf(id))}</span>
                <small>New</small>
              </li>
            ))}
          </ul>
          <h3 className="fsv-h3" id="fsv-add">
            Add a line
          </h3>
          <div className="fsv-chips" role="group" aria-labelledby="fsv-add">
            {p.candidates.map((c) => (
              <button key={c.id} type="button" className="fsv-chip" aria-pressed={s.picked.includes(c.id)} onClick={() => dispatch({ t: "toggle", id: c.id })}>
                {fill(c.text)}
              </button>
            ))}
          </div>
          <div className="fsv-save">
            <button type="button" className="ftr-cbtn pri" disabled={!s.picked.length} onClick={() => dispatch({ t: "save" })}>
              Save
            </button>
          </div>
        </>
      ) : (
        <>
          <ul className="fsv-lines" role={s.phase === "later" ? "group" : undefined} aria-label={s.phase === "later" ? "Tap the saved line it came from" : undefined}>
            {lines.map((l) => {
              const isOld = l.id === p.saved.id;
              const body = (
                <>
                  <span>{fill(l.text)}</span>
                  <small>{isOld ? (fixed ? "Updated today" : p.saved.when) : "Saved in May"}</small>
                </>
              );
              const state = s.traced && s.markedLine === l.id ? (l.id === p.saved.id ? "right" : "wrong") : s.traced && isOld ? "missed" : "";
              return (
                <li key={l.id} data-fixed={isOld && fixed ? "1" : "0"}>
                  {s.phase === "later" || (late && s.traced && !fixed) ? (
                    <button type="button" className="fsv-line" aria-pressed={s.markedLine === l.id} disabled={s.phase !== "later" || s.traced} data-state={state} onClick={() => dispatch({ t: "markLine", id: l.id })}>
                      {body}
                    </button>
                  ) : (
                    <div className="fsv-line">{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
          {s.saved && s.phase === "pick" && (
            <>
            <h3 className="fsv-h3">Left out</h3>
            <ul className="fsv-left" aria-label="Left out">
              {p.candidates
                .filter((c) => !c.keep)
                .map((c) => (
                  <li key={c.id} data-picked={s.picked.includes(c.id) ? "1" : "0"}>
                    {fill(c.text)}
                  </li>
                ))}
            </ul>
            </>
          )}
        </>
      )}
    </section>
  );

  let main: ReactNode;
  if (s.phase === "pick") {
    main = (
      <section className="fsv-card" aria-label="Your recent chats">
        <h3 className="fsv-h3">Your recent chats</h3>
        <ol className="fsv-chats">
          {p.chats.map((c) => (
            <li key={c.id}>
              <div className="fsv-chat-h">
                <b>{fill(c.title)}</b>
                <small>{c.when}</small>
              </div>
              <p className="fsv-ai">
                <small>{meta.name}</small>
                {fill(c.draft)}
              </p>
              <p className="fsv-me">
                <small>You</small>
                {fill(c.correction)}
              </p>
            </li>
          ))}
        </ol>
      </section>
    );
  } else if (s.phase === "test" || s.phase === "testFix") {
    main = (
      <section className="fsv-card" aria-label="A new chat">
        <h3 className="fsv-h3">New chat</h3>
        <p className="fsv-me fsv-ask">
          <small>You</small>
          {fill(p.test.ask)}
        </p>
        <div className="fsv-ai fsv-reply">
          <small>
            {meta.name} · {words(p.test.reply)} words
          </small>
          {fill(p.test.reply)
            .split("\n\n")
            .map((para, i) => (
              <p key={i}>{para}</p>
            ))}
        </div>
        <h3 className="fsv-h3">Check it against each saved line</h3>
        <ul className="fsv-check">
          {p.test.checks.map((c) => {
            const a = s.answers[c.line];
            return (
              <li key={c.line} data-state={s.tested ? (a === c.followed ? "right" : "wrong") : ""}>
                <span id={`fsv-c-${c.line}`}>{fill(textOf(c.line))}</span>
                <div className="fsv-yn" role="group" aria-labelledby={`fsv-c-${c.line}`}>
                  {[true, false].map((f) => (
                    <button key={String(f)} type="button" className="fsv-yn-b" aria-pressed={a === f} disabled={s.tested || s.phase !== "test"} onClick={() => dispatch({ t: "answer", line: c.line, followed: f })}>
                      {f ? "Followed" : "Missed"}
                    </button>
                  ))}
                </div>
                {s.tested && <small className="fsv-why">{fill(c.why)}</small>}
              </li>
            );
          })}
        </ul>
      </section>
    );
  } else {
    const bad = wrongSentence(p);
    main = (
      <section className="fsv-card" aria-label="A new chat, months later">
        <p className="fsv-news">
          <b>{p.later.when}.</b> {fill(p.later.news)}
        </p>
        <h3 className="fsv-h3">New chat</h3>
        <p className="fsv-me fsv-ask">
          <small>You</small>
          {fill(p.later.ask)}
        </p>
        <div className="fsv-ai fsv-reply" role="group" aria-label="The reply: tap the sentence that is wrong">
          <small>{meta.name}</small>
          {p.later.reply.map((r) => {
            const shown = fixed && r.fixed ? r.fixed : r.text;
            return (
              <button
                key={r.id}
                type="button"
                className="fsv-sent"
                aria-pressed={s.markedReply === r.id}
                disabled={s.phase !== "later" || s.traced}
                data-state={s.traced ? (r.id === bad.id ? (s.markedReply === r.id ? "right" : "missed") : s.markedReply === r.id ? "wrong" : "") : ""}
                data-fixed={fixed && r.id === bad.id ? "1" : "0"}
                onClick={() => dispatch({ t: "markReply", id: r.id })}
              >
                {fill(shown)}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <div className="fsv" data-phase={s.phase}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
        <div className="ftr-app fsv-app">
          <header className="ftr-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="ftr-logo" />
            <div className="ftr-top-t">
              <b>{fill(p.title)}</b>
              <small>
                {meta.name} · settings
              </small>
            </div>
          </header>
          <div className="fsv-body" ref={bodyRef}>
            <div className="fsv-cols">
              {savedPanel}
              {main}
            </div>
          </div>
          <p className="fsv-note">{INSTRUCT_NOTE}</p>
        </div>
      </BrowserFrame>
    </div>
  );
}
