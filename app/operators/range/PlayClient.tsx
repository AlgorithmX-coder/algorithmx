"use client";

/* PlayClient — the client entry for a real, persisted module.
 *
 * The ModuleDef carries a React component (the Act surface) and so can't cross
 * the server/client boundary as a prop; the server route passes only the module
 * number and this resolves the def from the built-modules registry. Module 1
 * opens on the course orientation (the whole 20-module plan up front); every
 * module then runs the persisted LiveEngagement.
 *
 * Save and resume: the module's place is saved to the learner's account (the
 * shared ResumePoint, course "ops", unit = module number). A module that was
 * started and not finished opens on the resume screen first: "Carry on where
 * you left off" puts the learner back on the exact screen with everything they
 * had done; "Start this module again" wipes the save and starts fresh. A module
 * never started, or already finished, opens straight away. */

import { useState } from "react";
import Link from "next/link";
import { builtModule } from "./modules";
import CourseIntro from "./CourseIntro";
import LiveEngagement from "./LiveEngagement";
import ResumeScreen from "./ResumeScreen";
import { KeepProvider, KeepStore } from "./keep";
import { C, DISP, MONO, SANS, worldOf } from "./Engagement";
import { PHASE_LABEL, legacySnapshot, readSnapshot, shapeOf } from "./opsResume";
import { useResumePoint } from "@/app/lib/useResumePoint";
import { dropOpsResume } from "@/app/lib/opsPortfolio.actions";

export default function PlayClient({
  module: moduleNo,
  legacy,
  tourAccount,
}: {
  module: number;
  /** An opaque tag for the signed-in account (made on the server), so the
   *  first-visit tour of the module screen is remembered on this device. */
  tourAccount?: string | null;
  /** The old per-learner save (OpsResume: the beat only), read by the server
   *  route. Used once, when the account has no ResumePoint for this module. */
  legacy?: { beat: string; callsign: string | null } | null;
}) {
  const def = builtModule(moduleNo);
  // The stored form (see opsResume.ts); readSnapshot checks it before use.
  const rp = useResumePoint<unknown>("ops", String(moduleNo), {
    enabled: !!def,
    legacy: () => (legacy ? legacySnapshot(legacy.beat, legacy.callsign) : null),
    dropLegacy: () => {
      if (legacy) void dropOpsResume(moduleNo).catch(() => undefined);
    },
  });
  // null until the learner decides on the resume screen (or there is none).
  const [choice, setChoice] = useState<"carry" | "fresh" | null>(null);
  const [oriented, setOriented] = useState(false);
  // The kept values the module plays from: the save's on "Carry on", an empty
  // store otherwise. A new store on each choice, so "Start again" is clean.
  const [blank] = useState(() => new KeepStore());
  const [chosen, setChosen] = useState<KeepStore | null>(null);
  const store = chosen ?? blank;

  if (!def) {
    return (
      <div style={{ minHeight: "100vh", background: C.carbon, color: C.ink, fontFamily: SANS, display: "grid", placeItems: "center", padding: 24 }}>
        <div style={{ maxWidth: 420, textAlign: "center" }}>
          <div style={{ fontFamily: MONO, fontSize: 12, letterSpacing: ".28em", textTransform: "uppercase", color: C.indigo, fontWeight: 600 }}>Redoubt</div>
          <h1 style={{ fontFamily: DISP, fontSize: 26, fontWeight: 700, margin: "12px 0 10px" }}>This module is still being built.</h1>
          <p style={{ color: C.soft, fontSize: 14.5, lineHeight: 1.6 }}>
            Module {String(moduleNo).padStart(2, "0")} isn&rsquo;t open yet. New modules are added as they&rsquo;re cleared for the range.
          </p>
          <Link href="/operators/play/1" style={{ display: "inline-block", marginTop: 18, fontFamily: MONO, fontSize: 13, color: C.indigo2, textDecoration: "underline", textUnderlineOffset: 3 }}>
            ← Back to Module 01
          </Link>
        </div>
      </div>
    );
  }

  // Until the save is read, show only the still console background, so a
  // part-done module never flashes its opening screen first.
  if (rp.status === "loading") return <div aria-busy="true" style={{ minHeight: "100vh", background: C.carbon }} />;

  const snap = choice === null && rp.point ? readSnapshot(rp.point.state, shapeOf(def)) : null;
  if (snap) {
    const phase = snap.keep.phase as keyof typeof PHASE_LABEL;
    return (
      <ResumeScreen
        moduleNo={moduleNo}
        title={def.title}
        accent={worldOf(moduleNo).accent}
        label={rp.point?.label || PHASE_LABEL[phase]}
        onCarryOn={() => {
          setChosen(new KeepStore(snap.keep));
          setChoice("carry");
        }}
        onStartAgain={async () => {
          await rp.clear();
          setChosen(new KeepStore());
          setChoice("fresh");
        }}
      />
    );
  }

  // Module 1 opens on the course orientation, but not when carrying on.
  if (moduleNo === 1 && choice !== "carry" && !oriented) return <CourseIntro onBegin={() => setOriented(true)} />;

  return (
    <KeepProvider store={store}>
      <LiveEngagement
        mod={def}
        store={store}
        tourAccount={tourAccount}
        onSave={(s, label) => rp.save(s, label)}
        onFinish={() => {
          void rp.clear();
        }}
      />
    </KeepProvider>
  );
}
