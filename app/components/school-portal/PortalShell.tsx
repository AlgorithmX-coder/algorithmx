import type { ReactNode } from "react";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { SchoolLockup } from "@/app/components/school-house/SchoolHouse";
import "./school-portal.css";

/**
 * The teacher's portal, in the landing page's house.
 *
 * Every page behind the school sign-in stands in the same room /schools
 * does: its floating glass capsule with the Cyber School lockup, its grid
 * and colour pools, its cards. No streams and no canvases: these are pages a
 * teacher keeps open through a lesson.
 *
 * Only the room is drawn here: the capsule with the lockup on the left and
 * the page's own menu beside it, and the ground. Every page brings its own
 * words, forms and actions, so the behaviour stays where it was.
 *
 * Styles are one scoped sheet (school-portal.css, prefix sp-, root .sp).
 * Printing drops the room, so the pages that print (cards, report, pack) put
 * only their own sheet on paper.
 */

const disp = Space_Grotesk({ subsets: ["latin"], weight: ["600", "700"], variable: "--sp-disp", display: "swap" });
const sans = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--sp-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-jetbrains", display: "swap" });

export const SP_BACK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M19 12H5 M11 6l-6 6 6 6" />
  </svg>
);
export const SP_GO = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14 M13 6l6 6-6 6" />
  </svg>
);

/** The landing's corner marks, for a panel that is an instrument. */
export const SP_CORNERS = (
  <>
    <i className="sp-corner tl" aria-hidden="true" /><i className="sp-corner tr" aria-hidden="true" /><i className="sp-corner bl" aria-hidden="true" /><i className="sp-corner br" aria-hidden="true" />
  </>
);

export default function PortalShell({
  nav,
  navLabel = "Elsewhere",
  wide = false,
  children,
}: {
  /** The page's own links, and Sign out. Links in a sp-track, quiet ones sp-out. */
  nav: ReactNode;
  navLabel?: string;
  /** A working surface that wants the whole screen (the teacher packs). */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`sp ${disp.variable} ${sans.variable} ${mono.variable}`}>
      <div className="sp-ground" aria-hidden="true">
        <span className="pool c" />
        <span className="pool v" />
        <span className="pool g" />
        <span className="grid" />
      </div>

      <header className="sp-top">
        <div className="sp-capsule">
          <SchoolLockup />
          <nav className="sp-nav" aria-label={navLabel}>
            {nav}
          </nav>
        </div>
      </header>

      <main className="sp-main" data-wide={wide ? "" : undefined}>{children}</main>
    </div>
  );
}
