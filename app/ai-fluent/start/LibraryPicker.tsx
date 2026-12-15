"use client";

import { useMemo, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { K } from "@/app/ai-cleared/engine/tokens";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import type { JobFamily, LibraryModule } from "../library/catalogue";
import { jobByTitle, jobPhrase, searchJobs, suggest, type JobTitle, type Suggestion } from "../library/jobs";
import { COPILOT_LABEL_HINT, HOW_TO_TELL, PLANS, RULE_COMPANY, RULE_PERSONAL, UNKNOWN_PLAN, UNSURE, planKey, scopeOf, type Scope } from "../library/plans";
import "./library-picker.css";

/* The AI Fluent picker (edition 2): five short steps, one question a
 * screen, in the course's own look: a bold question with big answers
 * under it and one clear button. The last step is "Here is your course",
 * about five modules ticked with the reason for each, tick and untick,
 * browse by job family, and a running total of minutes. Everything is
 * saved once, at the end, through /api/ai-fluent/plan; the server keeps
 * only what it offers. */

const TOOL_ORDER: Tool[] = ["copilot", "chatgpt", "claude", "gemini"];
const MIN_CHOSEN = 4;

type Step = "job" | "tool" | "scope" | "plan" | "where" | "course";
const STEP_NO: Record<Step, number> = { job: 1, tool: 2, scope: 3, plan: 3, where: 4, course: 5 };

export type SavedAnswers = { jobTitle: string | null; tool: Tool | null; toolPlan: string | null; onFeet: boolean | null; picks: number[] };

function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export default function LibraryPicker({
  modules,
  families,
  saved,
  startAtCourse,
  editing,
}: {
  modules: LibraryModule[];
  families: { id: JobFamily; title: string }[];
  saved: SavedAnswers;
  startAtCourse: boolean;
  editing: boolean;
}) {
  const router = useRouter();
  const open = useMemo(() => new Set(modules.map((m) => m.n)), [modules]);
  const byN = useMemo(() => new Map(modules.map((m) => [m.n, m])), [modules]);

  const [step, setStep] = useState<Step>(startAtCourse ? "course" : "job");
  const [query, setQuery] = useState(saved.jobTitle ?? "");
  const [jobTitle, setJobTitle] = useState<string | null>(saved.jobTitle);
  const [tool, setTool] = useState<Tool | null>(saved.tool);
  const savedScope = scopeOf(saved.toolPlan);
  const [scope, setScope] = useState<Scope | "unsure" | null>(saved.toolPlan === UNSURE ? "unsure" : savedScope);
  const [plan, setPlan] = useState<string | null>(saved.toolPlan && saved.toolPlan !== UNSURE ? saved.toolPlan.split(":")[1] ?? null : null);
  const [onFeet, setOnFeet] = useState<boolean | null>(saved.onFeet);
  const [ticked, setTicked] = useState<Set<number> | null>(editing ? new Set(saved.picks) : null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const bar = useRef<HTMLDivElement>(null);

  /* Step 5: the running total holds at the foot of the screen, so a row
   * reached with the keyboard is scrolled clear of it. */
  const keepFocusClear = (e: FocusEvent<HTMLDivElement>) => {
    const b = bar.current;
    const t = e.target;
    if (!b || !(t instanceof HTMLElement) || b.contains(t)) return;
    const over = t.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 12;
    if (over > 0) window.scrollBy({ top: over });
  };

  const job: JobTitle | null = jobTitle ? jobByTitle(jobTitle) : null;
  const results = useMemo(() => searchJobs(query, 6), [query]);
  const { picks: suggested, nothingForJob } = useMemo(() => suggest(job, onFeet, open), [job, onFeet, open]);
  const reasons = useMemo(() => new Map<number, string | null>(suggested.map((s: Suggestion) => [s.n, s.why])), [suggested]);

  const core = modules.filter((m) => m.group === "core");
  const finish = modules.filter((m) => m.group === "finish");
  const chosen = ticked ?? new Set(suggested.map((s) => s.n));
  const choosableOpen = modules.filter((m) => m.group === "skill" || m.group === "job").length;
  const need = Math.min(MIN_CHOSEN, choosableOpen);
  const minutes = [...core, ...finish].reduce((a, m) => a + m.minutes, 0) + [...chosen].reduce((a, n) => a + (byN.get(n)?.minutes ?? 0), 0);

  const vars = {
    "--lp-ink": K.ink,
    "--lp-body": K.body,
    "--lp-muted": K.muted,
    "--lp-faint": K.faint,
    "--lp-edge": K.edge,
    "--lp-grad": K.grad,
    "--lp-sans": K.sans,
    "--lp-display": K.display,
    "--lp-mono": K.mono,
  } as CSSProperties;

  const go = (s: Step) => {
    setStep(s);
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  };
  const toggle = (n: number) => {
    const next = new Set(chosen);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    setTicked(next);
  };
  const toPlanKey = (): string => (scope === "unsure" || !scope ? UNSURE : planKey(scope, plan ?? UNKNOWN_PLAN.id));

  const save = async () => {
    if (!jobTitle || !tool || onFeet == null || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/ai-fluent/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobTitle, tool, toolPlan: toPlanKey(), onFeet, picks: [...chosen] }),
      });
      if (!r.ok) throw new Error(String(r.status));
      router.push("/ai-fluent/course");
    } catch {
      setBusy(false);
      setFailed(true);
    }
  };

  const back = (to: Step) => (
    <button type="button" className="lp-back" onClick={() => go(to)}>
      <span aria-hidden>&larr;</span> Back
    </button>
  );
  const head = (question: string, lead?: string) => (
    <>
      <p className="lp-step">Step {STEP_NO[step]} of 5</p>
      <h1 className="lp-q">{question}</h1>
      {lead && <p className="lp-lead">{lead}</p>}
    </>
  );

  const row = (key: string, selected: boolean, onClick: () => void, title: ReactNode, sub?: ReactNode, icon?: ReactNode) => (
    <button key={key} type="button" className="lp-row" data-selected={selected ? "" : undefined} aria-pressed={selected} onClick={onClick}>
      {icon}
      <span className="lp-row-t">
        <b>{title}</b>
        {sub && <small>{sub}</small>}
      </span>
      <span className="lp-dot" aria-hidden />
    </button>
  );

  const moduleRow = (m: LibraryModule, why?: string | null) => {
    const on = chosen.has(m.n);
    return (
      <li key={m.n}>
        <button type="button" className="lp-mod" data-on={on ? "" : undefined} aria-pressed={on} onClick={() => toggle(m.n)}>
          <span className="lp-tick" aria-hidden>{on ? "✓" : ""}</span>
          <span className="lp-mod-t">
            <b>{m.title}</b>
            <small>{m.promise}</small>
            {why && <em>{why}</em>}
          </span>
          <span className="lp-min">{m.minutes} min{m.phoneFirst ? <i>Phone</i> : null}</span>
        </button>
      </li>
    );
  };

  let body: ReactNode;
  if (step === "job") {
    const typed = query.trim();
    const exact = results.some((r) => r.title.toLowerCase() === typed.toLowerCase());
    body = (
      <>
        {head("What is your job?", "Type it the way you would say it. We will suggest the modules that fit.")}
        <label className="lp-search">
          <span className="lp-sr">Your job title</span>
          <input
            type="search"
            value={query}
            autoFocus
            autoComplete="off"
            placeholder="For example: site manager, nurse, payroll"
            onChange={(e) => {
              setQuery(e.target.value);
              setJobTitle(null);
            }}
          />
        </label>
        <div className="lp-rows" role="group" aria-label="Matching jobs">
          {results.map((r) => row(r.title, jobTitle === r.title, () => setJobTitle(r.title), r.title))}
          {typed.length >= 2 && !exact && row("typed", jobTitle === typed && !jobByTitle(typed), () => setJobTitle(typed), <>Use &ldquo;{typed}&rdquo;</>, "My job is not in the list")}
        </div>
        <div className="lp-foot">
          <span />
          <button type="button" className="lp-btn" disabled={!jobTitle} onClick={() => go("tool")}>Next <span aria-hidden>&rarr;</span></button>
        </div>
      </>
    );
  } else if (step === "tool") {
    body = (
      <>
        {head("Which AI tool do you use at work?", "Your practice screens will be a full-size copy of it, on practice data.")}
        <div className="lp-rows" role="group" aria-label="AI tools">
          {TOOL_ORDER.map((id) =>
            row(
              id,
              tool === id,
              () => {
                if (tool !== id) setPlan(null);
                setTool(id);
              },
              TOOLS[id].name,
              TOOLS[id].maker,
              /* eslint-disable-next-line @next/next/no-img-element */
              <img className="lp-logo" src={TOOLS[id].logo} alt="" />,
            ),
          )}
        </div>
        <div className="lp-foot">
          {back("job")}
          <button type="button" className="lp-btn" disabled={!tool} onClick={() => go("scope")}>Next <span aria-hidden>&rarr;</span></button>
        </div>
      </>
    );
  } else if (step === "scope" && tool) {
    body = (
      <>
        {head(`Which ${TOOLS[tool].name} do you use?`)}
        <div className="lp-rows" role="group" aria-label="Which version">
          {row("personal", scope === "personal", () => setScope("personal"), "My own account", "Free or paid, set up by me")}
          {row("company", scope === "company", () => setScope("company"), "My company gave it to me", "A work account or licence")}
          {row("unsure", scope === "unsure", () => setScope("unsure"), "Not sure")}
        </div>
        {scope === "personal" && <p className="lp-rule" role="note">{RULE_PERSONAL}</p>}
        {scope === "company" && <p className="lp-rule" data-tone="company" role="note">{RULE_COMPANY}</p>}
        {scope === "unsure" && (
          <div className="lp-rule" role="note">
            <b>How to tell.</b> {HOW_TO_TELL} {RULE_PERSONAL}
          </div>
        )}
        <div className="lp-foot">
          {back("tool")}
          <button type="button" className="lp-btn" disabled={!scope} onClick={() => go(scope === "unsure" ? "where" : "plan")}>Next <span aria-hidden>&rarr;</span></button>
        </div>
      </>
    );
  } else if (step === "plan" && tool && (scope === "personal" || scope === "company")) {
    const plans: { id: string; label: string; sub?: string }[] = [...PLANS[tool][scope], UNKNOWN_PLAN];
    const copilotWork = tool === "copilot" && scope === "company";
    body = (
      <>
        {head(
          copilotWork ? "Which Copilot label do you have?" : "Which plan is it?",
          copilotWork ? COPILOT_LABEL_HINT : "Some features are only on some plans. We will tell you when one is.",
        )}
        <div className="lp-rows" role="group" aria-label="Which plan">
          {plans.map((p) => row(p.id, plan === p.id, () => setPlan(p.id), p.label, p.sub))}
        </div>
        <div className="lp-foot">
          {back("scope")}
          <button type="button" className="lp-btn" disabled={!plan} onClick={() => go("where")}>Next <span aria-hidden>&rarr;</span></button>
        </div>
      </>
    );
  } else if (step === "where") {
    body = (
      <>
        {head("Where do you do most of your work?")}
        <div className="lp-rows" role="group" aria-label="Where you work">
          {row("desk", onFeet === false, () => setOnFeet(false), "At a desk", "In an office, at home or at a counter")}
          {row("feet", onFeet === true, () => setOnFeet(true), "On my feet", "On site, on the road, on a ward or a shop floor")}
        </div>
        <div className="lp-foot">
          {back(scope === "unsure" ? "scope" : "plan")}
          <button
            type="button"
            className="lp-btn"
            disabled={onFeet == null}
            onClick={() => {
              /* the suggestions follow the answers, unless they are editing a saved course */
              if (!editing) setTicked(null);
              go("course");
            }}
          >
            Next <span aria-hidden>&rarr;</span>
          </button>
        </div>
      </>
    );
  } else {
    const skills = modules.filter((m) => m.group === "skill");
    const shownFirst = suggested.map((s) => s.n);
    const extraTicked = [...chosen].filter((n) => !shownFirst.includes(n)).sort((a, b) => a - b);
    const short = Math.max(0, need - chosen.size);
    const jobWords = jobTitle ? jobPhrase(jobTitle) : "your job";
    const countWord = ["no", "one", "two", "three", "four", "five", "six"][suggested.length] ?? String(suggested.length);
    body = (
      <>
        <p className="lp-step">Step 5 of 5</p>
        <h1 className="lp-q">Here is your course</h1>
        <p className="lp-lead">
          {editing ? "Tick or untick as you like. Anything you have done stays done." : "We have ticked the modules that fit. Tick or untick as you like, and change it any time from your course."}
        </p>

        <section className="lp-block" aria-label="Always in your course">
          <h2>Everyone starts with these</h2>
          <p className="lp-inline">{core.map((m) => m.title).join(" · ")}</p>
        </section>

        <section className="lp-block" aria-label="Chosen for you">
          <h2>Chosen for you</h2>
          {nothingForJob && (
            <p className="lp-honest" role="note">
              Nothing in the library is written for {jobWords} yet. We have ticked {countWord} {suggested.length === 1 ? "skill" : "skills"} that help in almost any job. Add any others below.
            </p>
          )}
          <ul className="lp-mods">
            {shownFirst.map((n) => byN.get(n)).filter((m): m is LibraryModule => !!m).map((m) => moduleRow(m, reasons.get(m.n)))}
            {extraTicked.map((n) => byN.get(n)).filter((m): m is LibraryModule => !!m).map((m) => moduleRow(m))}
          </ul>
        </section>

        <section className="lp-block" aria-label="Add more">
          <h2>Add more</h2>
          <details className="lp-fam">
            <summary>Skills for any job <small>{skills.length}</small></summary>
            <ul className="lp-mods">{skills.map((m) => moduleRow(m, reasons.get(m.n)))}</ul>
          </details>
          {families.map((f) => {
            const list = modules.filter((m) => m.family === f.id);
            return (
              <details className="lp-fam" key={f.id}>
                <summary>{f.title} <small>{list.length}</small></summary>
                <ul className="lp-mods">{list.map((m) => moduleRow(m, reasons.get(m.n)))}</ul>
              </details>
            );
          })}
        </section>

        <section className="lp-block" aria-label="To finish">
          <h2>To finish</h2>
          <p className="lp-inline">{finish.map((m) => m.title).join(" · ")}: one real piece of your own work, then the final assessment.</p>
        </section>

        <div className="lp-total" ref={bar}>
          <span role="status">
            <span><b>{chosen.size} chosen</b> · about {duration(minutes)} in all</span>
            <small>{short ? `Tick ${short} more to make ${need}: you finish with the core, ${need} of yours and your own job.` : `You finish with the core, any ${need} of yours and your own job.`}</small>
          </span>
          <span className="lp-total-go">
            {!startAtCourse && back("where")}
            <button type="button" className="lp-btn" disabled={busy || short > 0} onClick={save}>
              {busy ? "Saving" : editing ? "Save my course" : "Start my course"} <span aria-hidden>&rarr;</span>
            </button>
          </span>
        </div>
        {failed && <p className="lp-error" role="alert">That did not save. Check your connection and try again.</p>}
      </>
    );
  }

  return (
    <div className="lp" style={vars} data-step={step} onFocus={step === "course" ? keepFocusClear : undefined}>
      {body}
    </div>
  );
}
