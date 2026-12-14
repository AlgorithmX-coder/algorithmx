"use client";

import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { safeCourseSlug, courseHomeFor } from "@/app/lib/courseIntent";
import { passwordProblem, passwordRules } from "@/app/lib/passwordPolicy";
import { LOGIN_LIMITED_CODE, TOO_MANY } from "@/app/lib/rateLimitWords";
import { consumerCourse } from "@/app/lib/consumerCatalogue";
import { ACCOUNT_EXISTS_CODE, existingAccountNext, existingAccountSignIn } from "@/app/lib/existingAccount";
import AccountExistsMessage, { type AccountExists } from "@/app/components/course-auth/AccountExistsMessage";
import { CodeFoot, CodeForm, codeSub } from "@/app/components/course-auth/CodeForm";
import { useCodeStep } from "@/app/components/course-auth/useCodeStep";
import { signInAfterSignup } from "@/app/lib/signInAfterSignup";
import { FLOW } from "@/app/components/course-auth/content";
import FrontShell, { TRUST_ICON, type FrontFx, type TrustItem } from "@/app/components/front-auth/FrontShell";
import { FrontButton, FrontField, RuleChips, type FrontButtonState } from "@/app/components/front-auth/FrontField";

/* The generic sign-up: teacher and firm invitees arrive with
 * ?callbackUrl=<join link>. Skin: the bright front door (landing lab round 7,
 * r7-front-signup.html). Fields, ids, checks, messages and redirects are
 * unchanged. A second step asks for the code emailed to the address
 * (useCodeStep) before the account is created. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function SignupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fxRef = useRef<FrontFx | null>(null);

  /* Preserve ?course= intent through the auth flow so the hub can
   * highlight it after login. Validated to a safe slug shape. */
  const course = safeCourseSlug(searchParams.get("course"));
  /* A join link sends its own address here so the new account lands back
   * on the seat. Same-origin only. */
  const callbackRaw = searchParams.get("callbackUrl");
  const safeCallback = callbackRaw && callbackRaw.startsWith("/") && !callbackRaw.startsWith("//") ? callbackRaw : null;
  const forSchool = !!safeCallback && safeCallback.startsWith("/schools/");
  const forCourse = !!safeCallback && (safeCallback.startsWith("/ai-cleared") || safeCallback.startsWith("/ai-fluent"));
  /* Where an account goes from here, new or existing (one account, every
   * course; app/lib/existingAccount.ts). */
  const signedInNext = existingAccountNext(safeCallback, course, courseHomeFor(course));

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [touched, setTouched] = useState<{
    name?: boolean;
    email?: boolean;
    password?: boolean;
    confirm?: boolean;
  }>({});
  const [formError, setFormError] = useState("");
  /* Set instead of formError when the address already has an account. */
  const [accountExists, setAccountExists] = useState<AccountExists | null>(null);
  const [phase, setPhase] = useState<"idle" | "loading" | "success">("idle");

  /* Derived validity, kept in one block so the button and hint map cleanly against it. */
  const nameOk = name.trim().length > 0;
  const emailOk = EMAIL_RE.test(email);
  /* The same rule the server enforces (app/lib/passwordPolicy.ts). */
  const { length: ruleLength, upper: ruleUpper, special: ruleSpecial } = passwordRules(password);
  const passwordOk = passwordProblem(password) === null;
  const confirmOk = confirmPassword.length > 0 && password === confirmPassword;
  const allReady = nameOk && emailOk && passwordOk && confirmOk;

  const missingHint = useMemo(() => {
    const need: string[] = [];
    if (!nameOk) need.push("name");
    if (!emailOk) need.push("valid email");
    if (!passwordOk) need.push("strong password");
    if (!confirmOk) need.push("matching confirm");
    if (need.length === 0) return undefined;
    return `Still need: ${need.join(", ")}.`;
  }, [nameOk, emailOk, passwordOk, confirmOk]);

  const granted = phase === "success";

  const buttonState: FrontButtonState =
    phase === "loading" ? "loading" : granted ? "success" : allReady ? "idle" : "disabled";

  const showAccountExists = () =>
    setAccountExists({
      courseName: consumerCourse(course)?.name,
      signInHref: existingAccountSignIn("/login", signedInNext),
      resetHref: "/forgot-password",
    });

  const codeStep = useCodeStep("front", {
    onCreated: async (newEmail) => {
      fxRef.current?.success();
      const signedIn = await signInAfterSignup(newEmail, password);
      // Not signed in: route through /login, carrying the intended hub
      // destination (with any selected course).
      const next = signedIn
        ? signedInNext
        : `/login?registered=true&callbackUrl=${encodeURIComponent(safeCallback ?? courseHomeFor(course))}`;
      window.setTimeout(() => {
        router.push(next);
      }, 1100);
    },
    onExists: showAccountExists,
    onGone: setFormError,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setAccountExists(null);
    setTouched({ name: true, email: true, password: true, confirm: true });

    if (!allReady) {
      setFormError(missingHint ?? "Fill in everything above to carry on.");
      return;
    }

    setPhase("loading");
    fxRef.current?.flash();
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.status === 409 && data?.code === ACCOUNT_EXISTS_CODE) {
        showAccountExists();
        setPhase("idle");
        return;
      }

      if (!res.ok) {
        setFormError(data.error || "Couldn't create your account just yet. Try again?");
        setPhase("idle");
        return;
      }

      if (data?.existing === true) {
        /* Their own password for an account they already have: sign them
           in and take them on, no second account. */
        const signedIn = await signIn("credentials", { email, password, redirect: false });
        if (signedIn?.error) {
          setFormError(signedIn.code === LOGIN_LIMITED_CODE ? TOO_MANY : "Those details don't match an account.");
          setPhase("idle");
          return;
        }
        setPhase("success");
        fxRef.current?.success();
        router.push(signedInNext);
        return;
      }

      setPhase("idle");
      if (typeof data?.id !== "string") {
        setFormError("Couldn't create your account just yet. Try again?");
        return;
      }
      codeStep.begin({ id: data.id, email: email.trim() });
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Network error";
      setFormError(`Couldn't reach the server. ${detail}. If this keeps happening, email support@algorithmx.co.uk.`);
      setPhase("idle");
    }
  };

  const nameInvalid = !!touched.name && !nameOk;
  const emailInvalid = !!touched.email && email.length > 0 && !emailOk;
  const passwordInvalid = !!touched.password && password.length > 0 && !passwordOk;
  const confirmInvalid = !!touched.confirm && confirmPassword.length > 0 && !confirmOk;

  const trust: TrustItem[] = forSchool ? [
    { text: "Encrypted", icon: TRUST_ICON.lock },
    { text: "Secure session", icon: TRUST_ICON.key },
    { text: "UK GDPR aligned", icon: TRUST_ICON.shield },
  ] : [
    ...(forCourse ? [] : [{ text: "Six streams. One key." }]),
    { text: "Encrypted", icon: TRUST_ICON.lock },
    { text: "Family safe", icon: TRUST_ICON.person },
    { text: "UK GDPR aligned", icon: TRUST_ICON.shield },
  ];

  if (codeStep.pending) {
    return (
      <FrontShell
        key="code"
        mode="signup"
        school={forSchool ? { head: <>Set up your <em>account</em></>, sub: "Then you land on your classes, ready to add children." } : undefined}
        title={FLOW.code.title}
        sub={codeSub(codeStep)}
        notice={codeStep.notice}
        error={codeStep.error}
        trust={trust}
        fxRef={fxRef}
        foot={<CodeFoot step={codeStep} skin="fra" />}
      >
        <CodeForm step={codeStep} skin="fra" onSend={() => fxRef.current?.flash()} />
      </FrontShell>
    );
  }

  return (
    <FrontShell
      mode="signup"
      school={forSchool ? { head: <>Set up your <em>account</em></>, sub: "Then you land on your classes, ready to add children." } : undefined}
      title={forSchool ? "Create your account" : forCourse ? "Your seat is waiting" : "Bring AlgorithmX online"}
      sub={forSchool ? "Use the address your invite came to." : forCourse ? "Create your account with your work email, then your seat is yours." : "Create your account."}
      error={accountExists ? <AccountExistsMessage {...accountExists} /> : formError}
      trust={trust}
      fxRef={fxRef}
      foot={
        <>
          <p className="fra-switch">
            Already have an account? <a href={forSchool && safeCallback ? `/login?callbackUrl=${encodeURIComponent(safeCallback)}` : "/login"}>Log in</a>
          </p>
          <p className="fra-legal">
            <a href="/terms">Terms</a>
            <span aria-hidden="true"> · </span>
            <a href="/privacy">Privacy</a>
          </p>
        </>
      }
    >
      <form className="fra-form" method="post" onSubmit={handleSubmit} noValidate>
        <FrontField
          id="signup-name"
          label="Full name"
          type="text"
          value={name}
          onChange={setName}
          onBlur={() => setTouched((t) => ({ ...t, name: true }))}
          invalid={nameInvalid}
          fieldError={nameInvalid ? "We'll need your name." : null}
          auto="name"
          placeholder="Your full name"
          i={0}
        />
        <FrontField
          id="signup-email"
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          onBlur={() => setTouched((t) => ({ ...t, email: true }))}
          invalid={emailInvalid}
          fieldError={emailInvalid ? "That email doesn't look right." : null}
          auto="email"
          inputMode="email"
          placeholder={forSchool ? "you@yourschool.org" : forCourse ? "you@yourfirm.co.uk" : "you@example.com"}
          i={1}
        />
        <FrontField
          id="signup-password"
          label="Password"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={setPassword}
          onBlur={() => setTouched((t) => ({ ...t, password: true }))}
          invalid={passwordInvalid}
          auto="new-password"
          placeholder="Create a strong password"
          i={2}
          toggle={{ shown: showPassword, onToggle: () => setShowPassword((v) => !v), ariaShow: "Show password", ariaHide: "Hide password" }}
          after={<RuleChips rules={[[ruleLength, "8+ chars"], [ruleUpper, "Capital"], [ruleSpecial, "Special char"]]} />}
        />
        <FrontField
          id="signup-confirm"
          label="Confirm password"
          type={showConfirm ? "text" : "password"}
          value={confirmPassword}
          onChange={setConfirmPassword}
          onBlur={() => setTouched((t) => ({ ...t, confirm: true }))}
          invalid={confirmInvalid}
          fieldError={confirmInvalid ? "Those passwords don't match yet." : null}
          auto="new-password"
          placeholder="Type your password again"
          i={3}
          last
          toggle={{ shown: showConfirm, onToggle: () => setShowConfirm((v) => !v), ariaShow: "Show confirmation password", ariaHide: "Hide confirmation password" }}
        />
        <FrontButton
          state={buttonState}
          idleLabel={forSchool || forCourse ? "Create my account" : "Power on"}
          loadingLabel={forSchool ? "Creating your account…" : "Powering on…"}
          successLabel="Account ready"
          hint={missingHint}
        />
      </form>
    </FrontShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#f7f8fb" }} />}>
      <SignupPageInner />
    </Suspense>
  );
}
