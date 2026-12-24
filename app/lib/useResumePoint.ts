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
 * The rules live in resumeSync.ts (tested there): a read that fails is tried
 * again and never taken for "no save"; a save that fails is tried again and
 * never taken for delivered; only the NEWEST place is ever sent, so a burst of
 * moves costs two requests, not one per move; and which save is newest is
 * decided on the server, by this page's own sequence, never by comparing one
 * device's clock with another's.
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
import { localResumeKey, type ResumeCourse } from "@/app/lib/resumePoint";
import { createResumeSync, type ResumeSnapshot, type ResumeSync } from "@/app/lib/resumeSync";

export type { ResumeSnapshot };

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

/** This page load's save id: its saves are put in order by `stamp`, and saves
 *  from any other page by the server's own order (incomingWins). */
let pageSid: string | null = null;
function sid(): string {
  if (!pageSid) pageSid = (Math.random().toString(36).slice(2, 12) + Date.now().toString(36)).replace(/[^a-z0-9]/g, "x");
  return pageSid;
}

export function useResumePoint<S>(course: ResumeCourse, unit: string, opts: UseResumePointOptions<S> = {}): UseResumePoint<S> {
  const enabled = opts.enabled ?? true;
  /** What was found for which unit; anything for another unit counts as still loading. */
  const [loaded, setLoaded] = useState<{ key: string; point: ResumeSnapshot<S> | null } | null>(null);
  const sync = useRef<ResumeSync<S> | null>(null);
  const optsRef = useRef(opts);
  useEffect(() => {
    optsRef.current = opts;
  });
  const key = localResumeKey(course, unit);
  const status: "loading" | "ready" = enabled && loaded?.key === key ? "ready" : "loading";
  const point = status === "ready" ? (loaded?.point ?? null) : null;

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const s = createResumeSync<S>({
      course,
      unit,
      sid: sid(),
      read: () => getResumePoint(course, unit),
      write: (o) => saveResumePoint(o.course, o.unit, o.state, o.label, o.at, o.sid, o.legacy),
      clear: () => clearResumePoint(course, unit),
      local: { read: () => readLocal<S>(key), write: (snap) => writeLocal(key, snap) },
      legacy: () => optsRef.current.legacy?.() ?? null,
      dropLegacy: () => optsRef.current.dropLegacy?.(),
      stamp,
    });
    sync.current = s;
    void s.load().then(({ point: found }) => {
      if (live) setLoaded({ key, point: found });
    });
    return () => {
      live = false;
      s.dispose();
    };
  }, [course, unit, key, enabled]);

  /* The closing-tab save, and another try when the browser is back online or the tab is shown again. */
  useEffect(() => {
    if (!enabled) return;
    const flush = () => {
      const s = sync.current;
      const last = s?.unconfirmed();
      if (!s || !last) return;
      if (s.signedIn() === false) {
        writeLocal(localResumeKey(last.course, last.unit), { state: last.state, label: last.label });
        return;
      }
      const body = JSON.stringify({ course: last.course, unit: last.unit, state: last.state, label: last.label, at: last.at, sid: last.sid, ...(last.legacy ? { legacy: true } : {}) });
      if (body.length > KEEPALIVE_MAX) return;
      try {
        void fetch("/api/resume-point", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body }).catch(() => undefined);
      } catch {
        /* nothing more can be done while the page closes */
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      else sync.current?.retry();
    };
    const onOnline = () => sync.current?.retry();
    window.addEventListener("pagehide", flush);
    window.addEventListener("online", onOnline);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisibility);
      flush(); // leaving this unit inside the app (a client-side navigation) counts too
    };
  }, [enabled, course, unit]);

  const save = useCallback(
    (state: S, label?: string | null) => {
      if (!enabled) return;
      sync.current?.save(state, label);
    },
    [enabled],
  );

  const clear = useCallback(async () => {
    setLoaded({ key, point: null });
    if (!enabled) return;
    await sync.current?.clear();
  }, [key, enabled]);

  return { status, point, save, clear };
}
