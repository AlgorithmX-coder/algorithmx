"use client";

/**
 * Client side of the ResumePoint save (resumePoint.actions.ts).
 *
 *   const rp = useResumePoint<MyState>("explorers", "case04");
 *   rp.status       "loading" until the saved place is known, then "ready"
 *   rp.point        { state, label } of a part-done unit, or null
 *   rp.save(s, l)   call on every move to a new screen (cheap: see below)
 *   rp.clear()      call when the unit is finished or started again
 *
 * Signed in, the account copy is the only one used, so on a shared classroom
 * computer one pupil is never offered another pupil's place. Signed out (only
 * possible on an ungated page), a browser copy stands in.
 *
 * Saving: only the NEWEST place is ever sent. While one save is on its way,
 * later calls just replace the one waiting, so a burst of moves costs two
 * requests, not one per move. Every save carries the moment it was made and
 * the server keeps the newest, so writes can never land out of order.
 *
 * Closing the tab: a request still on its way when a page unloads can be
 * dropped. So when the tab is hidden or closed, the newest place not yet
 * confirmed by the server is sent once more with `keepalive`, which the
 * browser delivers even after the page is gone (app/api/resume-point).
 *
 * A clear waits for any save already on its way, so a late save can never
 * bring a finished or restarted unit back.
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

type Outgoing = { course: ResumeCourse; unit: string; key: string; state: unknown; label: string | null; at: number };

/** The largest body a keepalive request may carry is 64 KiB; stay under it. */
const KEEPALIVE_MAX = 60_000;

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

/** Strictly increasing timestamps, so two saves in the same millisecond still order. */
let lastAt = 0;
function stamp(): number {
  lastAt = Math.max(Date.now(), lastAt + 1);
  return lastAt;
}

export function useResumePoint<S>(course: ResumeCourse, unit: string, opts: UseResumePointOptions<S> = {}): UseResumePoint<S> {
  const enabled = opts.enabled ?? true;
  /** What was found for which unit; anything for another unit counts as still loading. */
  const [loaded, setLoaded] = useState<{ key: string; point: ResumeSnapshot<S> | null } | null>(null);
  const signedIn = useRef<boolean | null>(null);
  /** The save waiting to be sent (only the newest is kept). */
  const waiting = useRef<Outgoing | null>(null);
  /** The newest save the server has not yet confirmed. */
  const unconfirmed = useRef<Outgoing | null>(null);
  /** The send loop currently running, if any. */
  const running = useRef<Promise<void> | null>(null);
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });
  const key = localResumeKey(course, unit);
  const status: "loading" | "ready" = enabled && loaded?.key === key ? "ready" : "loading";
  const point = status === "ready" ? (loaded?.point ?? null) : null;

  const pump = useCallback((): Promise<void> => {
    if (running.current) return running.current;
    const loop = (async () => {
      for (let next = waiting.current; next; next = waiting.current) {
        waiting.current = null;
        try {
          const r = await saveResumePoint(next.course, next.unit, next.state, next.label, next.at);
          signedIn.current = r.signedIn;
          if (!r.signedIn) writeLocal(next.key, { state: next.state, label: next.label });
          if (unconfirmed.current === next) unconfirmed.current = null;
        } catch {
          /* offline or a server error: the closing-tab save, or the next move, tries again */
        }
      }
    })().finally(() => {
      running.current = null;
    });
    running.current = loop;
    return loop;
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    (async () => {
      const read = await getResumePoint(course, unit).catch(() => ({ signedIn: false, point: null }));
      if (!live) return;
      signedIn.current = read.signedIn;
      let found: ResumeSnapshot<S> | null = null;
      if (read.signedIn) {
        if (read.point) found = { state: read.point.state as S, label: read.point.label };
        else {
          const old = optsRef.current.legacy?.() ?? null;
          if (old) {
            found = old;
            const out: Outgoing = { course, unit, key, state: old.state, label: cleanLabel(old.label), at: stamp() };
            waiting.current = out;
            unconfirmed.current = out;
            void pump();
          }
          optsRef.current.dropLegacy?.();
        }
      } else {
        found = readLocal<S>(key) ?? optsRef.current.legacy?.() ?? null;
      }
      setLoaded({ key, point: found });
    })();
    return () => {
      live = false;
    };
  }, [course, unit, key, enabled, pump]);

  /* The closing-tab save. */
  useEffect(() => {
    if (!enabled) return;
    const flush = () => {
      const last = unconfirmed.current;
      if (!last) return;
      if (signedIn.current === false) {
        writeLocal(last.key, { state: last.state, label: last.label });
        return;
      }
      const body = JSON.stringify({ course: last.course, unit: last.unit, state: last.state, label: last.label, at: last.at });
      if (body.length > KEEPALIVE_MAX) return;
      try {
        void fetch("/api/resume-point", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body }).catch(() => undefined);
      } catch {
        /* nothing more can be done while the page closes */
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
      flush(); // leaving this unit inside the app (a client-side navigation) counts too
    };
  }, [enabled, course, unit]);

  const save = useCallback(
    (state: S, label?: string | null) => {
      if (!enabled) return;
      const out: Outgoing = { course, unit, key, state, label: cleanLabel(label ?? null), at: stamp() };
      waiting.current = out;
      unconfirmed.current = out;
      void pump();
    },
    [course, unit, key, enabled, pump],
  );

  const clear = useCallback(async () => {
    setLoaded({ key, point: null });
    if (!enabled) return;
    waiting.current = null;
    unconfirmed.current = null;
    writeLocal(key, null);
    if (running.current) await running.current.catch(() => undefined);
    await clearResumePoint(course, unit).catch(() => undefined);
  }, [course, unit, key, enabled]);

  return { status, point, save, clear };
}
