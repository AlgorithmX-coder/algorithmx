"use client";

import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import "./extension.css";
import StuckHelp from "./StuckHelp";
import AskTutor from "./AskTutor";
import { KindChip } from "./stageKinds";
import { extensionStage, extensionTeaching } from "./askTutorContext";
import { fetchProgressWithRetry, importLegacyDone } from "./legacyDone";
import { proDoneSync } from "./topicDoneSync";
import { moduleTopicIds, PRO_MODULE_COUNT } from "./proCourse";
import { unitForModuleN } from "./proSave";
import { savedTopicHref } from "./savedTopics";
import { downloadOnePagerPdf } from "./extensionPdf";
import { useResumePoint } from "@/app/lib/useResumePoint";
import { resumeAt, returnTarget } from "../extensions/marking";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import { extensionFor, moduleHref } from "../extensions";
import { layersNeeded, topRisks } from "../extensions/marking";
import type { ControlKind, ExtensionManifest, ExtensionTask } from "../extensions/types";
import type { OnePager } from "../extensions/marking";

type Of<K extends ExtensionTask["kind"]> = Extract<ExtensionTask, { kind: K }>;
type RateTask = Of<"rate">;
type RegisterTask = Of<"register">;
type TreatTask = Of<"treat">;
type ChainTask = Of<"chain">;
type WriteTask = Of<"write">;
type ClassifyTask = Of<"classify">;
import {
  buildOnePager,
  emptyAnswer,
  emptyExtensionSave,
  extensionResumeLabel,
  isExtensionFinished,
  pickReflection,
  reflectionResult,
  tasksDone,
  levelFor,
  markChain,
  markClassify,
  markRate,
  markRegister,
  markTreat,
  markWrite,
  parseExtensionSave,
  riskSentence,
  type ChainAnswer,
  type ClassifyAnswer,
  type ExtensionSave,
  type RateAnswer,
  type RegisterAnswer,
  type TreatAnswer,
  type WriteAnswer,
} from "../extensions/marking";
import { chainWords, classifyLine, countWord, endSentence, notYetLine, rateLine, rateWords, registerLine, registerWords, writeIssueLine, writeNote } from "../extensions/marking";

/* A Cyber Pro module Extension: the brief, the site notes beside the tasks,
 * five tasks opened in order (each checked by extensions/marking.ts, each
 * with the "Stuck?" help and "Ask the tutor"), then the one-pager built from
 * the learner's own answers, which they can download as a PDF or print.
 *
 * It opens once its module is finished (the same finished topics the module
 * page reads: the account, plus any still on their way to it) and never
 * blocks the next module. The place is saved to the account as they go
 * (ResumePoint course "pro", unit "module-NN-ext") and kept after finishing,
 * so the one-pager can be opened again. Finishing is recorded through
 * /api/pro/extension, never as a topic: readiness and the certificate do not
 * move. Styles: extension.css, prefix pxt. */

const ArrowR = ({ s = 16 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
const ArrowL = ({ s = 13 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>;
const Tick = ({ s = 14 }: { s?: number }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>;

const KIND_WORD: Record<ControlKind, string> = { preventive: "Preventive", detective: "Detective", corrective: "Corrective" };
const KINDS: ControlKind[] = ["preventive", "detective", "corrective"];

function band(x: number, y: number): "low" | "mid" | "high" {
  const { score } = levelFor({ x, y });
  return score >= 6 ? "high" : score >= 3 ? "mid" : "low";
}

/* ---------- task bodies ---------- */

function RateBody({ task, ans, set, locked, checked }: { task: RateTask; ans: RateAnswer; set: (a: RateAnswer) => void; locked: boolean; checked: boolean }) {
  const res = checked ? markRate(task, ans) : null;
  const w = rateWords(task);
  return (
    <div className="pxt-lab" data-locked={locked ? "" : undefined}>
      <p className="pxt-lk">{w.label}</p>
      <table className="pxt-rate" style={task.cols.length === 3 ? undefined : ({ "--pxt-rate-cols": task.cols.length } as CSSProperties)}>
        <thead>
          <tr>
            <th scope="col">{w.rowHead}</th>
            {task.cols.map((c) => <th key={c.id} scope="col"><span className="pxt-colfull">{c.label}</span><span className="pxt-colshort" aria-hidden="true">{c.short}</span></th>)}
          </tr>
        </thead>
        <tbody>
          {task.rows.map((r) => {
            const row = res?.rows[r.id];
            const line = res ? rateLine(task, res, ans, r.id) : null;
            return (
              <Fragment key={r.id}>
                <tr className="pxt-rate-row" data-fb={row ? "" : undefined}>
                  <th scope="row" style={{ textAlign: "left", textTransform: "none", letterSpacing: 0, fontFamily: "inherit" }}>
                    <span className="pxt-rate-name">{r.label}</span>
                    {r.detail && <span className="pxt-rate-detail">{r.detail}</span>}
                  </th>
                  {task.cols.map((c) => {
                    const v = ans[r.id]?.[c.id] ?? null;
                    /* A task with its own words leaves a blank cell unmarked: blank is not wrong. */
                    const cellMark = row ? (task.words && v === null ? undefined : row.cells[c.id]) : undefined;
                    return (
                      <td key={c.id}>
                        <span className="pxt-rate-cl" aria-hidden="true">{c.label}</span>
                        <div className="pxt-seg" role="group" aria-label={`${r.label}: ${c.label}`} data-mark={cellMark}>
                          {task.scale.map((s, si) => (
                            <button key={s} type="button" disabled={locked} aria-pressed={v === si} aria-label={s} title={s}
                              onClick={() => set({ ...ans, [r.id]: { ...ans[r.id], [c.id]: si } })}>{s[0]}</button>
                          ))}
                        </div>
                      </td>
                    );
                  })}
                </tr>
                {row && line && (
                  <tr className="pxt-rate-fbrow">
                    <td colSpan={task.cols.length + 1} style={{ textAlign: "left" }}>
                      <p className="pxt-fb" data-mark={line.mark}>
                        {line.text}
                        {line.why && <span>{r.why}</span>}
                      </p>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
      <p className="pxt-small" style={{ margin: "6px 0 0" }}>{w.note}</p>
    </div>
  );
}

function RegisterBody({ task, ans, set, locked, checked }: { task: RegisterTask; ans: RegisterAnswer; set: (a: RegisterAnswer) => void; locked: boolean; checked: boolean }) {
  const res = checked ? markRegister(task, ans) : null;
  const words = registerWords(task);
  const [picked, setPicked] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const place = (id: string, p: { x: number; y: number } | null) => { set({ ...ans, place: { ...ans.place, [id]: p } }); setPicked(null); };
  const chipText = (id: string) => {
    const it = task.items.find((i) => i.id === id)!;
    const picks = ans.picks[id];
    const composed = task.slots.every((s) => picks?.[s.id]);
    return composed ? riskSentence(task, id, picks) : `${it.lead}...`;
  };
  const chip = (id: string) => {
    const it = task.items.find((i) => i.id === id)!;
    const mark = res ? (res.items[id].place === "none" ? undefined : !res.items[id].topExact ? "off" : res.items[id].place) : undefined;
    return (
      <button key={id} type="button" className="pxt-chip" draggable={!locked} disabled={locked}
        data-picked={picked === id ? "" : undefined} data-mark={mark}
        aria-pressed={picked === id}
        aria-label={`${it.code}: ${chipText(id)}${picked === id ? " (picked up: now choose a square)" : ""}`}
        onClick={() => {
          /* With another risk picked up, a tap on a risk already in a square
             drops the picked one into that square too. */
          const at = ans.place[id];
          if (picked && picked !== id && at) { place(picked, at); return; }
          setPicked((p) => (p === id ? null : id));
        }}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", id); e.dataTransfer.effectAllowed = "move"; setPicked(id); }}
        onDragEnd={() => setOver(null)}>
        <b>{it.code}</b><span className="pxt-chip-full">{chipText(id)}</span><span className="pxt-chip-short" aria-hidden="true">{it.lead}</span>
      </button>
    );
  };
  const unplaced = task.items.filter((i) => !ans.place[i.id]).map((i) => i.id);
  const onDrop = (e: React.DragEvent, p: { x: number; y: number } | null) => {
    e.preventDefault();
    const id = e.dataTransfer.getData("text/plain") || picked;
    setOver(null);
    if (id && task.items.some((i) => i.id === id)) place(id, p);
  };

  return (
    <>
      <div className="pxt-lab" data-locked={locked ? "" : undefined}>
        <p className="pxt-lk">{words.compose}</p>
        <div className="pxt-compose">
          {task.items.map((it) => {
            const r = res?.items[it.id];
            return (
              <div key={it.id} className="pxt-risk" data-mark={r ? (r.composed ? "right" : "off") : undefined}>
                <div className="pxt-risk-h"><span className="pxt-code">{it.code}</span>{words.lead}: {it.lead}</div>
                <div className="pxt-selects">
                  {task.slots.map((s) => (
                    <label key={s.id}>
                      {s.label}
                      <select value={ans.picks[it.id]?.[s.id] ?? ""} disabled={locked} data-mark={r ? (r.slots[s.id] ? "right" : "off") : undefined}
                        onChange={(e) => set({ ...ans, picks: { ...ans.picks, [it.id]: { ...ans.picks[it.id], [s.id]: e.target.value || null } } })}>
                        <option value="">Choose...</option>
                        {s.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                {task.slots.every((s) => ans.picks[it.id]?.[s.id]) && <p className="pxt-sentence">{riskSentence(task, it.id, ans.picks[it.id])}</p>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="pxt-lab" data-locked={locked ? "" : undefined}>
        <p className="pxt-lk">Risk grid &middot; drag each risk into a square, or tap a risk then a square</p>
        <div className="pxt-rg">
          {[2, 1, 0].map((y) => (
            <Fragment key={y}>
              <span className="pxt-rg-yl">{task.grid.y[y]}{y === 2 ? " impact" : ""}</span>
              {[0, 1, 2].map((x) => {
                const key = `${x}-${y}`;
                const here = task.items.filter((i) => ans.place[i.id]?.x === x && ans.place[i.id]?.y === y).map((i) => i.id);
                return (
                  <div key={key} className="pxt-cell" data-band={band(x, y)} data-target={picked && !locked ? "" : undefined} data-over={over === key ? "" : undefined}
                    onDragOver={(e) => { if (locked) return; e.preventDefault(); setOver(key); }}
                    onDragLeave={() => setOver((o) => (o === key ? null : o))}
                    onDrop={(e) => { if (!locked) onDrop(e, { x, y }); }}>
                    <button type="button" className="pxt-drop" disabled={locked || !picked} tabIndex={picked ? 0 : -1}
                      aria-label={`Place in ${task.grid.x[x]}, ${task.grid.y[y]} impact`}
                      onClick={() => { if (picked) place(picked, { x, y }); }} />
                    {here.map(chip)}
                    {picked && !locked && here.length === 0 && <span className="pxt-drop-hint" aria-hidden="true">place here</span>}
                  </div>
                );
              })}
            </Fragment>
          ))}
          <span />
          {task.grid.x.map((l) => <span key={l} className="pxt-rg-xl">{l}</span>)}
        </div>
        <div className="pxt-axis">{task.grid.xAxis} &rarr;</div>
        <div className="pxt-tray" aria-label="Risks not yet on the grid"
          onDragOver={(e) => { if (!locked) e.preventDefault(); }}
          onDrop={(e) => { if (!locked) onDrop(e, null); }}>
          {unplaced.map(chip)}
          {unplaced.length === 0 && !locked && (
            picked
              ? <button type="button" className="pxt-link" style={{ marginTop: 0 }} onClick={() => place(picked, null)}>Take it off the grid</button>
              : <span className="pxt-tray-empty">All {countWord(task.items.length).toLowerCase()} are on the grid. Tap one to move it.</span>
          )}
        </div>
      </div>

      {res && (
        <div className="pxt-lab">
          <p className="pxt-lk">Your register, checked</p>
          {task.items.map((it) => {
            const line = registerLine(task, res, it.id);
            return (
              <p key={it.id} className="pxt-fb" data-mark={line.mark}>
                <b className="pxt-code" style={{ marginRight: 6 }}>{it.code}</b>
                {line.text}
                {line.why && <span>{it.why}</span>}
              </p>
            );
          })}
        </div>
      )}
    </>
  );
}

function TreatBody({ task, reg, regAns, ans, set, locked, checked }: { task: TreatTask; reg: RegisterTask | null; regAns: RegisterAnswer | null; ans: TreatAnswer; set: (a: TreatAnswer) => void; locked: boolean; checked: boolean }) {
  /* "Your top two" are the learner's own, from their grid in task 2. */
  const top = topRisks(task, reg, regAns);
  const res = checked ? markTreat(task, ans, top) : null;
  const topWord = top.length === 2 ? "two" : String(top.length);
  return (
    <div className="pxt-treat">
      {task.top && top.length > 0 && (
        <p className="pxt-topline" data-top={top.join(" ")}>
          Your top {topWord} on your own grid: <b>{listOf(codesOf(reg, top))}</b>. Each needs at least {task.top.layers} layers; the others need 1. Where two risks share a level, the one that would hurt more ranks higher, then the likelier one.
        </p>
      )}
      {task.items.map((it) => {
        const a = ans[it.id] ?? { treatment: null, ticked: [], tags: {} };
        const ri = reg?.items.find((x) => x.id === it.id);
        const r = res?.items[it.id];
        const setItem = (next: Partial<typeof a>) => set({ ...ans, [it.id]: { ...a, ...next } });
        const layers = it.controls.filter((c) => a.ticked.includes(c.id) && a.tags[c.id]).length;
        const need = layersNeeded(task, it.id, top);
        const rank = top.indexOf(it.id);
        return (
          <div key={it.id} className="pxt-lab" data-locked={locked ? "" : undefined} style={{ marginTop: 0 }}>
            <div className="pxt-risk-h" style={{ marginBottom: 10 }}>
              <span className="pxt-code">{ri?.code}</span>
              <span>{reg && ri ? riskSentence(reg, ri.id, regAns?.picks[ri.id]) : it.id}</span>
              {rank >= 0 && <span className="pxt-toptag">Your top {rank + 1}</span>}
            </div>
            <div className="pxt-seg" role="group" aria-label={`Treatment for ${ri?.code ?? it.id}`} data-mark={r ? (r.treatment ? "right" : "off") : undefined}>
              {task.treatments.map((t) => (
                <button key={t.id} type="button" disabled={locked} aria-pressed={a.treatment === t.id} style={{ padding: "7px 12px" }}
                  onClick={() => setItem({ treatment: t.id })}>{t.label}</button>
              ))}
            </div>
            <ul className="pxt-controls" aria-label="Controls">
              {it.controls.map((c) => {
                const on = a.ticked.includes(c.id);
                const bad = r && (r.misfits.includes(c.id) || r.wrongTags.includes(c.id) || r.untagged.includes(c.id));
                return (
                  <li key={c.id} className="pxt-control" data-on={on ? "" : undefined} data-mark={bad ? "off" : undefined}>
                    <label>
                      <input type="checkbox" checked={on} disabled={locked}
                        onChange={(e) => {
                          const ticked = e.target.checked ? [...a.ticked, c.id] : a.ticked.filter((x) => x !== c.id);
                          const tags = { ...a.tags };
                          if (!e.target.checked) delete tags[c.id];
                          setItem({ ticked, tags });
                        }} />
                      <span>{c.label}</span>
                    </label>
                    {on && (
                      <div className="pxt-seg" role="group" aria-label={`What kind of control: ${c.label}`}>
                        {KINDS.map((k) => (
                          <button key={k} type="button" disabled={locked} aria-pressed={a.tags[c.id] === k}
                            onClick={() => setItem({ tags: { ...a.tags, [c.id]: k } })}>{KIND_WORD[k]}</button>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="pxt-layers" data-ok={layers >= need ? "" : undefined}>
              {layers} {layers === 1 ? "layer" : "layers"} chosen &middot; {rank >= 0 ? `at least ${need} needed: one of your top ${topWord}, so defence in depth` : need === 1 ? "at least 1 needed" : `at least ${need} needed: defence in depth`}
            </div>
            {r && (
              <div style={{ marginTop: 8 }}>
                {!r.treatment && a.treatment && <p className="pxt-fb" data-mark="off">{it.notes?.[a.treatment] ?? task.treatments.find((t) => t.id === a.treatment)?.note}</p>}
                {!a.treatment && <p className="pxt-fb" data-mark="off">Pick a treatment.</p>}
                {r.misfits.map((id) => <p key={id} className="pxt-fb" data-mark="off">{it.controls.find((c) => c.id === id)?.note}</p>)}
                {r.wrongTags.length > 0 && <p className="pxt-fb" data-mark="off">Check the tag on: {r.wrongTags.map((id) => it.controls.find((c) => c.id === id)?.label).join("; ")}. Does it stop the attack, spot it, or fix things afterwards?</p>}
                {r.untagged.length > 0 && <p className="pxt-fb" data-mark="off">Tag every control you ticked.</p>}
                {a.ticked.length === 0 && <p className="pxt-fb" data-mark="off">Tick at least one control.</p>}
                {!r.enough && r.misfits.length === 0 && r.wrongTags.length === 0 && r.untagged.length === 0 && a.ticked.length > 0 && <p className="pxt-fb" data-mark="off">{rank >= 0 ? `This is one of your top ${topWord} risks, so it needs at least ${need} layers: one failing control must not leave it open.` : `This risk needs at least ${need} ${need === 1 ? "layer" : "layers"}.`}</p>}
                {r.ok && <p className="pxt-fb" data-mark="right">Good. <span>{a.treatment && (it.notes?.[a.treatment] ?? task.treatments.find((t) => t.id === a.treatment)?.note)}</span></p>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ChainBody({ task, ans, set, locked, checked }: { task: ChainTask; ans: ChainAnswer; set: (a: ChainAnswer) => void; locked: boolean; checked: boolean }) {
  const res = checked ? markChain(task, ans) : null;
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= ans.order.length) return;
    const order = [...ans.order];
    [order[i], order[j]] = [order[j], order[i]];
    set({ ...ans, order });
  };
  return (
    <>
      <div className="pxt-lab" data-locked={locked ? "" : undefined}>
        <p className="pxt-lk">{chainWords(task).orderLabel}</p>
        <ol className="pxt-order">
          {ans.order.map((id, i) => {
            const s = task.steps.find((x) => x.id === id);
            return (
              <li key={id} className="pxt-step" data-mark={res ? (res.positions[i] ? "right" : "off") : undefined}>
                <span className="pxt-step-n">{i + 1}</span>
                <span className="pxt-step-t">{s?.label}</span>
                {!locked && (
                  <span className="pxt-move">
                    <button type="button" aria-label={`Move up: ${s?.label}`} disabled={i === 0} onClick={() => move(i, -1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg></button>
                    <button type="button" aria-label={`Move down: ${s?.label}`} disabled={i === ans.order.length - 1} onClick={() => move(i, 1)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg></button>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
        {res && !res.orderOk && <p className="pxt-fb" data-mark="off">Not quite: the steps marked red are in the wrong place.</p>}
      </div>
      <div className="pxt-lab" data-locked={locked ? "" : undefined}>
        <p className="pxt-q">{task.pick.question}</p>
        <div className="pxt-picks" role="group" aria-label={task.pick.question}>
          {task.pick.options.map((o) => {
            const mine = ans.pick === o.id;
            return (
              <button key={o.id} type="button" className="pxt-pick" disabled={locked} aria-pressed={mine}
                data-mark={res && mine ? (o.id === task.pick.answer ? "right" : "off") : undefined}
                onClick={() => set({ ...ans, pick: o.id })}>{o.label}</button>
            );
          })}
        </div>
        {res && ans.pick && <p className="pxt-fb" data-mark={res.pickOk ? "right" : "off"}><span>{task.pick.options.find((o) => o.id === ans.pick)?.reason}</span></p>}
        {res && !ans.pick && <p className="pxt-fb" data-mark="off">No {chainWords(task).noun} picked yet.</p>}
      </div>
    </>
  );
}

function WriteBody({ task, ans, set, passed, head, pageBelow }: { task: WriteTask; ans: WriteAnswer; set: (a: WriteAnswer) => void; passed: boolean; /** What the piece is called ("opening"). */ head: string; /** The page it opens is shown under the box. */ pageBelow: boolean }) {
  const res = markWrite(task, ans);
  return (
    <div className="pxt-lab pxt-write">
      <p style={{ fontSize: 15.5, color: "var(--body)", lineHeight: 1.6, margin: "0 0 10px" }}>{task.prompt}{pageBelow && ` Look over the page below first: your ${head} goes at the top of it.`}</p>
      <label htmlFor={`pxt-w-${task.id}`} className="sr-only">Your {head}</label>
      <textarea id={`pxt-w-${task.id}`} value={ans.text} rows={4} maxLength={1200} placeholder={task.placeholder}
        onChange={(e) => set({ ...ans, text: e.target.value })} />
      <div className="pxt-count" data-ok={res.ready ? "" : undefined}>
        {res.words} {res.words === 1 ? "word" : "words"} &middot; {!res.paragraph ? "write it as sentences, not a list" : !res.longEnough ? `at least ${task.minWords} to compare` : res.issue ? writeIssueLine(task, res.issue) : "ready to compare"}
      </div>
      {(ans.compared || passed) && (
        <>
          <div className="pxt-model">
            <div className="pxt-model-k">The model answer</div>
            <p>{task.model}</p>
          </div>
          <ul className="pxt-checks" aria-label="How yours compares">
            {task.checks.map((c) => (
              <li key={c.id} data-met={res.checks[c.id] ? "" : undefined}><i aria-hidden="true">{res.checks[c.id] ? "\u2713" : "\u2022"}</i><span>{c.label}{res.checks[c.id] ? "" : ": worth adding"}</span></li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** The one-pager as a sheet of paper: the learner's opening at the top, then
 *  what it opens. The finished page and the last task show the same one: with
 *  `draft`, an opening not yet written is an empty space in its place. */
function OnePagerSheet({ sheet, draft }: { sheet: OnePager; draft?: boolean }) {
  const section = (s: OnePager["sections"][number]) => (
    <section key={s.heading} className="pxt-sheet-t" aria-label={s.heading}>
      <h4>{s.heading}</h4>
      <ul>{s.lines.map((l) => <li key={l}>{l}</li>)}</ul>
    </section>
  );
  return (
    <div className="pxt-sheet" data-sheet={draft ? "draft" : ""} data-layout={sheet.rows.length ? undefined : "stack"}>
      <div className="pxt-sheet-top">
        <h3>{sheet.title}</h3>
        <div className="pxt-sheet-s">{sheet.subtitle}</div>
        <div className="pxt-ex" data-opening="" data-empty={draft && !sheet.opening ? "" : undefined}><b>{sheet.openingHead}</b>{sheet.opening || (draft ? `Your ${sheet.openingHead.toLowerCase()} goes here.` : "")}</div>
      </div>
      <div>
        {sheet.sections.filter((s) => s.top).map(section)}
        {sheet.rows.length > 0 && (
          <table>
            <thead><tr><th scope="col">Risk</th><th scope="col">Level</th><th scope="col">First action</th></tr></thead>
            <tbody>
              {sheet.rows.map((r) => (
                <tr key={r.code}><td>{r.risk}</td><td><span className="pxt-lvl" data-lvl={r.level}>{r.level}</span></td><td>{r.action}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {sheet.tables.map((t) => (
          <section key={t.heading} className="pxt-sheet-t" aria-label={t.heading}>
            <h4>{t.heading}</h4>
            <table>
              <thead><tr>{t.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>
                {t.rows.map((r) => (
                  <tr key={r[0]}>{r.map((c, ci) => <td key={ci} data-col={ci > 0 ? t.columns[ci] : undefined}>{c}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
        {sheet.sections.filter((s) => !s.top).map(section)}
      </div>
      <div>
        <ol>{sheet.notes.map((n) => <li key={n}>{n}</li>)}</ol>
      </div>
    </div>
  );
}

/** The longest choice, in characters, that fits a box in half the card. */
const CLASSIFY_HALF_WIDTH = 38;

function ClassifyBody({ task, ans, set, locked, checked }: { task: ClassifyTask; ans: ClassifyAnswer; set: (a: ClassifyAnswer) => void; locked: boolean; checked: boolean }) {
  const res = checked ? markClassify(task, ans) : null;
  // A choice too long to show in half the card puts the boxes one under the
  // other, so no closed box ever cuts its words off.
  const wide = task.fields.some((f) => f.options.some((o) => o.label.length > CLASSIFY_HALF_WIDTH));
  return (
    <div className="pxt-lab" data-locked={locked ? "" : undefined}>
      <p className="pxt-lk">{task.label}</p>
      <div className="pxt-compose">
        {task.items.map((it) => {
          const r = res?.items[it.id];
          const line = res ? classifyLine(task, res, ans, it.id) : null;
          return (
            <div key={it.id} className="pxt-risk pxt-cls" data-item={it.id} data-mark={line?.mark}>
              <div className="pxt-risk-h">{it.label}</div>
              {it.detail && <p className="pxt-cls-d">{it.detail}</p>}
              <div className="pxt-selects" data-fields={task.fields.length} data-wide={wide ? "" : undefined}>
                {task.fields.map((f) => (
                  <label key={f.id}>
                    {f.label}
                    {/* On a phone the closed box is too narrow for a long choice, so a face
                        under the (see-through) select shows the whole choice, wrapped. */}
                    <span className="pxt-sel" data-mark={r?.fields[f.id]}>
                      <span className="pxt-sel-face" aria-hidden="true">{f.options.find((o) => o.id === ans[it.id]?.[f.id])?.label ?? "Choose..."}</span>
                      <select value={ans[it.id]?.[f.id] ?? ""} disabled={locked} data-field={f.id} data-mark={r?.fields[f.id]}
                        onChange={(e) => set({ ...ans, [it.id]: { ...ans[it.id], [f.id]: e.target.value || null } })}>
                        <option value="">Choose...</option>
                        {f.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                      </select>
                    </span>
                  </label>
                ))}
              </div>
              {line && (line.mark === "right"
                ? <p className="pxt-fb" data-mark="right">{line.text}<span>{line.why}</span></p>
                : <p className="pxt-fb" data-mark={line.mark}>{line.parts.map((x, i) => <span key={i} data-part>{x.label && <b>{x.label}: </b>}{x.text}</span>)}</p>)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- the player ---------- */

type Gate = "loading" | "locked" | "open";

export default function ExtensionPlayer({ moduleN, doneOnAccount }: { moduleN: number; doneOnAccount: boolean }) {
  const ext = extensionFor(moduleN) as ExtensionManifest;
  const rp = useResumePoint<ExtensionSave>("pro", ext.unit);
  const [save, setSave] = useState<ExtensionSave>(emptyExtensionSave);
  const [loaded, setLoaded] = useState(false);
  const [moduleDone, setModuleDone] = useState<boolean | null>(null);
  const [recorded, setRecorded] = useState<"no" | "saving" | "yes" | "failed">(doneOnAccount ? "yes" : "no");
  /* Tasks whose Check has been pressed since they were last changed, so feedback shows. */
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  /* Once finished, a task can be opened again to look back at it. */
  const [review, setReview] = useState<number | null>(null);
  /* "Ask the tutor" open: the page makes room for it, so the site notes stay in view. */
  const [askOpen, setAskOpen] = useState(false);
  const taskRefs = useRef<Record<string, HTMLLIElement | null>>({});
  const doneRef = useRef<HTMLElement | null>(null);
  const reflectRef = useRef<HTMLElement | null>(null);

  // Is the module finished? The same finished topics as the module page: the
  // account's, plus any finished here that are still on their way to it.
  useEffect(() => {
    let live = true;
    (async () => {
      await importLegacyDone();
      const progress = await fetchProgressWithRetry();
      if (!live) return;
      const sync = proDoneSync();
      if (progress) sync.setAccount(progress.account);
      const have = new Set([...(progress?.done ?? []), ...sync.pending(unitForModuleN(moduleN))]);
      setModuleDone(moduleTopicIds(moduleN).every((id) => have.has(id)));
    })();
    return () => { live = false; };
  }, [moduleN]);

  // The saved place, once known.
  useEffect(() => {
    if (rp.status !== "ready" || loaded) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once, when the account save has arrived
    setSave(rp.point ? resumeAt(ext, parseExtensionSave(ext, rp.point.state)) : emptyExtensionSave());
    setLoaded(true);
  }, [rp.status, rp.point, loaded, ext]);

  const gate: Gate = !loaded || moduleDone === null ? "loading" : moduleDone || doneOnAccount ? "open" : "locked";

  const saveRef = useRef(save);
  useLayoutEffect(() => { saveRef.current = save; });
  const commit = useCallback((next: ExtensionSave) => {
    saveRef.current = next;
    setSave(next);
    rp.save(next, extensionResumeLabel(ext, next));
  }, [rp, ext]);

  /* All five tasks passed opens the reflection; answering all of it finishes the extension. */
  const allTasks = tasksDone(ext, save.passed);
  const refl = useMemo(() => reflectionResult(ext, save.reflection), [ext, save.reflection]);
  const finished = allTasks && refl.done;

  /* Coming back: bring the next thing to do into view (the next unfinished
     task, the reflection, or the finished one-pager), once, when the page
     first opens. A link to a place on the page (#...) is left alone. This
     runs after the save has loaded, so it follows the site's OpenAtTop. */
  const placed = useRef(false);
  useEffect(() => {
    if (gate !== "open" || placed.current) return;
    placed.current = true;
    if (window.location.hash) return;
    const target = returnTarget(ext, saveRef.current);
    if (!target) return;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = target.kind === "done" ? doneRef.current : target.kind === "reflection" ? reflectRef.current : taskRefs.current[target.id] ?? null;
      el?.scrollIntoView({ behavior: "auto", block: "start" });
    }));
  }, [gate, ext]);

  // Record the finish on the account, once, retrying a failed write.
  const posting = useRef(false);
  const record = useCallback(async () => {
    if (posting.current) return;
    posting.current = true;
    setRecorded("saving");
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetch("/api/pro/extension", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ module: moduleN }) });
        if (res.ok) { setRecorded("yes"); posting.current = false; return; }
        if (res.status === 400 || res.status === 401 || res.status === 403) break;
      } catch { /* try again */ }
      await new Promise((r) => setTimeout(r, 900 * (i + 1)));
    }
    setRecorded("failed");
    posting.current = false;
  }, [moduleN]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sends the finish to the account once all tasks are passed
    if (finished && gate === "open" && recorded === "no") void record();
  }, [finished, gate, recorded, record]);

  const answerFor = <A,>(task: ExtensionTask): A => (save.answers[task.id] as A | undefined) ?? (emptyAnswer(task) as A);
  /* A treat task's register, and the learner's own top risks from their grid there. */
  const regOf = (task: TreatTask) => (ext.tasks.find((x) => x.id === task.from && x.kind === "register") as RegisterTask | undefined) ?? null;
  const treatTop = (task: ExtensionTask): string[] => {
    if (task.kind !== "treat") return [];
    const r = regOf(task);
    return topRisks(task, r, r ? answerFor<RegisterAnswer>(r) : null);
  };
  const setAnswer = (task: ExtensionTask, a: unknown) => {
    setChecked((c) => (c[task.id] ? { ...c, [task.id]: false } : c));
    commit({ ...saveRef.current, answers: { ...saveRef.current.answers, [task.id]: a } });
  };

  const scrollTo = (el: HTMLElement | null) => {
    if (!el) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  /* For a section that appears with this change: wait for it to be drawn. */
  const scrollToSoon = (get: () => HTMLElement | null) => {
    requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(get())));
  };

  const check = (task: ExtensionTask, idx: number) => {
    const a = save.answers[task.id] ?? emptyAnswer(task);
    let ok = false;
    if (task.kind === "rate") ok = markRate(task, a as RateAnswer).ok;
    else if (task.kind === "register") ok = markRegister(task, a as RegisterAnswer).ok;
    else if (task.kind === "treat") ok = markTreat(task, a as TreatAnswer, treatTop(task)).ok;
    else if (task.kind === "chain") ok = markChain(task, a as ChainAnswer).ok;
    else if (task.kind === "classify") ok = markClassify(task, a as ClassifyAnswer).ok;
    else {
      const w = { ...(a as WriteAnswer), compared: true };
      commit({ ...saveRef.current, answers: { ...saveRef.current.answers, [task.id]: w }, passed: [...new Set([...saveRef.current.passed, task.id])] });
      setChecked((c) => ({ ...c, [task.id]: true }));
      /* The comparison stays open and in view: the learner moves on when they choose. */
      if (tasksDone(ext, saveRef.current.passed)) setReview(idx);
      return;
    }
    setChecked((c) => ({ ...c, [task.id]: true }));
    if (ok) commit({ ...saveRef.current, passed: [...new Set([...saveRef.current.passed, task.id])], open: idx });
  };

  const openTask = (idx: number) => {
    if (tasksDone(ext, saveRef.current.passed)) { setReview((r) => (r === idx ? null : idx)); return; }
    commit({ ...saveRef.current, open: idx });
    scrollTo(taskRefs.current[ext.tasks[idx].id] ?? null);
  };

  const pick = (qid: string, option: string) => {
    const now = saveRef.current.reflection;
    const nextPicks = pickReflection(ext, now, qid, option);
    if (nextPicks === now) return;
    commit({ ...saveRef.current, reflection: nextPicks });
    if (!reflectionResult(ext, now).done && reflectionResult(ext, nextPicks).done) scrollToSoon(() => doneRef.current);
  };

  const restart = () => {
    setChecked({});
    setConfirmRestart(false);
    setReview(null);
    commit(emptyExtensionSave());
    window.scrollTo(0, 0);
  };

  const teaching = useMemo(() => extensionTeaching(ext), [ext]);
  const sheet = useMemo(() => buildOnePager(ext, save.answers), [ext, save.answers]);
  const next = moduleN < PRO_MODULE_COUNT ? moduleN + 1 : null;
  const back = moduleHref(moduleN);
  const passedCount = ext.tasks.filter((t) => save.passed.includes(t.id)).length;
  /* The first task not yet passed is the furthest the learner can open. */
  const frontier = ext.tasks.findIndex((t) => !save.passed.includes(t.id));
  const reach = frontier === -1 ? ext.tasks.length - 1 : frontier;
  const openIdx = allTasks ? review ?? -1 : Math.min(save.open, reach);
  const topicNo = (id: string) => moduleTopicIds(moduleN).indexOf(id) + 1;
  /* Module 18, the Code Lab, has one topic and no topic lessons: its
   * reflection asks five questions about the one module, so the lines that
   * speak of "each topic" say so in their own words there. */
  const oneTopic = moduleTopicIds(moduleN).length === 1;
  /* Reflection questions not right first time: the results link to their topics. */
  const secondLook = ext.reflection.filter((q) => !refl.questions[q.id].firstTry);
  const steps = ext.tasks.length + 1;
  const stepsDone = passedCount + (refl.done ? 1 : 0);

  /* Plain words for "Report a problem": where the learner is, read when they send. */
  const reportPlace = () => {
    const at = `Module ${moduleN} extension (${ext.title})`;
    if (gate !== "open") return `${at}, before Module ${moduleN} is finished`;
    const now = saveRef.current;
    if (isExtensionFinished(ext, now)) return `${at}, the finished one-page summary`;
    if (tasksDone(ext, now.passed)) return `${at}, the reflection (${reflectionResult(ext, now.reflection).answered} of ${ext.reflection.length} answered)`;
    const i = Math.min(now.open, ext.tasks.length - 1);
    return `${at}, task ${i + 1} of ${ext.tasks.length}: ${ext.tasks[i].title}`;
  };

  const header = (
    <header className="pxt-head">
      <div className="pxt-brand"><b>CYBER PRO</b><span>Module {moduleN} &middot; Extension</span></div>
      <div className="pxt-head-r">
        <ReportProblem course="pro" look="pro" accent="#8b6dff" place={reportPlace} />
        <a className="pxt-back" href={back}><ArrowL />Back to Module {moduleN}</a>
      </div>
    </header>
  );

  if (gate === "loading") return <div className="pxt" aria-busy="true" />;

  if (gate === "locked") {
    return (
      <div className="pxt">
        <div className="pxt-shell">
          {header}
          <div className="pxt-lock" data-ext="locked">
            <div className="pxt-eyebrow" style={{ margin: 0 }}><i />Extension &middot; optional</div>
            <h1>{ext.title}</h1>
            <p>This opens when you finish {oneTopic ? `every task in Module ${moduleN}` : `all ${moduleTopicIds(moduleN).length} topics of Module ${moduleN}`}. It puts everything from the module to work on one real-feeling job, and it is yours to keep.</p>
            <a className="pxt-btn" href={back}>Go to Module {moduleN} <ArrowR /></a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pxt" data-ask={askOpen ? "" : undefined}>
      <div className="pxt-shell">
        {header}

        <div className="pxt-eyebrow"><i />Extension &middot; optional &middot; after Module {moduleN}</div>
        <h1 className="pxt-h1">{ext.title}</h1>
        <p className="pxt-intro">{ext.intro}</p>
        <div className="pxt-meta">
          <span><b>{ext.tasks.length} tasks</b> and a <b>{ext.reflection.length}-question reflection</b></span><span className="pxt-sep" />
          <span><b>~{ext.minutes} min</b></span><span className="pxt-sep" />
          <KindChip kind="interactive" /><span className="pxt-opt">Optional</span><span className="pxt-sep pxt-sep-wide" />
          <span>Not counted in readiness or the certificate</span>
        </div>

        <div className="pxt-grid">
          <main>
            <div className="pxt-brief">
              <span className="pxt-av" aria-hidden="true">{ext.brief.initials}</span>
              <div>
                <div className="pxt-brief-k">The brief &middot; {ext.brief.from.toLowerCase()}</div>
                <p>{ext.brief.quote}</p>
                <p className="s">{ext.brief.note}</p>
              </div>
            </div>

            <ol className="pxt-tasks">
              {ext.tasks.map((t, i) => {
                const passed = save.passed.includes(t.id);
                const isOpen = i === openIdx;
                const state = isOpen ? "open" : passed ? "done" : "todo";
                const canOpen = allTasks ? true : !isOpen && i <= reach;
                const locked = passed && t.kind !== "write";
                const isChecked = !!checked[t.id] || passed;
                const reg = t.kind === "treat" ? (ext.tasks.find((x) => x.id === t.from && x.kind === "register") as RegisterTask | undefined) ?? null : null;
                const headInner = (
                  <>
                    <span className="pxt-dot">{passed ? <Tick /> : i + 1}</span>
                    <span className="pxt-task-t"><span className="sr-only">Task {i + 1}: </span>{t.title}</span>
                    <span className="pxt-task-mn">~{t.minutes} min{passed ? " \u00b7 done" : ""}</span>
                  </>
                );
                const res = isOpen && checked[t.id] && !passed ? false : null;
                return (
                  <li key={t.id} ref={(el) => { taskRefs.current[t.id] = el; }} className="pxt-task" data-state={state} data-task={t.id}>
                    {canOpen ? <button type="button" className="pxt-task-h" onClick={() => openTask(i)} aria-label={`${passed ? "Review" : "Open"} task ${i + 1}: ${t.title}`}>{headInner}</button> : <div className="pxt-task-h">{headInner}</div>}
                    <p className="pxt-task-p">{t.summary}</p>
                    {isOpen && (
                      <div className="pxt-body">
                        {t.kind === "rate" && <RateBody task={t} ans={answerFor<RateAnswer>(t)} set={(a) => setAnswer(t, a)} locked={locked} checked={isChecked} />}
                        {t.kind === "register" && <RegisterBody task={t} ans={answerFor<RegisterAnswer>(t)} set={(a) => setAnswer(t, a)} locked={locked} checked={isChecked} />}
                        {t.kind === "treat" && <TreatBody task={t} reg={reg} regAns={reg ? answerFor<RegisterAnswer>(reg) : null} ans={answerFor<TreatAnswer>(t)} set={(a) => setAnswer(t, a)} locked={locked} checked={isChecked} />}
                        {t.kind === "chain" && <ChainBody task={t} ans={answerFor<ChainAnswer>(t)} set={(a) => setAnswer(t, a)} locked={locked} checked={isChecked} />}
                        {t.kind === "classify" && <ClassifyBody task={t} ans={answerFor<ClassifyAnswer>(t)} set={(a) => setAnswer(t, a)} locked={locked} checked={isChecked} />}
                        {t.kind === "write" && <WriteBody task={t} ans={answerFor<WriteAnswer>(t)} set={(a) => setAnswer(t, a)} passed={passed} head={sheet.openingHead.toLowerCase()} pageBelow={!finished} />}

                        {res === false && (
                          <div className="pxt-result" role="status">
                            <div className="pxt-result-k">Not yet</div>
                            {notYetLine(t, save.answers[t.id])}
                          </div>
                        )}
                        {passed && !allTasks && i < ext.tasks.length - 1 && (
                          <div className="pxt-result" data-ok="" role="status">
                            <div className="pxt-result-k">Task {i + 1} done</div>
                            {i + 1 < ext.tasks.length && <>Next: {endSentence(ext.tasks[i + 1].title)}</>}
                          </div>
                        )}

                        <div className="pxt-row">
                          {!passed ? (
                            <>
                              <button type="button" className="pxt-btn" data-check={t.id}
                                disabled={t.kind === "write" ? !markWrite(t, answerFor<WriteAnswer>(t)).ready : false}
                                onClick={() => check(t, i)}>
                                {t.kind === "write" ? "Compare with the model answer" : t.kind === "register" ? "Check my register" : t.kind === "rate" ? "Check my ratings" : t.kind === "treat" ? "Check my treatments" : t.kind === "classify" ? "Check my answers" : "Check my answer"} <ArrowR />
                              </button>
                              <span className="pxt-row-n">{t.kind === "write" ? writeNote(ext, markWrite(t, answerFor<WriteAnswer>(t)).ready) : progressLine(t, save.answers[t.id], t.kind === "treat" ? codesOf(regOf(t), treatTop(t)) : [])}</span>
                            </>
                          ) : !allTasks && i < ext.tasks.length - 1 ? (
                            <button type="button" className="pxt-btn" data-next="" onClick={() => openTask(i + 1)}>On to task {i + 2} <ArrowR /></button>
                          ) : allTasks && t.kind === "write" ? (
                            <>
                              <button type="button" className="pxt-btn" data-continue="" onClick={() => { setReview(null); scrollToSoon(() => (refl.done ? doneRef.current : reflectRef.current)); }}>
                                {refl.done ? "See your one-pager" : "On to the reflection"} <ArrowR />
                              </button>
                              <span className="pxt-row-n">Read the model answer and the checks above. You can still change your opening before you go on.</span>
                            </>
                          ) : null}
                        </div>

                        {!passed && (
                          <div className="pxt-help">
                            <StuckHelp key={t.id} text={t.stuck} answer={t.kind === "treat" && treatTop(t).length ? [...t.stuck.answer, `Your top two on your own grid: ${listOf(codesOf(regOf(t), treatTop(t)))}. Give each of them at least two layers.`] : t.stuck.answer} />
                            <div className="pxt-help-row">
                              <AskTutor lesson={{ title: `${ext.title} (Module ${moduleN} Extension)`, teaching }} stage={extensionStage(ext, i)} dock onOpenChange={setAskOpen}
                                aside={
                                  <details className="pxt-ask-notes" open>
                                    <summary><span>{ext.notes.file}</span><span>{ext.notes.place}</span></summary>
                                    <ul>{ext.notes.items.map((n) => <li key={n.lead}><b>{n.lead}</b>{n.text.startsWith(":") ? "" : " "}{n.text}</li>)}</ul>
                                  </details>
                                } />
                            </div>
                          </div>
                        )}

                        {t.kind === "write" && !finished && (
                          <div className="pxt-draft">
                            <p className="pxt-lk">The page it opens, from your own answers</p>
                            <OnePagerSheet sheet={sheet} draft />
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>

            {allTasks && (
              <section className="pxt-reflect" ref={reflectRef} aria-labelledby="pxt-reflect-h" data-reflect="" data-state={refl.done ? "done" : "open"}>
                <div className="pxt-reflect-k">Reflection &middot; {refl.total} questions &middot; ~{ext.reflectionMinutes} min</div>
                <h2 id="pxt-reflect-h">Look back at the calls you made</h2>
                <p className="pxt-reflect-p">{oneTopic ? `${countWord(refl.total)} questions on what Module ${moduleN} taught` : `One question for each Module ${moduleN} topic`}, about why your answers worked. Pick an answer to see the reason; if it is not the best one, try another. Answer all {refl.total} to finish.</p>
                <ol className="pxt-qs">
                  {ext.reflection.map((q, qi) => {
                    const st = refl.questions[q.id];
                    const last = q.options.find((o) => o.id === st.picks[st.picks.length - 1]);
                    return (
                      <li key={q.id} className="pxt-q" data-q={q.id} data-state={st.right ? "right" : st.picks.length ? "wrong" : "open"}>
                        <div className="pxt-q-k">Question {qi + 1} &middot; {oneTopic ? q.topic.title : `Topic ${topicNo(q.topic.id)}: ${q.topic.title}`}</div>
                        <p className="pxt-q-t" id={`pxt-q-${q.id}`}>{q.question}</p>
                        <div className="pxt-opts" role="group" aria-labelledby={`pxt-q-${q.id}`}>
                          {q.options.map((o, oi) => {
                            const tried = st.picks.includes(o.id);
                            const mark = tried ? (o.id === q.answer ? "right" : "off") : undefined;
                            return (
                              <button key={o.id} type="button" className="pxt-ans" data-mark={mark} aria-pressed={tried} disabled={st.right || tried} onClick={() => pick(q.id, o.id)}>
                                <span className="pxt-ans-l" aria-hidden="true">{mark === "right" ? "\u2713" : mark === "off" ? "\u2717" : "ABCD"[oi]}</span>
                                <span>{o.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        {last && (
                          <p className="pxt-fb pxt-q-fb" data-mark={st.right ? "right" : "off"} role="status">
                            {st.right ? last.reason : <>Not quite. {last.reason} <span>Try another answer.</span></>}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
                <p className="pxt-row-n" style={{ margin: "12px 0 0" }}>{refl.answered} of {refl.total} answered{refl.done ? ". Your one-pager is ready below." : "."}</p>
              </section>
            )}
          </main>

          <aside className="pxt-side" aria-label="Site notes and your progress">
            <details className="pxt-notes" open>
              <summary><span>{ext.notes.file}</span><span>{ext.notes.place}</span></summary>
              <ul>
                {ext.notes.items.map((n) => <li key={n.lead}><b>{n.lead}</b>{n.text.startsWith(":") ? "" : " "}{n.text}</li>)}
              </ul>
            </details>
            <div className="pxt-card">
              <div className="pxt-card-k">Your progress</div>
              <div className="pxt-track" role="progressbar" aria-valuenow={stepsDone} aria-valuemin={0} aria-valuemax={steps} aria-label="Tasks and reflection done"><i style={{ width: `${(stepsDone / steps) * 100}%` }} /></div>
              <p>{finished ? `All ${ext.tasks.length} tasks and the reflection done.` : allTasks ? `All ${ext.tasks.length} tasks done. Reflection: ${refl.answered} of ${refl.total} answered.` : `Task ${Math.min(passedCount + 1, ext.tasks.length)} of ${ext.tasks.length}, then the reflection.`} Your place is saved as you go, so you can stop and pick up next time.</p>
              {(passedCount > 0 || Object.keys(save.answers).length > 0) && (
                !confirmRestart
                  ? <button type="button" className="pxt-link" onClick={() => setConfirmRestart(true)}>Start this extension again</button>
                  : <p style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>Clear your answers?
                      <button type="button" className="pxt-link" style={{ marginTop: 0, color: "var(--red)" }} onClick={restart}>Yes, start again</button>
                      <button type="button" className="pxt-link" style={{ marginTop: 0 }} onClick={() => setConfirmRestart(false)}>Cancel</button>
                    </p>
              )}
            </div>
            <div className="pxt-card">
              <div className="pxt-card-k">Stuck? works the same as the labs</div>
              <p>A nudge, then a stronger hint, then the worked answer with a one-line reason. Using them never blocks you finishing.</p>
            </div>
          </aside>
        </div>

        {finished && (
          <section className="pxt-done" ref={doneRef} aria-labelledby="pxt-done-h" data-ext-done="">
            <div className="pxt-done-k">Extension complete</div>
            <h2 id="pxt-done-h">{ext.deliverable.heading ?? "A one-page risk summary, written by you"}</h2>
            <p>All {ext.tasks.length} tasks checked, your opening written and the reflection answered. The page below is built from your own answers, ready to download or print. {ext.doneLine}</p>
            {sheet.feedback.length > 0 && (
              <div className="pxt-sheet-fb" data-sheet-fb="">
                <b>For you, not on the page</b>
                {sheet.feedback.join(" ")}
              </div>
            )}
            <div className="pxt-rsum" data-reflect-sum="">
              <div className="pxt-rsum-n"><b>{refl.firstTry}</b>/{refl.total}</div>
              <div className="pxt-rsum-b">
                <div className="pxt-rsum-k">Reflection &middot; right first time</div>
                <ol className="pxt-rsum-dots" aria-label="Each reflection question">
                  {ext.reflection.map((q, qi) => (
                    <li key={q.id} data-first={refl.questions[q.id].firstTry ? "" : undefined}>
                      <span className="sr-only">Question {qi + 1}: {refl.questions[q.id].firstTry ? "right first time" : "right on a second look"}</span>
                    </li>
                  ))}
                </ol>
                {refl.firstTry === refl.total ? (
                  <p>Every call explained first time, across all {refl.total} {oneTopic ? "questions" : `Module ${moduleN} topics`}.</p>
                ) : oneTopic ? (
                  <>
                    <p>All {refl.total} answered; {secondLook.length === 1 ? "one took" : `${secondLook.length} took`} a second look. To go over {secondLook.length === 1 ? "it" : "them"} again, open Module {moduleN}:</p>
                    <ul className="pxt-rsum-topics" data-reflect-topics="">
                      <li>
                        <span>{secondLook.length === 1 ? "Question" : "Questions"} {listOf(secondLook.map((q) => String(ext.reflection.indexOf(q) + 1)))}</span>
                        <a href={back}>{ext.reflection[0].topic.title} <ArrowR s={13} /></a>
                      </li>
                    </ul>
                  </>
                ) : (
                  <>
                    <p>All {refl.total} answered; {secondLook.length === 1 ? "one took" : `${secondLook.length} took`} a second look. To go over {secondLook.length === 1 ? "it" : "them"} again, open {secondLook.length === 1 ? "its topic" : "their topics"} in Module {moduleN}:</p>
                    <ul className="pxt-rsum-topics" data-reflect-topics="">
                      {secondLook.map((q) => {
                        const href = savedTopicHref(q.topic.id) ?? back;
                        return (
                          <li key={q.id}>
                            <span>Question {ext.reflection.indexOf(q) + 1}</span>
                            <a href={href}>Topic {topicNo(q.topic.id)}: {q.topic.title} <ArrowR s={13} /></a>
                          </li>
                        );
                      })}
                    </ul>
                  </>
                )}
              </div>
            </div>
            <OnePagerSheet sheet={sheet} />
            <div className="pxt-done-row">
              <button type="button" className="pxt-btn" data-download="" disabled={pdfBusy}
                onClick={async () => {
                  setPdfBusy(true);
                  try {
                    await downloadOnePagerPdf(sheet, {
                      kicker: `Cyber Pro \u00b7 Module ${moduleN} Extension`,
                      footer: `A practice exercise from Cyber Pro by AlgorithmX. ${ext.notes.place} is made up for the exercise.`,
                      fileName: ext.deliverable.fileName,
                      preparedOn: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
                    });
                  } finally { setPdfBusy(false); }
                }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v12M6 10l6 6 6-6M4 20h16" /></svg>
                {pdfBusy ? "Making your PDF" : "Download my one-pager"}
              </button>
              <button type="button" className="pxt-ghost" onClick={() => window.print()}>Print</button>
              <a className="pxt-ghost" href={back}>Back to Module {moduleN}</a>
              {next && <a className="pxt-ghost" href={moduleHref(next)}>Go to Module {next} <ArrowR s={14} /></a>}
            </div>
            <p className="pxt-small" style={{ margin: "10px 0 0" }} role="status">
              {recorded === "yes" ? "Your course home now shows \u201cExtension done\u201d on Module " + moduleN + "."
                : recorded === "failed" ? <>Your finish has not reached your account yet. <button type="button" className="pxt-link" style={{ marginTop: 0 }} onClick={() => void record()}>Try again</button></>
                : "Saving your finish to your account."}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}

/** "R1 and R3", "R1, R2 and R3". */
function listOf(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** The register codes (R1 ...) of some of its risks, in the order given. */
function codesOf(reg: RegisterTask | null, ids: readonly string[]): string[] {
  return ids.map((id) => reg?.items.find((x) => x.id === id)?.code ?? id);
}

/** The short line beside a task's Check button. */
function progressLine(task: ExtensionTask, raw: unknown, topCodes: string[] = []): string {
  const a = (raw ?? emptyAnswer(task)) as never;
  if (task.kind === "rate") {
    const ans = a as RateAnswer;
    const set = task.rows.reduce((n, r) => n + task.cols.filter((c) => ans[r.id]?.[c.id] != null).length, 0);
    return `${set} of ${task.rows.length * task.cols.length} rated.`;
  }
  if (task.kind === "register") {
    const ans = a as RegisterAnswer;
    const placed = task.items.filter((i) => ans.place[i.id]).length;
    return `${placed} of ${task.items.length} placed. Close enough counts: one square out is marked "near".`;
  }
  if (task.kind === "treat") return topCodes.length ? `Your top two on your grid, ${listOf(topCodes)}, each need more than one layer.` : "Your top two risks each need more than one layer.";
  if (task.kind === "classify") {
    const ans = a as ClassifyAnswer;
    const chosen = task.items.reduce((n, i) => n + task.fields.filter((f) => ans[i.id]?.[f.id]).length, 0);
    return `${chosen} of ${task.items.length * task.fields.length} chosen.`;
  }
  return task.kind === "chain" ? `Order the steps, then pick the ${chainWords(task).noun}.` : "";
}
