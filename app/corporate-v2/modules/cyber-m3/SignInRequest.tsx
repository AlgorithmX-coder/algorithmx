"use client";

/* The window Outlook for Windows opens to sign in, at the number-matching
 * step: Microsoft's sign-in card (logo, account, "Approve sign in
 * request", the number to type into Authenticator) in a plain Windows 11
 * window with only a Close button. The card's look is the captured
 * Microsoft sign-in page's (surfaces/web/MicrosoftSignIn.tsx and its
 * signin.css values); the wording is Microsoft's number-matching screen as
 * shown on Microsoft Learn ("How number matching works in MFA push
 * notifications"). No capture of this exact window exists: see the
 * builder's report for the guesses. */

import msLogo from "@/app/corporate-v2/surfaces/web/assets/microsoft-logo.svg";
import { assetSrc } from "@/app/corporate-v2/surfaces/web/Icon";
import { Caption } from "@/app/corporate-v2/inbox/icons";

export function SignInRequest({ account, number, onClose }: { account: string; number: string; onClose?: () => void }) {
  return (
    <div className="cm3-wam" role="dialog" aria-label="Sign in to your account">
      <div className="cm3-wam-bar">
        <span>Sign in to your account</span>
        <button type="button" className="cm3-wam-x" aria-label="Close" onClick={onClose}>
          <Caption.close />
        </button>
      </div>
      <div className="cm3-wam-card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="cm3-wam-logo" src={assetSrc(msLogo)} alt="Microsoft" width={108} height={24} />
        <div className="cm3-wam-ident">{account}</div>
        <div className="cm3-wam-title" role="heading" aria-level={1}>
          Approve sign in request
        </div>
        <p className="cm3-wam-text">Open your Authenticator app, and enter the number shown to sign in.</p>
        <div className="cm3-wam-num" aria-label={`Number ${number}`}>
          {number}
        </div>
        <p className="cm3-wam-text">No numbers in your app? Make sure to upgrade to the latest version.</p>
        <div className="cm3-wam-row">
          <a href="https://login.microsoftonline.com/" className="cm3-wam-link" onClick={(e) => e.preventDefault()}>
            I can&rsquo;t use my Microsoft Authenticator app right now
          </a>
        </div>
        <div className="cm3-wam-row">
          <a href="https://go.microsoft.com/fwlink/p/?LinkId=708614" className="cm3-wam-link" onClick={(e) => e.preventDefault()}>
            More information
          </a>
        </div>
      </div>
    </div>
  );
}
