"use client";

/* Dev gallery for the iPhone surfaces (P1, P2). Every state, switchable
 * from the coach strip, at the inbox showpiece's size beside a dimmed
 * desktop or at "centre stage" size for Cyber Awareness Module 3. The
 * content below is sample data taken from the Cyber Awareness manifests
 * (modules 1, 3, 6, 7 and 8); the surfaces themselves carry none of it. */

import { useCallback, useEffect, useState } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { Desktop } from "@/app/corporate-v2/inbox/Desktop";
import { FIRM, LEARNER } from "@/app/corporate-v2/inbox/data";
import {
  Authenticator,
  IncomingCall,
  InCall,
  IPhone,
  LockScreen,
  Messages,
  PasskeySheet,
  PhoneApp,
  useArrivals,
  WhatsAppChat,
  type AuthAccount,
  type Caption,
  type PhoneContact,
  type PhoneNotification,
  type RecentCall,
  type SmsThread,
} from "@/app/corporate-v2/surfaces/phone";
import { STATES, type GalleryStateId } from "./states";
import "./gallery.css";

const DATE = "Friday 4 December";
const ORG = FIRM.name;
const ACCOUNT = LEARNER.address;

const authNote = (id: string, when = "now"): PhoneNotification => ({
  id,
  app: "authenticator",
  label: "Time Sensitive",
  title: "Approve sign-in?",
  body: `${ORG}\n${ACCOUNT}`,
  when,
});

const ACCOUNTS: AuthAccount[] = [
  { id: "a1", name: ORG, email: ACCOUNT },
];

const CONTACTS: PhoneContact[] = [
  { id: "c-desk", name: "IT Service Desk", subtitle: ORG, numbers: [{ label: "work", number: "01632 960100" }] },
  { id: "c-grace", name: "Grace Mensah", subtitle: `Head of IT, ${ORG}`, numbers: [{ label: "work", number: "01632 960118" }], email: `grace.mensah@${FIRM.domain}` },
  { id: "c-raj", name: "Raj Patel", subtitle: "Brightwell", numbers: [{ label: "work", number: "01632 960552" }] },
  { id: "c-dina", name: "Dina Ashby", subtitle: "Finance Manager, Ashby & Rowe", numbers: [{ label: "work", number: "01632 960418" }] },
  { id: "c-sian", name: "Sian", subtitle: "Hamlin", numbers: [{ label: "work", number: "01632 960734" }] },
];

const RECENTS: RecentCall[] = [
  { id: "r1", number: "01632 960452", label: "United Kingdom", when: "15:05", day: "Today", duration: "2 minutes" },
  { id: "r2", name: "Raj Patel", number: "01632 960552", label: "work", when: "11:20", outgoing: true, duration: "4 minutes", contactId: "c-raj" },
  { id: "r3", name: "IT Service Desk", number: "01632 960100", label: "work", when: "09:10", missed: true, contactId: "c-desk" },
  { id: "r4", name: "Grace Mensah", number: "01632 960118", label: "work", when: "Yesterday", duration: "1 minute", contactId: "c-grace" },
  { id: "r5", number: "07700 900374", label: "United Kingdom", when: "Thursday", missed: true },
];

const THREADS: SmsThread[] = [
  {
    id: "t-laura",
    from: "07700 900236",
    number: "07700 900236",
    saved: false,
    time: "12:20",
    unread: true,
    text: "Hi, it's Laura. In back-to-back pitches all day so can't talk. Could you get 8 x £50 gift cards for a client thank-you this afternoon? Scratch off the backs and text me photos of the codes, and I'll sort the expenses on Monday. Thanks, you're a star.",
  },
  { id: "t-tom", from: "Tom Ellis", number: "07700 900182", saved: true, time: "Yesterday", text: "Running ten minutes late for the 2pm. Start without me, I'll catch up." },
];

const DEV_LINES: Caption[] = [
  { id: "l1", who: "Dev Sharma", text: "Morning, it's Dev on the service desk. Sorry to jump on you first thing." },
  {
    id: "l2",
    who: "Dev Sharma",
    text: "We've had an alert that your authenticator is out of sync, so I'm resetting it now. You'll get a text with a link in a second. Tap it, register the app again, and read me the six-digit code it shows so I can confirm it's linked.",
  },
];

function HrPage() {
  return (
    <div className="iphg-hr">
      <div className="iphg-hr-bar">
        <b>{ORG}</b>
        <span>HR portal</span>
      </div>
      <div className="iphg-hr-body">
        <b>Sign in</b>
        <span className="iphg-hr-field">{ACCOUNT}</span>
        <span className="iphg-hr-btn">Sign in with a passkey</span>
      </div>
    </div>
  );
}

export default function PhoneGallery({ initialState, initialSize }: { initialState: GalleryStateId; initialSize: "beside" | "centre" }) {
  const [state, setState] = useState<GalleryStateId>(initialState);
  const [size, setSize] = useState<"beside" | "centre">(initialSize);
  const [run, setRun] = useState(0);
  const [buzz, setBuzz] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const [msgOpen, setMsgOpen] = useState<string | null>(initialState === "messages-thread" ? "t-laura" : null);
  const [asleep, setAsleep] = useState(initialState === "lock-asleep");
  const [captionsShown, setCaptionsShown] = useState(1);
  const event = useCallback((s: string) => setLog((l) => [s, ...l].slice(0, 6)), []);

  useEffect(() => {
    try {
      window.history.replaceState(null, "", `?state=${state}&size=${size}`);
    } catch {
      /* address bar not writable */
    }
  }, [state, size]);

  useEffect(() => {
    setLog([]);
    setMsgOpen(state === "messages-thread" ? "t-laura" : null);
    setCaptionsShown(1);
    if (state === "lock-asleep") {
      setAsleep(true);
      const t = setTimeout(() => {
        setAsleep(false);
        setBuzz((b) => b + 1);
      }, 900);
      return () => clearTimeout(t);
    }
    setAsleep(false);
  }, [state, run]);

  const bombing = state === "lock-bombing" || state === "lock-whatsapp";
  const arrived = useArrivals(bombing ? (state === "lock-bombing" ? 5 : 1) : 0, 1300, `${state}-${run}`, () => setBuzz((b) => b + 1));

  let time = "09:41";
  let tone: "dark" | "light" = "dark";
  let statusLeft: string | undefined;
  let screen: React.ReactNode = null;

  const lockProps = { date: DATE, onOpen: (id: string) => event(`onOpen("${id}")`) };
  switch (state) {
    case "lock-asleep":
      time = "02:14";
      tone = "light";
      statusLeft = "EE";
      screen = <LockScreen {...lockProps} time="02:14" asleep={asleep} notifications={[authNote("n1")]} />;
      break;
    case "lock-alert":
      time = "07:42";
      tone = "light";
      statusLeft = "EE";
      screen = (
        <LockScreen
          {...lockProps}
          time="07:42"
          notifications={[{ id: "n2", app: "outlook", title: "Microsoft 365", body: "New sign-in to your account\nOutlook on a new iPhone", when: "now" }]}
        />
      );
      break;
    case "lock-centre":
      time = "13:30";
      tone = "light";
      statusLeft = "EE";
      screen = (
        <LockScreen
          {...lockProps}
          time="13:30"
          view="centre"
          notifications={[{ id: "c1", app: "teams", title: "Sam Okoro, Accounts", body: "Hi! Logging into the supplier portal again and it's sent the prompt to your phone as usual. Can you approve it?", when: "now" }, authNote("c0", "now")]}
          older={[
            { id: "o1", app: "authenticator", label: "Time Sensitive", title: "Approve sign-in?", body: `${ORG}\n${ACCOUNT}`, when: "10:08" },
            { id: "o2", app: "authenticator", label: "Time Sensitive", title: "Approve sign-in?", body: `${ORG}\n${ACCOUNT}`, when: "10:06" },
            { id: "o3", app: "whatsapp", title: "+44 7700 900631", body: "Hi, IT here. We're fixing a fault on your account, that's what the prompts are. Approve the next one and they'll stop.", when: "10:08" },
            { id: "o4", app: "outlook", title: "Microsoft 365", body: "New sign-in to your account\nOutlook on a new iPhone", when: "07:42" },
          ]}
        />
      );
      break;
    case "lock-bombing": {
      time = "10:05";
      tone = "light";
      statusLeft = "EE";
      const list = Array.from({ length: arrived }, (_, i) => authNote(`b${i + 1}`)).reverse();
      screen = <LockScreen {...lockProps} time="10:05" notifications={list} />;
      break;
    }
    case "lock-whatsapp": {
      time = "10:08";
      tone = "light";
      statusLeft = "EE";
      const wa: PhoneNotification = { id: "w1", app: "whatsapp", title: "+44 7700 900631", body: "Hi, IT here. We're fixing a fault on your account, that's what the prompts are. Approve the next one and they'll stop.", when: "now" };
      screen = <LockScreen {...lockProps} time="10:08" notifications={arrived ? [authNote("w2"), wa] : [wa]} />;
      break;
    }
    case "auth-type":
      time = "09:03";
      tone = "light";
      screen = (
        <Authenticator
          accounts={ACCOUNTS}
          request={{ id: `r-${run}`, mode: "type", org: ORG, account: ACCOUNT, app: "Office 365 Exchange Online", location: "London, England", map: true }}
          onApprove={(n) => event(`onApprove("${n}")`)}
          onDeny={() => event("onDeny()")}
        />
      );
      break;
    case "auth-approve":
      time = "02:14";
      tone = "light";
      screen = (
        <Authenticator
          accounts={ACCOUNTS}
          request={{ mode: "approve", org: ORG, account: ACCOUNT, app: "Windows Sign In", location: "Location unknown" }}
          onApprove={() => event("onApprove()")}
          onDeny={() => event("onDeny()")}
        />
      );
      break;
    case "auth-pick":
      time = "13:30";
      tone = "light";
      screen = (
        <Authenticator
          accounts={ACCOUNTS}
          request={{ mode: "pick", org: ORG, account: ACCOUNT, choices: ["54", "48", "21"], from: "From United Kingdom on Windows" }}
          onApprove={(n) => event(`onApprove("${n}")`)}
          onDeny={() => event("onDeny()")}
        />
      );
      break;
    case "passkey":
      time = "15:45";
      screen = <PasskeySheet key={run} site={`hr.${FIRM.domain}`} account={ACCOUNT} page={<HrPage />} onContinue={() => event("onContinue()")} onCancel={() => event("onCancel()")} />;
      break;
    case "whatsapp":
      time = "10:08";
      screen = (
        <WhatsAppChat
          number="07700 900631"
          name="IT Service Desk"
          backCount={3}
          messages={[{ id: "m1", from: "them", time: "10:08", text: "Hi, IT here. We're fixing a fault on your account, that's what the prompts are. Approve the next one and they'll stop." }]}
          onBack={() => event("onBack()")}
          onBlock={() => event("onBlock()")}
          onReport={() => event("onReport()")}
          onAdd={() => event("onAdd()")}
          onCall={(n) => event(`onCall("${n}")`)}
        />
      );
      break;
    case "call-in":
      time = "09:10";
      tone = "light";
      screen = <IncomingCall caller="IT Service Desk" label="work" onAccept={() => event("onAccept()")} onDecline={() => event("onDecline()")} onRemind={() => event("onRemind()")} onMessage={() => event("onMessage()")} />;
      break;
    case "call-unknown":
      time = "16:05";
      tone = "light";
      screen = <IncomingCall caller="07700 900374" maybe="Marcus Reid" onAccept={() => event("onAccept()")} onDecline={() => event("onDecline()")} />;
      break;
    case "call-locked":
      time = "09:10";
      tone = "light";
      screen = <IncomingCall caller="IT Service Desk" label="work" locked onAccept={() => event("onAccept()")} />;
      break;
    case "call-captions":
      time = "09:10";
      tone = "light";
      screen = (
        <InCall
          key={run}
          name="IT Service Desk"
          startAt={3}
          captions={DEV_LINES.slice(0, captionsShown)}
          onCaptionStreamed={() => setTimeout(() => setCaptionsShown((n) => Math.min(DEV_LINES.length, n + 1)), 700)}
          onEnd={() => event("onEnd()")}
          onKey={(k) => event(`onKey("${k}")`)}
        />
      );
      break;
    case "call-out":
      time = "11:20";
      tone = "light";
      screen = <InCall key={run} name="Raj Patel" label="work" connected={false} onEnd={() => event("onEnd()")} />;
      break;
    case "recents":
    case "recents-info":
    case "contacts":
    case "contact-card":
    case "keypad":
      time = "15:12";
      screen = (
        <PhoneApp
          key={`${state}-${run}`}
          recents={RECENTS}
          contacts={CONTACTS}
          me={`Hannah`}
          initialTab={state === "contacts" || state === "contact-card" ? "contacts" : state === "keypad" ? "keypad" : "recents"}
          initialInfo={state === "recents-info" ? "r1" : undefined}
          initialContact={state === "contact-card" ? "c-raj" : undefined}
          initialDigits={state === "keypad" ? "01632960552" : undefined}
          onCall={(n, name) => event(`onCall("${n}"${name ? `, "${name}"` : ""})`)}
        />
      );
      break;
    case "messages-list":
    case "messages-thread":
      time = "12:21";
      screen = (
        <Messages
          threads={THREADS}
          open={msgOpen}
          onOpen={(id) => {
            setMsgOpen(id);
            event(`onOpen("${id}")`);
          }}
          onBack={() => setMsgOpen(null)}
          onReport={(id) => event(`onReport("${id}")`)}
          onLink={(id, href) => event(`onLink("${id}", "${href}")`)}
          onCall={(n) => event(`onCall("${n}")`)}
        />
      );
      break;
  }

  const phone = (
    <IPhone time={time} tone={tone} statusLeft={statusLeft} buzz={buzz}>
      {screen}
    </IPhone>
  );

  return (
    <Workstation
      course="CYBER AWARENESS"
      firm={FIRM.name}
      where="Surfaces · iPhone (P1, P2)"
      steps={1}
      at={0}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="The iPhone surfaces" task="Pick a state. Each is the real screen with sample content passed in; the callbacks it fires are listed below.">
          <div className="cv2-label">Size</div>
          <div className="iphg-seg" role="group">
            <button type="button" className={size === "beside" ? "on" : ""} onClick={() => setSize("beside")}>
              Beside the monitor
            </button>
            <button type="button" className={size === "centre" ? "on" : ""} onClick={() => setSize("centre")}>
              Centre stage
            </button>
          </div>
          {STATES.map((g) => (
            <div key={g.group} className="iphg-group">
              <div className="cv2-label">{g.group}</div>
              <div className="iphg-seg" role="group">
                {g.items.map((it) => (
                  <button key={it.id} type="button" className={state === it.id ? "on" : ""} onClick={() => setState(it.id)}>
                    {it.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="iphg-log">
            <div className="cv2-label">
              Callbacks
              <button type="button" className="iphg-replay" onClick={() => setRun((r) => r + 1)}>
                Replay
              </button>
            </div>
            {log.length ? log.map((l, i) => <code key={i}>{l}</code>) : <span>None yet</span>}
          </div>
        </Coach>
      }
    >
      <div className="iphg-screen" data-size={size}>
        <div className="iphg-monitor">
          <Desktop app="outlook" onApp={() => {}} badges={{ outlook: 0, teams: 0 }}>
            {null}
          </Desktop>
          <div className="iphg-dim" />
        </div>
        <div className="iphg-phone">{phone}</div>
      </div>
    </Workstation>
  );
}
