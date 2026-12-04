"use client";

import { useState } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CiteChip, Switch, citeLookup, faviconFor, signedInEmail, useDismiss } from "./extras";
import { initials } from "./shared";
import "./copilot-x.css";

/* Copilot T1 to T2 additions: the account menu, Settings on Privacy,
 * temporary chat, numbered citations with the references list, and the
 * web search chip. Names checked against Microsoft support on 2026-12-04:
 * "Training on conversation activity", "Training on voice conversations"
 * (Settings > Privacy, personal accounts), "Personalisation and memory"
 * (Memory; en-GB spelling), and the temporary chat description ("won't
 * appear in your chat history and can't be referenced or accessed
 * later"). The dialog layout, nav and the work account's Privacy text
 * are inferred, not captured. */

export function CopAccountMenu({ p, close, openSettings }: { p: ToolProps; close: () => void; openSettings: () => void }) {
  const ref = useDismiss(true, close);
  const work = (p.tier ?? "enterprise") === "enterprise";
  const switching = work || !!p.onSwitchAccount;
  return (
    <div className="cop-am" ref={ref} role="menu">
      <div className="cop-am-me">
        <span className="cop-av lg">{initials(p.learnerName)}</span>
        <span className="who"><b>{p.learnerName}</b><small>{signedInEmail(p, "outlook.com")}</small>{work && <small>{p.firmName}</small>}</span>
      </div>
      {switching && (
        <>
          <div className="cop-am-sep" />
          <div className="cop-am-h">Accounts</div>
          <button type="button" className="cop-am-i" role="menuitem" onClick={() => { if (!work) p.onSwitchAccount?.("work"); close(); }}>
            <D n="briefcase" /><span className="grow">{p.firmName}<small>Work account</small></span>{work && <D n="check" />}
          </button>
          <button type="button" className="cop-am-i" role="menuitem" onClick={() => { if (work) p.onSwitchAccount?.("personal"); close(); }}>
            <D n="user" /><span className="grow">Personal<small>Microsoft account</small></span>{!work && <D n="check" />}
          </button>
        </>
      )}
      <div className="cop-am-sep" />
      <button type="button" className="cop-am-i" role="menuitem" onClick={() => { openSettings(); close(); }}><D n="settings" /><span className="grow">Settings</span></button>
      <button type="button" className="cop-am-i" role="menuitem"><D n="logout" /><span className="grow">Sign out</span></button>
    </div>
  );
}

const NAV: { id: string; label: string; icon: string }[] = [
  { id: "account", label: "Account", icon: "user" },
  { id: "memory", label: "Memory", icon: "bulb" },
  { id: "privacy", label: "Privacy", icon: "shield" },
  { id: "voice", label: "Voice", icon: "mic" },
  { id: "appearance", label: "Appearance", icon: "palette" },
];

export function CopSettings({ p, open, setOpen, training, setTraining }: { p: ToolProps; open: ToolSettingsOpen; setOpen: (v: ToolSettingsOpen) => void; training: boolean; setTraining: (v: boolean) => void }) {
  const [voice, setVoice] = useState(true);
  const work = (p.tier ?? "enterprise") === "enterprise";
  if (!open) return null;
  return (
    <div className="cop-dim" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="cop-set" role="dialog" aria-label="Settings">
        <div className="cop-set-head">
          <h2>Settings</h2>
          <button type="button" className="cop-ib" aria-label="Close" onClick={() => setOpen(false)}><D n="close" /></button>
        </div>
        <div className="cop-set-grid">
          <nav className="cop-set-nav">
            {NAV.map((n) => (
              <button type="button" key={n.id} className="cop-set-tab" data-on={n.id === "privacy" ? "1" : "0"}><D n={n.icon} /><span>{n.label}</span></button>
            ))}
          </nav>
          <section className="cop-set-pane">
            <h3>Privacy</h3>
            {work ? (
              <div className="cop-set-edp">
                <span className="ic"><D n="shield" /></span>
                <div>
                  <b>Enterprise data protection</b>
                  <p>Enterprise data protection applies to your chats. Your prompts and responses aren&rsquo;t used to train foundation models.</p>
                </div>
              </div>
            ) : (
              <>
                <div className="cop-set-row">
                  <span className="l"><b>Training on conversation activity</b><small>Turning this off will exclude your future conversation activities from being used for training these AI models.</small></span>
                  <Switch prefix="cop" on={training} onChange={setTraining} label="Training on conversation activity" />
                </div>
                <div className="cop-set-row">
                  <span className="l"><b>Training on voice conversations</b><small>Turning this off will exclude your future voice conversations from being used for training these AI models.</small></span>
                  <Switch prefix="cop" on={voice} onChange={setVoice} label="Training on voice conversations" />
                </div>
              </>
            )}
            <div className="cop-set-row">
              <span className="l"><b>Export or delete your data</b></span>
              <button type="button" className="cop-set-btn">Manage<D n="external" /></button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export function CopTemporaryHero() {
  return (
    <>
      <h1 className="cop-temp-h">Temporary chat</h1>
      <p className="cop-temp-p">This chat won&rsquo;t appear in your chat history and can&rsquo;t be referenced or accessed later.</p>
    </>
  );
}

/** Copilot's inline citation: a small numbered box per source. */
export function copCite(m: ToolMessage, onOpen?: (c: ToolCitation, id: string) => void) {
  const find = citeLookup(m);
  return (ns: number[], key: string) => (
    <span key={key} className="cop-cites">
      {find(ns).map((c) => <CiteChip key={c.n} prefix="cop" cites={[c]} messageId={m.id} onOpen={onOpen} label={c.n} />)}
    </span>
  );
}

/** "N references" under the reply, opening the numbered list. */
export function CopRefs({ m, onOpen }: { m: ToolMessage; onOpen?: (c: ToolCitation, id: string) => void }) {
  const [open, setOpen] = useState(false);
  const cs = m.citations ?? [];
  if (!cs.length) return null;
  return (
    <div className="cop-refs">
      <button type="button" className="cop-refs-btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {cs.length} {cs.length === 1 ? "reference" : "references"}<D n={open ? "chevronUp" : "chevron"} />
      </button>
      {open && (
        <ol className="cop-refs-list">
          {cs.map((c) => (
            <li key={c.n}>
              <button type="button" onClick={() => onOpen?.(c, m.id)}>
                <span className="n">{c.n}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={faviconFor(c.site)} alt="" />
                <span className="t">{c.title}</span>
                <span className="s">{c.site}</span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
