"use client";

/* Small pieces the Teams call surfaces share: Teams' initials avatar, the
 * trust indicator badges, and a caller's camera picture. */

import type { ReactNode } from "react";
import CallArt from "@/app/cyber-awareness/scenes/CallArt";
import { initials } from "@/app/corporate-v2/inbox/data";
import { avatarColour } from "@/app/corporate-v2/inbox/Outlook";

/** Teams' trust indicators (Microsoft Learn, "Representation of users
 * outside of your organization"): External for someone from another or an
 * unmanaged account, Unverified for anyone who joined without signing in
 * (anonymous people and bots), Guest for an Entra guest. Colleagues have
 * none. */
export type Trust = "external" | "unverified" | "guest";

export function Avatar({ name, s, square }: { name: string; s: number; square?: boolean }) {
  return (
    <span
      className="tmc-av"
      data-square={!!square}
      style={{ width: s, height: s, background: avatarColour(name), fontSize: Math.round(s * 0.36) }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}

/** The person-with-a-mark glyph from Microsoft's trust indicator images. */
function TrustGlyph({ trust, s, ink, cut }: { trust: Trust; s: number; ink: string; cut: string }) {
  return (
    <svg width={s} height={s} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="6" cy="3.6" r="2.6" fill={ink} />
      <path d="M1.2 12.2c0-2.6 2.2-4.4 4.8-4.4 1 0 1.9.2 2.6.7L6.8 14.2H3c-1 0-1.8-.8-1.8-2z" fill={ink} />
      {trust === "guest" ? (
        <rect x="7.4" y="6.6" width="7.4" height="8.4" rx="1.8" fill={ink} stroke={cut} strokeWidth="1.2" />
      ) : (
        <circle cx="11" cy="10.6" r="4.6" fill={ink} stroke={cut} strokeWidth="1.2" />
      )}
      {trust === "external" && <path d="M11 8v3.2M11 13.1v.1" stroke={cut} strokeWidth="1.4" strokeLinecap="round" />}
      {trust === "unverified" && (
        <path d="M9.6 9.3a1.45 1.45 0 1 1 2.1 1.3c-.5.3-.7.6-.7 1.1M11 13.2v.1" fill="none" stroke={cut} strokeWidth="1.3" strokeLinecap="round" />
      )}
      {trust === "guest" && <path d="M9.6 10.4h2.8" stroke={cut} strokeWidth="1.2" strokeLinecap="round" />}
    </svg>
  );
}

const TRUST_WORD: Record<Trust, string> = { external: "External", unverified: "Unverified", guest: "Guest" };
const TRUST_TIP: Record<Trust, string> = {
  external: "This person isn't using Teams with an org-managed account.",
  unverified: "This person doesn't have a Teams account. We can't verify their identity.",
  guest: "This person has been added as a guest in your organisation.",
};

export function TrustBadge({ trust, small, iconOnly, dark }: { trust: Trust; small?: boolean; iconOnly?: boolean; dark?: boolean }) {
  if (iconOnly) {
    return (
      <span className="tmc-trust-ico" title={TRUST_TIP[trust]}>
        <TrustGlyph trust={trust} s={small ? 14 : 16} ink={dark ? "#ffffff" : "#424242"} cut={dark ? "#3d3d3d" : "#ffffff"} />
      </span>
    );
  }
  const bg = trust === "unverified" ? "#242424" : trust === "external" ? "#707070" : "#e6e6e6";
  const ink = trust === "guest" ? "#424242" : "#ffffff";
  return (
    <span className="tmc-trust" data-small={!!small} data-dark={!!dark} style={{ background: bg, color: ink }} title={TRUST_TIP[trust]}>
      <TrustGlyph trust={trust} s={small ? 12 : 14} ink={ink} cut={bg} />
      {TRUST_WORD[trust]}
    </span>
  );
}

/** What a caller's camera shows: the course's own drawn caller picture
 * (app/cyber-awareness/scenes/CallArt.tsx), used as it is. CallArt draws a
 * "You" preview in its corner for the phone; Teams shows your own preview
 * as a separate tile, so it is drawn here without one (`noSelf`). */
export function CameraArt({ name, label }: { name: string; label?: string }): ReactNode {
  return (
    <span className="tmc-art">
      <CallArt kind="video" name={name} noSelf label={label ?? `${name}'s camera`} />
    </span>
  );
}
