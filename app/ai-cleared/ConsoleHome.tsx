import Link from "next/link";
import { K } from "./engine/tokens";
import { TRACK_LABEL, type Tool, type Track } from "./engine/types";
import { COURSES, type CourseSlug } from "./engine/courses";
import { CountWord, aboutLength, courseLengthLine, totalMinutes } from "./engine/courseLength";
import type { CourseMapEntry } from "./engine/ClearedPlayer";
import Frame from "./Frame";
import CourseAside from "./CourseAside";
import TrackChange from "./TrackChange";
import ToolSwitch from "@/app/ai-fluent/ToolSwitch";
import { FLUENT_TOOL_CHANGE } from "@/app/ai-fluent/toolGate";


/* The course home for every course: a progress ring, the modules as
 * glass cards with their state, the playbook on Fluent, and, on the
 * courses with desk practice, the one-time desk change and a look at the
 * tool they practise in. Cyber Awareness has neither (every desk plays
 * the same module); its aside shows the reporting route. Once the course is
 * complete it links to the course's certificate (every course issues one,
 * owner 2026-12-08). */
export default function ConsoleHome({
  learnerName,
  track,
  trackLocked,
  modules,
  resumeN,
  complete,
  isAdmin,
  isStaff,
  individual,
  course = "ai-cleared",
  playbookCount,
  tool,
  addons = [],
}: {
  learnerName: string;
  track: Track;
  trackLocked: boolean;
  /* `promise`: the module's one-line outcome, shown on AI Cleared's cards. */
  modules: (CourseMapEntry & { phaseLabel?: string; promise?: string })[];
  resumeN: number | null;
  complete: boolean;
  isAdmin?: boolean;
  isStaff?: boolean;
  /* Bought for themselves. "All my courses" is a company seat's home, so
   * it shows only for someone with a seat. */
  individual?: boolean;
  course?: CourseSlug;
  /* Fluent only: how many playbook entries the learner has saved. */
  playbookCount?: number;
  /* The learner's AI tool, shown in the aside's "Where you practise" window
   * (AI Fluent and AI Cleared); AI Fluent also shows it top right with Change. */
  tool?: Tool;
  /* AI Cleared's optional add-ons, picked by task. Outside the running
   * order and the ring: they never count towards completion. */
  addons?: { n: number; task: string; title: string; minutes: number; done: boolean }[];
}) {
  const c = COURSES[course];
  const fluent = course === "ai-fluent";
  const done = modules.filter((m) => m.done).length;
  /* A course completed before new modules were added stays complete (see
   * app/ai-cleared/engine/completion.ts): the ring shows it full, and the
   * new modules are offered, never owed. */
  const extra = complete ? modules.filter((m) => m.available && !m.done).length : 0;
  const ringDone = complete ? modules.length : done;
  const pct = Math.round((ringDone / modules.length) * 100);
  const r = 34;
  const circ = 2 * Math.PI * r;
  const next = modules.find((m) => m.n === resumeN);
  const anyOpen = modules.some((m) => m.available);
  const stateWord = c.stateWord;
  /* "Cleared" is AI Cleared's word for a finished module; the other courses say "done". */
  const cleared = course === "ai-cleared";

  return (
    <Frame
      course={course}
      meta={<><span className="cf-meta">{learnerName}{c.deskPractice && <> · {TRACK_LABEL[track]} <TrackChange current={track} locked={trackLocked} course={course} /></>}</span>{!individual && <Link href="/cyber-secured" className="cf-link">All my courses</Link>}{isAdmin && <Link href="/cyber-secured/admin" className="cf-link">Your team</Link>}{isStaff && <Link href="/ai-cleared/ops" className="cf-link">Ops</Link>}{fluent && tool && <ToolSwitch tool={tool} href={FLUENT_TOOL_CHANGE} />}</>}
      aside={<CourseAside course={course} learnerName={learnerName} done={modules.filter((m) => m.done).map((m) => m.n)} showModules={false} showWindow={c.deskPractice} showReport={!c.deskPractice} tool={tool} />}
    >
      <span className="cf-eyebrow">
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: K.ok, boxShadow: `0 0 0 3px ${K.okSoft}` }} />
        Practice data only
      </span>
      <div style={{ display: "flex", alignItems: "center", gap: 22, flexWrap: "wrap", marginBottom: 6 }}>
        <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label={`${pct} percent of the course ${stateWord === "cleared" ? "cleared" : "complete"}`} style={{ flexShrink: 0 }}>
          <defs>
            <linearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0a7085" />
              <stop offset="58%" stopColor="#5744c9" />
              <stop offset="100%" stopColor="#a5117f" />
            </linearGradient>
          </defs>
          <circle className="ch-ring-track" cx="44" cy="44" r={r} fill="none" stroke={K.edge} strokeWidth="7" />
          <circle cx="44" cy="44" r={r} fill="none" stroke="url(#ring)" strokeWidth="7" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - ringDone / modules.length)} transform="rotate(-90 44 44)" style={{ transition: "stroke-dashoffset 600ms ease" }} />
          <text x="44" y="49" textAnchor="middle" fontFamily="var(--font-geist-mono), monospace" fontSize="15" fontWeight="700" fill={K.ink}>{pct}%</text>
        </svg>
        <div>
          <h1 className="cf-h1" style={{ marginBottom: 6 }}>
            {complete ? <>You are <span className="cf-grad">{c.doneName}</span>.</> : done === 0 ? <>Hello, {learnerName}. Let&rsquo;s get you <span className="cf-grad">{stateWord}</span>.</> : <>{done} of {modules.length} {cleared ? "cleared" : "done"}, {learnerName}.</>}
          </h1>
          <p className="cf-note">
            {complete
              ? extra
                ? `The course is complete, and it is on your record. ${extra === 1 ? "One new module is" : `${CountWord(extra)} new modules are`} ready when you are.`
                : "Every module done. The course is complete, and it is on your record."
              : next
                ? `Next up: Module ${modules.indexOf(next) + 1}, ${next.title}, about ${next.minutes} minutes.`
                : anyOpen
                  ? `${courseLengthLine(modules)}.`
                  : `Your seat is claimed. The modules open as they are released; ${aboutLength(totalMinutes(modules))} in all.`}
          </p>
        </div>
      </div>

      {complete && c.certificate && (
        <Link href={`${c.base}/certificate`} className="ch-cert" data-cert="">
          <span className="ch-cert-stamp">Certificate</span>
          <span className="ch-cert-text">Your {c.name} certificate is ready, with your name, the day you finished and its own serial number.</span>
          <span className="ch-cert-go">Download your certificate</span>
        </Link>
      )}

      {fluent && (
        <Link href={`${c.base}/playbook`} className="ch-cert ch-play">
          <span className="ch-cert-stamp">Playbook</span>
          <span className="ch-cert-text">{playbookCount ? `${playbookCount} prompt${playbookCount === 1 ? "" : "s"} saved. Your best prompts from each workflow, yours to keep and print.` : "Your best prompts from each workflow are saved here as you go, to keep and print."}</span>
          <span className="ch-cert-go">Open</span>
        </Link>
      )}

      <ol className="ch-list">
        {modules.map((m, i) => {
          /* The list is the running order: the number shown is the place, the link the id. */
          const place = i + 1;
          const state = m.done ? "done" : m.available ? (m.n === resumeN ? "next" : "open") : "locked";
          const inner = (
            <>
              <span className={`ch-n ${state}`}>{m.done ? "✓" : place}</span>
              <span className="ch-body">
                <b>{m.title}</b>
                {m.promise && <span className="ch-promise">{m.promise}</span>}
                <small>{m.minutes} min{m.phaseLabel ? ` · ${m.phaseLabel}` : ""}{state === "locked" ? " · coming with the next release" : ""}</small>
              </span>
              <span className={`ch-go ${state}`}>{m.done ? (cleared ? "Cleared" : "Done") : state === "next" ? (m.phaseLabel ? "Resume" : "Start") : state === "open" ? "Open" : "Locked"}</span>
            </>
          );
          return (
            <li key={m.n}>
              {state === "locked" ? <div className={`ch-card ${state}`}>{inner}</div> : <Link href={`${c.base}/m/${m.n}`} className={`ch-card ${state}`}>{inner}</Link>}
            </li>
          );
        })}
      </ol>

      {addons.length > 0 && (
        <section className="ch-addons" aria-labelledby="ch-addons-h">
          <h2 id="ch-addons-h" className="ch-addons-h">Add-ons for your work</h2>
          <p className="ch-addons-lead">Optional, about 7 minutes each. Open the ones that match what you do: the account rule for that kind of work, the traps, one short practice, then three questions. They do not count towards your certificate.</p>
          <ul className="ch-list">
            {addons.map((a) => (
              <li key={a.n}>
                <Link href={`${c.base}/m/${a.n}`} className="ch-card ch-addon">
                  <span className={`ch-n${a.done ? " done" : ""}`} aria-hidden="true">{a.done ? "✓" : "+"}</span>
                  <span className="ch-body">
                    <b>{a.task}</b>
                    <small>{a.title} · {a.minutes} min · optional</small>
                  </span>
                  <span className={`ch-go${a.done ? " done" : ""}`}>{a.done ? "Done" : "Open"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <style>{`
        .ch-list { list-style: none; margin: 22px 0 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .ch-card { display: flex; align-items: center; gap: 16px; padding: 16px 18px; background: ${K.glass}; backdrop-filter: blur(16px); border: 1px solid ${K.glassEdge}; border-radius: 16px; text-decoration: none; transition: transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease; }
        a.ch-card:hover { transform: translateY(-2px); box-shadow: ${K.lift}; border-color: rgba(87,68,201,0.4); }
        .ch-card.next { border-color: transparent; background: ${K.glassStrong}; box-shadow: 0 0 0 1px rgba(87,68,201,0.35), ${K.glow}; }
        .ch-card.locked { opacity: 0.6; }
        .ch-n { flex-shrink: 0; width: 36px; height: 36px; border-radius: 12px; border: 1px solid ${K.edge}; font-family: ${K.mono}; font-size: 13px; display: inline-flex; align-items: center; justify-content: center; color: ${K.muted}; background: ${K.panel}; }
        .ch-n.done, .ch-n.next { border-color: transparent; color: ${K.onAccent}; background: ${K.grad}; }
        .ch-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }
        .ch-body b { color: ${K.ink}; font-size: 16px; font-weight: 600; }
        .ch-body small { color: ${K.muted}; font-size: 13px; }
        .ch-go { font-size: 13.5px; font-weight: 600; white-space: nowrap; color: ${K.muted}; }
        .ch-go.done { color: ${K.ok}; }
        .ch-go.next { color: ${K.onAccent}; background: ${K.grad}; border-radius: 999px; padding: 6px 13px; }
        .ch-cert { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; margin-top: 18px; padding: 16px 18px; background: ${K.glassStrong}; border: 1px solid transparent; border-radius: 16px; text-decoration: none; box-shadow: 0 0 0 1px rgba(14,122,69,0.4), 0 10px 34px rgba(14,122,69,0.16); }
        .ch-cert-stamp { font-family: ${K.mono}; font-size: 10.5px; font-weight: 700; letter-spacing: 0.16em; text-transform: uppercase; color: ${K.onAccent}; background: ${K.ok}; border-radius: 6px; padding: 5px 9px; white-space: nowrap; }
        .ch-cert-text { color: ${K.ink}; font-size: 15px; flex: 1 1 240px; }
        .ch-cert-go { color: ${K.ok}; font-weight: 600; white-space: nowrap; }
        .ch-addons { margin-top: 34px; }
        .ch-addons-h { margin: 0 0 4px; color: ${K.ink}; font-family: ${K.display}; font-size: 20px; font-weight: 600; letter-spacing: -0.01em; }
        .ch-addons-lead { margin: 0; color: ${K.body}; font-size: 14.5px; line-height: 1.5; max-width: 62ch; }
        .ch-addons .ch-list { margin-top: 14px; }
        .ch-promise { color: ${K.body}; font-size: 14px; line-height: 1.45; margin: 2px 0 3px; }

        /* AI Cleared (owner 2026-12-09, "designed better"): cool glass
           cards with a teal edge, chip-cut number tiles and a lit rail on
           the module that is next */
        [data-course="ai-cleared"] .ch-list { gap: 12px; }
        [data-course="ai-cleared"] .ch-ring-track { stroke: rgba(10,112,133,0.14); }
        [data-course="ai-cleared"] .ch-card { position: relative; padding: 18px 20px; gap: 18px; background: rgba(255,255,255,0.78); border-color: rgba(10,112,133,0.13); box-shadow: 0 1px 0 rgba(255,255,255,0.9) inset, 0 10px 30px rgba(16,40,56,0.06); overflow: hidden; }
        [data-course="ai-cleared"] a.ch-card:hover { border-color: rgba(10,112,133,0.38); box-shadow: 0 14px 38px rgba(16,40,56,0.1); }
        [data-course="ai-cleared"] .ch-card.next { background: rgba(255,255,255,0.92); box-shadow: 0 0 0 1px rgba(10,112,133,0.38), 0 14px 40px rgba(10,112,133,0.16); }
        [data-course="ai-cleared"] .ch-card.next::before { content: ""; position: absolute; left: 0; top: 14px; bottom: 14px; width: 3px; border-radius: 0 3px 3px 0; background: linear-gradient(180deg, #0a7085, #5744c9); }
        [data-course="ai-cleared"] .ch-n { width: 40px; height: 40px; border-radius: 11px; font-weight: 700; color: #0a7085; background: rgba(10,112,133,0.07); border-color: rgba(10,112,133,0.2); clip-path: polygon(7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px), 0 7px); }
        [data-course="ai-cleared"] .ch-n.done, [data-course="ai-cleared"] .ch-n.next { color: #eaffff; background: linear-gradient(140deg, #0b4f5e, #0a7085 60%, #12889f); border-color: transparent; }
        [data-course="ai-cleared"] .ch-body b { font-family: ${K.display}; font-size: 17px; letter-spacing: -0.01em; }
        [data-course="ai-cleared"] .ch-body small { font-family: ${K.mono}; font-size: 11.5px; letter-spacing: 0.06em; text-transform: uppercase; color: ${K.faint}; }
        [data-course="ai-cleared"] .ch-go.next { background: linear-gradient(120deg, #0a7085, #5744c9); padding: 8px 16px; box-shadow: 0 6px 18px rgba(10,112,133,0.25); }
        [data-course="ai-cleared"] .ch-go.open { color: ${K.accentInk}; }
        @media (max-width: 640px) { .ch-promise { display: none; } }
        .ch-play { box-shadow: 0 0 0 1px rgba(87,68,201,0.35), 0 10px 34px rgba(87,68,201,0.14); }
        .ch-play .ch-cert-stamp { background: ${K.accent}; }
        .ch-play .ch-cert-go { color: ${K.accentInk}; }
      `}</style>
    </Frame>
  );
}
