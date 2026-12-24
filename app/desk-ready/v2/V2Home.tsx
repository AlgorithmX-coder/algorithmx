"use client";

import "./shell/dr2.css";
import { JetBrains_Mono } from "next/font/google";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import CourseSignOut from "@/app/components/CourseSignOut";
import CertificateReadyLink from "@/app/components/CertificateReadyLink";
import { DeskWordmark } from "../DeskHeader";
import { clearDone, markDone, savePlace, subscribeDone, useDone, whenSynced } from "../learn/progress";
import { moduleDoneId } from "../deskCourse";
import { FINAL, PARTS, type DeskModule } from "../syllabus";
import { MODULES } from "./modules";
import { COURSE_HOME, V2_READY, isV2, moduleHref } from "./shell/catalogue";
import { L, accentFor } from "./shell/tokens";
import { KEY, PC_STORE, clearKeys, readNum, readStr } from "./shell/store";
import { FINAL_DONE, finishedCount, lockedBy, nextUp, whereIn, whereInFirst, withDone, type Saved, type Where } from "./shell/home";
import { buildBeats } from "./shell/beats";
import { finalStop, firstStop, partStop, railGradient, railReach, ringArc, screenFor, shortLabel, type StopState } from "./shell/homeRoute";
import HomeLaptop from "./shell/HomeLaptop";
import { Btn, Tick } from "./shell/ui";

/* The Desk Ready course home (/desk-ready/course): "Your desk". A light
 * aurora page with one big Carry on card, a progress ring, and "Your
 * route": the six Parts and the final task as seven stops on a line.
 * Pressing a stop shows that Part's modules in one glass panel. The resets
 * of the practice computer sit quietly at the bottom. Where sign-in lands
 * and where every module's "Back to all modules" goes.
 *
 * Rebuilt modules (V2_READY) keep their place in this browser's desk2
 * store and on the learner's account; the home waits for the two to be
 * merged (learn/progress.ts whenSynced) so it reads the same on every
 * device. A module finished anywhere ("m5done" in the finished list)
 * counts as finished. Modules still on their first version keep theirs in
 * v1's list of finished lessons. To the learner it is one course. The sums are in shell/home.ts and
 * shell/homeRoute.ts; this file only draws them. */

const mono = JetBrains_Mono({ weight: ["500", "700"], subsets: ["latin"], variable: "--dr2h-mono", display: "swap" });

const rebuilt = V2_READY.map((id) => MODULES[id]);
const firstVersion = PARTS.flatMap((p) => p.modules).filter((m) => !isV2(m.id));
const TOTAL = PARTS.reduce((n, p) => n + p.modules.length, 0);
const FIN = PARTS.length;
const RING_R = 42;
/* every module in course order: each opens once the one before is finished */
const ORDER = PARTS.flatMap((p) => p.modules.map((m) => m.id));
const numberOf = (id: string) => PARTS.flatMap((p) => p.modules).find((m) => m.id === id)?.number ?? 0;
const partOf = (id: string) => PARTS.findIndex((p) => p.modules.some((m) => m.id === id));
/* The Parts' own colours, then the final task's ink. */
const STOP_COLOURS = [...PARTS.map((_, i) => accentFor(i).a), L.ink];
const RAIL_REST = "rgba(30, 50, 110, 0.14)";

const lessonCount = (id: string) => (isV2(id) ? MODULES[id].lessons.length : (firstVersion.find((m) => m.id === id) as DeskModule).topics.length);

function ArrowIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dr2-ico">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
function TickIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dr2-ico">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}
function LockIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dr2-ico">
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
function FlagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="dr2-ico">
      <path d="M5 21V4m0 1h11l-2 4 2 4H5" />
    </svg>
  );
}

const colour = (c: string): CSSProperties => ({ ["--c" as string]: c });

export default function V2Home() {
  const done = useDone();
  const [saved, setSaved] = useState<Record<string, Saved> | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<null | "pc" | "all">(null);
  const [said, setSaid] = useState<string | null>(null);
  /* Start again is waiting on the account, or could not reach it */
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /* the stop the learner pressed this visit; until then, Carry on's Part */
  const [picked, setPicked] = useState<number | null>(null);
  /* the stop keyboard focus is on (arrow keys move it; Enter selects) */
  const [focusAt, setFocusAt] = useState<number | null>(null);
  const stops = useRef<(HTMLButtonElement | null)[]>([]);
  const panel = useRef<HTMLDivElement | null>(null);

  const read = () => {
    const s: Record<string, Saved> = {};
    for (const m of rebuilt) s[m.id] = { beat: readNum(KEY.beat(m.id)), reached: readNum(KEY.reached(m.id)) };
    setSaved(s);
    setLast(readStr(KEY.last));
  };
  /* the account's progress is merged in first (or the wait runs out, and
   * this browser's copy stands); a late answer still arrives through the
   * subscription below */
  useEffect(() => {
    let live = true;
    void whenSynced().then(() => {
      if (live) read();
    });
    return () => {
      live = false;
    };
  }, []);
  /* the finished list changed (another tab, or the account says the course
   * was started again on another device and this browser's copy went): the
   * desk2 progress may have gone with it, so look again */
  useEffect(() => subscribeDone(read), []);

  /* a module finished on any device counts as finished here */
  const merged = useMemo(() => {
    if (!saved) return null;
    const out: Record<string, Saved> = {};
    for (const m of rebuilt) out[m.id] = withDone(saved[m.id], done.includes(moduleDoneId(m.id)), buildBeats(m.lessons.length).length);
    return out;
  }, [saved, done]);
  /* and one finished only in this browser, before the account kept modules,
   * is added to the account's list once */
  useEffect(() => {
    if (!saved) return;
    for (const m of rebuilt) {
      if (whereIn(m, saved[m.id]).status === "done" && !done.includes(moduleDoneId(m.id))) markDone(moduleDoneId(m.id));
    }
  }, [saved, done]);

  const where = useMemo(() => {
    if (!merged) return null;
    const out: Record<string, Where> = {};
    for (const m of rebuilt) out[m.id] = whereIn(m, merged[m.id]);
    for (const m of firstVersion) out[m.id] = whereInFirst(m, done);
    return out;
  }, [merged, done]);
  const next = merged ? nextUp(rebuilt, merged, last, firstVersion, done) : undefined;
  const finished = merged ? finishedCount(rebuilt, merged, firstVersion, done) : 0;
  const passedFinal = done.includes(FINAL_DONE);
  /* anything done anywhere yet: then a new module is "Up next", not "Start here" */
  const begun = !!where && (Object.values(where).some((x) => x.status !== "new") || done.length > 0);

  const hereStop = next === undefined ? 0 : firstStop(next, partOf, FIN);
  const sel = picked ?? hereStop;
  const focusStop = focusAt ?? sel;
  const states: StopState[] = [
    ...PARTS.map((p, i) => partStop(where ? p.modules.map((m) => where[m.id].status) : [], !!next && i === hereStop)),
    finalStop(passedFinal, next?.kind === "final"),
  ];
  const reach = where ? railReach(states) : -1;
  const arc = ringArc(finished, TOTAL, RING_R);

  /* A rebuilt module opens at the beat it remembers; one on its first
   * version opens at its own next lesson. */
  const open = (id: string, beat?: number) => {
    if (isV2(id) && beat !== undefined) savePlace(id, beat, beat);
    window.location.href = moduleHref(id);
  };
  const openFrom = (e: MouseEvent, id: string, beat?: number) => {
    e.preventDefault();
    open(id, beat);
  };

  const resetPc = () => {
    clearKeys((k) => k === PC_STORE || k.startsWith("desk2:do:"));
    setConfirm(null);
    setSaid("Done. The practice computer is back to how it was on your first morning. Your progress through the modules is kept.");
  };
  /* The account forgets first (learn/progress.ts clearDone), then this
   * browser's desk2 progress and practice computer. The desk2:small:* keys
   * live in sessionStorage, so they are not touched. If the account cannot
   * be reached nothing changes at all. */
  const resetAll = async () => {
    setBusy(true);
    const ok = await clearDone();
    setBusy(false);
    setConfirm(null);
    if (!ok) {
      setSaid(null);
      setFailed(true);
      return;
    }
    clearKeys(() => true); // already done by clearDone; kept so this screen never depends on it
    setPicked(null);
    setSaid("Done. Every module and the final task are back to the start.");
    read();
  };

  /* ── the rail: a tablist. Arrows move focus, Enter or Space selects. ── */
  const choose = (i: number) => {
    setPicked(i);
    setFocusAt(i);
    /* on a phone the panel sits under the list of stops: bring it into view */
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 980px)").matches) {
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() => panel.current?.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }));
    }
  };
  const onRailKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = FIN + 1;
    const moves: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let to: number | null = null;
    if (e.key in moves) to = (focusStop + moves[e.key] + n) % n;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = n - 1;
    if (to === null) return;
    e.preventDefault();
    setFocusAt(to);
    stops.current[to]?.focus();
  };

  /* ── the hero ── */
  const herePart = next && next.kind !== "final" ? PARTS[partOf(next.id)] : null;
  const eyebrow = begun ? "Welcome back" : "Welcome";
  const lede = !where
    ? ""
    : next === null
      ? "You have done it all. Go through any part again whenever you like."
      : next?.kind === "final"
        ? "Every module is behind you. Press the big button to start the final task."
        : !begun
          ? "One step at a time. Press the big button to start your first lesson."
          : where[next!.id].status === "new"
            ? "One step at a time. Press the big button to start your next module."
            : "One step at a time. Press the big button and carry on from where you stopped.";
  const whereLine =
    next === null ? "The final task is passed too." : next?.kind === "final" ? "Next is the final task." : herePart ? `${begun ? "You are in" : "You start in"} ${herePart.label}: ${herePart.title}.` : "";

  const card = (() => {
    if (!where || next === undefined) return <div className="dr2h-glass dr2h-next" aria-hidden />;
    if (next === null)
      return (
        <div className="dr2h-glass dr2h-next" data-done="">
          <div className="dr2h-next-t">
            <span className="dr2h-pill">All done</span>
            <h2 className="dr2h-next-h">You have finished the whole course</h2>
            <p className="dr2h-where">The final task and all. Press any part on your route below to go through it again.</p>
            {/* shown once the account holds the whole course (deskCourse.ts) */}
            <CertificateReadyLink course="desk-ready" href="/desk-ready/certificate" className="dr2h-go">
              Download your certificate <ArrowIcon size={22} />
            </CertificateReadyLink>
          </div>
          <div className="dr2h-screen" aria-hidden>
            <HomeLaptop screen="office" />
          </div>
        </div>
      );
    if (next.kind === "final")
      return (
        <div className="dr2h-glass dr2h-next">
          <div className="dr2h-next-t">
            <span className="dr2h-pill">Last of all</span>
            <h2 className="dr2h-next-h">The final task: {FINAL.title}</h2>
            <p className="dr2h-where">Get through a whole morning at the desk and keep your scorecard.</p>
            <a className="dr2h-go" href={`/desk-ready/${FINAL.id}`}>
              Start the final task <ArrowIcon size={22} />
            </a>
          </div>
          <div className="dr2h-screen" aria-hidden>
            <HomeLaptop screen="office" />
          </div>
        </div>
      );
    const w = where[next.id];
    const fresh = w.status === "new";
    const m = isV2(next.id) ? MODULES[next.id] : null;
    const s = firstVersion.find((x) => x.id === next.id) as DeskModule;
    const number = m ? m.number : s.number;
    const title = m ? m.title : s.title;
    const sub = fresh ? (m ? `${m.lessons.length} short lessons, about ${m.lessons.reduce((n, l) => n + l.minutes, 0)} minutes` : `${s.topics.length} short lessons`) : w.label;
    return (
      <div className="dr2h-glass dr2h-next">
        <div className="dr2h-next-t">
          <span className="dr2h-pill">{fresh ? (begun ? "Up next" : "Start here") : "Carry on"}</span>
          <h2 className="dr2h-next-h">
            Module {number}: {title}
          </h2>
          <p className="dr2h-where">{sub}</p>
          <a className="dr2h-go" href={moduleHref(next.id)} onClick={(e) => openFrom(e, next.id, w.beat)}>
            {fresh ? "Start" : "Carry on"} <ArrowIcon size={22} />
          </a>
        </div>
        <div className="dr2h-screen" aria-hidden>
          <HomeLaptop screen={screenFor(partOf(next.id), next.id)} />
        </div>
      </div>
    );
  })();

  /* ── one module's card in the panel ── */
  const modCard = (s: DeskModule) => {
    const w = where?.[s.id];
    const here = !!next && next.kind !== "final" && next.id === s.id;
    /* modules open in order: say plainly which one to finish first */
    const lock = where ? lockedBy(ORDER, s.id, (id) => where[id].status) : null;
    if (lock)
      return (
        <article key={s.id} className="dr2h-mod" data-st="locked">
          <div className="dr2h-mod-top">
            <span className="dr2h-num" aria-hidden>
              <LockIcon />
            </span>
            <div>
              <div className="dr2h-lab">Module {s.number}</div>
              <h4 className="dr2h-mod-h">{s.title}</h4>
            </div>
          </div>
          <p className="dr2h-promise">{s.promise}</p>
          <div className="dr2h-foot">
            <span className="dr2h-lock-note">
              Finish Module {numberOf(lock)} first
              <span className="dr2h-lock-why">Modules open in order. A module you have already started stays open.</span>
            </span>
            <span className="dr2h-lock-pill">
              <LockIcon size={16} /> Locked
            </span>
          </div>
        </article>
      );
    const st = w?.status === "done" ? "done" : w?.status === "started" || here ? "now" : "new";
    const verb = w?.status === "done" ? "Go again" : w?.status === "started" ? "Carry on" : "Start";
    const status = !w ? "" : w.status === "done" ? "Finished" : w.status === "started" ? shortLabel(w.label) : `${lessonCount(s.id)} short lessons`;
    const beat = w?.status === "done" ? 0 : w?.beat;
    return (
      <article key={s.id} className="dr2h-mod" data-st={st}>
        <div className="dr2h-mod-top">
          <span className="dr2h-num" aria-hidden>
            {st === "done" ? <TickIcon /> : s.number}
          </span>
          <div>
            <div className="dr2h-lab">Module {s.number}</div>
            <h4 className="dr2h-mod-h">{s.title}</h4>
          </div>
        </div>
        <p className="dr2h-promise">{s.promise}</p>
        <span className="dr2h-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={w?.pct ?? 0} aria-label={`Module ${s.number}: ${w?.pct ?? 0}% done`}>
          <i style={{ width: `${w?.pct ?? 0}%` }} />
        </span>
        <div className="dr2h-foot">
          <span>{status}</span>
          <a className="dr2h-btn" href={moduleHref(s.id)} onClick={(e) => openFrom(e, s.id, isV2(s.id) ? beat : undefined)} aria-label={`${verb}: Module ${s.number}, ${s.title}`}>
            {verb} <ArrowIcon />
          </a>
        </div>
      </article>
    );
  };

  const stopSub = (i: number) => {
    if (i === FIN) return passedFinal ? "Passed" : "Monday morning";
    if (states[i] === "done") return "Finished";
    const p = PARTS[i];
    const n = where ? p.modules.filter((m) => where[m.id].status === "done").length : 0;
    return `${n} of ${p.modules.length} done`;
  };

  return (
    <div className={`dr2 dr2h ${mono.variable}`}>
      <div className="dr2h-sky" aria-hidden>
        <i />
        <i />
        <i />
        <b />
      </div>
      <div className="dr2h-wrap">
        <header className="dr2h-head">
          <a className="dr2h-lockup" href={COURSE_HOME} aria-label="Desk Ready: your desk">
            <DeskWordmark ink={L.ink} />
          </a>
          <CourseSignOut course="desk-ready" className="dr2h-out">
            Sign out
          </CourseSignOut>
        </header>

        <main>
          <section className="dr2h-hero">
            <div className="dr2h-hello">
              <div className="dr2h-eyebrow">{where ? eyebrow : " "}</div>
              <h1 className="dr2h-h1">Your desk</h1>
              <p className="dr2h-lede">{lede}</p>
              <p className="dr2h-phone">Lessons need a laptop, a computer or a tablet. You can read your route here on a phone.</p>
              <div className="dr2h-meter" data-ready={where ? "" : undefined}>
                <div className="dr2h-ring">
                  <svg width="104" height="104" viewBox="0 0 104 104" aria-hidden>
                    <defs>
                      <linearGradient id="dr2h-ring-g" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#2457D6" />
                        <stop offset="1" stopColor="#8B5CF6" />
                      </linearGradient>
                    </defs>
                    <circle cx="52" cy="52" r={RING_R} fill="rgba(255,255,255,.7)" stroke="rgba(30,50,110,.12)" strokeWidth="10" />
                    {arc && <circle cx="52" cy="52" r={RING_R} fill="none" stroke="url(#dr2h-ring-g)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${arc.dash} ${arc.circ}`} transform="rotate(-90 52 52)" />}
                  </svg>
                  <span className="dr2h-ring-n" aria-hidden>
                    {finished}
                  </span>
                </div>
                <p>
                  <strong>
                    {finished} of {TOTAL} modules finished
                  </strong>
                  {whereLine}
                </p>
              </div>
            </div>
            {card}
          </section>

          <section className="dr2h-route" aria-labelledby="dr2h-route-h">
            <div className="dr2h-route-head">
              <h2 id="dr2h-route-h">Your route</h2>
              <p>Six parts, then one final task. Press a part to see what is inside.</p>
            </div>
            <div className="dr2h-rail" role="tablist" aria-label="Parts of the course" onKeyDown={onRailKey}>
              <span className="dr2h-line" aria-hidden style={{ background: railGradient(STOP_COLOURS, reach, RAIL_REST) }} />
              {STOP_COLOURS.map((c, i) => {
                const isFin = i === FIN;
                const st = states[i];
                return (
                  <button
                    key={i}
                    ref={(el) => {
                      stops.current[i] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`dr2h-stop-${i}`}
                    aria-selected={i === sel}
                    aria-controls="dr2h-panel"
                    tabIndex={i === focusStop ? 0 : -1}
                    className="dr2h-stop"
                    data-st={st}
                    data-here={where && i === hereStop && next !== null ? "" : undefined}
                    style={colour(c)}
                    onClick={() => choose(i)}
                    onFocus={() => setFocusAt(i)}
                  >
                    <span className="dr2h-dot" aria-hidden>
                      {st === "done" ? <TickIcon /> : isFin ? <FlagIcon /> : i}
                    </span>
                    <span className="dr2h-txt">
                      <span className="dr2h-k">{isFin ? "Finish" : PARTS[i].label}</span>
                      <span className="dr2h-nm">{isFin ? "The final task" : PARTS[i].title}</span>
                      <span className="dr2h-sub">{where ? stopSub(i) : ""}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div ref={panel} className="dr2h-glass dr2h-panel" id="dr2h-panel" role="tabpanel" aria-labelledby={`dr2h-stop-${sel}`} style={colour(STOP_COLOURS[sel])}>
              {sel === FIN ? (
                <>
                  <div className="dr2h-panel-h">
                    <div>
                      <div className="dr2h-k">The final task</div>
                      <h3>{FINAL.title}</h3>
                    </div>
                  </div>
                  <div className="dr2h-final">
                    <p>
                      {FINAL.promise} {passedFinal ? "You have passed it. Do it again whenever you like." : "It is best after the modules."}
                    </p>
                    <a className="dr2h-btn" data-fill={next?.kind === "final" ? "" : undefined} href={`/desk-ready/${FINAL.id}`}>
                      {passedFinal ? "Do it again" : "Start the final task"} <ArrowIcon />
                    </a>
                  </div>
                </>
              ) : (
                <>
                  <div className="dr2h-panel-h">
                    <div>
                      <div className="dr2h-k">{PARTS[sel].label}</div>
                      <h3>{PARTS[sel].title}</h3>
                      <p>{PARTS[sel].blurb}</p>
                    </div>
                  </div>
                  <div className="dr2h-mods">
                    {PARTS[sel].modules.map((s) => (
                      modCard(s)
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="dr2h-pc" aria-label="Your practice computer">
            {confirm === null && (
              <>
                <span>Your practice computer remembers what you do on it.</span>
                <button type="button" className="dr2h-quiet" onClick={() => { setConfirm("pc"); setSaid(null); setFailed(false); }}>
                  Reset the practice computer
                </button>
                <button type="button" className="dr2h-quiet" onClick={() => { setConfirm("all"); setSaid(null); setFailed(false); }}>
                  Start the whole course again
                </button>
              </>
            )}
            {confirm && (
              <div className="dr2h-confirm" role="alertdialog" aria-label="Are you sure?">
                <p>{confirm === "pc" ? "Put the practice computer back to how it was on your first morning? Everything you saved, sent or filed on it goes. Your progress through the modules is kept." : "Start the whole course again? This clears every module and the final task on this account, on every device. It cannot be undone."}</p>
                <span className="dr2h-confirm-btns">
                  <Btn tone="primary" disabled={busy} onClick={confirm === "pc" ? resetPc : () => void resetAll()}>
                    {confirm === "pc" ? "Yes, reset it" : "Start again"}
                  </Btn>
                  <Btn tone="ghost" disabled={busy} onClick={() => setConfirm(null)}>
                    {confirm === "pc" ? "No, keep it" : "Keep my progress"}
                  </Btn>
                </span>
              </div>
            )}
            {failed && (
              <p className="dr2-msg dr2h-said" data-tone="nudge" role="alert">
                <span>Could not start again. Check your connection and try once more.</span>
              </p>
            )}
            {said && (
              <p className="dr2-msg dr2h-said" data-tone="good" aria-live="polite">
                <Tick /> <span>{said}</span>
              </p>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
