"use client";

/* Cyber Awareness Module 8, "Report It": the `reports` practice on the v2
 * player (rollout design, section 5, Cyber Awareness M8).
 *
 * Four things go wrong across one Thursday. Each opens on what happened,
 * where it happened: the lookalike sign-in page in Edge going blank, the
 * email to the wrong Sam in Outlook's Sent Items, the call in the iPhone's
 * Recents, the empty luggage rack as the course's own drawing. Then the
 * learner builds the report, as the live player has it
 * (app/ai-cleared/engine/ClearedPlayer.tsx, lines 2657-2892):
 *
 *  1. who to tell first, and how: the manifest's four routes in the coach;
 *     the route's real channel then opens on the screen (the contact's card
 *     on the iPhone, a Teams chat, a new Outlook email). Ringing the
 *     contact, or the caller, from the iPhone is the same choice.
 *  2. the details: chips in the coach; each one picked is written into the
 *     real message (the email body, the Teams compose box) or, on a call,
 *     said, and shown as the call's Live Captions.
 *  3. what to do while waiting: the coach.
 *
 * Then the real Send (Outlook, Teams) or End on the call, and the model
 * report, what happens next by the clock and the cost of silence in the
 * coach. After the fourth, the day's result; its Next is the live player's
 * "Continue to Prove", and only then is onComplete({}) called. Nothing the
 * course says is drawn inside an app. */

import "@/app/corporate-v2/inbox/inbox.css";
import "./reports.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { contactPersonName, type ReportChoice, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { BrowserFrame } from "@/app/corporate-v2/shell/Workstation";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { OutlookSurface, type ComposeDraft, type MailFolder, type MailItem } from "@/app/corporate-v2/surfaces/outlook";
import { InCall, IPhone, LockScreen, PhoneApp, type Caption, type PhoneTab, type RecentCall } from "@/app/corporate-v2/surfaces/phone";
import { MicrosoftSignIn, type SignInStep } from "@/app/corporate-v2/surfaces/web";
import type { PracticeCoach, PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { useDeskSwitch } from "@/app/corporate-v2/inbox/deskSide";
import { TeamsSurface, type TeamsMessage } from "@/app/corporate-v2/surfaces/teams";
import {
  CHIP_STATE,
  EMPTY_REPORT,
  HABIT,
  afterOf,
  STAMP,
  bestOf,
  callRoute,
  channelFor,
  channelOfRoute,
  chipState,
  clockOf,
  dayLine,
  dayMark,
  dayScore,
  detailsCheck,
  gapsOf,
  headline,
  linesOf,
  reportTime,
  reportVerdict,
  ringBackRoute,
  stageOf,
  type Channel,
  type ReportDraft,
  type Stage,
} from "./logic";
import { buildWorld, DAY, FAKE_SIGNIN_URL, outgoingCall, TAB_ICON } from "./world";

type Desk = "edge" | "outlook" | "teams";
type PhoneScreen =
  | { k: "lock" }
  | { k: "app"; tab: PhoneTab; contact?: string; n: number }
  | { k: "call"; kind: "report" | "other"; name: string; number: string; label?: string; connected: boolean };

/* One incident's screen, kept per incident so Back shows it as it was left. */
type Ui = {
  desk: Desk;
  phone: PhoneScreen;
  signin: SignInStep;
  folder: MailFolder;
  openId: string | null;
  compose: boolean;
  /* The channel the learner actually used, when they rang from the iPhone. */
  via?: Channel;
  /* The contact's number they rang, for Recents. */
  called?: string;
  /* They rang the caller back (incident 3). */
  rangBack?: boolean;
};

const TONE = { best: "ok", ok: "warn", wrong: "crit" } as const;
const GRADE_TONE = { right: "ok", safe: "warn", wrong: "crit" } as const;

function initialUi(art: "link" | "mail" | "phone" | "laptop"): Ui {
  const base: Ui = { desk: "outlook", phone: { k: "lock" }, signin: "blank", folder: "inbox", openId: null, compose: false };
  if (art === "link") return { ...base, desk: "edge", signin: "email" };
  if (art === "mail") return { ...base, folder: "sent", openId: "wrong-sam" };
  if (art === "phone") return { ...base, phone: { k: "app", tab: "recents", n: 0 } };
  return base;
}

export default function ReportsPractice({ practise, fill: t, firm, learnerName, setCoach, onComplete, onBack }: PracticeProps<ReportsPractise>) {
  const rp = practise;
  const total = rp.incidents.length;
  const w = useMemo(() => buildWorld({ firmName: firm.name, contactName: contactPersonName(firm.contactName), contactRole: firm.contactRole, learnerName }), [firm.name, firm.contactName, firm.contactRole, learnerName]);
  const contact = w.contact.name;

  const [at, setAt] = useState(0);
  const [drafts, setDrafts] = useState<Record<number, ReportDraft>>({});
  const [uis, setUis] = useState<Record<number, Ui>>({});
  const [nudge, setNudge] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [focus, setFocus] = useState(0);
  const nonce = useRef(1);

  const summary = at >= total;
  const ii = Math.min(at, total - 1);
  const inc = rp.incidents[ii];
  const d = drafts[ii] ?? EMPTY_REPORT;
  const ui = uis[ii] ?? initialUi(inc.art);
  const channel: Channel | null = d.route === undefined ? ui.via ?? null : ui.via ?? channelFor(inc, d);
  const stage: Stage = stageOf(d, channel);
  const ready = stage === "send";
  const clock = d.sent || d.placed ? reportTime(inc) : clockOf(inc.time);

  const update = useCallback(
    (i: number, fn: (x: ReportDraft) => ReportDraft) => {
      setDrafts((all) => ({ ...all, [i]: fn(all[i] ?? EMPTY_REPORT) }));
      setNudge(false);
      setFocus((f) => f + 1);
    },
    [],
  );
  const setUi = useCallback((i: number, fn: (x: Ui) => Ui) => setUis((all) => ({ ...all, [i]: fn(all[i] ?? initialUi(rp.incidents[i].art)) })), [rp.incidents]);
  const phoneApp = (tab: PhoneTab, contactId?: string): PhoneScreen => ({ k: "app", tab, contact: contactId, n: nonce.current++ });

  /* Open the route's channel on the screen. */
  const openChannel = useCallback(
    (i: number, ch: Channel) => {
      if (ch === "call") setUi(i, (u) => (u.phone.k === "call" ? u : { ...u, phone: { k: "app", tab: "contacts", contact: "contact", n: nonce.current++ } }));
      else if (ch === "teams") setUi(i, (u) => ({ ...u, desk: "teams" }));
      else setUi(i, (u) => ({ ...u, desk: "outlook", compose: true }));
    },
    [setUi],
  );

  const pickRoute = (oi: number) => {
    if (d.route !== undefined) return;
    const after: ReportDraft = { ...d, route: oi };
    update(ii, () => after);
    const ch = ui.via ?? channelFor(inc, after);
    if (ch) openChannel(ii, ch);
  };

  /* Incident 1: the lookalike page, filled in, goes blank a moment after
   * it opens, as the manifest tells it. */
  useEffect(() => {
    if (summary || inc.art !== "link" || ui.signin !== "email") return;
    const id = window.setTimeout(() => setUi(ii, (u) => ({ ...u, signin: "blank" })), 1800);
    return () => window.clearTimeout(id);
  }, [summary, inc.art, ui.signin, ii, setUi]);

  /* A call rings, then is answered (the contact) or rings out (anyone else). */
  useEffect(() => {
    const ph = ui.phone;
    if (summary || ph.k !== "call" || ph.connected) return;
    const report = ph.kind === "report";
    const id = window.setTimeout(
      () => {
        if (report) {
          setUi(ii, (u) => (u.phone.k === "call" ? { ...u, phone: { ...u.phone, connected: true } } : u));
          update(ii, (x) => ({ ...x, placed: true }));
        } else {
          setUi(ii, (u) => ({ ...u, phone: { k: "app", tab: "recents", n: nonce.current++ } }));
        }
      },
      report ? 1500 : 2600,
    );
    return () => window.clearTimeout(id);
  }, [summary, ui.phone, ii, setUi, update]);

  /* Any number tapped on the iPhone. */
  const onPhoneCall = (number: string, name?: string) => {
    if (summary) return;
    const ownNumber = w.contactNumbers.includes(number);
    if (ownNumber && !d.sent && !d.placed) {
      const ri = d.route === undefined ? callRoute(inc) : d.route;
      if (ri >= 0) {
        if (d.route === undefined) update(ii, (x) => ({ ...x, route: ri }));
        const label = w.phoneContacts[0].numbers.find((n) => n.number === number)?.label;
        setUi(ii, (u) => ({ ...u, via: "call", called: number, phone: { k: "call", kind: "report", name: w.contact.name, number, label, connected: false } }));
        return;
      }
    }
    const rb = ringBackRoute(inc);
    if (number === w.caller.number && rb >= 0) {
      if (d.route === undefined) {
        /* the same choice as the coach's "Ring the number back"; once it
         * rings out, the report's own channel opens */
        update(ii, (x) => ({ ...x, route: rb }));
        const ch = channelFor(inc, { ...d, route: rb });
        if (ch) window.setTimeout(() => openChannel(ii, ch), 2700);
      }
      setUi(ii, (u) => ({ ...u, rangBack: true, phone: { k: "call", kind: "other", name: number, number, connected: false } }));
      return;
    }
    setUi(ii, (u) => ({ ...u, phone: { k: "call", kind: "other", name: name ?? number, number, connected: false } }));
  };

  const onEndCall = () => {
    const ph = ui.phone;
    if (ph.k !== "call") return;
    if (ph.kind === "report" && ph.connected) {
      if (!ready) {
        setNudge(true);
        return;
      }
      update(ii, (x) => ({ ...x, sent: true }));
      setUi(ii, (u) => ({ ...u, phone: phoneApp("recents") }));
      return;
    }
    if (ph.kind === "report") setUi(ii, (u) => ({ ...u, phone: phoneApp("contacts", "contact") }));
    else setUi(ii, (u) => ({ ...u, phone: phoneApp("recents") }));
  };

  const send = () => {
    if (d.sent) return;
    if (!ready) {
      setNudge(true);
      return;
    }
    update(ii, (x) => ({ ...x, sent: true }));
    if (channel === "email") setUi(ii, (u) => ({ ...u, compose: false }));
  };

  /* ---------- what each app holds, given the day so far ---------- */
  const lines = linesOf(inc, d, channel, t);
  const mailsSent: MailItem[] = rp.incidents.flatMap((x, i) => {
    const dr = drafts[i];
    const u = uis[i];
    const ch = dr && dr.route !== undefined ? u?.via ?? channelFor(x, dr) : null;
    if (!dr?.sent || ch !== "email" || i > ii) return [];
    const tm = reportTime(x);
    return [{ id: `report-${i}`, from: w.me, to: [w.contactRcpt], subject: "(No subject)", time: tm, when: `${DAY.short} ${DAY.numeric} ${tm}`, body: linesOf(x, dr, ch, t) }];
  });
  const byTime = (a: { time: string }, b: { time: string }) => b.time.localeCompare(a.time);
  const sentItems = [...mailsSent, ...(clock >= w.wrongSam.time ? [w.wrongSam] : [])].sort(byTime);
  const inboxItems = clock >= w.phish.time ? [w.phish] : [];
  const teamsSent: TeamsMessage[] = rp.incidents.flatMap((x, i) => {
    const dr = drafts[i];
    const u = uis[i];
    const ch = dr && dr.route !== undefined ? u?.via ?? channelFor(x, dr) : null;
    if (!dr?.sent || ch !== "teams" || i > ii) return [];
    return [{ id: `t-${i}`, mine: true, time: reportTime(x), lines: linesOf(x, dr, ch, t) }];
  });
  const recents: RecentCall[] = [];
  rp.incidents.forEach((x, i) => {
    if (i > ii) return;
    const u = uis[i];
    const dr = drafts[i];
    if (x.art === "phone") recents.push(w.caller);
    if (u?.rangBack) recents.push({ id: `rb-${i}`, number: w.caller.number, label: "United Kingdom", when: clockOf(x.time), day: "Today", outgoing: true });
    if (u?.called && dr?.placed) recents.push(outgoingCall(`out-${i}`, w, u.called, reportTime(x)));
  });
  recents.sort((a, b) => b.when.localeCompare(a.when));

  /* ---------- the coach ---------- */
  const latestRef = useRef<string>("");
  const buildCoach = (): PracticeCoach => {
    const dayList = (
      <div className="cm8-day">
        <span className="cv2-label">Today&rsquo;s incidents</span>
        <ul className="cv2-list">
          {rp.incidents.map((x, i) => {
            const sent = !!drafts[i]?.sent;
            return (
              <li key={i} className={dayMark(x, drafts[i], i === at)}>
                <button type="button" className="cm8-day-row" disabled={!sent || i === at} onClick={() => goTo(i)}>
                  <span className="cm8-day-time">{clockOf(x.time)}</span>
                  <span>{t(x.title)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );

    if (summary) {
      const s = dayScore(rp, drafts);
      const tone = s.right === s.total ? "ok" : s.verdicts.some((v) => v === "wrong") ? "crit" : "warn";
      return {
        eyebrow: "Practise · a day of reports to write",
        title: "That was your day.",
        children: (
          <>
          <div className={`cv2-fb ${tone}`} role="status">
            <b className="h">{dayLine(s)}</b>
            {t(HABIT)}
          </div>
          <ol className="cm8-log" aria-label="Your day">
            {rp.incidents.map((x, i) => {
              const dr = drafts[i] ?? EMPTY_REPORT;
              const v = s.verdicts[i];
              const best = bestOf(x.route);
              const last = x.after[x.after.length - 1];
              /* UAT 12-22: "Best" only when the route was not the best,
               * and what else fell short, so a gap is never unexplained */
              const routeBest = dr.route !== undefined && x.route[dr.route].grade === "best";
              return (
                <li key={i} data-state={v ?? "wrong"}>
                  <span className="cm8-log-time">{clockOf(x.time)}</span>
                  <span className="cm8-log-body">
                    <b>{t(x.title)}</b>
                    {last && <small>{`${last.time} · ${t(last.text)}`}</small>}
                    <span>You: <b>{dr.route !== undefined ? t(x.route[dr.route].label) : "-"}</b></span>
                    {v !== "right" && !routeBest && best && <span>Best: <b>{t(best.label)}</b></span>}
                    {v !== "right" &&
                      gapsOf(x, dr, t).map((g, gi) => (
                        <span key={gi}>
                          {g.k}: <b>{g.text}</b>
                        </span>
                      ))}
                  </span>
                </li>
              );
            })}
          </ol>
          </>
        ),
        back: () => goTo(total - 1),
        next: { label: "Continue to Prove", onClick: () => onComplete({}) },
      };
    }

    const choices = (list: ReportChoice[], picked: number | undefined, onPick: (oi: number) => void, label: string) => (
      <div className="cm8-opts" role="group" aria-label={label}>
        {list.map((o, oi) => {
          const st = picked === undefined ? "" : o.grade === "best" ? "right" : oi === picked ? o.grade : "";
          return (
            <button key={oi} type="button" className="cm8-opt" data-state={st} data-picked={oi === picked} disabled={picked !== undefined} aria-pressed={oi === picked} onClick={() => onPick(oi)}>
              <b>{t(o.label)}</b>
              {o.desc && <small>{t(o.desc)}</small>}
            </button>
          );
        })}
      </div>
    );
    const fb = (o: ReportChoice, list: ReportChoice[]) => (
      <div className={`cv2-fb ${TONE[o.grade]}`} role="status">
        <b className="h">{headline(o, list, t)}</b>
        {t(o.why)}
      </div>
    );
    const stepHead = (n: number, text: string) => (
      <div className="cm8-step-h">
        <span className="cm8-n">{n}</span>
        {text}
      </div>
    );
    /* a finished step folds to one line; the one just finished stays open */
    const done = (n: number, text: string, picked: string, tone: "ok" | "warn" | "crit", open: boolean, body: ReactNode) => (
      <details className="cm8-step cm8-done" open={open} data-tone={tone}>
        <summary>
          <span className="cm8-n">{n}</span>
          <span className="cm8-done-t">
            <small>{text}</small>
            {picked}
          </span>
        </summary>
        <div className="cm8-done-body">{body}</div>
      </details>
    );

    const route = d.route !== undefined ? inc.route[d.route] : undefined;
    const mean = d.meanwhile !== undefined ? inc.meanwhile[d.meanwhile] : undefined;
    const check = d.checked ? detailsCheck(inc, d) : null;
    const v = d.sent ? reportVerdict(inc, d) : null;
    latestRef.current = stage;

    let task: ReactNode = undefined;
    if (stage === "route" && at === 0) task = t(rp.task);
    else if (stage === "dial") task = <>On the iPhone, tap <span className="cm8-ctl">call</span> on {contact}&rsquo;s card.</>;
    else if (stage === "details")
      task =
        channel === "call"
          ? <>You are through to {contact}. Each detail you pick below is what you say, and shows in the call&rsquo;s captions.</>
          : channel === "teams"
            ? <>Your chat with {contact} is open in Teams. Each detail you pick below is written into your message.</>
            : <>A new email to {contact} is open in Outlook. Each detail you pick below is written into it.</>;
    else if (stage === "send")
      task =
        channel === "call"
          ? <>That is your report. Press <span className="cm8-ctl">End</span> on the iPhone to finish the call.</>
          : channel === "teams"
            ? <>That is your report. Press <span className="cm8-ctl">Send</span> in Teams.</>
            : <>That is your report. Press <span className="cm8-ctl">Send</span> in Outlook.</>;
    /* UAT 12-22: the send step is also said under step 3, where the
     * learner is looking, not only in the task at the top of the coach. */
    const sendNext =
      stage === "send" && !nudge ? (
        <p className="cv2-task cm8-next" data-latest="true" role="status">
          {task} <span className="cm8-ctl">{at === total - 1 ? "See your day" : "Next incident"}</span> is ready after that.
        </p>
      ) : null;

    const step1 =
      stage === "route" ? (
        <section className="cm8-step" data-latest="true" aria-label="Step 1 of 3: who you tell first, and how">
          {stepHead(1, "Who do you tell first, and how?")}
          {choices(inc.route, d.route, pickRoute, "Who you tell first, and how")}
        </section>
      ) : route ? (
        done(1, "Who you tell first, and how", t(route.label), TONE[route.grade], stage === "dial" || stage === "details", (
          <>
            {fb(route, inc.route)}
            {channelOfRoute(inc, d.route!) === null && !ui.via && <p className="cm8-p cm8-muted">Now report it the best way: {t(bestOf(inc.route)?.label ?? "")}.</p>}
          </>
        ))
      ) : null;

    const chips = (
      <div className="cm8-chips" role="group" aria-label="Details for the report">
        {inc.details.map((x, di) => {
          const on = d.details.includes(di);
          return (
            <button
              key={di}
              type="button"
              className="cm8-chip"
              aria-pressed={on}
              data-on={on}
              data-state={d.checked ? chipState(inc, d, di) : ""}
              disabled={!!d.checked}
              onClick={() => update(ii, (y) => ({ ...y, details: y.details.includes(di) ? y.details.filter((k) => k !== di) : [...y.details, di] }))}
            >
              <span className="cm8-tick" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="12" height="12">
                  {on ? <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
                </svg>
              </span>
              <span>{t(x.text)}</span>
            </button>
          );
        })}
      </div>
    );
    const whyList = (
      <ul className="cm8-why">
        {inc.details.map((x, di) => {
          const st = chipState(inc, d, di);
          return (
            <li key={di} data-state={st}>
              <span className="cm8-why-k">{CHIP_STATE[st]}</span>
              <span>
                <b>{t(x.text)}</b> {t(x.why)}
              </span>
            </li>
          );
        })}
      </ul>
    );
    const step2 =
      stage === "details" ? (
        <section className="cm8-step" data-latest="true" aria-label="Step 2 of 3: what goes in the report">
          {stepHead(2, "What goes in the report? Pick every detail that helps, and leave out the rest.")}
          {chips}
          <button type="button" className="cv2-btn cm8-check" disabled={!d.details.length} onClick={() => update(ii, (x) => ({ ...x, checked: true }))}>
            Check my details
          </button>
        </section>
      ) : check ? (
        done(2, "What goes in the report", check.body, TONE[check.tone], stage === "meanwhile", (
          <>
            <div className={`cv2-fb ${TONE[check.tone]}`} role="status">
              <b className="h">{check.title}</b>
              {check.body}
            </div>
            {whyList}
          </>
        ))
      ) : null;

    const step3 =
      stage === "meanwhile" ? (
        <section className="cm8-step" data-latest="true" aria-label="Step 3 of 3: what you do while you wait">
          {stepHead(3, "What do you do while you wait?")}
          {choices(inc.meanwhile, d.meanwhile, (oi) => update(ii, (x) => ({ ...x, meanwhile: oi })), "What you do while you wait")}
        </section>
      ) : mean ? (
        done(3, "What you do while you wait", t(mean.label), TONE[mean.grade], stage === "send", fb(mean, inc.meanwhile))
      ) : null;

    const result = v ? (
      <section className="cm8-result" data-latest="true" aria-label="Your report, sent">
        <div className={`cv2-fb ${GRADE_TONE[v]}`} role="status">
          <b className="h">{STAMP[v]}</b>
        </div>
        <div className="cm8-model">
          <span className="cv2-label">A model report · to {t(inc.model.to)} · {t(inc.model.via)}</span>
          {inc.model.lines.map((line, li) => (
            <p key={li}>{t(line)}</p>
          ))}
        </div>
        <div className="cm8-after">
          <span className="cv2-label">What happens next</span>
          <ol>
            {afterOf(inc, channel).map((a, ai) => (
              <li key={ai}>
                <span className="cm8-clock">{a.time}</span>
                <p>{t(a.text)}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="cm8-quiet">
          <b>If you had kept quiet.</b> {t(inc.ifQuiet)}
        </div>
      </section>
    ) : null;

    return {
      eyebrow: `Practise · ${inc.time}`,
      title: t(inc.title),
      task,
      children: (
        <>
          {stage === "route" && at === 0 && rp.scene && <p className="cm8-p cm8-muted">{t(rp.scene)}</p>}
          <div className="cm8-what">
            <span className="cv2-label">What happened</span>
            <p>{t(inc.happened)}</p>
            {inc.tempt && (
              <p className="cm8-tempt">
                <span>The voice in your head</span>&ldquo;{t(inc.tempt)}&rdquo;
              </p>
            )}
          </div>
          {step1}
          {step2}
          {step3}
          {nudge && !d.sent && (
            <div className="cv2-fb warn" role="status">
              <b className="h">Not yet.</b>
              Finish the three steps here first, then {channel === "call" ? "end the call" : "send it"}.
            </div>
          )}
          {sendNext}
          {result}
          {dayList}
        </>
      ),
      hint: `Incident ${at + 1} of ${total}`,
      back: at > 0 ? () => goTo(at - 1) : onBack,
      next: { label: at === total - 1 ? "See your day" : "Next incident", onClick: () => goTo(at + 1), disabled: !d.sent },
    };
  };

  const goTo = (i: number) => {
    setAt(i);
    setNudge(false);
    setStatus(null);
    setFocus((f) => f + 1);
    window.setTimeout(() => document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 }), 0);
  };

  /* The coach follows the practice's own state. */
  useEffect(() => {
    setCoach(buildCoach());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at, drafts, uis, nudge, summary]);

  /* Bring the step that has just opened into view in the coach. */
  useEffect(() => {
    if (!focus) return;
    const id = window.setTimeout(() => {
      const el = document.querySelector(".cv2-coach [data-latest='true']");
      if (el && latestRef.current !== "route") el.scrollIntoView({ block: latestRef.current === "send" ? "end" : "nearest", behavior: "smooth" });
    }, 90);
    return () => window.clearTimeout(id);
  }, [focus]);

  /* ---------- the screen ---------- */
  const draft: ComposeDraft = { from: w.me.address, to: [w.contactRcpt], cc: [], bcc: [], subject: "", body: lines.length ? lines : [""], attachments: [] };
  const hasEdge = inc.art === "link";

  let windowEl: ReactNode = null;
  if (ui.desk === "edge" && hasEdge) {
    const blank = ui.signin === "blank";
    windowEl = (
      <BrowserFrame
        tabs={[{ id: "t", title: blank ? FAKE_SIGNIN_URL.replace(/^https:\/\//, "") : "Sign in to your account", icon: blank ? TAB_ICON.globe : TAB_ICON.microsoft, url: FAKE_SIGNIN_URL }]}
        active="t"
        initials={learnerName.slice(0, 1).toUpperCase()}
        status={status}
      >
        <MicrosoftSignIn step={ui.signin} email={w.me.address} prefillEmail onHover={setStatus} onSubmit={() => setUi(ii, (u) => ({ ...u, signin: "blank" }))} />
      </BrowserFrame>
    );
  } else if (ui.desk === "teams") {
    windowEl = (
      <TeamsSurface
        me={w.me}
        firmName={firm.name}
        chats={[{ id: "contact", who: { name: w.contact.name, address: w.contact.address, dept: w.contact.title }, messages: teamsSent }]}
        openId="contact"
        draft={channel === "teams" && !d.sent ? lines : []}
        onSend={channel === "teams" ? send : undefined}
      />
    );
  } else {
    const folder = ui.folder;
    const items = folder === "sent" ? sentItems : folder === "inbox" ? inboxItems : [];
    windowEl = (
      <div className="cm8-ol">
        <OutlookSurface
          me={w.me}
          module="mail"
          /* New mail opens the report again if it was discarded. */
          onNewMail={channel === "email" && !d.sent ? () => setUi(ii, (u) => ({ ...u, compose: true })) : undefined}
          folder={folder}
          onFolder={(f) => setUi(ii, (u) => ({ ...u, folder: f, openId: null }))}
          items={items}
          openId={ui.compose ? null : ui.openId}
          onOpen={(id) => setUi(ii, (u) => ({ ...u, openId: id }))}
          people={[w.contact, w.samHere, w.samThere, w.phish.from]}
          compose={ui.compose && channel === "email" && !d.sent ? { draft, where: "inline" } : null}
          composeHandlers={{ onSend: send, onDiscard: () => setUi(ii, (u) => ({ ...u, compose: false })) }}
        />
      </div>
    );
  }

  /* A narrow screen shows the computer or the iPhone, one at a time
   * (inbox/deskSide.tsx); the incident decides which, then the
   * report's channel (a call on the iPhone, an email or a Teams message on
   * the computer), and a ringing call puts a dot on the iPhone. */
  const onPhone = ui.phone.k === "call" || channel === "call" || (!channel && inc.art === "phone");
  const sides = useDeskSwitch(onPhone ? "phone" : "computer", `${ii}:${channel ?? ""}:${ui.phone.k}`, { phone: ui.phone.k === "call" && !ui.phone.connected }, inc.art === "laptop" ? { computer: "Photo" } : undefined);
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: hasEdge, active: ui.desk === "edge" && hasEdge, onClick: hasEdge ? () => setUi(ii, (u) => ({ ...u, desk: "edge" })) : undefined },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: ui.desk === "outlook", onClick: () => setUi(ii, (u) => ({ ...u, desk: "outlook" })) },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: ui.desk === "teams", onClick: () => setUi(ii, (u) => ({ ...u, desk: "teams" })) },
  ];

  const ph = ui.phone;
  let phoneEl: ReactNode;
  let tone: "dark" | "light" = "light";
  if (ph.k === "call") {
    const captions: Caption[] = ph.kind === "report" && !d.sent ? linesOf(inc, d, "call", t).map((text, k) => ({ id: `c${d.details[k]}`, who: "You", text })) : [];
    phoneEl = <InCall key={`${ph.number}-${ph.kind}`} name={ph.name} label={ph.label} connected={ph.connected} captions={captions} onEnd={onEndCall} />;
  } else if (ph.k === "app") {
    tone = "dark";
    phoneEl = <PhoneApp key={ph.n} recents={recents} contacts={w.phoneContacts} me={learnerName} initialTab={ph.tab} initialContact={ph.contact} onCall={onPhoneCall} />;
  } else {
    phoneEl = <LockScreen date={DAY.lock} time={clock} notifications={[]} />;
  }

  return (
    <div className="ibx-screen cm8" data-incident={inc.art} data-stage={stage} data-side={sides.side}>
      {sides.sw}
      {inc.art === "laptop" ? (
        <div className="cm8-scene">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="cm8-photo" src="/corporate-v2/photos/m8-train-rack.webp" alt={`A photo: ${t(inc.title)}`} draggable={false} />
        </div>
      ) : (
        <div className="ibx-monitor">
          <WinDesk apps={apps} time={clock} date={DAY.numeric}>
            {windowEl}
          </WinDesk>
        </div>
      )}
      <div className="ibx-phone">
        <IPhone time={clock} tone={tone}>
          {phoneEl}
        </IPhone>
      </div>
    </div>
  );
}
