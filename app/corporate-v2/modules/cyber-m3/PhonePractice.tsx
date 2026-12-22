"use client";

/* Cyber Awareness Module 3, the `phone` practice on v2 (rollout design,
 * section 5, "M3 Passwords, MFA and Access"). The learner's iPhone at
 * centre stage, the work laptop dimmed behind it. Each of the manifest's
 * moments shows the lock screen at its time, then what arrives: the
 * Authenticator prompt (five in a row when prompt bombing), the account
 * alert, the fake IT WhatsApp, the passkey sheet in Safari. Moments that
 * happen at the desk light the laptop up: the learner's own Outlook
 * sign-in shows the number to type, and Sam's Teams message arrives as a
 * Windows notification that opens his chat in Teams (surfaces/teams).
 *
 * Answers, with the real controls where they exist (number matching,
 * Microsoft's only push form since 2023):
 * - Approve: type a number and tap Yes in Authenticator, or Continue on
 *   the passkey sheet.
 * - Deny: "No, it's not me" in Authenticator (every one of the five when
 *   prompt bombing), or the sheet's Close.
 * - Report: a coach button. The real step is telling IT, which has no
 *   control on the phone.
 * The account alert has no control of its own, so its three answers are
 * in the coach. Every word of course content and every verdict comes from
 * the manifest and the live player (ClearedPlayer.tsx, "phone" screen). */

import "@/app/corporate-v2/inbox/inbox.css";
import "./cyber-m3.css";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { PhoneAction, PhoneEvent, PhonePractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { practiseSub } from "@/app/corporate-v2/player/screens";
import {
  Authenticator,
  IPhone,
  LockScreen,
  NotificationCard,
  PasskeySheet,
  SafariPage,
  WhatsAppChat,
  useArrivals,
  waNumber,
  type PhoneNotification,
} from "@/app/corporate-v2/surfaces/phone";
import { TB_ICON, WinDesk } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { ToastStack, WinToast } from "@/app/corporate-v2/surfaces/windows/Toast";
import { AppIcon as WinAppIcon } from "@/app/corporate-v2/inbox/icons";
import { TeamsAvatar, TeamsSurface } from "@/app/corporate-v2/surfaces/teams";
import { useDeskSwitch } from "@/app/corporate-v2/inbox/deskSide";
import { SignInRequest } from "./SignInRequest";
import {
  arrivalGap,
  arrivalsFor,
  authContext,
  firmDomain,
  isDeskMoment,
  isOwnSignIn,
  isRight,
  learnerAddress,
  matchNumber,
  momentKind,
  promptCount,
  sharedAddress,
  splitSender,
  startsAsleep,
  verdictTitle,
  type Arrival,
} from "./logic";

type View = "lock" | "auth" | "whatsapp" | "safari";

/* The page behind the passkey sheet: the firm's HR portal, as the phone
 * gallery draws it (app/dev/corporate-v2/surfaces/phone). */
function HrPage({ firmName, account }: { firmName: string; account: string }) {
  return (
    <div className="cm3-hr">
      <div className="cm3-hr-bar">
        <b>{firmName}</b>
        <span>HR portal</span>
      </div>
      <div className="cm3-hr-body">
        <b>Sign in</b>
        <span className="cm3-hr-field">{account}</span>
        <span className="cm3-hr-btn">Sign in with a passkey</span>
      </div>
    </div>
  );
}

export default function PhonePractice({ practise: pp, manifest, firmName, learnerName, fill, setCoach, onComplete, onBack }: PracticeProps<PhonePractise>) {
  const total = pp.events.length;
  const me = learnerAddress(learnerName, firmName);
  const shared = sharedAddress(firmName);

  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Partial<Record<number, PhoneAction>>>({});
  const [view, setView] = useState<View>("lock");
  const [run, setRun] = useState(0);
  const [denied, setDenied] = useState(0);
  const [between, setBetween] = useState(false);
  const [cleared, setCleared] = useState<Record<string, true>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [buzz, setBuzz] = useState(0);
  const [number, setNumber] = useState("");
  const [toastShut, setToastShut] = useState(false);
  const [wamShut, setWamShut] = useState(false);
  /* the WhatsApp sender blocked in this moment, kept while the chat is shut */
  const [waBlocked, setWaBlocked] = useState(false);
  const [teamsOpen, setTeamsOpen] = useState(false);
  const [dates, setDates] = useState({ lock: "", desk: "" });

  const summary = at >= total;
  const ev = pp.events[Math.min(at, total - 1)];
  const pick = summary ? undefined : picks[at];
  const kind = momentKind(ev);
  const key = `${at}-${run}`;
  const ctx = authContext(ev, me, shared);
  const sender = ev.message ? splitSender(ev.message.from) : null;

  /* the date and the random number only after mount: no hydration mismatch */
  useEffect(() => {
    const d = new Date();
    setDates({
      lock: d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }),
      desk: d.toLocaleDateString("en-GB"),
    });
    setNumber(matchNumber());
  }, []);

  const viewRef = useRef<View>(view);
  const pickedRef = useRef(false);
  useEffect(() => {
    viewRef.current = view;
    pickedRef.current = !!pick;
    if (pick) setBanner(null);
  }, [view, pick]);

  /* each moment opens on the bare lock screen at its time; the first thing
   * arrives a beat later (longer at night, so the dark screen reads) */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    const t = setTimeout(() => setReady(true), startsAsleep(ev) ? 1300 : 500);
    return () => clearTimeout(t);
  }, [key, ev]);

  const arrivals = useMemo<Arrival[]>(() => (summary ? [] : arrivalsFor(ev, key)), [summary, ev, key]);
  const n = useArrivals(ready ? arrivals.length : 0, arrivalGap(ev), `${key}-${ready}`, (i) => {
    const a = arrivals[i - 1];
    if (!a || a.on !== "phone") return;
    setBuzz((b) => b + 1);
    /* inside another app, iOS drops a banner from the top; Authenticator
     * shows its own prompts itself */
    const v = viewRef.current;
    if (v !== "lock" && !pickedRef.current && !(v === "auth" && a.what === "prompt")) setBanner(a.id);
  });
  const arrived = arrivals.slice(0, n);
  const promptsIn = arrived.filter((a) => a.what === "prompt").length;
  const teamsIn = arrived.some((a) => a.what === "teams");

  /* the banner goes back up after a few seconds, as iOS does */
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 5000);
    return () => clearTimeout(t);
  }, [banner]);

  /* 15:45: the learner opens the HR portal; the sheet comes up in Safari */
  useEffect(() => {
    if (summary || kind !== "passkey") return;
    const t = setTimeout(() => setView("safari"), 1500);
    return () => clearTimeout(t);
  }, [summary, kind, key]);

  const goTo = useCallback((i: number) => {
    setAt(i);
    setRun((r) => r + 1);
    setView("lock");
    setDenied(0);
    setBetween(false);
    setCleared({});
    setBanner(null);
    setToastShut(false);
    setWamShut(false);
    setWaBlocked(false);
    setTeamsOpen(false);
    setNumber(matchNumber());
  }, []);

  const choose = useCallback(
    (a: PhoneAction) => {
      setPicks((p) => (p[at] ? p : { ...p, [at]: a }));
    },
    [at],
  );

  /* ---- what the phone shows ---- */
  const noteFor = (a: Arrival, e: PhoneEvent, when: string, c = ctx): PhoneNotification | null => {
    if (a.what === "whatsapp" && e.message) {
      const s = splitSender(e.message.from);
      return { id: a.id, app: "whatsapp", title: s.number ? waNumber(s.number) : s.name, body: fill(e.message.text), when };
    }
    if (a.what === "prompt") return { id: a.id, app: "authenticator", label: "Time Sensitive", title: fill(e.title), body: `${firmName}\n${c.account}`, when };
    if (a.what === "alert") return { id: a.id, app: "outlook", title: fill(e.title), body: fill(e.lines[0] ?? ""), when };
    return null;
  };

  const openNote = (id: string) => {
    setBanner(null);
    const a = arrivals.find((x) => x.id === id);
    if (!a) return;
    if (a.what === "prompt") {
      /* opening Authenticator clears every prompt it sent */
      setCleared((c) => ({ ...c, ...Object.fromEntries(arrivals.filter((x) => x.what === "prompt").map((x) => [x.id, true as const])) }));
      setView("auth");
    } else if (a.what === "whatsapp") {
      setCleared((c) => ({ ...c, [a.id]: true }));
      setView("whatsapp");
    }
    /* the account alert opens nothing: its answers are in the coach */
  };

  const deny = () => {
    if (pick) return;
    const d = denied + 1;
    setDenied(d);
    if (d >= promptCount(ev)) {
      choose("deny");
      return;
    }
    /* the next of the five comes up a moment later */
    setBetween(true);
    setTimeout(() => setBetween(false), 450);
  };

  let screen: ReactNode;
  let tone: "dark" | "light" = "light";
  let statusLeft: string | undefined;
  let time = ev.time;

  if (summary) {
    /* the end of the day: everything that came in, in Notification Centre */
    const older: PhoneNotification[] = [];
    pp.events.forEach((e, i) => {
      const c = authContext(e, me, shared);
      arrivalsFor(e, `day-${i}`).forEach((a) => {
        const note = a.on === "phone" ? noteFor(a, e, e.time, c) : null;
        if (note) older.unshift(note);
      });
    });
    time = pp.events[total - 1].time;
    statusLeft = "EE";
    screen = <LockScreen key="day" date={dates.lock} time={time} view="centre" notifications={[]} older={older} />;
  } else if (view === "auth") {
    const pending = promptsIn - denied;
    const showReq = !pick && !between && pending > 0;
    screen = (
      <Authenticator
        accounts={[
          { id: "me", name: firmName, email: me },
          { id: "shared", name: firmName, email: shared },
        ]}
        request={showReq ? { id: `${key}-r${denied}`, mode: "type", org: firmName, account: ctx.account, app: ctx.app, location: ctx.location, map: ctx.map } : null}
        onApprove={() => !pick && choose("approve")}
        onDeny={deny}
      />
    );
  } else if (view === "whatsapp" && ev.message && sender) {
    tone = "dark";
    screen = (
      <WhatsAppChat
        number={sender.number ?? sender.name}
        name={sender.number ? sender.name : undefined}
        messages={[{ id: "m1", from: "them", time: ev.time, text: fill(ev.message.text) }]}
        onBack={() => setView("lock")}
        blocked={waBlocked}
        onBlock={() => setWaBlocked(true)}
        onUnblock={() => setWaBlocked(false)}
      />
    );
  } else if (view === "safari") {
    tone = "dark";
    const site = `hr.${firmDomain(firmName)}`;
    const page = <HrPage firmName={firmName} account={me} />;
    screen = pick ? (
      <SafariPage site={site}>{page}</SafariPage>
    ) : (
      <PasskeySheet key={key} site={site} account={me} page={page} onContinue={() => choose("approve")} onCancel={() => choose("deny")} />
    );
  } else {
    statusLeft = "EE";
    const notes = arrived
      .filter((a) => a.on === "phone" && !cleared[a.id])
      .map((a) => noteFor(a, ev, "now"))
      .filter((x): x is PhoneNotification => !!x)
      .reverse();
    screen = <LockScreen key={key} date={dates.lock} time={ev.time} notifications={notes} asleep={startsAsleep(ev) && n === 0} onOpen={openNote} />;
  }

  const bannerArrival = banner ? arrivals.find((a) => a.id === banner) : undefined;
  const bannerNote = bannerArrival ? noteFor(bannerArrival, ev, "now") : null;

  /* ---- the laptop behind ---- */
  const desk = !summary && isDeskMoment(ev);
  const senderAddress = sender ? `${sender.name.toLowerCase().replace(/[^a-z ]/g, "").trim().replace(/\s+/g, ".")}@${firmDomain(firmName)}` : "";
  const openTeams = () => {
    setTeamsOpen(true);
    setToastShut(true);
  };
  const showWam = desk && isOwnSignIn(ev) && !pick && !wamShut && !!number;
  /* A narrow screen shows the laptop or the iPhone, one at a time
   * (inbox/deskSide.tsx): a moment at the desk starts on the laptop, any
   * other on the iPhone. While your own sign-in waits, the prompt puts a
   * dot on the iPhone, and the iPhone side repeats the number the laptop
   * shows, so it can be read while you type it. */
  const sides = useDeskSwitch(desk ? "computer" : "phone", `${at}:${summary}`, { phone: desk && isOwnSignIn(ev) && !pick, computer: desk && !pick });
  const overlay = (
    <>
      {showWam && (
        <div className="cm3-wam-at">
          <SignInRequest account={me} number={number} onClose={() => setWamShut(true)} />
        </div>
      )}
      {desk && teamsIn && !toastShut && !teamsOpen && sender && ev.message && (
        <ToastStack>
          <WinToast
            app={{ name: "Microsoft Teams", icon: <WinAppIcon app="teams" s={16} /> }}
            avatar={<TeamsAvatar name={sender.name} seed={senderAddress} s={48} />}
            title={sender.name}
            lines={[fill(ev.message.text)]}
            onOpen={openTeams}
            onDismiss={() => setToastShut(true)}
          />
        </ToastStack>
      )}
    </>
  );
  /* The colleague's message opens in Teams on the laptop: the toast, or
   * Teams on the taskbar. */
  const teamsChat =
    desk && teamsIn && teamsOpen && sender && ev.message ? (
      <div className="cm3-teams">
        <TeamsSurface
          me={{ name: learnerName }}
          firmName={firmName}
          chats={[{ id: "c", who: { name: sender.name, address: senderAddress, dept: sender.detail }, messages: [{ id: "m", time: ev.time, lines: [fill(ev.message.text)] }] }]}
          openId="c"
        />
      </div>
    ) : null;

  /* ---- the coach ---- */
  const eyebrow = `Practise · ${practiseSub(pp)}`;
  const label = useCallback((id: PhoneAction) => pp.actions.find((a) => a.id === id)?.label ?? id, [pp.actions]);
  useEffect(() => {
    if (summary) {
      const right = pp.events.filter((e, i) => isRight(e, picks[i])).length;
      setCoach({
        eyebrow,
        title: manifest.title,
        children: (
          <div className="cm3-sum">
            <p className="cv2-p">
              <b>
                {right} of {total}
              </b>{" "}
              called right. The rule underneath every one: approve only a prompt you started yourself, seconds ago.
            </p>
            <ol className="cm3-log">
              {pp.events.map((e, i) => {
                const p = picks[i];
                const ok = isRight(e, p);
                return (
                  <li key={i} data-right={ok}>
                    <span className="cm3-log-time">{e.time}</span>
                    <span className="cm3-log-t">
                      {fill(e.title)}
                      {e.count && e.count > 1 ? ` × ${e.count}` : ""}
                      <small>{fill(e.doing)}</small>
                      <span className="cm3-log-c">
                        <span>
                          You: <b>{p ? label(p) : "-"}</b>
                        </span>
                        {!ok && (
                          <span>
                            Best: <b>{label(e.accept[0])}</b>
                          </span>
                        )}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ),
        hint: "That was your day.",
        back: () => goTo(total - 1),
        next: { label: "Continue to Prove", onClick: () => onComplete({}) },
      });
      return;
    }
    const v = pick ? verdictTitle(pp, ev, pick) : null;
    const act = (id: PhoneAction) => {
      const a = pp.actions.find((x) => x.id === id);
      if (!a) return null;
      return (
        <button key={id} type="button" className="cm3-act" data-act={id} onClick={() => choose(id)}>
          <b>{fill(a.label)}</b>
          <small>{fill(a.desc)}</small>
        </button>
      );
    };
    setCoach({
      eyebrow,
      title: manifest.title,
      task: fill(pp.task),
      children: (
        <>
          <div className="cm3-doing">
            <span className="cv2-label">{ev.time} · What you are doing</span>
            <p className="cv2-p">{fill(ev.doing)}</p>
          </div>
          {!pick &&
            (kind === "alert" ? (
              <div className="cm3-acts">{pp.actions.map((a) => act(a.id))}</div>
            ) : (
              <div className="cm3-acts">
                <p className="cm3-where">Answer on the phone, or report it here.</p>
                {act("report")}
              </div>
            ))}
        </>
      ),
      verdict: v ? { tone: v.tone, title: v.title, body: fill(ev.why) } : null,
      hint: `${at + 1} of ${total}`,
      back: at > 0 ? () => goTo(at - 1) : onBack,
      next: { label: at === total - 1 ? "See your day" : "Next notification", onClick: () => goTo(at + 1), disabled: !pick },
    });
  }, [summary, at, pick, picks, ev, kind, pp, total, eyebrow, manifest.title, fill, label, choose, goTo, onBack, onComplete, setCoach]);

  return (
    <div className="cm3" data-desk={desk} data-summary={summary} data-side={sides.side} data-peek={showWam || undefined}>
      {sides.sw}
      <div className="cm3-monitor">
        <WinDesk
          apps={[
            { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge },
            { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: desk && isOwnSignIn(ev) },
            {
              id: "teams",
              label: "Microsoft Teams",
              icon: TB_ICON.teams,
              running: true,
              active: !!teamsChat,
              badge: desk && teamsIn && !teamsOpen ? 1 : 0,
              onClick: desk && teamsIn ? openTeams : undefined,
            },
          ]}
          time={time}
          date={dates.desk}
          overlay={overlay}
        >
          {teamsChat}
        </WinDesk>
        <div className="cm3-dim" />
      </div>
      {showWam && (
        <div className="cm3-peek">
          Number on your laptop <b>{number}</b>
        </div>
      )}
      <div className="cm3-phone">
        <IPhone time={time} tone={tone} statusLeft={statusLeft} buzz={buzz} label="Your phone">
          <div className="cm3-scr">
            {screen}
            {bannerNote && (
              <div className="cm3-banner" key={bannerNote.id}>
                <NotificationCard n={bannerNote} onOpen={openNote} className="iph-arrive" />
              </div>
            )}
          </div>
        </IPhone>
      </div>
    </div>
  );
}
