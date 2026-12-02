"use client";

/**
 * Client side of the ResumePoint save (resumePoint.actions.ts).
 *
 *   const rp = useResumePoint<MyState>("explorers", "case04");
 *   rp.status       "loading" until the saved place is known, then "ready"
 *   rp.point        { state, label } of a part-done unit, or null
 *   rp.save(s, l)   call on every move to a new screen
 *   rp.clear()      call when the unit is finished or started again
 *
 * Signed in, the account copy is the only one used, so on a shared classroom
 * computer one pupil is never offered another pupil's place. Signed out (only
 * possible on an ungated page), a browser copy stands in.
 *
 * Saves and clears run one after another in the order they were called, so a
 * late save can never land after a clear and bring a finished unit back.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { clearResumePoint, getResumePoint, saveResumePoint } from "@/app/lib/resumePoint.actions";
import { cleanLabel, localResumeKey, type ResumeCourse } from "@/app/lib/resumePoint";

export type ResumeSnapshot<S> = { state: S; label: string | null };

export type UseResumePointOptions<S> = {
  /** False while the unit id is not known yet; nothing loads or saves. */
  enabled?: boolean;
  /** A save the course kept in the browser before this account save existed.
   *  Read once, only when the account has no save for this unit; it is then
   *  copied to the account and `dropLegacy` is called. */
  legacy?: () => ResumeSnapshot<S> | null;
  dropLegacy?: () => void;
};

export type UseResumePoint<S> = {
  status: "loading" | "ready";
  point: ResumeSnapshot<S> | null;
  save: (state: S, label?: string | null) => void;
  clear: () => Promise<void>;
};

function readLocal<S>(key: string): ResumeSnapshot<S> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const v = JSON.parse(raw) as { state?: S; label?: string | null };
    return v && v.state !== undefined ? { state: v.state, label: v.label ?? null } : null;
  } catch {
    return null;
  }
}

function writeLocal(key: string, snap: ResumeSnapshot<unknown> | null) {
  try {
    if (snap) localStorage.setItem(key, JSON.stringify(snap));
    else localStorage.removeItem(key);
  } catch {
    /* storage blocked: the account copy is the real one anyway */
  }
}

export function useResumePoint<S>(course: ResumeCourse, unit: string, opts: UseResumePointOptions<S> = {}): UseResumePoint<S> {
  const enabled = opts.enabled ?? true;
  const [status, setStatus] = useState<"loading" | "ready">("loading");
  const [point, setPoint] = useState<ResumeSnapshot<S> | null>(null);
  const signedIn = useRef<boolean | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const legacyRef = useRef(opts);
  legacyRef.current = opts;
  const key = localResumeKey(course, unit);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setStatus("loading");
    setPoint(null);
    (async () => {
      const read = await getResumePoint(course, unit).catch(() => ({ signedIn: false, point: null }));
      if (!live) return;
      signedIn.current = read.signedIn;
      let found: ResumeSnapshot<S> | null = null;
      if (read.signedIn) {
        if (read.point) found = { state: read.point.state as S, label: read.point.label };
        else {
          const old = legacyRef.current.legacy?.() ?? null;
          if (old) {
            found = old;
            queue.current = queue.current.then(() => saveResumePoint(course, unit, old.state, old.label)).catch(() => undefined);
          }
          legacyRef.current.dropLegacy?.();
        }
      } else {
        found = readLocal<S>(key) ?? legacyRef.current.legacy?.() ?? null;
      }
      setPoint(found);
      setStatus("ready");
    })();
    return () => {
      live = false;
    };
  }, [course, unit, key, enabled]);

  const save = useCallback(
    (state: S, label?: string | null) => {
      if (!enabled) return;
      const lab = cleanLabel(label ?? null);
      queue.current = queue.current
        .then(async () => {
          const r = await saveResumePoint(course, unit, state, lab);
          signedIn.current = r.signedIn;
          if (!r.signedIn) writeLocal(key, { state, label: lab });
        })
        .catch(() => undefined);
    },
    [course, unit, key, enabled],
  );

  const clear = useCallback(async () => {
    setPoint(null);
    if (!enabled) return;
    writeLocal(key, null);
    queue.current = queue.current.then(() => clearResumePoint(course, unit)).catch(() => undefined);
    await queue.current;
  }, [course, unit, key, enabled]);

  return { status, point, save, clear };
}
