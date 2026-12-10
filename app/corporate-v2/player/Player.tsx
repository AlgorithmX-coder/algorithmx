"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { BrowserFrame, Coach, TOOLS, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp } from "@/app/corporate-v2/tools";
import type { CourseMapEntry } from "@/app/ai-cleared/engine/ClearedPlayer";
import { COURSES } from "@/app/ai-cleared/engine/courses";
import {
  fill,
  practisesOf,
  resolveTrack,
  TRACK_LABEL,
  type DataClass,
  type FirmView,
  type ModuleManifest,
  type Phase,
  type ProveItem,
  type Tool,
  type Track,
  type Verdict,
} from "@/app/ai-cleared/engine/types";
import { FLUENT_LABEL, type FluentVerdict } from "@/app/ai-fluent/engine/grading";
import { buildScreens, initialIndex, practiseSub, startOf, type V2Screen } from "./screens";
import { drawProve, isRight, scoreProve, stableProve } from "./prove";
import { bestOfFluent, bestOfVerdict, screenBody, sendAttempt, sendScreen } from "./progress";
import { useLearnerTool } from "./tool";
import { learnView, type LearnCoach, type LearnState } from "./learn/Learn";
import { practiceEntry } from "./practice/registry";
import type { PracticeCoach, PracticeProps, PracticeResult } from "./practice/types";
import CircuitField from "@/app/ai-cleared/CircuitField";
import ClearedLockup from "@/app/ai-cleared/ClearedLockup";
import "./player.css";

/* The v2 course player. Reads the same manifests as the live player
 * (app/ai-cleared/engine/ClearedPlayer.tsx, not edited) and runs a module
 * Learn -> Practise -> Prove -> result inside the approved Workstation:
 * the real software on the left, every word the course says in the coach
 * strip on the right. Same screens in the same order, same content, same
 * marking, same pass marks, same progress calls. See README.md. */

export type V2PlayerProps = {
  manifest: ModuleManifest;
  track: Track;
  firm: FirmView;
  /* The firm-level tool the live route works out (defaultToolFor). The
   * learner's own pick (cv2:tool) wins over it. */
  firmTool?: Tool;
  /* The tool saved on the learner's account (AI Fluent, asked on the first
   * visit). When set it wins over both, so an old pick left in this
   * browser can never override it. */
  accountTool?: Tool;
  learnerName: string;
  courseMap: CourseMapEntry[];
  /* Resume point from ModuleProgress: the start of that phase. */
  initialPhase?: Phase;
  /* False in a dev preview: nothing is saved, every reply is scripted. */
  live: boolean;
  /* Where Course and "Back to your course" go. Default: the course home. */
  exitHref?: string;
  /* Where the tool chip's "Change" goes: the tool picker. */
  pickerHref?: string;
};

const PHASE_ORDER: Phase[] = ["learn", "practise", "prove", "done"];

export default function Player({ manifest, track, firm, firmTool, accountTool, learnerName, courseMap, initialPhase, live, exitHref, pickerHref = "/dev/corporate-v2" }: V2PlayerProps) {
  const router = useRouter();
  const { block, track: usedTrack } = useMemo(() => resolveTrack(manifest, track), [manifest, track]);
  const practises = useMemo(() => practisesOf(block), [block]);
  const tool = useLearnerTool(firmTool, accountTool);
  const ctx = useMemo(() => ({ firm, tool }), [firm, tool]);
  const t = useCallback((s: string) => fill(s, ctx), [ctx]);
  const names = firm.classNames;
  const course = manifest.course ?? "ai-cleared";
  const courseDef = COURSES[course];
  const isFinal = !!manifest.final;
  const doneWord = course === "ai-cleared" ? "cleared" : "done";
  const exit = exitHref ?? courseDef.home;

  /* the prove set: drawn once per attempt, held in state. The draw is
   * random, so it happens after mount: the server and the first client
   * render share the authored order (no hydration mismatch for a learner
   * who resumes on Prove), and the items stay hidden until drawn. */
  const [proveSet, setProveSet] = useState<ProveItem[]>(() => stableProve(manifest, block.prove));
  const [proveAnswers, setProveAnswers] = useState<(string | null)[]>(() => proveSet.map(() => null));
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const fresh = drawProve(manifest, block.prove);
    setProveSet(fresh);
    setProveAnswers(fresh.map(() => null));
    setDrawn(true);
  }, [manifest, block]);
  const { correct, passed } = scoreProve(proveSet, proveAnswers, manifest.passMark);

  const screens = useMemo<V2Screen[]>(() => buildScreens(manifest, practises, proveSet.length, firm), [manifest, practises, proveSet.length, firm]);
  const [cur, setCur] = useState(() => initialIndex(buildScreens(manifest, practises, proveSet.length, firm), initialPhase));
  const screen = screens[Math.min(cur, screens.length - 1)];

  const [learnState, setLearnState] = useState<Record<number, LearnState>>({});
  const [practiceCoach, setPracticeCoach] = useState<PracticeCoach | null>(null);
  const [learnCoach, setLearnCoach] = useState<LearnCoach | null>(null);
  const [bestVerdict, setBestVerdict] = useState<Verdict | undefined>(undefined);
  const [bestFluent, setBestFluent] = useState<FluentVerdict | undefined>(undefined);

  /* ---- persistence: the live player's calls, scores and places only ---- */
  useEffect(() => {
    sendScreen(
      live,
      screenBody({
        course,
        module: manifest.n,
        phase: screen.phase,
        legacyScreen: screen.legacy,
        bestVerdict,
        bestFluent,
        result: screen.kind === "result" ? { proveScore: correct, proveTotal: proveSet.length, completed: passed } : undefined,
      }),
    );
    /* a new screen starts the coach and the page at the top */
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
    document.querySelector(".cvp-page")?.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur]);

  const go = useCallback(
    (i: number) => {
      setPracticeCoach(null);
      setLearnCoach(null);
      setCur(Math.max(0, Math.min(screens.length - 1, i)));
    },
    [screens.length],
  );
  const next = useCallback(() => go(cur + 1), [go, cur]);
  const back = useCallback(() => go(cur - 1), [go, cur]);

  const retryProve = () => {
    const fresh = drawProve(manifest, block.prove);
    setProveSet(fresh);
    setProveAnswers(fresh.map(() => null));
    go(startOf(screens, "prove"));
  };

  /* ---- what a practice gets ---- */
  const onComplete = useCallback(
    (r: PracticeResult) => {
      if (r.bestVerdict) setBestVerdict((v) => bestOfVerdict(v, r.bestVerdict));
      if (r.bestFluent) setBestFluent((v) => bestOfFluent(v, r.bestFluent));
      go(cur + 1);
    },
    [go, cur],
  );
  const recordAttempt = useCallback<PracticeProps["recordAttempt"]>((b) => sendAttempt(live, { type: "attempt", course, module: manifest.n, ...b }), [live, course, manifest.n]);

  /* ---- the coach's fixed parts ---- */
  const phaseIdx = PHASE_ORDER.indexOf(screen.phase);
  const learnScreens = screens.filter((s) => s.phase === "learn");
  const learnAt = screens.indexOf(screen) + 1;
  const phases = [
    { key: "learn", label: "Learn", sub: "the idea" },
    { key: "practise", label: "Practise", sub: practises.map(practiseSub).join(", then ") },
    { key: "prove", label: isFinal ? "Final assessment" : "Prove", sub: `${proveSet.length} items, pass at ${manifest.passMark}` },
  ];
  const phaseList = (
    <div className="cvp-phases">
      <span className="cv2-label">This module</span>
      <ul className="cv2-list">
        {phases.map((p, i) => (
          <li key={p.key} className={i < phaseIdx ? "done" : i === phaseIdx ? "now" : ""}>
            <span>
              {p.label}
              <small>{p.sub}</small>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
  const rules = manifest.dock ? (
    manifest.dock.map((sec) => (
      <p key={sec.label}>
        <b>{t(sec.label)}</b>
        {sec.lines.map((line, i) => (
          <span key={i} className="cvp-rule-line">{t(line)}</span>
        ))}
      </p>
    ))
  ) : (
    <>
      <p><b>Approved:</b> {firm.approvedTools.join(", ") || "none listed yet"}.</p>
      {firm.askFirstTools.length > 0 && <p><b>Ask first:</b> {firm.askFirstTools.join(", ")}.</p>}
      <p><b>Not allowed:</b> {firm.bannedTools.join(", ") || "none listed yet"}.</p>
      <p><b>Ask:</b> {firm.contactName}{firm.contactRole ? `, ${firm.contactRole}` : ""}.</p>
      <p className="cvp-classes">
        {(["P", "I", "C", "R"] as DataClass[]).map((c) => <span key={c} className="cvp-cls" data-cls={c}>{names[c]}</span>)}
      </p>
    </>
  );

  /* ---- the screen and the coach ---- */
  let left: ReactNode = null;
  let coach: ReactNode = null;
  let where = `Module ${manifest.n}`;

  if (screen.kind === "learn") {
    const L = manifest.learn[screen.i];
    const st = learnState[screen.i] ?? {};
    const setSt = (patch: LearnState) => setLearnState((all) => ({ ...all, [screen.i]: { ...(all[screen.i] ?? {}), ...patch } }));
    const v = learnView({ L, part: screen.part, parts: screen.parts, firm, names, t, st, setSt, next, learnerName, tool, coach: learnCoach, setCoach: setLearnCoach });
    where = `Module ${manifest.n} · Learn ${learnAt} of ${learnScreens.length}`;
    left = v.page;
    coach = (
      <Coach
        eyebrow={`Module ${manifest.n} · Learn`}
        title={v.coachTitle ?? manifest.title}
        verdict={v.verdict}
        rules={rules}
        hint={v.hint ?? `${learnAt} of ${learnScreens.length}`}
        back={cur > 0 ? back : undefined}
        next={{ label: v.next.label, onClick: v.next.onClick ?? next, disabled: v.next.disabled }}
      >
        {v.coachBody ?? (
          <>
            {L.kind === "intro" && <p className="cv2-p">{t(manifest.promise)}</p>}
            {v.coachNote && <p className="cvp-coach-point">{v.coachNote}</p>}
            {phaseList}
          </>
        )}
      </Coach>
    );
  } else if (screen.kind === "practise") {
    const pr = practises[screen.p];
    const entry = practiceEntry(pr);
    const Comp = entry.component;
    const props: PracticeProps = {
      practise: pr,
      index: screen.p,
      manifest,
      track: usedTrack,
      firm,
      firmName: firm.name,
      learnerName,
      tool,
      fill: t,
      live,
      setCoach: setPracticeCoach,
      recordAttempt,
      onComplete,
      onBack: back,
      exitHref: exit,
    };
    if (entry.ownsShell?.(pr)) return <Comp key={cur} {...props} />;
    where = `Module ${manifest.n} · Practise`;
    left = <Comp key={cur} {...props} />;
    const c = practiceCoach;
    coach = (
      <Coach
        eyebrow={c?.eyebrow ?? `Practise · ${practiseSub(pr)}`}
        title={c?.title ?? manifest.title}
        task={c?.task}
        verdict={c?.verdict}
        rules={rules}
        hint={c?.hint}
        back={c?.back ?? back}
        next={c?.next}
      >
        {c?.children}
      </Coach>
    );
  } else if (screen.kind === "prove" && (!drawn || !proveSet[screen.i])) {
    /* the draw lands straight after mount */
    where = `Module ${manifest.n} · ${isFinal ? "Final assessment" : "Prove"}`;
    left = <article className="cvp-page" aria-busy="true" />;
    coach = <Coach eyebrow={isFinal ? "Final assessment" : "Prove"} title={manifest.title} rules={rules} />;
  } else if (screen.kind === "prove") {
    const q = proveSet[screen.i];
    const picked = proveAnswers[screen.i];
    const last = screen.i === proveSet.length - 1;
    const setAns = (v: string) => setProveAnswers((a) => a.map((x, k) => (k === screen.i ? v : x)));
    const right = isRight(q, picked);
    const sim = q.kind === "choose" ? q.sim : undefined;
    /* The coach carries where you are (its title says the item number); the
     * question page shows only the question. */
    const eyebrow = `${isFinal ? "Final assessment" : "Prove"} · pass at ${manifest.passMark}`;
    where = `Module ${manifest.n} · ${isFinal ? "Final assessment" : "Prove"} ${screen.i + 1} of ${proveSet.length}`;
    if (sim) {
      const tl = TOOLS[sim.tool];
      left = (
        <BrowserFrame tabs={[{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }]} active="tool" initials={learnerName.slice(0, 1).toUpperCase()}>
          <ToolApp tool={sim.tool} tier={sim.tier} firmName={firm.name} learnerName={learnerName} messages={[]} draft="" onDraftChange={() => {}} onSend={() => {}} canSend={false} />
        </BrowserFrame>
      );
    } else {
      left = (
        <article className="cvp-page" data-prove="true">
          <div className="cvp-page-in">
            {q.kind === "classify" ? (
              <>
                <h1 className="cvp-h1">Which class is this?</h1>
                <blockquote className="cvp-stem-quote">&ldquo;{t(q.stem)}&rdquo;</blockquote>
              </>
            ) : (
              <h1 className="cvp-h1 cvp-stem">{t(q.stem)}</h1>
            )}
          </div>
        </article>
      );
    }
    coach = (
      <Coach
        eyebrow={eyebrow}
        title={`Item ${screen.i + 1} of ${proveSet.length}`}
        verdict={
          picked !== null
            ? {
                tone: right ? "ok" : "warn",
                title: right ? "Correct." : q.kind === "classify" ? `It is ${names[q.answer]}.` : "Not quite.",
                body: <p className="cvp-fb-p">{t(q.why)}</p>,
              }
            : null
        }
        rules={rules}
        hint="One pick. You will see the answer straight away."
        next={{ label: last ? "See my result" : "Next item", onClick: next, disabled: picked === null }}
      >
        {sim && <p className="cvp-coach-stem">{t(q.stem)}</p>}
        <div className="cvp-opts" data-variant={q.kind === "choose" ? "text" : "class"} role="group" aria-label={`Item ${screen.i + 1}`}>
          {q.kind === "classify"
            ? q.options.map((o) => {
                const state = picked === null ? "" : o === q.answer ? "right" : o === picked ? "wrong" : "";
                return (
                  <button key={o} type="button" className="cvp-opt" data-state={state} disabled={picked !== null} onClick={() => setAns(o)}>
                    {names[o]}
                  </button>
                );
              })
            : q.options.map((o, oi) => {
                const state = picked === null ? "" : oi === q.answer ? "right" : String(oi) === picked ? "wrong" : "";
                return (
                  <button key={oi} type="button" className="cvp-opt" data-state={state} disabled={picked !== null} onClick={() => setAns(String(oi))}>
                    {t(o)}
                  </button>
                );
              })}
        </div>
      </Coach>
    );
  } else {
    /* the result, worded exactly as ClearedPlayer.tsx lines 2944-3010 */
    const sandbox = practises[0]?.kind === "sandbox";
    const fluent = course === "ai-fluent";
    const clean = bestVerdict === "ok";
    const doneCount = courseMap.filter((m) => m.done || (m.n === manifest.n && passed)).length;
    const total = courseMap.length;
    const courseDone = passed && courseMap.filter((m) => m.available).every((m) => m.done || m.n === manifest.n);
    const nextOpen = !courseMap.some((m) => !m.available) || courseMap.some((m) => m.available && !m.done && m.n !== manifest.n);
    const left2 = courseMap.filter((m) => m.available && !m.done && m.n !== manifest.n);
    const lastInCourse = courseMap.every((m) => m.n <= manifest.n);
    const outro = passed ? manifest.outro : undefined;
    /* The live player stamps "Course complete" on the final module even when
     * other modules are still open; here it says so only when it is true. */
    const stamp = passed ? (isFinal && courseDone ? "Course complete" : `Module ${doneWord}`) : `Not yet ${doneWord}`;
    const lead = passed
      ? isFinal
        ? courseDone
          ? `You passed the final assessment with ${correct} of ${proveSet.length}. Every module is done and the course is complete. It is on your record and your firm's training register.`
          : `You passed the final assessment with ${correct} of ${proveSet.length}. Finish the remaining modules and the course is complete.`
        : fluent
          ? `You answered ${correct} of ${proveSet.length} correctly${bestFluent ? `, and your best practice send scored ${FLUENT_LABEL[bestFluent]}` : ""}. This module is on your record.`
          : sandbox
            ? clean
              ? `You classified ${correct} snippets correctly and sent a cleared prompt in the sandbox. This module's score is on your record.`
              : `You classified ${correct} snippets correctly. Your sandbox send was not fully cleared; a cleared send would lift this to full marks.`
            : courseDone
              ? `You answered ${correct} of ${proveSet.length} correctly. Every module is done, so ${courseDef.name} is complete, and it is on your firm's training register.`
              : `You answered ${correct} of ${proveSet.length} correctly. This module's score is on your record.`
      : `Pass mark is ${manifest.passMark} of ${proveSet.length}. ${isFinal ? "A retake draws a different set of questions." : "Go back over the Learn screens and try again."} Nothing is recorded until you pass.`;
    const hint = passed
      ? isFinal
        ? "Thank you. The habits are the point, and they are yours to keep."
        : courseDone
          ? "That is every module. Thank you: the habits are yours to keep."
          : left2.length && lastInCourse
            ? "The modules you have left are waiting on the course page."
            : nextOpen
              ? "The next module is waiting on the course page."
              : "The next module opens on your course page when it is released."
      : undefined;
    where = `Module ${manifest.n} · Result`;
    left = (
      <article className="cvp-page" data-result={passed ? "pass" : "fail"}>
        <div className="cvp-page-in">
          <span className="cvp-stamp" data-pass={passed ? "true" : "false"}>{stamp}</span>
          <div className="cvp-eyebrow">Module {manifest.n} · {manifest.title}</div>
          <h1 className="cvp-h1">{passed ? (course === "ai-cleared" && !isFinal ? "Cleared, " : "Done, ") : "Not yet, "}{correct} of {proveSet.length}</h1>
          <p className="cvp-lead">{lead}</p>
          {outro && (
            <section className="cvp-outro" aria-label={t(courseDone ? outro.done : outro.pending)}>
              <h2 className="cvp-outro-h">{t(courseDone ? outro.done : outro.pending)}</h2>
              <p className="cvp-outro-lead">{t(outro.lead)}</p>
              <ol className="cvp-outro-list">
                {outro.habits.map((h) => (
                  <li key={h.n}>
                    <span className="cvp-n">{h.n}</span>
                    <span><b>{t(h.title)}</b><small>{t(h.habit)}</small></span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <div className="cvp-label cvp-meter-label">{`Progress through ${courseDef.name}`}</div>
          <div className="cvp-meter"><i style={{ width: `${total ? (doneCount / total) * 100 : 0}%` }} /></div>
          <div className="cvp-meter-sub">{doneCount} of {total} modules{course === "cyber-awareness" ? "" : ` · ${TRACK_LABEL[track]} track`}</div>
        </div>
      </article>
    );
    coach = (
      <Coach
        eyebrow={`Module ${manifest.n} · Result`}
        title={stamp}
        rules={rules}
        hint={hint}
        next={passed ? { label: "Back to your course", onClick: () => router.push(exit) } : { label: isFinal ? "Retake with new questions" : "Try again", onClick: retryProve }}
      >
        {!passed && (
          <button type="button" className="cv2-btn cvp-again" onClick={() => go(0)}>
            Read the Learn screens again
          </button>
        )}
        {phaseList}
      </Coach>
    );
  }

  return (
    <Workstation
      course={courseDef.brand}
      look={course === "ai-cleared" ? "cleared" : undefined}
      mark={course === "ai-cleared" ? <ClearedLockup size={26} /> : undefined}
      backdrop={course === "ai-cleared" ? <CircuitField /> : undefined}
      firm={firm.name}
      where={where}
      steps={3}
      at={phaseIdx}
      tool={course === "cyber-awareness" ? undefined : tool}
      onChangeTool={() => router.push(`${pickerHref}?back=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
      exitHref={exit}
      coach={coach}
    >
      <div className="cvp-screen" key={cur}>
        {left}
      </div>
    </Workstation>
  );
}
