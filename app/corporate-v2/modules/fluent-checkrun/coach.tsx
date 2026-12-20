/* The coach for the check-it practice on a phone (PhoneRun.tsx): the same
 * steps, wording and feedback as the browser version (CheckRunPractice.tsx),
 * built from the same pure logic. */

import type { CheckRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach } from "@/app/corporate-v2/player/practice/types";
import { SeeNewReply } from "./SeeNewReply";
import { NEW_REPLY } from "./seeNew";
import { BRIEF_EYEBROW, current, stepDone, stepVerdict, summaryOf, type CheckAction, type CheckState, type Verdict } from "./logic";

export function checkCoach({
  p,
  s,
  dispatch,
  fill,
  onBack,
  onDone,
  last,
  where,
}: {
  p: CheckRunPractise;
  s: CheckState;
  dispatch: (a: CheckAction) => void;
  fill: (x: string) => string;
  onBack: () => void;
  onDone: () => void;
  last: boolean;
  /* where the learner taps, for the hint: "Tap it in" or "Click it in" */
  where: string;
}): PracticeCoach {
  /* after a follow-up, the verdict offers the way up to the new reply on a phone (SeeNewReply.tsx) */
  const v = (x: Verdict | null, newReply = false) =>
    x
      ? {
          tone: x.tone,
          title: fill(x.title),
          body: (
            <>
              <p className="cvp-fb-p">{fill(x.body)}</p>
              {newReply && <SeeNewReply selector={NEW_REPLY.phone} />}
            </>
          ),
        }
      : null;
  const st = current(p, s);
  if (s.at < 0) {
    return {
      eyebrow: BRIEF_EYEBROW,
      title: fill(p.title),
      task: fill(p.task),
      children: (
        <>
          <p className="fck-scene">{fill(p.scene)}</p>
          <ol className="fck-plan" aria-label="The checks">
            {p.steps.map((x, i) => (
              <li key={x.id}>
                <span className="fck-n">{i + 1}</span>
                {fill(x.label)}
              </li>
            ))}
          </ol>
        </>
      ),
      back: onBack,
      next: { label: "Start the checks", onClick: () => dispatch({ t: "begin" }) },
    };
  }
  if (st) {
    const done = stepDone(st, s);
    const chose = s.chose[st.id];
    const right = st.choose?.options.findIndex((o) => o.right) ?? -1;
    return {
      eyebrow: `Practise · check ${s.at + 1} of ${p.steps.length}: ${fill(st.label)}`,
      title: fill(st.title),
      task: fill(st.task),
      children: st.choose ? (
        <div className="cvp-opts fck-opts" data-variant="text" role="group" aria-label={fill(st.choose.stem)}>
          {st.choose.options.map((o, i) => (
            <button key={i} type="button" className="cvp-opt" disabled={chose !== undefined} data-state={chose === undefined ? "" : i === right ? "right" : i === chose ? "wrong" : ""} onClick={() => dispatch({ t: "choose", i })}>
              {fill(o.text)}
            </button>
          ))}
        </div>
      ) : null,
      verdict: v(stepVerdict(st, s), !!st.follow && done),
      hint: done || !st.pick ? undefined : `${where} ${fill(p.docs.find((d) => d.id === st.pick!.doc)?.tab ?? "the file")}.`,
      back: onBack,
      next: { label: s.at === p.steps.length - 1 ? "See how you did" : "Continue", disabled: !done, onClick: () => dispatch({ t: "next" }) },
    };
  }
  const checks = summaryOf(p, s);
  const ok = checks.filter((c) => c.tone === "ok").length;
  return {
    eyebrow: "Practise · how you did",
    title: `${ok} of ${checks.length} checks right`,
    task: "Each check, and why.",
    children: (
      <ol className="fck-checks">
        {checks.map((c) => (
          <li key={c.id} data-tone={c.tone}>
            <span className="fck-mark" aria-hidden />
            <div>
              <b>{fill(c.label)}</b>
              <span className="fck-sr">{c.tone === "ok" ? ": right." : c.tone === "warn" ? ": partly." : ": missed."}</span>
              <p>
                <strong>{fill(c.title)}</strong> {fill(c.body)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    ),
    back: onBack,
    next: { label: last ? "Continue to Prove" : "Continue", onClick: onDone },
  };
}
