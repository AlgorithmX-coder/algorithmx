/* The practice computer a simulator starts from, and its base stamp
 * (officeStamp.ts), worked out the one way both the simulator and the
 * pages around it use. Pure: no React, no storage except in
 * savedOfficeIsStale, which only reads. */

import { freshState } from "./controller";
import { northfieldFs } from "./seed";
import { officeVerdict, stampOf, type OfficeContent } from "./officeStamp";
import type { SimState, Win11Seed } from "./types";

/** The full seed from the part a page passes (the Northfield computer by default). */
export function buildSeed(seed?: Partial<Win11Seed>): Win11Seed {
  return { fs: seed?.fs ?? northfieldFs(), open: seed?.open ?? [], desktopIcons: seed?.desktopIcons ?? [], mail: seed?.mail, needs: seed?.needs, closeExcel: seed?.closeExcel, closeWord: seed?.closeWord, closeEdge: seed?.closeEdge, maximise: seed?.maximise, clock: seed?.clock };
}

/** The stamp of the computer before any lesson adds to it: its files,
 *  mailbox, Teams, websites and Copilot. */
export const baseStampOf = (st: Pick<SimState, "fs" | "mail" | "teams" | "web" | "copilot">): string => stampOf({ fs: st.fs, mail: st.mail, teams: st.teams, web: st.web, copilot: st.copilot });

/** Would the simulator start this computer fresh (its content has changed
 *  since it was saved)? False when nothing is saved or storage is blocked,
 *  so a page can ask before it opens a run it means to carry on. Only the
 *  seed's own files and mailbox count here (the computer underneath); what
 *  its steps lay out is in `content`. */
export function savedOfficeIsStale(storageKey: string, seed: { fs?: unknown; mail?: unknown } | undefined, content?: OfficeContent): boolean {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(`desk2:${storageKey}`);
  } catch {
    return false;
  }
  if (!raw) return false;
  let saved: unknown = null;
  try {
    saved = JSON.parse(raw);
  } catch {
    return true;
  }
  return officeVerdict(saved, baseStampOf(freshState(buildSeed({ fs: seed?.fs as Win11Seed["fs"] | undefined, mail: seed?.mail as Win11Seed["mail"] }))), content) === "fresh";
}
