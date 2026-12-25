"use client";

/* Cyber Awareness Module 7, "AI-Powered Scams and Deepfakes": the calls
 * practice on v2 (rollout design, section 5). A week of five calls. Voice
 * calls ring on the iPhone, centre stage over the Windows desktop; video
 * calls ring in Teams on the desktop. What the caller says comes up as the
 * call's own live captions, turn by turn. The learner's replies are coach
 * choices; ending the call to ring a number they already hold is the
 * call's real red button (iPhone End, Teams Leave). Every word, turn,
 * grade, verdict and truth is the manifest's
 * (app/cyber-awareness/manifests/module7.ts); the grading and the week's
 * summary are the live player's (ClearedPlayer.tsx, the "calls" screen). */

import "./calls.css";
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import type { CallsPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { WinCaps } from "@/app/corporate-v2/inbox/Desktop";
import { IPhone, IncomingCall as PhoneIncoming, InCall, LockScreen, type Caption } from "@/app/corporate-v2/surfaces/phone";
import { IncomingCall as TeamsIncoming } from "@/app/corporate-v2/surfaces/teamscall/IncomingCall";
import { Avatar } from "@/app/corporate-v2/surfaces/teamscall/parts";
import { Meeting, type CallPerson, type CaptionLine, type MeetingPanel } from "@/app/corporate-v2/surfaces/teamscall/Meeting";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { ToastStack } from "@/app/corporate-v2/surfaces/windows/Toast";
import {
  bestOn,
  callDate,
  clockOf,
  coachOptionsAt,
  datedClock,
  framing,
  headline,
  holdFor,
  phoneDisplay,
  redButtonAt,
  rightOn,
  ringingTask,
  scriptOf,
  STAMP,
  stampOf,
  teamsExternal,
  walkCall,
} from "./logic";
import { drawnPictures, pictureKey, videoPeople, type CallerPictures } from "./pictures";
import { callerDone } from "./logic";

const KIND = { voice: "Voice call", video: "Video call" } as const;
const TONE = { best: "ok", ok: "warn", wrong: "crit" } as const;
const LOCK_DATE: Record<string, string> = { Mon: "Monday 30 November", Tue: "Tuesday 1 December", Wed: "Wednesday 2 December", Thu: "Thursday 3 December", Fri: "Friday 4 December" };

/* Today, on the client only (the server renders no date), for a week dated
 * from today. A date string, so the snapshot is stable within a day. */
const noSubscribe = () => () => {};
const todayOnClient = () => new Date().toDateString();
const noDateOnServer = () => null;

type Props = PracticeProps<CallsPractise> & {
  /* What each person's camera shows on a video call, by pictureKey. Leave
   * out to use the course's drawn pictures. */
  pictures?: CallerPictures;
};

export default function CallsPractice({ practise, manifest, learnerName, fill: t, setCoach, onComplete, onBack, pictures }: Props) {
  const calls = practise.calls;
  const total = calls.length;
  const [at, setAt] = useState(0);
  /* Cyber Awareness: calls you ended yourself with End or Leave, and Teams'
   * "You left" windows you have closed. */
  const [hungUp, setHungUp] = useState<Record<number, true>>({});
  const [dismissed, setDismissed] = useState<Record<number, true>>({});
  const [answered, setAnswered] = useState<Record<number, true>>({});
  const [paths, setPaths] = useState<Record<number, number[]>>({});
  /* Video calls answered with Accept with audio: an audio call, so nobody's
   * camera shows. */
  const [audioOnly, setAudioOnly] = useState<Record<number, true>>({});
  /* How far through each call's captions the screen has got: lines shown,
   * plus one once the newest has had time to be read. */
  const [ticks, setTicks] = useState<Record<number, number>>({});
  const [closed, setClosed] = useState<Record<number, true>>({});
  const [panel, setPanel] = useState<Record<number, MeetingPanel>>({});
  const [capsOff, setCapsOff] = useState<Record<number, boolean>>({});
  /* Calls where Decline, Message or Remind Me was pressed: the practice is
   * the call, so the coach asks for this one to be answered. */
  const [nudged, setNudged] = useState<Record<number, true>>({});

  const drawn = useMemo(() => drawnPictures(calls, t), [calls, t]);
  const walks = useMemo(() => calls.map((c, i) => walkCall(c, paths[i] ?? [])), [calls, paths]);
  const summary = at >= total;
  const ci = Math.min(at, total - 1);
  const call = calls[ci];
  const walk = walks[ci];
  const pickedUp = !!answered[ci];
  const { lines, ends } = useMemo(() => scriptOf(call, walk), [call, walk]);
  const tick = ticks[ci] ?? 0;
  const visible = Math.min(tick, lines.length);
  const settled = callerDone(tick, lines.length);
  /* Your last line and its reply are on the screen. */
  const replyIn = !ends.length || visible >= ends[ends.length - 1];
  const openTurn = walk.ended ? null : walk.steps[walk.steps.length - 1].turn;
  /* Your choices come up once the caller has finished speaking: the last
   * line has been on screen long enough to be read in full. */
  const canAct = pickedUp && openTurn !== null && settled;
  const lastPick = [...walk.steps].reverse().find((s) => s.pick);
  const isClosed = !!closed[ci];
  const leftCall = !!hungUp[ci];
  /* AI Cleared (UAT 24 Dec, rows 29 and 31): the company rule stands out,
   * and what was said on the call stays readable in the coach. Cyber
   * Awareness is unchanged. */
  const cleared = !manifest.course || manifest.course === "ai-cleared";

  /* Captions come up one line at a time. */
  useEffect(() => {
    if (summary || !pickedUp || tick > lines.length) return;
    const wait = tick === 0 ? 600 : holdFor(lines[tick - 1]);
    const id = window.setTimeout(() => setTicks((all) => ({ ...all, [ci]: Math.max(all[ci] ?? 0, tick + 1) })), wait);
    return () => window.clearTimeout(id);
  }, [summary, pickedUp, tick, lines, ci]);

  /* Once the last word of a finished call has been read, the call is over
   * on the screen too. */
  useEffect(() => {
    if (summary || !walk.ended || !settled || isClosed) return;
    /* A call you ended yourself holds "Call Ended" a moment first, as iOS does. */
    const id = window.setTimeout(() => setClosed((all) => ({ ...all, [ci]: true })), leftCall ? 1600 : 300);
    return () => window.clearTimeout(id);
  }, [summary, walk.ended, settled, isClosed, ci, leftCall]);

  /* AI Cleared: with what was said above them, the choices can land below
   * the coach's fold, so bring them into view as they come up. */
  useEffect(() => {
    if (!cleared || !canAct) return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cm7-opts")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 80);
    return () => window.clearTimeout(id);
  }, [cleared, canAct, openTurn]);

  const answer = () => setAnswered((all) => ({ ...all, [ci]: true }));
  const notNow = () => setNudged((all) => ({ ...all, [ci]: true }));
  const respond = (oi: number) => {
    if (!canAct) return;
    setPaths((all) => ({ ...all, [ci]: [...(all[ci] ?? []), oi] }));
    /* What you say shows at once, even if the caller was still talking. */
    setTicks((all) => ({ ...all, [ci]: Math.max(all[ci] ?? 0, lines.length + 1) }));
  };
  const redButton = () => {
    /* Cyber Awareness: End and Leave work whenever the call is open, as on a
     * real phone (UAT 22 Dec); elsewhere once the choices are up. */
    const awareness = manifest.course === "cyber-awareness";
    const open = awareness ? pickedUp : canAct;
    if (!open || openTurn === null) return;
    const oi = redButtonAt(call, openTurn);
    if (oi === null) return;
    if (awareness) {
      /* The call ends on the press, as in the real apps: your last words and
       * the reply show in the coach, not on a call that is still open. */
      const said = lines.length + 1 + (call.turns[openTurn].options[oi].reply ? 1 : 0);
      setPaths((all) => ({ ...all, [ci]: [...(all[ci] ?? []), oi] }));
      setTicks((all) => ({ ...all, [ci]: said + 1 }));
      setHungUp((all) => ({ ...all, [ci]: true }));
      return;
    }
    /* as respond, without waiting for the choices */
    setPaths((all) => ({ ...all, [ci]: [...(all[ci] ?? []), oi] }));
    setTicks((all) => ({ ...all, [ci]: Math.max(all[ci] ?? 0, lines.length + 1) }));
  };
  const go = (i: number) => setAt(Math.max(0, Math.min(total, i)));
  const answerAudio = () => {
    setAudioOnly((all) => ({ ...all, [ci]: true }));
    answer();
  };

  /* ---------- the coach ---------- */

  const endedCount = walks.filter((w) => w.ended).length;
  const rightCount = walks.filter((w) => rightOn(w)).length;
  const genuineCount = calls.filter((c) => c.genuine).length;
  const words = framing(total);

  useEffect(() => {
    const week = (
      <ol className="cm7-week" aria-label={words.stripLabel}>
        {calls.map((c, i) => {
          const state = !summary && i === at ? "current" : !walks[i].ended ? "upcoming" : rightOn(walks[i]) ? "right" : "wrong";
          return (
            <li key={i}>
              <button type="button" data-state={state} disabled={!walks[i].ended || (!summary && i === at)} onClick={() => go(i)} aria-current={!summary && i === at ? "step" : undefined}>
                {c.time}
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" data-state={summary ? "current" : "end"} disabled={summary || endedCount < total} onClick={() => go(total)}>
            {words.endLabel}
          </button>
        </li>
      </ol>
    );

    if (summary) {
      setCoach({
        eyebrow: words.eyebrow,
        title: words.summaryTitle,
        children: (
          <>
            {week}
            {total === 1 ? (
              <p className="cv2-p">
                <b>{rightCount ? "Handled safely." : "Not handled safely."}</b> The habit: an unusual request gets a check the caller cannot control, before anything is done.
              </p>
            ) : (
              <p className="cv2-p">
                <b>
                  {rightCount} of {total}
                </b>{" "}
                handled safely. {genuineCount} of the {total} callers were genuine, and each was happy to be checked. The habit under every call: an unusual request gets a check the caller cannot control, before anything is done.
              </p>
            )}
            <ol className="cm7-log">
              {calls.map((c, i) => {
                const ok = rightOn(walks[i]);
                const best = bestOn(c, 0);
                const said = walks[i].steps
                  .flatMap((s, si) => (s.pick ? [si ? t(s.pick.label).charAt(0).toLowerCase() + t(s.pick.label).slice(1) : t(s.pick.label)] : []))
                  .join(", then ");
                return (
                  <li key={i} data-state={ok ? "right" : "wrong"}>
                    <span className="cm7-log-h">
                      <span className="cm7-time">{c.time}</span>
                      {t(c.caller)}, {t(c.role)} · {KIND[c.kind].toLowerCase()}
                    </span>
                    <span className="cm7-log-t">
                      <b>{c.genuine ? "Genuine." : "Impostor."}</b> {t(c.truth)}
                    </span>
                    <span className="cm7-log-c">
                      You: <b>{said || "-"}</b>
                    </span>
                    {!ok && best && (
                      <span className="cm7-log-c">
                        Best: <b>{t(best.label)}</b>
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        ),
        back: () => go(total - 1),
        next: { label: "Continue to Prove", onClick: () => onComplete({}) },
      });
      return;
    }

    const context = (
      <div className="cm7-ctx">
        <div className="cv2-label">
          {call.time} · What you are doing
        </div>
        <p>{t(call.doing)}</p>
        <p className="cm7-who">
          <b>{t(call.caller)}</b>, {t(call.role)}
          <small>{t(call.shown)}</small>
        </p>
      </div>
    );

    const step = lastPick?.pick && replyIn ? lastPick : null;
    const verdict = step?.pick ? (
      <div className={`cv2-fb ${TONE[step.pick.grade]}`} role="status" aria-live="polite">
        <b className="h">{headline(call, step.pick, step.turn, t)}</b>
        {t(step.pick.why)}
      </div>
    ) : null;
    /* A call you ended yourself: what was said as it ended, since the
     * screen no longer shows it. */
    const lastWords =
      leftCall && step?.pick ? (
        <div className="cm7-last">
          <div className="cv2-label">{call.kind === "voice" ? "As you ended the call" : "As you left the call"}</div>
          <p>
            <b>You:</b> &ldquo;{t(step.pick.say)}&rdquo;
          </p>
          {step.pick.reply && (
            <p>
              <b>{t(call.caller)}:</b> &ldquo;{t(step.pick.reply)}&rdquo;
            </p>
          )}
        </div>
      ) : null;
    const then = step?.pick?.then ? (
      <div className="cm7-then">
        <div className="cv2-label">What happens</div>
        <p>{t(step.pick.then)}</p>
      </div>
    ) : null;

    let body: ReactNode = null;
    let task: ReactNode = undefined;
    if (!pickedUp) {
      task = ringingTask(!!nudged[ci]);
      body = (
        <>
          {ci === 0 && <p className="cv2-p">{t(practise.task)}</p>}
          {context}
          {practise.scene &&
            (cleared ? (
              <div className="cm7-rule">
                <div className="cv2-label">Your company&apos;s rule</div>
                <p>{t(practise.scene)}</p>
              </div>
            ) : (
              <p className="cv2-p cm7-scene">{t(practise.scene)}</p>
            ))}
        </>
      );
    } else if (walk.ended) {
      const ended = replyIn;
      body = (
        <>
          {context}
          {lastWords}
          {verdict}
          {then}
          {ended && (
            <div className="cm7-end" data-state={stampOf(walk)}>
              <div className="cm7-end-h">
                <span>Call ended · who it really was</span>
                <span className="cm7-stamp">{STAMP[stampOf(walk)]}</span>
              </div>
              <p>
                <b>{call.genuine ? "Genuine caller." : "Impostor."}</b> {t(call.truth)}
              </p>
            </div>
          )}
        </>
      );
    } else {
      /* Cyber Awareness offers every response as a choice, so the best one
       * named in the feedback is always on the list (UAT 22 Dec). */
      const opts = openTurn === null ? [] : coachOptionsAt(call, openTurn, manifest.course === "cyber-awareness");
      /* AI Cleared: everything said so far, in full, as the captions on the
       * phone are small and scroll away (UAT 24 Dec, row 31). */
      const said =
        cleared && visible > 0 ? (
          <div className="cm7-said" aria-live="polite">
            <div className="cv2-label">What was said</div>
            {lines.slice(0, visible).map((l) => (
              <p key={l.id} data-who={l.who}>
                <b>{l.who === "you" ? "You" : t(call.caller)}:</b> {t(l.text)}
              </p>
            ))}
          </div>
        ) : null;
      if (canAct) task = call.kind === "voice" ? "Choose what you do, or end the call with the red End button." : "Choose what you do, or end the call with Leave.";
      else if (openTurn !== null) task = "Read what the caller says. Your choices come up when they finish.";
      body = (
        <>
          {context}
          {said}
          {verdict}
          {then}
          {canAct && openTurn !== null && (
            <div className="cm7-opts" role="group" aria-label="What do you do?">
              <div className="cv2-label">What do you do?</div>
              {opts.map((oi) => {
                const o = call.turns[openTurn].options[oi];
                return (
                  <button key={`${openTurn}-${oi}`} type="button" className="cm7-opt" onClick={() => respond(oi)}>
                    <b>{t(o.label)}</b>
                    <small>&ldquo;{t(o.say)}&rdquo;</small>
                  </button>
                );
              })}
            </div>
          )}
        </>
      );
    }

    setCoach({
      eyebrow: words.eyebrow,
      title: `${t(call.caller)}, ${t(call.role)}`,
      task,
      children: (
        <>
          {week}
          {body}
        </>
      ),
      hint: `Call ${at + 1} of ${total}`,
      back: at > 0 ? () => go(at - 1) : onBack,
      next: { label: at === total - 1 ? words.toSummary : "Next call", onClick: () => go(at + 1), disabled: !(walk.ended && replyIn) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summary, at, ci, pickedUp, walks, replyIn, canAct, openTurn, nudged, visible, t, setCoach, onComplete, onBack]);

  /* ---------- the screen ---------- */

  const today = useSyncExternalStore(noSubscribe, todayOnClient, noDateOnServer);
  const clockTime = summary ? calls[total - 1].time : call.time;
  const dated = practise.after ? (today ? datedClock(clockTime, callDate(clockTime, practise.after, new Date(today))) : { time: clockOf(clockTime).time, date: "", lock: "" }) : null;
  const clock = dated ?? clockOf(clockTime);
  const ringing = !summary && !pickedUp;
  const video = !summary && call.kind === "video";
  const inMeeting = video && pickedUp && !isClosed;
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: inMeeting, attention: video && ringing },
  ];

  let windowEl: ReactNode = null;
  let overlay: ReactNode = null;
  let phone: ReactNode = null;

  if (!summary && call.kind === "video") {
    const external = teamsExternal(call);
    const names = videoPeople(call, t);
    const caller = names[0];
    if (ringing) {
      overlay = (
        <ToastStack>
          <TeamsIncoming caller={caller} trust={external ? "external" : undefined} kind="video" onVideo={answer} onAudio={answerAudio} onDecline={notNow} />
        </ToastStack>
      );
    } else if (leftCall) {
      if (!dismissed[ci])
        windowEl = (
          <div className="tmc cm7-left">
            <div className="tmc-titlebar">
              <span className="tmc-title">{caller}</span>
              <WinCaps />
            </div>
            <div className="cm7-left-body" role="status">
              <Avatar name={caller} s={64} />
              <h3>You left the call</h3>
              <p>{caller}</p>
              <button type="button" onClick={() => setDismissed((all) => ({ ...all, [ci]: true }))}>
                Dismiss
              </button>
            </div>
          </div>
        );
    } else if (!isClosed) {
      const lastWho = lines[visible - 1]?.who;
      const people: CallPerson[] = names.map((name, i) => ({
        id: `p${i}`,
        name,
        trust: external ? "external" : undefined,
        camera: !audioOnly[ci],
        art: (pictures ?? {})[pictureKey(ci, name)] ?? drawn[pictureKey(ci, name)],
        muted: i > 0,
        speaking: i === 0 && lastWho === "them" && !settled,
      }));
      const captions: CaptionLine[] = lines.slice(0, visible).map((l) => ({ id: l.id, speaker: l.who === "you" ? learnerName : caller, text: t(l.text) }));
      windowEl = (
        <Meeting
          key={ci}
          title={caller}
          elapsed={0}
          people={people}
          me={{ name: learnerName, camera: false, muted: false }}
          panel={panel[ci] === undefined ? "people" : panel[ci]}
          onPanel={(p) => setPanel((all) => ({ ...all, [ci]: p }))}
          captionsOn={!capsOff[ci]}
          onCaptions={(on) => setCapsOff((all) => ({ ...all, [ci]: !on }))}
          captions={captions}
          onLeave={redButton}
        />
      );
    }
  } else if (!summary) {
    const shown = phoneDisplay(call, t);
    const day = call.time.split(" ")[0];
    let screen: ReactNode;
    let statusLeft: string | undefined;
    if (ringing) {
      screen = <PhoneIncoming caller={shown.name} label={shown.label} maybe={shown.maybe} onAccept={answer} onDecline={notNow} onRemind={notNow} onMessage={notNow} />;
    } else if (!isClosed) {
      const captions: Caption[] = lines.slice(0, visible).map((l) => ({ id: l.id, who: l.who === "you" ? "You" : shown.name, text: t(l.text) }));
      const last = lines[visible - 1];
      screen = <InCall key={ci} name={shown.name} startAt={1} captions={captions} streamCaptions={last?.who === "them"} expandableCaptions onEnd={redButton} />;
    } else {
      statusLeft = "EE";
      screen = <LockScreen date={dated ? dated.lock : (LOCK_DATE[day] ?? LOCK_DATE.Fri)} time={clock.time} notifications={[]} />;
    }
    /* You ended it: "Call Ended" a moment, then the lock screen. */
    if (leftCall && !isClosed) screen = <InCall key={ci} name={shown.name} startAt={1} ended />;
    phone = (
      <div className="cm7-phone">
        <IPhone time={clock.time} tone="light" statusLeft={statusLeft} buzz={ringing ? ci + 1 : 0} label="iPhone">
          {screen}
        </IPhone>
      </div>
    );
  }

  return (
    <div className="cm7" data-kind={summary ? "week" : call.kind} data-ringing={ringing} data-phone={!!phone}>
      <div className="cm7-desk">
        <WinDesk apps={apps} time={clock.time} date={clock.date} overlay={overlay}>
          {windowEl}
        </WinDesk>
      </div>
      {phone && <div className="cm7-dim" />}
      {phone}
      {ringing && nudged[ci] && (
        <div className="cm7-nudge" role="status">
          Answer this one to practise.
        </div>
      )}
    </div>
  );
}

