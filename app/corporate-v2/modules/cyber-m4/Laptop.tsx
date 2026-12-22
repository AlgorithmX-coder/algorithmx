"use client";

/* Cyber Awareness Module 4, "Your screen": the learner's laptop at 14:12,
 * a real Windows 11 desktop with the six things where they really are.
 * Edge is open on a news page covered by a fake update pop-up, with a
 * download under way in its toolbar; Teams has sent a toast from Leah;
 * Company Portal is running with an update for Teams; Windows Update's
 * restart reminder is up, its install-by date a week gone; the VPN's
 * shield sits by the clock. There are no numbered spots: the learner clicks
 * the thing itself, and onThing tells the practice which one.
 *
 * Built only from the approved surfaces, imported and not changed:
 * WinDesk, WinToast, RestartToast, CompanyPortal and SettingsUpdate
 * (surfaces/windows), FakeUpdatePage and EdgeExtras (surfaces/web), the
 * shell's BrowserFrame, and Teams' avatar (surfaces/teamscall). Nothing on
 * the screen is course wording. */

import "@/app/corporate-v2/surfaces/teamscall/teamscall.css";
import "./cyber-m4.css";
import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { BrowserFrame } from "@/app/corporate-v2/shell/Workstation";
import { DownloadsButton, EdgeExtras, FakeUpdatePage, type EdgeDownload, type EdgeFlyout } from "@/app/corporate-v2/surfaces/web";
import { WinDesk, TB_ICON, type TaskbarApp } from "@/app/corporate-v2/surfaces/windows/WinDesk";
import { RestartToast, ToastStack, WinToast } from "@/app/corporate-v2/surfaces/windows/Toast";
import { CompanyPortal, type PortalApp, type PortalPage } from "@/app/corporate-v2/surfaces/windows/CompanyPortal";
import { SettingsUpdate } from "@/app/corporate-v2/surfaces/windows/SettingsUpdate";
import type { VpnState } from "@/app/corporate-v2/surfaces/windows/icons";
import { Avatar } from "@/app/corporate-v2/surfaces/teamscall/parts";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import { BRAND, CLOCK, DOWNLOAD, NEWS, NEWS_TAB, POPUP, POPUP_HREF, PORTAL_NOTICE, TEAMS_UPDATE, VPN, firmDomain, firmInitials, laptopDates, shortFirm } from "./laptopData";
import type { Thing } from "./scene";

type Front = "edge" | "portal" | "settings";

/* Today's date as a stable string, for useSyncExternalStore. */
const noSubscribe = () => () => {};
const todayKey = () => new Date().toDateString();
const noToday = () => "";

export type LaptopProps = {
  firmName: string;
  learnerName: string;
  /* Leah's message: her name and her words, from the manifest. */
  chat: { name: string; text: string };
  /* Bring a thing into view, as the coach's list and Next do. `n` changes
   * on every request, so asking for the same thing twice works. */
  show: { thing: Thing; n: number } | null;
  /* The learner clicked one of the six things on the screen. */
  onThing: (t: Thing) => void;
  /* Toasts whose question is answered and left behind: they go away, as
   * a real notification does. The crosses still close them too. */
  gone?: readonly Thing[];
};

export default function Laptop({ firmName, learnerName, chat, show, onThing, gone = [] }: LaptopProps) {
  const [front, setFront] = useState<Front>("edge");
  const [settingsRunning, setSettingsRunning] = useState(false);
  const [portalPage, setPortalPage] = useState<PortalPage>("home");
  const [fly, setFly] = useState<EdgeFlyout>(null);
  const [dl, setDl] = useState<EdgeDownload>(DOWNLOAD);
  const [vpnOpen, setVpnOpen] = useState(false);
  const [vpnState, setVpnState] = useState<VpnState>("connected");
  const [toasts, setToasts] = useState({ chat: true, restart: true });
  const [status, setStatus] = useState<string | null>(null);
  /* Dates come from today's date on the learner's machine. The server has
   * none, so the first render shows none and the client fills them in. */
  const today = useSyncExternalStore(noSubscribe, todayKey, noToday);
  const dates = useMemo(() => (today ? laptopDates(new Date(today)) : { date: "", deadline: "", updateMonth: "" }), [today]);

  /* The coach asks for a thing: put it in front, as a person would find it
   * (state adjusted while rendering, when the request changes). */
  const [asked, setAsked] = useState(show);
  if (show !== asked) {
    setAsked(show);
    if (show) {
      setStatus(null);
      setFly(show.thing === "download" ? "downloads" : null);
      setVpnOpen(show.thing === "vpn");
      if (show.thing === "popup" || show.thing === "download") setFront("edge");
      if (show.thing === "portal") {
        setFront("portal");
        setPortalPage("downloads");
      }
      if (show.thing === "chat") setToasts((t) => ({ ...t, chat: true }));
      if (show.thing === "restart") setToasts((t) => ({ ...t, restart: true }));
    }
  }

  const firm = shortFirm(firmName);
  const initial = (learnerName.trim()[0] ?? "H").toUpperCase();

  const apps: TaskbarApp[] = [
    { id: "explorer", label: "File Explorer", icon: TB_ICON.explorer },
    { id: "edge", label: "Microsoft Edge", icon: TB_ICON.edge, running: true, active: front === "edge", onClick: () => setFront("edge") },
    { id: "outlook", label: "Outlook", icon: TB_ICON.outlook, running: true },
    {
      id: "teams",
      label: "Microsoft Teams",
      icon: TB_ICON.teams,
      running: true,
      badge: 1,
      onClick: () => {
        setToasts((t) => ({ ...t, chat: true }));
        onThing("chat");
      },
    },
    { id: "portal", label: "Company Portal", icon: TB_ICON.companyPortal, running: true, active: front === "portal", onClick: () => setFront("portal") },
    ...(settingsRunning ? [{ id: "settings", label: "Settings", icon: TB_ICON.settings, running: true, active: front === "settings", onClick: () => setFront("settings") }] : []),
  ];

  const openSettings = () => {
    setSettingsRunning(true);
    setFront("settings");
    setFly(null);
    onThing("restart");
  };

  const downloadsButton = (
    <DownloadsButton
      downloads={[dl]}
      open={fly === "downloads"}
      onClick={() => {
        const opening = fly !== "downloads";
        setFly(opening ? "downloads" : null);
        if (opening) onThing("download");
      }}
    />
  );

  let win: ReactNode;
  if (front === "portal") {
    win = (
      <CompanyPortal
        org={{ name: firm, colour: BRAND, logo: <FirmMark letter={firm[0] ?? "M"} /> }}
        userInitials={initial}
        page={portalPage}
        onPage={(p) => {
          setPortalPage(p);
          if (p === "downloads") onThing("portal");
        }}
        apps={portalApps(portalPage === "home" ? 48 : 22)}
        notifications={[PORTAL_NOTICE]}
        device={{ name: `${firmInitials(firmName)}-LT-0417`, checked: "2 hours ago" }}
        onUpdate={() => onThing("portal")}
      />
    );
  } else if (front === "settings") {
    win = (
      <SettingsUpdate
        user={{ name: learnerName, email: `${learnerName.toLowerCase().replace(/[^a-z]/g, "") || "me"}@${firmDomain(firmName)}` }}
        state="restart"
        managed
        updates={
          dates.updateMonth
            ? [
                { name: `${dates.updateMonth} Cumulative Update for Windows 11 Version 25H2 for x64-based Systems (KB5070773)`, status: "Pending restart" },
                { name: `${dates.updateMonth} .NET 8.0.22 Security Update for x64 Client (KB5070418)`, status: "Pending restart" },
              ]
            : []
        }
        onRestartNow={() => onThing("restart")}
      />
    );
  } else {
    win = (
      <div className="cm4-edge">
        <EdgeExtras
          downloads={[dl]}
          drawButtons={false}
          open={fly}
          onOpen={(f) => {
            setFly(f);
            if (f === "downloads") onThing("download");
          }}
          onHover={setStatus}
          onDownloadAction={(_, a) => {
            setDl((d) => ({ ...d, state: a === "cancel" ? "cancelled" : a === "pause" ? "paused" : a === "resume" ? "downloading" : d.state }));
            onThing("download");
          }}
        >
          <BrowserFrame tabs={[NEWS_TAB]} active={NEWS_TAB.id} onTab={() => onThing("popup")} onCloseTab={() => onThing("popup")} initials={initial} status={status} actions={downloadsButton}>
            <FakeUpdatePage site={NEWS} popup={POPUP} buttonHref={POPUP_HREF} onHover={setStatus} onButton={() => onThing("popup")} />
          </BrowserFrame>
        </EdgeExtras>
      </div>
    );
  }

  const chatUp = toasts.chat && !gone.includes("chat");
  const restartUp = toasts.restart && !gone.includes("restart") && !!dates.deadline;
  const shown = (chatUp ? 1 : 0) + (restartUp ? 1 : 0);
  /* The tray's flyout opens over the same corner: the toasts step aside
   * while it is open and come back when it closes. */
  const overlay =
    shown > 0 && !vpnOpen ? (
      <ToastStack>
        {chatUp && (
          <WinToast
            app={{ name: "Microsoft Teams", icon: <AppIcon app="teams" s={16} /> }}
            avatar={<Avatar name={chat.name} s={48} />}
            title={chat.name}
            lines={[chat.text]}
            onOpen={() => onThing("chat")}
            onDismiss={() => setToasts((t) => ({ ...t, chat: false }))}
          />
        )}
        {restartUp && (
          <RestartToast
            deadline={dates.deadline}
            onOpen={openSettings}
            onRestartNow={() => onThing("restart")}
            onPickTime={openSettings}
            onTonight={() => onThing("restart")}
            onDismiss={() => setToasts((t) => ({ ...t, restart: false }))}
          />
        )}
      </ToastStack>
    ) : null;

  return (
    <div className="cm4-laptop" data-aside={show && show.thing !== "chat" && show.thing !== "restart" ? "" : undefined}>
      <WinDesk
        apps={apps}
        time={CLOCK}
        date={dates.date}
        vpn={{ name: `${firm} VPN`, state: vpnState, ...VPN }}
        vpnOpen={vpnOpen}
        onVpn={() => {
          const opening = !vpnOpen;
          setVpnOpen(opening);
          if (opening) onThing("vpn");
        }}
        onVpnAction={(a) => setVpnState(a === "connect" ? "connected" : "disconnected")}
        notifications={shown}
        overlay={overlay}
      >
        {win}
      </WinDesk>
    </div>
  );
}

function portalApps(s: number): PortalApp[] {
  return [
    { id: "teams", name: "Microsoft Teams", publisher: "Microsoft Corporation", version: TEAMS_UPDATE.version, newVersion: TEAMS_UPDATE.newVersion, status: "Update available", required: true, icon: <AppIcon app="teams" s={s} />, featured: true },
    { id: "outlook", name: "Outlook", publisher: "Microsoft Corporation", version: "1.2025.1105.400", status: "Installed", required: true, icon: <AppIcon app="outlook" s={s} /> },
    { id: "edge", name: "Microsoft Edge", publisher: "Microsoft Corporation", version: "142.0.3595.94", status: "Installed", required: true, icon: <AppIcon app="edge" s={s} />, featured: true },
    { id: "pdf", name: "Adobe Acrobat Reader", publisher: "Adobe Inc.", version: "25.001.20844", status: "Available" },
  ];
}

/* The firm's logo as IT uploads it to Company Portal: its initial on a
 * white tile. GUESS: the firm has no real logo. */
function FirmMark({ letter }: { letter: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <rect x="1" y="1" width="18" height="18" rx="3" fill="#fff" />
      <text x="10" y="14.6" textAnchor="middle" fontFamily="Segoe UI, Arial, sans-serif" fontSize="12" fontWeight="700" fill={BRAND}>
        {letter.toUpperCase()}
      </text>
    </svg>
  );
}
