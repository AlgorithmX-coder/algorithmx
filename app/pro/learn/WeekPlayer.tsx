"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { T } from "./tokens";
import ReportProblem from "@/app/components/reportProblem/ReportProblem";
import LessonPlayer from "./LessonPlayer";
import { useResumePoint } from "@/app/lib/useResumePoint";
import { fetchProgressWithRetry, importLegacyDone } from "./legacyDone";
import { proDoneSync } from "./topicDoneSync";
import ProCertificateCta from "./ProCertificateCta";
import { KindChip, KindCounts } from "./stageKinds";
import {
  emptyModuleSave,
  fitSave,
  isModuleFinished,
  isModuleStarted,
  legacyInProgressKeys,
  legacyModuleSave,
  moduleUnit,
  parseSave,
  resumeLabel,
  savedDoneIds,
  type ProModuleSave,
  type TopicSave,
} from "./proSave";
import type { WeekManifest } from "./types";
import { useSavedTopics } from "./useSavedTopics";
import { deepLinkTopic } from "./savedTopics";
import { extensionFor, extensionHref, moduleHref, moduleNumberForId } from "../extensions";
import { PRO_MODULE_COUNT } from "./proCourse";

/* A week is a group of topics. This shell shows the week "map" (the five
 * topics, their status, and what each covers), then hands one topic at a
 * time to the LessonPlayer.
 *
 * Save and resume: the module is the unit the learner opens, so its place
 * (which frame: the map, or a topic on one phase, plus every topic's answers)
 * is kept in their account save (useResumePoint, course "pro", unit = the
 * module id). Opening a part-done module asks first: carry on where you left
 * off, or start this module again. Finished topics are also recorded in
 * ProProgress (/api/pro/progress), which the course hub reads. */

type Status = "done" | "active" | "todo";

function StatusDot({ status, n }: { status: Status; n: number }) {
  if (status === "done") {
    return (
      <span style={{ width: 34, height: 34, borderRadius: 10, background: T.greenSoft, border: `1px solid ${T.green}`, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 13l4 4L19 7" /></svg>
      </span>
    );
  }
  const cyan = status === "active";
  return (
    <span style={{ width: 34, height: 34, borderRadius: 10, background: cyan ? T.cyanSoft : T.panel, border: `1px solid ${cyan ? T.cyan : T.edge}`, color: cyan ? T.cyan : T.faint, fontFamily: T.mono, fontWeight: 700, fontSize: 14, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{n}</span>
  );
}

/* Spoken module briefing / recap player. A warm narrator reads a plain-English
 * brief (intro, on the module map) and recap (outro, on the completion screen).
 * Pure <audio>: play/pause, elapsed time and a progress bar. Optional per
 * module; renders nothing unless a clip URL is set. Mirrors the Cyber Ops
 * BriefingAudio, themed to the Pro learn palette. */
function BriefingAudio({ src, kind, blurb, accent, activeRef }: { src: string; kind: "briefing" | "recap"; blurb?: string; accent: string; activeRef?: React.MutableRefObject<HTMLAudioElement | null> }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  // Once the listener presses the button themselves, the clip is theirs: nothing starts it again.
  const hands = useRef(false);
  const btn = useRef<HTMLButtonElement | null>(null);
  // Finished clips sit paused at their own end, so a bare .play() replays nothing
  // audible - rewind first so the listener can always hear it again.
  const toggle = () => { const a = ref.current; if (!a) return; hands.current = true; if (a.paused) { if (a.ended) a.currentTime = 0; a.play().catch(() => {}); } else a.pause(); };
  // The clip starts by itself when its screen opens. A browser may refuse sound
  // before the first tap or key on a page; then it starts on that first one.
  useEffect(() => {
    const a = ref.current; if (!a) return;
    let started = false;
    const stop = () => { window.removeEventListener("pointerdown", onFirst, true); window.removeEventListener("keydown", onFirst, true); };
    const start = () => { if (started || hands.current) return; a.play().then(() => { started = true; stop(); }).catch(() => {}); };
    function onFirst(e: Event) { if (hands.current) { stop(); return; } if (btn.current && e.target instanceof Node && btn.current.contains(e.target)) { stop(); return; } start(); }
    window.addEventListener("pointerdown", onFirst, true);
    window.addEventListener("keydown", onFirst, true);
    start();
    return () => { stop(); a.pause(); };
  }, [src]);
  const pct = dur > 0 ? (cur / dur) * 100 : 0;
  const fmt = (s: number) => { if (!isFinite(s) || s < 0) return "0:00"; const m = Math.floor(s / 60); const r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, "0")}`; };
  const label = kind === "briefing" ? "Module briefing" : "Module recap";
  const status = playing ? "playing, press to pause" : ended ? "press to replay" : "press play to listen";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "13px 15px", borderRadius: 14, background: `linear-gradient(140deg, ${accent}1f, ${T.panel})`, border: `1px solid ${accent}44` }}>
      <audio ref={ref} src={src} preload="auto" onPlay={() => { const other = activeRef?.current; if (other && other !== ref.current && !other.paused) other.pause(); if (activeRef) activeRef.current = ref.current; setPlaying(true); setEnded(false); }} onPause={() => setPlaying(false)} onEnded={() => { setPlaying(false); setEnded(true); }} onTimeUpdate={(e) => setCur(e.currentTarget.currentTime)} onLoadedMetadata={(e) => setDur(e.currentTarget.duration)} />
      <button ref={btn} onClick={toggle} aria-label={playing ? `Pause the ${label.toLowerCase()}` : ended ? `Replay the ${label.toLowerCase()}` : `Play the ${label.toLowerCase()}`} style={{ flexShrink: 0, width: 46, height: 46, borderRadius: "50%", border: "none", background: accent, color: T.bg, fontSize: 15, fontWeight: 700, cursor: "pointer", display: "grid", placeItems: "center", boxShadow: `0 0 18px -4px ${accent}`, boxSizing: "border-box", paddingLeft: playing || ended ? 0 : 3 }}>{playing ? "❚❚" : ended ? "↻" : "▶"}</button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={{ fontFamily: T.mono, fontSize: 10, letterSpacing: ".16em", textTransform: "uppercase", fontWeight: 700, color: accent }}>{label} &middot; {status}</span>
          <span style={{ fontFamily: T.mono, fontSize: 10.5, color: T.faint }}>{fmt(cur)} / {fmt(dur)}</span>
        </div>
        {blurb && <div style={{ fontSize: 12.5, color: T.muted, lineHeight: 1.45, marginTop: 3 }}>{blurb}</div>}
        <div style={{ marginTop: 8, height: 4, borderRadius: 999, background: T.panelSoft, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 999, transition: "width .15s linear" }} />
        </div>
      </div>
    </div>
  );
}

/* The full screen a part-done module opens on. Nothing else is mounted
 * behind it (no briefing audio, no lesson), and there is no close, no Esc and
 * no click-away: one of the two buttons decides. */
function ResumeScreen({ moduleLabel, title, label, onCarryOn, onStartAgain }: {
  moduleLabel: string;
  title: string;
  label: string;
  onCarryOn: () => void;
  onStartAgain: () => void;
}) {
  const primary = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { primary.current?.focus(); }, []);
  return (
    <div className="pro-resume" role="dialog" aria-modal="true" aria-labelledby="pro-resume-title" aria-describedby="pro-resume-where">
      <style>{`
        .pro-resume { position: fixed; inset: 0; z-index: 60; overflow-y: auto; display: flex; align-items: center; justify-content: center; padding: 32px 16px;
          color: ${T.body}; font-family: ${T.sans};
          background:
            radial-gradient(1100px 560px at 50% -8%, rgba(139,109,255,0.16), transparent 60%),
            radial-gradient(820px 460px at 90% 2%, rgba(53,214,240,0.09), transparent 55%),
            ${T.bg}; }
        .pro-resume :focus-visible { outline: 2px solid ${T.cyan}; outline-offset: 3px; }
        .pro-resume-card { width: 100%; max-width: 560px; background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 18px; padding: 34px 32px 30px; box-shadow: 0 24px 60px rgba(0,0,0,0.45); }
        .pro-resume-brand { display: flex; align-items: center; gap: 10px; margin-bottom: 26px; }
        .pro-resume-brand b { font-family: ${T.display}; font-weight: 700; font-size: 15px; letter-spacing: 0.07em; color: ${T.ink}; }
        .pro-resume-brand span { font-family: ${T.mono}; font-size: 11px; color: ${T.muted}; }
        .pro-resume-kicker { display: inline-flex; align-items: center; gap: 9px; font-family: ${T.mono}; font-size: 11px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: ${T.primary}; margin-bottom: 14px; }
        .pro-resume-dot { width: 6px; height: 6px; border-radius: 50%; background: ${T.primary}; box-shadow: 0 0 10px ${T.primary}; }
        .pro-resume-h1 { font-family: ${T.display}; font-size: 32px; font-weight: 700; line-height: 1.15; letter-spacing: -0.01em; margin: 0 0 14px; color: ${T.ink}; text-wrap: balance; }
        .pro-resume-where { font-size: 17px; line-height: 1.6; color: ${T.muted}; margin: 0 0 28px; }
        .pro-resume-where b { color: ${T.ink}; font-weight: 700; }
        .pro-resume-actions { display: flex; flex-direction: column; align-items: stretch; gap: 12px; }
        .pro-resume-go { display: inline-flex; align-items: center; justify-content: center; gap: 10px; font-family: ${T.display}; font-size: 17px; font-weight: 700; color: #fff; background: linear-gradient(135deg, ${T.primary}, ${T.cyan}); border: none; border-radius: 12px; padding: 16px 26px; cursor: pointer; box-shadow: 0 8px 26px rgba(139,109,255,0.34); transition: transform 160ms ease, box-shadow 160ms ease; }
        .pro-resume-go:hover { transform: translateY(-1px); box-shadow: 0 12px 32px rgba(139,109,255,0.44); }
        .pro-resume-again { align-self: center; font-family: ${T.display}; font-size: 14px; font-weight: 700; color: ${T.muted}; background: transparent; border: 1px solid ${T.edge}; border-radius: 10px; padding: 10px 20px; cursor: pointer; }
        .pro-resume-again:hover { color: ${T.ink}; border-color: ${T.faint}; }
        @media (prefers-reduced-motion: reduce) { .pro-resume-go { transition: none; } .pro-resume-go:hover { transform: none; } }
        @media (max-width: 520px) { .pro-resume-card { padding: 26px 20px 24px; } .pro-resume-h1 { font-size: 26px; } .pro-resume-where { font-size: 16px; } }
      `}</style>
      <div className="pro-resume-card">
        <div className="pro-resume-brand"><b>CYBER PRO</b><span>{moduleLabel}</span></div>
        <div className="pro-resume-kicker"><span className="pro-resume-dot" />Welcome back</div>
        <h1 id="pro-resume-title" className="pro-resume-h1">{title}</h1>
        <p id="pro-resume-where" className="pro-resume-where">Last time you were on <b>{label}</b>.</p>
        <div className="pro-resume-actions">
          <button ref={primary} type="button" className="pro-resume-go" data-resume="carry-on" onClick={onCarryOn}>
            Carry on where you left off
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
          <button type="button" className="pro-resume-again" data-resume="start-again" onClick={onStartAgain}>Start this module again</button>
        </div>
      </div>
    </div>
  );
}

export default function WeekPlayer({ week }: { week: WeekManifest }) {
  // The briefing and the recap both autoplay on their own screen, but both can be
  // mounted together on the completion screen: this is the one clip actually
  // sounding right now, so starting either one pauses the other.
  const activeBriefing = useRef<HTMLAudioElement | null>(null);
  const unit = moduleUnit(week);
  const { status: rpStatus, point: rpPoint, save: rpSave, clear: rpClear } = useResumePoint<ProModuleSave>("pro", unit, {
    // Today's learners mid-module have their place in this browser only:
    // bring it into the account the first time, then drop the browser copy
    // (finished topics are copied by importLegacyDone below).
    legacy: () => {
      try {
        const s = legacyModuleSave(week, localStorage);
        return s ? { state: s, label: resumeLabel(week, s) } : null;
      } catch { return null; }
    },
    dropLegacy: () => {
      try { for (const k of legacyInProgressKeys(week, localStorage)) localStorage.removeItem(k); } catch { /* ignore */ }
    },
  });

  /* The working place: which frame is open and every topic's answers. */
  const [save, setSave] = useState<ProModuleSave>(emptyModuleSave);
  const active = save.at;
  /* Topics finished according to the account (ProProgress), plus any finished
   * in this browser that are still on their way to it; null until read. */
  const [serverDone, setServerDone] = useState<Set<string> | null>(null);
  /* Set once the learner has answered the resume screen. */
  const [decided, setDecided] = useState(false);
  /* The topic "Carry on" reopened, so it can bring the exact question into view. */
  const [resumedTopic, setResumedTopic] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const posted = useRef<Set<string>>(new Set());
  /* The topics the learner saved to come back to, for the Save stars. */
  const saved = useSavedTopics();
  /* This module's optional Extension, if it has one, and whether the learner
   * has finished it (app/pro/extensions; never counted in readiness). */
  const moduleN = moduleNumberForId(week.id);
  const ext = moduleN ? extensionFor(moduleN) : null;
  const [extDone, setExtDone] = useState(false);
  useEffect(() => {
    if (!ext) return;
    let live = true;
    fetch("/api/pro/extension")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { done?: number[] | null } | null) => { if (live && d?.done) setExtDone(d.done.includes(ext.module)); })
      .catch(() => {});
    return () => { live = false; };
  }, [ext]);
  /* A link straight to one topic (?topic=m5t3, from Saved topics on the
   * course home): which topic of this module, or null for none. Read once in
   * the browser (undefined on the server, where the module only shows its
   * loading frame), so nothing opens before it is known. */
  const [linkTopic] = useState<number | null | undefined>(() => {
    if (typeof window === "undefined") return undefined;
    try { return deepLinkTopic(week.topics.map((t) => t.id), window.location.search); } catch { return null; }
  });

  // Finished topics from the account, after copying any old browser-only ones,
  // plus any finished here that the account has not confirmed yet (they are
  // sent again now: topicDoneSync.ts).
  /* The opaque account tag, so the first-visit tour is remembered per account on this device. */
  const [account, setAccount] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    (async () => {
      await importLegacyDone();
      const progress = await fetchProgressWithRetry();
      if (!live) return;
      const sync = proDoneSync();
      if (progress) sync.setAccount(progress.account);
      setAccount(progress?.account ?? null);
      const onAccount = (progress?.done ?? []).filter((id) => week.topics.some((t) => t.id === id));
      onAccount.forEach((id) => posted.current.add(id));
      const ids = new Set([...onAccount, ...sync.pending(week.id).filter((id) => week.topics.some((t) => t.id === id))]);
      setServerDone(ids);
    })();
    return () => { live = false; };
  }, [week.topics, week.id]);

  const doneIds = useMemo(() => {
    const out = new Set<string>(serverDone ?? []);
    for (const id of savedDoneIds(save)) out.add(id);
    return week.topics.map((t) => t.id).filter((id) => out.has(id));
  }, [serverDone, save, week.topics]);
  const finished = isModuleFinished(week, doneIds);

  /* What opening the module shows, once both the account save and the
   * finished topics are known: "ask" for a module started but not finished
   * (the resume screen), otherwise straight in. */
  const pending = useMemo(() => (rpPoint ? parseSave(rpPoint.state) : null), [rpPoint]);
  const pendingDone = useMemo(
    () => week.topics.filter((t) => serverDone?.has(t.id) || pending?.topics[t.id]?.phase === "done").map((t) => t.id),
    [week.topics, serverDone, pending],
  );
  const shouldAsk = isModuleStarted(pending) && !isModuleFinished(week, pendingDone);
  const linkPending = linkTopic === undefined || (linkTopic !== null && !decided);
  const gate: "loading" | "ask" | "open" =
    rpStatus !== "ready" || serverDone === null || linkPending ? "loading" : !decided && shouldAsk ? "ask" : "open";

  // A finished (or never really started) module keeps no save.
  useEffect(() => {
    if (gate === "open" && !decided && rpPoint) void rpClear();
  }, [gate, decided, rpPoint, rpClear]);

  /* Open the overview and each topic at the top. Switching between the topic
   * map and a lesson is a state change, not a route change, so the window
   * would otherwise keep whatever scroll position it had. */
  useEffect(() => { window.scrollTo(0, 0); }, [active, gate]);

  /* Keep the account save in step with every change: each move to a new
   * frame, each answer and each keystroke of a draft. It is sent straight from
   * the click or keystroke (not after a later render), so even a tab closed a
   * moment after the last click has it: the shared save sends only the newest
   * place and sends it once more with keepalive as the tab hides or closes. A
   * finished module clears its save. */
  const saveRef = useRef(save);
  const serverDoneRef = useRef(serverDone);
  const gateRef = useRef(gate);
  useLayoutEffect(() => {
    serverDoneRef.current = serverDone;
    gateRef.current = gate;
  });
  const lastWritten = useRef<string | null>(null);
  const persist = useCallback((next: ProModuleSave) => {
    saveRef.current = next;
    if (gateRef.current !== "open") return;
    const done = new Set<string>(serverDoneRef.current ?? []);
    for (const id of savedDoneIds(next)) done.add(id);
    const doneCount = week.topics.filter((t) => done.has(t.id)).length;
    if (isModuleFinished(week, done)) {
      if (lastWritten.current !== "cleared") { lastWritten.current = "cleared"; void rpClear(); }
      return;
    }
    if (!isModuleStarted(next)) return;
    const full = JSON.stringify(next) + "|" + doneCount;
    if (full === lastWritten.current) return;
    lastWritten.current = full;
    rpSave(fitSave(next), resumeLabel(week, next, doneCount));
  }, [week, rpSave, rpClear]);

  // Catch-up for changes that do not come from a click (the finished topics
  // arriving, the gate opening): always the newest place, never an older one.
  useEffect(() => { persist(saveRef.current); }, [gate, save, serverDone, persist]);

  /* Opened by a link to one topic: go straight into it, keeping every answer
   * already saved for this module (the same as carrying on, at that topic),
   * and take the topic off the address so a reload is an ordinary visit. */
  useEffect(() => {
    if (decided || typeof linkTopic !== "number" || rpStatus !== "ready" || serverDone === null) return;
    const opened = { ...(pending ?? emptyModuleSave()), at: linkTopic };
    // The ref first: the topic reports its place as it mounts, and that must build on this save.
    saveRef.current = opened;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opened once, when both saves have arrived; the same steps as Carry on
    setSave(opened);
    setResumedTopic(null);
    setDecided(true);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("topic");
      window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
    } catch { /* the address keeps the topic; harmless */ }
  }, [decided, linkTopic, rpStatus, serverDone, pending]);

  const setActive = useCallback((i: number | null) => {
    setResumedTopic(null);
    const cur = saveRef.current;
    if (cur.at === i) return;
    const next = { ...cur, at: i };
    setSave(next);
    persist(next);
  }, [persist]);

  const onTopicSave = useCallback((id: string, cp: TopicSave) => {
    const cur = saveRef.current;
    const prev = cur.topics[id];
    if (!(prev && JSON.stringify(prev) === JSON.stringify(cp))) {
      const next = { ...cur, topics: { ...cur.topics, [id]: cp } };
      setSave(next);
      persist(next);
    }
    // A finished topic goes onto the account through a queue that keeps it in
    // this browser until the server confirms it, retrying meanwhile.
    if (cp.phase === "done" && !posted.current.has(id)) {
      posted.current.add(id);
      proDoneSync().markDone(week.id, id);
    }
  }, [week.id, persist]);

  /* Start this module again: wipe its saved place and open it fresh (at the
   * module page, or at a topic). Topics already finished stay finished: they
   * live in ProProgress, which this never touches, so readiness never drops. */
  const startAgain = useCallback((openAt: number | null = null) => {
    lastWritten.current = null;
    void rpClear();
    saveRef.current = { ...emptyModuleSave(), at: openAt };
    setSave(saveRef.current);
    setResumedTopic(null);
    setDecided(true);
  }, [rpClear]);

  const carryOn = useCallback(() => {
    const p = pending ?? emptyModuleSave();
    saveRef.current = p;
    setSave(p);
    setResumedTopic(p.at);
    setDecided(true);
  }, [pending]);

  const totalMins = useMemo(() => week.topics.reduce((s, t) => s + t.minutes, 0), [week.topics]);
  const doneCount = doneIds.length;
  const allDone = finished;
  const startedIds = week.topics
    .map((t) => t.id)
    .filter((id) => !doneIds.includes(id) && save.topics[id] && save.topics[id].phase !== "intro");
  const nextIdx = week.topics.findIndex((t) => !doneIds.includes(t.id));
  const resumeIdx = nextIdx === -1 ? 0 : nextIdx;

  const statusOf = (topicId: string, i: number): Status => {
    if (doneIds.includes(topicId)) return "done";
    if (i === resumeIdx || startedIds.includes(topicId)) return "active";
    return "todo";
  };

  if (gate === "loading") {
    // Nothing shows, plays or talks until we know whether to ask.
    return <div aria-busy="true" style={{ minHeight: "100vh", background: T.bg }} />;
  }

  if (gate === "ask") {
    const p = pending ?? emptyModuleSave();
    return (
      <ResumeScreen
        moduleLabel={week.weekLabel}
        title={week.title}
        label={resumeLabel(week, p, pendingDone.length)}
        onCarryOn={carryOn}
        onStartAgain={() => startAgain()}
      />
    );
  }

  if (active !== null && week.topics[active]) {
    const topic = week.topics[active];
    return (
      <LessonPlayer
        key={topic.id}
        lesson={topic}
        topicIndex={active}
        topicCount={week.topics.length}
        weekTitle={week.title}
        initial={save.topics[topic.id] ?? null}
        onSave={(cp) => onTopicSave(topic.id, cp)}
        resumed={resumedTopic === active}
        onComplete={() => {
          const next = active + 1;
          if (next < week.topics.length) setActive(next);
          else setActive(null);
        }}
        onExit={() => setActive(null)}
        tourAccount={account}
        saved={saved}
        /* the contents list: every topic of the module, any of which can be opened, as on the module page */
        contents={week.topics.map((t) => ({ id: t.id, title: t.title, done: doneIds.includes(t.id), started: startedIds.includes(t.id) }))}
        onOpenTopic={setActive}
      />
    );
  }

  return (
    <div className="pro-week">
      <style>{`
        .pro-week { min-height: 100vh; color: ${T.body}; font-family: ${T.sans};
          background:
            radial-gradient(1100px 560px at 50% -8%, rgba(139,109,255,0.13), transparent 60%),
            radial-gradient(820px 460px at 90% 2%, rgba(53,214,240,0.08), transparent 55%),
            ${T.bg}; }
        .pro-week :focus-visible { outline: 2px solid ${T.cyan}; outline-offset: 2px; }
        .pro-week-shell { max-width: 860px; margin: 0 auto; padding: 20px 24px 90px; }
        .pro-week-head { display: flex; align-items: center; gap: 12px; padding: 6px 0 18px; border-bottom: 1px solid ${T.edge}; }
        .pro-week-eyebrow { display: inline-flex; align-items: center; gap: 9px; font-family: ${T.mono}; font-size: 11px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: ${T.primary}; margin-bottom: 15px; }
        .pro-week-eyebrow-dot { width: 6px; height: 6px; border-radius: 50%; background: ${T.primary}; box-shadow: 0 0 10px ${T.primary}; }
        .pro-week-h1 { font-family: ${T.display}; font-size: 40px; font-weight: 700; line-height: 1.12; letter-spacing: -0.01em; margin: 0 0 14px; color: ${T.ink}; text-wrap: balance; }
        .pro-week-intro { font-size: 18px; line-height: 1.6; color: ${T.muted}; max-width: 62ch; margin: 0 0 22px; }
        .pro-week-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; font-size: 13px; color: ${T.muted}; margin-bottom: 6px; }
        .pro-week-meta b { color: ${T.ink}; }
        .pro-week-sep { width: 3px; height: 3px; border-radius: 50%; background: ${T.faint}; }
        .pro-progress-track { height: 7px; border-radius: 99px; background: ${T.panel}; border: 1px solid ${T.edge}; overflow: hidden; margin: 14px 0 4px; }
        .pro-progress-fill { height: 100%; border-radius: 99px; background: linear-gradient(90deg, ${T.primary}, ${T.cyan}); transition: width 300ms ease; }

        .pro-topics { list-style: none; margin: 26px 0 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
        .pro-topic { width: 100%; text-align: left; display: flex; gap: 16px; align-items: flex-start; background: ${T.panel}; border: 1px solid ${T.edge}; border-radius: 14px; padding: 16px 18px; cursor: pointer; transition: border-color 150ms ease, background 150ms ease, transform 150ms ease; }
        .pro-topic:hover { border-color: ${T.primary}; background: ${T.bgRaise}; }
        .pro-topic-title { font-family: ${T.display}; font-size: 17px; font-weight: 700; color: ${T.ink}; line-height: 1.3; }
        .pro-topic-sub { font-size: 14px; line-height: 1.5; color: ${T.muted}; margin-top: 4px; max-width: 58ch; }
        .pro-topic-tags { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
        .pro-topic-tag { font-family: ${T.mono}; font-size: 10.5px; letter-spacing: 0.04em; color: ${T.muted}; background: ${T.panelSoft}; border: 1px solid ${T.edge}; border-radius: 6px; padding: 3px 8px; }
        .pro-topic-meta { display: flex; align-items: center; gap: 8px; margin-top: 10px; font-family: ${T.mono}; font-size: 11px; color: ${T.faint}; }
        .pro-topic-status { font-family: ${T.mono}; font-size: 10px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; padding: 3px 8px; border-radius: 6px; }

        .pro-week-cta { display: inline-flex; align-items: center; gap: 10px; font-family: ${T.display}; font-size: 16px; font-weight: 700; color: #fff; background: linear-gradient(135deg, ${T.primary}, ${T.cyan}); border: none; border-radius: 12px; padding: 15px 28px; cursor: pointer; box-shadow: 0 8px 26px rgba(139,109,255,0.34); transition: transform 160ms ease, box-shadow 160ms ease; }
        .pro-week-cta:hover { transform: translateY(-1px); box-shadow: 0 12px 32px rgba(139,109,255,0.44); }
        .pro-week-done { background: ${T.greenSoft}; border: 1px solid ${T.green}66; border-radius: 14px; padding: 18px 20px; margin-bottom: 22px; }
        /* the optional Extension: a dashed sixth row after the topics, and the choice once the module is finished */
        .pro-topic-x { border: 1.5px dashed ${T.amber}99; background: linear-gradient(120deg, ${T.amberSoft}, ${T.panel} 60%); text-decoration: none; color: inherit; }
        a.pro-topic-x:hover { border-color: ${T.amber}; background: linear-gradient(120deg, rgba(255,180,84,0.16), ${T.bgRaise} 60%); }
        div.pro-topic-x { cursor: default; }
        .pro-x-dot { width: 34px; height: 34px; border-radius: 10px; flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center; background: ${T.amberSoft}; border: 1px solid ${T.amber}; color: ${T.amber}; font-family: ${T.mono}; font-size: 17px; font-weight: 700; }
        .pro-x-dot[data-done] { background: ${T.greenSoft}; border-color: ${T.green}; color: ${T.green}; }
        .pro-choice { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin: 4px 0 18px; }
        .pro-choice-card { display: flex; flex-direction: column; gap: 6px; border-radius: 12px; padding: 15px 16px; background: ${T.panel}; border: 1px solid ${T.edge}; }
        .pro-choice-card[data-kind="ext"] { border: 1.5px dashed ${T.amber}99; background: linear-gradient(120deg, ${T.amberSoft}, ${T.panel} 70%); }
        .pro-choice-k { font-family: ${T.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: ${T.cyan}; }
        .pro-choice-card[data-kind="ext"] .pro-choice-k { color: ${T.amber}; }
        .pro-choice-t { font-family: ${T.display}; font-size: 17px; font-weight: 700; color: ${T.ink}; line-height: 1.25; }
        .pro-choice-p { font-size: 13.5px; color: ${T.muted}; line-height: 1.5; margin: 0; flex: 1; }
        .pro-choice-go { align-self: flex-start; margin-top: 6px; display: inline-flex; align-items: center; gap: 8px; font-family: ${T.display}; font-size: 14px; font-weight: 700; text-decoration: none; border-radius: 10px; padding: 10px 18px; }
        .pro-choice-go[data-kind="next"] { color: #fff; background: linear-gradient(135deg, ${T.primary}, ${T.cyan}); }
        .pro-choice-go[data-kind="ext"] { color: ${T.bg}; background: ${T.amber}; }
        @media (max-width: 640px) { .pro-choice { grid-template-columns: 1fr; } }
        @media (prefers-reduced-motion: reduce) { .pro-topic, .pro-week-cta { transition: none; } .pro-week-cta:hover { transform: none; } }
        @media (max-width: 520px) { .pro-week-h1 { font-size: 30px; } }
      `}</style>

      <div className="pro-week-shell">
        <header className="pro-week-head" style={{ justifyContent: "space-between", flexWrap: "wrap", rowGap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontFamily: T.display, fontWeight: 700, fontSize: 16, letterSpacing: "0.07em", color: T.ink, whiteSpace: "nowrap" }}>CYBER PRO</span>
            <span style={{ fontFamily: T.mono, fontSize: 11, color: T.muted, whiteSpace: "nowrap" }}>{week.weekLabel}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <ReportProblem course="pro" look="pro" accent={T.primary} compact="word" place={() => `${week.weekLabel}: ${week.title}, the list of topics`} />
          <a href="/pro/course" style={{ display: "inline-flex", alignItems: "center", gap: 7, fontFamily: T.mono, fontSize: 11, fontWeight: 600, letterSpacing: "0.06em", color: T.muted, textDecoration: "none", whiteSpace: "nowrap" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
            All modules
          </a>
          </div>
        </header>

        <main style={{ marginTop: 34 }}>
          <div className="pro-week-eyebrow"><span className="pro-week-eyebrow-dot" />{week.act}</div>
          <h1 className="pro-week-h1">{week.title}</h1>
          <p className="pro-week-intro">{week.intro}</p>

          {week.briefing?.introAudio && (
            <div style={{ margin: "0 0 22px", maxWidth: "62ch" }}>
              <BriefingAudio src={week.briefing.introAudio} kind="briefing" blurb={week.briefing.introBlurb} accent={T.primary} activeRef={activeBriefing} />
            </div>
          )}

          <div className="pro-week-meta">
            <span><b>{week.topics.length} topics</b></span>
            <span className="pro-week-sep" />
            <span><b>~{Math.round(totalMins / 60 * 10) / 10} hrs</b> total</span>
            <span className="pro-week-sep" />
            <span><b>{doneCount} / {week.topics.length}</b> done</span>
          </div>
          <div className="pro-progress-track"><div className="pro-progress-fill" style={{ width: `${(doneCount / week.topics.length) * 100}%` }} /></div>

          {startedIds.length > 0 && (
            <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
              {!confirmReset ? (
                <button onClick={() => setConfirmReset(true)} style={{ background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: T.mono, fontSize: 12, color: T.faint, textDecoration: "underline", textUnderlineOffset: 3 }}>Start over</button>
              ) : (
                <>
                  <span style={{ color: T.muted }}>Start this module again? Topics you finished stay finished.</span>
                  <button onClick={() => { startAgain(); setConfirmReset(false); }} style={{ fontFamily: T.mono, fontSize: 12, fontWeight: 700, color: T.red, background: T.redSoft, border: `1px solid ${T.red}55`, borderRadius: 6, padding: "3px 10px", cursor: "pointer" }}>Yes, start again</button>
                  <button onClick={() => setConfirmReset(false)} style={{ fontFamily: T.mono, fontSize: 12, color: T.muted, background: "transparent", border: "none", cursor: "pointer" }}>Cancel</button>
                </>
              )}
            </div>
          )}

          {allDone && (
            <div className="pro-week-done" style={{ marginTop: 22 }}>
              <style>{`
                @keyframes cyproPop { 0%{transform:scale(0.4);opacity:0} 60%{transform:scale(1.08)} 100%{transform:scale(1);opacity:1} }
                @keyframes cyproRing { 0%{transform:scale(0.6);opacity:0.55} 100%{transform:scale(1.9);opacity:0} }
                .cypro-badge{ animation:cyproPop 0.5s cubic-bezier(0.2,0.8,0.2,1) both }
                .cypro-ring{ animation:cyproRing 1.1s ease-out 0.2s both }
                @media (prefers-reduced-motion: reduce){ .cypro-badge{animation:none} .cypro-ring{display:none} }
              `}</style>
              <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 12 }}>
                <div style={{ position: "relative", flexShrink: 0, width: 46, height: 46 }}>
                  <span className="cypro-ring" aria-hidden style={{ position: "absolute", inset: 0, borderRadius: "50%", border: `2px solid ${T.green}` }} />
                  <div className="cypro-badge" style={{ width: 46, height: 46, borderRadius: "50%", background: T.greenSoft, border: `1.5px solid ${T.green}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={T.green} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M20 6 9 17l-5-5" /></svg>
                  </div>
                </div>
                <div>
                  <div style={{ fontFamily: T.mono, fontSize: 11, letterSpacing: "0.18em", color: T.green, fontWeight: 700 }}>SKILL UNLOCKED</div>
                  <div style={{ fontFamily: T.display, fontSize: 20, fontWeight: 800, color: T.ink, marginTop: 3 }}>{week.title}</div>
                </div>
              </div>
              <div style={{ fontSize: 14.5, color: T.muted, marginBottom: 14, lineHeight: 1.55 }}>You finished all {week.topics.length} topics of {week.weekLabel}. Another step toward job-ready.</div>
              {week.briefing?.outroAudio && (
                <div style={{ marginBottom: 16 }}>
                  <BriefingAudio src={week.briefing.outroAudio} kind="recap" blurb={week.briefing.outroBlurb} accent={T.green} activeRef={activeBriefing} />
                </div>
              )}
              <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.green, marginBottom: 8 }}>You can now</div>
              <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                {week.outcomes.map((o, i) => <li key={i} style={{ fontSize: 15, color: T.body, lineHeight: 1.55 }}>{o}</li>)}
              </ul>
              <div style={{ height: 16 }} />
              <ProCertificateCta justDone={doneIds} />
              {ext && moduleN && (
                <div data-pro-choice="">
                  <div style={{ fontFamily: T.mono, fontSize: 10.5, fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: T.green, marginBottom: 8 }}>What next? Your choice</div>
                  <div className="pro-choice">
                    <div className="pro-choice-card" data-kind="next">
                      <span className="pro-choice-k">Keep going</span>
                      <span className="pro-choice-t">{moduleN < PRO_MODULE_COUNT ? "Move on to the next module" : "Back to the course"}</span>
                      <p className="pro-choice-p">{moduleN < PRO_MODULE_COUNT ? `Module ${moduleN + 1} is ready when you are. The extension stays here to come back to.` : "Every module is on your course home, ready to review."}</p>
                      <a className="pro-choice-go" data-kind="next" href={moduleN < PRO_MODULE_COUNT ? moduleHref(moduleN + 1) : "/pro/course"}>
                        {moduleN < PRO_MODULE_COUNT ? `Start Module ${moduleN + 1}` : "All modules"}
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </a>
                    </div>
                    <div className="pro-choice-card" data-kind="ext">
                      <span className="pro-choice-k">{extDone ? "Extension done" : `Optional \u00b7 ~${ext.minutes} min`}</span>
                      <span className="pro-choice-t">Solidify everything you&rsquo;ve learnt</span>
                      <p className="pro-choice-p"><b style={{ color: T.ink }}>{ext.title}.</b> {ext.rowSummary} Not counted in readiness or the certificate.</p>
                      <a className="pro-choice-go" data-kind="ext" href={extensionHref(moduleN)}>
                        {extDone ? "Review the extension" : "Open the extension"}
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </a>
                    </div>
                  </div>
                </div>
              )}
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <a href="/pro/course" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: T.display, fontSize: 14, fontWeight: 700, color: "#fff", textDecoration: "none", background: `linear-gradient(135deg, ${T.primary}, ${T.cyan})`, borderRadius: 10, padding: "11px 22px" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
                  Back to all modules
                </a>
                <button onClick={() => startAgain(0)} style={{ display: "inline-flex", alignItems: "center", gap: 8, fontFamily: T.display, fontSize: 14, fontWeight: 700, color: T.body, background: "transparent", border: `1px solid ${T.edge}`, borderRadius: 10, padding: "11px 22px", cursor: "pointer" }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></svg>
                  Start this module again
                </button>
              </div>
            </div>
          )}

          {/* the five topics */}
          <ol className="pro-topics">
            {week.topics.map((t, i) => {
              const st = statusOf(t.id, i);
              return (
                <li key={t.id}>
                  <button className="pro-topic" onClick={() => setActive(i)}>
                    <StatusDot status={st} n={i + 1} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                        <span className="pro-topic-title">{t.title}</span>
                        <span className="pro-topic-status" style={{
                          color: st === "done" ? T.green : st === "active" ? T.cyan : T.faint,
                          background: st === "done" ? T.greenSoft : st === "active" ? T.cyanSoft : T.panelSoft,
                        }}>{st === "done" ? "Done" : st === "active" ? (startedIds.includes(t.id) ? "Resume" : "Start") : "Up next"}</span>
                      </div>
                      <div className="pro-topic-sub">{t.promise}</div>
                      <div className="pro-topic-meta">
                        <span>~{t.minutes} min</span>
                        <span className="pro-week-sep" />
                        <span>{t.learn.length} ideas</span>
                        <span className="pro-week-sep" />
                        <span>{t.cases.length} real case{t.cases.length === 1 ? "" : "s"}</span>
                        <span className="pro-week-sep" />
                        <span>1 lab</span>
                      </div>
                      <div style={{ marginTop: 9 }}><KindCounts /></div>
                    </div>
                  </button>
                </li>
              );
            })}
            {ext && moduleN && (() => {
              const inner = (
                <>
                  <span className="pro-x-dot" data-done={extDone ? "" : undefined} aria-hidden>{extDone ? "\u2713" : "+"}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                      <span className="pro-topic-title">{ext.rowTitle}</span>
                      <span className="pro-topic-status" style={{ color: extDone ? T.green : T.amber, background: extDone ? T.greenSoft : T.amberSoft }}>{extDone ? "Done" : "Optional"}</span>
                    </div>
                    <div className="pro-topic-sub">{ext.rowSummary}{allDone ? "" : ` Opens when you finish all ${week.topics.length} topics.`}</div>
                    <div className="pro-topic-meta">
                      <span>~{ext.minutes} min</span>
                      <span className="pro-week-sep" />
                      <span>{ext.tasks.length} tasks</span>
                      <span className="pro-week-sep" />
                      <span>1 deliverable</span>
                    </div>
                    <div style={{ marginTop: 9 }}><KindChip kind="interactive" /></div>
                  </div>
                </>
              );
              return (
                <li key="extension" data-pro-ext="">
                  {allDone || extDone
                    ? <a className="pro-topic pro-topic-x" href={extensionHref(moduleN)}>{inner}</a>
                    : <div className="pro-topic pro-topic-x" aria-disabled="true">{inner}</div>}
                </li>
              );
            })()}
          </ol>

          <div style={{ marginTop: 28, display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <button className="pro-week-cta" onClick={() => setActive(resumeIdx)}>
              {allDone ? "Review the module" : doneCount > 0 ? `Continue: topic ${resumeIdx + 1}` : "Start topic 1"}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
            <span style={{ fontSize: 13, color: T.faint, maxWidth: "38ch", lineHeight: 1.45 }}>Work through the topics in order, or jump to any one. Your place is saved as you go.</span>
          </div>
        </main>
      </div>
    </div>
  );
}
