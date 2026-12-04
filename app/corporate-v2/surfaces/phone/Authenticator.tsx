"use client";

/* Microsoft Authenticator for iOS: the accounts list under its blue bar,
 * and the sign-in request that opens over it.
 *
 * Built from Microsoft's own published screenshots:
 * - App Store listing (Dec 2026): blue bar with menu, "Authenticator",
 *   search and add; account rows with the person glyph, the account name
 *   and address, six-digit codes; tab bar "Authenticator" / "Verified IDs";
 *   lock screen notification "TIME SENSITIVE / Approve sign-in?"; the
 *   pick-a-number request "Approve sign-in? / Tap the correct number to
 *   sign in." with three numbers and Deny.
 * - Microsoft Learn, "Use additional context in Authenticator
 *   notifications": the iOS type-the-number request "Are you trying to
 *   sign in?", organisation, account, "Enter the number shown to sign in.",
 *   App, Location, an Apple Maps view, the entry field, "No, it's not me"
 *   and "Yes", over the number pad; and the older "Approve sign-in?" with
 *   Deny and Approve. */

import { useEffect, useState } from "react";
import { Glyph } from "./icons";
import { KEY_LETTERS } from "./logic";

export type AuthAccount = { id: string; name: string; email: string; code?: string };

export type AuthRequest = {
  /** Change the id for each new request: the entry field clears. */
  id?: string;
  /** "type" = number matching, typed. This is the one modules use:
   *  Microsoft moved every Authenticator push to number matching in 2023.
   *  "pick" and "approve" are older forms, kept in the code: "pick" = tap
   *  one of three numbers (passwordless phone sign-in as first shipped);
   *  "approve" = Approve / Deny with no number. */
  mode: "type" | "pick" | "approve";
  /** The organisation or account name, as the account is listed. */
  org: string;
  account: string;
  /** Additional context, when the firm turns it on. */
  app?: string;
  location?: string;
  /** Show the Apple Maps view of the location. */
  map?: boolean;
  /** pick mode: the three numbers offered, and the device line. */
  choices?: string[];
  from?: string;
};

function MapView({ place }: { place: string }) {
  return (
    <div className="iph-au-map" aria-hidden="true">
      <svg viewBox="0 0 200 70" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <rect width="200" height="70" fill="#F2EFE9" />
        <path d="M128 0c-6 14 4 22 0 34s-18 18-14 36h86V0z" fill="#AAD3F2" />
        <path d="M0 52c22-6 40 4 64-2s30-14 50-8" fill="none" stroke="#C8E6B4" strokeWidth="9" />
        <path d="M0 22h200M40 0v70M86 0l20 70M0 60l130-40" fill="none" stroke="#fff" strokeWidth="2.4" />
        <path d="M0 40c30 0 60-12 100-12s60 14 100 10" fill="none" stroke="#F7D16B" strokeWidth="2.6" />
        <rect x="52" y="13" width="14" height="9" rx="1.5" fill="#2E8B57" />
        <text x="54.5" y="20" fontSize="6" fontWeight="700" fill="#fff" fontFamily="Arial">M4</text>
      </svg>
      <span className="iph-au-place">{place}</span>
      <span className="iph-au-maps">Maps</span>
      <span className="iph-au-legal">Legal</span>
    </div>
  );
}

function NumberPad({ onKey, onDelete }: { onKey: (d: string) => void; onDelete: () => void }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  return (
    <div className="iph-numpad" aria-label="Number pad">
      {keys.map((k) => (
        <button key={k} type="button" className="iph-numkey" onClick={() => onKey(k)}>
          <b>{k}</b>
          <small>{KEY_LETTERS[k]}</small>
        </button>
      ))}
      <span />
      <button type="button" className="iph-numkey" onClick={() => onKey("0")}>
        <b>0</b>
      </button>
      <button type="button" className="iph-numkey iph-numkey-del" aria-label="Delete" onClick={onDelete}>
        <Glyph.backspace s={20} />
      </button>
    </div>
  );
}

export function Authenticator({
  accounts,
  request,
  onApprove,
  onDeny,
}: {
  accounts: AuthAccount[];
  /** A sign-in request waiting for an answer. Null shows the list alone. */
  request?: AuthRequest | null;
  /** Yes / Approve, or a number tapped. Carries the number typed or picked. */
  onApprove?: (number?: string) => void;
  /** "No, it's not me" / Deny. */
  onDeny?: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [focus, setFocus] = useState(true);
  const r = request ?? null;
  const rid = r ? r.id ?? `${r.mode}|${r.org}|${r.account}` : "";
  useEffect(() => {
    setTyped("");
    setFocus(true);
  }, [rid]);
  const showPad = r?.mode === "type" && focus;

  return (
    <div className="iph-au">
      <div className="iph-au-bar">
        <span className="iph-au-ic" aria-hidden="true">
          <Glyph.hamburger s={17} />
        </span>
        <b>Authenticator</b>
        <span className="iph-au-ic" aria-hidden="true">
          <Glyph.search s={15} />
        </span>
        <span className="iph-au-ic" aria-hidden="true">
          <Glyph.plus s={14} />
        </span>
      </div>
      <div className="iph-au-list">
        {accounts.map((a) => (
          <div key={a.id} className="iph-au-row">
            <span className="iph-au-person">
              <Glyph.personOutline s={15} />
            </span>
            <span className="iph-au-who">
              <b>{a.name}</b>
              <small>{a.email}</small>
              {a.code && (
                <span className="iph-au-code">
                  {a.code}
                  <i>14</i>
                </span>
              )}
            </span>
            <Glyph.chevronRight s={9} style={{ color: "#8e8e93" }} />
          </div>
        ))}
      </div>
      <div className="iph-au-tabs" aria-hidden="true">
        <span data-on="true">
          <Glyph.house s={17} />
          Authenticator
        </span>
        <span>
          <Glyph.idCard s={17} />
          Verified IDs
        </span>
      </div>

      {r && (
        <div className="iph-au-dim" data-pad={showPad}>
          <div className="iph-alert" role="alertdialog" aria-label={r.mode === "type" ? "Are you trying to sign in?" : "Approve sign-in?"} data-mode={r.mode}>
            {r.mode === "type" && (
              <>
                <div className="iph-alert-body iph-alert-left">
                  <b className="iph-alert-title">Are you trying to sign in?</b>
                  <span>{r.org}</span>
                  <span>{r.account}</span>
                  <span className="iph-alert-gap">Enter the number shown to sign in.</span>
                  {r.app && (
                    <span className="iph-alert-field">
                      <b>App</b>
                      {r.app}
                    </span>
                  )}
                  {r.location && (
                    <span className="iph-alert-field">
                      <b>Location</b>
                      {r.location}
                    </span>
                  )}
                </div>
                {r.map && r.location && <MapView place={r.location.split(",")[0]} />}
                <div className="iph-alert-input">
                  <button type="button" className="iph-alert-field-in" data-focus={focus} onClick={() => setFocus(true)}>
                    {typed ? <span>{typed}</span> : <span className="iph-ph">Enter number</span>}
                    {focus && <i className="iph-caret" />}
                  </button>
                </div>
                <div className="iph-alert-btns">
                  <button type="button" className="iph-alert-red" onClick={() => onDeny?.()}>
                    No, it&rsquo;s not me
                  </button>
                  <button type="button" className="iph-alert-blue" data-bold="true" onClick={() => onApprove?.(typed)} disabled={!typed}>
                    Yes
                  </button>
                </div>
              </>
            )}
            {r.mode === "approve" && (
              <>
                <div className="iph-alert-body iph-alert-left">
                  <b className="iph-alert-title">Approve sign-in?</b>
                  <span>{r.org}</span>
                  <span>{r.account}</span>
                  {r.app && (
                    <span className="iph-alert-field iph-alert-gap">
                      <b>App</b>
                      {r.app}
                    </span>
                  )}
                  {r.location && (
                    <span className="iph-alert-field">
                      <b>Location</b>
                      {r.location}
                    </span>
                  )}
                </div>
                {r.map && r.location && <MapView place={r.location.split(",")[0]} />}
                <div className="iph-alert-btns">
                  <button type="button" className="iph-alert-red" onClick={() => onDeny?.()}>
                    Deny
                  </button>
                  <button type="button" className="iph-alert-blue" data-bold="true" onClick={() => onApprove?.()}>
                    Approve
                  </button>
                </div>
              </>
            )}
            {r.mode === "pick" && (
              <>
                <div className="iph-alert-body">
                  <b className="iph-alert-title">Approve sign-in?</b>
                  <span>Tap the correct number to sign in.</span>
                  <span className="iph-alert-gap iph-alert-lefttext">{r.account}</span>
                  {r.from && <span className="iph-alert-lefttext">{r.from}</span>}
                </div>
                <div className="iph-alert-stack">
                  {(r.choices ?? []).map((c) => (
                    <button key={c} type="button" className="iph-alert-blue" onClick={() => onApprove?.(c)}>
                      {c}
                    </button>
                  ))}
                  <button type="button" className="iph-alert-red" onClick={() => onDeny?.()}>
                    Deny
                  </button>
                </div>
              </>
            )}
          </div>
          {showPad && (
            <NumberPad
              onKey={(d) => setTyped((t) => (t.length >= 3 ? t : t + d))}
              onDelete={() => setTyped((t) => t.slice(0, -1))}
            />
          )}
        </div>
      )}
    </div>
  );
}
