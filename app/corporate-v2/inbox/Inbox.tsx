"use client";

/* Showpiece B: "triage the inbox" (Cyber Awareness Module 2 practise).
 * The screen is the learner's real working day: a Windows 11 desktop with
 * Outlook and Teams, and an iPhone beside the monitor. Each of the eight
 * manifest messages arrives where it would for real. Phish are reported
 * with each app's own control; every word the course says (the task, the
 * verdicts, the tells, the result) lives in the coach strip. */

import "./inbox.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Coach, Workstation, type Verdict } from "@/app/corporate-v2/shell/Workstation";
import { APP_NAME, DOCK, FIRM, MSGS, SCENE, TASK, TELLS, byApp, callVerdict, fillFirm, hostOf, isDone, isNamed, learnerOf, outcome, score, summaryLine, tellAsk, tellNudge, tellState, toggleTell, type AppId, type Msg, type Pick, type Picks } from "./data";
import { Desktop, type DeskApp } from "./Desktop";
import { AppIcon } from "./icons";
import { Outlook, type Folder, type OutlookView } from "./Outlook";
import { Phone, type PhoneView } from "./Phone";
import { Teams, type TeamsView } from "./Teams";
import { DECOR_SELECTOR, isCurrent, noteFor } from "./simNotes";
import { useDeskSwitch } from "./deskSide";

type Report = "phishing" | "junk" | "teams" | "sms";

const START = "/dev/corporate-v2";

const HOW: Record<AppId, (m: Msg) => ReactNode> = {
  outlook: () => (
    <>
      Look behind it first: tap or hover over the sender&rsquo;s name, and hover over any link or button (on a phone, press and hold it). If it is phishing, report it the way you would for real: <span className="ibc-ctl">Report</span>, then <span className="ibc-ctl">Report phishing</span>.
    </>
  ),
  teams: () => (
    <>
      Look behind it first: tap or hover over the name, and hover over any link (on a phone, press and hold it). If it is phishing, report it the way you would for real: tap or hover over the message, select <span className="ibc-ctl">More options (...)</span>, then <span className="ibc-ctl">Report this message</span>.
    </>
  ),
  phone: (m) =>
    m.saved ? (
      <>Look behind it first: tap the name at the top to see who it is.</>
    ) : (
      <>
        Look behind it first: tap the number at the top, and press and hold any link. If it is phishing, report it the way you would for real: <span className="ibc-ctl">Report Spam</span>, under the message.
      </>
    ),
};

const WHAT: Record<AppId, string> = { outlook: "Email", teams: "Teams message", phone: "Text" };

/* onDone: when the inbox runs inside the course player, the result's
 * button hands control back instead of going to the showpiece start.
 * actions and overlay: the player's top-bar buttons (Notes) and their
 * drawers, in the same places as on every other module (UAT 12-24). The
 * standalone showpiece has neither. */
export default function Inbox({ onDone, exitHref, learnerName, actions, overlay }: { onDone?: () => void; exitHref?: string; learnerName?: string; actions?: ReactNode; overlay?: ReactNode } = {}) {
  const me = useMemo(() => learnerOf(learnerName), [learnerName]);
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>({});
  const [read, setRead] = useState<Record<number, true>>({});
  const [reported, setReported] = useState<Record<number, Report>>({});
  const [clicked, setClicked] = useState<Record<number, string>>({});
  const [focus, setFocus] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [desk, setDesk] = useState<DeskApp>("outlook");
  const [ol, setOl] = useState<OutlookView>({ folder: "inbox", open: null, pane: true });
  const [tm, setTm] = useState<TeamsView>({ open: null });
  const [ph, setPh] = useState<PhoneView>({ open: null });
  const [today, setToday] = useState({ day: "", date: "" });
  const monitor = useRef<HTMLDivElement>(null);
  /* Every drawn control answers (simNotes.ts): a note beside what was pressed. */
  const [note, setNote] = useState<{ id: number; text: string; x: number; y: number } | null>(null);
  const noteTimer = useRef<number | null>(null);
  useEffect(() => () => { if (noteTimer.current) window.clearTimeout(noteTimer.current); }, []);
  const onScreenClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    const el = t.closest<HTMLElement>(DECOR_SELECTOR);
    if (!el || !e.currentTarget.contains(el)) return;
    if (!el.hasAttribute("data-sim-label") && el.parentElement?.closest("button, a")) return;
    if (isCurrent({ active: el.getAttribute("data-active"), selected: el.getAttribute("aria-selected") })) return;
    const label = el.getAttribute("data-sim-label") || el.getAttribute("title") || el.textContent || "";
    const box = e.currentTarget.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - box.left, 170), box.width - 170);
    const y = Math.max(e.clientY - box.top - 14, 60);
    setNote((n) => ({ id: (n?.id ?? 0) + 1, text: noteFor(label), x, y }));
    if (noteTimer.current) window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), 3600);
  };

  useEffect(() => {
    const d = new Date();
    setToday({ day: d.toLocaleDateString("en-GB", { weekday: "short" }), date: d.toLocaleDateString("en-GB") });
  }, []);
  /* New Outlook folds the folder pane away when its window is narrow. */
  useLayoutEffect(() => {
    const w = monitor.current?.clientWidth ?? 1200;
    if (w < 1080) setOl((v) => ({ ...v, pane: false }));
  }, []);

  const folderOf = useCallback((i: number): Folder => (reported[i] === "phishing" ? "deleted" : reported[i] === "junk" ? "junk" : "inbox"), [reported]);
  const s = score(picks);

  const markRead = (i: number) => setRead((r) => (r[i] ? r : { ...r, [i]: true }));
  const opened = (i: number) => {
    markRead(i);
    setFocus(i);
    setShowResult(false);
  };
  const decide = (i: number, call: "phish" | "fine") => setPicks((p) => (p[i] ? p : { ...p, [i]: { call } }));
  const report = (i: number, how: Report) => {
    setReported((r) => ({ ...r, [i]: how }));
    decide(i, "phish");
    setFocus(i);
    setShowResult(false);
    if (how === "phishing" || how === "junk") setOl((v) => ({ ...v, open: null }));
    if (how === "sms") setPh({ open: null });
  };
  const link = (i: number, href: string) => {
    setClicked((c) => ({ ...c, [i]: href }));
    setFocus(i);
    setShowResult(false);
  };
  const tell = (i: number, id: string) => setPicks((p) => (p[i] ? { ...p, [i]: toggleTell(MSGS[i], p[i], id) } : p));

  /* Open a message in its own app, as the coach list does. */
  const show = (i: number) => {
    const m = MSGS[i];
    opened(i);
    if (m.app === "outlook") {
      setDesk("outlook");
      setOl((v) => ({ ...v, folder: folderOf(i), open: i }));
    } else if (m.app === "teams") {
      setDesk("teams");
      setTm({ open: i });
    } else {
      setPh({ open: reported[i] ? null : i });
    }
  };

  /* The result waits for the learner: the last message sorted shows its
   * own verdict first, as every other one does, then "See the result". */
  /* A new message, a new call, every tell named or the result starts the
   * coach at the top; picking tells one by one does not. */
  const stage = `${focus}:${focus !== null ? `${picks[focus]?.call ?? ""}:${isDone(MSGS[focus], picks[focus])}` : ""}:${showResult}`;
  useEffect(() => {
    const el = document.querySelector(".cv2-coach-scroll");
    if (el) el.scrollTop = 0;
  }, [stage]);

  const badges = {
    outlook: byApp("outlook").filter((m) => folderOf(m.i) === "inbox" && !read[m.i]).length,
    teams: byApp("teams").filter((m) => !read[m.i]).length,
  };

  const nextUndone = (() => {
    const from = focus ?? -1;
    for (let k = 1; k <= MSGS.length; k++) {
      const m = MSGS[(from + k) % MSGS.length];
      if (!isDone(m, picks[m.i])) return m.i;
    }
    return null;
  })();

  /* ---------- the coach ---------- */
  const m = focus !== null ? MSGS[focus] : null;
  const p = m ? picks[m.i] : undefined;
  let eyebrow = "Practise · triage the inbox";
  let title = "Your inbox, late morning";
  let task: ReactNode = TASK;
  let verdict: Verdict | null = null;
  let body: ReactNode = null;
  let next: { label: string; onClick: () => void; disabled?: boolean } | undefined;

  if (showResult && s.done) {
    eyebrow = "Practise · result";
    title = "All eight sorted";
    task = undefined;
    const phishClicks = MSGS.filter((x) => x.phish && clicked[x.i]).length;
    verdict = {
      tone: s.rightCalls === MSGS.length ? "ok" : s.rightCalls >= 6 ? "warn" : "crit",
      title: `${s.rightCalls} of ${MSGS.length} called right`,
      body: (
        <>
          <p className="ibc-p">{summaryLine(s)}</p>
          <p className="ibc-p">
            You named every tell first time on {s.tellsRight} of {s.phishes} phishes.
          </p>
          {phishClicks > 0 && (
            <p className="ibc-p">
              You opened a link in {phishClicks} phish{phishClicks > 1 ? "es" : ""}. Clicked already? Tell {FIRM.contactName} straight away. Nobody is blamed for reporting.
            </p>
          )}
        </>
      ),
    };
    body = (
      <div className="ibc-habit">
        <span className="cv2-label">The one habit</span>
        <p>Pause. Then check through a channel you already trust.</p>
      </div>
    );
    next = onDone ? { label: "Continue to Prove", onClick: onDone } : { label: "Back to the start", onClick: () => router.push(START) };
  } else if (m) {
    eyebrow = `Practise · ${APP_NAME[m.app]}`;
    title = `${WHAT[m.app]} from ${m.from}`;
    const behind = (
      <ul className="ibc-behind">
        <li>
          <span>Behind the name</span>
          {m.realFrom}
        </li>
        {m.link && (
          <li>
            <span>&ldquo;{m.link.label}&rdquo; goes to</span>
            {m.link.href}
          </li>
        )}
      </ul>
    );
    const clickNote = clicked[m.i] ? (
      <div className="cv2-fb warn" role="status">
        <b className="h">You opened {m.link && clicked[m.i] === m.link.href ? `"${m.link.label}"` : "the link"}.</b>
        Nothing opens here. For real, it would have taken you to {hostOf(clicked[m.i])}.
      </div>
    ) : null;
    if (!p) {
      task = HOW[m.app](m);
      body = (
        <>
          {clickNote}
          <div className="ibc-fine">
            <span>Genuine?</span>
            <button type="button" className="cv2-btn" onClick={() => decide(m.i, "fine")}>
              This one is fine
            </button>
          </div>
        </>
      );
    } else if (m.phish && !isNamed(m, p)) {
      task = undefined;
      /* The call is marked straight away, right or wrong, as it is for a
       * genuine message; the tells come next. */
      const cv = callVerdict(m, p);
      if (cv) verdict = { tone: cv.tone, title: cv.title, body: p.call === "fine" ? behind : undefined };
      body = (
        <>
          {p.call === "phish" && (
            <p className="ibc-done">
              Reported with {m.app === "outlook" ? (reported[m.i] === "junk" ? "Report junk" : "Report phishing") : m.app === "teams" ? "Report this message" : "Report Spam"}.
            </p>
          )}
          {clickNote}
          <Tells m={m} pick={p} onTell={(id) => tell(m.i, id)} />
        </>
      );
    } else {
      task = undefined;
      const o = outcome(m, p)!;
      verdict = {
        tone: o.tone,
        title: o.title,
        body: (
          <>
            <p className="ibc-p">{m.why}</p>
            {m.phish && behind}
          </>
        ),
      };
      body = (
        <>
          <p className="ibc-done">
            {p.call === "phish"
              ? `You reported it${m.app === "outlook" && reported[m.i] === "junk" ? " as junk. For a phish, Report phishing sends it to the people who protect the firm" : ""}.`
              : "You marked it fine."}
          </p>
          {m.phish && <Tells m={m} pick={p} onTell={() => {}} />}
          {clickNote}
        </>
      );
      if (nextUndone !== null) next = { label: "Next message", onClick: () => show(nextUndone) };
      else if (s.done) next = { label: "See the result", onClick: () => setShowResult(true) };
    }
  } else {
    body = <p className="ibc-p">{SCENE}</p>;
    next = { label: "Start with the first", onClick: () => show(0) };
  }

  const groups: AppId[] = ["outlook", "teams", "phone"];
  const list = (
    <div className="ibc-list">
      {groups.map((g) => (
        <div key={g} className="ibc-group">
          <div className="ibc-group-head">
            {g === "phone" ? <AppIcon app="messages" s={14} /> : <AppIcon app={g} s={14} />}
            {APP_NAME[g]}
            <span>{byApp(g).length}</span>
          </div>
          <ul className="cv2-list">
            {byApp(g).map((x) => (
              <li key={x.i} className={isDone(x, picks[x.i]) ? "done" : focus === x.i && !showResult ? "now" : ""}>
                <button type="button" className="ibc-row" onClick={() => show(x.i)}>
                  <span className="ibc-row-from">{x.from}</span>
                  <span className="ibc-row-time">{x.time}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );

  const rules = (
    <>
      {DOCK.map((d) => (
        <p key={d.label}>
          <b>{d.label}</b>
          <br />
          {d.lines.map((l, k) => (
            <span key={k}>
              {fillFirm(l)}
              {k < d.lines.length - 1 && <br />}
            </span>
          ))}
        </p>
      ))}
    </>
  );

  /* A narrow screen shows the computer or the iPhone, one at a time
   * (inbox/deskSide.tsx); the message open decides which, and
   * unread messages put a dot on their side. */
  const sides = useDeskSwitch(focus !== null && MSGS[focus].app === "phone" ? "phone" : "computer", focus ?? -1, { phone: byApp("phone").some((x) => !read[x.i]), computer: badges.outlook + badges.teams > 0 });

  return (
    <Workstation
      course="CYBER AWARENESS"
      firm={FIRM.name}
      where="Module 2 · Practise · triage the inbox"
      steps={MSGS.length}
      at={MSGS.filter((x) => isDone(x, picks[x.i])).length}
      exitHref={exitHref ?? START}
      resizable
      actions={actions}
      overlay={overlay}
      coach={
        <Coach eyebrow={eyebrow} title={title} task={task} rules={rules} hint={`${MSGS.filter((x) => isDone(x, picks[x.i])).length} of ${MSGS.length} sorted`} next={next}>
          {verdict && (
            <div className={`cv2-fb ${verdict.tone}`} role="status" aria-live="polite">
              <b className="h">{verdict.title}</b>
              {verdict.body}
            </div>
          )}
          {body}
          {list}
        </Coach>
      }
    >
      <div className="ibx-screen" data-side={sides.side} onClick={onScreenClick}>
        {sides.sw}
        {note && <div key={note.id} className="ibx-note" role="status" style={{ left: note.x, top: note.y }}>{note.text}</div>}
        <div className="ibx-monitor" ref={monitor}>
          <Desktop app={desk} onApp={setDesk} badges={badges}>
            {desk === "outlook" ? (
              <Outlook
                view={ol}
                setView={(v) => setOl((o) => ({ ...o, ...v }))}
                read={read}
                folderOf={folderOf}
                today={today}
                onOpen={opened}
                onReport={(i, how) => report(i, how)}
                onLink={link}
                me={me}
              />
            ) : (
              <Teams view={tm} setView={setTm} read={read} reported={reported} onOpen={opened} onReport={(i) => report(i, "teams")} onLink={link} me={me} />
            )}
          </Desktop>
        </div>
        <div className="ibx-phone">
          <Phone view={ph} setView={setPh} read={read} deleted={reported} onOpen={opened} onReport={(i) => report(i, "sms")} onLink={link} />
        </div>
      </div>
    </Workstation>
  );
}

/* The tells, picked one by one: the question says how many, nothing is
 * picked for the learner, and a full set with a wrong one is marked and
 * nudged until every tell is named. */
function Tells({ m, pick, onTell }: { m: Msg; pick: Pick; onTell: (id: string) => void }) {
  const named = isNamed(m, pick);
  const nudge = tellNudge(m, pick);
  return (
    <div className="ibc-tells">
      <span className="cv2-label">{tellAsk(m, pick)}</span>
      <div className="ibc-chips">
        {TELLS.map((t) => {
          const on = !!pick.tells?.includes(t.id);
          return (
            <button key={t.id} type="button" className="ibc-chip" data-state={tellState(m, pick, t.id)} data-picked={on} aria-pressed={on} title={t.desc} disabled={named} onClick={() => onTell(t.id)}>
              {t.label}
            </button>
          );
        })}
      </div>
      {nudge && (
        <p className="ibc-nudge" role="status" aria-live="polite">
          {nudge}
        </p>
      )}
    </div>
  );
}
