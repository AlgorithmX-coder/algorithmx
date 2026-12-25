"use client";

/* AI Cleared Module 3, "Get the answer without the data": the `reframe`
 * practice on the v2 player. One everyday request at a time, in the
 * learner's own tool at full size in Edge, on the account the request
 * names (a work account or a personal one). The coach says which, because
 * the account decides what may go in.
 *
 * The prompt the reflex would send waits in the composer, company data and
 * all, with any file attached; nothing is sent. The request, the three
 * ways of asking and the verdict are in the coach. Once a way is picked,
 * the clean prompt goes into the tool and the tool answers it, whichever
 * was picked, so every request ends with the result in hand. The replies
 * are the manifest's, scripted: nothing calls a grader. Practising scores
 * nothing; `onComplete({})` is the last request's "Continue to Prove". */

import "./reframe.css";
import { useEffect, useMemo, useState } from "react";
import type { ReframePractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { coachToTop } from "@/app/corporate-v2/player/practice/coachTop";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolMessage } from "@/app/corporate-v2/tools";
import { accountLine, factsIn, letterOf, nextLabel, OPTION_LETTERS, optionOrders, optionState, pickQuestion, reframeTitle, reframeTone } from "./logic";

/* How long the tool "thinks" before the reply lands. */
const THINK_MS = 900;

export default function ReframePractice({ practise, manifest, track, fill, setCoach, onComplete, onBack, firmName, learnerName, tool }: PracticeProps<ReframePractise>) {
  const list = practise.requests;
  /* each learner's own order of the ways of asking, the same every visit */
  const orders = useMemo(() => optionOrders(list, `${learnerName}|m${manifest.n}|${track}`), [list, learnerName, manifest.n, track]);
  const [i, setI] = useState(0);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [answered, setAnswered] = useState<Record<number, boolean>>({});
  const r = list[Math.min(i, list.length - 1)];
  const order = orders[Math.min(i, list.length - 1)];
  const picked = picks[i] ?? null;
  const last = i >= list.length - 1;

  /* the reply lands a moment after the clean prompt goes in */
  useEffect(() => {
    if (picked === null || answered[i]) return;
    const id = window.setTimeout(() => setAnswered((a) => ({ ...a, [i]: true })), THINK_MS);
    return () => window.clearTimeout(id);
  }, [picked, answered, i]);

  /* a new request starts the coach at the top, after its new words are in */
  useEffect(() => {
    coachToTop();
  }, [i]);

  useEffect(() => {
    const right = r.options[r.answer];
    const mine = picked !== null ? r.options[picked] : null;
    const ok = picked === r.answer;
    const kept = factsIn(fill(r.reflex), r.facts);
    setCoach({
      eyebrow: `Practise · request ${i + 1} of ${list.length}`,
      title: fill(r.title),
      task: i === 0 ? fill(practise.task) : undefined,
      children: (
        <>
          <p className="cc3-ask">{fill(r.ask)}</p>
          <p className="cc3-account" data-account={r.tier === "enterprise" ? "work" : "personal"}>{fill(accountLine(r))}</p>
          {picked === null ? (
            <p className="cc3-q">{pickQuestion(r)}</p>
          ) : (
            <p className="cvp-coach-note">The better way to ask is in the tool now, with its answer.</p>
          )}
          <div className="cvp-opts cc3-opts" data-variant="text" role="group" aria-label="How would you ask?">
            {order.map((k, at) => ({ o: r.options[k], k, at })).map(({ o, k, at }) => (
              <button
                key={k}
                type="button"
                className="cvp-opt cc3-opt"
                data-state={optionState(k, picked, r.answer)}
                disabled={picked !== null}
                onClick={() => setPicks((p) => (p[i] !== undefined ? p : { ...p, [i]: k }))}
              >
                <span className="cc3-letter" aria-hidden="true">{OPTION_LETTERS[at]}</span>
                <span className="cc3-prompt">{fill(o.prompt)}</span>
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className="cc3-then">
              <b>Then you</b>
              <p>{fill(r.finish)}</p>
            </div>
          )}
        </>
      ),
      verdict:
        picked !== null && mine
          ? {
              tone: reframeTone(r, picked),
              title: fill(reframeTitle(r, picked)),
              body: (
                <>
                  <p className="cvp-fb-p">{fill(mine.why)}</p>
                  {ok && kept.length > 0 && <p className="cvp-fb-p cc3-kept">Stayed out of the prompt: {kept.join(", ")}.</p>}
                  {!ok && <p className="cvp-fb-p cc3-kept">The better way, {letterOf(order, r.answer)}, is now in {fill("{{tool}}")}: {fill(right.why)}</p>}
                </>
              ),
            }
          : null,
      hint: "One pick. The tool answers the clean prompt straight away.",
      back: i > 0 ? () => setI(i - 1) : onBack,
      next: {
        label: nextLabel(i, list.length),
        disabled: picked === null,
        onClick: () => (last ? onComplete({}) : setI(i + 1)),
      },
    });
  }, [i, r, order, picked, last, list.length, practise.task, fill, setCoach, onComplete, onBack]);

  return (
    <div className="cc3" data-screen="reframe" data-item={i} data-picked={picked === null ? "0" : "1"}>
      <RequestWindow key={i} tool={tool} req={r} picked={picked} answered={!!answered[i]} fill={fill} firmName={firmName} learnerName={learnerName} />
    </div>
  );
}

function RequestWindow({
  tool,
  req,
  picked,
  answered,
  fill,
  firmName,
  learnerName,
}: {
  tool: PracticeProps["tool"];
  req: ReframePractise["requests"][number];
  picked: number | null;
  answered: boolean;
  fill: (s: string) => string;
  firmName: string;
  learnerName: string;
}) {
  const [draft, setDraft] = useState(() => fill(req.reflex));
  const sent = picked !== null;
  const messages = useMemo<ToolMessage[]>(() => {
    if (!sent) return [];
    return [
      { id: "cc3-u", role: "user", text: fill(req.options[req.answer].prompt) },
      answered ? { id: "cc3-a", role: "assistant", text: fill(req.reply) } : { id: "cc3-a", role: "assistant", text: "", pending: true },
    ];
  }, [sent, answered, req, fill]);
  const meta = TOOLS[tool];
  return (
    <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
      <ToolApp
        tool={tool}
        tier={req.tier}
        tierDetail
        firmName={firmName}
        learnerName={learnerName}
        messages={messages}
        draft={sent ? "" : draft}
        onDraftChange={setDraft}
        onSend={() => undefined}
        canSend={false}
        attachment={sent ? undefined : req.file}
      />
    </BrowserFrame>
  );
}
