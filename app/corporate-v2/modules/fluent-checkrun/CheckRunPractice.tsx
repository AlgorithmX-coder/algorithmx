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
import { Photo } from "./Photo";
import { revealStepHead } from "./stepHead";
import { SeeNewReply } from "./SeeNewReply";
import { NEW_REPLY } from "./seeNew";
import { DIM, dimLabelAt, doorPaths, TAG, tagAt, wallOf, wallPieces, windowRect } from "./plan";
import { BRIEF_EYEBROW, current, followScrollTop, followsOf, lineKey, pickState, reduceCheck, START_CHECK, stepDone, stepVerdict, summaryOf, type CheckAction, type CheckState, type Verdict } from "./logic";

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

  /* ---------- the coach ---------- */
  /* after a follow-up, the verdict offers the way up to the new reply on a phone (SeeNewReply.tsx) */
  const v = (x: Verdict | null, newReply = false) =>
    x
      ? {
          tone: x.tone,
          title: fill(x.title),
          body: (
            <>
              <p className="cvp-fb-p">{fill(x.body)}</p>
              {newReply && <SeeNewReply selector={NEW_REPLY.browser} />}
            </>
          ),
        }
      : null;
  let coach: PracticeCoach;
  if (s.at < 0) {
    coach = {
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
      verdict: v(stepVerdict(st, s), !!st.follow && done),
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
  /* a follow-up and its reply come into view as they arrive, inside the
   * answer's own box only: on a phone the page stays with the verdict, which
   * offers "See the new reply" (SeeNewReply.tsx) */
  const followCount = follows.length;
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    const last = followCount ? panel?.querySelector<HTMLElement>(".fck-follow:last-child") : null;
    if (!panel || !last) return;
    panel.scrollTo({ top: followScrollTop(panel.getBoundingClientRect().top, panel.scrollTop, last.getBoundingClientRect().top) });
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
          <div ref={panelRef} className="fck-panel" id="fck-panel" role="tabpanel" aria-labelledby={`fck-tab-${doc.id}`}>
            {doc.kind === "reply" ? (
              <div className="fck-chat">
                <p className="fck-you">{fill(p.prompt)}</p>
                <div className="fck-ai">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={meta.logo} alt={meta.name} className="fck-ai-logo" />
                  <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
                </div>
                {follows.map((f) => (
                  <div key={f.id} className="fck-follow" tabIndex={-1}>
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
                {/* a drawing's notes and tag list come first, so what a check
                    asks for is in reach without scrolling past the sheet */}
                <DocBody d={doc} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />
                {doc.plan && <Plan plan={doc.plan} fill={fill} live={doc.id === target} marks={marks} onPick={pick} />}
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
  /* each cell carries its column name, so a narrow sheet can stack a row as
     label and value (checkrun.css) */
  const labels = d.table?.columns.map((c) => fill(c)) ?? [];
  return (
    <div className="fck-body" data-kind={d.kind}>
      {d.photo && <Photo photo={d.photo} fill={fill} live={live} marks={marks} onPick={onPick} />}
      {d.lines && (
        <div className="fck-lines">
          {d.lines.map((l, i) => {
            const k = lineKey("l", i, l.key);
            return <div key={k}>{line(l, k)}</div>;
          })}
        </div>
      )}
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
                /* a click anywhere on a live row picks it, as the task says
                   "click the row"; the button in the first cell is the same
                   pick for keyboard and screen reader users, and stops its
                   click there so one tap counts once */
                const pickable = live && !marks[k];
                return (
                  <tr key={k} data-state={marks[k] ?? ""} data-live={pickable ? "1" : undefined} onClick={pickable ? () => onPick(k) : undefined}>
                    {cells.map((c, j) => (
                      <td key={j} data-label={labels[j] ?? ""}>
                        {j === 0 && live ? (
                          <button
                            type="button"
                            className="fck-rowpick"
                            disabled={!!marks[k]}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPick(k);
                            }}
                            aria-label={cells.join(", ")}
                          >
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

/* The sheet: a general arrangement plan drawn from the manifest, with walls
 * cut for real openings, door swings, windows, grids, figured dimensions, a
 * north point and a title block. It reads by its text alternative. On the
 * file a check is about, a tag on the drawing can be clicked as well as its
 * button in the tag list below; the list is the keyboard route. "Open
 * larger" draws the sheet wider inside its own scrolling box, so a phone
 * can pan across it while the page itself never scrolls sideways. */
function Plan({ plan, fill, live, marks, onPick }: { plan: CheckRunPlan; fill: (x: string) => string; live: boolean; marks: Record<string, string>; onPick: (k: string) => void }) {
  const [zoom, setZoom] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; l: number; t: number; moved: boolean } | null>(null);
  const moved = useRef(false);
  const openings = [...plan.doors, ...plan.windows];
  const pieces = plan.walls.map((w) => ({ ext: !!w.ext, rects: wallPieces(w, openings) }));
  const tOf = (o: { x: number; y: number; wall: "h" | "v"; width: number }) => wallOf(plan.walls, o)?.t ?? 100;
  const tb = plan.titleBlock;
  const tbH = plan.y + plan.h - 400 - tb.y;
  /* a row with a label takes a label line and a value line; a row without
   * one continues the value above */
  const rowY: number[] = [];
  let ry = tb.y + 2200;
  for (const r of tb.rows) {
    if (r.label) ry += rowY.length ? 1250 : 0;
    else ry += 560;
    rowY.push(ry);
  }
  const revTop = ry + 1750;
  const n = plan.north;

  /* a mouse can drag the larger sheet about; touch scrolls it natively */
  const down = (e: React.PointerEvent) => {
    moved.current = false;
    if (!zoom || e.pointerType !== "mouse" || e.button !== 0 || !box.current) return;
    drag.current = { x: e.clientX, y: e.clientY, l: box.current.scrollLeft, t: box.current.scrollTop, moved: false };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !box.current) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
    d.moved = moved.current = true;
    box.current.scrollLeft = d.l - dx;
    box.current.scrollTop = d.t - dy;
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <figure className="fck-ga" data-zoom={zoom ? "1" : "0"}>
      <div className="fck-ga-bar">
        <button type="button" className="fck-ga-zoom" aria-pressed={zoom} onClick={() => setZoom((z) => !z)}>
          {zoom ? "Fit to width" : "Open larger"}
        </button>
        {zoom && <span className="fck-ga-tip">Drag or scroll to move around the sheet.</span>}
      </div>
      <div
        className="fck-ga-box"
        ref={box}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerLeave={up}
        onClickCapture={(e) => {
          if (moved.current) {
            e.stopPropagation();
            moved.current = false;
          }
        }}
      >
        <svg viewBox={`${plan.x} ${plan.y} ${plan.w} ${plan.h}`} role="img" aria-label={fill(plan.alt)}>
          <rect x={plan.x + 200} y={plan.y + 200} width={plan.w - 400} height={plan.h - 400} className="fck-ga-border" />

          {/* grids, under everything */}
          {plan.grids.map((g) => {
            const [x1, y1, x2, y2] = g.axis === "x" ? [g.at, g.from + 450, g.at, g.to] : [g.from + 450, g.at, g.to, g.at];
            const [bx, by] = g.axis === "x" ? [g.at, g.from] : [g.from, g.at];
            return (
              <g key={g.label} className="fck-ga-grid">
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <circle cx={bx} cy={by} r={450} />
                <text x={bx} y={by} fontSize={460}>
                  {g.label}
                </text>
              </g>
            );
          })}

          {/* walls: every outline first, then every fill over them, so the
              walls join with no lines across the joints */}
          {pieces.map((p, i) => p.rects.map((r, j) => <rect key={`o${i}-${j}`} x={r.x} y={r.y} width={r.w} height={r.h} className="fck-ga-wo" />))}
          {[...pieces.filter((p) => !p.ext), ...pieces.filter((p) => p.ext)].map((p, i) =>
            p.rects.map((r, j) => <rect key={`f${i}-${j}`} x={r.x} y={r.y} width={r.w} height={r.h} className={p.ext ? "fck-ga-we" : "fck-ga-wi"} />),
          )}

          {plan.windows.map((o, i) => {
            const r = windowRect(o, tOf(o));
            return (
              <g key={i} className="fck-ga-win">
                <rect x={r.x} y={r.y} width={r.w} height={r.h} />
                {o.wall === "h" ? <line x1={r.x} y1={o.y} x2={r.x + r.w} y2={o.y} /> : <line x1={o.x} y1={r.y} x2={o.x} y2={r.y + r.h} />}
              </g>
            );
          })}

          {plan.doors.map((d) => (
            <g key={d.tag} className="fck-ga-door">
              {doorPaths(d, tOf(d)).map((p, i) => (
                <path key={i} d={p} />
              ))}
            </g>
          ))}

          {plan.rooms.map((r) => {
            /* a label over two lines stays centred on its point */
            const rows = fill(r.label).split("\n");
            const size = r.size ?? 560;
            return (
              <text key={r.label} x={r.x} y={r.y} className="fck-ga-room" fontSize={size}>
                {rows.map((row, i) => (
                  <tspan key={i} x={r.x} dy={i === 0 ? -((rows.length - 1) * size * 1.15) / 2 : size * 1.15}>
                    {row}
                  </tspan>
                ))}
              </text>
            );
          })}

          {plan.dims.map((d, i) => {
            const at = dimLabelAt(d);
            const tick = (x: number, y: number) => <line x1={x - 220} y1={y + 220} x2={x + 220} y2={y - 220} />;
            return (
              <g key={i} className="fck-ga-dim">
                <line x1={d.x1} y1={d.y1} x2={d.x2} y2={d.y2} />
                {tick(d.x1, d.y1)}
                {tick(d.x2, d.y2)}
                <text x={at.x} y={at.y} fontSize={DIM.size} transform={at.upright ? `rotate(-90 ${at.x} ${at.y})` : undefined}>
                  {fill(d.text)}
                </text>
              </g>
            );
          })}

          {plan.doors.map((d) => {
            const c = tagAt(d, tOf(d));
            const state = marks[d.tag] ?? "";
            const pickable = live && !state;
            return (
              <g key={d.tag} className="fck-ga-tag" data-state={state} data-live={pickable ? "1" : undefined} onClick={pickable ? () => onPick(d.tag) : undefined}>
                <rect x={c.x - TAG.w / 2} y={c.y - TAG.h / 2} width={TAG.w} height={TAG.h} rx={110} />
                <text x={c.x} y={c.y} fontSize={420}>
                  {d.tag}
                </text>
              </g>
            );
          })}

          <g className="fck-ga-north">
            <circle cx={n.x} cy={n.y} r={620} />
            <path d={`M${n.x} ${n.y - 560}L${n.x + 300} ${n.y + 380}L${n.x} ${n.y + 200}L${n.x - 300} ${n.y + 380}Z`} />
            <text x={n.x + 950} y={n.y} fontSize={520}>
              N
            </text>
          </g>

          <g className="fck-ga-tb">
            <rect x={tb.x} y={tb.y} width={tb.w} height={tbH} />
            <text x={tb.x + 400} y={tb.y + 900} fontSize={520} className="fck-ga-tb-firm">
              {fill(tb.firm)}
            </text>
            <line x1={tb.x} y1={tb.y + 1600} x2={tb.x + tb.w} y2={tb.y + 1600} />
            {tb.rows.map((r, i) => {
              const y = rowY[i];
              return (
                <g key={i}>
                  {r.label && (
                    <text x={tb.x + 400} y={y} fontSize={320} className="fck-ga-tb-l">
                      {fill(r.label)}
                    </text>
                  )}
                  <text x={tb.x + 400} y={y + 560} fontSize={r.label === "Sheet" || r.label === "Revision" ? 560 : 440} className="fck-ga-tb-v">
                    {fill(r.value)}
                  </text>
                </g>
              );
            })}
            <line x1={tb.x} y1={revTop - 600} x2={tb.x + tb.w} y2={revTop - 600} />
            <text x={tb.x + 400} y={revTop} fontSize={320} className="fck-ga-tb-l">
              Revisions
            </text>
            {tb.revisions.map((r, i) => (
              <text key={i} x={tb.x + 400} y={revTop + 650 + i * 620} fontSize={360} className="fck-ga-tb-v">
                {r.map((c) => fill(c)).join("   ")}
              </text>
            ))}
          </g>
        </svg>
      </div>
    </figure>
  );
}
