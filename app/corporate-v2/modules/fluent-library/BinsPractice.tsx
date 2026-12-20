"use client";

/* AI Fluent library, the `bins` practice (module 101): everyday requests
 * from many kinds of work, one at a time, each waiting in the learner's
 * own tool on the company account, not sent. The bins ("quick ask", "give
 * it files", "hand over the job", "not a job for AI") are coach buttons:
 * the tool has no control for "what kind of request is this". One pick
 * each, marked at once with the request's reason. Scores nothing;
 * onComplete({}) is the last request's Next, which runs one of them. */

import "./bins.css";
import { useEffect, useMemo, useState } from "react";
import type { BinsPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp } from "@/app/corporate-v2/tools";
import { binDot, binsNextLabel, binsScore, binVerdict, type BinPicks } from "./binsLogic";

export default function BinsPractice({ practise, manifest, fill, setCoach, onComplete, onBack, firmName, learnerName, tool }: PracticeProps<BinsPractise>) {
  const list = practise.requests;
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<BinPicks>({});
  const r = list[Math.min(i, list.length - 1)];
  const picked = picks[r.id];
  const last = i >= list.length - 1;
  /* held, so the coach effect below runs on a pick, not on every render */
  const score = useMemo(() => binsScore(practise, picks), [practise, picks]);

  /* a new request starts the coach at the top */
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [i]);

  useEffect(() => {
    const v = picked !== undefined ? binVerdict(practise, r, picked) : null;
    setCoach({
      eyebrow: `Practise · request ${i + 1} of ${list.length}`,
      title: fill(r.who),
      task: i === 0 ? fill(practise.task) : undefined,
      children: (
        <>
          <blockquote className="fbn-req">{fill(r.text)}</blockquote>
          <p className="fbn-ask">{picked === undefined ? `The request is in the box, not sent. ${fill(practise.ask ?? "What kind of request is it?")}` : "Sorted. The request stays unsent."}</p>
          <div className="cvp-opts fbn-opts" data-variant="text" role="group" aria-label={fill(practise.ask ?? "What kind of request is it?")}>
            {practise.bins.map((b) => {
              const state = picked === undefined ? "" : b.id === r.bin ? "right" : b.id === picked ? "wrong" : "";
              return (
                <button key={b.id} type="button" className="cvp-opt fbn-opt" data-state={state} disabled={picked !== undefined} onClick={() => setPicks((p) => (p[r.id] !== undefined ? p : { ...p, [r.id]: b.id }))}>
                  <b>{fill(b.label)}</b>
                  <small>{fill(b.hint)}</small>
                </button>
              );
            })}
          </div>
          <ol className="fbn-strip" aria-label={`${score.sorted} of ${score.total} sorted, ${score.right} right`}>
            {list.map((q, k) => (
              <li key={q.id} data-state={binDot(practise, picks, k)} data-now={k === i ? "true" : undefined}>
                <span className="fbn-sr">{`Request ${k + 1}: ${binDot(practise, picks, k) === "todo" ? "not sorted" : binDot(practise, picks, k) === "ok" ? "right" : "wrong"}`}</span>
              </li>
            ))}
          </ol>
          {last && picked !== undefined && (
            <p className="fbn-sum">
              {`${score.right} of ${score.total} in the right place.`}
              {score.trapsMissed.length > 0 ? ` ${score.trapsMissed.length === 1 ? "One looked" : `${score.trapsMissed.length} looked`} like something else: ${score.trapsMissed.map((x) => fill(x.who).toLowerCase()).join(", ")}.` : " Every lookalike caught."}
            </p>
          )}
        </>
      ),
      verdict: v ? { tone: v.tone, title: fill(v.title), body: <p className="cvp-fb-p">{fill(v.body)}</p> } : null,
      hint: picked === undefined ? "One pick. You see why straight away." : undefined,
      back: i > 0 ? () => setI(i - 1) : onBack,
      next: {
        label: binsNextLabel(i, list.length, practise.done ?? "Run one of them"),
        disabled: picked === undefined,
        onClick: () => (last ? onComplete({}) : setI(i + 1)),
      },
    });
  }, [i, r, picked, last, list, practise, score, picks, fill, setCoach, onComplete, onBack]);

  const meta = TOOLS[tool];
  return (
    <div className="fbn" data-screen="bins" data-item={i} data-picked={picked === undefined ? "0" : "1"}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
        <ToolApp key={r.id} tool={tool} tier={practise.tier ?? "enterprise"} tierDetail firmName={firmName} learnerName={learnerName} recents={manifest.sim?.recents} messages={[]} draft={fill(r.text)} onDraftChange={() => undefined} onSend={() => undefined} canSend={false} />
      </BrowserFrame>
    </div>
  );
}
