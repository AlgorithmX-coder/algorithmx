"use client";

import { useMemo, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import GuidedTour, { useFirstVisitTour } from "@/app/components/guided-tour/GuidedTour";
import type { SchoolWords } from "../words";
import { classesTour } from "./tours";
import "./school-tour.css";

/**
 * The first-visit tour of a teacher's classes, and the "Show me around"
 * button that replays it.
 *
 * The shared tour (app/components/guided-tour) in the portal's own look
 * (school-tour.css, prefix sxt). It starts by itself only for an adult whose
 * page has no class yet (`autoStart`, decided on the server), the first time
 * they open it on this device, and never again: closing it, skipping it or
 * leaving the page part-way all count as seen. Everyone else uses the
 * "Show me around" button. "Seen" is kept on this
 * device under `school:tour:classes:<tag>`, the tag an opaque hash of the
 * account made on the server, the same way Cyber Pro keeps its own.
 *
 * The tour is put on document.body so it sits above the portal's floating
 * capsule rather than inside the page's own layer.
 */

const disp = Space_Grotesk({ subsets: ["latin"], weight: ["600", "700"], variable: "--sxt-disp", display: "swap" });
const sans = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--sxt-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["600", "700"], variable: "--sxt-mono", display: "swap" });

const NS = "school";
const TOUR = "classes";

const noSubscribe = () => () => {};

export default function SchoolTour({ account, w, autoStart }: { account: string; w: SchoolWords; autoStart: boolean }) {
  /* True once the page is running in the browser, so the server and the
     first paint agree (nothing is open until then). */
  const ready = useSyncExternalStore(noSubscribe, () => true, () => false);
  const tour = useFirstVisitTour(NS, TOUR, account, ready, autoStart);
  const steps = useMemo(() => classesTour(w), [w]);

  return (
    <>
      <button type="button" className="sp-btn sxt-replay" data-kind="ghost" onClick={tour.replay}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="6" cy="19" r="2.2" />
          <circle cx="18" cy="5" r="2.2" />
          <path d="M8.2 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.8" />
        </svg>
        Show me around
      </button>
      {ready && tour.open &&
        createPortal(
          <div className={`${disp.variable} ${sans.variable} ${mono.variable}`}>
            <GuidedTour steps={steps} label={`A quick tour of your ${w.groups}`} onClose={tour.close} skin="sxt" />
          </div>,
          document.body,
        )}
    </>
  );
}
