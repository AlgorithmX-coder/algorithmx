"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import StagesPick from "./StagesPick";
import { courseSlugsFor, stagesLabel, type SchoolStage } from "@/app/lib/schoolStages";

/** Course names for the readout, by slug. The four any stage can open. */
const NAME: Record<string, string> = {
  "cyber-heroes": "Cyber Heroes",
  cyberexplorers: "Cyber Explorers",
  cyberstart: "Cyber Ops",
  "cyberstart-pro": "Cyber Pro",
};

/**
 * Change the stages of education a school teaches, from its own page.
 *
 * The stages decide which courses a new class can go on. Narrowing them
 * leaves every existing class exactly as it is, pupils, places and course,
 * and only takes that course out of the new-class picker; the note under
 * the ticks says so, so staff are not afraid to correct a mistake.
 */
export default function StagesControl({
  orgId,
  stages,
  noun,
  group,
}: {
  orgId: string;
  stages: readonly SchoolStage[];
  /** "school" or "group", matching the page. */
  noun: string;
  /** "class" or "group", matching the page. */
  group: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState<SchoolStage[]>([...stages]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const unchanged = value.join() === stages.join();
  const opens = courseSlugsFor(value).map((s) => NAME[s] ?? s);

  async function save() {
    setBusy(true);
    setErr(null);
    setDone(null);
    try {
      const res = await fetch("/api/admin/stages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orgId, stages: value }),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string; stages?: string[] };
      if (!res.ok) throw new Error(j.error ?? "Something went wrong.");
      setDone(`Saved: ${stagesLabel(j.stages ?? value)}.`);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ad-card ad-form ad-ctl">
      <h2 className="ad-h2">Stages of education</h2>
      <p className="ad-note">
        They decide which courses this {noun} can put a new {group} on. Every existing {group} carries
        on as it is, whatever is changed here.
      </p>
      <StagesPick
        id={`ad-stages-${orgId}`}
        legend="Stages"
        value={value}
        onChange={(next) => {
          setValue(next);
          setErr(null);
          setDone(null);
        }}
      />
      <p className="ad-note">{opens.length ? `Opens ${opens.join(", ")}.` : "Opens no course."}</p>
      <div className="ad-ctl-row">
        <button
          type="button"
          className="ad-btn ad-btn-pri"
          onClick={save}
          disabled={busy || unchanged || value.length === 0}
        >
          {busy ? "Saving…" : unchanged ? "Saved" : "Save"}
        </button>
      </div>
      {err && <div className="ad-err">{err}</div>}
      {done && <div className="ad-made">{done}</div>}
    </section>
  );
}
