"use client";

/* Jordan's phone, on the desk beside the screen, with an Authenticator app
 * (generic, in the style of the real ones): a sign-in request asks for the
 * number the sign-in page shows, with "No, it's not me" and "Yes". Shown
 * only when a step puts the phone on the desk (s.web.phone). */

import "./phone.css";
import { useSim } from "./ctx";

const hm = (ms: number) => {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export function PhonePanel() {
  const { ctl, s, clock } = useSim();
  if (!s.web.phone) return null;
  const sc = ctl.edge.secure;
  const p = sc.waiting();
  const done = p ? undefined : sc.lastAnswered();
  return (
    <aside className="w11-phone" data-sim="phone" aria-label="Your phone" onPointerDown={(e) => e.stopPropagation()}>
      <div className="w11-phone-body">
        <div className="w11-phone-status">
          <span>{hm(clock)}</span>
          <span aria-hidden="true" className="w11-phone-bars">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="w11-phone-app">
          <div className="w11-phone-apphead">
            <span className="w11-phone-appicon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 20 20">
                <path d="M10 1.8 3.5 4.4v4.8c0 4.1 2.7 7.6 6.5 8.9 3.8-1.3 6.5-4.8 6.5-8.9V4.4z" fill="#fff" />
                <path d="m7 10 2.2 2.2L13.4 8" fill="none" stroke="#2b5797" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <b>Authenticator</b>
          </div>
          {p ? (
            <div className="w11-phone-ask" data-sim="phone.prompt" data-kind={p.kind}>
              <b className="w11-phone-q">Are you trying to sign in?</b>
              <span className="w11-phone-org">{p.app}</span>
              <span className="w11-phone-acct">jordan.miles@northfieldsupplies.example</span>
              <span className="w11-phone-where">{p.place}</span>
              <label className="w11-phone-label" htmlFor="w11-phone-num">
                Enter the number shown to sign in.
              </label>
              <input
                id="w11-phone-num"
                className="w11-phone-num"
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                data-sim="phone.number"
                value={p.typed ?? ""}
                onChange={(e) => sc.setTyped(p.id, e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") sc.answer(p.id, "yes", p.typed ?? "");
                }}
              />
              <div className="w11-phone-acts">
                <button type="button" className="w11-phone-no" data-sim="phone.deny" onClick={() => sc.answer(p.id, "no", "")}>
                  No, it&apos;s not me
                </button>
                <button type="button" className="w11-phone-yes" data-sim="phone.approve" onClick={() => sc.answer(p.id, "yes", p.typed ?? "")}>
                  Yes
                </button>
              </div>
            </div>
          ) : done ? (
            <div className="w11-phone-done" data-sim="phone.result" data-answer={done.answer}>
              <b>{done.answer === "approved" ? "Sign-in approved" : done.answer === "denied" ? "Sign-in denied" : "Number didn't match"}</b>
              <span>{done.answer === "approved" ? "You can go back to your computer." : done.answer === "denied" ? "Nobody got in. If it was not you, tell IT." : "Sign-in denied. Try again, and type the number your screen shows."}</span>
            </div>
          ) : (
            <div className="w11-phone-idle" data-sim="phone.idle">
              <div className="w11-phone-acc">
                <b>Northfield Supplies</b>
                <span>jordan.miles@northfieldsupplies.example</span>
              </div>
              <span className="w11-phone-hint">Sign-in requests show here.</span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
