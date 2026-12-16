"use client";

/* AI Fluent library, the `checkRun` practice (modules 104 and 320): the AI
 * has already answered, and the answer looks finished. The learner runs
 * the module's checks one at a time against the files the answer came
 * from: find something in a file (every line of that file can be picked,
 * so the right one is never given away), or choose what to do or say.
 * Each check is marked at once with why; the next check appears only after
 * Continue, so feedback for one check never sits beside another. The last
 * screen lists every check.
 *
 * The answer and the files are drawn plainly inside the learner's tool
 * tab, with the tool's real logo: they are practice copies, never a copy
 * of any one vendor's screen. Keyboard: the file tabs are a tab list, and
 * every pickable line is a button. onComplete({}) scores nothing: Prove
 * decides the module. */

import "./checkrun.css";
import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import { practisesOf, resolveTrack, type CheckRunDoc, type CheckRunLine, type CheckRunPlan, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { current, followsOf, lineKey, pickState, reduceCheck, START_CHECK, stepDone, stepVerdict, summaryOf, type CheckAction, type CheckState, type Verdict } from "./logic";

export default function CheckRunPractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<CheckRunPractise>) {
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
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [s.at]);

  /* ---------- the coach ---------- */
  const v = (x: Verdict | null) => (x ? { tone: x.tone, title: fill(x.title), body: <p className="cvp-fb-p">{fill(x.body)}</p> } : null);
  let coach: PracticeCoach;
  if (s.at < 0) {
    coach = {
      eyebrow: "Practise · it says it is finished",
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
  } else if (st) {
    const done = stepDone(st, s);
    const chose = s.chose[st.id];
    const right = st.choose?.options.findIndex((o) => o.right) ?? -1;
    coach = {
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
      verdict: v(stepVerdict(st, s)),
      hint: done || !st.pick ? undefined : `Click it in ${fill(p.docs.find((d) => d.id === st.pick!.doc)?.tab ?? "the file")}.`,
      back: onBack,
      next: { label: s.at === p.steps.length - 1 ? "See how you did" : "Continue", disabled: !done, onClick: () => dispatch({ t: "next" }) },
    };
  } else {
    const checks = summaryOf(p, s);
    const ok = checks.filter((c) => c.tone === "ok").length;
    coach = {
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
  const doc = p.docs.find((d) => d.id === tab) ?? p.docs[0];
  const target = st?.pick && !stepDone(st, s) ? st.pick.doc : null;
  const picks = st ? (s.picks[st.id] ?? []) : [];
  const ps = st ? pickState(st, picks) : null;
  /* lines marked: this check's picks, and the right one once it is over */
  const marks: Record<string, string> = {};
  if (st?.pick) {
    for (const k of picks) marks[k] = st.pick.right.includes(k) ? "right" : "wrong";
    if (ps?.done && !ps.right) for (const k of st.pick.right) marks[k] = "mark";
  }
  const pick = (k: string) => dispatch({ t: "pick", key: k });
  const follows = followsOf(p, s);
  /* a follow-up and its reply come into view as they arrive */
  const followCount = follows.length;
  useEffect(() => {
    if (followCount) document.querySelector(".fck-follow:last-child")?.scrollIntoView({ block: "start" });
  }, [followCount, tab]);
  const initials = learnerName.slice(0, 1).toUpperCase();

  return (
    <div className="fck" data-at={s.at} data-done={st && stepDone(st, s) ? "1" : "0"}>
      <BrowserFrame tabs={[{ id: "tool", title: meta.tabTitle, icon: meta.logo, url: meta.url }]} active="tool" initials={initials}>
        <div className="fck-app">
          <header className="fck-top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={meta.logo} alt="" className="fck-logo" />
            <div className="fck-top-t">
              <b>{fill(p.title)}</b>
              <small>{meta.name} · practice copy</small>
            </div>
          </header>
          <div className="fck-tabs" role="tablist" aria-label="The answer and its files">
            {p.docs.map((d) => (
              <button
                key={d.id}
                type="button"
                role="tab"
                id={`fck-tab-${d.id}`}
                aria-selected={d.id === doc.id}
                aria-controls="fck-panel"
                className="fck-tab"
                data-kind={d.kind}
                data-target={d.id === target ? "1" : undefined}
                onClick={() => setTab(d.id)}
              >
                {fill(d.tab)}
              </button>
            ))}
          </div>
          <div className="fck-panel" id="fck-panel" role="tabpanel" aria-labelledby={`fck-tab-${doc.id}`}>
            {doc.kind === "reply" ? (
              <div className="fck-chat">
                <p className="fck-you">{fill(p.prompt)}</p>
                <div className="fck-ai">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={meta.logo} alt={meta.name} className="fck-ai-logo" />
                  <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
                </div>
                {follows.map((f) => (
                  <div key={f.id} className="fck-follow">
                    <p className="fck-you">{fill(f.you)}</p>
                    <div className="fck-ai">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={meta.logo} alt={meta.name} className="fck-ai-logo" />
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
              <div className="fck-doc" data-kind={doc.kind}>
                <h3 className="fck-doc-h">
                  {fill(doc.title)}
                  {doc.meta && <small>{fill(doc.meta)}</small>}
                </h3>
                {doc.plan && <Plan plan={doc.plan} fill={fill} />}
                <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
              </div>
            )}
          </div>
        </div>
      </BrowserFrame>
    </div>
  );
}

/* A file's lines, table, closing lines and tags. On the file the current
 * check is about, every one of them is a button. */
export function DocBody({ d, fill, live, marks, onPick }: { d: CheckRunDoc; fill: (x: string) => string; live: boolean; marks: Record<string, string>; onPick: (k: string) => void }) {
  const line = (l: CheckRunLine, k: string) => {
    const cls = `fck-l${l.h ? " fck-lh" : ""}${l.quiet ? " fck-lq" : ""}`;
    return live ? (
      <button type="button" className={`${cls} fck-pick`} data-state={marks[k] ?? ""} disabled={!!marks[k]} onClick={() => onPick(k)}>
        {fill(l.text)}
      </button>
    ) : (
      <p className={cls} data-state={marks[k] ?? ""}>
        {fill(l.text)}
      </p>
    );
  };
  return (
    <div className="fck-body">
      {(d.lines ?? []).map((l, i) => {
        const k = lineKey("l", i, l.key);
        return <div key={k}>{line(l, k)}</div>;
      })}
      {d.table && (
        <div className="fck-sheet">
          <table>
            <thead>
              <tr>
                {d.table.columns.map((c) => (
                  <th key={c} scope="col">
                    {fill(c)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {d.table.rows.map((r, i) => {
                const k = lineKey("r", i, r.key);
                const cells = r.cells.map((c) => fill(c));
                return (
                  <tr key={k} data-state={marks[k] ?? ""}>
                    {cells.map((c, j) => (
                      <td key={j}>
                        {j === 0 && live ? (
                          <button type="button" className="fck-rowpick" disabled={!!marks[k]} onClick={() => onPick(k)} aria-label={cells.join(", ")}>
                            {c}
                          </button>
                        ) : (
                          c
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(d.tail ?? []).map((l, i) => {
        const k = lineKey("t", i, l.key);
        return <div key={k}>{line(l, k)}</div>;
      })}
      {d.chips && (
        <div className="fck-chips">
          <p className="fck-chips-h">{fill(d.chips.label)}</p>
          <ul>
            {d.chips.items.map((c) => (
              <li key={c.key}>
                {live ? (
                  <button type="button" className="fck-chip" data-state={marks[c.key] ?? ""} disabled={!!marks[c.key]} onClick={() => onPick(c.key)}>
                    {fill(c.text)}
                  </button>
                ) : (
                  <span className="fck-chip" data-state={marks[c.key] ?? ""}>
                    {fill(c.text)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* A plain floor plan: rooms, door tags and figured dimensions, drawn from
 * the manifest. Read by its text alternative; the tags and notes beside it
 * are the parts a learner picks. */
function Plan({ plan, fill }: { plan: CheckRunPlan; fill: (x: string) => string }) {
  return (
    <figure className="fck-plan-fig">
      <svg viewBox={`0 0 ${plan.w} ${plan.h}`} role="img" aria-label={fill(plan.alt)}>
        {plan.rooms.map((r, i) => (
          <g key={i}>
            <rect x={r.x} y={r.y} width={r.w} height={r.h} className="fck-room" />
            {r.label && (
              <text x={r.x + r.w / 2} y={r.y + r.h / 2} className="fck-room-t">
                {fill(r.label)}
              </text>
            )}
          </g>
        ))}
        {plan.dims.map((d, i) => (
          <g key={i} className="fck-dim">
            <line x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} />
            <line x1={d.x1 - 3} y1={d.y1 - 3} x2={d.x1 + 3} y2={d.y1 + 3} />
            <line x1={d.x2 - 3} y1={d.y2 - 3} x2={d.x2 + 3} y2={d.y2 + 3} />
            <text x={(d.x1 + d.x2) / 2 + (d.x1 === d.x2 ? 4 : 0)} y={(d.y1 + d.y2) / 2 - (d.y1 === d.y2 ? 3 : 0)}>
              {fill(d.text)}
            </text>
          </g>
        ))}
        {plan.doors.map((d) => (
          <g key={d.tag} className="fck-door">
            <circle cx={d.x} cy={d.y} r={7} />
            <text x={d.x} y={d.y}>
              {d.tag.replace(/^D/, "")}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  );
}

