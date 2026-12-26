"use client";

/* The client entry for a real, saved extension (like PlayClient for a module).
 *
 * Save and resume: the extension's place is saved to the learner's account in
 * the shared ResumePoint, course "ops", unit "ext-<module>" (the Ops portfolio's
 * in-progress list reads only numeric units, so it never mistakes this for a
 * module). An extension left part way opens on the resume screen first.
 *
 * Finishing: recorded through finishOpsExtension, tried up to three times; the
 * saved place is cleared only once that has worked, so a dropped request never
 * loses a finished extension. Nothing here touches reputation, rank, findings
 * or the certificate. */

import { useEffect, useRef, useState } from "react";
import { KeepProvider, KeepStore } from "../keep";
import ResumeScreen from "../ResumeScreen";
import { worldOf } from "../Engagement";
import { useResumePoint } from "@/app/lib/useResumePoint";
import { finishOpsExtension, type FinishExtensionResult } from "@/app/lib/opsExtension.actions";
import ExtensionShell, { type ExtensionFiling } from "./ExtensionShell";
import { extensionFor } from "./index";

/* The stored form: the kept values as JSON text, tagged so the module reader
 * (opsResume.ts, which wants { v, k }) never takes it for a module's save. */
type StoredExt = { x: 1; k: string };

function readExt(state: unknown, stages: number): Record<string, unknown> | null {
  if (!state || typeof state !== "object" || (state as StoredExt).x !== 1) return null;
  try {
    const keep = JSON.parse((state as StoredExt).k) as unknown;
    if (!keep || typeof keep !== "object" || Array.isArray(keep)) return null;
    const step = (keep as { step?: unknown }).step;
    // Only a place inside the stages or the reflection is worth coming back to.
    if (typeof step !== "number" || !Number.isInteger(step) || step < 0 || step > stages) return null;
    return keep as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function finishWithRetry(moduleNo: number): Promise<FinishExtensionResult | null> {
  let last: FinishExtensionResult | null = null;
  for (let i = 0; i < 3; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, 1200 * i));
    try {
      last = await finishOpsExtension(moduleNo);
      if (last.ok || last.reason === "unauthenticated" || last.reason === "invalid") return last;
    } catch {
      last = null;
    }
  }
  return last;
}

export default function ExtensionPlayClient({ moduleNo, callsign }: { moduleNo: number; callsign: string }) {
  const ext = extensionFor(moduleNo);
  const stages = ext?.stages.length ?? 0;
  const rp = useResumePoint<unknown>("ops", `ext-${moduleNo}`, { enabled: !!ext });
  const [choice, setChoice] = useState<"carry" | "fresh" | null>(null);
  const [blank] = useState(() => new KeepStore());
  const [chosen, setChosen] = useState<KeepStore | null>(null);
  const store = chosen ?? blank;
  const [filing, setFiling] = useState<ExtensionFiling | undefined>(undefined);
  const finished = useRef(false);
  const saveRef = useRef(rp.save);
  useEffect(() => {
    saveRef.current = rp.save;
  });

  // Save the place on every change, one save per tick (as LiveEngagement does).
  // Not on the brief, and not once the job is finished (the debrief is step stages + 1).
  useEffect(() => {
    let pending = false;
    const flush = () => {
      if (!pending || finished.current) return;
      pending = false;
      const keep = store.snapshot();
      const step = keep.step;
      if (typeof step !== "number" || step < 0 || step > stages) return;
      saveRef.current({ x: 1, k: JSON.stringify(keep) } satisfies StoredExt, store.label());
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
  }, [store, stages]);

  if (!ext) return null;
  if (rp.status === "loading") return <div aria-busy="true" style={{ minHeight: "100vh", background: "#0f1016" }} />;

  const saved = choice === null && rp.point ? readExt(rp.point.state, stages) : null;
  if (saved) {
    return (
      <ResumeScreen
        unit="extension"
        moduleNo={moduleNo}
        title={ext.title}
        accent={worldOf(moduleNo).accent}
        label={rp.point?.label || "the job"}
        onCarryOn={() => {
          setChosen(new KeepStore(saved));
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

  async function finish() {
    finished.current = true;
    setFiling("saving");
    const res = await finishWithRetry(moduleNo);
    if (res?.ok) {
      setFiling("saved");
      void rp.clear();
      return;
    }
    setFiling("failed");
  }

  return (
    <KeepProvider store={store}>
      <ExtensionShell ext={ext} callsign={callsign} filing={filing} onFinish={() => void finish()} onRetry={() => void finish()} />
    </KeepProvider>
  );
}
