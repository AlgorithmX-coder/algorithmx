"use client";

/* The iPhone's Home Screen, so the learner can move between apps as they
 * would for real. Same wallpaper as the Lock Screen (phone.css .iph-wall),
 * the publishers' own icons, four to a row as iOS lays them out, the
 * Search pill and the Dock. Proportions from Apple's iPhone User Guide
 * ("Open apps on iPhone") scaled to the 250px phone. First built for Cyber
 * Awareness Module 6; the apps on it come in as props. */

import { APP_NAMES, AppIcon, Glyph } from "./icons";
import type { PhoneAppId } from "./logic";

const GRID: PhoneAppId[] = ["outlook", "teams", "authenticator", "whatsapp"];
const DOCK: PhoneAppId[] = ["phone", "safari", "messages"];

export function HomeScreen({
  apps = GRID,
  dock = DOCK,
  badges = {},
  onOpen,
}: {
  /** The apps on the first page, in order. */
  apps?: PhoneAppId[];
  /** The apps in the Dock (no labels, as iOS draws it). */
  dock?: PhoneAppId[];
  /** Red badge counts. */
  badges?: Partial<Record<PhoneAppId, number>>;
  onOpen: (app: PhoneAppId) => void;
}) {
  const icon = (app: PhoneAppId, label: boolean) => (
    <button key={app} type="button" className="iph-hs-app" aria-label={APP_NAMES[app]} onClick={() => onOpen(app)}>
      <span className="iph-hs-icon">
        <AppIcon app={app} s={38} />
        {!!badges[app] && <span className="iph-hs-badge">{badges[app]}</span>}
      </span>
      {label && <span className="iph-hs-label">{APP_NAMES[app]}</span>}
    </button>
  );
  return (
    <div className="iph-hs">
      <div className="iph-wall" />
      <div className="iph-hs-grid">{apps.map((a) => icon(a, true))}</div>
      <div className="iph-hs-search" aria-hidden="true">
        <Glyph.search s={9} />
        Search
      </div>
      <div className="iph-hs-dock">{dock.map((a) => icon(a, false))}</div>
    </div>
  );
}
