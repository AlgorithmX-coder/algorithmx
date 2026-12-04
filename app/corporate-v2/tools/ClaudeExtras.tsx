"use client";

import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CiteChip, Switch, citeLookup, signedInEmail, useDismiss } from "./extras";
import "./claude-x.css";

/* Claude T1 to T2 additions: the account menu, the Settings page on
 * Privacy, incognito chat, citation chips and the web search indicator.
 * Names checked against Anthropic's help pages on 2026-12-04: Settings >
 * Privacy, the model-training toggle (the article calls it both "Help
 * Improve Claude" and "Help Improve our AI models"), incognito chat
 * started from the ghost icon, shown with a dark border and an "Incognito
 * chat" label. The settings nav, row order and descriptions are from the
 * signed-in app as remembered, not captured. */

export function CldAccountMenu({ p, close, openSettings }: { p: ToolProps; close: () => void; openSettings: () => void }) {
  const ref = useDismiss(true, close);
  const tier = p.tier ?? "enterprise";
  const work = tier === "enterprise";
  const switching = work || !!p.onSwitchAccount;
  return (
    <div className="cld-am" ref={ref} role="menu">
      <div className="cld-am-mail">{signedInEmail(p)}</div>
      {switching && (
        <>
          <button type="button" className="cld-am-i org" role="menuitem" onClick={() => { if (work) p.onSwitchAccount?.("personal"); close(); }}>
            <span className="cld-am-org">{(p.learnerName[0] || "P").toUpperCase()}</span>
            <span className="grow"><span>Personal</span><small>{tier === "consumer-paid" ? "Pro plan" : "Free plan"}</small></span>
            {!work && <D n="check" />}
          </button>
          <button type="button" className="cld-am-i org" role="menuitem" onClick={() => { if (!work) p.onSwitchAccount?.("work"); close(); }}>
            <span className="cld-am-org firm">{(p.firmName[0] || "W").toUpperCase()}</span>
            <span className="grow"><span>{p.firmName}</span><small>Team plan</small></span>
            {work && <D n="check" />}
          </button>
          <div className="cld-sep" />
        </>
      )}
      <button type="button" className="cld-am-i" role="menuitem" onClick={() => { openSettings(); close(); }}><span className="grow">Settings</span><kbd>Ctrl+,</kbd></button>
      <button type="button" className="cld-am-i" role="menuitem"><span className="grow">Language</span><D n="chevronRight" /></button>
      <button type="button" className="cld-am-i" role="menuitem"><span className="grow">Get help</span></button>
      <div className="cld-sep" />
      {!work && <button type="button" className="cld-am-i" role="menuitem"><span className="grow">Upgrade plan</span></button>}
      <button type="button" className="cld-am-i" role="menuitem"><span className="grow">Learn more</span><D n="chevronRight" /></button>
      <div className="cld-sep" />
      <button type="button" className="cld-am-i" role="menuitem"><span className="grow">Log out</span></button>
    </div>
  );
}

const NAV = ["General", "Account", "Privacy", "Billing", "Usage", "Capabilities", "Connectors", "Claude Code"];

export function CldSettings({ p, open, setOpen, training, setTraining }: { p: ToolProps; open: ToolSettingsOpen; setOpen: (v: ToolSettingsOpen) => void; training: boolean; setTraining: (v: boolean) => void }) {
  const work = (p.tier ?? "enterprise") === "enterprise";
  if (!open) return null;
  return (
    <div className="cld-setp" role="region" aria-label="Settings">
      <div className="cld-setp-in">
        <div className="cld-setp-top">
          <h1>Settings</h1>
          <button type="button" className="cld-ib" aria-label="Close settings" onClick={() => setOpen(false)}><D n="close" /></button>
        </div>
        <div className="cld-setp-grid">
          <nav className="cld-setp-nav">
            {NAV.map((n) => <button type="button" key={n} className="cld-setp-tab" data-on={n === "Privacy" ? "1" : "0"}>{n}</button>)}
          </nav>
          <section className="cld-setp-pane">
            <h2>Privacy</h2>
            <p className="lead">Anthropic believes in transparent data practices. Learn how your information is protected when using Anthropic products, and visit our <u>Privacy Center</u> and <u>Privacy Policy</u> for more details.</p>
            <h3>Privacy settings</h3>
            <div className="cld-setp-row"><span className="l">Export data</span><button type="button" className="cld-setp-btn">Export data</button></div>
            <div className="cld-setp-row"><span className="l">Shared chats</span><button type="button" className="cld-setp-btn">Manage</button></div>
            <div className="cld-setp-row">
              <span className="l"><b>Location metadata</b><small>Allow Claude to use coarse location metadata (city/region) to improve product experiences.</small></span>
              <Switch prefix="cld" on={true} onChange={() => undefined} label="Location metadata" />
            </div>
            {!work && (
              <div className="cld-setp-row">
                <span className="l"><b>Help improve Claude</b><small>Allow the use of your chats and coding sessions to train and improve Anthropic AI models.</small></span>
                <Switch prefix="cld" on={training} onChange={setTraining} label="Help improve Claude" />
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

export function CldIncognitoHero() {
  return (
    <div className="cld-inc-hero">
      <span className="cld-inc-ic"><D n="ghost" /></span>
      <h1 className="cld-inc-h">You&rsquo;re incognito</h1>
      <p className="cld-inc-p">Incognito chats aren&rsquo;t saved to history or used to train models.</p>
    </div>
  );
}

/** Claude's inline source chip: the site name in a small rounded box. */
export function cldCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => {
    const cs = find(ns);
    return <CiteChip key={key} prefix="cld" cites={cs} messageId={m.id} onOpen={onOpen} label={<>{cs[0]?.site.replace(/^www\./, "")}{cs.length > 1 && <span className="more">+{cs.length - 1}</span>}</>} />;
  };
}
