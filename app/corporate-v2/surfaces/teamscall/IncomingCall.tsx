"use client";

/* Microsoft Teams' incoming call notification, bottom right over Windows.
 * Microsoft's support article ("Answer a call in Microsoft Teams") still
 * shows the classic Teams image, and no current Microsoft image of the new
 * Teams (2024 onwards) notification could be found. So this is drawn as a
 * neutral Windows 11 notification surface (light #f9f9f9, dark #2c2c2c):
 * the Teams mark and app name, the caller's avatar and name, Teams' trust
 * indicator for someone outside the organisation (Microsoft Learn,
 * "Representation of users outside of your organization": indicators show
 * in calls and notifications), and three round buttons: Accept with video,
 * Accept with audio, Decline in red. */

import "./teamscall.css";
import type { ReactNode } from "react";
import { AppIcon } from "@/app/corporate-v2/inbox/icons";
import { Fx } from "@/app/corporate-v2/surfaces/windows/icons";
import { Avatar, TrustBadge, type Trust } from "./parts";

export function IncomingCall({
  caller,
  photo,
  trust,
  kind = "video",
  theme = "light",
  onVideo,
  onAudio,
  onDecline,
}: {
  caller: string;
  /** The caller's profile photo, if they have one; initials otherwise. */
  photo?: ReactNode;
  trust?: Trust;
  /** Whether the caller is ringing with video or audio only. */
  kind?: "video" | "audio";
  /** Follows the Windows colour mode. */
  theme?: "light" | "dark";
  onVideo?: () => void;
  onAudio?: () => void;
  onDecline?: () => void;
}) {
  const dark = theme === "dark";
  return (
    <div className="tmi" data-theme={theme} role="dialog" aria-label={`${caller} is calling you`}>
      <div className="tmi-head">
        <AppIcon app="teams" s={16} />
        <span className="tmi-app">Microsoft Teams</span>
        <button type="button" className="tmi-x" aria-label="Dismiss" title="Dismiss" onClick={onDecline}>
          <Fx n="dismiss_16_regular" s={14} />
        </button>
      </div>
      <div className="tmi-body">
        <span className="tmi-pic">{photo ?? <Avatar name={caller} s={56} />}</span>
        <span className="tmi-text">
          <span className="tmi-name">
            <b>{caller}</b>
            {trust && <TrustBadge trust={trust} small dark={dark} />}
          </span>
          <span className="tmi-sub">{kind === "video" ? "Incoming video call" : "Incoming audio call"}</span>
        </span>
      </div>
      <div className="tmi-btns">
        <button type="button" className="tmi-btn" title="Accept with video" aria-label="Accept with video" onClick={onVideo}>
          <Fx n="video_24_filled" s={20} />
        </button>
        <button type="button" className="tmi-btn" title="Accept with audio" aria-label="Accept with audio" onClick={onAudio}>
          <Fx n="call_24_filled" s={20} />
        </button>
        <button type="button" className="tmi-btn" data-decline="true" title="Decline" aria-label="Decline" onClick={onDecline}>
          <Fx n="call_end_24_filled" s={20} />
        </button>
      </div>
    </div>
  );
}
