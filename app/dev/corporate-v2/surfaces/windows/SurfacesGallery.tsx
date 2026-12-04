"use client";

/* Dev review page for the Teams call (M2) and Windows 11 extras (D1)
 * surfaces. Every state is switchable from the coach strip, and ?s=<id>
 * opens one directly for screenshots. The people, lines and texts come from
 * the Cyber Awareness M4 and M7 manifests and the AI Cleared M5 note-taker
 * incident; firm, learner and contact are the inbox showpiece's. Nothing
 * here is course wording on the screen: the screen shows only what the real
 * software would. */

import "./gallery.css";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { FIRM, LEARNER } from "@/app/corporate-v2/inbox/data";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import { AWARENESS_MODULE_4 } from "@/app/cyber-awareness/manifests/module4";
import { AWARENESS_MODULE_7 } from "@/app/cyber-awareness/manifests/module7";
import type { CallsPractise, IncomingCall as CallSpec } from "@/app/ai-cleared/engine/types";
import { IncomingCall } from "@/app/corporate-v2/surfaces/teamscall/IncomingCall";
import { Meeting, type CallPerson, type CaptionLine, type MeetingPanel } from "@/app/corporate-v2/surfaces/teamscall/Meeting";
import { Avatar } from "@/app/corporate-v2/surfaces/teamscall/parts";
import { CompanyPortal, type PortalApp, type PortalPage } from "@/app/corporate-v2/surfaces/windows/CompanyPortal";
import { SettingsUpdate } from "@/app/corporate-v2/surfaces/windows/SettingsUpdate";
import { RestartDialog, RestartToast, ToastStack, WinToast } from "@/app/corporate-v2/surfaces/windows/Toast";
import { TB_ICON, WinDesk, type TaskbarApp, type VpnInfo } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { type VpnState } from "@/app/corporate-v2/surfaces/windows/icons";
import { STATES, type StateId } from "./states";


const CALLS = (Object.values(AWARENESS_MODULE_7.tracks)[0]!.practise as CallsPractise).calls;
const call = (name: string, kind: CallSpec["kind"], genuine?: boolean) => CALLS.find((c) => c.caller === name && c.kind === kind && (genuine === undefined || c.genuine === genuine))!;
const FAKE_HELEN = call("Helen Ashworth", "video", false);
const REAL_HELEN = call("Helen Ashworth", "video", true);
const GRACE = call("Grace Mensah", "voice");
const DEV = call("Dev Sharma", "voice");

/* The M4 laptop spots, by label, for the words the screen shows. */
const LAPTOP = Object.values(AWARENESS_MODULE_4.tracks)[0]!.practise as unknown as { views: { spots: { label: string; seen: string }[] }[] };
const LEAH_SEEN = (() => {
  const spot = LAPTOP.views.flatMap((v) => v.spots).find((x) => x.label.startsWith("A chat message from Leah"));
  return spot?.seen.match(/"(.+)"/)?.[1] ?? "";
})();

const ME = LEARNER.name;
const ORG = { name: "Marlow Fenwick", colour: "#1f3a5f", logo: <FirmMark /> };

function FirmMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="1" y="1" width="18" height="18" rx="3" fill="#fff" />
      <path d="M5 14.5V6l5 5 5-5v8.5" fill="none" stroke="#1f3a5f" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function captionsOf(speaker: string, lines: string[]): CaptionLine[] {
  return lines.map((text, i) => ({ id: `${speaker}-${i}`, speaker, text }));
}

const PORTAL_APPS: PortalApp[] = [
  { id: "teams", name: "Microsoft Teams", publisher: "Microsoft Corporation", version: "25290.205.4069.4894", newVersion: "25306.804.4102.7193", status: "Update available", required: true, icon: <AppIcon app="teams" s={48} />, featured: true },
  { id: "outlook", name: "Outlook", publisher: "Microsoft Corporation", version: "1.2025.1105.400", status: "Installed", required: true, icon: <AppIcon app="outlook" s={48} /> },
  { id: "edge", name: "Microsoft Edge", publisher: "Microsoft Corporation", version: "142.0.3595.94", status: "Installed", required: true, icon: <AppIcon app="edge" s={48} />, featured: true },
  { id: "pdf", name: "Adobe Acrobat Reader", publisher: "Adobe Inc.", version: "25.001.20844", status: "Available" },
];

function portalApps(s: number): PortalApp[] {
  return PORTAL_APPS.map((a) => (a.icon && s !== 48 ? { ...a, icon: <AppIcon app={a.id as "teams" | "outlook" | "edge"} s={s} /> } : a));
}

export default function SurfacesGallery({ initial }: { initial: StateId }) {
  const [s, setS] = useState<StateId>(initial);
  const [panel, setPanel] = useState<MeetingPanel>(null);
  const [vpnOpen, setVpnOpen] = useState(false);
  const [vpnState, setVpnState] = useState<VpnState>("connected");
  const [page, setPage] = useState<PortalPage>("home");
  const [toasts, setToasts] = useState(true);
  const [log, setLog] = useState<string[]>([]);
  const say = (m: string) => setLog((l) => [m, ...l].slice(0, 4));

  useEffect(() => {
    setPanel(s === "meet-people" || s === "notetaker" || s === "lobby" ? "people" : null);
    setVpnOpen(s === "vpn-on" || s === "vpn-off");
    setVpnState(s === "vpn-off" ? "disconnected" : "connected");
    setPage(s === "portal-updates" ? "downloads" : "home");
    setToasts(true);
    setLog([]);
    try {
      window.history.replaceState(null, "", `?s=${s}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [s]);

  const vpn: VpnInfo = { name: "Marlow Fenwick VPN", state: vpnState, gateway: "London", duration: "00:42:13", address: "10.24.6.112" };

  const teamsOpen = s.startsWith("meet") || s === "audio-call" || s === "notetaker" || s === "lobby";
  const settingsOpen = s.startsWith("wu-");
  const portalOpen = s.startsWith("portal") || s === "laptop";

  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true, badge: 2 },
    { id: "teams", label: "Microsoft Teams", icon: TB_ICON.teams, running: true, active: teamsOpen, badge: s === "laptop" || s === "toast" ? 1 : undefined, attention: s === "call-video" || s === "call-voice" },
    ...(settingsOpen ? [{ id: "settings", label: "Settings", icon: TB_ICON.settings, running: true, active: true }] : []),
    ...(portalOpen ? [{ id: "portal", label: "Company Portal", icon: TB_ICON.companyPortal, running: true, active: true }] : []),
  ];

  const people = useMemo((): { people: CallPerson[]; caps: CaptionLine[]; title: string; organizer?: boolean; lobby?: { id: string; name: string; trust?: "unverified" }[] } => {
    if (s === "meet-video" || s === "meet-people") {
      return {
        title: FAKE_HELEN.caller,
        people: [
          { id: "helen", name: FAKE_HELEN.caller, trust: "external", camera: true, speaking: true },
          { id: "tom", name: "Tom Hale", trust: "external", camera: true, muted: true },
        ],
        caps: captionsOf(FAKE_HELEN.caller, FAKE_HELEN.opening),
      };
    }
    if (s === "meet-genuine") {
      return {
        title: REAL_HELEN.caller,
        people: [{ id: "helen", name: REAL_HELEN.caller, camera: true, speaking: true }],
        caps: captionsOf(REAL_HELEN.caller, REAL_HELEN.opening),
      };
    }
    if (s === "audio-call") {
      return { title: GRACE.caller, people: [{ id: "grace", name: GRACE.caller, speaking: true }], caps: captionsOf(GRACE.caller, GRACE.opening) };
    }
    // AI Cleared M5: a free note-taker joined a client call.
    return {
      title: "Carden Holdings: quarterly review",
      organizer: s === "lobby",
      people: [
        { id: "client", name: "Carden Holdings Boardroom", trust: "external", camera: true, speaking: true },
        { id: "marcus", name: "Marcus Reid", role: s === "lobby" ? undefined : "Organiser", camera: true, muted: true },
        ...(s === "notetaker" ? [{ id: "bot", name: "Notetaker", trust: "unverified" as const, muted: true }] : []),
      ],
      caps: [],
      lobby: s === "lobby" ? [{ id: "bot", name: "Notetaker", trust: "unverified" }] : [],
    };
  }, [s]);

  let windowEl: ReactNode = null;
  if (teamsOpen) {
    windowEl = (
      <Meeting
        key={s}
        title={people.title}
        elapsed={s === "audio-call" ? 47 : 83}
        people={people.people}
        me={{ name: ME, camera: false, muted: false }}
        organizer={people.organizer}
        panel={panel}
        onPanel={setPanel}
        captionsOn={s === "notetaker" || s === "lobby" ? false : true}
        captions={people.caps}
        lobby={people.lobby}
        onAdmit={(id) => say(`Admit ${id}`)}
        onDeny={(id) => say(`Deny ${id}`)}
        onLeave={() => say("Leave")}
        onReportConcern={() => say("Report a concern")}
        recording={s === "notetaker"}
      />
    );
  } else if (settingsOpen) {
    windowEl = (
      <SettingsUpdate
        user={{ name: ME, email: LEARNER.address }}
        state={s === "wu-paused" ? "paused" : "restart"}
        pausedUntil="25/12/2026"
        managed
        updates={[
          { name: "2026-11 Cumulative Update for Windows 11 Version 25H2 for x64-based Systems (KB5070773)", status: "Pending restart" },
          { name: "2026-11 .NET 8.0.22 Security Update for x64 Client (KB5070418)", status: "Pending restart" },
        ]}
        onRestartNow={() => say("Restart now")}
        onResume={() => say("Resume updates")}
      />
    );
  } else if (portalOpen) {
    windowEl = (
      <CompanyPortal
        org={ORG}
        userInitials="H"
        page={page}
        onPage={setPage}
        apps={page === "home" ? portalApps(48) : portalApps(22)}
        notifications={["An update is available for Microsoft Teams"]}
        device={{ name: "MF-LT-0417", checked: "2 hours ago" }}
        onUpdate={(id) => say(`Update ${id}`)}
      />
    );
  }

  let overlay: ReactNode = null;
  if (s === "call-video") {
    overlay = (
      <ToastStack>
        <IncomingCall caller={FAKE_HELEN.caller} trust="external" onVideo={() => setS("meet-video")} onAudio={() => setS("meet-video")} onDecline={() => say("Decline")} />
      </ToastStack>
    );
  } else if (s === "call-voice") {
    overlay = (
      <ToastStack>
        <IncomingCall caller={DEV.caller} kind="audio" theme="dark" onVideo={() => say("Accept with video")} onAudio={() => say("Accept with audio")} onDecline={() => say("Decline")} />
      </ToastStack>
    );
  } else if (s === "toast" && toasts) {
    overlay = (
      <ToastStack>
        <WinToast app={{ name: "Microsoft Teams", icon: <AppIcon app="teams" s={16} /> }} avatar={<Avatar name="Leah Brennan" s={48} />} title="Leah Brennan" lines={[LEAH_SEEN]} onDismiss={() => setToasts(false)} onOpen={() => say("Open chat")} />
      </ToastStack>
    );
  } else if (s === "restart-toast" && toasts) {
    overlay = (
      <ToastStack>
        <RestartToast deadline="18/12/2026" onRestartNow={() => say("Restart now")} onPickTime={() => say("Pick a time")} onTonight={() => say("Restart tonight")} onDismiss={() => setToasts(false)} />
      </ToastStack>
    );
  } else if (s === "restart-soon") {
    overlay = <RestartDialog kind="soon" time="18:21" onRestartNow={() => say("Restart now")} onReschedule={() => say("Reschedule")} onOk={() => say("OK")} />;
  } else if (s === "restart-required") {
    overlay = <RestartDialog kind="required" time="18:21" date="18/12/2026" onRestartNow={() => say("Restart now")} onOk={() => say("OK")} />;
  } else if (s === "laptop" && toasts) {
    overlay = (
      <ToastStack>
        <WinToast app={{ name: "Microsoft Teams", icon: <AppIcon app="teams" s={16} /> }} avatar={<Avatar name="Leah Brennan" s={48} />} title="Leah Brennan" lines={[LEAH_SEEN]} onDismiss={() => setToasts(false)} />
        <RestartToast deadline="18/12/2026" onDismiss={() => setToasts(false)} />
      </ToastStack>
    );
  }

  const groups = ["Teams", "Windows"] as const;
  return (
    <Workstation
      course="SURFACES"
      firm={FIRM.name}
      where="Teams calls and Windows extras"
      steps={1}
      at={0}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="Teams calls and Windows extras" task="Pick a state and compare it with Microsoft's own screenshots. Controls on the screen work: People, Mic, Camera, More, Captions, the VPN icon, Company Portal's rail.">
          {groups.map((g) => (
            <div key={g} className="sxd-group">
              <div className="cv2-label">{g}</div>
              <div className="sxd-seg" role="group">
                {STATES.filter((x) => x.group === g).map((x) => (
                  <button key={x.id} type="button" className={x.id === s ? "on" : ""} onClick={() => setS(x.id)}>
                    {x.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {log.length > 0 && (
            <div className="sxd-log">
              <div className="cv2-label">Last controls used</div>
              {log.map((l, i) => (
                <div key={i}>{l}</div>
              ))}
            </div>
          )}
        </Coach>
      }
    >
      <WinDesk
        apps={apps}
        time="14:12"
        date="04/12/2026"
        vpn={vpn}
        vpnOpen={vpnOpen}
        onVpn={() => setVpnOpen(!vpnOpen)}
        onVpnAction={(a) => setVpnState(a === "connect" ? "connected" : "disconnected")}
        notifications={s === "laptop" ? 2 : s === "toast" || s === "restart-toast" ? 1 : 0}
        overlay={overlay}
      >
        {windowEl}
      </WinDesk>
    </Workstation>
  );
}

