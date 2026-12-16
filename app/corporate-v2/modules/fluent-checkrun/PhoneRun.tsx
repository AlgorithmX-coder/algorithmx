"use client";

/* The check-it practice on a phone (module 326): the same checks as the
 * browser version (CheckRunPractice.tsx), with the learner's tool drawn as
 * a plain phone app, for work done in the van or on site. The answer is a
 * chat; the files sit in a row of tabs above it. A practice copy, never a
 * copy of any one maker's app: the tool's real logo, and a line under the
 * phone saying the real app may look different. On a narrow screen the
 * phone's edge drops away and the app fills the width. */

import "./checkrun.css";
import "./phone.css";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { practisesOf, resolveTrack, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { DocBody } from "./CheckRunPractice";
import { checkCoach } from "./coach";
import { revealStepHead } from "./stepHead";
import { current, followScrollTop, followsOf, phoneClock, pickState, scrollBehaviorFor, reduceCheck, START_CHECK, stepDone, type CheckAction, type CheckState } from "./logic";

export default function PhoneRun({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, tool }: PracticeProps<CheckRunPractise>) {
  const reducer = useMemo(() => (s: CheckState, a: CheckAction) => reduceCheck(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START_CHECK);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];
  const st = current(p, s);

  /* each check opens the file it is about; a tab the learner picks wins
   * until the next check */
  const [tabPick, setTabPick] = useState<{ at: number; id: string } | null>(null);
  const tab = tabPick && (tabPick.at === s.at || !st) ? tabPick.id : (st?.view ?? tabPick?.id ?? p.docs[0]?.id ?? "");
  const setTab = (id: string) => setTabPick({ at: s.at, id });
  /* each check opens with the coach at its top; on a phone, the page brings
   * the next check's heading and task into view (stepHead.ts). Not on the
   * practice's first paint, which the player opens at the top. The coach's
   * new words land a frame later, so it waits for them. */
  const shownAt = useRef(s.at);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    if (shownAt.current === s.at) return;
    shownAt.current = s.at;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => revealStepHead());
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [s.at]);

  const coach = checkCoach({ p, s, dispatch, fill, onBack, onDone: () => onComplete({}), last, where: "Tap it in" });
  const coachKey = JSON.stringify({ s, tool, last });
  const coachRef = useRef(coach);
  useEffect(() => {
    coachRef.current = coach;
  });
  useEffect(() => {
    setCoach(coachRef.current);
  }, [coachKey, setCoach]);

  const doc = p.docs.find((d) => d.id === tab) ?? p.docs[0];
  const target = st?.pick && !stepDone(st, s) ? st.pick.doc : null;
  const picks = st ? (s.picks[st.id] ?? []) : [];
  const ps = st ? pickState(st, picks) : null;
  const marks: Record<string, string> = {};
  if (st?.pick) {
    for (const k of picks) marks[k] = st.pick.right.includes(k) ? "right" : "wrong";
    if (ps?.done && !ps.right) for (const k of st.pick.right) marks[k] = "mark";
  }
  const pick = (k: string) => dispatch({ t: "pick", key: k });
  const follows = followsOf(p, s);

  /* The thread scrolls inside the phone only, never the page: to the top
   * for each new check or file, or, on the answer once a follow-up has been
   * sent, to that follow-up and its new reply, so the corrected answer is
   * in sight the moment it arrives. Smooth unless reduced motion is on. */
  const panelRef = useRef<HTMLDivElement>(null);
  const followCount = follows.length;
  const showsThread = doc.kind === "reply";
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    const last = followCount && showsThread ? panel.querySelector<HTMLElement>(".fph-follow:last-child") : null;
    if (!last) {
      panel.scrollTo({ top: 0 });
      return;
    }
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panel.scrollTo({ top: followScrollTop(panel.getBoundingClientRect().top, panel.scrollTop, last.getBoundingClientRect().top), behavior: scrollBehaviorFor(reduced) });
  }, [s.at, followCount, showsThread, doc.id]);

  return (
    <div className="fph" data-at={s.at} data-done={st && stepDone(st, s) ? "1" : "0"}>
      <div className="fph-phone" role="region" aria-label={`${meta.name} on a phone, practice copy`}>
        <div className="fph-screen">
          <div className="fph-status" aria-hidden="true">
            <span>{phoneClock(p)}</span>
            <span className="fph-sig">
              <i />
              <i />
              <i />
              <i />
            </span>
          </div>
          <header className="fph-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="fph-logo" />
            <div className="fph-top-t">
              <b>{fill(p.title)}</b>
              <small>{meta.name} · practice copy</small>
            </div>
          </header>
          <div className="fph-tabs" role="tablist" aria-label="The answer and your notes">
            {p.docs.map((d) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                id={`fph-tab-${d.id}`}
                aria-selected={d.id === doc.id}
                aria-controls="fph-panel"
                className="fph-tab"
                data-target={d.id === target ? "1" : undefined}
                onClick={() => setTab(d.id)}
              >
                {fill(d.tab)}
              </button>
            ))}
          </div>
          <div ref={panelRef} className="fph-panel" id="fph-panel" role="tabpanel" aria-labelledby={`fph-tab-${doc.id}`}>
            {doc.kind === "reply" ? (
              <div className="fph-chat">
                <p className="fph-you">{fill(p.prompt)}</p>
                <div className="fph-ai">
                  <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
                </div>
                {follows.map((f) => (
                  <div key={f.id} className="fph-follow" tabIndex={-1}>
                    <p className="fph-you">{fill(f.you)}</p>
                    <div className="fph-ai">
                      <div className="fck-body">
                        {f.reply.map((r, i) => (
                          <p key={i} className="fck-l">
                            {fill(r)}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="fph-doc" data-kind={doc.kind}>
                <h3 className="fph-doc-h">
                  {fill(doc.title)}
                  {doc.meta && <small>{fill(doc.meta)}</small>}
                </h3>
                <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
              </div>
            )}
          </div>
          {/* the message box, drawn blank: no maker's wording is copied */}
          <div className="fph-compose" aria-hidden="true">
            <span />
          </div>
        </div>
      </div>
      <p className="fph-note">A practice phone screen. Your tool&apos;s own app may look and read differently.</p>
    </div>
  );
}
