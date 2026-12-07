import type { ComponentType } from "react";
import Sentinel from "./Sentinel";
import Lattice from "./Lattice";
import Radar from "./Radar";
import Vault from "./Vault";
import Desk from "./Desk";
import Case from "./Case";
import Apps from "./Apps";
import Key from "./Key";

/* The mark lab's candidates (2026-12-07): C for the Cybersecurity card,
 * W for the Workplace Skills card. */
export type MarkId = "C1" | "C2" | "C3" | "C4" | "W1" | "W2" | "W3" | "W4";

export const SUBJECT_MARKS: Record<MarkId, { name: string; note: string; Mark: ComponentType<{ size?: number }> }> = {
  C1: { name: "Sentinel", note: "Solid gradient shield, keyhole cut through, scan line every 6s", Mark: Sentinel },
  C2: { name: "Lattice", note: "Shield outline over a hex lattice, centre cell pulsing", Mark: Lattice },
  C3: { name: "Radar", note: "White shield in a ring, sweep every 5s lights two blips", Mark: Radar },
  C4: { name: "Vault", note: "Isometric glass padlock; hover to tilt", Mark: Vault },
  W1: { name: "Desk", note: "Monitor, rising pointer, spark twinkles at its tip", Mark: Desk },
  W2: { name: "Case", note: "Glass briefcase, spark on the clasp; hover for a sheen", Mark: Case },
  W3: { name: "Apps", note: "Mail, sheet, document and AI tiles; hover to lift in turn", Mark: Apps },
  W4: { name: "Key", note: "3D keycap with a tick; hover to tilt and press", Mark: Key },
};

/* Reads a ?marks=C1,W1 value into one cyber and one workplace pick. */
export function parseMarks(raw: string | null | undefined): { cyber?: MarkId; work?: MarkId } {
  const out: { cyber?: MarkId; work?: MarkId } = {};
  for (const part of (raw ?? "").toUpperCase().split(/[\s,]+/)) {
    if (!(part in SUBJECT_MARKS)) continue;
    const idm = part as MarkId;
    if (idm.startsWith("C")) out.cyber ??= idm;
    else out.work ??= idm;
  }
  return out;
}
