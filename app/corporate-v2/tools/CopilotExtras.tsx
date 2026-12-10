"use client";

import { useState, type ReactNode } from "react";
import type { ToolCitation, ToolMessage, ToolProps, ToolSettingsOpen } from "./types";
import { D } from "./drawn";
import { CiteChip, SIGN_OUT_NOTE, SimRadio, Switch, citeLookup, faviconFor, signedInEmail, useDismiss, type Sim } from "./extras";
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

export function CopAccountMenu({ p, sim, close, openSettings }: { p: ToolProps; sim: Sim; close: () => void; openSettings: () => void }) {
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
      <button type="button" className="cop-am-i" role="menuitem" onClick={() => { sim.say(SIGN_OUT_NOTE); close(); }}><D n="logout" /><span className="grow">Sign out</span></button>
    </div>
  );
}

const NAV: { id: CopTab; label: string; icon: string }[] = [
  { id: "account", label: "Account", icon: "user" },
  { id: "memory", label: "Memory", icon: "bulb" },
  { id: "privacy", label: "Privacy", icon: "shield" },
  { id: "voice", label: "Voice", icon: "mic" },
  { id: "appearance", label: "Appearance", icon: "palette" },
];
type CopTab = "account" | "memory" | "privacy" | "voice" | "appearance";

/** What the learner sets in Copilot's settings, kept for the visit. The
 * conversation-training switch is the tool's own state (useToolExtras). */
export const COP_PREFS = {
  voiceTrain: true,
  memory: true,
  voice: "Grove",
  theme: "System",
};
export type CopPrefs = typeof COP_PREFS;

type SetProps = {
  p: ToolProps;
  open: ToolSettingsOpen;
  setOpen: (v: ToolSettingsOpen) => void;
  training: boolean;
  setTraining: (v: boolean) => void;
  prefs: CopPrefs;
  setPref: <K extends keyof CopPrefs>(k: K, v: CopPrefs[K]) => void;
  sim: Sim;
};

export function CopSettings(props: SetProps) {
  if (!props.open) return null;
  return <CopSettingsDialog {...props} />;
}

function CopSettingsDialog({ p, setOpen, training, setTraining, prefs, setPref, sim }: SetProps) {
  const [tab, setTab] = useState<CopTab>("privacy");
  const work = (p.tier ?? "enterprise") === "enterprise";
  const email = signedInEmail(p, "outlook.com");
  const row = (b: string, sub: string | null, control: ReactNode) => (
    <div className="cop-set-row">
      <span className="l"><b>{b}</b>{sub && <small>{sub}</small>}</span>
      {control}
    </div>
  );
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
              <button type="button" key={n.id} className="cop-set-tab" data-on={n.id === tab ? "1" : "0"} aria-current={n.id === tab ? "page" : undefined} onClick={() => setTab(n.id)}><D n={n.icon} /><span>{n.label}</span></button>
            ))}
          </nav>
          <section className="cop-set-pane" data-tab={tab}>
            {tab === "account" && (
              <>
                <h3>Account</h3>
                {row(p.learnerName, work ? `${email} · ${p.firmName}` : email, null)}
                {work && row("Work account", `Managed by ${p.firmName}. Your IT team looks after this account.`, null)}
                {row("Sign out", null, <button type="button" className="cop-set-btn" onClick={() => sim.say(SIGN_OUT_NOTE)}>Sign out</button>)}
              </>
            )}
            {tab === "memory" && (
              <>
                <h3>Memory</h3>
                {row("Personalisation and memory", "Copilot remembers things you tell it, so replies fit you better.", <Switch prefix="cop" on={prefs.memory} onChange={(v) => setPref("memory", v)} label="Personalisation and memory" />)}
                {row("What Copilot remembers", null, <button type="button" className="cop-set-btn" onClick={() => sim.show({ title: "What Copilot remembers", body: <p>Copilot has not saved anything about you yet. Things it remembers would be listed here, each one with a delete button.</p> })}>Manage</button>)}
              </>
            )}
            {tab === "privacy" && (
              <>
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
                    {row("Training on conversation activity", "Turning this off will exclude your future conversation activities from being used for training these AI models.", <Switch prefix="cop" on={training} onChange={setTraining} label="Training on conversation activity" />)}
                    {row("Training on voice conversations", "Turning this off will exclude your future voice conversations from being used for training these AI models.", <Switch prefix="cop" on={prefs.voiceTrain} onChange={(v) => setPref("voiceTrain", v)} label="Training on voice conversations" />)}
                  </>
                )}
                <div className="cop-set-row">
                  <span className="l"><b>Export or delete your data</b></span>
                  <button type="button" className="cop-set-btn" onClick={() => sim.show({
                    title: "Export or delete your data",
                    body: <p>In the real app, this opens your Microsoft privacy page in a new tab, where you can download or delete your Copilot history. Nothing leaves this practice copy.</p>,
                  })}>Manage<D n="external" /></button>
                </div>
              </>
            )}
            {tab === "voice" && (
              <>
                <h3>Voice</h3>
                <SimRadio value={prefs.voice} onChange={(v) => setPref("voice", v)} label="Copilot voice" options={[{ id: "Grove", sub: "Calm and warm" }, { id: "Canyon", sub: "Deep and steady" }, { id: "Meadow", sub: "Bright and clear" }, { id: "Wave", sub: "Light and lively" }]} />
              </>
            )}
            {tab === "appearance" && (
              <>
                <h3>Appearance</h3>
                <SimRadio value={prefs.theme} onChange={(v) => setPref("theme", v)} label="Theme" options={[{ id: "Light" }, { id: "Dark" }, { id: "System", sub: "Matches your device" }]} />
              </>
            )}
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
