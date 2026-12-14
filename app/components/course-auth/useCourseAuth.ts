"use client";

/**
 * The auth plumbing behind every course-themed login and signup page
 * (the Night Console skin, every course). Same plumbing as the platform pages: next-auth
 * credentials sign-in, the existing signup endpoint, the shared
 * forgot-password flow. Only the skin differs per course.
 *
 * Order of the client checks is load-bearing (the live pages, and the
 * owner-approved states): empty email or password, then an empty name on
 * signup, then the 8-character rule, then the mismatch. `invalid` names
 * the fields the failing check was about, for skins that mark them.
 *
 * Signing up has a second step: the code emailed to the address
 * (useCodeStep). While `codeStep.pending` is set the skins show that step
 * in place of the form.
 */

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { LOGIN_LIMITED_CODE, TOO_MANY } from "@/app/lib/rateLimitWords";
import { courseHomeFor, safeCourseSlug } from "@/app/lib/courseIntent";
import { passwordProblem } from "@/app/lib/passwordPolicy";
import { PREFERRED_NAME_MAX } from "@/app/lib/learnerName";
import { trackGoal } from "@/app/lib/plausible";
import { ACCOUNT_EXISTS_CODE, existingAccountNext, existingAccountSignIn } from "@/app/lib/existingAccount";
import { SHARED, authPack, type AuthPackKey } from "./content";
import type { AccountExists } from "./AccountExistsMessage";
import { useCodeStep } from "./useCodeStep";
import { signInAfterSignup } from "@/app/lib/signInAfterSignup";

export type AuthMode = "login" | "signup";
export type FieldKey = "name" | "preferred" | "email" | "password" | "confirm";

export function useCourseAuth(course: AuthPackKey, mode: AuthMode) {
  const t = authPack(course);
  const router = useRouter();
  const searchParams = useSearchParams();

  /* Post-login destination: a same-origin callbackUrl wins, else the
   * course's own home via the shared course-intent helper (or the pack's
   * own home, for the firm tracks that helper does not map). */
  const callbackRaw = searchParams.get("callbackUrl");
  const callback = callbackRaw && callbackRaw.startsWith("/") && !callbackRaw.startsWith("//") ? callbackRaw : null;
  const destination = callback ?? t.home ?? courseHomeFor(safeCourseSlug(t.slug));
  const justRegistered = searchParams.get("registered") === "true";
  /* Where an account goes from this sign-up page, new or existing (one
   * account, every course; app/lib/existingAccount.ts): the callback, else
   * the buy page once checkout is open, else this course's home. */
  const signedInNext = existingAccountNext(callback, t.slug, t.home ?? courseHomeFor(safeCourseSlug(t.slug)));

  const [name, setName] = useState("");
  /* Optional, workplace forms only: the name the course greets them by. */
  const [preferred, setPreferred] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  /* Set instead of `error` when the address already has an account. */
  const [accountExists, setAccountExists] = useState<AccountExists | null>(null);
  const [busy, setBusy] = useState(false);
  const [invalid, setInvalid] = useState<FieldKey[]>([]);

  const isLogin = mode === "login";

  const showAccountExists = () =>
    setAccountExists({
      courseName: t.courseName,
      signInHref: existingAccountSignIn(`${t.base}/login`, signedInNext),
      resetHref: `${t.base}${SHARED.forgot.path}`,
    });

  const codeStep = useCodeStep(t.slug, {
    onCreated: async (newEmail) => {
      trackGoal("Sign Up", { props: { course: t.slug } });
      if (await signInAfterSignup(newEmail, password)) {
        router.push(signedInNext);
        return;
      }
      /* A callback (the buy page, say) survives the hop to sign-in. */
      router.push(`${t.base}/login?registered=true${callback ? `&callbackUrl=${encodeURIComponent(callback)}` : ""}`);
    },
    onExists: showAccountExists,
    onGone: setError,
  }, !isLogin);

  const setters: Record<FieldKey, (v: string) => void> = { name: setName, preferred: setPreferred, email: setEmail, password: setPassword, confirm: setConfirm };
  const values: Record<FieldKey, string> = { name, preferred, email, password, confirm };
  /** value + onChange for one input; typing in a marked field clears its mark. */
  const field = (key: FieldKey) => ({
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setters[key](e.target.value);
      setInvalid((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : cur));
    },
  });

  /** Runs the checks, then the real request. `onSend` fires the moment the
   *  checks pass and the request goes out (skins flash the light on it). */
  async function submit(onSend?: () => void): Promise<void> {
    setError("");
    setAccountExists(null);
    setInvalid([]);

    if (!email.trim() || !password) {
      setError(SHARED.errors.empty);
      const bad: FieldKey[] = [];
      if (!email.trim()) bad.push("email");
      if (!password) bad.push("password");
      if (!isLogin && !name.trim()) bad.push("name");
      setInvalid(bad);
      return;
    }
    if (!isLogin) {
      if (!name.trim()) {
        setError(SHARED.errors.empty);
        setInvalid(["name"]);
        return;
      }
      if (preferred.trim().length > PREFERRED_NAME_MAX) {
        setError(SHARED.errors.preferredLong);
        setInvalid(["preferred"]);
        return;
      }
      /* The server's own rule, so the form never lets through a password
         the signup route will refuse. */
      const weak = passwordProblem(password);
      if (weak) {
        setError(password.length < 8 ? SHARED.errors.short : `${weak}.`);
        setInvalid(["password"]);
        return;
      }
      if (password !== confirm) {
        setError(SHARED.errors.mismatch);
        setInvalid(["confirm"]);
        return;
      }
    }

    setBusy(true);
    onSend?.();
    try {
      if (isLogin) {
        const res = await signIn("credentials", { email, password, redirect: false });
        if (res?.error) {
          setError(res.code === LOGIN_LIMITED_CODE ? TOO_MANY : SHARED.errors.noMatch);
          setBusy(false);
          return;
        }
        router.push(destination);
      } else {
        const res = await fetch("/api/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim(), ...(preferred.trim() ? { preferredName: preferred.trim() } : {}), email: email.trim(), password, course: t.slug }),
        });
        const data = await res.json().catch(() => null);
        if (res.status === 409 && data?.code === ACCOUNT_EXISTS_CODE) {
          showAccountExists();
          setBusy(false);
          return;
        }
        if (!res.ok) {
          setError(typeof data?.error === "string" ? data.error : SHARED.errors.fallback);
          setBusy(false);
          return;
        }
        if (data?.existing === true) {
          /* Their own password for an account they already have: sign
             them in and take them on, no second account. */
          const signedIn = await signIn("credentials", { email, password, redirect: false });
          if (signedIn?.error) {
            setError(signedIn.code === LOGIN_LIMITED_CODE ? TOO_MANY : SHARED.errors.noMatch);
            setBusy(false);
            return;
          }
          router.push(signedInNext);
          return;
        }
        if (typeof data?.id !== "string") {
          setError(SHARED.errors.fallback);
          setBusy(false);
          return;
        }
        codeStep.begin({ id: data.id, email: email.trim() });
        setBusy(false);
      }
    } catch {
      setError(SHARED.errors.network);
      setBusy(false);
    }
  }

  return {
    t,
    isLogin,
    justRegistered,
    field,
    showPw,
    toggleShowPw: () => setShowPw((v) => !v),
    error,
    accountExists,
    busy,
    invalid,
    submit,
    codeStep,
  };
}
