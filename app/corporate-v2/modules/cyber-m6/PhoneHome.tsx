"use client";

/* The iPhone's Home Screen, only so the learner can move between Messages
 * and Phone as they would for real. Same wallpaper as the approved Lock
 * Screen (phone.css .iph-wall), the publishers' own icons from the phone
 * surfaces, four to a row as iOS lays them out, the Search pill and the
 * Dock. Proportions from Apple's iPhone User Guide ("Open apps on iPhone")
 * scaled to the 250px phone. No surface in app/corporate-v2/surfaces has a
 * Home Screen yet: if another module needs one, move this there. */

import { APP_NAMES, AppIcon, Glyph } from "@/app/corporate-v2/surfaces/phone";
import type { PhoneAppId } from "@/app/corporate-v2/surfaces/phone";

const GRID: PhoneAppId[] = ["outlook", "teams", "authenticator", "whatsapp"];
const DOCK: PhoneAppId[] = ["phone", "safari", "messages"];

export function PhoneHome({ badges = {}, onOpen }: { badges?: Partial<Record<PhoneAppId, number>>; onOpen: (app: PhoneAppId) => void }) {
  const icon = (app: PhoneAppId, label: boolean) => (
    <button key={app} type="button" className="pm6-hs-app" aria-label={APP_NAMES[app]} onClick={() => onOpen(app)}>
      <span className="pm6-hs-icon">
        <AppIcon app={app} s={38} />
        {!!badges[app] && <span className="pm6-hs-badge">{badges[app]}</span>}
      </span>
      {label && <span className="pm6-hs-label">{APP_NAMES[app]}</span>}
    </button>
  );
  return (
    <div className="pm6-hs">
      <div className="iph-wall" />
      <div className="pm6-hs-grid">{GRID.map((a) => icon(a, true))}</div>
      <div className="pm6-hs-search" aria-hidden="true">
        <Glyph.search s={9} />
        Search
      </div>
      <div className="pm6-hs-dock">{DOCK.map((a) => icon(a, false))}</div>
    </div>
  );
}
