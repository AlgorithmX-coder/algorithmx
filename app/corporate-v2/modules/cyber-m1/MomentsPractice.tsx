"use client";

/* Cyber Awareness Module 1's practice ("moments", spot the moment) on the
 * v2 player. The working morning plays out one moment at a time, in the
 * manifest's order, where each would arrive: emails in Outlook and Teams
 * messages in Teams on the approved Windows desktop (the shared Outlook
 * and Teams surfaces), the "service desk"
 * call ringing on the iPhone beside it with what he says as Live Captions.
 * The courier at reception has no drawn scene in
 * app/cyber-awareness/scenes, so reception asks over Teams, as the brief
 * allows.
 *
 * The learner looks behind each moment as in the inbox showpiece (the
 * sender's card, the link's address). Everything the course says is in the
 * coach: "Something is off" or "This one is fine"; for a moment that
 * presses a button, the five pressure buttons as chips; then the
 * manifest's verdict. Finishing is onComplete({}) once every manipulative
 * moment has its button named, which is when the live player enables
 * "Continue to Prove" (ClearedPlayer.tsx, the "moments" screen). */

import "@/app/corporate-v2/inbox/inbox.css";
import "./cyber-m1.css";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import type { MomentsPractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import { useDeskSwitch } from "@/app/corporate-v2/inbox/deskSide";
import { OutlookSurface, Av, bodyText, type MailFolder, type MailItem, type Person, type ReportHow } from "@/app/corporate-v2/surfaces/outlook";
import { IPhone, LockScreen, IncomingCall, InCall, AppIcon as PhoneAppIcon, type Caption } from "@/app/corporate-v2/surfaces/phone";
import { WinDesk, TB_ICON, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { WinToast, ToastStack } from "@/app/corporate-v2/surfaces/windows/Toast";
import { TeamsAvatar, TeamsSurface, type TeamsChat, type TeamsPerson } from "@/app/corporate-v2/surfaces/teams";
import {
  addressFor,
  appOf,
  captionsOf,
  dayLabels,
  domainOf,
  hintOf,
  isDone,
  isNamed,
  isTarget,
  leverAsk,
  leverNudge,
  leverState,
  outcome,
  toggleLever,
  previewAfterSubject,
  splitButton,
  splitDept,
  splitFrom,
  subjectOf,
  tally,
  tuesdayOf,
  type App,
  type Pick,
  type Picks,
} from "./logic";

/* The caller's number as the iPhone shows it. Invented, in Ofcom's range
 * kept for drama (07700 900000 to 900999), like every number in the
 * course. */
const CALLER = "07700 900259";

type Item = {
  i: number;
  app: App;
  time: string;
  where: string;
  /** The name the coach and its list use: the display name only, never
   * the address behind it. */
  name: string;
  mail?: { item: Omit<MailItem, "unread">; person: Person; button?: { label: string; href: string } };
  chat?: { who: TeamsPerson; lines: string[] };
  call?: { captions: string[] };
};

type CallState = { i: number; state: "ringing" | "declined" | "on" | "ended"; shown: number };

const HOW_OPEN: Record<App, ReactNode> = {
  outlook: <>A new email has arrived in Outlook. Open it.</>,
  teams: <>A new message has arrived in Teams. Open it.</>,
  phone: (
    <>
      Your iPhone is ringing. Answer it with <span className="ibc-ctl">Accept</span>.
    </>
  ),
};

const HOW_LOOK: Record<App, ReactNode> = {
  outlook: <>Look behind it first: tap or hover over the sender&rsquo;s name, and hover over any link or button (on a phone, press and hold it).</>,
  teams: <>Look behind it first: tap or hover over the name.</>,
  phone: null,
};

export default function MomentsPractice({ practise: mp, manifest, fill, setCoach, onComplete, onBack, firmName, learnerName }: PracticeProps<MomentsPractise>) {
  const domain = domainOf(firmName);
  const me: Person = useMemo(() => ({ name: learnerName, address: `${learnerName.toLowerCase().replace(/[^a-z]/g, "") || "me"}@${domain}` }), [learnerName, domain]);
  const [day, setDay] = useState<ReturnType<typeof dayLabels> | null>(null);
  useEffect(() => setDay(dayLabels(tuesdayOf(new Date()))), []);

  const items = useMemo<Item[]>(
    () =>
      mp.moments.map((raw, i) => {
        const m = { ...raw, where: fill(raw.where), from: fill(raw.from), text: fill(raw.text) };
        const app = appOf(m);
        const { name, address } = splitFrom(m.from);
        const base = { i, app, time: m.time, where: m.where, name };
        if (app === "outlook") {
          const person: Person = { name, address: address ?? addressFor(name, domain), external: !!address && !address.endsWith(`@${domain}`) };
          const { body, button } = splitButton(m.text);
          const mailDomain = person.address.split("@")[1];
          const link = button ? { label: button, href: `https://${mailDomain}/${button.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` } : undefined;
          return {
            ...base,
            mail: {
              person,
              item: {
                id: `m${i}`,
                from: person,
                to: [{ id: "me", name: me.name, address: me.address }],
                subject: subjectOf(m.text),
                time: m.time,
                when: m.time,
                /* The sender's button, drawn as Outlook draws one in an
                 * HTML email, with its true address behind it. */
                body: link ? [body, { ...link, style: "button" as const }] : [body],
              },
              button: link,
            },
          };
        }
        if (app === "teams") {
          const reception = m.where.toLowerCase() === "reception";
          const who = reception ? { name: "Reception" } : splitDept(name);
          /* "Your manager" in Teams shows a person: Tom Ellis, the
           * learner's manager in Module 2. */
          const shown = /^your manager$/i.test(who.name) ? { name: "Tom Ellis" } : who;
          return {
            ...base,
            chat: {
              who: { name: shown.name, address: addressFor(shown.name, domain), dept: "dept" in shown ? shown.dept : undefined },
              lines: reception ? [`${m.from} is here.`, m.text] : [m.text],
            },
          };
        }
        return { ...base, call: { captions: captionsOf(m.text) } };
      }),
    [mp.moments, fill, domain, me],
  );
  const N = items.length;

  const [at, setAt] = useState(-1);
  const [focus, setFocus] = useState<number | null>(null);
  const [picks, setPicks] = useState<Picks>({});
  const [opened, setOpened] = useState<Record<number, true>>({});
  const [clicked, setClicked] = useState<Record<number, string>>({});
  const [desk, setDesk] = useState<"outlook" | "teams">("outlook");
  const [folder, setFolder] = useState<MailFolder>("inbox");
  const [mailOpen, setMailOpen] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<number | null>(null);
  /* Emails reported with Outlook's Report menu: Report phishing moves the
   * message to Deleted Items, Report junk to Junk Email, as Outlook does. */
  const [reported, setReported] = useState<Record<number, ReportHow>>({});
  const folderOfMail = useCallback((k: number): MailFolder => (reported[k] === "phishing" ? "deleted" : reported[k] === "junk" ? "junk" : "inbox"), [reported]);
  const [call, setCall] = useState<CallState | null>(null);
  const [buzz, setBuzz] = useState(0);

  const markOpened = (k: number) => setOpened((o) => (o[k] ? o : { ...o, [k]: true }));

  /* A moment arrives where it would: a toast and an unread item on the
   * desktop, or the phone ringing. */
  const arrive = useCallback(
    (k: number) => {
      setAt(k);
      setFocus(k);
      setCall((c) => (c && c.state !== "ended" ? { ...c, state: "ended" } : c));
      if (items[k].app === "phone") {
        setCall({ i: k, state: "ringing", shown: 0 });
        setBuzz((b) => b + 1);
        setToast(null);
      } else {
        setToast(k);
      }
    },
    [items],
  );

  /* Open a moment in its own app, as the coach's list and the toasts do. */
  const show = useCallback(
    (k: number) => {
      const it = items[k];
      setFocus(k);
      if (it.app === "outlook") {
        setDesk("outlook");
        setFolder(folderOfMail(k));
        setMailOpen(`m${k}`);
        markOpened(k);
        setToast((t) => (t === k ? null : t));
      } else if (it.app === "teams") {
        setDesk("teams");
        setChatOpen(`c${k}`);
        markOpened(k);
        setToast((t) => (t === k ? null : t));
      }
    },
    [items, folderOfMail],
  );

  /* A declined call rings again, as a caller who wants something does. */
  useEffect(() => {
    if (call?.state !== "declined") return;
    const id = setTimeout(() => {
      setCall((c) => (c && c.state === "declined" ? { ...c, state: "ringing" } : c));
      setBuzz((b) => b + 1);
    }, 1600);
    return () => clearTimeout(id);
  }, [call?.state]);

  const call0 = (k: number, c: Pick["call"]) => setPicks((ps) => (ps[k] ? ps : { ...ps, [k]: { call: c } }));
  const lever = (k: number, id: string) => setPicks((ps) => (ps[k] ? { ...ps, [k]: toggleLever(mp.moments[k], ps[k], id) } : ps));

  const t = tally(mp, picks);

  /* ---------- the apps' own controls ----------
   * A click on the email's button is recorded (nothing opens; the coach
   * says where it would have gone). Reporting with the app's own Report
   * (Outlook's Report menu, Teams' Report this message) is calling the
   * moment "Something is off", as the coach's button does. */
  const onMailLink = (id: string, href: string) => {
    const k = Number(id.slice(1));
    setClicked((c) => ({ ...c, [k]: href }));
    setFocus(k);
  };
  const onMailReport = (id: string, how: ReportHow) => {
    const k = Number(id.slice(1));
    setReported((r) => ({ ...r, [k]: how }));
    setMailOpen(null);
    call0(k, "off");
    setFocus(k);
  };
  const onChatReport = (chatId: string) => {
    const k = Number(chatId.slice(1));
    call0(k, "off");
    setFocus(k);
  };

  /* ---------- the coach ---------- */
  /* A new moment, a new call or a finished set of buttons starts the coach
   * at the top; picking the buttons one by one does not. */
  const stage = `${at}:${focus}:${focus !== null ? `${picks[focus]?.call ?? ""}:${isDone(mp.moments[focus], picks[focus])}` : ""}`;
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [stage]);

  const heard = (k: number) => !!opened[k];
  const coachKey = JSON.stringify({ at, focus, picks, opened, clicked, done: t.done });
  useEffect(() => {
    const nextUndone = (() => {
      for (let j = 0; j <= at; j++) if (!isDone(mp.moments[j], picks[j])) return j;
      return null;
    })();
    const advance = () => {
      if (nextUndone !== null) show(nextUndone);
      else if (at < N - 1) arrive(at + 1);
      else onComplete({});
    };
    const list =
      at >= 0 ? (
        <div className="ibc-list">
          <div className="ibc-group">
            <div className="ibc-group-head">
              {day ? day.long.split(" ")[0] : ""}
              <span>
                {at + 1} of {N}
              </span>
            </div>
            <ul className="cv2-list">
              {items.slice(0, at + 1).map((x) => (
                <li key={x.i} className={isDone(mp.moments[x.i], picks[x.i]) ? "done" : focus === x.i ? "now" : ""}>
                  <button type="button" className="ibc-row cm1-row" onClick={() => show(x.i)}>
                    <span className="cm1-row-ico" aria-hidden="true">
                      {x.app === "phone" ? <PhoneAppIcon app="phone" s={14} /> : <AppIcon app={x.app} s={14} />}
                    </span>
                    <span className="ibc-row-from">{x.name}</span>
                    <span className="ibc-row-time">{x.time}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null;

    if (at < 0 || focus === null) {
      setCoach({
        eyebrow: "Practise · spot the moment",
        title: manifest.title,
        task: fill(mp.task),
        children: mp.scene ? <p className="ibc-p">{fill(mp.scene)}</p> : undefined,
        hint: hintOf(t),
        back: onBack,
        next: { label: "Start with the first", onClick: () => arrive(0) },
      });
      return;
    }

    const k = focus;
    const x = items[k];
    const m = mp.moments[k];
    const p = picks[k];
    let task: ReactNode = undefined;
    let verdict: { tone: "ok" | "warn" | "crit"; title: string; body?: ReactNode } | null = null;
    let next: { label: string; onClick: () => void; disabled?: boolean } | undefined;

    const clickNote = clicked[k] ? (
      <div className="cv2-fb warn" role="status">
        <b className="h">You opened {x.mail?.button && clicked[k] === x.mail.button.href ? `"${x.mail.button.label}"` : "the link"}.</b>
        Nothing opens here. For real, it would have taken you to {clicked[k].replace(/^https?:\/\//, "").split("/")[0]}.
      </div>
    ) : null;

    const behind =
      isTarget(m) && x.mail ? (
        <ul className="ibc-behind">
          <li>
            <span>Behind the name</span>
            {x.mail.person.address}
          </li>
          {x.mail.button && (
            <li>
              <span>&ldquo;{x.mail.button.label}&rdquo; goes to</span>
              {x.mail.button.href}
            </li>
          )}
        </ul>
      ) : null;

    const nudge = p ? leverNudge(mp, m, p) : null;
    const chips = p && isTarget(m) && (
      <div className="ibc-tells cm1-tells">
        <span className="cv2-label">{leverAsk(m, p)}</span>
        <div className="ibc-chips">
          {mp.levers.map((l) => {
            const on = !!p.levers?.includes(l.id);
            return (
              <button key={l.id} type="button" className="ibc-chip" data-state={leverState(m, p, l.id)} data-picked={on} aria-pressed={on} title={fill(l.desc)} disabled={isNamed(m, p)} onClick={() => lever(k, l.id)}>
                {l.label}
              </button>
            );
          })}
        </div>
        {nudge && (
          <p className="ibc-p cm1-nudge" role="status" aria-live="polite">
            {nudge}
          </p>
        )}
      </div>
    );

    let body: ReactNode;
    if (!heard(k)) {
      task = x.app === "phone" && call?.i === k && call.state === "on" ? undefined : HOW_OPEN[x.app];
      body = null;
    } else if (!p) {
      task = HOW_LOOK[x.app] ?? undefined;
      body = (
        <>
          {clickNote}
          <div className="cm1-calls">
            <button type="button" className="cv2-btn" onClick={() => call0(k, "off")}>
              Something is off
            </button>
            <button type="button" className="cv2-btn" onClick={() => call0(k, "fine")}>
              This one is fine
            </button>
          </div>
        </>
      );
    } else {
      const o = outcome(m, p);
      if (o) verdict = { tone: o.tone, title: o.title, body: o.why ? <><p className="ibc-p">{fill(m.why)}</p>{isNamed(m, p) ? behind : null}</> : undefined };
      body = (
        <>
          {chips}
          {clickNote}
        </>
      );
      if (isDone(m, p)) next = { label: nextUndone === null && at === N - 1 ? "Continue to Prove" : "Next moment", onClick: advance };
    }

    const early =
      t.done && at < N - 1 ? (
        <div className="cm1-early">
          <button type="button" className="cv2-btn" onClick={() => onComplete({})}>
            Continue to Prove
          </button>
        </div>
      ) : null;

    /* The verdict goes above the buttons and the list, as in the inbox. */
    setCoach({
      eyebrow: `Practise · ${x.time} · ${x.where}`,
      title: x.name,
      task,
      children: (
        <>
          {verdict && (
            <div className={`cv2-fb ${verdict.tone}`} role="status" aria-live="polite">
              <b className="h">{verdict.title}</b>
              {verdict.body}
            </div>
          )}
          {body}
          {list}
          {early}
        </>
      ),
      hint: hintOf(t),
      back: onBack,
      next,
    });
    // The coach is rebuilt from the practice's own state (coachKey) and
    // the call's state; the handlers it holds read that same state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coachKey, call?.i, call?.state, day, items, setCoach, onBack, onComplete, fill, mp, manifest.title]);

  /* ---------- the desktop ---------- */
  const arrived = items.slice(0, at + 1);
  const mails = arrived.filter((x) => x.mail).reverse();
  const chats: TeamsChat[] = arrived
    .filter((x) => x.chat)
    .reverse()
    .map((x) => ({ id: `c${x.i}`, who: x.chat!.who, time: x.time, messages: [{ id: `c${x.i}-1`, time: x.time, lines: x.chat!.lines }], unread: !opened[x.i] }));
  const mailItems: MailItem[] = mails
    .filter((x) => folderOfMail(x.i) === folder)
    .map((x) => ({ ...x.mail!.item, when: `${day?.short ?? ""} ${x.time}`.trim(), unread: !opened[x.i] }));
  const unreadIn = (f: MailFolder) => mails.filter((x) => folderOfMail(x.i) === f && !opened[x.i]).length;
  const badges = { outlook: unreadIn("inbox"), teams: chats.filter((c) => c.unread).length };
  const clock = at >= 0 ? items[at].time : items[0]?.time ?? "08:52";

  /* A narrow screen shows the computer or the iPhone, one at a time
   * (inbox/deskSide.tsx); the moment in front decides which,
   * and a ringing call or a new toast puts a dot on its side. */
  const sides = useDeskSwitch(focus !== null && items[focus].app === "phone" ? "phone" : "computer", focus ?? -1, { phone: call?.state === "ringing", computer: toast !== null });
  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, active: desk === "outlook", badge: badges.outlook, onClick: () => setDesk("outlook") },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: desk === "teams", badge: badges.teams, onClick: () => setDesk("teams") },
  ];

  const tItem = toast !== null && !opened[toast] ? items[toast] : null;
  const overlay = tItem ? (
    <ToastStack>
      {tItem.mail ? (
        <WinToast
          app={{ name: "Outlook", icon: <AppIcon app="outlook" s={16} /> }}
          avatar={<Av name={tItem.mail.person.name} seed={tItem.mail.person.address} s={48} />}
          title={tItem.mail.person.name}
          lines={[tItem.mail.item.subject, previewAfterSubject(tItem.mail.item.subject, bodyText(tItem.mail.item.body))]}
          onOpen={() => show(tItem.i)}
          onDismiss={() => setToast(null)}
        />
      ) : tItem.chat ? (
        <WinToast
          app={{ name: "Microsoft Teams", icon: <AppIcon app="teams" s={16} /> }}
          avatar={<TeamsAvatar name={tItem.chat.who.name} seed={tItem.chat.who.address} s={48} />}
          title={tItem.chat.who.name}
          lines={[tItem.chat.lines[tItem.chat.lines.length - 1]]}
          onOpen={() => show(tItem.i)}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </ToastStack>
  ) : null;

  /* ---------- the phone ---------- */
  const callItem = call ? items[call.i] : null;
  const caps: Caption[] = callItem?.call ? callItem.call.captions.map((text, n) => ({ id: `l${n}`, who: CALLER, text })) : [];
  let phone: ReactNode;
  let statusLeft: string | undefined;
  if (call && call.state === "ringing") {
    phone = (
      <IncomingCall
        caller={CALLER}
        onAccept={() => {
          setFocus(call.i);
          setCall({ ...call, state: "on", shown: 1 });
        }}
        onDecline={() => setCall({ ...call, state: "declined" })}
      />
    );
  } else if (call && call.state === "on") {
    phone = (
      <InCall
        name={CALLER}
        captions={caps.slice(0, Math.max(1, call.shown))}
        onCaptionStreamed={() => {
          if (call.shown < caps.length) setTimeout(() => setCall((c) => (c && c.state === "on" ? { ...c, shown: c.shown + 1 } : c)), 650);
          else markOpened(call.i);
        }}
        onEnd={() => {
          markOpened(call.i);
          setCall({ ...call, state: "ended" });
        }}
      />
    );
  } else {
    statusLeft = "EE";
    phone = <LockScreen date={day?.long ?? ""} time={clock} notifications={[]} />;
  }

  return (
    <div className="ibx-screen cm1" data-side={sides.side}>
      {sides.sw}
      <div className="ibx-monitor">
        <WinDesk apps={apps} time={clock} date={day?.numeric ?? ""} overlay={overlay}>
          {desk === "outlook" ? (
            <OutlookSurface
              me={me}
              module="mail"
              folder={folder}
              onFolder={(f) => {
                setFolder(f);
                setMailOpen(null);
              }}
              counts={{ inbox: badges.outlook, junk: unreadIn("junk"), deleted: unreadIn("deleted") }}
              items={mailItems}
              openId={mailOpen}
              onOpen={(id) => show(Number(id.slice(1)))}
              people={mails.map((x) => x.mail!.person)}
              onLink={onMailLink}
              onReport={onMailReport}
            />
          ) : (
            <TeamsSurface me={me} firmName={firmName} chats={chats} openId={chatOpen} onOpen={(id) => show(Number(id.slice(1)))} onReport={onChatReport} reported={Object.fromEntries(chats.filter((c) => !!picks[Number(c.id.slice(1))]).map((c) => [`${c.id}-1`, true]))} />
          )}
        </WinDesk>
      </div>
      <div className="ibx-phone">
        <IPhone time={clock} tone="light" statusLeft={statusLeft} buzz={buzz}>
          {phone}
        </IPhone>
      </div>
    </div>
  );
}
