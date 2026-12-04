"use client";

/* Windows 11 notifications. The toast is built from Microsoft's own images
 * on Learn ("App notification UX guidance", shell-1x.png, and "Enforce
 * compliance deadlines", 9091858-11-initial-toast.png): acrylic card,
 * radius 8, app icon and name on the first line with More (...) and Close,
 * a bold title, grey body lines, and up to three equal buttons, some with
 * an icon above the label. Windows Update's restart toast and its
 * centre-screen restart dialog are presets with Microsoft's own wording. */

import "./windows.css";
import type { ReactNode } from "react";
import { Fx } from "./icons";

export type ToastButton = { label: string; icon?: string; primary?: boolean; onClick?: () => void };

export type ToastProps = {
  app: { name: string; icon: ReactNode };
  title?: string;
  lines?: ReactNode[];
  /** A small picture at the left of the text, as Teams and Outlook send. */
  avatar?: ReactNode;
  buttons?: ToastButton[];
  onDismiss?: () => void;
  /** A click on the body of the toast. */
  onOpen?: () => void;
};

export function WinToast({ app, title, lines = [], avatar, buttons = [], onDismiss, onOpen }: ToastProps) {
  const withIcons = buttons.some((b) => b.icon);
  return (
    <div className="wx-toast" role="status">
      <div className="wx-toast-head">
        <span className="wx-toast-app">{app.icon}</span>
        <span className="wx-toast-name">{app.name}</span>
        <span className="wx-ib" aria-hidden="true">
          <Fx n="more_horizontal_20_regular" s={16} />
        </span>
        <button type="button" className="wx-ib" aria-label="Dismiss" onClick={onDismiss}>
          <Fx n="dismiss_16_regular" s={14} />
        </button>
      </div>
      <button type="button" className="wx-toast-body" data-avatar={!!avatar} onClick={onOpen} tabIndex={onOpen ? 0 : -1}>
        {avatar && <span className="wx-toast-av">{avatar}</span>}
        <span className="wx-toast-text">
          {title && <b>{title}</b>}
          {lines.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </span>
      </button>
      {buttons.length > 0 && (
        <div className="wx-toast-btns" data-icons={withIcons}>
          {buttons.map((b) => (
            <button type="button" key={b.label} className="wx-tbtn" data-primary={!!b.primary} onClick={b.onClick}>
              {b.icon && <Fx n={b.icon} s={20} />}
              {b.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The column of toasts above the clock, newest at the bottom. */
export function ToastStack({ children }: { children: ReactNode }) {
  return <div className="wx-toasts">{children}</div>;
}

const UPDATE_APP = { name: "Windows Update", icon: <Fx n="arrow_sync_20_regular" s={16} /> };

/** Windows Update's toast while a restart is pending (Windows 11 23H2 and
 * later). Pass `lines` to replace Microsoft's body text, for example with
 * the reminder a course needs; the title and buttons stay Microsoft's. */
export function RestartToast({
  deadline,
  title = "Your organisation requires a restart",
  lines,
  onRestartNow,
  onPickTime,
  onTonight,
  onDismiss,
  onOpen,
}: {
  /** As Windows writes it in the user's region, for example "18/12/2026". */
  deadline: string;
  title?: string;
  lines?: ReactNode[];
  onRestartNow?: () => void;
  onPickTime?: () => void;
  onTonight?: () => void;
  onDismiss?: () => void;
  /** A click on the toast's body (Windows opens Settings > Windows Update). */
  onOpen?: () => void;
}) {
  return (
    <WinToast
      app={UPDATE_APP}
      title={title}
      lines={lines ?? [`Important updates need to be installed by ${deadline}. We'll restart outside of your active hours, or you can schedule the restart.`]}
      buttons={[
        { label: "Restart now", icon: "power_20_regular", onClick: onRestartNow },
        { label: "Pick a time", icon: "calendar_clock_20_regular", onClick: onPickTime },
        { label: "Restart tonight", icon: "arrow_clockwise_20_regular", onClick: onTonight },
      ]}
      onDismiss={onDismiss}
      onOpen={onOpen}
    />
  );
}

/** The centre-screen Windows Update dialog that follows the toast as the
 * deadline gets near. Microsoft's own three versions are the presets. */
export function RestartDialog({
  kind,
  time,
  date,
  onRestartNow,
  onReschedule,
  onOk,
}: {
  /** "soon": "It's almost time to restart"; "required": "Your organization
   * requires your device to restart". */
  kind: "soon" | "required";
  /** For example "18:21". */
  time: string;
  date?: string;
  onRestartNow?: () => void;
  onReschedule?: () => void;
  onOk?: () => void;
}) {
  return (
    <div className="wx-dlg-veil">
      <div className="wx-dlg" role="alertdialog" aria-label="Windows Update">
        <div className="wx-dlg-main">
          {kind === "soon" ? (
            <>
              <h2>It&apos;s almost time to restart</h2>
              <p>Leave your device on and plugged in. We&apos;ll restart and install this important update at {time}.</p>
              <p>Or, restart now to keep your device compliant.</p>
            </>
          ) : (
            <>
              <h2>Your organisation requires your device to restart</h2>
              <p>
                Your organisation requires this pending update to be installed by {time}
                {date ? `, ${date}` : ""}. Your device will be restarted to install this update. Or, restart now to keep your device compliant.
              </p>
            </>
          )}
        </div>
        <div className="wx-dlg-foot">
          <button type="button" className="wx-btn" onClick={onRestartNow}>
            Restart now
          </button>
          {kind === "soon" && (
            <button type="button" className="wx-btn" data-primary="true" onClick={onReschedule}>
              Reschedule
            </button>
          )}
          <button type="button" className="wx-btn" data-primary={kind === "required"} onClick={onOk}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
