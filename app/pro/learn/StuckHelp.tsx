"use client";

import { useEffect, useRef, useState } from "react";
import { T } from "./tokens";

/* "Stuck?": help for a Try lab, one press at a time. The first press gives a
 * nudge, the second a stronger hint, the third the worked answer with a
 * one-line reason. The nudge, hint and reason are written per lab from what
 * the lab and its topic's Learn ideas already teach; the answer itself is
 * built by the lab engine from the same data it marks against, so it can
 * never disagree with the lab. Using any of it never blocks finishing the
 * lab and never changes its score: this control only shows text. */

export interface StuckText {
  /** A nudge: points the learner back at the task without giving anything away. */
  nudge: string;
  /** A stronger hint: narrows it down, but the learner still does the work. */
  hint: string;
  /** One line on why the answer is right. */
  why: string;
}

export type StuckStep = 0 | 1 | 2 | 3;

const kicker: React.CSSProperties = { fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.amber, marginBottom: 5 };
const card: React.CSSProperties = { background: T.amberSoft, border: `1px solid ${T.amber}55`, borderRadius: 10, padding: "11px 14px", fontSize: 14, lineHeight: 1.55, color: T.body };
const moreBtn: React.CSSProperties = { alignSelf: "flex-start", fontFamily: T.sans, fontSize: 13, fontWeight: 700, color: T.amber, background: "transparent", border: `1px solid ${T.amber}66`, borderRadius: 8, padding: "7px 13px", cursor: "pointer" };

const NEXT_LABEL: Record<0 | 1 | 2, string> = { 0: "Stuck? Get a nudge", 1: "Give me a stronger hint", 2: "Show me the answer" };

/** What the control shows at a given step. Stateless, so each step can be checked on its own. */
export function StuckPanel({ text, answer, apply, step, onMore, answerRef }: {
  text: StuckText;
  /** The worked answer, one line per item, in order, built from the lab's own answer data. */
  answer: string[];
  /** How to use the answer in this lab. */
  apply?: string;
  step: StuckStep;
  onMore: () => void;
  answerRef?: React.Ref<HTMLDivElement>;
}) {
  return (
    <div className="pro-stuck" data-step={step} style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      <div role="status" aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {step >= 1 && (
          <div style={card} data-hint="1">
            <div style={kicker}>Hint 1 of 3: a nudge</div>
            {text.nudge}
          </div>
        )}
        {step >= 2 && (
          <div style={card} data-hint="2">
            <div style={kicker}>Hint 2 of 3: a stronger hint</div>
            {text.hint}
          </div>
        )}
        {step >= 3 && (
          <div ref={answerRef} tabIndex={-1} style={{ ...card, outline: "none" }} data-hint="3">
            <div style={kicker}>Hint 3 of 3: the answer</div>
            <ol style={{ listStyle: "none", margin: "4px 0 8px", padding: 0, color: T.ink, fontWeight: 600 }}>
              {answer.map((a, k) => (
                <li key={a} style={{ margin: "3px 0", display: "flex", gap: 9 }}>
                  <span aria-hidden style={{ fontFamily: T.mono, color: T.amber, minWidth: 16 }}>{k + 1}.</span>{a}
                </li>
              ))}
            </ol>
            <div><b style={{ color: T.ink }}>Why:</b> {text.why}</div>
            {apply && <div style={{ marginTop: 6, color: T.muted, fontSize: 13.5 }}>{apply}</div>}
          </div>
        )}
      </div>
      {step < 3 && (
        <button type="button" style={moreBtn} onClick={onMore}>{NEXT_LABEL[step as 0 | 1 | 2]}</button>
      )}
    </div>
  );
}

export default function StuckHelp({ text, answer, apply }: { text: StuckText; answer: string[]; apply?: string }) {
  const [step, setStep] = useState<StuckStep>(0);
  const answerBox = useRef<HTMLDivElement | null>(null);
  /* The button goes once the answer is shown, so move focus to the answer rather than lose it. */
  useEffect(() => { if (step === 3) answerBox.current?.focus(); }, [step]);
  return <StuckPanel text={text} answer={answer} apply={apply} step={step} onMore={() => setStep((s) => Math.min(3, s + 1) as StuckStep)} answerRef={answerBox} />;
}
