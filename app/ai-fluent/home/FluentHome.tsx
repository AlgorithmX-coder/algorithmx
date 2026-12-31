import Link from "next/link";
import { Fragment, type CSSProperties } from "react";
import { K } from "@/app/ai-cleared/engine/tokens";
import { TRACK_LABEL, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { COURSES } from "@/app/ai-cleared/engine/courses";
import Frame from "@/app/ai-cleared/Frame";
import { courseNoteFor } from "@/app/ai-cleared/engine/courseNote";
import TrackChange from "@/app/ai-cleared/TrackChange";
import ToolSwitch from "../ToolSwitch";
import FluentToolCard from "./FluentToolCard";
import NameChange from "./NameChange";
import { FLUENT_TOOL_CHANGE } from "../toolGate";
import { completeLine, duration, resumeLine, routePlaces, type HomeModel, type StepState } from "./model";
import "./fluent-home.css";

/* The AI Fluent course home, design A "The Route" (owner pick 2026-12-09,
 * mockup .scratch/fluent-home #opt-route): one big card says where to pick
 * up, the nine modules sit on a path in three stages, and the learner's
 * tool, progress and playbook stay on the right. AI Fluent only; AI Cleared
 * and Cyber Awareness keep ConsoleHome. Inside the shared Frame, with the
 * Frame's own aside left empty so this page lays out its own two columns.
 * Colours and fonts come from K (set as fh- custom properties below); the
 * violet of the pick-up card is the design's own. */

const STEP_NAMES = ["Learn", "Practise", "Prove"] as const;

export default function FluentHome({
  model,
  learnerName,
  track,
  trackLocked,
  isAdmin,
  isStaff,
  individual,
  playbookCount,
  tool,
  library,
  earlierCertificate,
}: {
  model: HomeModel;
  learnerName: string;
  track: Track;
  trackLocked: boolean;
  isAdmin?: boolean;
  isStaff?: boolean;
  /* Bought for themselves. "All my courses" is a company seat's home, so
   * it shows only for someone with a seat. */
  individual?: boolean;
  playbookCount: number;
  tool: Tool;
  /* AI Fluent edition 2, the module library: where to change their
   * modules. Absent on edition 1, which stays as it was. */
  library?: { changeHref: string };
  /* AI Fluent edition 3: finished the earlier course (nine modules) before
   * moving to the library. Their certificate from it stays in reach, and
   * once the library is finished too, the library's has the main card. */
  earlierCertificate?: boolean;
}) {
  const c = COURSES["ai-fluent"];
  const { mood, resume } = model;
  const vars = {
    "--fh-ink": K.ink,
    "--fh-body": K.body,
    "--fh-muted": K.muted,
    "--fh-faint": K.faint,
    "--fh-edge": K.edge,
    "--fh-ok": K.ok,
    "--fh-glass": K.glass,
    "--fh-glass-edge": K.glassEdge,
    "--fh-grad": K.grad,
    "--fh-sans": K.sans,
    "--fh-display": K.display,
    "--fh-mono": K.mono,
  } as CSSProperties;

  /* The number a row shows: the module number on edition 1, its place on
   * the route in the library, in the order the route shows them, whose
   * numbers (101, 320) mean nothing to a learner. */
  const place = routePlaces(model.stages);
  const label = (n: number) => (library ? place.get(n) ?? n : n);

  const r = 34;
  const circ = 2 * Math.PI * r;

  const meta = (
    <>
      <span className="cf-meta fh-who">
        {library ? (
          <>{learnerName} <Link href={library.changeHref} className="fh-change">Change your modules</Link></>
        ) : (
          <>{learnerName} · {TRACK_LABEL[track]} desk <TrackChange current={track} locked={trackLocked} course="ai-fluent" /></>
        )}
      </span>
      <ToolSwitch tool={tool} href={FLUENT_TOOL_CHANGE} />
      {!individual && <Link href="/cyber-secured" className="cf-link">All my courses</Link>}
      {isAdmin && <Link href="/cyber-secured/admin" className="cf-link">Your team</Link>}
      {isStaff && <Link href="/ai-cleared/ops" className="cf-link">Ops</Link>}
    </>
  );

  return (
    <Frame course="ai-fluent" meta={meta} courseNote={courseNoteFor(!!library)}>
      <div className="fh" style={vars} data-mood={mood}>
        <div className="fh-main">
          <div className="fh-hello">
            <div className="fh-hi">
              <h1 className="fh-h1">
                {mood === "complete" ? (
                  <>You are <span className="fh-grad">{c.doneName}</span>.</>
                ) : mood === "new" ? (
                  <>Hello, <span className="fh-grad">{learnerName}</span>. Let&rsquo;s get you fluent.</>
                ) : (
                  <>Welcome back, <span className="fh-grad">{learnerName}</span>.</>
                )}
              </h1>
              {mood !== "complete" && <NameChange current={learnerName} />}
            </div>
            <span className="fh-sum">
              {library && mood === "complete" ? (
                completeLine(model)
              ) : (
                <>{model.doneCount} of {model.total} done{model.leftMinutes > 0 ? <> · about {duration(model.leftMinutes)} left</> : null}</>
              )}
            </span>
          </div>

          {mood === "complete" ? (
            <section className="fh-card" data-kind="certificate" aria-label="Your certificate">
              <span className="fh-eyebrow">{library ? "Course complete" : <>Course complete · {model.total} of {model.total} done</>}</span>
              <h2>{c.certificate ? `Your ${c.name} certificate is ready` : "Every module done"}</h2>
              <p>
                {c.certificate
                  ? "With your name, the day you finished and its own serial number."
                  : "The course is complete, and it is on your training record."}
              </p>
              {c.certificate && (
                <div className="fh-card-foot">
                  <span />
                  <Link href={`${c.base}/certificate`} className="fh-btn" data-cert="">Download your certificate <span aria-hidden>&rarr;</span></Link>
                </div>
              )}
            </section>
          ) : resume ? (
            <section className="fh-card" data-kind="resume" aria-label="Pick up where you left off">
              <span className="fh-eyebrow">{resume.begun ? "Pick up where you left off" : mood === "new" ? "Start here" : "Up next"} · Module {label(resume.n)}</span>
              <h2>{resume.title}</h2>
              <p>{resumeLine(resume.minutes, resume.steps, resume.begun)}</p>
              <div className="fh-card-foot">
                <div className="fh-steps" role="group" aria-label="Where you are in this module">
                  {resume.steps.map((st: StepState, i) => (
                    <Fragment key={STEP_NAMES[i]}>
                      {i > 0 && <em aria-hidden />}
                      <i data-step={st}>
                        {st === "done" ? <span aria-hidden>&#10003; </span> : st === "now" ? <span aria-hidden>&#9679; </span> : null}
                        {STEP_NAMES[i]}
                        <span className="fh-sr">{st === "done" ? ", done" : st === "now" ? ", you are here" : ", to do"}</span>
                      </i>
                    </Fragment>
                  ))}
                </div>
                <Link href={`${c.base}/m/${resume.n}`} className="fh-btn">{resume.begun ? "Resume" : "Start"} <span aria-hidden>&rarr;</span></Link>
              </div>
            </section>
          ) : (
            <section className="fh-card" data-kind="resume" aria-label="What is next">
              <span className="fh-eyebrow">Every open module done</span>
              <h2>The next modules come with the next release</h2>
              <p>{c.length.charAt(0).toUpperCase() + c.length.slice(1)}.</p>
            </section>
          )}

          {model.stages.map((s) => (
            <section className="fh-stage" key={s.title} aria-label={s.title}>
              <div className="fh-stage-h">
                <h3>{s.title}</h3>
                <small>{s.range} · {s.minutes} min</small>
                {library && s.title === "Your modules" && <Link href={library.changeHref} className="fh-change">Change</Link>}
              </div>
              <ol className="fh-route">
                {s.rows.map((m) => {
                  const body = (
                    <>
                      <span className="fh-row-t">
                        <b>{m.title}</b>
                        <small>{m.minutes} min{m.phaseLabel ? ` · ${m.phaseLabel}` : ""}{m.state === "locked" ? " · coming with the next release" : ""}</small>
                      </span>
                      <span className="fh-go">{m.go}</span>
                    </>
                  );
                  return (
                    <li key={m.n} data-state={m.state}>
                      <span className="fh-node" aria-hidden>{m.done ? "\u2713" : label(m.n)}</span>
                      {m.state === "locked" ? (
                        <div className="fh-row" data-state={m.state}>{body}</div>
                      ) : (
                        <Link href={`${c.base}/m/${m.n}`} className="fh-row" data-state={m.state} aria-label={`Module ${label(m.n)}, ${m.title}: ${m.go}`}>{body}</Link>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
        </div>

        <aside className="fh-side">
          <FluentToolCard tool={tool} href={FLUENT_TOOL_CHANGE} />

          {earlierCertificate && (
            <div className="fh-box" data-kind="earlier">
              <span className="fh-lab">{mood === "complete" ? `${c.name} (earlier course)` : "Your certificate"}</span>
              <h4>You finished the earlier course</h4>
              <p>Your certificate from it is still yours, with the same date and serial number.{mood === "complete" ? "" : " The modules on this page are new, and open to you too."}</p>
              <p className="fh-more"><Link href={`${c.base}/certificate?c=earlier`} className="fh-linkish">{mood === "complete" ? "Open your earlier certificate" : "Open your certificate"}</Link></p>
            </div>
          )}

          <div className="fh-box">
            <span className="fh-lab">Progress</span>
            <div className="fh-ringrow">
              <svg width="72" height="72" viewBox="0 0 88 88" role="img" aria-label={`${model.pct} percent of the course done`}>
                <defs>
                  <linearGradient id="fh-ring" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0a7085" />
                    <stop offset="58%" stopColor="#5744c9" />
                    <stop offset="100%" stopColor="#a5117f" />
                  </linearGradient>
                </defs>
                <circle cx="44" cy="44" r={r} fill="none" stroke={K.edge} strokeWidth="8" />
                <circle cx="44" cy="44" r={r} fill="none" stroke="url(#fh-ring)" strokeWidth="8" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - model.doneCount / Math.max(1, model.total))} transform="rotate(-90 44 44)" />
                <text x="44" y="50" textAnchor="middle" fontFamily="var(--font-geist-mono), monospace" fontSize="16" fontWeight="700" fill={K.ink}>{model.pct}%</text>
              </svg>
              <div>
                <h4>{model.doneCount} of {model.total} modules</h4>
                <p>
                  {library && mood === "complete"
                    ? completeLine(model)
                    : model.leftMinutes === 0
                    ? `All ${model.total} modules done.`
                    : model.doneMinutes === 0
                      ? `About ${duration(model.leftMinutes)} in all.`
                      : `${model.doneMinutes < 60 ? `${model.doneMinutes} minutes` : duration(model.doneMinutes)} done, about ${duration(model.leftMinutes)} to go.`}
                </p>
              </div>
            </div>
            {library && <p className="fh-finish-rule">To finish: the core, any four of your modules and your own job. The rest stay open to you.</p>}
          </div>

          <div className="fh-box">
            <span className="fh-lab">Playbook</span>
            <h4>{playbookCount ? `${playbookCount} prompt${playbookCount === 1 ? "" : "s"} saved` : "No prompts saved yet"}</h4>
            <p>{playbookCount ? "Your best prompts from each workflow, yours to keep and print." : "Your best prompts from each workflow are saved here as you go, to keep and print."}</p>
            <p className="fh-more"><Link href={`${c.base}/playbook`} className="fh-linkish">Open playbook</Link></p>
          </div>

        </aside>
      </div>
    </Frame>
  );
}
