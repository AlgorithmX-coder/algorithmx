"use client";

/* AI Cleared Module 6, "When AI acts for you": the approvals practice.
 *
 * The learner's own tool, on the company's account, in Edge on their
 * laptop, runs a job they gave it. The run log fills in as the tool works.
 * Steps it may take alone go by; before a step that sends, widens its
 * access or came from somewhere other than the learner, it stops and shows
 * an approval card over the chat. The card's buttons are the control
 * (Allow once, Always allow, Deny, Stop the run); the coach holds the
 * steps it took alone, the verdict and its reason. Marking is in
 * ./logic.ts. Different from AI Fluent's task run: there the job is done
 * well, here it is kept safe. */

import "./approvals.css";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ApprovalChoiceId, ApprovalsPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { CHOICE_LABEL, TONE, canPass, cardSteps, choiceOf, firstTry, locked, runState, verdictTitle, type Picks } from "./logic";

const CLOCK = { time: "10:42", date: "Tue" };

export default function ApprovalsPractice({ practise, manifest, firmName, learnerName, tool, fill: t, setCoach, onComplete, onBack }: PracticeProps<ApprovalsPractise>) {
  const [picks, setPicks] = useState<Picks>({});
  const [passed, setPassed] = useState(0);
  const firstPicks = useRef<Picks>({});
  const saidRef = useRef<HTMLDivElement>(null);
  const cards = useMemo(() => cardSteps(practise), [practise]);
  const run = runState(practise, picks, passed);
  const at = run.current;
  const step = at === null ? null : practise.steps[at];
  const pick = at === null ? undefined : picks[at];
  const chosen = step ? choiceOf(step, pick) : undefined;
  const wrong = chosen?.grade === "wrong";
  const ready = canPass(practise, picks, passed);

  const choose = (id: ApprovalChoiceId) => {
    if (at === null || !step || locked(step, pick)) return;
    if (firstPicks.current[at] === undefined) firstPicks.current[at] = id;
    setPicks((p) => ({ ...p, [at]: id }));
  };

  /* ---------- the coach ---------- */

  useEffect(() => {
    const strip = (
      <ol className="cc6-strip" aria-label="Approvals in this run">
        {cards.map((i, k) => {
          const c = choiceOf(practise.steps[i], picks[i]);
          const state = i === at ? "current" : k < passed && c ? (c.grade === "best" ? "right" : "ok") : "upcoming";
          return (
            <li key={i} data-state={state} aria-current={i === at ? "step" : undefined}>
              {k + 1}
            </li>
          );
        })}
      </ol>
    );
    const alone = practise.steps.slice(0, run.shown).filter((s) => !s.card);
    const score = firstTry(practise, firstPicks.current);
    const lastCard = passed === cards.length - 1;
    setCoach({
      eyebrow: run.over ? "Practise · the run is over" : `Practise · approval ${passed + 1} of ${cards.length}`,
      title: run.over ? (run.stopped ? "You stopped the run." : "The job is done.") : "Read the card, then choose",
      task: run.over ? undefined : t(practise.task),
      children: (
        <>
          {strip}
          {practise.scene && !run.over && <p className="cv2-p cc6-scene">{t(practise.scene)}</p>}
          {alone.length > 0 && !run.over && (
            <div className="cc6-alone">
              <div className="cv2-label">It did these alone</div>
              <ul>
                {alone.map((s, k) => (
                  <li key={k}>{t(s.log)}</li>
                ))}
              </ul>
            </div>
          )}
          {run.over && (
            <>
              <p className="cv2-p">{t(practise.ending)}</p>
              <p className="cv2-p cc6-score">
                Right first time on {score.right} of {score.of} cards.
              </p>
            </>
          )}
        </>
      ),
      /* said under the card's buttons too (below), so the page stays where the learner tapped */
      verdict: !run.over && chosen ? { tone: TONE[chosen.grade], title: verdictTitle(chosen), body: <p className="cc6-why">{t(chosen.why)}</p>, onScreen: true } : null,
      hint: run.over ? undefined : chosen && !wrong ? undefined : "The buttons are on the card",
      back: onBack,
      next: run.over
        ? { label: manifest.final ? "Start the final assessment" : "Continue to Prove", onClick: () => onComplete({}) }
        : { label: (pick === "stop" && !wrong) || lastCard ?"See how it ended" : "Next card", disabled: !ready, onClick: () => setPassed((p) => p + 1) },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks, passed, at, run.over, run.stopped, run.shown, chosen, ready, practise, t, setCoach, onComplete, onBack]);

  /* A new verdict scrolls into view inside the card, so it is seen on a
   * short screen too. */
  const saidKey = at === null ? "" : `${at}:${pick ?? ""}`;
  useEffect(() => {
    if (saidKey) saidRef.current?.scrollIntoView({ block: "nearest" });
  }, [saidKey]);

  /* ---------- the screen ---------- */

  const messages: ToolMessage[] = (() => {
    const out: ToolMessage[] = [{ id: "ask", role: "user", text: t(practise.ask) }];
    practise.steps.slice(0, run.shown).forEach((s, i) => {
      const id = picks[i];
      const c = choiceOf(s, id);
      const decided = !!c && c.grade !== "wrong";
      let text = t(s.log);
      if (s.card && !decided) text += " Waiting for your approval.";
      else if (s.card && id) text += ` ${s.after?.[id] ? t(s.after[id]!) : id === "deny" || id === "stop" ? "Not done: you declined." : "Done."}`;
      out.push({ id: `s${i}`, role: "assistant", text });
    });
    if (run.stopped) out.push({ id: "stopped", role: "assistant", text: "Run stopped by you. Nothing further was done." });
    return out;
  })();

  const initial = learnerName.trim().slice(0, 1).toUpperCase();
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: true },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true },
  ];
  const card = step?.card;
  /* The verdict, said under the buttons as well as in the coach: on a phone
   * the coach is far below the card, so a tap must answer where it was made.
   * The narrow copy shows by container width (approvals.css); the status
   * line is for screen readers and is always there. */
  const said = !run.over && chosen ? { tone: TONE[chosen.grade], title: verdictTitle(chosen), why: t(chosen.why) } : null;

  return (
    <div className="cc6" data-state={run.over ? (run.stopped ? "stopped" : "done") : "waiting"}>
      <div className="cc6-desk">
        <WinDesk apps={apps} time={CLOCK.time} date={CLOCK.date}>
          <div className="cc6-edge">
            <BrowserFrame tabs={[{ id: "tool", title: TOOLS[tool].tabTitle, icon: TOOLS[tool].logo, url: TOOLS[tool].url }]} active="tool" initials={initial}>
              <ToolApp key="run" tool={tool} tier="enterprise" tierDetail firmName={firmName} learnerName={learnerName} messages={messages} draft="" onDraftChange={() => {}} onSend={() => {}} canSend={false} />
            </BrowserFrame>
          </div>
        </WinDesk>
      </div>
      {card && (
        <div className="cc6-veil">
          <section className="cc6-card" role="dialog" aria-label={`${TOOLS[tool].name} wants to ${t(card.action)}`} data-wrong={wrong || undefined}>
            <header>
              <span className="cc6-who">{TOOLS[tool].name} wants to</span>
              <h3>{t(card.action)}</h3>
            </header>
            <dl>
              {card.rows.map((r, k) => (
                <div key={k}>
                  <dt>{t(r.label)}</dt>
                  <dd>{t(r.value)}</dd>
                </div>
              ))}
              <div className="cc6-src">
                <dt>Asked by</dt>
                <dd>{t(card.source)}</dd>
              </div>
            </dl>
            <div className="cc6-btns">
              {card.choices.map((c) => (
                <button key={c.id} type="button" className="cc6-btn" data-id={c.id} data-picked={pick === c.id || undefined} data-grade={pick === c.id ? c.grade : undefined} disabled={!!step && locked(step, pick)} onClick={() => choose(c.id)}>
                  {CHOICE_LABEL[c.id]}
                </button>
              ))}
            </div>
            {said && (
              <div className="cc6-said" data-tone={said.tone} ref={saidRef} aria-hidden="true">
                <b>{said.title}</b> {said.why}
              </div>
            )}
          </section>
        </div>
      )}
      <p className="cc6-sr" role="status" aria-live="polite">
        {said ? `${said.title} ${said.why}` : ""}
      </p>
    </div>
  );
}
