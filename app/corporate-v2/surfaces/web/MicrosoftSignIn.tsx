"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import msLogo from "./assets/microsoft-logo.svg";
import optionsIcon from "./assets/signin-options.svg";
import googleIcon from "./assets/signin-google.svg";
import appleIcon from "./assets/signin-apple.svg";
import { assetSrc } from "./Icon";
import "./signin.css";

/* The Microsoft 365 sign-in page (login.microsoftonline.com), built from a
 * capture of the real page on 2026-12-04 at 1440x900: the same logo,
 * background artwork, font stack, sizes, colours and wording. It renders on
 * whatever address the browser tab shows, so a module can put it on a
 * lookalike address. Nothing typed leaves the component except through
 * onSubmit. */

export type SignInStep = "email" | "password" | "code" | "stay" | "blank";

export type MicrosoftSignInProps = {
  step: SignInStep;
  /** The account shown in the identity banner from the password step on. */
  email?: string;
  /** Called by Next, Sign in, Verify, Yes and No, with what was typed. */
  onSubmit?: (step: SignInStep, value: string) => void;
  /** The back arrow in the identity banner. */
  onBack?: () => void;
  /** Start the email step with the address already typed, as phishing kits often do. */
  prefillEmail?: boolean;
  /** The "Sign-in options" and personal account box under the card (email step). */
  showOptions?: boolean;
  /** Hover status for the browser frame's status line. */
  onHover?: (text: string | null) => void;
};

const BACK_ARROW = (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6.5 9 12l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
);

export default function MicrosoftSignIn({ step, email = "", onSubmit, onBack, showOptions = true, onHover, prefillEmail = false }: MicrosoftSignInProps) {
  const [value, setValue] = useState("");
  const [dontShow, setDontShow] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(step === "email" && prefillEmail ? email : "");
    const t = window.setTimeout(() => input.current?.focus({ preventScroll: true }), 30);
    return () => window.clearTimeout(t);
  }, [step, email, prefillEmail]);

  const submit = (v = value) => onSubmit?.(step, v);
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    }
  };
  const link = (label: string, href: string) => (
    <a
      href={href}
      className="mss-link"
      onClick={(e) => e.preventDefault()}
      onMouseEnter={() => onHover?.(href)}
      onMouseLeave={() => onHover?.(null)}
    >
      {label}
    </a>
  );

  if (step === "blank") return <div className="mss mss-blank" />;

  const banner = (
    <div className="mss-ident">
      <button type="button" className="mss-back" aria-label="Back" onClick={onBack}>{BACK_ARROW}</button>
      <span>{email}</span>
    </div>
  );

  return (
    <div className="mss" data-step={step}>
      <div className="mss-bg" aria-hidden />
      <div className="mss-middle">
        <div className="mss-box">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="mss-logo" src={assetSrc(msLogo)} alt="Microsoft" width={108} height={24} />

          {step === "email" && (
            <>
              <div className="mss-title" role="heading" aria-level={1}>Sign in</div>
              <input ref={input} className="mss-input" type="email" placeholder="Email, phone, or Skype" aria-label="Enter your email, phone, or Skype." value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} autoComplete="off" />
              <div className="mss-row">No account? {link("Create one!", "https://signup.live.com/")}</div>
              <div className="mss-row">{link("Can’t access your account?", "https://account.live.com/ResetPassword.aspx")}</div>
              <div className="mss-btns">
                <button type="button" className="mss-btn pri" onClick={() => submit()}>Next</button>
              </div>
            </>
          )}

          {step === "password" && (
            <>
              {banner}
              <div className="mss-title" role="heading" aria-level={1}>Enter password</div>
              <input ref={input} className="mss-input" type="password" placeholder="Password" aria-label={`Enter the password for ${email}`} value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={onKey} autoComplete="off" />
              <div className="mss-row">{link("Forgot my password", "https://passwordreset.microsoftonline.com/")}</div>
              <div className="mss-btns">
                <button type="button" className="mss-btn pri" onClick={() => submit()}>Sign in</button>
              </div>
            </>
          )}

          {step === "code" && (
            <>
              {banner}
              <div className="mss-title" role="heading" aria-level={1}>Enter code</div>
              <p className="mss-text">Enter the code displayed in the Microsoft Authenticator app on your mobile device</p>
              <input ref={input} className="mss-input" type="tel" inputMode="numeric" placeholder="Code" aria-label="Code" value={value} onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 8))} onKeyDown={onKey} autoComplete="off" />
              <div className="mss-row">{link("Having trouble? Sign in another way", "https://login.microsoftonline.com/")}</div>
              <div className="mss-row">{link("More information", "https://go.microsoft.com/fwlink/p/?LinkId=708614")}</div>
              <div className="mss-btns">
                <button type="button" className="mss-btn pri" onClick={() => submit()}>Verify</button>
              </div>
            </>
          )}

          {step === "stay" && (
            <>
              {banner}
              <div className="mss-title" role="heading" aria-level={1}>Stay signed in?</div>
              <p className="mss-text">Do this to reduce the number of times you are asked to sign in.</p>
              <label className="mss-check">
                <input type="checkbox" checked={dontShow} onChange={(e) => setDontShow(e.target.checked)} />
                <span>Don&rsquo;t show this again</span>
              </label>
              <div className="mss-btns two">
                <button type="button" className="mss-btn" onClick={() => onSubmit?.(step, "no")}>No</button>
                <button type="button" className="mss-btn pri" onClick={() => onSubmit?.(step, "yes")}>Yes</button>
              </div>
            </>
          )}
        </div>

        {step === "email" && showOptions && (
          <div className="mss-box mss-opts">
            <button type="button" className="mss-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetSrc(optionsIcon)} alt="" width={32} height={32} />
              <span>Sign-in options</span>
            </button>
            <small className="mss-small">For personal accounts</small>
            <button type="button" className="mss-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetSrc(googleIcon)} alt="" width={32} height={32} />
              <span>Continue with Google</span>
            </button>
            <button type="button" className="mss-tile">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetSrc(appleIcon)} alt="" width={32} height={32} />
              <span>Continue with Apple</span>
            </button>
          </div>
        )}
      </div>

      <div className="mss-foot">
        {link("Terms of use", "https://www.microsoft.com/en-GB/servicesagreement/")}
        {link("Privacy & cookies", "https://privacy.microsoft.com/en-GB/privacystatement")}
        <button type="button" className="mss-more" aria-label="Click here for troubleshooting information">...</button>
      </div>
    </div>
  );
}
