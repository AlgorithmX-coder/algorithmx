"use client";

/* The Extension play screen (owner-approved mockup ops-m1-extension.html, B).
 *
 * Brief -> the stages (each a run of parts, every part opening once the one
 * before it is solved) -> Reflection (five multiple-choice questions on the
 * calls just made, any number of tries) -> Debrief. Same look as the module: the Case File
 * header with the world's accent, a stage bar, the dossier brief, stage
 * pills, a goal box, hints on every part, and the flag at the end; plus the
 * Extension's own amber marks and, on a wide screen, the stages overview
 * beside the job.
 *
 * Inside a KeepProvider (ExtensionPlayClient) every step and pick is saved to
 * the account as it happens, like a module. The finish itself is handed to
 * `onFinish`, which records it under the extension's own key: it never files
 * a finding, adds reputation or counts towards the certificate. */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import "./extension.css";
import { useSidePanel } from "./sidePanel";
import { useFollowNewest } from "./follow";
import { KeepScope, useFrameLabel, useKeep } from "../keep";
import { worldOf } from "../Engagement";
import { CURRICULUM } from "../curriculum";
import { ExtensionPartView, ReflectionResult, ReflectionRun } from "./surfaces";
import { DEBRIEF_MINUTES, REFLECT_MINUTES, extensionCode } from "./index";
import { recapFrom, recapShowsOn, recapStages, stageRecap } from "./recap";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import type { ExtensionDef } from "./types";

export type ExtensionFiling = "saving" | "saved" | "failed";

const pad = (n: number) => String(n).padStart(2, "0");

/** Bold the text up to the first full stop ("Stage 2 · Audit the log."), as the goal boxes do. */
function Goal({ text }: { text: string }) {
  const at = text.indexOf(". ");
  if (at < 0) return <div className="oxt-goal">{text}</div>;
  return (
    <div className="oxt-goal">
      <b>{text.slice(0, at + 1)}</b>
      {text.slice(at + 1)}
    </div>
  );
}

/* A glossary term. Hovering (or tabbing to it) previews the meaning; a click
 * pins it open, so a click never looks like it did nothing, and a second
 * click unpins it. Esc, or a click anywhere else, closes it. */
function GlossTerm({ term, definition }: { term: string; definition: string }) {
  const [pinned, setPinned] = useState(false);
  const [peek, setPeek] = useState(false);
  const open = pinned || peek;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = () => {
      setPinned(false);
      setPeek(false);
    };
    const onDown = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  // The meaning opens from the start of the term. A term near the right of
  // the card would push it past the card and the screen, so slide it left
  // until it fits (and never past the left edge).
  const tipRef = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!open || !tip) return;
    tip.style.transform = "";
    const card = tip.closest(".oxt-dossier, .oxt-card")?.getBoundingClientRect();
    const right = Math.min(card?.right ?? window.innerWidth, window.innerWidth) - 8;
    const left = Math.max(card?.left ?? 0, 0) + 8;
    const r = tip.getBoundingClientRect();
    const shift = Math.max(Math.min(0, right - r.right), left - r.left);
    if (shift !== 0) tip.style.transform = `translateX(${Math.round(shift)}px)`;
  }, [open]);
  return (
    <span ref={ref} className="oxt-gl" onMouseEnter={() => setPeek(true)} onMouseLeave={() => setPeek(false)}>
      <button
        type="button"
        aria-expanded={open}
        data-pinned={pinned ? "" : undefined}
        onClick={() => {
          // Unpinning also ends the hover preview, so the second click visibly closes it.
          if (pinned) setPeek(false);
          setPinned(!pinned);
        }}
        onFocus={(e) => {
          // Keyboard focus previews it; a mouse click focuses the button too,
          // and that must not count as a preview or the click would undo it.
          if (e.currentTarget.matches(":focus-visible")) setPeek(true);
        }}
        onBlur={() => {
          setPeek(false);
          setPinned(false);
        }}
      >
        {term}
      </button>
      {open && (
        <span role="tooltip" ref={tipRef}>
          <b>{term.toUpperCase()}</b>
          {definition}
        </span>
      )}
    </span>
  );
}

function BriefText({ ext }: { ext: ExtensionDef }) {
  const t = ext.briefTerm;
  const at = t ? ext.brief.indexOf(t.term) : -1;
  if (!t || at < 0) return <p>{ext.brief}</p>;
  return (
    <p>
      {ext.brief.slice(0, at)}
      <GlossTerm term={t.term} definition={t.definition} />
      {ext.brief.slice(at + t.term.length)}
    </p>
  );
}

/** names: Brief, each stage, Reflect, Debrief. */
function StageBar({ names, current }: { names: string[]; current: number }) {
  const n = names.length;
  const stages = n - 3;
  const groups: { label: string; start: number; span: number }[] = [
    { label: "Brief", start: 0, span: 1 },
    { label: "Hands-on", start: 1, span: stages },
    { label: "Wrap-up", start: n - 2, span: 2 },
  ];
  const groupOf = (i: number) => (i === 0 ? 0 : i >= n - 2 ? 2 : 1);
  const summary =
    current === 0 ? "The brief" : current === n - 1 ? "Debrief" : current === n - 2 ? "Reflection" : `Stage ${current} of ${stages} · ${names[current]}`;
  return (
    <div className="oxt-stg" style={{ ["--n" as string]: n }}>
      <div className="oxt-stg-groups" aria-hidden="true">
        {groups.map((g, gi) => (
          <span key={g.label} className="oxt-stg-group" data-current={groupOf(current) === gi ? "" : undefined} style={{ gridColumn: `${g.start + 1} / span ${g.span}` }}>
            {g.label}
          </span>
        ))}
      </div>
      <ol className="oxt-stg-list" aria-label="Extension stages">
        {names.map((name, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={name} className="oxt-stg-item" data-state={state} aria-current={state === "current" ? "step" : undefined}>
              <span className="oxt-stg-seg" aria-hidden="true" />
              <span className="oxt-stg-name">
                {state === "done" && <i aria-hidden="true">✓ </i>}
                {name}
                {state === "done" && <span className="oxt-sr">, done</span>}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="oxt-stg-sum" aria-hidden="true">
        {summary}
      </p>
    </div>
  );
}

/** The button that shows the panel again (in the shell's flag row); the
 *  panel's own Hide button hands focus to it, and it hands focus back. */
const SIDE_SHOW_ID = "oxt-side-show";
const SIDE_HIDE_ID = "oxt-side-hide";

function Side({ ext, step }: { ext: ExtensionDef; step: number }) {
  const n = ext.stages.length;
  const total = ext.stages.reduce((s, st) => s + st.minutes, 0) + REFLECT_MINUTES + DEBRIEF_MINUTES;
  const side = useSidePanel();
  const hide = () => {
    side.setOpen(false);
    requestAnimationFrame(() => document.getElementById(SIDE_SHOW_ID)?.focus());
  };
  // Esc closes the narrow-screen sheet, as it would any panel laid over the page.
  useEffect(() => {
    if (!side.narrow || !side.open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      side.setOpen(false);
      requestAnimationFrame(() => document.getElementById(SIDE_SHOW_ID)?.focus());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [side]);
  return (
    <>
    {side.narrow && side.open && <div className="oxt-sideback" aria-hidden="true" onClick={hide} />}
    <aside id="oxt-side" className="oxt-side" aria-label="The job, step by step">
      <div className="oxt-side-hd">
        <h2>The job, step by step</h2>
        <button id={SIDE_HIDE_ID} type="button" className="oxt-sidebtn" aria-expanded={side.open} aria-controls="oxt-side" aria-label="Hide the job, step by step" onClick={hide}>
          Hide<i aria-hidden="true">×</i>
        </button>
      </div>
      <div className="sub">
        Same topic as Module {ext.moduleNo}: {ext.topics}. Nothing new is taught; it is all applied harder.
      </div>
      {ext.stages.map((st, i) => (
        <div key={st.title} className="oxt-st" data-state={i < step ? "done" : i === step ? "current" : undefined}>
          <div className="h">
            <span className="n">{i < step ? "✓" : i + 1}</span>
            <span className="t">{st.title}</span>
            <span className="m">~{st.minutes} min</span>
          </div>
          <p>{st.summary}</p>
          {i === 0 && ext.source && step <= 1 && <SourceNote ext={ext} where="side" />}
        </div>
      ))}
      <div className="oxt-st" data-state={step > n ? "done" : step === n ? "current" : undefined}>
        <div className="h">
          <span className="n">{step > n ? "✓" : n + 1}</span>
          <span className="t">Reflect</span>
          <span className="m">~{REFLECT_MINUTES} min</span>
        </div>
        <p>
          {ext.reflection.length} quick questions on the calls you just made, each tied to an idea from Module {ext.moduleNo}. Try again on any you miss.
        </p>
      </div>
      <div className="oxt-st" data-state={step > n ? "current" : undefined}>
        <div className="h">
          <span className="n">✓</span>
          <span className="t">Debrief</span>
          <span className="m">~{DEBRIEF_MINUTES} min</span>
        </div>
        <p>The flag, the mark on your portfolio, and three questions to talk through. Every stage has two hints, then a reveal, like the module itself.</p>
      </div>
      <div className="oxt-tot">
        <span>Total</span>
        <b>about {total} minutes</b>
      </div>
    </aside>
    </>
  );
}

function SourceNote({ ext, where }: { ext: ExtensionDef; where: "side" | "inline" }) {
  if (!ext.source) return null;
  return (
    <div className="oxt-email" data-where={where}>
      <div className="from">{ext.source.from}</div>&ldquo;{ext.source.body}&rdquo;
    </div>
  );
}

/** The agreed result of earlier stages (ExtensionDef.recap), in a panel the
 *  learner can open and close. Open on the stage straight after a recapped
 *  one (stage 2 checks Kit's log against the scope), closed further on. */
function StageRecap({ ext, si }: { ext: ExtensionDef; si: number }) {
  const [open, setOpen] = useState(recapStages(ext).includes(si - 1));
  if (!ext.recap || !recapShowsOn(ext, si)) return null;
  const id = `oxt-recap-s${si}`;
  return (
    <section className="oxt-recap" aria-label={ext.recap.title}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>
        <span className="k">{recapFrom(ext, si)}</span>
        <b>{ext.recap.title}</b>
        <span className="tg" aria-hidden="true">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <div id={id} className="bd">
          {stageRecap(ext, si).map((g) => (
            <div key={`${g.stage}-${g.title}`}>
              <h4>{g.title}</h4>
              <ul>
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** One stage: its parts in order, each opening once the one before is solved. */
function StageRun({ ext, si, callsign, onCleared }: { ext: ExtensionDef; si: number; callsign: string; onCleared: () => void }) {
  const stage = ext.stages[si];
  const [solved, setSolved] = useKeep<string[]>("solved", []);
  const open = stage.parts.findIndex((p) => !solved.includes(p.id));
  const shown = open < 0 ? stage.parts.length : open + 1;
  const cleared = open < 0;
  const last = si === ext.stages.length - 1;
  useFrameLabel(`Stage ${si + 1} of ${ext.stages.length}: ${stage.title}`);
  const partsRef = useRef<HTMLDivElement>(null);
  // The newest open part (or the stage-cleared box) comes into view.
  useFollowNewest(partsRef, cleared ? shown + 1 : shown);
  return (
    <>
      <div className="oxt-pills">
        {ext.stages.map((s, i) => (
          <span key={s.title} className="oxt-pill" data-state={i < si ? "done" : i === si ? "current" : undefined}>
            <b>{i < si ? "✓" : i + 1}</b>
            {s.title}
          </span>
        ))}
      </div>
      <Goal text={stage.goal} />
      {si === 0 && <SourceNote ext={ext} where="inline" />}
      <StageRecap ext={ext} si={si} />
      <div className="oxt-parts" ref={partsRef}>
        {stage.parts.slice(0, shown).map((p, pi) => (
          <KeepScope key={p.id} id={p.id}>
            <ExtensionPartView
              part={p}
              n={stage.parts.length > 1 ? `${pi + 1} of ${stage.parts.length}` : "1 of 1"}
              callsign={callsign}
              onSolved={() => setSolved((s) => (s.includes(p.id) ? s : [...s, p.id]))}
            />
          </KeepScope>
        ))}
        {!cleared && shown < stage.parts.length && (
          <div className="oxt-wait">
            Next: {stage.parts[shown].title}. It opens when this one is done.
          </div>
        )}
        {cleared && (
          <div className="oxt-cleared">
            <b>✓ Stage {si + 1} cleared</b>
            <button type="button" className="oxt-btn" onClick={onCleared}>
              {last ? "Next: Reflection →" : `Next: ${ext.stages[si + 1].title} →`}
            </button>
          </div>
        )}
      </div>
    </>
  );
}

/** The reflection screen: a goal box, then the questions. */
function Reflection({ ext, onDone }: { ext: ExtensionDef; onDone: () => void }) {
  useFrameLabel("Reflection");
  return (
    <>
      <div className="oxt-pills">
        {ext.stages.map((s) => (
          <span key={s.title} className="oxt-pill" data-state="done">
            <b>✓</b>
            {s.title}
          </span>
        ))}
        <span className="oxt-pill" data-state="current">
          <b>{ext.stages.length + 1}</b>Reflect
        </span>
      </div>
      <Goal
        text={`Reflection. The job is done. Before the debrief, ${ext.reflection.length} questions on the calls you just made, each tied to an idea from Module ${ext.moduleNo}. Pick an answer and read why; if it is not right, try another. This is just for you: it stays out of your rank and certificate.`}
      />
      <ReflectionRun questions={ext.reflection} moduleNo={ext.moduleNo} onDone={onDone} />
    </>
  );
}

import { finishedNote, notePart } from "./finished";
import type { IndexPicks } from "./marking";

/** The note the learner wrote, on the debrief: their own picks when they were
 *  kept, otherwise the model note, and the label says which it is. */
function FinishedNote({ ext, callsign }: { ext: ExtensionDef; callsign: string }) {
  const part = notePart(ext);
  const [picks] = useKeep<IndexPicks<number> | null>(part?.key ?? "note/none", null);
  if (!part) return null;
  const note = finishedNote(part.slots, picks);
  const who = part.to.split(",")[0].trim();
  const label =
    note.source === "yours"
      ? `Your note to ${who}, as you sent it`
      : note.source === "partly"
        ? `Your note to ${who}. A line added to the job after you finished shows the model answer.`
        : "The model note. Your own copy was not kept, because you finished before notes were saved.";
  return (
    <div className="oxt-sent" data-source={note.source}>
      <div className="k">{label}</div>
      <div className="oxt-letter">
        <div className="hd">
          <span>
            To: <b>{part.to}</b>
          </span>
          <span>
            Subject: <b>{part.subject}</b>
          </span>
        </div>
        <p>{part.greeting}</p>
        {note.lines.map((t) => (
          <p key={t}>{t}</p>
        ))}
        <div className="so">{part.signoff.replace("{callsign}", callsign)}</div>
      </div>
    </div>
  );
}

function Debrief({
  ext,
  callsign,
  filing,
  onRetry,
  onPlayAgain,
  next,
}: {
  ext: ExtensionDef;
  callsign: string;
  filing?: ExtensionFiling;
  onRetry?: () => void;
  onPlayAgain?: () => void;
  next: ReactNode;
}) {
  const code = `M${pad(ext.moduleNo)}`;
  return (
    <div className="oxt-done" role="status">
      <div className="k">Extension complete</div>
      <h2>{ext.title}: signed off</h2>
      <div className="f">{ext.debrief.flag}</div>
      <p>{ext.debrief.summary}</p>
      <div className="row">
        <span className="oxt-badge" data-state={filing ?? "saved"}>
          {filing === "saving" ? "Saving to your portfolio…" : filing === "failed" ? "Not saved to your portfolio yet" : `+ ${code} Extension cleared on your portfolio`}
        </span>
        <KeepScope id="refl">
          <ReflectionResult questions={ext.reflection} />
        </KeepScope>
        {filing === "failed" && onRetry && (
          <button type="button" className="oxt-btn" data-tone="amber" onClick={onRetry}>
            Try saving again
          </button>
        )}
      </div>
      <div className="row" style={{ marginTop: 14 }}>
        {next}
        <Link className="oxt-btn" data-tone="ghost" href="/operators/portfolio">
          Back to the portfolio
        </Link>
        {onPlayAgain && (
          <button type="button" className="oxt-btn" data-tone="ghost" onClick={onPlayAgain}>
            Play it again
          </button>
        )}
      </div>
      <FinishedNote ext={ext} callsign={callsign} />
      <div className="oxt-talk">
        <div className="k">Talk it through · in a group or with whoever is next to you</div>
        <ul>
          {ext.debrief.talk.map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function ExtensionShell({
  ext,
  callsign,
  filing,
  onFinish,
  onRetry,
  onPlayAgain,
  live = true,
}: {
  ext: ExtensionDef;
  callsign: string;
  /** How saving the finish is going; undefined before the finish. */
  filing?: ExtensionFiling;
  /** The learner finished the last stage: record it. */
  onFinish?: () => void;
  onRetry?: () => void;
  /** Shown on a finished extension opened again: start the job afresh. */
  onPlayAgain?: () => void;
  /** False on a preview with no account: no Portfolio link. */
  live?: boolean;
}) {
  const world = worldOf(ext.moduleNo);
  /* -1 is the brief; 0..n-1 the stages; n the reflection; n + 1 the debrief. */
  const [step, setStep] = useKeep("step", -1);
  const n = ext.stages.length;
  useEffect(() => {
    try {
      window.scrollTo({ top: 0, left: 0 });
    } catch {
      /* no window */
    }
  }, [step]);
  useFrameLabel(step < 0 ? "the brief" : null);
  const side = useSidePanel();

  const names = ["Brief", ...ext.stages.map((s) => s.title), "Reflect", "Debrief"];
  /* Where a problem report says the learner was (read when they press Send). */
  const where =
    step < 0 ? "the brief" : step < n ? `stage ${step + 1} of ${n}, ${ext.stages[step].title}` : step === n ? "the reflection" : "the debrief";
  const place = () => `Module ${ext.moduleNo} extension (${ext.title}), ${where}`;
  const nextModule = CURRICULUM.find((m) => m.no === ext.moduleNo + 1) ?? null;
  const nextLink = nextModule ? (
    <Link className="oxt-btn" data-tone="world" href={`/operators/play/${nextModule.no}`}>
      Move on to Module {pad(nextModule.no)} →
    </Link>
  ) : null;

  return (
    <div className="oxt" data-side={side.open ? "open" : "closed"} style={{ ["--world" as string]: world.accent }}>
      <div className="oxt-wrap">
        <main id="main">
          <div className="oxt-head">
            <div className="l">
              <span className="w">{world.bar}</span>
              <span className="m">
                <i className="sep" aria-hidden="true">· </i>
                {extensionCode(ext.moduleNo)} · <span>Extension: {ext.title}</span>
              </span>
            </div>
            <div className="r">
              <span className="who">
                operator <b>{callsign}</b>
              </span>
              {live && <ReportProblem course="ops" look="ops" accent={world.accent} place={place} />}
              {live && (
                <Link className="oxt-pf" href="/operators/portfolio">
                  <i aria-hidden="true">←</i>Portfolio
                </Link>
              )}
            </div>
          </div>
          <div className="oxt-flagrow">
            <span className="oxt-xflag">Extension</span>
            <span className="oxt-xopt">Optional · about {ext.minutes} minutes · practice range only</span>
            {!side.open && (
              <button
                id={SIDE_SHOW_ID}
                type="button"
                className="oxt-sidebtn"
                data-kind="show"
                aria-expanded="false"
                aria-controls="oxt-side"
                onClick={() => {
                  side.setOpen(true);
                  requestAnimationFrame(() => document.getElementById(SIDE_HIDE_ID)?.focus());
                }}
              >
                <i aria-hidden="true">☰</i>Show the job, step by step
              </button>
            )}
          </div>
          <StageBar names={names} current={step + 1} />

          {step < 0 && (
            <div className="oxt-dossier">
              <div className="bar" aria-hidden="true" />
              <div className="in">
                <div className="kick">Extension job · {ext.client}</div>
                <h1>{ext.title}</h1>
                <div className="rule" aria-hidden="true" />
                <BriefText ext={ext} />
                <div className="oxt-chips">
                  <span>
                    client <b>{ext.client}</b>
                  </span>
                  <span>
                    target <b>{ext.target}</b>
                  </span>
                  <span>
                    stages <b>{n}</b>
                  </span>
                  <span>
                    hints <b>2 per part</b>
                  </span>
                  <span>
                    then <b>{ext.reflection.length} reflection questions</b>
                  </span>
                </div>
                <div className="go">
                  <button type="button" className="oxt-btn" data-tone="world" onClick={() => setStep(0)}>
                    Start the job →
                  </button>
                  <span>{nextModule ? `optional · Module ${pad(nextModule.no)} is open whenever you are ready` : "optional · take it at your own pace"}</span>
                </div>
              </div>
            </div>
          )}

          {step >= 0 && step < n && (
            <KeepScope key={step} id={`s${step}`}>
              <StageRun
                ext={ext}
                si={step}
                callsign={callsign}
                onCleared={() => setStep(step + 1)}
              />
            </KeepScope>
          )}

          {step === n && (
            <KeepScope id="refl">
              <Reflection
                ext={ext}
                onDone={() => {
                  setStep(n + 1);
                  onFinish?.();
                }}
              />
            </KeepScope>
          )}

          {step > n && <Debrief ext={ext} callsign={callsign} filing={filing} onRetry={onRetry} onPlayAgain={onPlayAgain} next={nextLink} />}
        </main>
        <Side ext={ext} step={step} />
      </div>
    </div>
  );
}
