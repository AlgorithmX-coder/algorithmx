/* Cyber Ops save and resume: the rules for one module's snapshot.
 *
 * A module is saved through the shared ResumePoint (course "ops", unit = the
 * module number). The snapshot is a flat map of small, named values: the beat
 * the learner is on ("phase"), their callsign, and every answer, pick, stage
 * index and unlocked tool the module's screens keep (see keep.tsx). Keys are
 * scoped by beat and stage, e.g. "act/s1/pick" or "drills/d0/step".
 *
 * Pure: no React, no server, so the play route, the portfolio and tests can
 * all read the same rules. */

export const OPS_PHASES = ["intro", "brief", "lesson", "authorize", "act", "drills", "challenge", "defend", "report"] as const;
export type OpsPhase = (typeof OPS_PHASES)[number];

/** The words the beat bar shows for each beat, used in "Last time you were on ...". */
export const PHASE_LABEL: Record<OpsPhase, string> = {
  intro: "Industry",
  brief: "Brief",
  lesson: "Lesson",
  authorize: "Scope",
  act: "Capture",
  drills: "Drills",
  challenge: "Challenge",
  defend: "Defend",
  report: "Report",
};

export const OPS_SNAPSHOT_VERSION = 2;
export type OpsSnapshot = { v: typeof OPS_SNAPSHOT_VERSION; keep: Record<string, unknown> };

/** What is written to the account. The kept values go in as JSON TEXT ("k"),
 *  not as an object: the database (Postgres jsonb) reorders object keys, which
 *  would bring a response shown on screen back with its fields shuffled. Text
 *  comes back byte for byte. The plain object form is still read (old saves). */
export type StoredOpsSnapshot = { v: typeof OPS_SNAPSHOT_VERSION; k: string };

export function packSnapshot(keep: Record<string, unknown>): StoredOpsSnapshot {
  return { v: OPS_SNAPSHOT_VERSION, k: JSON.stringify(keep) };
}

/** The kept values of a stored snapshot in either form, or null. */
function keepOf(state: unknown): Record<string, unknown> | null {
  if (!state || typeof state !== "object" || Array.isArray(state)) return null;
  const s = state as { v?: unknown; keep?: unknown; k?: unknown };
  if (s.v !== OPS_SNAPSHOT_VERSION) return null;
  let keep: unknown = s.keep;
  if (typeof s.k === "string") {
    try {
      keep = JSON.parse(s.k);
    } catch {
      return null;
    }
  }
  if (!keep || typeof keep !== "object" || Array.isArray(keep)) return null;
  return keep as Record<string, unknown>;
}

/** What a module has, which decides the beats it can be on. */
export type ModuleShape = { industry: boolean; drills: boolean; challenge: boolean };

/** The shape of a ModuleDef (structural, so this file stays React-free). */
export function shapeOf(mod: { industry?: unknown; Consolidation?: unknown; Capstone?: unknown }): ModuleShape {
  return { industry: !!mod.industry, drills: !!mod.Consolidation, challenge: !!mod.Capstone };
}

export function isOpsPhase(p: unknown): p is OpsPhase {
  return typeof p === "string" && (OPS_PHASES as readonly string[]).includes(p);
}

/** The screen a fresh module opens on. Nothing is saved while the learner is
 *  still on it, so opening a module and leaving does not count as starting. */
export function firstPhase(shape: ModuleShape): OpsPhase {
  return shape.industry ? "intro" : "brief";
}

/** True when this module can be on this beat. */
export function phaseFits(phase: OpsPhase, shape: ModuleShape): boolean {
  if (phase === "intro") return shape.industry;
  if (phase === "drills") return shape.drills;
  if (phase === "challenge") return shape.challenge;
  return true;
}

/** The saved snapshot when it is one a learner can carry on from, else null:
 *  wrong shape, a beat this module does not have, the opening screen, or the
 *  report (a finished module is never offered). */
export function readSnapshot(state: unknown, shape: ModuleShape): OpsSnapshot | null {
  const keep = keepOf(state);
  if (!keep) return null;
  const phase = keep.phase;
  if (!isOpsPhase(phase) || phase === "report" || phase === firstPhase(shape) || !phaseFits(phase, shape)) return null;
  return { v: OPS_SNAPSHOT_VERSION, keep: { ...keep } };
}

/** The beat a stored snapshot is on, or null. For the course home's card. */
export function phaseOfState(state: unknown): OpsPhase | null {
  const p = keepOf(state)?.phase;
  return isOpsPhase(p) && p !== "report" ? p : null;
}

/** The beats the old per-learner save (OpsResume) could hold. */
const LEGACY_BEATS: OpsPhase[] = ["lesson", "authorize", "act", "drills", "challenge", "defend"];

/** An old OpsResume row (beat + callsign) as a snapshot, so a learner part-way
 *  through a module when this ships keeps their place. The old save only knew
 *  the beat, so they land at the start of that beat with their callsign. */
export function legacySnapshot(beat: string | null | undefined, callsign: string | null | undefined): { state: OpsSnapshot; label: string } | null {
  if (!isOpsPhase(beat) || !LEGACY_BEATS.includes(beat)) return null;
  const keep: Record<string, unknown> = { phase: beat };
  const cs = (callsign ?? "").trim().toUpperCase().slice(0, 14);
  if (cs) keep.callsign = cs;
  return { state: { v: OPS_SNAPSHOT_VERSION, keep }, label: PHASE_LABEL[beat] };
}

/** Join the words each open screen gives for where the learner is, outermost
 *  first: "Capture", "stage 2 of 4: Recon" -> "Capture, stage 2 of 4: Recon".
 *  `scope` is the screen's keep scope ("" for the shell, "act", "act/s1"). */
export function composeLabel(parts: { scope: string; text: string }[]): string {
  const depth = (s: string) => (s === "" ? 0 : s.split("/").length);
  return parts
    .filter((p) => p.text.trim())
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => depth(a.scope) - depth(b.scope) || a.i - b.i)
    .map((p) => p.text.trim())
    .join(", ");
}
