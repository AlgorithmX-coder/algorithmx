"use client";

/* LiveEngagement - the Engagement shell wired to persistence.
 *
 * Wraps the pure <Engagement> (which the /dev + preview routes use without a
 * backend) and, when the learner reaches the report beat, files the module's
 * finding + saves progress/reputation via the fileEngagement server action.
 * The save is fire-and-forget from the UI's point of view - the celebration
 * never waits on the network - but a soft note appears if nothing could be
 * saved (e.g. the family account has no learner profile yet).
 *
 * Save and resume: every value the module keeps (see keep.tsx) lands in the
 * KeepStore it is given. On each change this shell sends the whole snapshot,
 * with words for where the learner is, to `onSave` (the account ResumePoint)
 * straight away: the changes one click makes are gathered into a single save
 * in the same tick, and the save hook sends only the newest place and resends
 * it with keepalive if the tab closes before the server confirms it. Nothing
 * is saved while the learner is still on the module's opening screen, and
 * nothing after the report: filing it calls `onFinish`, which clears the save. */

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Engagement, { type ModuleDef, C, MONO } from "./Engagement";
import { fileEngagement } from "@/app/lib/opsPortfolio.actions";
import CertificateReadyLink from "@/app/components/CertificateReadyLink";
import type { OpsSeverity } from "@prisma/client";
import type { KeepStore } from "./keep";
import { firstPhase, isOpsPhase, packSnapshot, shapeOf, type StoredOpsSnapshot } from "./opsResume";

const SEVERITY_MAP: Record<string, OpsSeverity> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
  critical: "CRITICAL",
};

function toSeverity(display: string): OpsSeverity {
  return SEVERITY_MAP[display.trim().toLowerCase()] ?? "MEDIUM";
}

export default function LiveEngagement({
  mod,
  store,
  onSave,
  onFinish,
}: {
  mod: ModuleDef;
  /** The module's kept values: restored from the save, or empty for a fresh start. */
  store: KeepStore;
  onSave: (snapshot: StoredOpsSnapshot, label: string) => void;
  /** The report was filed: the module is finished and its save is cleared. */
  onFinish: () => void;
}) {
  const router = useRouter();
  const [note, setNote] = useState<string | null>(null);
  const [liveRank, setLiveRank] = useState<{ rank: string; label: string; fraction: number } | null>(null);
  /* The report has been sent to the account, so the certificate (if this
     was the last module the learner needed) can be asked about. */
  const [filed, setFiled] = useState(false);
  const finished = useRef(false);
  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  });
  const first = firstPhase(shapeOf(mod));

  useEffect(() => {
    // One save per tick, however many kept values one click changed. Not a
    // delay: by the time the tab can close, the newest place is with the hook.
    let pending = false;
    const flush = () => {
      if (!pending || finished.current) return;
      pending = false;
      const keep = store.snapshot();
      const phase = keep.phase;
      if (!isOpsPhase(phase) || phase === first || phase === "report") return;
      onSaveRef.current(packSnapshot(keep), store.label());
    };
    const unsubscribe = store.subscribe(() => {
      if (pending) return;
      pending = true;
      queueMicrotask(flush);
    });
    return () => {
      unsubscribe();
      flush();
    };
  }, [store, first]);

  async function persist(callsign: string) {
    // Filing the report finishes the module: stop saving and clear its save
    // before anything else, so a late save can never bring it back.
    finished.current = true;
    onFinish();
    try {
      const res = await fileEngagement({
        module: mod.moduleNo,
        callsign,
        rep: mod.rep,
        flag: mod.flag,
        finding: {
          title: mod.finding.title,
          severity: toSeverity(mod.finding.severity),
          cvss: mod.finding.cvss,
          location: mod.finding.where,
          impact: mod.finding.impact,
          fix: mod.finding.fix,
        },
      });
      if (res.ok) {
        setLiveRank({ rank: res.rank.rank, label: res.rank.label, fraction: res.rank.fraction });
      } else {
        setNote(
          res.reason === "no_learner"
            ? "Heads up - add a learner profile to save this to a portfolio."
            : "Your capture stands, but progress couldn't be saved just now.",
        );
      }
    } catch {
      setNote("Your capture stands, but progress couldn't be saved just now.");
    }
    setFiled(true);
  }

  return (
    <>
      <Engagement
        mod={mod}
        onReport={persist}
        onExit={() => router.push("/operators/portfolio")}
        liveRank={liveRank}
      />
      {/* All twenty modules finished on the account (the server's records):
          the certificate, offered on the report screen. */}
      {filed && (
        <CertificateReadyLink
          course="ops"
          href="/operators/certificate"
          wait
          style={{
            position: "fixed",
            left: "50%",
            bottom: note ? 84 : 18,
            transform: "translateX(-50%)",
            display: "inline-flex",
            alignItems: "center",
            gap: 9,
            padding: "12px 20px",
            borderRadius: 11,
            background: C.indigo,
            color: "#0b0820",
            fontFamily: MONO,
            fontSize: 13,
            fontWeight: 600,
            textDecoration: "none",
            boxShadow: `0 8px 30px ${C.indigo}55`,
            zIndex: 51,
            maxWidth: "calc(100% - 32px)",
            width: "max-content",
            lineHeight: 1.4,
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v12M6 10l6 6 6-6M4 20h16" /></svg>
          All 20 modules cleared. Download your certificate
        </CertificateReadyLink>
      )}
      {note && (
        <div
          role="status"
          style={{
            position: "fixed",
            left: "50%",
            bottom: 18,
            transform: "translateX(-50%)",
            maxWidth: 520,
            width: "calc(100% - 32px)",
            padding: "11px 15px",
            borderRadius: 11,
            background: "rgba(232,163,61,0.12)",
            border: `1px solid ${C.amber}66`,
            color: C.ink,
            fontFamily: MONO,
            fontSize: 12.5,
            lineHeight: 1.5,
            textAlign: "center",
            zIndex: 50,
          }}
        >
          {note}
        </div>
      )}
    </>
  );
}
