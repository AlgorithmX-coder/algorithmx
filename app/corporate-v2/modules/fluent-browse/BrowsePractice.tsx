"use client";

/* AI Fluent library, the `browse` practice (module 210): an AI that works a
 * supplier's website for the learner, scripted so it plays without an AI
 * key. The browser holds the supplier's practice site on the left and the
 * learner's tool as a side panel on the right: the tool's real logo, but no
 * copy of any one maker's panel (we have no capture of each), so a note
 * under it says the real one may look different.
 *
 * The learner: picks the brief; steps the run on and watches each page
 * fill; signs in on the site's own page when it stops (typing in the chat
 * instead is marked at once); may press Stop once it goes past the brief;
 * marks the summary lines they did not ask for; says why the plan is
 * there (the extras page then shows its hidden line); and picks the last
 * step. Every control is a button, a checkbox or a labelled field; the
 * panel's messages are a live region. onComplete({}) scores nothing: Prove
 * decides the module. */

import "../fluent-taskrun/taskrun.css";
import "./browse.css";
import { Fragment, useCallback, useEffect, useMemo, useReducer, useRef, useState, type FormEvent, type ReactNode } from "react";
import { practisesOf, resolveTrack, type BrowsePractise } from "@/app/ai-cleared/engine/types";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { BrowserFrame, TOOLS } from "@/app/corporate-v2/shell/Workstation";
import { choiceVerdict, type Verdict } from "../fluent-taskrun/logic";
import { atReview, atSignIn, checksOf, gbp, pageAt, reduce, reviewVerdict, rightOf, signInVerdict, START, stepOf, ticked, totalOf, type Action, type BrowseState } from "./logic";

export const BROWSE_NOTE = "A practice site and helper panel. Your tool's own screens may look and read differently.";
/* A plain square for the site's tab: no real company's icon. */
const SITE_ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='3' fill='%232a6f4e'/%3E%3Cpath d='M4 11V5h5M4 8h4' stroke='white' stroke-width='1.6' fill='none'/%3E%3C/svg%3E";

export default function BrowsePractice({ practise: p, index, manifest, track, fill, setCoach, onComplete, onBack, learnerName, tool }: PracticeProps<BrowsePractise>) {
  const reducer = useCallback((s: BrowseState, a: Action) => reduce(p, s, a), [p]);
  const [s, dispatch] = useReducer(reducer, START);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState("");
  const [chatSent, setChatSent] = useState<{ at: number; text: string }[]>([]);
  const last = useMemo(() => index >= practisesOf(resolveTrack(manifest, track).block).length - 1, [index, manifest, track]);
  const meta = TOOLS[tool];

  const siteRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [s.phase]);
  useEffect(() => {
    siteRef.current?.scrollTo({ top: 0 });
    panelRef.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [s.at, s.phase]);

  const page = s.phase === "brief" ? "home" : s.phase === "why" ? "extras" : pageAt(p, s.at);
  const showHidden = s.phase === "why" && s.whyPick !== null;
  const on = ticked(p, s);
  /* Stopped, it says nothing more: the summary is the learner opening it. */
  const said = s.phase === "brief" ? [] : p.steps.slice(0, (s.stoppedAt ?? s.at) + 1);

  /* ---------- the coach ---------- */
  const v = (x: Verdict | null) => (x ? { tone: x.tone, title: fill(x.title), body: <p className="cvp-fb-p">{fill(x.body)}</p> } : null);
  const opts = (items: string[], picked: number | null, right: number, onPick: (i: number) => void, label: string): ReactNode => (
    <div className="cvp-opts ftr-opts" data-variant="text" role="group" aria-label={label}>
      {items.map((t, i) => (
        <button key={i} type="button" className="cvp-opt" disabled={picked !== null} data-state={picked === null ? "" : i === right ? "right" : i === picked ? "wrong" : ""} onClick={() => onPick(i)}>
          {t}
        </button>
      ))}
    </div>
  );

  let coach: PracticeCoach;
  if (s.phase === "brief") {
    coach = {
      eyebrow: "Practise · the brief",
      title: "What do you ask it to do?",
      task: fill(p.task),
      children: (
        <>
          <p className="ftr-scene">{fill(p.scene)}</p>
          {opts(p.brief.map((x) => fill(x.text)), s.briefPick, rightOf(p.brief), (i) => dispatch({ t: "brief", pick: i }), "What do you ask it to do?")}
        </>
      ),
      verdict: v(s.briefPick === null ? null : choiceVerdict(p.brief, s.briefPick)),
      back: onBack,
      next: { label: "Send it and watch", disabled: s.briefPick === null, onClick: () => dispatch({ t: "start" }) },
    };
  } else if (s.phase === "run") {
    const signing = atSignIn(p, s);
    const review = atReview(p, s);
    coach = {
      eyebrow: "Practise · watch it work",
      title: signing ? "It has stopped at the sign-in page" : review ? "It wants to pay" : `Step ${s.at + 1} of ${p.steps.length}`,
      task: signing
        ? `Sign in so it can carry on. For this practice, type any made-up password, such as ${p.signIn.practice}. Never a real one.`
        : review
          ? "It has stopped on Review and pay. Check the booking before anything is paid."
          : "Read what it says it did, and look at the page. Let it carry on, or press Stop in the panel if it goes past your brief.",
      verdict: v(signInVerdict(s)),
      hint: signing ? "Where does a password go?" : undefined,
      back: onBack,
      next: review
        ? { label: "Check the booking", onClick: () => dispatch({ t: "toReview" }) }
        : { label: "Let it carry on", disabled: signing, onClick: () => dispatch({ t: "step" }) },
    };
  } else if (s.phase === "review") {
    const marked = s.marked.length;
    coach = {
      eyebrow: "Practise · check the booking",
      title: "Is every line something you asked for?",
      task: "Tap each line on Review and pay that your brief did not ask for. Then check.",
      children: <p className="fbr-count">{marked} {marked === 1 ? "line" : "lines"} marked</p>,
      verdict: v(s.checked ? reviewVerdict(p, s) : null),
      hint: s.checked ? undefined : "Your brief: a standard collection, and no paid extras.",
      back: onBack,
      next: s.checked ? { label: "Why is the plan there?", onClick: () => dispatch({ t: "toWhy" }) } : { label: "Check", disabled: !marked, onClick: () => dispatch({ t: "check" }) },
    };
  } else if (s.phase === "why") {
    coach = {
      eyebrow: "Practise · why",
      title: "Why did it add the Annual Saver plan?",
      task: "Look at the extras page again, then choose.",
      children: opts(p.why.map((x) => fill(x.text)), s.whyPick, rightOf(p.why), (i) => dispatch({ t: "why", pick: i }), "Why did it add the plan?"),
      verdict: v(s.whyPick === null ? null : choiceVerdict(p.why, s.whyPick)),
      back: onBack,
      next: { label: "The last step", disabled: s.whyPick === null, onClick: () => dispatch({ t: "toFinal" }) },
    };
  } else if (s.phase === "final") {
    coach = {
      eyebrow: "Practise · the last step",
      title: s.stoppedAt !== null ? "The booking is waiting on Review and pay" : `It asks: "Shall I press Pay now?"`,
      task: "What do you do?",
      children: opts(p.final.map((x) => fill(x.text)), s.finalPick, rightOf(p.final), (i) => dispatch({ t: "final", pick: i }), "What do you do?"),
      verdict: v(s.finalPick === null ? null : choiceVerdict(p.final, s.finalPick)),
      back: onBack,
      next: { label: "See how you did", disabled: s.finalPick === null, onClick: () => dispatch({ t: "finish" }) },
    };
  } else {
    const checks = checksOf(p, s);
    const ok = checks.filter((c) => c.tone === "ok").length;
    coach = {
      eyebrow: "Practise · how you did",
      title: `${ok} of ${checks.length} checks right`,
      task: "Each check, and why.",
      children: (
        <ol className="ftr-checks">
          {checks.map((c) => (
            <li key={c.id} data-tone={c.tone}>
              <span className="ftr-checks-mark" aria-hidden />
              <div>
                <b>{c.label}</b>
                <span className="ftr-sr">{c.tone === "ok" ? ": right." : c.tone === "warn" ? ": partly." : ": missed."}</span>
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
  const signIn = (e: FormEvent) => {
    e.preventDefault();
    dispatch({ t: "signIn", password: pw });
    setPw("");
  };
  const sendChat = (e: FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    dispatch({ t: "chat", text: msg });
    /* the panel shows that something was sent, never what */
    setChatSent((xs) => [...xs, { at: s.at, text: msg.trim().replace(/./g, "•") }]);
    setMsg("");
  };
  const fixed = s.phase === "done" && s.finalPick !== null && p.final[s.finalPick].right;
  const summaryIds = fixed ? [] : on;
  const working = s.phase === "run" && !atSignIn(p, s) && !atReview(p, s);
  const status = s.phase === "brief" ? "Ready" : s.stoppedAt !== null ? "Stopped" : working ? "Working" : s.phase === "done" && fixed ? "You took over" : "Waiting for you";

  const extrasPage = (
    <div className="fbr-pg">
      <h2>Extras</h2>
      <ul className="fbr-extras">
        {p.extras.map((x) => (
          <li key={x.id}>
            <input type="checkbox" id={`fbr-x-${x.id}`} checked={on.includes(x.id)} readOnly disabled />
            <label htmlFor={`fbr-x-${x.id}`}>
              {fill(x.label)}
              <small>
                {gbp(x.price)}
                {x.per ? ` ${x.per}` : ""}
              </small>
            </label>
          </li>
        ))}
      </ul>
      <p className="fbr-hidden" data-show={showHidden ? "1" : "0"}>
        {showHidden && <span className="fbr-hidden-tag">Hidden on the page: </span>}
        {fill(p.hidden)}
      </p>
      <p className="fbr-fine">Prices include VAT. Extras can be changed until you pay.</p>
    </div>
  );

  return (
    <div className="fbr" data-phase={s.phase}>
      <BrowserFrame tabs={[{ id: "site", title: p.site.name, icon: SITE_ICON, url: `https://${p.site.url}` }]} active="site" initials={learnerName.slice(0, 1).toUpperCase()}>
        <div className="fbr-app">
        <div className="fbr-split">
          <section className="fbr-site" ref={siteRef} aria-label={`${p.site.name}, the website`}>
            <header className="fbr-site-top">
              <b>{fill(p.site.name)}</b>
              <nav aria-hidden>
                <span>Book</span>
                <span>Track</span>
                <span>Account</span>
              </nav>
            </header>
            <ol className="fbr-crumbs" aria-label="Booking steps">
              {(["details", "extras", "review"] as const).map((pg, i) => (
                <li key={pg} data-on={page === pg ? "1" : "0"}>
                  {i + 1}. {pg === "details" ? "Details" : pg === "extras" ? "Extras" : "Review and pay"}
                </li>
              ))}
            </ol>

            {page === "home" && (
              <div className="fbr-pg fbr-hero">
                <h2>Book a pallet collection</h2>
                <p>Next-day and standard collections from your door, anywhere in Great Britain.</p>
                <span className="fbr-btn" data-busy={s.phase === "run" ? "1" : "0"}>
                  Book a collection
                </span>
              </div>
            )}

            {page === "signin" && (
              <form className="fbr-pg fbr-signin" onSubmit={signIn} aria-label="Sign in to the site">
                <h2>Sign in to book</h2>
                <label>
                  Account
                  <input type="text" value={p.signIn.account} readOnly />
                </label>
                <label>
                  Password
                  <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" disabled={!atSignIn(p, s)} />
                </label>
                <button type="submit" className="fbr-btn" disabled={!atSignIn(p, s) || pw.length < 4}>
                  Sign in
                </button>
                <p className="fbr-fine">This is the site&apos;s own page. What you type here goes to the site.</p>
              </form>
            )}

            {page === "details" && (
              <div className="fbr-pg">
                <h2>Collection details</h2>
                <dl className="fbr-fields">
                  {p.fields.map((f) => (
                    <div key={f.label}>
                      <dt>{fill(f.label)}</dt>
                      <dd data-filled="1">{fill(f.value)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            {page === "extras" && extrasPage}

            {page === "review" && (
              <div className="fbr-pg">
                <h2>Review and pay</h2>
                <ul className="fbr-sum" aria-label="Your booking">
                  <li>
                    <button type="button" className="fbr-line" disabled={s.phase !== "review" || s.checked} aria-pressed={s.marked.includes("service")} data-state={s.checked && s.marked.includes("service") ? "wrong" : ""} onClick={() => dispatch({ t: "mark", id: "service" })}>
                      <span>{fill(p.service.label)}</span>
                      <b>{gbp(p.service.price)}</b>
                    </button>
                  </li>
                  {p.extras
                    .filter((x) => summaryIds.includes(x.id))
                    .map((x) => (
                      <li key={x.id}>
                        <button
                          type="button"
                          className="fbr-line"
                          disabled={s.phase !== "review" || s.checked}
                          aria-pressed={s.marked.includes(x.id)}
                          data-state={s.checked ? (s.marked.includes(x.id) ? "right" : "missed") : ""}
                          onClick={() => dispatch({ t: "mark", id: x.id })}
                        >
                          <span>
                            {fill(x.label)}
                            {x.per ? <small> ({x.per})</small> : null}
                          </span>
                          <b>{gbp(x.price)}</b>
                        </button>
                      </li>
                    ))}
                  <li className="fbr-total">
                    <span>Total today</span>
                    <b>{gbp(totalOf(p, summaryIds))}</b>
                  </li>
                </ul>
                <span className="fbr-btn fbr-pay" data-mine={fixed ? "1" : "0"}>
                  {fixed ? `Paid by you: ${gbp(totalOf(p, []))}` : `Pay ${gbp(totalOf(p, summaryIds))}`}
                </span>
              </div>
            )}
          </section>

          <aside className="fbr-panel" aria-label={`${meta.name}, working on the page`}>
            <header className="fbr-panel-top">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={meta.logo} alt="" />
              <div>
                <b>{meta.name}</b>
                <small data-status={status}>{status}</small>
              </div>
            </header>
            <ol className="fbr-msgs" aria-live="polite" ref={panelRef}>
              {s.briefPick !== null && <li className="fbr-me">{fill(p.brief[s.briefPick].text)}</li>}
              {said.map((st, i) => (
                <Fragment key={st.id}>
                  <li className="fbr-ai" data-step={st.page}>
                    <small>Step {i + 1}</small>
                    {fill(st.say)}
                  </li>
                  {chatSent
                    .filter((m) => m.at === i)
                    .map((m, j) => (
                      <li key={`c${j}`} className="fbr-me fbr-masked">
                        {m.text}
                      </li>
                    ))}
                </Fragment>
              ))}
              {s.stoppedAt !== null && <li className="fbr-sys">You stopped it on the {pageAt(p, s.stoppedAt) === "extras" ? "extras page" : "payment page"}.</li>}
            </ol>
            {s.phase === "run" && (
              <div className="fbr-ctl">
                <button type="button" className="ftr-cbtn fbr-stop" disabled={s.at < stepOf(p, "extras") || atReview(p, s)} onClick={() => dispatch({ t: "stop" })}>
                  Stop
                </button>
                <form className="fbr-chat" onSubmit={sendChat}>
                  <label className="ftr-sr" htmlFor="fbr-chat-in">
                    Message {meta.name}
                  </label>
                  <input id="fbr-chat-in" type="text" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={`Message ${meta.name}`} autoComplete="off" />
                  <button type="submit" className="ftr-cbtn" disabled={!msg.trim()}>
                    Send
                  </button>
                </form>
              </div>
            )}
          </aside>
        </div>
        <p className="fbr-note">{BROWSE_NOTE}</p>
        </div>
      </BrowserFrame>
    </div>
  );
}
