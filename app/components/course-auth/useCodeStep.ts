"use client";

/**
 * The second step of every sign-up page: type the 6-digit code emailed to
 * the address (owner, 2026-12-14). The account is created when the code is
 * right (/api/signup/verify), never before.
 *
 * The attempt is kept in sessionStorage, because on a phone the trip to the
 * mail app and back can reload the tab. Only the attempt's id and the
 * address go in; the password never does.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { ACCOUNT_EXISTS_CODE } from "@/app/lib/existingAccount";
import { CODE_LENGTH, RESEND_WAIT_SEC, cleanCode } from "@/app/lib/signupCode";
import { FLOW, SHARED } from "./content";

export interface PendingSignup {
  id: string;
  email: string;
}

const KEEP_MS = 24 * 60 * 60 * 1000;

function recall(key: string): PendingSignup | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(key) ?? "null") as (PendingSignup & { at?: number }) | null;
    if (!v || typeof v.id !== "string" || typeof v.email !== "string") return null;
    if (typeof v.at !== "number" || Date.now() - v.at > KEEP_MS) return null;
    return { id: v.id, email: v.email };
  } catch {
    return null;
  }
}

function remember(key: string, p: PendingSignup | null) {
  try {
    if (p) sessionStorage.setItem(key, JSON.stringify({ ...p, at: Date.now() }));
    else sessionStorage.removeItem(key);
  } catch {
    /* storage blocked: the step still works, it just won't survive a reload */
  }
}

export interface CodeStepHandlers {
  /** The code was right and the account exists. */
  onCreated: (email: string) => void;
  /** The address got an account some other way in the meantime. */
  onExists: () => void;
  /** The attempt is over; back to the form, with why. */
  onGone: (message: string) => void;
}

export function useCodeStep(page: string, handlers: CodeStepHandlers, enabled = true) {
  const key = `signup-code:${page}`;
  const [pending, setPending] = useState<PendingSignup | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [wait, setWait] = useState(0);
  const on = useRef(handlers);
  useEffect(() => {
    on.current = handlers;
  });

  /* Storage is only readable in the browser, so a reloaded tab picks its
     attempt up just after the first paint. */
  useEffect(() => {
    if (!enabled) return;
    const t = window.setTimeout(() => {
      const kept = recall(key);
      if (kept) setPending((cur) => cur ?? kept);
    }, 0);
    return () => window.clearTimeout(t);
  }, [enabled, key]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);

  const begin = useCallback((p: PendingSignup) => {
    remember(key, p);
    setPending(p);
    setCode("");
    setError("");
    setNotice("");
    setBusy(false);
    setWait(RESEND_WAIT_SEC);
  }, [key]);

  /** Back to the form: a mistyped address, or an attempt that is over. */
  const cancel = useCallback(() => {
    remember(key, null);
    setPending(null);
    setCode("");
    setError("");
    setNotice("");
    setBusy(false);
  }, [key]);

  const change = (raw: string) => {
    setCode(cleanCode(raw));
    if (error) setError("");
  };

  async function submit(): Promise<void> {
    if (!pending || busy) return;
    setNotice("");
    if (code.length !== CODE_LENGTH) {
      setError(FLOW.code.errLength);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/signup/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pending.id, code }),
      });
      const data = await res.json().catch(() => null);
      if (res.status === 201) {
        /* Left busy: the page is signing them in and moving on. */
        remember(key, null);
        on.current.onCreated(pending.email);
        return;
      }
      if (res.status === 409 && data?.code === ACCOUNT_EXISTS_CODE) {
        cancel();
        on.current.onExists();
        return;
      }
      const message = typeof data?.error === "string" ? data.error : SHARED.errors.fallback;
      if (data?.reason === "gone") {
        cancel();
        on.current.onGone(message);
        return;
      }
      setError(message);
      setCode("");
      setBusy(false);
    } catch {
      setError(SHARED.errors.network);
      setBusy(false);
    }
  }

  async function resend(): Promise<void> {
    if (!pending || sending || busy || wait > 0) return;
    setError("");
    setNotice("");
    setSending(true);
    try {
      const res = await fetch("/api/signup/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: pending.id }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setCode("");
        setNotice(FLOW.code.resent);
        setWait(RESEND_WAIT_SEC);
      } else if (data?.reason === "gone") {
        cancel();
        on.current.onGone(typeof data.error === "string" ? data.error : SHARED.errors.fallback);
      } else {
        setError(typeof data?.error === "string" ? data.error : SHARED.errors.fallback);
      }
    } catch {
      setError(SHARED.errors.network);
    }
    setSending(false);
  }

  return { pending, begin, cancel, code, change, error, notice, busy, sending, wait, submit, resend };
}

export type CodeStep = ReturnType<typeof useCodeStep>;
