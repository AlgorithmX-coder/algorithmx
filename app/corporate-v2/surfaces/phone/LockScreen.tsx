"use client";

/* The iOS 26 Lock Screen: wallpaper, padlock, date over the big clock,
 * notifications rolling in from the bottom and stacked by app, the torch
 * and camera buttons, and Notification Centre (older notifications under
 * their own heading when you swipe up). Wording and behaviour from Apple's
 * iPhone User Guide, "View and respond to notifications on iPhone": groups
 * stack with the most recent on top, tap a group to expand it, Show Less
 * to close it, tap a notification to open its app. UK English as a UK
 * iPhone shows it ("Notification Centre", "Friday 4 December"). */

import { useState } from "react";
import { APP_NAMES, AppIcon, Glyph } from "./icons";
import { groupNotifications, moreLabel, type NotificationGroup, type PhoneNotification } from "./logic";

export function NotificationCard({ n, onOpen, more, className }: { n: PhoneNotification; onOpen?: (id: string) => void; more?: string; className?: string }) {
  return (
    <button type="button" className={`iph-note ${className ?? ""}`} onClick={() => onOpen?.(n.id)}>
      <AppIcon app={n.app} s={27} />
      <span className="iph-note-main">
        {n.label && <span className="iph-note-label">{n.label}</span>}
        <span className="iph-note-l1">
          <b>{n.title ?? APP_NAMES[n.app]}</b>
          <span className="iph-note-when">{n.when}</span>
        </span>
        {n.body && <span className="iph-note-body">{n.body}</span>}
        {more && <span className="iph-note-more">{more}</span>}
      </span>
    </button>
  );
}

function Group({ g, open, onToggle, onOpen }: { g: NotificationGroup; open: boolean; onToggle: () => void; onOpen?: (id: string) => void }) {
  const top = g.items[0];
  if (g.items.length === 1) return <NotificationCard key={top.id} n={top} onOpen={onOpen} className="iph-arrive" />;
  if (open) {
    return (
      <div className="iph-group-open">
        <div className="iph-group-head">
          <b>{APP_NAMES[g.app]}</b>
          <button type="button" className="iph-lglass iph-lpill" onClick={onToggle}>
            Show Less
          </button>
          <span className="iph-lglass iph-lx" aria-hidden="true">
            <Glyph.xmark s={8} />
          </span>
        </div>
        {g.items.map((n) => (
          <NotificationCard key={n.id} n={n} onOpen={onOpen} />
        ))}
      </div>
    );
  }
  const plates = Math.min(2, g.items.length - 1);
  return (
    <div className="iph-stack" data-plates={plates} onClick={onToggle}>
      {/* the top card is keyed by its id, so a new arrival rolls in */}
      <NotificationCard key={top.id} n={top} more={moreLabel(g.items.length)} className="iph-arrive" />
      {plates >= 1 && <span className="iph-plate iph-plate1" />}
      {plates >= 2 && <span className="iph-plate iph-plate2" />}
    </div>
  );
}

export function LockScreen({
  date,
  time,
  notifications,
  older = [],
  view = "lock",
  onOpen,
  asleep = false,
  wallpaper,
}: {
  /** "Friday 4 December". */
  date: string;
  /** The big clock, "02:14". */
  time: string;
  /** Newest first. Shown at the foot of the Lock Screen. */
  notifications: PhoneNotification[];
  /** Newest first. Shown under "Notification Centre" when view = "centre". */
  older?: PhoneNotification[];
  view?: "lock" | "centre";
  /** Called with a notification's id when it is tapped. */
  onOpen?: (id: string) => void;
  /** The screen is off. Turn it false to light the screen up. */
  asleep?: boolean;
  /** A CSS background for the wallpaper. Defaults to a blue iOS-style one. */
  wallpaper?: string;
}) {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setOpenGroups((o) => ({ ...o, [k]: !o[k] }));
  const recent = groupNotifications(notifications);
  const old = groupNotifications(older);
  const centre = view === "centre";

  return (
    <div className="iph-lock" data-view={view}>
      <div className="iph-wall" style={wallpaper ? { background: wallpaper } : undefined} />
      <span className="iph-padlock">
        <Glyph.lock s={11} />
      </span>
      <div className="iph-lock-head">
        <div className="iph-date">{date}</div>
        <div className="iph-bigtime">{time}</div>
      </div>
      <div className="iph-notes">
        <div className="iph-notes-inner">
          {recent.map((g) => (
            <Group key={g.key} g={g} open={!!openGroups[g.key]} onToggle={() => toggle(g.key)} onOpen={onOpen} />
          ))}
          {centre && old.length > 0 && (
            <>
              <div className="iph-nc-head">
                <b>Notification Centre</b>
                <span className="iph-lglass iph-lx" aria-hidden="true">
                  <Glyph.xmark s={8} />
                </span>
              </div>
              {old.map((g) => (
                <Group key={`o-${g.key}`} g={g} open={!!openGroups[`o-${g.key}`]} onToggle={() => toggle(`o-${g.key}`)} onOpen={onOpen} />
              ))}
            </>
          )}
        </div>
      </div>
      <span className="iph-lglass iph-lockbtn iph-lockbtn-l" aria-hidden="true">
        <Glyph.flashlight s={13} />
      </span>
      <span className="iph-lglass iph-lockbtn iph-lockbtn-r" aria-hidden="true">
        <Glyph.camera s={15} />
      </span>
      <div className="iph-sleep" data-asleep={asleep} />
    </div>
  );
}
