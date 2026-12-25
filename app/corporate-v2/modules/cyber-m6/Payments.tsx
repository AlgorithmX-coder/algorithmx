"use client";

/* Cyber Awareness Module 6 practice, "payments", on the v2 desktop
 * (rollout design, section 5, Cyber Awareness M6). The week's six payment
 * requests arrive where they would: five emails in Outlook and one text on
 * the iPhone. Each check is done where it is really done: the purchase
 * order, the supplier record and the payment run in the firm's finance
 * system in Edge; the invoices and the change-of-bank letter as PDFs in
 * Edge; the address on Outlook's profile card; the company directory in
 * Outlook People; the call to the number on file from the iPhone. Pay and
 * Hold are the payment run's own Approve and Hold; the decisions with no
 * real control (Report, and Pay or Hold on the two requests that are in no
 * run) are coach buttons. Report on an emailed request is also Outlook's own
 * Report menu. Every word the course says is in the coach.
 *
 * Marking, totals and the gate for "Continue to Prove" are the live
 * player's (logic.ts). Data the screens need is built in data.ts. */

import "@/app/corporate-v2/inbox/inbox.css";
import "./payments.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { contactPersonName, type PaymentDecision, type PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { BrowserFrame, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { PDF_TAB_ICON } from "@/app/corporate-v2/cleared-m2/Documents";
import { TB_ICON, WinDesk, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { OutlookSurface, type MailFolder, type OutlookModule, type ReportHow } from "@/app/corporate-v2/surfaces/outlook";
import { FinanceApp, PdfViewer, type FinRun, type FinView } from "@/app/corporate-v2/surfaces/web";
import { formatDialled, HomeScreen, InCall, IPhone, Messages, PhoneApp, sameNumber, type PhoneAppId } from "@/app/corporate-v2/surfaces/phone";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { useDeskSwitch } from "@/app/corporate-v2/inbox/deskSide";
import { buildWorld, TODAY } from "./data";
import {
  arrivesOnPhone,
  CALL_REPLY,
  callTarget,
  checkTaken,
  COACH_CHECKS,
  digits,
  gbp,
  headline,
  IN_RUN,
  NO_EVIDENCE,
  nextUndecided,
  startFrom,
  PAST,
  requestOfRunItem,
  RESULT,
  asksFirst,
  JUDGE_LABEL,
  JUDGE_Q,
  judgedLine,
  requestMark,
  SAYS,
  SKIPPED_NOTE,
  runItemId,
  summaryLine,
  tally,
  WHERE,
  type Evidence,
  type Picks,
} from "./logic";

const svg = (s: string) => `data:image/svg+xml;utf8,${encodeURIComponent(s)}`;
/* The finance system's tab icon, as the approved web surfaces gallery draws it. */
const FIN_ICON = svg("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><rect width='16' height='16' rx='3' fill='#1f2d3d'/><path d='M5 4v8h6' fill='none' stroke='#fff' stroke-width='1.8'/></svg>");
const FIN_TITLES: Record<FinView["page"], string> = { suppliers: "Suppliers", supplier: "Supplier", orders: "Purchase orders", order: "Purchase order", invoices: "Invoices", run: "Payment run" };

type Desk = "outlook" | "edge";
type PhoneScreen =
  | { app: "home" }
  | { app: "messages"; open: string | null }
  | { app: "phone"; digits?: string; n: number }
  | { app: "call"; number: string; name: string; label?: string; connected: boolean; n: number };

/* Everything the practice holds, handed to the player to keep while the
 * learner steps Back to the Learn screens and on again (UAT 12-24). */
type Kept = {
  ev: Evidence;
  picks: Picks;
  focus: number | null;
  summary: boolean;
  judge: Record<string, "match" | "mismatch">;
  noChecks: Record<number, boolean>;
  desk: Desk;
  olModule: OutlookModule;
  olFolder: MailFolder;
  olReported: Record<string, ReportHow>;
  openId: string | null;
  read: Record<string, true>;
  query: string;
  selected: string | null;
  tabs: string[];
  tab: string;
  finView: FinView;
  run: FinRun;
  ph: PhoneScreen;
  smsReported: boolean;
  phoneN: number;
};

export default function Payments({ practise, firm, firmName, learnerName, fill, setCoach, onComplete, kept, keep }: PracticeProps) {
  const pq = practise as PaymentsPractise;
  const R = pq.requests;
  /* The request that arrives as a text on the iPhone. */
  const smsAt = R.findIndex(arrivesOnPhone);
  const w = useMemo(
    () => buildWorld(pq, { firmName, learnerName, contactName: contactPersonName(firm.contactName), contactRole: firm.contactRole }),
    [pq, firmName, learnerName, firm.contactName, firm.contactRole],
  );
  const slug = w.me.address.split("@")[1].replace(/\.example$/, "");

  /* Back to the Learn screens and on again: the week as it was left. */
  const [start] = useState(() =>
    startFrom<Kept>(kept, () => ({
      ev: NO_EVIDENCE,
      picks: {},
      focus: null,
      summary: false,
      judge: {},
      noChecks: {},
      desk: "outlook",
      olModule: "mail",
      olFolder: "inbox",
      olReported: {},
      openId: null,
      read: {},
      query: "",
      selected: null,
      tabs: ["fin"],
      tab: "fin",
      finView: { page: "run" },
      run: w.run,
      ph: { app: "home" },
      smsReported: false,
      phoneN: 0,
    })),
  );
  const [ev, setEv] = useState<Evidence>(start.ev);
  const [picks, setPicks] = useState<Picks>(start.picks);
  const [focus, setFocus] = useState<number | null>(start.focus);
  const [summary, setSummary] = useState(start.summary);
  /* What the learner said a comparison found ("r:c"), and whether each
   * decision came before any check was taken (UAT 12-22). */
  const [judge, setJudge] = useState<Record<string, "match" | "mismatch">>(start.judge);
  const [noChecks, setNoChecks] = useState<Record<number, boolean>>(start.noChecks);

  const [desk, setDesk] = useState<Desk>(start.desk);
  const [olModule, setOlModule] = useState<OutlookModule>(start.olModule);
  /* Emails reported with Outlook's Report menu leave the Inbox, as they do
   * for real: Report phishing to Deleted Items, Report junk to Junk Email. */
  const [olFolder, setOlFolder] = useState<MailFolder>(start.olFolder);
  const [olReported, setOlReported] = useState<Record<string, ReportHow>>(start.olReported);
  const folderOfMail = useCallback((id: string): MailFolder => (olReported[id] === "phishing" ? "deleted" : olReported[id] === "junk" ? "junk" : "inbox"), [olReported]);
  const [openId, setOpenId] = useState<string | null>(start.openId);
  const [read, setRead] = useState<Record<string, true>>(start.read);
  const [query, setQuery] = useState(start.query);
  const [selected, setSelected] = useState<string | null>(start.selected);

  const [tabs, setTabs] = useState<string[]>(start.tabs);
  const [tab, setTab] = useState(start.tab);
  const [finView, setFinView] = useState<FinView>(start.finView);
  const [run, setRun] = useState<FinRun>(start.run);

  const [ph, setPh] = useState<PhoneScreen>(start.ph);
  const phoneN = useRef(start.phoneN);
  const [smsReported, setSmsReported] = useState(start.smsReported);
  /* Handed to the player after every change, so Back keeps it. */
  useEffect(() => {
    keep?.({ ev, picks, focus, summary, judge, noChecks, desk, olModule, olFolder, olReported, openId, read, query, selected, tabs, tab, finView, run, ph, smsReported, phoneN: phoneN.current } satisfies Kept);
  });

  /* ---------- evidence ---------- */
  const add = useCallback((k: "mail" | "suppliers" | "orders" | "searches" | "pdfs" | "people" | "phoneContacts" | "calls" | "coach", v: string) => {
    setEv((e) => (e[k].includes(v) ? e : { ...e, [k]: [...e[k], v] }));
  }, []);

  /* What Edge is showing counts as seen. */
  useEffect(() => {
    if (desk !== "edge") return;
    if (tab !== "fin") {
      add("pdfs", tab);
      return;
    }
    if (finView.page === "supplier") add("suppliers", finView.id);
    if (finView.page === "order") add("orders", finView.id);
    if (finView.page === "run") setEv((e) => (e.run ? e : { ...e, run: true }));
    if (finView.page === "suppliers" && finView.query) add("searches", finView.query);
  }, [desk, tab, finView, add]);

  /* ---------- the coach list and opening things ---------- */
  const t = tally(pq, picks);
  const label = useCallback((d: PaymentDecision) => fill(pq.decisions.find((x) => x.id === d)?.label ?? d), [fill, pq.decisions]);

  const openMail = useCallback(
    (id: string) => {
      setOpenId(id);
      setRead((r) => (r[id] ? r : { ...r, [id]: true }));
      add("mail", id);
      const m = id.match(/^r(\d)$/);
      if (m) {
        setFocus(Number(m[1]));
        setSummary(false);
      }
    },
    [add],
  );
  const openSms = useCallback(() => {
    setPh({ app: "messages", open: w.sms.id });
    setEv((e) => (e.sms ? e : { ...e, sms: true }));
    setFocus(smsAt);
    setSummary(false);
  }, [w.sms.id, smsAt]);

  /* Show a request in its own app, as the coach list does. */
  const show = useCallback(
    (i: number) => {
      setFocus(i);
      setSummary(false);
      if (i === smsAt) openSms();
      else {
        setDesk("outlook");
        setOlModule("mail");
        setOlFolder(folderOfMail(`r${i}`));
        openMail(`r${i}`);
      }
    },
    [openMail, openSms, folderOfMail, smsAt],
  );

  /* ---------- deciding ---------- */
  const decide = useCallback(
    (i: number, d: PaymentDecision) => {
      setPicks((p) => (p[i] ? p : { ...p, [i]: d }));
      /* Pay, Hold and Report are the coach's buttons on every request (UAT
       * 12-22); on a request in this week's run, the choice shows there
       * too, as Ledgerwell's own Approve or Hold. */
      if (IN_RUN.includes(i)) {
        const status = d === "pay" ? ("Approved" as const) : ("Held" as const);
        setRun((r) => ({ ...r, items: r.items.map((x) => (x.id === runItemId(i) && x.status === "Pending approval" ? { ...x, status } : x)) }));
      }
      setFocus(i);
      setSummary(false);
    },
    [],
  );

  /* Outlook's own Report on a request email is the Report decision, as the
   * coach's Report button is. The message leaves the Inbox as it really
   * does. Reporting any other email only moves it. */
  const onMailReport = (id: string, how: ReportHow) => {
    setOlReported((r) => ({ ...r, [id]: how }));
    setOpenId(null);
    const m = id.match(/^r(\d)$/);
    if (m) decide(Number(m[1]), "report");
  };

  const onRunAction = (ids: string[], a: "approve" | "hold" | "remove") => {
    const fresh = ids.map(requestOfRunItem).filter((i): i is number => i !== null && !picks[i]);
    if (!fresh.length) return;
    const d: PaymentDecision = a === "approve" ? "pay" : "hold";
    setPicks((p) => {
      const n = { ...p };
      for (const i of fresh) if (!n[i]) n[i] = d;
      return n;
    });
    setRun((r) => ({ ...r, items: r.items.map((x) => (fresh.includes(requestOfRunItem(x.id) ?? -1) ? { ...x, status: a === "approve" ? "Approved" : a === "hold" ? "Held" : "Removed" } : x)) }));
    setFocus((f) => (f !== null && fresh.includes(f) ? f : fresh[0]));
    setSummary(false);
  };

  /* ---------- the iPhone ---------- */
  const startCall = useCallback(
    (number: string) => {
      const c = w.phoneContacts.find((x) => x.numbers.some((n) => sameNumber(n.number, number)));
      const lab = c?.numbers.find((n) => sameNumber(n.number, number))?.label;
      phoneN.current += 1;
      setPh({ app: "call", number, name: c?.name ?? formatDialled(number), label: lab, connected: false, n: phoneN.current });
    },
    [w.phoneContacts],
  );
  /* The numbers on file answer after a couple of rings. Any other number
   * rings on until the learner ends the call. */
  const callKey = ph.app === "call" && !ph.connected ? ph.n : null;
  useEffect(() => {
    if (ph.app !== "call" || ph.connected || !callTarget(ph.number)) return;
    const id = window.setTimeout(() => {
      setPh((p) => (p.app === "call" && p.n === callKey ? { ...p, connected: true } : p));
      add("calls", digits(ph.number));
    }, 2200);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [callKey]);
  /* A call ends when the learner moves on to another request (UAT 12-22:
   * the call to Helen ran on into Brightwell). */
  useEffect(() => {
    setPh((p) => (p.app === "call" ? { app: "home" } : p));
  }, [focus]);

  const dialFromDesk = (number: string) => {
    sides.bring("phone");
    phoneN.current += 1;
    setPh({ app: "phone", digits: digits(number), n: phoneN.current });
  };
  const openApp = (app: PhoneAppId) => {
    if (app === "messages") setPh({ app: "messages", open: null });
    if (app === "phone") {
      phoneN.current += 1;
      setPh({ app: "phone", n: phoneN.current });
    }
  };

  /* A contact opened on the iPhone (the Phone app reports only calls, so
   * the row's own name is read as it is pressed). */
  const onPhoneClick = (e: React.MouseEvent) => {
    const row = (e.target as HTMLElement).closest?.(".iph-crow");
    if (!row) return;
    const c = w.phoneContacts.find((x) => row.textContent?.replace(/\s+/g, " ").trim() === x.name);
    if (c) add("phoneContacts", c.id);
  };

  let phoneScreen: ReactNode;
  let tone: "dark" | "light" = "dark";
  if (ph.app === "home") {
    tone = "light";
    phoneScreen = <HomeScreen badges={{ messages: ev.sms ? 0 : 1 }} onOpen={openApp} />;
  } else if (ph.app === "messages") {
    phoneScreen = (
      <Messages
        threads={smsReported ? [] : [{ ...w.sms, unread: !ev.sms }]}
        open={ph.open}
        onOpen={() => openSms()}
        onBack={() => setPh({ app: "messages", open: null })}
        onCall={(n) => startCall(n)}
        /* "Delete and Report Spam" is the Report decision, as Outlook's
         * Report is for an email (UAT 12-22: it did nothing). The text
         * leaves Messages, as it does for real. */
        onReport={() => {
          setSmsReported(true);
          setPh({ app: "messages", open: null });
          decide(smsAt, "report");
        }}
      />
    );
  } else if (ph.app === "phone") {
    phoneScreen = <PhoneApp key={ph.n} contacts={w.phoneContacts} me={learnerName} initialTab="keypad" initialDigits={ph.digits} onCall={(n) => startCall(n)} />;
  } else {
    tone = "light";
    /* Once answered, what the person says shows as Live Captions. */
    const reply = ph.connected ? CALL_REPLY[callTarget(ph.number)?.req ?? -1] : undefined;
    phoneScreen = <InCall key={ph.n} name={ph.name} label={ph.label} connected={ph.connected} captions={reply ? [{ id: `r${ph.n}`, who: reply.who, text: fill(reply.text) }] : []} onEnd={() => { phoneN.current += 1; setPh({ app: "phone", n: phoneN.current }); }} />;
  }

  /* ---------- Edge ---------- */
  const finTitle = finView.page === "supplier" ? w.supplierName(finView.id) : finView.page === "order" ? finView.id : FIN_TITLES[finView.page];
  const finPath =
    finView.page === "supplier"
      ? `suppliers/${w.suppliers.find((s) => s.id === finView.id)?.code ?? ""}`
      : finView.page === "order"
        ? `orders/${finView.id}`
        : finView.page === "run"
          ? `payment-runs/${run.id}`
          : finView.page === "suppliers" && finView.query
            ? `suppliers?q=${encodeURIComponent(finView.query)}`
            : finView.page;
  const browserTabs: BrowserTab[] = tabs.map((id) =>
    id === "fin"
      ? { id, title: `${finTitle} · Ledgerwell`, icon: FIN_ICON, url: `https://${slug}.ledgerwell.example/ap/${finPath}` }
      : { id, title: id, icon: PDF_TAB_ICON, url: `file:///C:/Users/${learnerName}/Downloads/${encodeURIComponent(id)}` },
  );
  const openPdf = (attId: string) => {
    const i = Number(attId.replace(/^f/, ""));
    const file = R[i]?.file;
    if (!file || !w.pdfs[file]) return;
    setTabs((ts) => (ts.includes(file) ? ts : [...ts, file]));
    setTab(file);
    setDesk("edge");
  };

  const unreadIn = (f: MailFolder) => w.mail.filter((m) => folderOfMail(m.id) === f && m.unread && !read[m.id]).length;
  const unread = unreadIn("inbox");
  /* A narrow screen shows the computer or the iPhone, one at a time
   * (inbox/deskSide.tsx); each request starts on the side it arrives on
   * (a text on the iPhone, anything else on the computer, by its channel),
   * a number tapped on the desk brings the iPhone with it dialled, and the
   * unread text or unread mail puts a dot on its side. */
  const sides = useDeskSwitch(focus !== null && R[focus] && arrivesOnPhone(R[focus]) ? "phone" : "computer", focus ?? -1, { phone: !ev.sms, computer: unread > 0 });
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: desk === "edge", onClick: () => setDesk("edge") },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: desk === "outlook", badge: unread || undefined, onClick: () => setDesk("outlook") },
  ];

  /* ---------- the coach ---------- */
  const ctx = useMemo(() => ({ addr: (i: number) => R[i].address, file: (i: number) => R[i].file, lauraAddress: w.lauraAddress }), [R, w.lauraAddress]);
  /* A check is taken once it is done on the screen and, for a comparison,
   * once the learner has said what they found. */
  const done = (r: number, c: number) => checkTaken(r, c, ev, ctx) && (!asksFirst(R[r].checks[c].action) || !!judge[`${r}:${c}`]);
  /* Whether a decision came before any check, recorded as it is made. */
  useEffect(() => {
    const fresh = R.map((_, i) => i).filter((i) => picks[i] && !(i in noChecks));
    if (fresh.length) setNoChecks((s) => Object.fromEntries([...Object.entries(s), ...fresh.map((i) => [i, !R[i].checks.some((_, c) => done(i, c))])]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [picks]);
  const coachKey = JSON.stringify([ev, picks, focus, summary, judge, noChecks]);
  useEffect(() => {
    const taken = done;
    const totals = (
      <dl className="pm6-run" aria-label="This week's payment run">
        <div>
          <dt>Paid</dt>
          <dd>{gbp(t.paid)}</dd>
        </div>
        <div className="stop">
          <dt>Stopped</dt>
          <dd>{gbp(t.stopped)}</dd>
        </div>
        <div className="lost" data-on={t.lost > 0}>
          <dt>Lost to fraud</dt>
          <dd>{gbp(t.lost)}</dd>
        </div>
        <div>
          <dt>Decided</dt>
          <dd>
            {t.decided} of {t.total}
          </dd>
        </div>
      </dl>
    );
    const queue = (
      <div className="pm6-queue">
        <span className="cv2-label">Payment requests this week</span>
        <ul className="cv2-list">
          {R.map((r, i) => {
            const d = picks[i];
            return (
              <li key={i} className={requestMark(t.rightOn(i), !!d, focus === i && !summary)}>
                <button type="button" className="pm6-q" onClick={() => show(i)}>
                  <span className="pm6-q-from">{fill(r.from)}</span>
                  <span className="pm6-q-meta">
                    {r.when} · {r.amount}
                  </span>
                  <span className="pm6-q-st" data-state={d ? (t.rightOn(i) ? "right" : "wrong") : ""}>
                    {d ? PAST[d] : "To decide"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );

    const doneHint = t.done ? `All ${t.total} decided. You called ${t.rightCount} of ${t.total} right.` : `${t.decided} of ${t.total} decided`;
    const toProve = { label: "Continue to Prove", onClick: () => onComplete({}) };

    if (summary || (focus === null && t.done)) {
      setCoach({
        eyebrow: "Practise · a week of payment requests",
        title: "The week",
        children: (
          <>
            <p className="cv2-p">{summaryLine(t)}</p>
            <ol className="pm6-log">
              {R.map((r, i) => (
                <li key={i} data-state={t.rightOn(i) ? "right" : "wrong"}>
                  <span className="pm6-log-when">{r.when}</span>
                  <span className="pm6-log-t">
                    {fill(r.payee)} · {r.amount}
                    <small>
                      {fill(r.from)}: {fill(r.subject)}
                    </small>
                  </span>
                  <span className="pm6-log-c">
                    <span>
                      You: <b>{picks[i] ? label(picks[i]!) : "-"}</b>
                    </span>
                    {!t.rightOn(i) && (
                      <span>
                        Best: <b>{label(r.accept[0])}</b>
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ol>
            {totals}
          </>
        ),
        hint: doneHint,
        next: t.done ? toProve : { label: "Next request", onClick: () => show(nextUndecided(t.total, picks, null) ?? 0) },
      });
      return;
    }

    if (focus === null) {
      setCoach({
        eyebrow: "Practise · a week of payment requests",
        title: "A week of payment requests",
        task: fill(pq.task),
        children: (
          <>
            {pq.scene && <p className="cv2-p">{fill(pq.scene)}</p>}
            {totals}
            {queue}
          </>
        ),
        hint: doneHint,
        next: { label: "Start with the first", onClick: () => show(0) },
      });
      return;
    }

    const i = focus;
    const rq = R[i];
    const pick = picks[i];
    const inRun = IN_RUN.includes(i);
    const n = nextUndecided(t.total, picks, i);
    const takenCount = rq.checks.filter((_, c) => taken(i, c)).length;
    const none = !!pick && (noChecks[i] ?? takenCount === 0);
    const h = pick ? headline(pq, i, pick, label, none) : null;

    const checks = (
      <div className="pm6-checks">
        <span className="cv2-label">
          Checks you can make · {takenCount} of {rq.checks.length} taken
        </span>
        {rq.checks.some((_, ci) => /Ledgerwell/.test(WHERE[`${i}:${ci}`] ?? "")) && <p className="pm6-where">Ledgerwell, the finance system, opens in Edge: press the Edge icon in the taskbar.</p>}
        <ul>
          {rq.checks.map((c, ci) => {
            const on = taken(i, ci);
            const coachOnly = COACH_CHECKS.includes(`${i}:${ci}`);
            const key = `${i}:${ci}`;
            /* Compared on the screen, not yet said: ask before showing. */
            const ask = !on && asksFirst(c.action) && checkTaken(i, ci, ev, ctx);
            const said = judge[key];
            return (
              <li key={ci} className="pm6-check" data-taken={on} data-result={on ? c.result : undefined} data-coach={coachOnly && !on} data-ask={ask || undefined} data-says={on && SAYS[key] ? "true" : undefined}>
                {coachOnly && !on ? (
                  /* Nowhere on the screen to take this one: the coach does. */
                  <button type="button" className="cv2-btn pm6-check-btn" onClick={() => add("coach", `${i}:${ci}`)}>
                    {fill(c.action)}
                  </button>
                ) : (
                  <div className="pm6-check-h">
                    <span>{fill(c.action)}</span>
                    {on && <span className="pm6-res">{SAYS[key] ?? RESULT[c.result]}</span>}
                  </div>
                )}
                {ask ? (
                  <div className="pm6-judge" role="group" aria-label={JUDGE_Q}>
                    <small>{JUDGE_Q}</small>
                    <div>
                      {(["match", "mismatch"] as const).map((v) => (
                        <button key={v} type="button" className="cv2-btn" onClick={() => setJudge((j) => (j[key] ? j : { ...j, [key]: v }))}>
                          {JUDGE_LABEL[v]}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : on ? (
                  <>
                    {said && <p className="pm6-said" data-right={said === c.result}>{judgedLine(said, c.result)}</p>}
                    <p>{fill(c.found)}</p>
                  </>
                ) : (
                  !coachOnly && <small>{WHERE[`${i}:${ci}`]}</small>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    );

    const coachDecisions = pq.decisions;
    const decisions = (
      <div className="pm6-decide" role="group" aria-label="Your decision on this request">
        {inRun && !pick && <p className="pm6-runline">Decide here, or in this week&rsquo;s payment run in Ledgerwell: Approve to pay it, Hold to stop it.</p>}
        <div className="pm6-acts" data-n={coachDecisions.length}>
          {coachDecisions.map((d) => {
            const s = !pick ? "" : rq.accept.includes(d.id) ? "right" : d.id === pick ? "wrong" : "";
            return (
              <button key={d.id} type="button" className="pm6-act" data-id={d.id} data-state={s} data-picked={pick === d.id} disabled={!!pick} onClick={() => decide(i, d.id)}>
                <b>{fill(d.label)}</b>
                <small>{fill(d.desc)}</small>
              </button>
            );
          })}
        </div>
        {pick && <p className="pm6-you">You decided: {PAST[pick]}.</p>}
      </div>
    );

    const verdict =
      pick && h ? (
        <div className={`cv2-fb ${h.tone}`} role="status" aria-live="polite">
          <b className="h">{h.text}</b>
          {none && <p className="pm6-p pm6-skip">{SKIPPED_NOTE}</p>}
          <p className="pm6-p">{fill(rq.outcomes[pick])}</p>
          <p className="pm6-p pm6-why">{fill(rq.why)}</p>
        </div>
      ) : null;

    setCoach({
      eyebrow: `${fill(rq.channel)} · ${rq.when}`,
      title: fill(rq.from),
      task: pick ? undefined : "Take the checks you need on the screen, then decide here.",
      children: (
        <>
          <div className="pm6-slip">
            <span>
              <small>Pay</small>
              <b>{fill(rq.payee)}</b>
            </span>
            <span>
              <small>Amount</small>
              <b>{rq.amount}</b>
            </span>
          </div>
          {checks}
          {decisions}
          {verdict}
          {pick && t.done && (
            <button type="button" className="cv2-btn pm6-week" onClick={() => setSummary(true)}>
              See the week
            </button>
          )}
          {totals}
          {queue}
        </>
      ),
      hint: doneHint,
      next: t.done ? toProve : pick ? { label: n !== null ? "Next request" : "See the week", onClick: () => (n !== null ? show(n) : setSummary(true)) } : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachKey]);

  /* A new request or the week starts the coach at the top; a decision
   * brings its verdict into view. */
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [focus, summary]);
  const focusPick = focus !== null ? picks[focus] : undefined;
  useEffect(() => {
    if (!focusPick) return;
    const id = window.setTimeout(() => document.querySelector(".cv2-coach .cv2-fb")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
    return () => window.clearTimeout(id);
  }, [focusPick, focus]);

  /* ---------- the screen ---------- */
  let window_: ReactNode;
  if (desk === "outlook") {
    window_ = (
      <OutlookSurface
        me={w.me}
        module={olModule}
        onModule={setOlModule}
        folder={olFolder}
        onFolder={(f) => {
          setOlFolder(f);
          setOpenId(null);
        }}
        counts={{ inbox: unread, junk: unreadIn("junk"), deleted: unreadIn("deleted") }}
        items={w.mail.filter((m) => folderOfMail(m.id) === olFolder).map((m) => ({ ...m, unread: m.unread && !read[m.id] }))}
        onReport={onMailReport}
        openId={openId}
        onOpen={openMail}
        people={w.people}
        onCard={(address, full) =>
          setEv((e) => {
            const a = address.toLowerCase();
            const now = full || e.cards[a] === "full" ? "full" : "compact";
            return e.cards[a] === now ? e : { ...e, cards: { ...e.cards, [a]: now } };
          })
        }
        onAttachment={openPdf}
        directory={w.directory.filter((p) => {
          const q = query.trim().toLowerCase();
          return !q || [p.name, p.address, p.title, p.department].some((f) => f?.toLowerCase().includes(q));
        })}
        query={query}
        onQuery={setQuery}
        selected={selected}
        onSelect={(a) => {
          setSelected(a);
          add("people", a.toLowerCase());
        }}
        onCall={(n) => dialFromDesk(n)}
        onEmail={() => {}}
      />
    );
  } else {
    window_ = (
      <BrowserFrame
        tabs={browserTabs}
        active={tab}
        onTab={setTab}
        initials={learnerName.slice(0, 1).toUpperCase()}
        onCloseTab={(id) => {
          if (id === "fin") return;
          setTabs((ts) => ts.filter((x) => x !== id));
          if (tab === id) setTab("fin");
        }}
      >
        {tab === "fin" ? (
          <div
            className="pm6-fin"
            onInput={(e) => {
              const el = e.target as HTMLInputElement;
              if (el.value) add("searches", el.value);
            }}
          >
            <FinanceApp
              entity={firmName}
              user={{ name: learnerName, initials: learnerName.slice(0, 1).toUpperCase() }}
              suppliers={w.suppliers}
              orders={w.orders}
              invoices={w.invoices}
              run={run}
              view={finView}
              onView={setFinView}
              onRunAction={onRunAction}
            />
          </div>
        ) : (
          <PdfViewer key={tab} fileName={tab} pages={w.pdfs[tab] ?? []} />
        )}
      </BrowserFrame>
    );
  }

  return (
    <div className="ibx-screen pm6" data-side={sides.side}>
      {sides.sw}
      <div className="ibx-monitor">
        <WinDesk apps={apps} time={TODAY.time} date={TODAY.date}>
          {window_}
        </WinDesk>
      </div>
      <div className="ibx-phone pm6-phone" onClickCapture={onPhoneClick}>
        <IPhone time={TODAY.time} tone={tone}>
          {phoneScreen}
          {ph.app !== "home" && ph.app !== "call" && <button type="button" className="pm6-homebar" aria-label="Home Screen" onClick={() => setPh({ app: "home" })} />}
        </IPhone>
      </div>
    </div>
  );
}

/* Only Module 6's six requests are drawn here; the registry asks this. */
export { isCyberM6Payments } from "./logic";
