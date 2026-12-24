"use client";

/* Signing in on the practice web: Northfield HR's sign-in page (password,
 * a forced change to a new one, then the number to match on the phone),
 * and a lookalike sign-in page that a scam email's link opens. The
 * lookalike is deliberately generic, not a copy of any real company's
 * page, and keeps nothing: once someone signs in on it, it says what
 * would have happened. */

import "./secure.css";
import { useSim } from "../../ctx";
import type { EdgeTab } from "../state";

const NfMark = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
    <rect x="1" y="1" width="14" height="14" rx="3" fill="#1f4e79" />
    <text x="8" y="11.2" textAnchor="middle" fontSize="7.5" fontWeight="700" fill="#fff" fontFamily="Segoe UI, sans-serif">
      N
    </text>
  </svg>
);

/* A real password box makes the learner's own Chrome or Edge offer to save
 * what was typed ("Save password?"), over the lesson, with the practice
 * site's address as the username. These boxes are ordinary text boxes
 * drawn as dots instead, which browsers leave alone. A browser that cannot
 * draw the dots gets a real password box. */
const DOTS = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("-webkit-text-security", "disc");
const secret = DOTS ? ({ type: "text", "data-secret": "", autoCapitalize: "off", autoCorrect: "off", spellCheck: false, "data-lpignore": "true", "data-1p-ignore": "true", "data-form-type": "other" } as const) : ({ type: "password" } as const);

const keys = (submit: () => void) => (e: React.KeyboardEvent) => {
  e.stopPropagation();
  if (e.key === "Enter") submit();
};

export function HrSignIn({ id }: { id: string }) {
  const { ctl, s } = useSim();
  const sc = ctl.edge.secure;
  const x = sc.signin(id);
  if (!x) return null;
  const forced = !!s.web.account?.mustChange;
  const prompt = x.promptId ? (s.web.mfa ?? []).find((p) => p.id === x.promptId) : undefined;
  return (
    <div className="sec-hr" data-sim="hr.signin.page" data-stage={x.stage}>
      <div className="sec-hr-card">
        <div className="sec-hr-brand">
          <NfMark />
          <b>Northfield Supplies</b>
          <span>HR</span>
        </div>
        {x.stage === "password" && (
          <>
            <h1>Sign in</h1>
            <div className="sec-hr-who">jordan.miles@northfieldsupplies.example</div>
            <label className="sec-label" htmlFor={`${id}-pw`}>
              Password
            </label>
            <input id={`${id}-pw`} className="sec-input" {...secret} autoComplete="off" data-sim="hr.signin.password" value={x.password} onChange={(e) => sc.setField(id, "password", e.target.value)} onKeyDown={keys(() => sc.submitPassword(id))} />
            {x.error && (
              <p className="sec-error" role="alert" data-sim="hr.signin.error">
                {x.error}
              </p>
            )}
            <div className="sec-row">
              <button type="button" className="sec-link" data-sim="hr.signin.changeLink" onClick={() => sc.startChange(id)}>
                Change your password
              </button>
              <button type="button" className="sec-btn" data-sim="hr.signin.submit" onClick={() => sc.submitPassword(id)}>
                Sign in
              </button>
            </div>
          </>
        )}
        {x.stage === "change" && (
          <>
            <h1>{forced ? "Your password needs changing" : "Change your password"}</h1>
            <p className="sec-lead">{forced ? "You are still on the password IT gave you. Choose your own before you go on." : "Choose a new password."} Three random words make a strong one that is easy to remember.</p>
            <label className="sec-label" htmlFor={`${id}-cur`}>
              Current password
            </label>
            <input id={`${id}-cur`} className="sec-input" {...secret} autoComplete="off" data-sim="hr.change.current" value={x.current} onChange={(e) => sc.setField(id, "current", e.target.value)} onKeyDown={keys(() => sc.submitChange(id))} />
            <label className="sec-label" htmlFor={`${id}-new`}>
              New password
            </label>
            <input id={`${id}-new`} className="sec-input" {...secret} autoComplete="off" data-sim="hr.change.next" value={x.next} onChange={(e) => sc.setField(id, "next", e.target.value)} onKeyDown={keys(() => sc.submitChange(id))} />
            <label className="sec-label" htmlFor={`${id}-again`}>
              Confirm new password
            </label>
            <input id={`${id}-again`} className="sec-input" {...secret} autoComplete="off" data-sim="hr.change.confirm" value={x.confirm} onChange={(e) => sc.setField(id, "confirm", e.target.value)} onKeyDown={keys(() => sc.submitChange(id))} />
            {x.error && (
              <p className="sec-error" role="alert" data-sim="hr.change.error">
                {x.error}
              </p>
            )}
            <div className="sec-row">
              {!forced ? (
                <button type="button" className="sec-link" data-sim="hr.change.back" onClick={() => sc.backToSignIn(id)}>
                  Back
                </button>
              ) : (
                <span />
              )}
              <button type="button" className="sec-btn" data-sim="hr.change.submit" onClick={() => sc.submitChange(id)}>
                Change password
              </button>
            </div>
          </>
        )}
        {x.stage === "again" && (
          <>
            <h1>Password changed</h1>
            <p className="sec-lead">Your new password is set. Sign in with it now.</p>
            <div className="sec-row">
              <span />
              <button type="button" className="sec-btn" data-sim="hr.signin.again" onClick={() => sc.backToSignIn(id)}>
                Sign in
              </button>
            </div>
          </>
        )}
        {x.stage === "mfa" && (
          <>
            <h1>Approve sign-in request</h1>
            <div className="sec-hr-who">jordan.miles@northfieldsupplies.example</div>
            <p className="sec-lead">Open your Authenticator app, and enter the number shown to sign in.</p>
            <div className="sec-number" data-sim="hr.signin.number">
              {prompt?.number ?? ""}
            </div>
            <p className="sec-wait">Waiting for you to approve it on your phone...</p>
          </>
        )}
        {x.stage === "done" && (
          <>
            <h1>Signed in</h1>
            <p className="sec-lead">Taking you to Northfield HR...</p>
          </>
        )}
        <p className="sec-practice">Practice computer: make passwords up here. Never type a real one.</p>
      </div>
    </div>
  );
}

export function FakeSignIn({ id, tab }: { id: string; tab: EdgeTab }) {
  const { ctl } = useSim();
  const sc = ctl.edge.secure;
  const x = sc.fake(id);
  void tab;
  if (!x) return null;
  const host = x.url.replace(/^https?:\/\//, "").split("/")[0];
  if (x.stage === "caught")
    return (
      <div className="sec-fake" data-sim="fake.caught">
        <div className="sec-caught" role="alert">
          <h1>Stop: this was a fake page</h1>
          <p>
            Look at the address bar: <b>{host}</b>. That is not Microsoft, and not Northfield. Anyone can make a page look like a sign-in page, padlock and all.
          </p>
          <p>On a real scam page, the password you typed would now be with whoever sent the email. They could read your email, send emails as you, and get into the company&apos;s files.</p>
          <p>
            <b>This practice page kept nothing.</b> If it ever happens at work, close the page, tell IT straight away, and change your password.
          </p>
        </div>
      </div>
    );
  return (
    <div className="sec-fake" data-sim="fake.page">
      <div className="sec-fake-card">
        <div className="sec-fake-logo" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <h1>{x.stage === "email" ? "Sign in" : "Enter password"}</h1>
        <p className="sec-fake-sub">to keep your Microsoft 365 password</p>
        {x.stage === "email" ? (
          <>
            <input className="sec-fake-input" placeholder="Email address" autoComplete="off" spellCheck={false} data-sim="fake.email" onChange={() => sc.fakeTyped(id, "email")} onKeyDown={keys(() => sc.fakeNext(id))} />
            <div className="sec-row">
              <span />
              <button type="button" className="sec-fake-btn" data-sim="fake.next" onClick={() => sc.fakeNext(id)}>
                Next
              </button>
            </div>
          </>
        ) : (
          <>
            <input className="sec-fake-input" {...secret} placeholder="Password" autoComplete="off" data-sim="fake.password" onChange={() => sc.fakeTyped(id, "password")} onKeyDown={keys(() => sc.fakeSubmit(id))} />
            <div className="sec-row">
              <span />
              <button type="button" className="sec-fake-btn" data-sim="fake.signin" onClick={() => sc.fakeSubmit(id)}>
                Sign in
              </button>
            </div>
          </>
        )}
        <p className="sec-fake-foot">Your password expires today. Sign in within 24 hours to keep access to your email.</p>
      </div>
    </div>
  );
}
