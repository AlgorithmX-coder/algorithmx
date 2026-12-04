"use client";

/* Intune Company Portal for Windows: the firm's own software app, where IT
 * puts the apps staff may install and the updates for them. Built from
 * Microsoft's own screenshots on Learn ("Install work apps from Intune
 * Company Portal app for Windows": windows-companyportal-02.png and -03.png):
 * a header in the organisation's brand colour with its logo and name, the
 * Search apps box and the account picture; the icon rail (Home, Apps,
 * Downloads & updates, Devices, Help & support, Settings); the Home page
 * (notifications, Recently published apps, Your devices, Featured Apps) and
 * the Downloads & updates page with its two tables. */

import "./windows.css";
import type { CSSProperties, ReactNode } from "react";
import { Caption } from "@/app/corporate-v2/inbox/icons";
import { Fx, GenericAppIcon } from "./icons";

export type PortalStatus = "Installed" | "Available" | "Installing" | "Update available" | "Install failed";

export type PortalApp = {
  id: string;
  name: string;
  publisher: string;
  version: string;
  status: PortalStatus;
  /** The version an update brings, when status is "Update available". */
  newVersion?: string;
  required?: boolean;
  icon?: ReactNode;
  /** 0 to 100 while installing. */
  progress?: number;
  featured?: boolean;
};

export type PortalPage = "home" | "downloads";

export function CompanyPortal({
  org,
  userInitials,
  page,
  onPage,
  apps,
  notifications = [],
  device,
  onUpdate,
}: {
  /** The organisation's name, brand colour and logo, as IT sets them. */
  org: { name: string; colour: string; logo?: ReactNode };
  userInitials?: string;
  page: PortalPage;
  onPage?: (p: PortalPage) => void;
  apps: PortalApp[];
  notifications?: string[];
  device: { name: string; checked: string };
  onUpdate?: (id: string) => void;
}) {
  const queue = apps.filter((a) => a.status === "Installing" || a.status === "Update available");
  const installed = apps.filter((a) => a.status === "Installed" || a.status === "Update available");
  const style = { "--wxp-brand": org.colour } as CSSProperties;
  const rail = (p: PortalPage | null, icon: string, label: string) => (
    <button type="button" className="wxp-rail-btn" data-active={p === page} title={label} aria-label={label} onClick={() => p && onPage?.(p)}>
      <Fx n={icon} s={16} />
    </button>
  );
  return (
    <div className="wxp" style={style}>
      <header className="wxp-head">
        {page !== "home" && (
          <button type="button" className="wxp-back" aria-label="Back" onClick={() => onPage?.("home")}>
            <Fx n="arrow_left_20_regular" s={14} />
          </button>
        )}
        <span className="wxp-appname">Company Portal</span>
        <span className="wxp-org">
          <span className="wxp-org-logo">{org.logo}</span>
          {org.name.toUpperCase()}
        </span>
        <span className="wxp-search" aria-hidden="true">
          Search apps
        </span>
        <span className="wxp-me" aria-hidden="true">
          {userInitials ?? <Fx n="person_20_regular" s={16} />}
        </span>
        <span className="wxp-caps" aria-hidden="true">
          <span>
            <Caption.min />
          </span>
          <span>
            <Caption.restore />
          </span>
          <span data-cap="close">
            <Caption.close />
          </span>
        </span>
      </header>
      <div className="wxp-body">
        <nav className="wxp-rail" aria-label="Company Portal">
          {rail(null, "navigation_20_regular", "Menu")}
          {rail("home", "home_20_regular", "Home")}
          {rail(null, "apps_20_regular", "Apps")}
          {rail("downloads", "arrow_download_20_regular", "Downloads & updates")}
          {rail(null, "laptop_20_regular", "Devices")}
          {rail(null, "question_circle_20_regular", "Help & support")}
          <span className="wxp-rail-fill" />
          {rail(null, "settings_20_regular", "Settings")}
        </nav>
        <main className="wxp-page">
          {page === "home" ? (
            <Home apps={apps} notifications={notifications} device={device} onPage={onPage} onUpdate={onUpdate} />
          ) : (
            <Downloads queue={queue} installed={installed} onUpdate={onUpdate} />
          )}
        </main>
      </div>
    </div>
  );
}

function AppMark({ a, s }: { a: PortalApp; s: number }) {
  return <span className="wxp-mark">{a.icon ?? <GenericAppIcon s={s} />}</span>;
}

function Home({
  apps,
  notifications,
  device,
  onPage,
  onUpdate,
}: {
  apps: PortalApp[];
  notifications: string[];
  device: { name: string; checked: string };
  onPage?: (p: PortalPage) => void;
  onUpdate?: (id: string) => void;
}) {
  const recent = apps.slice(0, 4);
  const featured = apps.filter((a) => a.featured).slice(0, 2);
  return (
    <div className="wxp-home">
      <div className="wxp-home-top">
        <h1>Home</h1>
        <span className="wxp-notif-link">
          <Fx n="alert_20_regular" s={18} />
          Notifications
        </span>
      </div>
      {notifications.length > 0 && (
        <div className="wxp-notifs">
          {notifications.map((n) => (
            <button type="button" key={n} className="wxp-notif" onClick={() => onPage?.("downloads")}>
              <Fx n="clock_20_regular" s={16} />
              {n}
            </button>
          ))}
        </div>
      )}
      <div className="wxp-cols">
        <section className="wxp-recent">
          <div className="wxp-sec-head">
            <h2>Recently published apps</h2>
            <span className="wxp-link">See all</span>
          </div>
          <div className="wxp-cards">
            {recent.map((a) => (
              <button type="button" key={a.id} className="wxp-card" onClick={() => a.status === "Update available" && onUpdate?.(a.id)}>
                <AppMark a={a} s={48} />
                <b>{a.name}</b>
                <small>{a.status === "Installed" || a.status === "Available" ? a.publisher : a.status === "Installing" ? "Installing..." : a.status}</small>
              </button>
            ))}
          </div>
        </section>
        <section className="wxp-devices">
          <h2>Your devices</h2>
          <div className="wxp-device">
            <span className="wxp-this">THIS DEVICE</span>
            <b>{device.name}</b>
            <small>Checked {device.checked}</small>
            <span className="wxp-ok">
              <Fx n="checkmark_circle_20_regular" s={16} />
              Can access company resources
            </span>
          </div>
        </section>
      </div>
      {featured.length > 0 && (
        <section className="wxp-featured">
          <div className="wxp-featured-text">
            <b>Featured Apps</b>
            <span>Get started with these featured apps and make your work PC shine</span>
            <span className="wxp-btn">See all</span>
          </div>
          <div className="wxp-featured-cards">
            {featured.map((a) => (
              <span key={a.id} className="wxp-card wxp-card-static">
                <AppMark a={a} s={48} />
                <b>{a.name}</b>
                <small>{a.status === "Installing" ? "Installing..." : a.status}</small>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Downloads({ queue, installed, onUpdate }: { queue: PortalApp[]; installed: PortalApp[]; onUpdate?: (id: string) => void }) {
  return (
    <div className="wxp-dl">
      <h1>
        Downloads &amp; updates <small>({queue.length + installed.length} results)</small>
      </h1>
      <h2>In the download queue ({queue.length})</h2>
      <div className="wxp-table" data-cols="queue">
        <div className="wxp-tr wxp-th">
          <span />
          <span>Name</span>
          <span>Status</span>
          <span />
        </div>
        {queue.map((a) => (
          <div className="wxp-tr" key={a.id}>
            <AppMark a={a} s={22} />
            <span>{a.name}</span>
            <span>{a.status === "Installing" ? "Installing..." : `Update available${a.newVersion ? ` (${a.newVersion})` : ""}`}</span>
            <span className="wxp-prog">
              {a.status === "Installing" ? (
                <>
                  <i>{a.progress ?? 0}%</i>
                  <span className="wxp-bar">
                    <span style={{ width: `${a.progress ?? 0}%` }} />
                  </span>
                </>
              ) : (
                <button type="button" className="wx-btn" data-primary="true" onClick={() => onUpdate?.(a.id)}>
                  Update
                </button>
              )}
            </span>
          </div>
        ))}
      </div>
      <h2>Installed apps ({installed.length})</h2>
      <div className="wxp-table" data-cols="installed">
        <div className="wxp-tr wxp-th">
          <span />
          <span>Name</span>
          <span>Version</span>
          <span>Required by your organisation</span>
          <span>Publisher</span>
          <span>Status</span>
          <span />
        </div>
        {installed.map((a) => (
          <div className="wxp-tr" key={a.id}>
            <AppMark a={a} s={22} />
            <span>{a.name}</span>
            <span>{a.version}</span>
            <span>{a.required ? "Yes" : "No"}</span>
            <span>{a.publisher}</span>
            <span>Installed</span>
            <span className="wxp-more">
              <Fx n="more_horizontal_20_regular" s={16} />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
