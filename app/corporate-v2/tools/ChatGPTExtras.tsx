"use client";

import { useState } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CiteChip, Switch, citeLookup, faviconFor, signedInEmail, useDismiss } from "./extras";
import "./chatgpt-x.css";

/* ChatGPT T1 to T2 additions: the account menu, the Settings dialog on
 * Data controls with the "Model improvement" dialog, the Temporary Chat
 * screen, the citation pills, the Sources button and the Search chip.
 * Setting names verified against help.openai.com (Data controls FAQ and
 * Temporary Chat FAQ, 2026-12-04): "Settings", "Data controls", "Improve
 * the model for everyone", "Temporary chat", 30 days. The other tab names
 * and row labels are from the signed-in app as remembered, not captured. */

export function GptAccountMenu({ p, close, openSettings }: { p: ToolProps; close: () => void; openSettings: () => void }) {
  const ref = useDismiss(true, close);
  const tier = p.tier ?? "enterprise";
  const work = tier === "enterprise";
  const switching = work || !!p.onSwitchAccount;
  return (
    <div className="gpt-am" ref={ref} role="menu">
      <div className="gpt-am-mail"><D n="user" /><span>{signedInEmail(p)}</span></div>
      {switching && (
        <>
          <div className="gpt-am-sep" />
          <div className="gpt-am-h">Workspaces</div>
          <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { if (work) p.onSwitchAccount?.("personal"); close(); }}>
            <span className="gpt-am-ws">{(p.learnerName[0] || "P").toUpperCase()}</span>
            <span className="grow">Personal account</span>
            {!work && <D n="check" />}
          </button>
          <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { if (!work) p.onSwitchAccount?.("work"); close(); }}>
            <span className="gpt-am-ws firm">{(p.firmName[0] || "W").toUpperCase()}</span>
            <span className="grow">{p.firmName}</span>
            {work && <D n="check" />}
          </button>
        </>
      )}
      <div className="gpt-am-sep" />
      {!work && <button type="button" className="gpt-am-i" role="menuitem"><D n="gem" /><span className="grow">Upgrade plan</span></button>}
      <button type="button" className="gpt-am-i" role="menuitem"><D n="sliders" /><span className="grow">Personalization</span></button>
      <button type="button" className="gpt-am-i" role="menuitem" onClick={() => { openSettings(); close(); }}><D n="settings" /><span className="grow">Settings</span></button>
      <div className="gpt-am-sep" />
      <button type="button" className="gpt-am-i" role="menuitem"><D n="help" /><span className="grow">Help</span><D n="chevronRight" className="tail" /></button>
      <button type="button" className="gpt-am-i" role="menuitem"><D n="logout" /><span className="grow">Log out</span></button>
    </div>
  );
}

const TABS: { id: string; label: string; icon: string }[] = [
  { id: "general", label: "General", icon: "settings" },
  { id: "notifications", label: "Notifications", icon: "bell" },
  { id: "personalization", label: "Personalization", icon: "sliders" },
  { id: "apps", label: "Apps", icon: "apps" },
  { id: "data", label: "Data controls", icon: "database" },
  { id: "security", label: "Security", icon: "lock" },
  { id: "account", label: "Account", icon: "user" },
];

export function GptSettings({ p, open, setOpen, training, setTraining }: { p: ToolProps; open: ToolSettingsOpen; setOpen: (v: ToolSettingsOpen) => void; training: boolean; setTraining: (v: boolean) => void }) {
  const [improve, setImprove] = useState(false);
  const work = (p.tier ?? "enterprise") === "enterprise";
  if (!open) return null;
  return (
    <div className="gpt-dim" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="gpt-set" role="dialog" aria-label="Settings">
        <nav className="gpt-set-nav">
          <button type="button" className="gpt-ib gpt-set-x" aria-label="Close" onClick={() => setOpen(false)}><D n="close" /></button>
          {TABS.map((t) => (
            <button type="button" key={t.id} className="gpt-set-tab" data-on={t.id === "data" ? "1" : "0"}>
              <D n={t.icon} /><span>{t.label}</span>
            </button>
          ))}
        </nav>
        <section className="gpt-set-pane">
          <h2>Data controls</h2>
          {!work && (
            <button type="button" className="gpt-set-row link" onClick={() => setImprove(true)}>
              <span>Improve the model for everyone</span>
              <span className="v">{training ? "On" : "Off"}<D n="chevronRight" /></span>
            </button>
          )}
          <div className="gpt-set-row"><span>Shared links</span><button type="button" className="gpt-set-btn">Manage</button></div>
          <div className="gpt-set-row"><span>Archived chats</span><button type="button" className="gpt-set-btn">Manage</button></div>
          <div className="gpt-set-row"><span>Archive all chats</span><button type="button" className="gpt-set-btn">Archive all</button></div>
          <div className="gpt-set-row"><span>Delete all chats</span><button type="button" className="gpt-set-btn red">Delete all</button></div>
          {!work && <div className="gpt-set-row"><span>Export data</span><button type="button" className="gpt-set-btn">Export</button></div>}
        </section>
        {improve && (
          <div className="gpt-dim inner" onMouseDown={(e) => { if (e.target === e.currentTarget) setImprove(false); }}>
            <div className="gpt-mi-dlg" role="dialog" aria-label="Model improvement">
              <div className="gpt-mi-head">
                <h3>Model improvement</h3>
                <button type="button" className="gpt-ib" aria-label="Close" onClick={() => setImprove(false)}><D n="close" /></button>
              </div>
              <div className="gpt-mi-row">
                <div>
                  <b>Improve the model for everyone</b>
                  <p>Allow your content to be used to train our models, which makes ChatGPT better for you and everyone who uses it. We take steps to protect your privacy. <u>Learn more</u></p>
                </div>
                <Switch prefix="gpt" on={training} onChange={setTraining} label="Improve the model for everyone" />
              </div>
              <div className="gpt-mi-foot"><button type="button" className="gpt-mi-done" onClick={() => setImprove(false)}>Done</button></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function GptTemporaryHero() {
  return (
    <>
      <h1 className="gpt-temp-h">Temporary Chat</h1>
      <p className="gpt-temp-p">This chat won&rsquo;t appear in history, use or update ChatGPT&rsquo;s memory, or be used to train our models. For safety purposes, we may keep a copy of this chat for up to 30 days.</p>
    </>
  );
}

/** ChatGPT's inline source pill: the site, "+N" for a group. Dark on hover. */
export function gptCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => {
    const cs = find(ns);
    return <CiteChip key={key} prefix="gpt" cites={cs} messageId={m.id} onOpen={onOpen} label={<>{cs[0]?.site.replace(/^www\./, "")}{cs.length > 1 && <span className="more">+{cs.length - 1}</span>}</>} />;
  };
}

/** The Sources button at the end of the action row, with the favicon stack. */
export function GptSources({ m, onOpen }: { m: ToolMessage; onOpen?: (c: ToolCitation, id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useDismiss(open, () => setOpen(false));
  const cs = m.citations ?? [];
  if (!cs.length) return null;
  return (
    <div className="gpt-src" ref={ref}>
      <button type="button" className="gpt-src-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="stack">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cs.slice(0, 3).map((c) => <img key={c.n} src={faviconFor(c.site)} alt="" />)}
        </span>
        Sources
      </button>
      {open && (
        <div className="gpt-src-list" role="dialog" aria-label="Sources">
          <div className="gpt-src-h">Citations</div>
          {cs.map((c) => (
            <button type="button" key={c.n} className="gpt-cite-row" onClick={() => { onOpen?.(c, m.id); setOpen(false); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <span className="site"><img src={faviconFor(c.site)} alt="" />{c.site}</span>
              <b>{c.title}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
