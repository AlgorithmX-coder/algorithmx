/**
 * The mission map's view of finished cases: the signed-in ACCOUNT is the
 * source of truth (explorersProgress.actions.ts, CourseUnitCompletion), and this
 * browser's checkpoints (`explorers:checkpoint:{id}`) are only a cache.
 *
 * Why the browser copy needs an owner: on a shared computer the checkpoints
 * in localStorage may be another account's. So every checkpoint written from
 * now on is stamped `by` with the account tag the map last loaded, and the map
 * only counts this account's own checkpoints. Checkpoints written before this
 * existed carry no stamp; they belong to whichever account first opens the map
 * in this browser, which uploads them to its account once (so testers keep
 * what they already did) and claims them, so no other account ever picks
 * them up.
 */

import type { AwardEvent } from "./types";
import { checkpointStorageKey, xpForEvent } from "./types";

/** The account tag the map last loaded in this browser. */
export const ACCOUNT_KEY = "explorers:account";
/** The account that claimed this browser's unstamped (pre-fix) checkpoints. */
export const LEGACY_OWNER_KEY = "explorers:legacyOwner";

/** One case's checkpoint as this browser holds it. */
export type LocalCase = { id: string; closed: boolean; started: boolean; xp: number; by: string | null };

type StoredCheckpoint = { missionId?: string; pos?: { beat?: string }; events?: AwardEvent[]; acct?: 1; by?: string };

function storage(): Storage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function accountTagHere(): string | null {
  try {
    return storage()?.getItem(ACCOUNT_KEY) || null;
  } catch {
    return null;
  }
}

export function rememberAccountTag(tag: string) {
  try {
    storage()?.setItem(ACCOUNT_KEY, tag);
  } catch {
    /* storage blocked: the account is the real copy anyway */
  }
}

export function legacyOwnerHere(): string | null {
  try {
    return storage()?.getItem(LEGACY_OWNER_KEY) || null;
  } catch {
    return null;
  }
}

export function claimLegacy(tag: string) {
  try {
    const s = storage();
    if (s && !s.getItem(LEGACY_OWNER_KEY)) s.setItem(LEGACY_OWNER_KEY, tag);
  } catch {
    /* ignore */
  }
}

/** Every case checkpoint this browser holds, for the given case ids. */
export function readLocalCases(ids: string[]): LocalCase[] {
  const s = storage();
  if (!s) return [];
  const out: LocalCase[] = [];
  for (const id of ids) {
    try {
      const raw = s.getItem(checkpointStorageKey(id));
      if (!raw) continue;
      const cp = JSON.parse(raw) as StoredCheckpoint;
      const xp = (cp.events ?? []).reduce((n, e) => n + xpForEvent(e), 0);
      out.push({ id, closed: cp.pos?.beat === "closed", started: true, xp, by: typeof cp.by === "string" ? cp.by : null });
    } catch {
      /* a broken checkpoint counts as none */
    }
  }
  return out;
}

/** Which of this browser's checkpoints belong to the given account. */
export function ownedBy(local: LocalCase[], tag: string, legacyOwner: string | null): LocalCase[] {
  return local.filter((c) => (c.by ? c.by === tag : legacyOwner === null || legacyOwner === tag));
}

/**
 * What the map shows for a signed-in account: a case is CLOSED if the account
 * says so, or this account's own browser copy does (a finish whose save has
 * not reached the server yet; it is uploaded on this visit). Another
 * account's browser copy never counts.
 */
export function accountView(opts: {
  ids: string[];
  caseNumberOf: (id: string) => number;
  account: { byCase: Record<number, { completed: boolean }>; totalXp: number };
  mine: LocalCase[];
  inProgress: string[];
}): { status: Record<string, string>; xp: number } {
  const status: Record<string, string> = {};
  const mineById = new Map(opts.mine.map((c) => [c.id, c] as const));
  const busy = new Set(opts.inProgress);
  for (const id of opts.ids) {
    const acc = opts.account.byCase[opts.caseNumberOf(id)];
    const local = mineById.get(id);
    if (acc?.completed || local?.closed) status[id] = "CLOSED";
    else if (acc || local?.started || busy.has(id)) status[id] = "IN PROGRESS";
  }
  const localXp = opts.mine.reduce((n, c) => n + c.xp, 0);
  return { status, xp: Math.max(opts.account.totalXp, localXp) };
}

/** This account's finished cases that the account does not have yet. */
export function toUpload(
  mine: LocalCase[],
  account: { byCase: Record<number, { completed: boolean }> },
  caseNumberOf: (id: string) => number,
): { caseNumber: number; xp: number }[] {
  return mine
    .filter((c) => c.closed && !account.byCase[caseNumberOf(c.id)]?.completed)
    .map((c) => ({ caseNumber: caseNumberOf(c.id), xp: c.xp }))
    .filter((c) => c.caseNumber >= 1 && c.caseNumber <= 20);
}

/**
 * Keep the browser cache in step with the account: a case the account has
 * finished is written CLOSED here, stamped with this account, unless the
 * browser already holds another account's checkpoint for it (left alone: it
 * is theirs, and the map ignores it for this account anyway).
 */
export function cacheAccountFinishes(ids: string[], closedOnAccount: Set<string>, tag: string, legacyOwner: string | null) {
  const s = storage();
  if (!s) return;
  for (const id of ids) {
    if (!closedOnAccount.has(id)) continue;
    try {
      const key = checkpointStorageKey(id);
      const raw = s.getItem(key);
      const cp = raw ? (JSON.parse(raw) as StoredCheckpoint) : null;
      if (cp) {
        const mine = cp.by ? cp.by === tag : legacyOwner === tag;
        if (!mine || cp.pos?.beat === "closed") continue;
      }
      s.setItem(key, JSON.stringify({ missionId: id, pos: { beat: "closed" }, events: cp?.events ?? [], acct: 1, by: tag }));
    } catch {
      /* ignore */
    }
  }
}
