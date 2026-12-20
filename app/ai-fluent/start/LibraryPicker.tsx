"use client";

import { useMemo, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { K } from "@/app/ai-cleared/engine/tokens";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { MAX_CHOSEN, MIN_CHOSEN_PASSED, moduleNotes, type LibraryModule, type WorkGroup } from "../library/catalogue";
import { coreMatches, groupsOf, searchModules } from "../library/work";
import { COPILOT_LABEL_HINT, HOW_TO_TELL, PLANS, RULE_COMPANY, RULE_PERSONAL, UNKNOWN_PLAN, UNSURE, planKey, scopeOf, type Scope } from "../library/plans";
import { MARK_LABEL, pickLimit, workLead, type ProgressMark } from "./limits";
import "./library-picker.css";

/* The AI Fluent picker (edition 2), three steps (BUILD-SPEC section 9):
 * the AI tool, whose account and which version, then "What do you do at
 * work?". No job question: the modules are grouped by kind of work, each
 * led by what the person does ("I send quotes to customers"), and nothing
 * is ticked for them. One search box over the list finds tasks, files and
 * software, and a typed job still finds sensible modules without the
 * screen showing a job. Four to ten at a time (MIN_CHOSEN_PASSED to
 * MAX_CHOSEN, limits.ts): at ten an unticked card cannot be ticked. In
 * edit mode each card says what the learner has done in it ("Done",
 * "Started"), since unticking takes it off their course home (its progress
 * is kept for when it comes back). Everything is saved once, at the end,
 * through /api/ai-fluent/plan; the server keeps only what it offers and
 * checks the same limits. */

const TOOL_ORDER: Tool[] = ["copilot", "chatgpt", "claude", "gemini"];
export const MIN_CHOSEN = MIN_CHOSEN_PASSED;

type Step = "tool" | "scope" | "plan" | "work";
const STEP_NO: Record<Step, number> = { tool: 1, scope: 2, plan: 2, work: 3 };

export type SavedAnswers = { tool: Tool | null; toolPlan: string | null; picks: number[] };

function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export default function LibraryPicker({ modules, saved, startAtWork, editing, marks = {} }: { modules: LibraryModule[]; saved: SavedAnswers; startAtWork: boolean; editing: boolean; marks?: Record<number, ProgressMark> }) {
  const router = useRouter();
  const byN = useMemo(() => new Map(modules.map((m) => [m.n, m])), [modules]);

  const [step, setStep] = useState<Step>(startAtWork ? "work" : "tool");
  const [tool, setTool] = useState<Tool | null>(saved.tool);
  const savedScope = scopeOf(saved.toolPlan);
  const [scope, setScope] = useState<Scope | "unsure" | null>(saved.toolPlan === UNSURE ? "unsure" : savedScope);
  const [plan, setPlan] = useState<string | null>(saved.toolPlan && saved.toolPlan !== UNSURE ? saved.toolPlan.split(":")[1] ?? null : null);
  const [chosen, setChosen] = useState<Set<number>>(() => new Set(editing ? saved.picks.filter((n) => byN.has(n)) : []));
  const [query, setQuery] = useState("");
  const [closed, setClosed] = useState<Set<WorkGroup>>(() => new Set());
  const [showChosen, setShowChosen] = useState(false);
  const [busy, setBusy] = useState(false);
  /* what went wrong on Save: the server's own plain message, or null for a
   * connection that failed */
  const [failed, setFailed] = useState<string | null | false>(false);
  const bar = useRef<HTMLDivElement>(null);

  /* The count and Start bar holds at the foot of the screen, so a card
   * reached with the keyboard is scrolled clear of it. */
  const keepFocusClear = (e: FocusEvent<HTMLDivElement>) => {
    const b = bar.current;
    const t = e.target;
    /* keyboard only: moving the page under a tap or a click loses it */
    if (!b || !(t instanceof HTMLElement) || b.contains(t) || !t.matches(":focus-visible")) return;
    const over = t.getBoundingClientRect().bottom - b.getBoundingClientRect().top + 12;
    if (over > 0) window.scrollBy({ top: over });
  };

  const core = useMemo(() => modules.filter((m) => m.group === "core"), [modules]);
  const finish = modules.filter((m) => m.group === "finish");
  const choosable = useMemo(() => modules.filter((m) => m.group === "skill" || m.group === "job"), [modules]);
  const groups = useMemo(() => groupsOf(choosable), [choosable]);
  const need = Math.min(MIN_CHOSEN, choosable.length);
  const limit = pickLimit(chosen.size, choosable.length);
  const short = limit.short;
  const minutes = [...core, ...finish].reduce((a, m) => a + m.minutes, 0) + [...chosen].reduce((a, n) => a + (byN.get(n)?.minutes ?? 0), 0);
  const searching = query.trim().length >= 2;
  const found = useMemo(() => (searching ? searchModules(query, choosable) : null), [searching, query, choosable]);
  const inCore = useMemo(() => (searching ? coreMatches(query, core) : []), [searching, query, core]);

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
  /* at the most, an unticked module cannot be ticked (its card says why) */
  const toggle = (n: number) =>
    setChosen((c) => {
      const next = new Set(c);
      if (next.has(n)) next.delete(n);
      else if (next.size < MAX_CHOSEN) next.add(n);
      return next;
    });
  const toggleGroup = (g: WorkGroup) =>
    setClosed((c) => {
      const next = new Set(c);
      if (next.has(g)) next.delete(g);
      else next.add(g);
      return next;
    });
  const toPlanKey = (): string => (scope === "unsure" || !scope ? UNSURE : planKey(scope, plan ?? UNKNOWN_PLAN.id));

  const save = async () => {
    if (!tool || busy || !limit.canSave) return;
    setBusy(true);
    setFailed(false);
    try {
      const r = await fetch("/api/ai-fluent/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool, toolPlan: toPlanKey(), picks: [...chosen] }),
      });
      if (!r.ok) {
        /* the server's own plain message (a limit, say), when it gave one */
        const said = r.status === 400 ? await r.json().then((j: { error?: unknown }) => (typeof j.error === "string" ? j.error : null)).catch(() => null) : null;
        setBusy(false);
        setFailed(said);
        return;
      }
      router.push("/ai-fluent/course");
    } catch {
      setBusy(false);
      setFailed(null);
    }
  };

  const back = (to: Step) => (
    <button type="button" className="lp-back" onClick={() => go(to)}>
      <span aria-hidden>&larr;</span> Back
    </button>
  );
  const head = (question: string, lead?: string) => (
    <>
      <p className="lp-step">Step {STEP_NO[step]} of 3</p>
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

  const card = (m: LibraryModule) => {
    const on = chosen.has(m.n);
    const note = moduleNotes(m).join(" ");
    const mark = marks[m.n];
    /* at the most: still focusable, so the reason is found, but not tickable */
    const locked = !on && limit.full;
    return (
      <li key={m.n}>
        <button
          type="button"
          className="lp-card"
          data-on={on ? "" : undefined}
          aria-pressed={on}
          aria-disabled={locked || undefined}
          aria-describedby={locked ? "lp-limit" : undefined}
          onClick={() => toggle(m.n)}
        >
          <span className="lp-tick" aria-hidden>
            {on ? "✓" : ""}
          </span>
          <span className="lp-card-t">
            <b>{m.does}</b>
            <small>
              {m.title} · <span className="lp-nw">{m.minutes} min</span>
              {m.phoneFirst ? <i>Phone</i> : null}
              {mark ? (
                <i className="lp-mark" data-mark={mark}>
                  {MARK_LABEL[mark]}
                </i>
              ) : null}
            </small>
            {note && <span className="lp-card-note">{note}</span>}
          </span>
        </button>
      </li>
    );
  };

  let body: ReactNode;
  if (step === "tool") {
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
          <span />
          <button type="button" className="lp-btn" disabled={!tool} onClick={() => go("scope")}>
            Next <span aria-hidden>&rarr;</span>
          </button>
        </div>
      </>
    );
  } else if (step === "scope" && tool) {
    body = (
      <>
        {head(`Whose ${TOOLS[tool].name} is it?`)}
        <div className="lp-rows" role="group" aria-label="Whose account">
          {row("personal", scope === "personal", () => setScope("personal"), "My own account", "Free or paid, set up by me")}
          {row("company", scope === "company", () => setScope("company"), "My company gave it to me", "A work account or licence")}
          {row("unsure", scope === "unsure", () => setScope("unsure"), "Not sure")}
        </div>
        {scope === "personal" && (
          <p className="lp-rule" role="note">
            {RULE_PERSONAL}
          </p>
        )}
        {scope === "company" && (
          <p className="lp-rule" data-tone="company" role="note">
            {RULE_COMPANY}
          </p>
        )}
        {scope === "unsure" && (
          <div className="lp-rule" role="note">
            <b>How to tell.</b> {HOW_TO_TELL} {RULE_PERSONAL}
          </div>
        )}
        <div className="lp-foot">
          {back("tool")}
          <button type="button" className="lp-btn" disabled={!scope} onClick={() => go(scope === "unsure" ? "work" : "plan")}>
            Next <span aria-hidden>&rarr;</span>
          </button>
        </div>
      </>
    );
  } else if (step === "plan" && tool && (scope === "personal" || scope === "company")) {
    const plans: { id: string; label: string; sub?: string }[] = [...PLANS[tool][scope], UNKNOWN_PLAN];
    const copilotWork = tool === "copilot" && scope === "company";
    body = (
      <>
        {head(copilotWork ? "Which Copilot label do you have?" : "Which plan is it?", copilotWork ? COPILOT_LABEL_HINT : "Some features are only on some plans. We will tell you when one is.")}
        <div className="lp-rows" role="group" aria-label="Which plan">
          {plans.map((p) => row(p.id, plan === p.id, () => setPlan(p.id), p.label, p.sub))}
        </div>
        <div className="lp-foot">
          {back("scope")}
          <button type="button" className="lp-btn" disabled={!plan} onClick={() => go("work")}>
            Next <span aria-hidden>&rarr;</span>
          </button>
        </div>
      </>
    );
  } else {
    const shownGroups = groups
      .map((g) => ({ ...g, list: found ? g.modules.filter((m) => found.has(m.n)) : g.modules }))
      .filter((g) => g.list.length > 0);
    const chosenList = [...chosen].map((n) => byN.get(n)).filter((m): m is LibraryModule => !!m);
    body = (
      <>
        {head(
          "What do you do at work?",
          workLead(editing, need),
        )}
        <p className="lp-core">
          Everyone also takes {core.length === 1 ? "one short core module" : `${core.length} short core modules`} first, and finishes with one real piece of their own work.
        </p>

        <div className="lp-find">
          <label className="lp-search">
            <span className="lp-sr">Search for a task or a tool</span>
            <input type="search" value={query} autoComplete="off" placeholder="Search for a task or a tool" onChange={(e) => setQuery(e.target.value)} />
          </label>
          {searching && (
            <p className="lp-found" role="status">
              {found && found.size > 0 ? `${found.size} ${found.size === 1 ? "module matches" : "modules match"}` : ""}
              {query && (
                <button type="button" className="lp-clear" onClick={() => setQuery("")}>
                  Clear search
                </button>
              )}
            </p>
          )}
          {inCore.length > 0 && (
            <p className="lp-incore" role="status">
              {inCore.map((m, i) => (
                <span key={m.n}>
                  {i > 0 && " "}
                  <b>&ldquo;{m.title}&rdquo;</b> is in the core: everyone takes it.
                </span>
              ))}
            </p>
          )}
        </div>

        {searching && found && found.size === 0 && inCore.length === 0 && (
          <div className="lp-empty" role="status">
            <b>Nothing matches &ldquo;{query.trim()}&rdquo;.</b>
            <p>Try a task, like invoices or rotas, a file, like a spreadsheet, or a tool you use, like Excel.</p>
            <button type="button" className="lp-btn lp-btn-quiet" onClick={() => setQuery("")}>
              Show every module
            </button>
          </div>
        )}

        <div className="lp-groups">
          {shownGroups.map((g) => {
            const isClosed = !searching && closed.has(g.id);
            const ticked = g.list.filter((m) => chosen.has(m.n));
            const list = isClosed ? ticked : g.list;
            return (
              <section key={g.id} className="lp-group" data-closed={isClosed ? "" : undefined} aria-labelledby={`lp-g-${g.id}`}>
                <h2 className="lp-group-h" id={`lp-g-${g.id}`}>
                  <button type="button" aria-expanded={!isClosed} disabled={searching} onClick={() => toggleGroup(g.id)}>
                    <span className="lp-chev" aria-hidden />
                    <span className="lp-group-t">{g.title}</span>
                    <span className="lp-group-n">
                      {ticked.length > 0 && <em>{ticked.length} ticked</em>}
                      <span>{g.list.length}</span>
                    </span>
                  </button>
                </h2>
                {list.length > 0 && <ul className="lp-cards">{list.map(card)}</ul>}
              </section>
            );
          })}
        </div>

        <div className="lp-total" ref={bar} data-short={short || limit.over ? "" : undefined}>
          {showChosen && chosenList.length > 0 && (
            <ul className="lp-chosen" aria-label="Your modules">
              {chosenList.map((m) => (
                <li key={m.n}>
                  <span>{m.does}</span>
                  <button type="button" aria-label={`Remove: ${m.does}`} onClick={() => toggle(m.n)}>
                    <span aria-hidden>&times;</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <span className="lp-total-row">
            <span role="status" className="lp-total-s">
              <button type="button" className="lp-count" aria-expanded={showChosen} disabled={!chosen.size} onClick={() => setShowChosen((v) => !v)}>
                <b>
                  {chosen.size} of {MAX_CHOSEN} chosen
                </b>
                {chosen.size > 0 && <span className="lp-chev" aria-hidden />}
              </button>
              <span className="lp-total-m">{chosen.size ? `about ${duration(minutes)} in all` : `Core and finish: about ${duration(minutes)}`}</span>
              {limit.line && (
                <small id="lp-limit" data-tone={limit.short || limit.over ? "short" : "full"}>
                  {limit.line}
                </small>
              )}
            </span>
            <span className="lp-total-go">
              {!startAtWork && back(scope === "unsure" ? "scope" : "plan")}
              <button type="button" className="lp-btn" disabled={busy || !limit.canSave} onClick={save}>
                {busy ? "Saving" : editing ? "Save my course" : "Start my course"} <span aria-hidden>&rarr;</span>
              </button>
            </span>
          </span>
        </div>
        {failed !== false && (
          <p className="lp-error" role="alert">
            {failed ?? "That did not save. Check your connection and try again."}
          </p>
        )}
      </>
    );
  }

  return (
    <div className="lp" style={vars} data-step={step} onFocus={step === "work" ? keepFocusClear : undefined}>
      {body}
    </div>
  );
}
